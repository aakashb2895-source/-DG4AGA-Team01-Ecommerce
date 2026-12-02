
"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import ProductRating from "@/app/product-rating";
import StockStatus from "@/app/stock-status";
import CompareCheckbox from "@/app/compare-checkbox";
import Link from "next/link";
import {
  calculateDelivery,
  calculateOrderTotal,
  formatCurrency,
  DELIVERY_ESTIMATE,
  FREE_DELIVERY_THRESHOLD,
} from "@/lib/checkout";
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

type CartRating = {
  id: string;
  stock_quantity: number;
  rating: number | null;
  review_count: number | null;
};

export default function CartPage() {
  const [ratings, setRatings] = useState<
    Record<string, CartRating>
  >({});

  const [ratingsLoading, setRatingsLoading] =
    useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRatings() {
      try {
        const response = await fetch("/api/ai-products", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to load ratings");
        }

        const data = await response.json();

        if (!Array.isArray(data.products)) {
          throw new Error("Invalid product data");
        }

        if (!controller.signal.aborted) {
          setRatings(
            Object.fromEntries(
              data.products.map((product: CartRating) => [
                product.id,
                product,
              ])
            )
          );
        }
      } catch {
        if (!controller.signal.aborted) {
          setRatings({});
        }
      } finally {
        if (!controller.signal.aborted) {
          setRatingsLoading(false);
        }
      }
    }

    void loadRatings();

    return () => controller.abort();
  }, []);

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

  const delivery = calculateDelivery(total);
  const orderTotal = calculateOrderTotal(total);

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

                  {ratingsLoading ? (
                    <small>Loading rating...</small>
                  ) : (
                    <ProductRating
                      productId={product.id}
                      rating={ratings[product.id]?.rating ?? null}
                      reviewCount={ratings[product.id]?.review_count ?? null}
                    />
                  )}

                  <div className="pw-price-stock-row pw-cart-price-stock">
                    <p>£{product.price.toFixed(2)} each</p>

                    {ratingsLoading ? (
                      <span className="pw-stock-status">
                        Checking stock...
                      </span>
                    ) : (
                      <StockStatus
                        quantity={ratings[product.id]?.stock_quantity}
                      />
                    )}
                  </div>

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

                  <CompareCheckbox
                    product={{
                      id: product.id,
                      name: product.name,
                    }}
                  />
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
              <strong>{delivery === 0 ? "FREE" : formatCurrency(delivery)}</strong>
            </div>

            <div className="cart-summary-row">
              <span>Estimated delivery</span>
              <span>{DELIVERY_ESTIMATE}</span>
            </div>

            <p className="cart-note">
              {total >= FREE_DELIVERY_THRESHOLD
                ? "Your order qualifies for free delivery!"
                : `Spend ${formatCurrency(FREE_DELIVERY_THRESHOLD - total)} more for free delivery.`}
            </p>

            <hr />

            <div className="cart-summary-row cart-grand-total">
              <strong>Order Total</strong>
              <strong>{formatCurrency(orderTotal)}</strong>
            </div>

            <Link
              href="/checkout"
              className="checkout-button"
            >
              Proceed to Checkout
            </Link>

            <p className="cart-note">
              Secure demonstration checkout. No real payment is taken.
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
