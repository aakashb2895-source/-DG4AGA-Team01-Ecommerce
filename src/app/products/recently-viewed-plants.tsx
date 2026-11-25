"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  getRecentlyViewed,
  clearRecentlyViewed,
} from "@/lib/recently-viewed";

import ProductRating from "@/app/product-rating";
import CompareCheckbox from "@/app/compare-checkbox";
import StockStatus from "@/app/stock-status";
import type { CatalogueProduct } from "./products-catalogue";

export default function RecentlyViewedPlants({
  products,
}: {
  products: CatalogueProduct[];
}) {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    function update() {
      setIds(getRecentlyViewed());
    }

    update();

    window.addEventListener(
      "recently-viewed-updated",
      update
    );

    window.addEventListener("storage", update);

    return () => {
      window.removeEventListener(
        "recently-viewed-updated",
        update
      );

      window.removeEventListener("storage", update);
    };
  }, []);

  const recentlyViewed = ids
    .map((id) => products.find((p) => p.id === id))
    .filter(
      (product): product is CatalogueProduct =>
        product !== undefined
    );

  if (recentlyViewed.length === 0) return null;

  return (
    <section className="pw-recently-viewed">
      <div className="pw-recently-viewed-heading">
        <h2>Recently Viewed Plants</h2>

        <button
          type="button"
          onClick={() => {
            clearRecentlyViewed();
            setIds([]);
          }}
        >
          Clear history
        </button>
      </div>

      <div className="pw-recently-viewed-grid">
        {recentlyViewed.map((product) => (
          <article
            key={product.id}
            className="pw-recently-viewed-card"
          >
            <Link href={`/products/${product.id}`}>
              <img
                src={product.image}
                alt={product.name}
                loading="lazy"
              />
            </Link>

            <div className="pw-recently-viewed-info">
              <span>{product.category}</span>

              <h3>
                <Link href={`/products/${product.id}`}>
                  {product.name}
                </Link>
              </h3>

              <ProductRating
                productId={product.id}
                rating={product.rating}
                reviewCount={product.review_count}
              />

              <div className="pw-price-stock-row">
                <strong>
                  £{product.price.toFixed(2)}
                </strong>

                <StockStatus
                  quantity={product.stock_quantity}
                />
              </div>
              <CompareCheckbox
                product={{
                  id: product.id,
                  name: product.name,
                }}
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
