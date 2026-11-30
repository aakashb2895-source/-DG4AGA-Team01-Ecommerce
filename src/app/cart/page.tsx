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

  const [productsLoading, setProductsLoading] =
    useState(true);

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
                  stock_quantity: Number(product.stock_quantity),
                  rating: product.rating ?? null,
                  review_count: product.review_count ?? null,
                },
              ])
            );

          setLiveProducts(productMap);
          syncCartWithLiveProducts(productMap);
        }
      } catch {
        if (!controller.signal.aborted) {
          setLiveProducts({});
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

  const rawItems: CartProduct[] = loaded
    ? getCart()
    : [];

  void cartSnapshot;

  // Always prefer authoritative Supabase price and stock when available
  const items: CartProduct[] = rawItems.map((item) => {
    const live = liveProducts[item.id];
    if (!live) return item;

    const liveStock = Math.max(1, Math.floor(live.stock_quantity));
    const safeQuantity = Math.max(
      1,
      Math.min(Math.floor(item.quantity), liveStock)
    );

    return {
      ...item,
      price: live.price,
      stock_quantity: liveStock,
      quantity: safeQuantity,
    };
  });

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

                  {productsLoading ? (
                    <small>Loading rating...</small>
                  ) : (
                    <ProductRating
                      productId={product.id}
                      rating={liveProducts[product.id]?.rating ?? null}
                      reviewCount={
                        liveProducts[product.id]?.review_count ?? null
                      }
                    />
                  )}

                  <div className="pw-price-stock-row pw-cart-price-stock">
                    <p>£{product.price.toFixed(2)} each</p>

                    {productsLoading ? (
                      <span className="pw-stock-status">
                        Checking stock...
                      </span>
                    ) : (
                      <StockStatus
                        quantity={
                          liveProducts[product.id]?.stock_quantity ??
                          product.stock_quantity
                        }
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