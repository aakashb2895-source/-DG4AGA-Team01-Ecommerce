
"use client";

import WishlistButton from "@/app/wishlist-button";
import { useEffect, useState } from "react";
import Link from "next/link";
import ProductRating from "@/app/product-rating";
import CompareCheckbox from "@/app/compare-checkbox";
import StockStatus from "@/app/stock-status";
import {
  Heart,
  Share2,
  ChevronRight,
  Leaf,
  ArrowRight,
} from "lucide-react";

import {
  getWishlist,
  toggleWishlist,
  type WishlistProduct,
} from "@/lib/wishlist";

import AddToCartButton from "@/app/add-to-cart-button";

import {
  getWishlistProducts,
  type WishlistStockProduct,
} from "./wishlist-products";

import "./wishlist.css";

export default function WishlistPage() {
  const [items, setItems] = useState<WishlistProduct[]>([]);
  const [products, setProducts] = useState<
    Record<string, WishlistStockProduct>
  >({});
  const [loading, setLoading] = useState(true);
  const [stockError, setStockError] = useState("");
  const [shareMessage, setShareMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function update() {
      const saved = getWishlist();

      if (!active) return;
      setItems(saved);
      setLoading(true);
      setStockError("");

      try {
        const fresh = await getWishlistProducts(
          saved.map((item) => item.id)
        );

        if (!active) return;

        setProducts(
          Object.fromEntries(
            fresh.map((product) => [product.id, product])
          )
        );
      } catch {
        if (active) {
          setProducts({});
          setStockError(
            "Unable to check stock availability. Please try again."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void update();

    window.addEventListener("wishlist-updated", update);

    return () => {
      active = false;
      window.removeEventListener("wishlist-updated", update);
    };
  }, []);

  function removeProduct(product: WishlistProduct) {
    toggleWishlist(product);
  }

  async function shareWishlist() {
    const text = [
      "My PlantWISE Wishlist",
      ...items.map(
        (item) => `${item.name} - £${item.price.toFixed(2)}`
      ),
    ].join("\n");

    try {
      if (navigator.share) {
        await navigator.share({
          title: "My PlantWISE Wishlist",
          text,
        });
      } else {
        await navigator.clipboard.writeText(text);
        setShareMessage("Wishlist copied!");
      }
    } catch {
      setShareMessage("Unable to share wishlist");
    }
  }

  return (
    <main className="pw-wishlist">
      <div className="pw-wishlist-container">
        <nav
          className="pw-wishlist-breadcrumb"
          aria-label="Breadcrumb"
        >
          <Link href="/">Home</Link>
          <ChevronRight size={16} />
          <span>My Wishlist</span>
        </nav>

        <div className="pw-wishlist-header">
          <div className="pw-wishlist-heading">
            <Heart size={45} strokeWidth={1.8} />
            <div>
              <h1>My Wishlist</h1>
              <p>
                {items.length}{" "}
                {items.length === 1 ? "saved plant" : "saved plants"}
              </p>
            </div>
          </div>

          {items.length > 0 && (
            <div className="pw-share-area">
              <button
                type="button"
                className="pw-share-button"
                onClick={shareWishlist}
              >
                <Share2 size={19} />
                Share Wishlist
              </button>
              {shareMessage && (
                <span role="status">{shareMessage}</span>
              )}
            </div>
          )}
        </div>

        {stockError && (
          <p role="alert" className="pw-wishlist-feedback">
            {stockError}
          </p>
        )}

        {items.length === 0 ? (
          <div className="pw-wishlist-empty">
            <Heart size={50} />
            <h2>Your wishlist is empty</h2>
            <p>
              Save your favourite plants to find them here later.
            </p>
            <Link href="/products" className="pw-empty-link">
              Explore Plants <ArrowRight size={18} />
            </Link>
          </div>
        ) : (
          <div className="pw-wishlist-grid">
            {items.map((product) => {
              const current = products[product.id];
              const stock = current?.stock_quantity;

              return (
                <article
                  className="pw-wishlist-card"
                  key={product.id}
                >
                  <div className="pw-wishlist-image">
                    <Link
                      href={`/products/${product.id}`}
                      className="pw-wishlist-product-link"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                      />
                    </Link>

                    
<WishlistButton product={product} />

                  </div>

                  <div className="pw-wishlist-info">
                    <span className="pw-wishlist-category">
                      {product.category}
                    </span>

                    <h2>
                      <Link href={`/products/${product.id}`}>
                        {current?.name ?? product.name}
                      </Link>
                    </h2>

                    {loading ? (
                      <small>Loading rating...</small>
                    ) : (
                      <ProductRating
                        productId={product.id}
                        rating={current?.rating ?? null}
                        reviewCount={current?.review_count ?? null}
                      />
                    )}

                    <div className="pw-wishlist-bottom">
                      <div className="pw-wishlist-price-row pw-price-stock-row">
                        <strong>
                          £{(current?.price ?? product.price).toFixed(2)}
                        </strong>

                        {loading ? (
                          <span className="pw-stock-status">
                            Checking stock...
                          </span>
                        ) : (
                          <StockStatus quantity={stock} />
                        )}
                      </div>

                      {current && !loading ? (
                        <AddToCartButton
                          product={{
                            id: product.id,
                            name: current.name,
                            price: current.price,
                            image: product.image,
                            category: product.category,
                            stock_quantity: current.stock_quantity,
                          }}
                        />
                      ) : (
                        <button
                          type="button"
                          className="pw-wishlist-cart"
                          disabled
                        >
                          {loading
                            ? "Checking availability..."
                            : "Unavailable"}
                        </button>
                      )}

                      <CompareCheckbox
                        product={{
                          id: product.id,
                          name: current?.name ?? product.name,
                        }}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <section className="pw-wishlist-promo">
          <div className="pw-wishlist-promo-content">
            <h2>
              <Leaf size={32} />
              More plants to love?
            </h2>
            <p>
              Explore our full collection and add your favourites
              to your Wishlist.
            </p>
            <Link href="/products">
              Browse All Plants <ArrowRight size={20} />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}



