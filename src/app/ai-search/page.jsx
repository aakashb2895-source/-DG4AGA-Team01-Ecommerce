
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  Leaf,
  CheckCircle2,
} from "lucide-react";
import PRODUCTS from "../../data/plants.json";
import PlantChatbot from "./chatbot";

function extractBudget(query) {
  const match = query.match(/£\s*(\d+(?:\.\d{1,2})?)/i);

  if (match) {
    return Number(match[1]);
  }

  return null;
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
    label: "Plants for my office",
    query: "I need a plant suitable for an office environment.",
  },
  {
    label: "Plants for a sunny windowsill",
    query: "I want a plant that enjoys bright sunlight near a window.",
  },
  {
    label: "Pet-friendly plants",
    query: "I need a plant that is non-toxic to cats and dogs.",
  },
  {
    label: "Air-purifying plants",
    query: "I want an indoor plant known for its air-purifying qualities.",
  },
  {
    label: "Plants for my bedroom",
    query: "I need a beautiful, easy-care plant for my bedroom.",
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
    label: "Plants for my garden",
    query: "I need an outdoor plant suitable for my garden.",
  },
  {
    label: "Beginner-friendly plants",
    query: "I am a beginner and want a plant that is easy to grow.",
  },
];


export default function Page() {
  const worker = useRef(null);
  const searchId = useRef(0);

  const [query, setQuery] = useState("");

  const [status, setStatus] = useState(
    "Ready to search. The first search may take longer while the AI model downloads."
  );

  const [results, setResults] = useState([]);
  const [catalogueProducts, setCatalogueProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(null);
  const [catalogueLoading, setCatalogueLoading] = useState(false);

  // Create AI Web Worker
  useEffect(() => {
    const aiWorker = new Worker(
      new URL("./worker.js", import.meta.url),
      { type: "module" }
    );

    worker.current = aiWorker;

    aiWorker.onmessage = async (event) => {
      const data = event.data;

      // AI model download progress
      if (data.type === "progress") {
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
      }

      // AI search results
      if (data.type === "result") {
  if (data.searchId !== searchId.current) {
    return;
  }

  const ranked = data.ranked || [];
  const currentSearch = searchId.current;
        setResults(ranked);
        setIsLoading(false);
        setLoadingProgress(null);

        if (ranked.length === 0) {
          setCatalogueProducts([]);
          setCatalogueLoading(false);
          setStatus(
            "No relevant plants found. Try another description."
          );
          return;
        }

        setStatus(
          "Search complete. Your plant recommendations are ready."
        );

        // Match AI results with real Supabase products
        setCatalogueLoading(true);

        try {
          const response = await fetch("/api/ai-products", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              names: ranked.map((product) => product.name),
            }),
          });

          if (!response.ok) {
            throw new Error("Unable to load catalogue products.");
          }

          const catalogueData = await response.json();

          if (currentSearch === searchId.current) {
            setCatalogueProducts(catalogueData.products || []);
          }
        } catch (error) {
          console.error("AI catalogue lookup:", error);

          if (currentSearch === searchId.current) {
            setCatalogueProducts([]);
          }
        } finally {
          if (currentSearch === searchId.current) {
            setCatalogueLoading(false);
          }
        }
      }

      // AI errors
      if (data.type === "error") {
  if (data.searchId !== searchId.current) {
    return;
  }

  setIsLoading(false);
        setLoadingProgress(null);
        setCatalogueLoading(false);
        setResults([]);
        setCatalogueProducts([]);

        setStatus(
          `An error occurred: ${data.message}`
        );
      }
    };

    return () => {
      aiWorker.terminate();
      worker.current = null;
    };
  }, []);

  // Start AI Search
  function search() {
    if (!query.trim() || isLoading || !worker.current) {
      return;
    }

    searchId.current += 1;

    setIsLoading(true);
    setLoadingProgress(null);
    setResults([]);
    setCatalogueProducts([]);
    setCatalogueLoading(false);

    setStatus("Preparing your plant recommendations...");

    worker.current.postMessage({
      query: query.trim(),
      products: PRODUCTS,
      
      budget: extractBudget(query),
      searchId: searchId.current,

    });
  }

  function findCatalogueProduct(name) {
    return catalogueProducts.find(
      (item) =>
        item.name.trim().toLowerCase() ===
        name.trim().toLowerCase()
    );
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
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. I need an easy-care plant for a bedroom with little sunlight..."
            aria-describedby="plant-search-help"
            rows={4}
          />

          <p
            id="plant-search-help"
            className="ai-search-help"
          >
            Include lighting conditions, watering needs
            or room type.
          </p>

          {/* QUICK SUGGESTIONS */}
          <div className="ai-suggestions">
            <span>Need inspiration? Try one of these:</span>

            <div className="ai-suggestions-list">
              {suggestions.map((suggestion) => (
  <button
    key={suggestion.label}
    type="button"
    onClick={() => setQuery(suggestion.query)}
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

            {isLoading ? "Searching..." : "Find my plants"}

            {!isLoading && (
              <ArrowRight size={19} aria-hidden="true" />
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
                    aria-valuenow={Math.round(loadingProgress)}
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
          aria-busy={catalogueLoading}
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
                Discover plants that best match your description.
              </p>
            </div>
          </div>

          {catalogueLoading && (
            <p className="ai-status" role="status">
              Loading plant photos and product links...
            </p>
          )}

          <div className="ai-results-grid">
            {results.map((product, index) => {
              const catalogueProduct = findCatalogueProduct(
                product.name
              );

              return (
                <article
                  className="ai-result-card"
                  key={product.id ?? index}
                >
                  <div className="ai-result-card-top">
                    <span className="ai-result-rank">
                      Match #{index + 1}
                    </span>

                    <span className="ai-result-score">
                      {(Number(product.score) * 100).toFixed(1)}%
                      {" "}match
                    </span>
                  </div>

                  {catalogueProduct ? (
                    <Link
                      href={`/products/${catalogueProduct.id}`}
                      className="ai-result-product-link"
                    >
                      <div className="ai-result-image">
                        <img
                          src={catalogueProduct.image}
                          alt={catalogueProduct.name}
                        />
                      </div>

                      <div className="ai-result-info">
                        <h3>{catalogueProduct.name}</h3>

                        <strong>
                          £{Number(
                            catalogueProduct.price
                          ).toFixed(2)}
                        </strong>

                        <p>{product.description}</p>

                        <span className="ai-view-product">
                          View product
                          <ArrowRight
                            size={17}
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </Link>
                  ) : (
                    <div className="ai-result-info">
                      <h3>{product.name}</h3>

                      <strong>
                        £{Number(product.price).toFixed(2)}
                      </strong>

                      <p>{product.description}</p>

                      {!catalogueLoading && (
                        <small className="ai-product-unavailable">
                          Product details unavailable in the catalogue
                        </small>
                      )}
                    </div>
                  )}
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
