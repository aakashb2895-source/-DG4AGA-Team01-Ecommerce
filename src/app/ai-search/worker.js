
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

function normalize(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[–—−]/g, "-")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function dot(a, b) {
  let total = 0;

  for (let i = 0; i < a.length; i += 1) {
    total += a[i] * b[i];
  }

  return total;
}

// ==========================================
// 2. PRICE FILTER
// ==========================================

function extractPrice(query) {
  const q = normalize(query);

  const range = q.match(
    /between\s+£?\s*(\d+(?:\.\d+)?)\s*(?:and|to)\s*£?\s*(\d+(?:\.\d+)?)\s*(?:pounds?|gbp)?/
  );

  if (range && /£|pounds?|gbp|price|budget/.test(q)) {
    return {
      min: Number(range[1]),
      max: Number(range[2]),
    };
  }

  const minimum = q.match(
    /(?:over|above|at least|more than)\s*(?:£\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:pounds?|gbp))/
  );

  if (minimum) {
    return {
      min: Number(minimum[1] || minimum[2]),
      max: Infinity,
    };
  }

  const amount = q.match(
    /£\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:pounds?|gbp|quid)\b/
  );

  if (amount) {
    return {
      min: 0,
      max: Number(amount[1] || amount[2]),
    };
  }

  const budget = q.match(
    /\bbudget\s*(?:of|is|:)?\s*(\d+(?:\.\d+)?)/
  );

  if (budget) {
    return {
      min: 0,
      max: Number(budget[1]),
    };
  }

  return null;
}

// ==========================================
// 3. CATEGORY FILTER
// ==========================================

const categoryRules = [
  {
    category: "Indoor Plants",
    pattern: /\b(indoor plants?|houseplants?|house plants?|indoor plant)\b/,
  },
  {
    category: "Outdoor Plants",
    pattern: /\b(outdoor plants?|garden plants?|outdoor plant)\b/,
  },
  {
    category: "Air Plants",
    pattern: /\b(air plants?|tillandsia)\b/,
  },
  {
    category: "Herbs",
    pattern: /\b(herbs?|herbal plants?)\b/,
  },
  {
    category: "Succulents and Cacti",
    pattern: /\b(succulents?|cacti|cactus)\b/,
  },
  {
    category: "Trees and Shrubs",
    pattern: /\b(trees?|shrubs?)\b/,
  },
  {
    category: "Vegetable Plants",
    pattern: /\b(vegetables?|vegetable plants?|veggies)\b/,
  },
];

function extractCategories(query) {
  const q = normalize(query);

  return categoryRules
    .filter((rule) => rule.pattern.test(q))
    .map((rule) => normalize(rule.category));
}

// ==========================================
// 4. ORIGIN FILTER
// ==========================================

function extractOrigin(query) {
  const q = normalize(query);

  const match = q.match(
    /\b(?:originally from|originating from|native to|origin from|origin is|from)\s+(.+?)(?=\s+(?:under|over|with|for|that|which|rated|costing|suitable|and needs|and requires|and easy|and low)\b|[,.;!?]|$)/
  );

  if (!match) return null;

  return match[1]
    .replace(/^(?:the)\s+/, "")
    .trim();
}

// ==========================================
// 5. SIZE FILTER
// ==========================================

function toCentimetres(value, unit) {
  const number = Number(value);
  const u = normalize(unit);

  if (/^(feet|foot|ft)$/.test(u)) {
    return number * 30.48;
  }

  if (/^(inches|inch|in)$/.test(u)) {
    return number * 2.54;
  }

  if (/^(metres?|meters?|m)$/.test(u)) {
    return number * 100;
  }

  if (/^(millimetres?|millimeters?|mm)$/.test(u)) {
    return number / 10;
  }

  return number;
}

function getPlantSize(size) {
  const text = String(size ?? "")
    .toLowerCase()
    .replace(/[–—−]/g, "-");

  // Open-ended sizes cannot confirm a maximum.
  if (/\d\s*\+/.test(text)) {
    return null;
  }

  const pattern =
    /(\d+(?:\.\d+)?)\s*(?:-\s*(\d+(?:\.\d+)?))?\s*(feet|foot|ft|inches|inch|in|centimetres?|centimeters?|cm|millimetres?|millimeters?|mm|metres?|meters?|m)\b/g;

  const measurements = [];

  for (const match of text.matchAll(pattern)) {
    measurements.push(
      toCentimetres(
        match[2] || match[1],
        match[3]
      )
    );
  }

  if (measurements.length === 0) {
    return null;
  }

  return Math.max(...measurements);
}

function extractSize(query) {
  const q = normalize(query);

  const match = q.match(
    /\b(under|below|less than|up to|maximum|max|no more than|over|above|at least|more than)\s*(\d+(?:\.\d+)?)\s*(feet|foot|ft|inches|inch|in|centimetres?|centimeters?|cm|millimetres?|millimeters?|mm|metres?|meters?|m)\b/
  );

  if (match) {
    const size = toCentimetres(
      match[2],
      match[3]
    );

    if (
      /over|above|at least|more than/.test(match[1])
    ) {
      return {
        min: size,
        max: Infinity,
      };
    }

    return {
      min: 0,
      max: size,
    };
  }

  // Default size bands for descriptive searches.
  if (/\b(small|compact|miniature|tiny)\b/.test(q)) {
    return { min: 0, max: 30 };
  }

  if (/\b(large|tall|big)\s+plants?\b/.test(q)) {
    return { min: 100, max: Infinity };
  }

  return null;
}

// ==========================================
// 6. CARE LEVEL AND CARE FILTER
// ==========================================

function extractCareLevel(query) {
  const q = normalize(query);

  if (
    /\b(easy care|easy to grow|easy to care|low maintenance|little maintenance|beginner|beginners|beginner friendly|easy care level|simple care)\b/.test(q)
  ) {
    return "easy";
  }

  if (
    /\b(moderate care|medium maintenance|intermediate care|moderate care level)\b/.test(q)
  ) {
    return "moderate";
  }

  if (
    /\b(advanced care|high maintenance|experienced gardeners|advanced care level)\b/.test(q)
  ) {
    return "advanced";
  }

  return null;
}

const careRules = [
  {
    query: /\b(frost hardy|cold hardy|frost tolerant|cold tolerant)\b/,
    value: /\b(cold hardy|cold tolerant|frost hardy|hardy to light frost|hardy winter|cold winters)\b/,
  },
  {
    query: /\b(easy to propagate|easy propagation)\b/,
    value: /\b(easy to propagate|easy propagation)\b/,
  },
  {
    query: /\b(no pruning|without pruning)\b/,
    value: /\b(no pruning|does not require pruning)\b/,
  },
];

// ==========================================
// 7. LIGHT REQUIREMENTS FILTER
// ==========================================

const lightRules = [
  {
    query: /\b(low light|little sunlight|little light|poor lighting|dark room|limited sunlight|low lighting)\b/,
    value: /\b(low light|low to medium indirect|medium to low indirect|low to moderate light|low or bright light|deep shade)\b/,
  },
  {
    query: /\b(full shade|deep shade|shady garden)\b/,
    value: /\b(full shade|deep shade|full to partial shade)\b/,
  },
  {
    query: /\b(partial shade|part shade|semi shade)\b/,
    value: /\b(partial shade|part shade|partial to full shade|full to partial shade|light shade|dappled shade)\b/,
  },
  {
    query: /\b(bright indirect|filtered light|indirect sunlight|indirect light)\b/,
    value: /\b(indirect light|indirect sun|filtered light|filtered sun|bright indirect|dappled indirect)\b/,
  },
  {
    query: /\b(full sun|direct sunlight|direct sun|sunny windowsill|bright sunlight)\b/,
    value: /\b(full sun|full hot sun|full baking sun|full blazing sun|full arid sun|blazing sun|direct sun|direct sunlight|direct full sun|bright sunny|abundant bright sun|maximum direct sunlight|warm sun)\b/,
  },
];

// ==========================================
// 8. WATERING FILTER
// ==========================================

const wateringRules = [
  {
    query: /\b(drought tolerant|drought resistant|drought hardy|little watering|low watering|minimal watering|infrequent watering|low water|rarely watered|very little water)\b/,
    value: /\b(drought tolerant|drought hardy|drought resilient|minimal water|minimal watering|minimal supplemental water|infrequent water|infrequent watering|low water requirements|low water needs|low watering|water sparingly|sparing summer watering|bone dry|dry completely|low moisture)\b/,
  },
  {
    query: /\b(moderate watering|medium watering|moderate water)\b/,
    value: /\b(moderate watering|moderate moisture|moderate to regular watering)\b/,
  },
  {
    query: /\b(frequent watering|regular watering|high water needs|lots of water|moist soil|moisture loving)\b/,
    value: /\b(regular watering|regular water|regular moisture|consistent moisture|consistently moist|evenly moist|abundant water|continuous deep moisture|constantly wet|moist soil|mist frequently|mist daily)\b/,
  },
  {
    query: /\b(once a week|once per week|once weekly|water weekly|weekly watering)\b/,
    value: /\b(soak weekly|soak once weekly|dunk weekly|weekly bath|weekly soaks|light misting once weekly|mist or soak weekly|soak moss weekly|dunk or soak in water weekly|weekly misting or short dip)\b/,
  },
  {
    query: /\b(every two weeks|every 2 weeks|fortnightly)\b/,
    value: /\b(every 2 weeks|every two weeks|fortnightly)\b/,
  },
  {
    query: /\b(daily watering|water daily|water every day|daily misting)\b/,
    value: /\b(mist daily|water daily|daily watering)\b/,
  },
];

// ==========================================
// 9. SOIL TYPE FILTER
// ==========================================

const soilRules = [
  {
    query: /\b(sandy soil|sandy loam|sand based soil)\b/,
    value: /\b(sandy|sand)\b/,
  },
  {
    query: /\b(clay soil|heavy clay)\b/,
    value: /\bclay\b/,
  },
  {
    query: /\b(acidic soil|acid loving|low ph soil)\b/,
    value: /\bacidic\b/,
  },
  {
    query: /\b(alkaline soil|chalky soil|high ph soil)\b/,
    value: /\b(alkaline|chalky|limestone|dolomite)\b/,
  },
  {
    query: /\b(loamy soil|loam soil|loamy)\b/,
    value: /\b(loam|loamy)\b/,
  },
  {
    query: /\b(well drained soil|well draining soil|free draining soil|fast draining soil)\b/,
    value: /\b(well drained|well draining|free draining|fast draining|sharp drainage|excellent mineral drainage)\b/,
  },
  {
    query: /\b(organic soil|organic rich soil|compost rich soil)\b/,
    value: /\b(organic|compost|humus)\b/,
  },
  {
    query: /\b(gritty soil|gravelly soil|rocky soil)\b/,
    value: /\b(gritty|gravel|gravelly|rocky|scree|mineral grit)\b/,
  },
  {
    query: /\b(cactus soil|succulent soil|cactus mix|succulent mix)\b/,
    value: /\b(cactus|succulent)\b/,
  },
  {
    query: /\b(orchid bark|bark mix|orchid mix)\b/,
    value: /\b(orchid|bark)\b/,
  },
  {
    query: /\b(no soil|without soil|soil free)\b/,
    value: /\b(none|no soil required|epiphytic)\b/,
  },
  {
    query: /\b(boggy soil|wet soil|waterlogged soil)\b/,
    value: /\b(boggy|waterlogged|wet soil|wet soils|saturated mud|aquatic soil)\b/,
  },
];

// ==========================================
// 10. RATING FILTER
// ==========================================

function extractRating(query) {
  const q = normalize(query);

  const match = q.match(
    /\b([1-5](?:\.\d+)?)\s*(?:stars?|\/\s*5)\b/
  );

  if (match) {
    const rating = Number(match[1]);

    if (rating >= 1 && rating <= 5) {
      return rating;
    }
  }

  if (
    /\b(highly rated|top rated|best rated)\b/.test(q)
  ) {
    return 4;
  }

  return null;
}

// ==========================================
// 11. AVAILABILITY FILTER
// ==========================================

function extractAvailability(query) {
  const q = normalize(query);

  if (/\b(out of stock|sold out)\b/.test(q)) {
    return "out";
  }

  if (
    /\b(in stock|available now|currently available|available plants)\b/.test(q)
  ) {
    return "in";
  }

  return null;
}

// ==========================================
// 12. DESCRIPTION FILTER
// ==========================================

const flowerColours = [
  "purple",
  "pink",
  "white",
  "yellow",
  "red",
  "orange",
  "blue",
  "violet",
  "cream",
];

function extractFlowerColour(query) {
  const q = normalize(query);

  return flowerColours.find((colour) =>
    new RegExp(
      `\\b${colour}\\s+(?:flowers?|blooms?|blossoms?)\\b`
    ).test(q)
  ) || null;
}

function matchesFlowerColour(description, colour) {
  const text = normalize(description);

  return new RegExp(
    `\\b${colour}\\s+(?:[a-z]+\\s+){0,2}(?:flowers?|blooms?|blossoms?)\\b`
  ).test(text);
}

// ==========================================
// 13. EXTRACT ALL FILTERS
// ==========================================

function extractFilters(query) {
  const q = normalize(query);

  return {
    price: extractPrice(query),
    categories: extractCategories(query),
    origin: extractOrigin(query),
    size: extractSize(query),
    careLevel: extractCareLevel(query),

    care: careRules.filter(
      (rule) => rule.query.test(q)
    ),

    light: lightRules.filter(
      (rule) => rule.query.test(q)
    ),

    watering: wateringRules.filter(
      (rule) => rule.query.test(q)
    ),

    soil: soilRules.filter(
      (rule) => rule.query.test(q)
    ),

    rating: extractRating(query),
    availability: extractAvailability(query),
    flowerColour: extractFlowerColour(query),
  };
}

// ==========================================
// 14. CHECK PRODUCT AGAINST FILTERS
// ==========================================

function matchesFilters(product, filters) {
  // Price
  if (filters.price !== null) {
    const price = Number(product.price);

    if (
      product.price == null ||
      !Number.isFinite(price) ||
      price < filters.price.min ||
      price > filters.price.max
    ) {
      return false;
    }
  }

  // Category
  if (filters.categories.length > 0) {
    if (
      !filters.categories.includes(
        normalize(product.category)
      )
    ) {
      return false;
    }
  }

  // Origin
  if (filters.origin) {
    const origin = normalize(product.origin);

    if (!origin.includes(filters.origin)) {
      return false;
    }
  }

  // Size
  if (filters.size) {
    const size = getPlantSize(product.size);

    if (
      size === null ||
      size < filters.size.min ||
      size > filters.size.max
    ) {
      return false;
    }
  }

  // Care level
  if (
    filters.careLevel &&
    normalize(product.care_level) !==
      filters.careLevel
  ) {
    return false;
  }

  // Care instructions
  if (
    !filters.care.every((rule) =>
      rule.value.test(normalize(product.care))
    )
  ) {
    return false;
  }

  // Lighting
  if (
    !filters.light.every((rule) =>
      rule.value.test(
        normalize(product.light_requirements)
      )
    )
  ) {
    return false;
  }

  // Watering
  if (
    !filters.watering.every((rule) =>
      rule.value.test(
        normalize(product.watering)
      )
    )
  ) {
    return false;
  }

  // Soil
  if (
    !filters.soil.every((rule) =>
      rule.value.test(
        normalize(product.soil_type)
      )
    )
  ) {
    return false;
  }

  // Customer rating
  if (filters.rating !== null) {
    const rating = Number(product.rating);

    if (
      product.rating == null ||
      !Number.isFinite(rating) ||
      rating < filters.rating
    ) {
      return false;
    }
  }

  // Availability
  if (
    filters.availability === "in" &&
    !(Number(product.stock_quantity) > 0)
  ) {
    return false;
  }

  if (
    filters.availability === "out" &&
    (
      product.stock_quantity == null ||
      Number(product.stock_quantity) !== 0
    )
  ) {
    return false;
  }

  // Flower colour
  if (
    filters.flowerColour &&
    !matchesFlowerColour(
      product.short_description,
      filters.flowerColour
    )
  ) {
    return false;
  }

  return true;
}

// ==========================================
// 15. VALIDATE SEARCH QUERY
// ==========================================

function isUnsupportedQuery(query) {
  const q = normalize(query);

  return /\b(laptops?|computers?|smartphones?|mobile phones?|iphones?|televisions?|tv|headphones?|cars?|shoes?|clothing|tablets?|gaming consoles?)\b/.test(q);
}

function requiresUnverifiedInformation(query) {
  const q = normalize(query);

  return /\b(pet friendly|pet safe|non toxic|safe for cats|safe for dogs|cat safe|dog safe|not poisonous)\b/.test(q);
}

// ==========================================
// 16. BUILD SEMANTIC PRODUCT DESCRIPTION
// ==========================================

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

