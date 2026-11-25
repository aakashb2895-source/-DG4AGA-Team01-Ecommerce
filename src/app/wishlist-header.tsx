
"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useSyncExternalStore } from "react";
import { getWishlist } from "@/lib/wishlist";

function subscribe(callback: () => void) {
  window.addEventListener("wishlist-updated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("wishlist-updated", callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot() {
  return getWishlist().length;
}

function getServerSnapshot() {
  return 0;
}

export default function WishlistHeader() {
  const count = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  return (
    <Link
      href="/wishlist"
      className="header-wishlist-link"
      aria-label={`Wishlist, ${count} items`}
    >
      <span className="header-cart-icon">
        <Heart
          size={25}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span className="header-cart-count">
          {count > 99 ? "99+" : count}
        </span>
      </span>

      <span>Wishlist</span>
    </Link>
  );
}
