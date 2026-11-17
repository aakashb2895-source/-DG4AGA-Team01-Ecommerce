
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  getWishlist,
  toggleWishlist,
  type WishlistProduct,
} from "@/lib/wishlist";

export default function WishlistPage() {
  const [items, setItems] = useState<WishlistProduct[]>([]);

  useEffect(() => {
    const update = () => setItems(getWishlist());

    update();

    window.addEventListener("wishlist-updated", update);
    return () => window.removeEventListener("wishlist-updated", update);
  }, []);

  function removeProduct(product: WishlistProduct) {
    toggleWishlist(product);
  }

  return (
    <section className="section">
      <span className="eyebrow">Your favourites</span>
      <h1>My Wishlist ♡</h1>

      {items.length === 0 ? (
        <div className="wishlist-empty">
          <h2>Your wishlist is empty</h2>
          <p>Save your favourite plants to find them later.</p>
          <Link href="/products" className="button primary">
            Explore Plants
          </Link>
        </div>
      ) : (
        <>
          <p>{items.length} saved plants</p>

          <div className="grid products">
            {items.map((product) => (
              <article className="product" key={product.id}>
                <div className="product-image">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="product-photo"
                  />
                </div>

                <span>{product.category}</span>
                <h2>{product.name}</h2>

                <div className="product-meta">
                  <strong>£{product.price.toFixed(2)}</strong>
                </div>

                <button
                  type="button"
                  className="remove-wishlist"
                  onClick={() => removeProduct(product)}
                >
                  Remove from Wishlist
                </button>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
