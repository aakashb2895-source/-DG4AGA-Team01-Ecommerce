"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import "./checkout.css";
import { getCart, clearCart, type CartProduct } from "@/lib/cart";
import {
  calculateDelivery,
  calculateOrderTotal,
  formatCurrency,
  DELIVERY_ESTIMATE,
  FREE_DELIVERY_THRESHOLD,
} from "@/lib/checkout";

type Address = {
  id: string;
  label: string;
  first_name: string;
  last_name: string;
  address_line_1: string;
  address_line_2?: string | null;
  city: string;
  postcode: string;
  country: string;
  is_default: boolean;
};

const EMPTY_CART: CartProduct[] = [];
let cachedCart: CartProduct[] = EMPTY_CART;
let cachedCartKey = "[]";

function getCartSnapshot(): CartProduct[] {
  const items = getCart();
  const key = JSON.stringify(items);

  if (key !== cachedCartKey) {
    cachedCart = items;
    cachedCartKey = key;
  }

  return cachedCart;
}

function getServerCartSnapshot(): CartProduct[] {
  return EMPTY_CART;
}

function subscribeToCart(callback: () => void) {
  window.addEventListener("cart-updated", callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener("cart-updated", callback);
    window.removeEventListener("storage", callback);
  };
}

export default function CheckoutForm() {
  const router = useRouter();

  const items = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerCartSnapshot
  );
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submitting = useRef(false);

  useEffect(() => {

    async function loadAddresses() {
      try {
        const response = await fetch("/api/delivery-addresses", {
          cache: "no-store",
        });

        if (response.status === 401) {
          router.replace("/login?next=/checkout");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load delivery addresses.");
        }

        const data = await response.json();
        const saved: Address[] = data.addresses ?? [];

        setAddresses(saved);
        setAddressId(
          saved.find((address) => address.is_default)?.id ??
          saved[0]?.id ??
          ""
        );
      } catch {
        setError("Unable to load delivery addresses. Please refresh.");
      } finally {
        setLoading(false);
      }
    }

    void loadAddresses();
  }, [router]);

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const delivery = calculateDelivery(subtotal);
  const total = calculateOrderTotal(subtotal);

  async function placeOrder() {
    if (submitting.current || !addressId || !items.length) return;

    submitting.current = true;
    setBusy(true);
    setError("");

    try {
      const payload = {
        address_id: addressId,
        items: items.map((item) => ({
          product_id: item.id,
          quantity: item.quantity,
          unit_price: item.price,
        })),
        expected_total: total,
      };

      const fingerprint = JSON.stringify(payload);
      const storageKey = "plantwise-checkout-request";
      const saved = sessionStorage.getItem(storageKey);

      let requestId = crypto.randomUUID();

      if (saved) {
        const previous = JSON.parse(saved);

        if (previous.fingerprint === fingerprint) {
          requestId = previous.requestId;
        }
      }

      sessionStorage.setItem(
        storageKey,
        JSON.stringify({ fingerprint, requestId })
      );

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...payload,
          request_id: requestId,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.order_id) {
        throw new Error(
          data.error || "Unable to place your order."
        );
      }

      clearCart();
      sessionStorage.removeItem(storageKey);

      router.replace(
        `/checkout/success?order=${encodeURIComponent(data.order_id)}`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to place your order. Please try again."
      );

      submitting.current = false;
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <section className="section pw-checkout">
        <h1>Checkout</h1>
        <p>Loading checkout...</p>
      </section>
    );
  }

  if (!items.length) {
    return (
      <section className="section pw-checkout">
        <h1>Your basket is empty</h1>
        <Link href="/products" className="button primary">
          Continue Shopping
        </Link>
      </section>
    );
  }

  return (
    <section className="section pw-checkout">
      <nav className="checkout-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/cart">Shopping Cart</Link>
        <span>/</span>
        <span>Checkout</span>
      </nav>
      <h1>Checkout</h1>

      <div className="cart-layout">
        <div className="cart-items checkout-content">
          <section className="checkout-panel">
          <h2>Delivery Information</h2>

          {addresses.length === 0 ? (
            <div>
              <p>Please add a delivery address before placing your order.</p>
              <Link href="/my-account" className="button primary">
                Add Delivery Address
              </Link>
            </div>
          ) : (
            addresses.map((address) => (
              <label
                key={address.id}
                className={`checkout-address ${addressId === address.id ? "is-selected" : ""}`}
              >
                <input
                  type="radio"
                  name="delivery-address"
                  value={address.id}
                  checked={addressId === address.id}
                  disabled={busy}
                  onChange={() => setAddressId(address.id)}
                />

                <div className="cart-item-details">
                  <h3>{address.label}</h3>
                  <p>{address.first_name} {address.last_name}</p>
                  <p>{address.address_line_1}</p>
                  {address.address_line_2 && (
                    <p>{address.address_line_2}</p>
                  )}
                  <p>{address.city}, {address.postcode}</p>
                  <p>{address.country}</p>
                  {address.is_default && <small className="checkout-default-address">Default address</small>}
                </div>
              </label>
            ))
          )}

          <Link href="/my-account" className="checkout-manage-address">
            Manage Delivery Addresses
          </Link>

          </section>

          <section className="checkout-panel">
          <h2>Payment Method</h2>

          <div className="checkout-payment">
            <div className="checkout-payment-title">
              <svg width="22" height="22" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="1.6"
                strokeLinecap="round" strokeLinejoin="round"
                aria-hidden="true">
                <rect x="2" y="5" width="20" height="14" rx="3"/>
                <path d="M2 10h20M6 15h4"/>
              </svg>
              <strong>Fictional Payment</strong>
            </div>
            <p>
              This is a demonstration checkout for the PlantWISE
              university project. No real payment will be collected.
            </p>
          </div>

          </section>

          <section className="checkout-panel">
          <div className="checkout-panel-heading">
            <h2>Review Your Products</h2>
            <span>
              {items.reduce((sum, item) => sum + item.quantity, 0)}{" "}
              {items.reduce((sum, item) => sum + item.quantity, 0) === 1 ? "item" : "items"}
            </span>
          </div>

          {items.map((item) => (
            <article className="checkout-product" key={item.id}>
              <Link href={`/products/${item.id}`}
                className="checkout-product-image-link"
                aria-label={`View ${item.name}`}>
                <img
                  src={item.image}
                  alt={item.name}
                  className="cart-item-image"
                />
              </Link>

              <div className="cart-item-details">
                <h3>
                  <Link href={`/products/${item.id}`}>
                    {item.name}
                  </Link>
                </h3>
                <p>Quantity: {item.quantity}</p>
                <p>{formatCurrency(item.price)} each</p>
              </div>

              <strong>
                {formatCurrency(item.price * item.quantity)}
              </strong>
            </article>
          ))}
          </section>
        </div>

        <aside className="cart-summary checkout-order-summary">
          <h2>Order Summary</h2>

          <div className="cart-summary-row">
            <span>Subtotal</span>
            <strong>{formatCurrency(subtotal)}</strong>
          </div>

          <div className="cart-summary-row">
            <span>Delivery</span>
            <strong>
              {delivery === 0 ? "FREE" : formatCurrency(delivery)}
            </strong>
          </div>

          <div className="cart-summary-row">
            <span>Estimated delivery</span>
            <span>{DELIVERY_ESTIMATE}</span>
          </div>

          <p className="cart-note">
            {subtotal >= FREE_DELIVERY_THRESHOLD
              ? "Your order qualifies for free delivery!"
              : `Spend ${formatCurrency(FREE_DELIVERY_THRESHOLD - subtotal)} more for free delivery.`}
          </p>

          <div
            className="checkout-delivery-progress"
            role="progressbar"
            aria-label="Progress towards free delivery"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.round(subtotal / FREE_DELIVERY_THRESHOLD * 100))}
          >
            <div style={{
              width: `${Math.min(100, subtotal / FREE_DELIVERY_THRESHOLD * 100)}%`
            }} />
          </div>

          <hr />

          <div className="cart-summary-row cart-grand-total">
            <strong>Order Total</strong>
            <strong>{formatCurrency(total)}</strong>
          </div>

          {error && (
            <p role="alert" style={{ color: "#b91c1c" }}>
              {error}
            </p>
          )}

          <button
            type="button"
            className="checkout-button"
            disabled={busy || !addressId}
            onClick={placeOrder}
          >
            {busy ? "Placing Order..." : "Place Fictional Order"}
          </button>

          <p className="cart-note">
            No real payment will be taken.
          </p>

          <Link href="/cart" className="continue-shopping">
            ← Return to Basket
          </Link>
        </aside>
      </div>
    </section>
  );
}
