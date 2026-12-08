"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getCart, clearCart, type CartProduct } from "@/lib/cart";
import {
  calculateDelivery,
  calculateOrderTotal,
  formatCurrency,
  DELIVERY_ESTIMATE,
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
      <section className="section">
        <h1>Checkout</h1>
        <p>Loading checkout...</p>
      </section>
    );
  }

  if (!items.length) {
    return (
      <section className="section">
        <h1>Your basket is empty</h1>
        <Link href="/products" className="button primary">
          Continue Shopping
        </Link>
      </section>
    );
  }

  return (
    <section className="section">
      <span className="eyebrow">PlantWISE Shopping</span>
      <h1>Checkout</h1>

      <div className="cart-layout">
        <div className="cart-items">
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
                className="cart-item"
                style={{ cursor: "pointer" }}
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
                  {address.is_default && <small>Default address</small>}
                </div>
              </label>
            ))
          )}

          <Link href="/my-account">
            Manage Delivery Addresses
          </Link>

          <h2>Payment Method</h2>

          <div className="cart-summary">
            <strong>Fictional Payment</strong>
            <p>
              This is a demonstration checkout for the PlantWISE
              university project. No real payment will be collected.
            </p>
          </div>

          <h2>Review Your Products</h2>

          {items.map((item) => (
            <article className="cart-item" key={item.id}>
              <img
                src={item.image}
                alt={item.name}
                className="cart-item-image"
              />

              <div className="cart-item-details">
                <h3>{item.name}</h3>
                <p>Quantity: {item.quantity}</p>
                <p>{formatCurrency(item.price)} each</p>
              </div>

              <strong>
                {formatCurrency(item.price * item.quantity)}
              </strong>
            </article>
          ))}
        </div>

        <aside className="cart-summary">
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
