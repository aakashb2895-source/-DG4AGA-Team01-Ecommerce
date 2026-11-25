"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ProductRating from "@/app/product-rating";
import StockStatus from "@/app/stock-status";
import CompareCheckbox from "@/app/compare-checkbox";
import {
  Sparkles,
  ArrowRight,
  Leaf,
  CheckCircle2,
} from "lucide-react";
import PlantChatbot from "./chatbot";

function extractBudget(query) {
  const patterns = [
    /£\s*(\d+(?:\.\d{1,2})?)/i,
    /(\d+(?:\.\d{1,2})?)\s*(?:pounds?|gbp|quid)\b/i,
    /(?:budget(?:\s+of|\s+is)?|under|up to|maximum|max|no more than|less than)\s*(\d+(?:\.\d{1,2})?)(?![\d.]|\s*(?:cm|mm|metres?|meters?|feet|inches|stars?))/i,
  ];

  for (const pattern of patterns) {
    const match = query.match(pattern);

    if (match) {
      return Number(match[1]);
    }
  }

  return null;
}

// Pathway D: Transparent rule-based risk review prototype
function evaluateRiskReview(queryText, score) {
  const trimmed = (queryText || "").trim();
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const lower = trimmed.toLowerCase();
  const numericScore = Number(score) || 0;

  const hasConflictingTerms =
    lower.includes("no water") ||
    lower.includes("complete darkness") ||
    lower.includes("zero light") ||
    lower.includes("never water");

  if (hasConflictingTerms) {
    return {
      decision: "REVIEW",
      reason: "Conflicting or unrealistic plant requirements detected.",
    };
  }

  if (trimmed.length < 10 || wordCount < 2) {
    return {
      decision: "REVIEW",
      reason: "Minimal or vague input (under 10 characters or 2 words).",
    };
  }

  if (numericScore < 0.35) {
    return {
      decision: "REVIEW",
      reason: "Low similarity score (below 35% threshold).",
    };
  }

  return {
    decision: "ALLOW",
    reason: "Clear request and acceptable match score.",
  };
}

const suggestions = [
  {
    label: "Low-light plants",
    query: "I need a plant that grows well in low-light conditions.",
  },
  {
    label: "Easy-care indoor plants",
    query: "I want an indoor plant that needs very little maintenance.",
  },
  {
    label: "Plants under £5",
    query: "I need a plant under £5.",
  },
  {
    label: "Plants for a sunny windowsill",
    query: "I want a plant that enjoys bright sunlight near a window.",
  },
  {
    label: "Highly rated plants",
    query: "I want plants rated 4 stars or higher.",
  },
  {
    label: "Plants from South Africa",
    query: "I want plants originating from South Africa.",
  },
  {
    label: "Plants for my bedroom",
    query: "I need a beautiful, easy-care indoor plant for my bedroom.",
  },
  {
    label: "Drought-tolerant plants",
    query: "I want a plant that needs very little watering.",
  },
  {
    label: "Small plants for a desk",
    query: "I need a compact plant suitable for a small desk.",
  },
  {
    label: "Flowering plants",
    query: "I want a plant with beautiful colourful flowers.",
  },
  {
    label: "Plants for sandy soil",
    query: "I need a plant suitable for sandy soil.",
  },
  {
    label: "Beginner-friendly plants",
    query: "I am a beginner and want a plant that is easy to grow.",
  },
];

export default function Page() {
  const worker = useRef(null);
  const searchId = useRef(0);
  const searchInProgress = useRef(false);

  const [query, setQuery] = useState("");

  const [status, setStatus] = useState(
    "Ready to search. The first search may take longer while the AI model downloads."
  );

  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(null);

  // Create AI Web Worker
  useEffect(() => {
    const aiWorker = new Worker(
      new URL("./worker.js", import.meta.url),
      { type: "module" }
    );

    worker.current = aiWorker;

    aiWorker.onmessage = (event) => {
      const data = event.data;

      // AI model download progress
      if (data.type === "progress") {
        if (!searchInProgress.current) return;

        const progress = data.progress?.progress;

        if (
          typeof progress === "number" &&
          Number.isFinite(progress)
        ) {
          setLoadingProgress(
            Math.max(0, Math.min(100, progress))
          );
        }

        setStatus("Downloading AI model...");
        return;
      }

      // Ignore outdated search results
      if (data.searchId !== searchId.current) {
        return;
      }

      // AI search results
      if (data.type === "result") {
        const ranked = data.ranked || [];

        setResults(ranked);
        setIsLoading(false);
        setLoadingProgress(null);
        searchInProgress.current = false;

        if (ranked.length === 0) {
          setStatus(
            "No plants match your requirements. Try changing your preferences."
          );
          return;
        }

        setStatus(
          `Search complete. ${ranked.length} matching ${
            ranked.length === 1 ? "plant" : "plants"
          } found.`
        );
      }

      // AI errors
      if (data.type === "error") {
        setIsLoading(false);
        setLoadingProgress(null);
        setResults([]);
        searchInProgress.current = false;

        setStatus(
          `An error occurred: ${data.message}`
        );
      }
    };

    aiWorker.onerror = () => {
      setIsLoading(false);
      setLoadingProgress(null);
      setResults([]);
      searchInProgress.current = false;

      setStatus(
        "The AI model could not complete the search. Please refresh the page and try again."
      );
    };

    return () => {
      searchId.current += 1;
      searchInProgress.current = false;
      aiWorker.terminate();
      worker.current = null;
    };
  }, []);

  // Start AI Search using live Supabase products
  async function search() {
    if (
      !query.trim() ||
      searchInProgress.current ||
      !worker.current
    ) {
      return;
    }

    const currentSearch = ++searchId.current;
    const searchQuery = query.trim();

    searchInProgress.current = true;

    setIsLoading(true);
    setLoadingProgress(null);
    setResults([]);

    setStatus("Loading the latest plant catalogue...");

    try {
      // Fetch current products from Supabase API
      const response = await fetch("/api/ai-products", {
        method: "GET",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(
          "Unable to load the plant catalogue."
        );
      }

      const data = await response.json();

      if (!Array.isArray(data.products)) {
        throw new Error("Invalid catalogue data.");
      }

      if (
        currentSearch !== searchId.current ||
        !worker.current
      ) {
        return;
      }

      if (data.products.length === 0) {
        setStatus("No plants are currently available.");
        setIsLoading(false);
        searchInProgress.current = false;
        return;
      }

      setStatus("Analysing your plant preferences...");

      // Send live catalogue data to AI Worker
      worker.current.postMessage({
        query: searchQuery,
        products: data.products,
        budget: extractBudget(searchQuery),
        ratingsAvailable: data.ratings_available,
        searchId: currentSearch,
      });
    } catch (error) {
      if (currentSearch !== searchId.current) {
        return;
      }

      setIsLoading(false);
      setLoadingProgress(null);
      setResults([]);
      searchInProgress.current = false;

      setStatus(
        `An error occurred: ${error.message}`
      );
    }
  }

  return (
    <main className="ai-page">

      {/* AI HERO BANNER */}
      <section className="ai-hero">
        <div className="ai-hero-inner">
          <div className="ai-hero-content">

            <span className="ai-eyebrow">
              <Sparkles size={17} aria-hidden="true" />
              PLANTWISE AI ASSISTANT
            </span>

            <h1>
              Find your perfect
              <br />
              <span>plant with AI</span>
            </h1>

            <p>
              Tell us about your space, lifestyle and
              preferences. Our AI will help you discover
              plants that suit your needs.
            </p>

            <div className="ai-hero-benefits">
              <span>
                <CheckCircle2
                  size={17}
                  aria-hidden="true"
                />
                Personalised recommendations
              </span>

              <span>
                <CheckCircle2
                  size={17}
                  aria-hidden="true"
                />
                Easy plant discovery
              </span>
            </div>

          </div>
        </div>
      </section>

      {/* AI SEARCH FORM */}
      <section className="ai-search-section">
        <div className="ai-search-card">

          <div className="ai-search-heading">
            <Leaf size={25} aria-hidden="true" />

            <div>
              <h2>Describe your ideal plant</h2>
              <p>What kind of plant are you looking for?</p>
            </div>
          </div>

          <label
            className="ai-search-label"
            htmlFor="plant-search"
          >
            Your plant preferences
          </label>

          <textarea
            id="plant-search"
            className="ai-search-textarea"
            value={query}
            onChange={(event) =>
              setQuery(event.target.value)
            }
            placeholder="e.g. I need an easy-care indoor plant for a low-light room under £15..."
            aria-describedby="plant-search-help"
            rows={4}
            disabled={isLoading}
          />

          <p
            id="plant-search-help"
            className="ai-search-help"
          >
            Describe your preferred plant, budget,
            category, origin, size, lighting, watering,
            soil type, care level or customer rating.
          </p>

          {/* QUICK SUGGESTIONS */}
          <div className="ai-suggestions">
            <span>
              Need inspiration? Try one of these:
            </span>

            <div className="ai-suggestions-list">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion.label}
                  type="button"
                  onClick={() =>
                    setQuery(suggestion.query)
                  }
                  disabled={isLoading}
                >
                  {suggestion.label}
                </button>
              ))}
            </div>
          </div>

          {/* SEARCH BUTTON */}
          <button
            id="plant-search-button"
            className="ai-search-button"
            type="button"
            onClick={search}
            disabled={!query.trim() || isLoading}
            aria-busy={isLoading}
          >
            <Sparkles size={19} aria-hidden="true" />

            {isLoading
              ? "Searching..."
              : "Find my plants"}

            {!isLoading && (
              <ArrowRight
                size={19}
                aria-hidden="true"
              />
            )}
          </button>

          {/* LOADING PROGRESS */}
          {isLoading && (
            <div
              className="ai-loading"
              aria-busy="true"
              aria-label="AI search is processing"
            >
              <strong>
                AI is preparing your recommendations...
              </strong>

              {loadingProgress !== null ? (
                <>
                  <div
                    className="ai-progress-track"
                    role="progressbar"
                    aria-label="AI model download progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(
                      loadingProgress
                    )}
                  >
                    <div
                      className="ai-progress-fill"
                      style={{
                        width: `${loadingProgress}%`,
                      }}
                    />
                  </div>

                  <p>
                    Downloading AI model:{" "}
                    {Math.round(loadingProgress)}%
                  </p>
                </>
              ) : (
                <p>
                  Processing your request. Please wait...
                </p>
              )}

              <small>
                The first search may take longer while
                the AI model downloads.
              </small>
            </div>
          )}

          {/* ACCESSIBLE STATUS */}
          <p
            className="ai-status"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {status}
          </p>

        </div>
      </section>

      {/* AI SEARCH RESULTS */}
      {results.length > 0 && (
        <section
          className="ai-results-section"
          aria-label="AI search results"
        >
          <div className="ai-results-heading">
            <div>
              <span className="ai-results-eyebrow">
                PERSONALISED FOR YOU
              </span>

              <h2>
                <Leaf size={26} aria-hidden="true" />
                Your AI Plant Matches
              </h2>

              <p>
                Discover plants that best match your
                description.
              </p>
            </div>
          </div>

          <div className="ai-results-grid">
            {results.map((product, index) => {
              const review = evaluateRiskReview(query, product.score);
              const isReview = review.decision === "REVIEW";

              return (
                <article
                  className="ai-result-card"
                  key={product.id}
                >
                  <div className="ai-result-card-top">
                    <span className="ai-result-rank">
                      Match #{index + 1}
                    </span>

                    <span className="ai-result-score">
                      {(Number(product.score) * 100).toFixed(1)}%
                      {" "}similarity
                    </span>
                  </div>

                  <div
                    style={{
                      margin: "8px 0 12px",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      fontSize: "0.82rem",
                      backgroundColor: isReview ? "#fef3c7" : "#dcfce7",
                      color: isReview ? "#92400e" : "#166534",
                      border: `1px solid ${isReview ? "#f59e0b" : "#22c55e"}`,
                    }}
                  >
                    <strong>Rule Recommendation: {review.decision}</strong>
                    <div>{review.reason}</div>
                    <small>Rule-based prototype — user makes the final decision.</small>
                  </div>

                  <Link
                    href={`/products/${product.id}`}
                    className="ai-result-product-link"
                  >
                    <div className="ai-result-image">
                      <img
                        src={product.image}
                        alt={product.name}
                      />
                    </div>

                    <div className="ai-result-info">
                      <h3>{product.name}</h3>

                      <p>{product.category}</p>

                      <div className="pw-price-stock-row">
                        <strong>
                          £{Number(product.price).toFixed(2)}
                        </strong>

                        <StockStatus
                          quantity={product.stock_quantity}
                        />
                      </div>

                      {/* CUSTOMER RATING */}
                      <ProductRating
                        productId={product.id}
                        rating={product.rating ?? null}
                        reviewCount={product.review_count ?? null}
                        clickable={false}
                      />

                      {/* SHORT DESCRIPTION */}
                      <p>
                        {product.short_description ||
                          "No description available."}
                      </p>

                      {/* PLANT CHARACTERISTICS */}
                      <div
                        style={{
                          fontSize: "0.85rem",
                          lineHeight: 1.6,
                          margin: "12px 0",
                        }}
                      >
                        <p>
                          <b>Origin:</b>{" "}
                          {product.origin || "Not specified"}
                        </p>

                        <p>
                          <b>Size:</b>{" "}
                          {product.size || "Not specified"}
                        </p>

                        <p>
                          <b>Care:</b>{" "}
                          {product.care || "Not specified"}
                        </p>

                        <p>
                          <b>Light:</b>{" "}
                          {product.light_requirements ||
                            "Not specified"}
                        </p>

                        <p>
                          <b>Watering:</b>{" "}
                          {product.watering ||
                            "Not specified"}
                        </p>

                        <p>
                          <b>Soil:</b>{" "}
                          {product.soil_type ||
                            "Not specified"}
                        </p>

                        <p>
                          <b>Care Level:</b>{" "}
                          {product.care_level ||
                            "Not specified"}
                        </p>
                      </div>

                      <span className="ai-view-product">
                        View product
                        <ArrowRight
                          size={17}
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </Link>

                  <div className="ai-compare-actions">
                    <CompareCheckbox
                      product={{
                        id: product.id,
                        name: product.name,
                      }}
                    />
                  </div>

                </article>
              );
            })}
          </div>
        </section>
      )}

      <PlantChatbot />

    </main>
  );
}