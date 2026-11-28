import {
  extractFilters,
  matchesFilters,
  isUnsupportedQuery,
  requiresUnverifiedInformation,
} from "./search-rules.js";


import { pipeline } from "@huggingface/transformers";

let extractorPromise;

// ==========================================
// 1. AI MODEL
// ==========================================

function getExtractor() {
  if (!extractorPromise) {
    extractorPromise = pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2",
      {
        dtype: "q8",
        progress_callback: (progress) => {
          self.postMessage({
            type: "progress",
            progress,
          });
        },
      }
    ).catch((error) => {
      extractorPromise = null;
      throw error;
    });
  }

  return extractorPromise;
}

function dot(a, b) {
  let total = 0;

  for (let i = 0; i < a.length; i += 1) {
    total += a[i] * b[i];
  }

  return total;
}

function buildProductText(product) {
  return [
    product.name,
    product.category,
    product.short_description,
    `Origin: ${product.origin || ""}`,
    `Size: ${product.size || ""}`,
    `Care: ${product.care || ""}`,
    `Light: ${product.light_requirements || ""}`,
    `Watering: ${product.watering || ""}`,
    `Soil: ${product.soil_type || ""}`,
    `Care level: ${product.care_level || ""}`,
  ]
    .filter(Boolean)
    .join(". ");
}

// ==========================================
// 17. MAIN AI SEARCH
// ==========================================

self.onmessage = async (event) => {
  const {
    query,
    products,
    ratingsAvailable,
    searchId,
  } = event.data;

  try {
    if (
      typeof query !== "string" ||
      !query.trim() ||
      !Array.isArray(products)
    ) {
      throw new Error("Invalid search request.");
    }

    if (isUnsupportedQuery(query)) {
      self.postMessage({
        type: "result",
        ranked: [],
        searchId,
      });

      return;
    }

    if (requiresUnverifiedInformation(query)) {
      throw new Error(
        "Pet safety cannot be verified using the current catalogue."
      );
    }

    // Extract user requirements.
    const filters = extractFilters(query);

    if (
      filters.rating !== null &&
      ratingsAvailable === false
    ) {
      throw new Error(
        "Customer ratings are temporarily unavailable."
      );
    }

    // Apply filters before AI ranking.
    const eligibleProducts = products.filter(
      (product) =>
        matchesFilters(product, filters)
    );

    if (eligibleProducts.length === 0) {
      self.postMessage({
        type: "result",
        ranked: [],
        searchId,
      });

      return;
    }

    // Load AI model.
    const extractor = await getExtractor();

    // Generate query embedding.
    const queryTensor = await extractor(query, {
      pooling: "mean",
      normalize: true,
    });

    const queryVector = queryTensor.tolist()[0];

    const rankedProducts = [];
    const batchSize = 16;

    // Process eligible products in smaller batches.
    for (
      let start = 0;
      start < eligibleProducts.length;
      start += batchSize
    ) {
      const batch = eligibleProducts.slice(
        start,
        start + batchSize
      );

      const texts = batch.map(buildProductText);

      const tensor = await extractor(texts, {
        pooling: "mean",
        normalize: true,
      });

      const vectors = tensor.tolist();

      batch.forEach((product, index) => {
        const score = dot(
          queryVector,
          vectors[index]
        );

        rankedProducts.push({
          ...product,
          score,
        });
      });
    }

    // Rank by semantic similarity.
    const ranked = rankedProducts
      .filter(
        (product) =>
          Number.isFinite(product.score) &&
          product.score >= 0.25
      )
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    self.postMessage({
      type: "result",
      ranked,
      searchId,
    });

  } catch (error) {
    self.postMessage({
      type: "error",
      message: error?.message || String(error),
      searchId,
    });
  }
};

