
"use client";

import { useEffect, useState } from "react";
import {
  isInWishlist,
  toggleWishlist,
  type WishlistProduct,
} from "@/lib/wishlist";

export default function WishlistButton({
  product,
}: {
  product: WishlistProduct;
}) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(isInWishlist(product.id));

    const update = () => setSaved(isInWishlist(product.id));

    window.addEventListener("wishlist-updated", update);
    return () => window.removeEventListener("wishlist-updated", update);
  }, [product.id]);

  function handleClick() {
    setSaved(toggleWishlist(product));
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
