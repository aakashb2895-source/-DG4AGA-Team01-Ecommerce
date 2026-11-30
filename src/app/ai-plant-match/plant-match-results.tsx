"use client";

import Link from "next/link";

import {
  Sparkles,
  CheckCircle2,
  CircleAlert,
  RotateCcw,
  ArrowRight,
  Sprout,
  PackageCheck,
  Pencil,
  Wallet,
} from "lucide-react";

import AddToCartButton from "../add-to-cart-button";
import WishlistButton from "../wishlist-button";
import ProductRating from "../product-rating";

import type {
  PlantMatchResponse,
} from "@/lib/plant-match/types";

type Props = {
  result: PlantMatchResponse;
  onRestart: () => void;
  onEdit: () => void;
  budget: number | null;
};

export default function PlantMatchResults({
  result,
  onRestart,
  onEdit,
  budget,
}: Props) {
  return (
    <section
      className="pm-results"
      id="plant-match-results"
      aria-live="polite"
    >
      <div className="pm-results-heading">
        <Sparkles size={34} strokeWidth={1.6} />

        <h2>Your personalised plant matches</h2>

        <p>
          {result.products.length
            ? "Discover the plants that best complement your lifestyle."
            : result.message ||
              "No plants match your current preferences."}
        </p>

        {result.products.length > 0 && (
          <div className="pm-results-count">
            <Sprout size={17} />

            {result.products.length} personalised
            {result.products.length === 1
              ? " recommendation"
              : " recommendations"}
          </div>
        )}
      </div>

      <div className="pm-budget-summary">
        <div className="pm-budget-title">
          <Wallet size={20} />

          <strong>
            {budget === null
              ? "No budget limit"
              : `Your maximum budget: £${budget.toFixed(2)}`}
          </strong>
        </div>

        {budget !== null &&
          result.products.length > 0 &&
          result.products.every(
            (product) => product.price <= budget
          ) && (
            <div className="pm-budget-confirmation">
              <CheckCircle2 size={17} />
              All recommended plants are within your budget.
            </div>
          )}
      </div>

      {result.products.length > 0 ? (
        <div className="pm-results-grid">
          {result.products.map((product) => (
            <article
              key={product.id}
              className="pm-product-card"
            >
              <div className="pm-product-image-wrap">
                <Link
                  href={`/products/${product.id}`}
                  className="pm-product-image-link"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.image}
                    alt={product.name}
                    className="pm-product-image"
                    loading="lazy"
                  />
                </Link>

                {product.match_score !== null && (
                  <div className="pm-match-badge">
                    <Sparkles size={15} />
                    {product.match_score}% Match
                  </div>
                )}

                <div className="pm-product-wishlist">
                  <WishlistButton product={product} />
                </div>
              </div>

              <div className="pm-product-content">
                <span className="pm-product-category">
                  {product.category}
                </span>

                <Link
                  href={`/products/${product.id}`}
                  className="pm-product-name"
                >
                  {product.name}
                </Link>

                <ProductRating
                  productId={product.id}
                  rating={product.rating}
                  reviewCount={product.review_count}
                />

                <div className="pm-product-price-row">
                  <strong className="pm-product-price">
                    £{product.price.toFixed(2)}
                  </strong>

                  <span className="pm-product-stock">
                    <PackageCheck size={16} />
                    {product.stock_quantity > 0
                      ? `${product.stock_quantity} in stock`
                      : "Out of stock"}
                  </span>
                </div>

                {product.match_score !== null && (
                  <div className="pm-score-section">
                    <div className="pm-score-label">
                      <span>Compatibility score</span>
                      <strong>{product.match_score}%</strong>
                    </div>

                    <div
                      className="pm-score-track"
                      role="progressbar"
                      aria-label="Plant compatibility score"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={product.match_score}
                    >
                      <div
                        className="pm-score-fill"
                        style={{
                          width: `${product.match_score}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="pm-explanation">
                  <div className="pm-explanation-title">
                    <Sparkles size={18} />
                    <strong>Why this plant?</strong>
                  </div>

                  <p>{product.explanation}</p>
                </div>

                {product.reasons.length > 0 && (
                  <div className="pm-preferences">
                    <h3>Your preferences</h3>

                    {product.reasons.map((reason) => (
                      <div
                        key={reason.field}
                        className={
                          `pm-reason ${
                            reason.matched
                              ? "pm-reason-matched"
                              : "pm-reason-unmatched"
                          }`
                        }
                      >
                        {reason.matched ? (
                          <CheckCircle2 size={18} />
                        ) : (
                          <CircleAlert size={18} />
                        )}

                        <div>
                          <strong>{reason.label}</strong>
                          <span>{reason.value}</span>

                          {!reason.matched && (
                            <small>
                              Not a confirmed match
                            </small>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pm-product-actions">
                  <AddToCartButton product={product} />

                  <Link
                    href={`/products/${product.id}`}
                    className="pm-view-product"
                  >
                    View Product
                    <ArrowRight size={17} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="pm-empty-results">
          <Sprout size={48} strokeWidth={1.3} />

          <h3>Let&apos;s find another match</h3>

          <p>
            Try adjusting your preferences or increasing
            your budget to discover more plants.
          </p>
        </div>
      )}

      {result.products.length > 0 && (
        <div className="pm-results-note">
          <p>
            {result.mode === "gemini"
              ? "Personalised explanations powered by Gemini AI."
              : "Recommendations explained using catalogue-based matching."}
          </p>

          <p>
            Match scores reflect compatibility with your
            selected weighted preferences, not a guarantee
            of plant survival.
          </p>
        </div>
      )}

      <div className="pm-results-footer">
        <button
          type="button"
          className="pm-button pm-button-secondary"
          onClick={onEdit}
        >
          <Pencil size={17} />
          Edit Preferences
        </button>

        <button
          type="button"
          className="pm-button pm-button-secondary"
          onClick={onRestart}
        >
          <RotateCcw size={18} />
          Start Again
        </button>

        <Link
          href="/products"
          className="pm-button pm-button-primary"
        >
          Explore All Plants
          <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  );
}
