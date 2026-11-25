"use client";

import { useEffect, useRef, useState } from "react";
import PRODUCTS from "../../data/plants.json";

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

export default function Page() {
  const worker = useRef(null);

  // Search input
  const [query, setQuery] = useState("");

  // AI status
  const [status, setStatus] = useState(
    "Ready to search. The first search may take longer while the AI model downloads."
  );

  // Search results
  const [results, setResults] = useState([]);

  // Loading state
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(null);

  // Create AI Web Worker
  useEffect(() => {
    const aiWorker = new Worker(
      new URL("./worker.js", import.meta.url),
      { type: "module" }
    );

    worker.current = aiWorker;

    aiWorker.onmessage = ({ data }) => {
      if (data.type === "progress") {
        const progress = data.progress?.progress;

        if (Number.isFinite(progress)) {
          setLoadingProgress(
            Math.max(0, Math.min(100, progress))
          );
        }

        setStatus("Downloading AI model...");
      }

      if (data.type === "result") {
        setResults(data.ranked);
        setIsLoading(false);
        setLoadingProgress(null);

        if (data.ranked.length === 0) {
          setStatus(
            "No relevant plants found. Try describing an indoor plant, succulent, or another type of plant."
          );
        } else {
          setStatus(
            "Search complete. Plant recommendations are ready."
          );
        }
      }

      if (data.type === "error") {
        setIsLoading(false);
        setLoadingProgress(null);
        setResults([]);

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

  // Start AI search
  function search() {
    if (!query.trim() || isLoading || !worker.current) {
      return;
    }

    setIsLoading(true);
    setLoadingProgress(null);
    setResults([]);

    setStatus("Preparing your plant recommendations...");

    worker.current.postMessage({
      query: query.trim(),
      products: PRODUCTS,
    });
  }

  return (
    <>
      {/* Keyboard accessibility */}
      <style>{`
        #plant-search:focus-visible,
        #plant-search-button:focus-visible {
          outline: 3px solid #087f70;
          outline-offset: 3px;
        }

        #plant-search-button:disabled {
          cursor: not-allowed;
          opacity: 0.6;
        }
      `}</style>

      <main
        style={{
          maxWidth: 850,
          margin: "0 auto",
          padding: 40,
        }}
      >
        {/* Page heading */}
        <p
          style={{
            color: "#159e8c",
            fontWeight: 700,
          }}
        >
          BROWSER AI
        </p>

        <h1>Semantic product search</h1>

        <p>
          No API key. The query is processed locally
          after the model downloads.
        </p>

        {/* Accessible search field */}
        <label
          htmlFor="plant-search"
          style={{
            display: "block",
            fontWeight: 600,
            marginTop: 24,
            marginBottom: 10,
          }}
        >
          Describe your ideal plant
        </label>

        <textarea
          id="plant-search"
          value={query}
          onChange={(event) =>
            setQuery(event.target.value)
          }
          placeholder="Please describe the type of plant you are looking for."
          aria-describedby="plant-search-help"
          rows={4}
          style={{
            width: "100%",
            padding: 14,
            fontSize: 17,
            boxSizing: "border-box",
            border: "1px solid #777",
            borderRadius: 6,
          }}
        />

        {/* Helpful instructions */}
        <p
          id="plant-search-help"
          style={{
            fontSize: 14,
            color: "#555",
            marginTop: 8,
          }}
        >
          Include details such as lighting conditions,
          watering needs, or room type.
        </p>

        {/* Search button */}
        <button
          id="plant-search-button"
          type="button"
          onClick={search}
          disabled={!query.trim() || isLoading}
          aria-busy={isLoading}
          style={{
            marginTop: 14,
            padding: "12px 20px",
            borderRadius: 6,
          }}
        >
          {isLoading
            ? "Searching..."
            : "Find matching products"}
        </button>

        {/* AI loading indicator */}
        {isLoading && (
          <div
            aria-label="AI search is processing"
            aria-busy="true"
            style={{
              marginTop: 20,
              padding: 20,
              background: "#edf4f7",
              borderRadius: 8,
            }}
          >
            <p style={{ fontWeight: 600 }}>
              AI is preparing your plant recommendations...
            </p>

            {loadingProgress !== null ? (
              <>
                <div
                  role="progressbar"
                  aria-label="AI model download progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(
                    loadingProgress
                  )}
                  style={{
                    width: "100%",
                    height: 12,
                    background: "#dce7e4",
                    borderRadius: 8,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${loadingProgress}%`,
                      height: "100%",
                      background: "#159e8c",
                      transition: "width 0.3s ease",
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

            <p
              style={{
                fontSize: 14,
                color: "#555",
              }}
            >
              The first search may take longer while
              the AI model downloads.
            </p>
          </div>
        )}

        {/* Accessible status announcements */}
        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          style={{
            color: "#087f70",
            marginTop: 20,
          }}
        >
          {status}
        </p>

        {/* Accessible search results */}
        <section
          aria-label="AI search results"
          aria-busy={isLoading}
        >
          {results.map((product, index) => {
            const review = evaluateRiskReview(query, product.score);
            const isReview = review.decision === "REVIEW";

            return (
              <article
                key={product.id}
                style={{
                  background: "#edf4f7",
                  marginTop: 12,
                  padding: 16,
                  borderRadius: 8,
                }}
              >
                <h2
                  style={{
                    fontSize: 20,
                    marginTop: 0,
                    marginBottom: 8,
                  }}
                >
                  {index + 1}. {product.name}
                </h2>

                <div style={{ marginBottom: 10 }}>
                  <strong>
                    £{Number(product.price).toFixed(2)}
                  </strong>
                  {" - Similarity score: "}
                  {(product.score * 100).toFixed(1)}%
                </div>

                <div
                  style={{
                    marginBottom: 10,
                    padding: "8px 10px",
                    borderRadius: 6,
                    fontSize: 13,
                    backgroundColor: isReview ? "#fef3c7" : "#dcfce7",
                    color: isReview ? "#92400e" : "#166534",
                    border: `1px solid ${isReview ? "#f59e0b" : "#22c55e"}`,
                  }}
                >
                  <strong>Rule Recommendation: {review.decision}</strong>
                  <div>{review.reason}</div>
                  <small>Rule-based prototype — user makes the final decision.</small>
                </div>

                <p style={{ marginBottom: 0 }}>
                  {product.description}
                </p>
              </article>
            );
          })}
        </section>
      </main>
    </>
  );
}
