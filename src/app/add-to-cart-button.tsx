

"use client";

import { useEffect, useState } from "react";
import { Trash2, Minus, Plus } from "lucide-react";
import {
  addToCart,
  getCart,
  removeFromCart,
  updateCartQuantity,
  type CartProductInput,
} from "@/lib/cart";

export default function AddToCartButton({
  product,
}: {
  product: CartProductInput;
}) {
  const [quantity, setQuantity] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    function syncCart() {
      const item = getCart().find(
        (item) => item.id === product.id
      );

      setQuantity(item?.quantity ?? 0);
    }

    syncCart();

    window.addEventListener("cart-updated", syncCart);
    window.addEventListener("storage", syncCart);

    return () => {
      window.removeEventListener("cart-updated", syncCart);
      window.removeEventListener("storage", syncCart);
    };
  }, [product.id]);

  function handleAdd() {
    const added = addToCart(product);

    setMessage(
      added ? "" : "Stock limit reached"
    );
  }

  function handleIncrease() {
    const added = addToCart(product);

    if (!added) {
      setMessage("Stock limit reached");
    } else {
      setMessage("");
    }
  }

  function handleDecrease() {
    if (quantity <= 1) {
      removeFromCart(product.id);
    } else {
      updateCartQuantity(product.id, quantity - 1);
    }

    setMessage("");
  }

  const inStock = product.stock_quantity > 0;

  return (
    <div className="add-to-cart-wrapper">
      {!inStock ? (
        <button
          type="button"
          className="add-to-cart-button"
          disabled
        >
          Out of Stock
        </button>
      ) : quantity === 0 ? (
        <button
          type="button"
          className="add-to-cart-button"
          onClick={handleAdd}
        >
          Add to Basket
        </button>
      ) : (
        <div className="basket-quantity-control">
          <button
            type="button"
            onClick={handleDecrease}
            aria-label={
              quantity === 1
                ? "Remove from Basket"
                : "Decrease quantity"
            }
            title={
              quantity === 1
                ? "Remove from Basket"
                : "Decrease quantity"
            }
          >
            {quantity === 1 ? (
              <Trash2 size={19} strokeWidth={1.8} />
            ) : (
              <Minus size={19} strokeWidth={1.8} />
            )}
          </button>

          <span aria-live="polite">{quantity}</span>

          <button
            type="button"
            onClick={handleIncrease}
            disabled={
              quantity >= product.stock_quantity
            }
            aria-label="Increase quantity"
            title="Increase quantity"
          >
            <Plus size={19} strokeWidth={1.8} />
          </button>
        </div>
      )}

      {message && (
        <span className="cart-feedback" role="status">
          {message}
        </span>
      )}
    </div>
  );
}
