
"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  getCart,
  removeFromCart,
  updateCartQuantity,
  type CartProduct,
} from "@/lib/cart";

function subscribeToCart(callback: () => void) {
  window.addEventListener("cart-updated", callback);

  return () => {
    window.removeEventListener("cart-updated", callback);
  };
}

function getCartSnapshot() {
  return localStorage.getItem("plantwise-cart") ?? "";
}

function getServerSnapshot() {
  return "";
}

export default function CartPage() {
  const cartSnapshot = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerSnapshot
  );

  const loaded = useSyncExternalStore(
    subscribeToCart,
    () => true,
    () => false
  );

  const items: CartProduct[] = loaded
    ? getCart()
    : [];

  void cartSnapshot;

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const count = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  if (!loaded) {
    return (
      <section className="section">
        <h1>Shopping Cart</h1>
        <p>Loading your cart...</p>
      </section>
    );
  }

  return (
    <section className="section">
      <span className="eyebrow">PlantWISE Shopping</span>
      <h1>Shopping Cart 🛒</h1>

      {items.length === 0 ? (
        <div className="wishlist-empty">
          <h2>Your cart is empty</h2>
          <p>Explore our collection and add your favourite plants.</p>
          <Link href="/products" className="button primary">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {items.map((product) => (
              <article className="cart-item" key={product.id}>
                <img
                  src={product.image}
                  alt={product.name}
                  className="cart-item-image"
                />

                <div className="cart-item-details">
                  <span className="eyebrow">{product.category}</span>
                  <h2>{product.name}</h2>

                  <p>£{product.price.toFixed(2)} each</p>

                  <div className="cart-quantity">
                    <button
                      type="button"
                      onClick={() =>
                        updateCartQuantity(
                          product.id,
                          product.quantity - 1
                        )
                      }
                      disabled={product.quantity <= 1}
                      aria-label={`Decrease quantity of ${product.name}`}
                    >
                      −
                    </button>

                    <span>{product.quantity}</span>

                    <button
                      type="button"
                      onClick={() =>
                        updateCartQuantity(
                          product.id,
                          product.quantity + 1
                        )
                      }
                      disabled={
                        product.quantity >= product.stock_quantity
                      }
                      aria-label={`Increase quantity of ${product.name}`}
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    className="cart-remove"
                    onClick={() => removeFromCart(product.id)}
                  >
                    Remove
                  </button>
                </div>

                <strong className="cart-item-total">
                  £{(product.price * product.quantity).toFixed(2)}
                </strong>
              </article>
            ))}
          </div>

          <aside className="cart-summary">
            <h2>Order Summary</h2>

            <div className="cart-summary-row">
              <span>Items ({count})</span>
              <strong>£{total.toFixed(2)}</strong>
            </div>

            <div className="cart-summary-row">
              <span>Delivery</span>
              <span>Calculated at checkout</span>
            </div>

            <hr />

            <div className="cart-summary-row cart-grand-total">
              <strong>Subtotal</strong>
              <strong>£{total.toFixed(2)}</strong>
            </div>

            <button
              type="button"
              className="checkout-button"
              disabled
              title="Checkout is not available yet"
            >
              Checkout — Coming Soon
            </button>

            <p className="cart-note">
              Checkout will be available in a future development step.
              No payment is taken.
            </p>

            <Link href="/products" className="continue-shopping">
              ← Continue Shopping
            </Link>
          </aside>
        </div>
      )}
    </section>
  );
}
