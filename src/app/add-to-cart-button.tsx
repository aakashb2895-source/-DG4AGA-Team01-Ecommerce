
"use client";

import { useState } from "react";
import { addToCart, type CartProductInput } from "@/lib/cart";

export default function AddToCartButton({
  product,
}: {
  product: CartProductInput;
}) {
  const [message, setMessage] = useState("");

  function handleAdd() {
    const added = addToCart(product);

    setMessage(
      added ? "✓ Added to cart" : "Stock limit reached"
    );
  }

  return (
    <div className="add-to-cart-wrapper">
      <button
        type="button"
        className="add-to-cart-button"
        onClick={handleAdd}
        disabled={product.stock_quantity <= 0}
      >
        {product.stock_quantity <= 0
          ? "Out of Stock"
          : "🛒 Add to Cart"}
      </button>

      {message && (
        <span className="cart-feedback" role="status">
          {message}
        </span>
      )}
    </div>
  );
}
