"use client";

import { useState, useSyncExternalStore } from "react";

import {
  isInWishlist,
  toggleWishlist,
  getWishlistSnapshot,
  isWishlistReady,
  type WishlistProduct,
} from "@/lib/wishlist";

function subscribe(callback: () => void) {
  window.addEventListener("wishlist-updated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("wishlist-updated", callback);
    window.removeEventListener("storage", callback);
  };
}

function getServerSnapshot() {
  return "[]";
}

export default function WishlistButton({
  product,
}: {
  product: WishlistProduct;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useSyncExternalStore(
    subscribe,
    getWishlistSnapshot,
    getServerSnapshot
  );

  const ready = useSyncExternalStore(
    subscribe,
    isWishlistReady,
    () => false
  );

  const saved = isInWishlist(product.id);

  async function handleClick() {
    if (busy || !ready) return;

    setBusy(true);
    setError("");

    try {
      await toggleWishlist(product);
    } catch {
      setError("Unable to update wishlist. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={`wishlist-button ${saved ? "saved" : ""}`}
        onClick={handleClick}
        disabled={busy || !ready}
        aria-label={
          saved
            ? `Remove ${product.name} from wishlist`
            : `Add ${product.name} to wishlist`
        }
        aria-pressed={saved}
        title={saved ? "Remove from wishlist" : "Add to wishlist"}
      >
        {saved ? "♥" : "♡"}
      </button>

      {error && (
        <span role="alert" className="pw-wishlist-feedback">
          {error}
        </span>
      )}
    </>
  );
}
