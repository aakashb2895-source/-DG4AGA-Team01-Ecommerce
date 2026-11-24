
"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

import Link from "next/link";
import AddToCartButton from "@/app/add-to-cart-button";
import { Scale, X, Plus, Trash2 } from "lucide-react";

import {
  getCompareProducts,
  removeFromCompare,
  clearCompare,
  subscribeToCompare,
  getCompareSnapshot,
  getCompareServerSnapshot,
} from "@/lib/compare";

type Plant = {
  id: string;
  name: string;
  image: string;
  category: string;
  price: number;
  stock_quantity: number;
  rating: number | null;
  review_count: number | null;
  short_description: string | null;
  origin: string | null;
  size: string | null;
  care: string | null;
  light_requirements: string | null;
  watering: string | null;
  soil_type: string | null;
  care_level: string | null;
};

export default function ComparePage() {
  const snapshot = useSyncExternalStore(
    subscribeToCompare,
    getCompareSnapshot,
    getCompareServerSnapshot
  );

  const selected = snapshot ? getCompareProducts() : [];

  const [catalogue, setCatalogue] = useState<Plant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      try {
        const response = await fetch("/api/ai-products", {
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok || !Array.isArray(data.products)) {
          throw new Error(
            data.error || "Unable to load plants."
          );
        }

        setCatalogue(data.products);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load plants."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => controller.abort();
  }, []);

  const products = selected.map((item) => ({
    ...item,
    details: catalogue.find(
      (plant) => plant.id === item.id
    ),
  }));

  const attributes: {
    label: string;
    key: keyof Plant;
  }[] = [
    { label: "Category", key: "category" },
    { label: "Description", key: "short_description" },
    { label: "Origin", key: "origin" },
    { label: "Size", key: "size" },
    { label: "Care", key: "care" },
    { label: "Light Requirements", key: "light_requirements" },
    { label: "Watering", key: "watering" },
    { label: "Soil Type", key: "soil_type" },
    { label: "Care Level", key: "care_level" },
  ];

  return (
    <section className="compare-page">
      <nav className="product-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/products">All Plants</Link>
        <span>/</span>
        <span>Compare Plants</span>
      </nav>

      <div className="compare-page-heading">
        <div>
          <h1>
            <Scale size={30} aria-hidden="true" />
            Compare Plants
          </h1>

          <p>
            Compare plant characteristics and find the
            perfect plants for your space.
          </p>
        </div>

        <span className="compare-counter">
          {selected.length} / 4 plants selected
        </span>
      </div>

      <div className="compare-toolbar">
        <Link href="/products" className="compare-add-link">
          <Plus size={18} aria-hidden="true" />
          Browse Plants
        </Link>

        {selected.length > 0 && (
          <button
            type="button"
            className="compare-clear-button"
            onClick={clearCompare}
          >
            <Trash2 size={17} aria-hidden="true" />
            Clear All
          </button>
        )}
      </div>

      {selected.length === 0 ? (
        <div className="compare-empty">
          <Scale size={56} aria-hidden="true" />

          <h2>No plants selected</h2>

          <p>
            Visit a product page and select Add to Compare
            to start comparing your favourite plants.
          </p>

          <Link href="/products" className="compare-shop-link">
            Explore Plants
          </Link>
        </div>
      ) : loading ? (
        <p role="status">Loading plant information...</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : (
        <div
          className="compare-table-container"
          tabIndex={0}
          aria-label="Scrollable plant comparison table"
        >
          <table className="compare-table">
            <caption className="compare-visually-hidden">
              Comparison of selected plants
            </caption>

            <thead>
              <tr>
                <th scope="col">Plant Features</th>

                {products.map((item) => (
                  <th scope="col" key={item.id}>
                    <div className="compare-product-card">
                      <button
                        type="button"
                        className="compare-remove-button"
                        onClick={() => removeFromCompare(item.id)}
                        aria-label={`Remove ${item.name}`}
                      >
                        <X size={20} />
                      </button>

                      {item.details?.image && (
                        <img
                          src={item.details.image}
                          alt={item.name}
                          className="compare-product-image"
                        />
                      )}

                      <h2>{item.name}</h2>

                      {item.details ? (
                        <Link
                          href={`/products/${item.id}`}
                          className="compare-view-product"
                        >
                          View Product
                        </Link>
                      ) : (
                        <p>Product no longer available</p>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              <tr>
                <th scope="row">Price</th>

                {products.map((item) => (
                  <td key={item.id} className="compare-price">
                    {item.details
                      ? `£${Number(item.details.price).toFixed(2)}`
                      : "Unavailable"}
                  </td>
                ))}
              </tr>

              <tr>
                <th scope="row">Customer Rating</th>

                {products.map((item) => (
                  <td key={item.id}>
                    {item.details?.rating != null ? (
                      <>
                        <span className="compare-rating">
                          ★ {item.details.rating.toFixed(1)} / 5
                        </span>

                        <p>
                          ({item.details.review_count ?? 0} reviews)
                        </p>
                      </>
                    ) : (
                      "Rating unavailable"
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <th scope="row">Availability</th>

                {products.map((item) => (
                  <td key={item.id}>
                    {!item.details ? (
                      "Unavailable"
                    ) : item.details.stock_quantity > 0 ? (
                      <span className="compare-in-stock">
                        In stock
                      </span>
                    ) : (
                      <span className="compare-out-of-stock">
                        Out of stock
                      </span>
                    )}
                  </td>
                ))}
              </tr>

              {attributes.map((attribute) => (
                <tr key={attribute.key}>
                  <th scope="row">{attribute.label}</th>

                  {products.map((item) => (
                    <td key={item.id}>
                      {item.details?.[attribute.key] ||
                        "Information unavailable"}
                    </td>
                  ))}
                </tr>
              ))}

              <tr>
                <th scope="row">Shop</th>

                {products.map((item) => (
                  <td key={item.id}>
                    {item.details && (
                      <div className="compare-purchase-actions">
                        <AddToCartButton
                          product={{
                            id: item.details.id,
                            name: item.details.name,
                            price: Number(item.details.price),
                            image: item.details.image,
                            category: item.details.category,
                            stock_quantity: item.details.stock_quantity,
                          }}
                        />

                        <Link
                          href={`/products/${item.id}`}
                          className="compare-shop-link"
                        >
                          View Product
                        </Link>
                      </div>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
