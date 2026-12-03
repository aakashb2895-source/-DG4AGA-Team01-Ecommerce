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
  syncCartWithLiveProducts,
  updateCartQuantity,
  type CartProduct,
  type LiveProductData,
} from "@/lib/cart";

function subscribeToCart(callback: () => void) {
  window.addEventListener("cart-updated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("cart-updated", callback);
    window.removeEventListener("storage", callback);
  };
}

function getCartSnapshot() {
  return localStorage.getItem("plantwise-cart") ?? "";
}

function getServerSnapshot() {
  return "";
}

type CartProductMeta = LiveProductData & {
  rating: number | null;
  review_count: number | null;
};

export default function CartPage() {
  const [liveProducts, setLiveProducts] = useState<
    Record<string, CartProductMeta>
  >({});

  const [productsLoading, setProductsLoading] = useState(true);
  const [apiError, setApiError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadLiveProducts() {
      try {
        const response = await fetch("/api/ai-products", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to load product data");
        }

        const data = await response.json();

        if (!Array.isArray(data.products)) {
          throw new Error("Invalid product data");
        }

        if (!controller.signal.aborted) {
          const productMap: Record<string, CartProductMeta> =
            Object.fromEntries(
              data.products.map((product: CartProductMeta) => [
                product.id,
                {
                  id: product.id,
                  name: product.name,
                  price: Number(product.price),
                  stock_quantity: Math.floor(Number(product.stock_quantity)),
                  rating: product.rating ?? null,
                  review_count: product.review_count ?? null,
                },
              ])
            );

          setLiveProducts(productMap);
          setApiError(false);
          syncCartWithLiveProducts(productMap);
        }
      } catch {
        if (!controller.signal.aborted) {
          setLiveProducts({});
          setApiError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setProductsLoading(false);
        }
      }
    }

    void loadLiveProducts();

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

  const rawItems: CartProduct[] = loaded ? getCart() : [];

  void cartSnapshot;

  // Only render verified items with live Supabase price and stock >= 1
  const items: CartProduct[] =
    apiError || productsLoading
      ? []
      : rawItems.reduce<CartProduct[]>((verified, item) => {
          const live = liveProducts[item.id];
          if (!live) return verified;

          const liveStock = Math.floor(Number(live.stock_quantity));
          const livePrice = Number(live.price);

          // Do not convert 0 stock to 1; exclude out-of-stock items
          if (
            !Number.isFinite(liveStock) ||
            liveStock < 1 ||
            !Number.isFinite(livePrice) ||
            livePrice < 0
          ) {
            return verified;
          }

          const safeQuantity = Math.max(
            1,
            Math.min(Math.floor(item.quantity), liveStock)
          );

          verified.push({
            ...item,
            name: live.name ?? item.name,
            price: livePrice,
            stock_quantity: liveStock,
            quantity: safeQuantity,
          });

          return verified;
        }, []);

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

  if (!loaded || productsLoading) {
    return (
      <section className="section">
        <span className="eyebrow">PlantWISE Shopping</span>
        <h1>Shopping Cart 🛒</h1>
        <p>Verifying live product prices and stock...</p>
      </section>
    );
  }


  if (apiError) {
    return (
      <section className="section">
        <span className="eyebrow">PlantWISE Shopping</span>
        <h1>Shopping Cart 🛒</h1>
        <div
          role="alert"
          className="wishlist-empty"
          style={{ border: "1px solid #dc2626", padding: "1.5rem" }}
        >
          <h2>Unable to verify live prices and stock</h2>
          <p>
            We could not connect to the server to verify current product prices
            and stock availability. Unverified cart data from your browser is
            not displayed for your security.
          </p>
          <button
            type="button"
            className="button primary"
            onClick={() => window.location.reload()}
          >
            Try Again
          </button>
        </div>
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

                  <ProductRating
                    productId={product.id}
                    rating={liveProducts[product.id]?.rating ?? null}
                    reviewCount={
                      liveProducts[product.id]?.review_count ?? null
                    }
                  />

                  <div className="pw-price-stock-row pw-cart-price-stock">
                    <p>£{product.price.toFixed(2)} each</p>
                    <StockStatus quantity={product.stock_quantity} />
                  </div>

                  <div className="cart-quantity">
                    <button
                      type="button"
                      onClick={() =>
                        updateCartQuantity(product.id, product.quantity - 1)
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
                        updateCartQuantity(product.id, product.quantity + 1)
                      }
                      disabled={product.quantity >= product.stock_quantity}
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