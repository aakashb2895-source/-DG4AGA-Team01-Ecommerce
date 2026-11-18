
"use client";

import { useSyncExternalStore } from "react";
import {
  isInWishlist,
  toggleWishlist,
  type WishlistProduct,
} from "@/lib/wishlist";

function subscribeToWishlist(callback: () => void) {
  window.addEventListener("wishlist-updated", callback);

  return () => {
    window.removeEventListener("wishlist-updated", callback);
  };
}

function getWishlistSnapshot() {
  return localStorage.getItem("plantwise-wishlist") ?? "";
}

function getServerSnapshot() {
  return "";
}

export default function WishlistButton({
  product,
}: {
  product: WishlistProduct;
}) {
  const wishlistSnapshot = useSyncExternalStore(
    subscribeToWishlist,
    getWishlistSnapshot,
    getServerSnapshot
  );

  const saved = wishlistSnapshot
    ? isInWishlist(product.id)
    : false;

  function handleClick() {
    toggleWishlist(product);
  }

  return (
    <button
      type="button"
      className={`wishlist-button ${saved ? "saved" : ""}`}
      onClick={handleClick}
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
  );
}
