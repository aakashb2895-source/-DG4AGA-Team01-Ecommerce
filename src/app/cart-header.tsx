
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShoppingCart } from "lucide-react";
import { getCartCount } from "@/lib/cart";

export default function CartHeader() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    function updateCount() {
      setCount(getCartCount());
    }

    updateCount();

    window.addEventListener("cart-updated", updateCount);
    window.addEventListener("storage", updateCount);

    return () => {
      window.removeEventListener("cart-updated", updateCount);
      window.removeEventListener("storage", updateCount);
    };
  }, []);

  return (
    <Link
      href="/cart"
      className="header-cart-link"
      aria-label={`Shopping cart, ${count} items`}
    >
      <span className="header-cart-icon">
        <ShoppingCart
          size={29}
          strokeWidth={1.9}
          aria-hidden="true"
        />

        <span className="header-cart-count">
          {count > 99 ? "99+" : count}
        </span>
      </span>

    </Link>
  );
}
