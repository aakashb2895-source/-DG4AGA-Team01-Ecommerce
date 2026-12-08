
"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import {
  addToCart,
  getCart,
  removeFromCart,
  type CartProductInput,
} from "@/lib/cart";

export default function ProductQuantity({
  product,
}: {
  product: CartProductInput;
}) {
  const [quantity, setQuantity] = useState(0);
  const [inBasket, setInBasket] = useState(0);
  const [message, setMessage] = useState("");

  const inStock = product.stock_quantity > 0;

  useEffect(() => {
    function syncBasket() {
      const item = getCart().find(
        (item) => item.id === product.id
      );

      setInBasket(item?.quantity ?? 0);
    }

    syncBasket();

    window.addEventListener("cart-updated", syncBasket);
    window.addEventListener("storage", syncBasket);

    return () => {
      window.removeEventListener("cart-updated", syncBasket);
      window.removeEventListener("storage", syncBasket);
    };
  }, [product.id]);

  function decrease() {
    setQuantity((current) => Math.max(1, current - 1));
    setMessage("");
  }

  function increase() {
    setQuantity((current) =>
      Math.min(product.stock_quantity, current + 1)
    );
    setMessage("");
  }

  function handleAdd() {
    if (!inStock || quantity < 1) return;

    const added = addToCart(product, quantity);

    if (added) {
      setMessage(
        `${quantity} ${
          quantity === 1 ? "item" : "items"
        } added to Basket`
      );
    } else {
      setMessage("Stock limit reached");
    }
  }

  function handleRemove() {
    removeFromCart(product.id);
    setQuantity(0);
    setMessage("Removed from Basket");
  }

  return (
    <div className="product-purchase">
      <div className="product-quantity-selector">
        {quantity <= 1 ? (
          <button
            type="button"
            onClick={handleRemove}
            disabled={inBasket === 0}
            aria-label="Remove this plant from Basket"
            title="Remove from Basket"
          >
            <Trash2 size={19} strokeWidth={1.8} />
          </button>
        ) : (
          <button
            type="button"
            onClick={decrease}
            aria-label="Decrease quantity"
          >
            −
          </button>
        )}

        <span aria-live="polite">{quantity}</span>

        <button
          type="button"
          onClick={increase}
          disabled={
            !inStock ||
            quantity >= product.stock_quantity
          }
          aria-label="Increase quantity"
        >
          +
        </button>
      </div>

      <button
        type="button"
        className="add-to-cart-button"
        onClick={handleAdd}
        disabled={!inStock || quantity === 0}
      >
        {inStock ? "Add to Basket" : "Out of Stock"}
      </button>

      {message && (
        <p className="cart-feedback" role="status">
          {message}
        </p>
      )}
    </div>
  );
}


