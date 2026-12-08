"use client";

import { useEffect, useState } from "react";

import type {
  AdminOrder,
  OrderStatus,
} from "@/lib/admin/types";

import styles from "./admin.module.css";

const statuses: OrderStatus[] = [
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const transitions: Record<OrderStatus, OrderStatus[]> = {
  Processing: ["Shipped", "Cancelled"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};

const money = (value: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(value);

export default function OrderManagement() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [refresh, setRefresh] = useState(0);

  const [expanded, setExpanded] =
    useState<string | null>(null);

  const [saving, setSaving] =
    useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrders() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
        });

        if (status) params.set("status", status);

        const response = await fetch(
          `/api/admin/orders?${params}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || "Unable to load orders."
          );
        }

        if (!controller.signal.aborted) {
          setOrders(result.orders);
          setTotal(result.total ?? 0);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setOrders([]);
          setTotal(0);
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load orders."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadOrders();

    return () => controller.abort();
  }, [page, status, refresh]);

  async function updateStatus(
    order: AdminOrder,
    nextStatus: OrderStatus
  ) {
    if (saving) return;

    if (!transitions[order.status].includes(nextStatus)) {
      setError("Invalid order status transition.");
      return;
    }

    if (
      nextStatus === "Cancelled" &&
      !window.confirm(
        "Cancel this order? Purchased quantities will be restored to inventory."
      )
    ) {
      return;
    }

    setSaving(order.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: order.id,
          status: nextStatus,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to update order."
        );
      }

      setMessage(
        nextStatus === "Cancelled"
          ? "Order cancelled and inventory restored."
          : `Order status updated to ${nextStatus}.`
      );

      setPage(1);
      setRefresh((value) => value + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update order."
      );
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className={styles.management}>
      <article className={styles.panel}>
        <div className={styles.header}>
          <div>
            <h2>Orders and delivery</h2>
            <p>{total} matching orders</p>
          </div>
        </div>

        <div className={styles.toolbar}>
          <label htmlFor="order-status-filter">
            Filter by status
          </label>

          <select
            id="order-status-filter"
            value={status}
            disabled={saving !== null}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
              setExpanded(null);
            }}
          >
            <option value="">All orders</option>

            {statuses.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <p className={styles.notice}>
          All orders use fictional checkout.
          No real payments or courier bookings are processed.
        </p>

        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}

        {message && (
          <p role="status" className={styles.success}>
            {message}
          </p>
        )}

        {loading ? (
          <p role="status">Loading orders...</p>
        ) : (
          <div className={styles.orderList}>
            {orders.length === 0 && !error && (
              <p>No matching orders found.</p>
            )}

            {orders.map((order) => (
              <article
                key={order.id}
                className={styles.orderCard}
              >
                <div className={styles.header}>
                  <div>
                    <strong>{order.order_number}</strong>

                    <p>
                      {new Date(
                        order.created_at
                      ).toLocaleString("en-GB")}
                    </p>
                  </div>

                  <span
                    className={styles.orderStatus}
                    data-status={order.status}
                  >
                    {order.status}
                  </span>
                </div>

                <div className={styles.statusRow}>
                  <span>Order total</span>
                  <strong>{money(order.total)}</strong>
                </div>

                <div className={styles.statusRow}>
                  <span>Items</span>
                  <strong>
                    {order.order_items.reduce(
                      (sum, item) => sum + item.quantity,
                      0
                    )}
                  </strong>
                </div>

                <div
                  className={styles.toolbar}
                  style={{ marginTop: 16 }}
                >
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    aria-expanded={expanded === order.id}
                    onClick={() =>
                      setExpanded(
                        expanded === order.id
                          ? null
                          : order.id
                      )
                    }
                  >
                    {expanded === order.id
                      ? "Hide details"
                      : "View details"}
                  </button>

                  {transitions[order.status].map(
                    (nextStatus) => (
                      <button
                        key={nextStatus}
                        type="button"
                        className={
                          nextStatus === "Cancelled"
                            ? styles.dangerButton
                            : styles.button
                        }
                        disabled={saving !== null}
                        onClick={() =>
                          void updateStatus(
                            order,
                            nextStatus
                          )
                        }
                      >
                        {saving === order.id
                          ? "Updating..."
                          : nextStatus === "Cancelled"
                          ? "Cancel order"
                          : `Mark as ${nextStatus.toLowerCase()}`}
                      </button>
                    )
                  )}
                </div>

                {expanded === order.id && (
                  <div className={styles.orderDetails}>
                    <h3>Purchased products</h3>

                    {order.order_items.map((item) => (
                      <div
                        key={item.id}
                        className={styles.statusRow}
                      >
                        <span>
                          {item.product_name}
                          {" × "}
                          {item.quantity}
                        </span>

                        <strong>
                          {money(
                            item.quantity * item.unit_price
                          )}
                        </strong>
                      </div>
                    ))}

                    <div className={styles.statusRow}>
                      <span>Subtotal</span>
                      <strong>
                        {money(order.subtotal)}
                      </strong>
                    </div>

                    <div className={styles.statusRow}>
                      <span>Delivery fee</span>
                      <strong>
                        {money(order.delivery_fee)}
                      </strong>
                    </div>

                    <h3>Delivery information</h3>

                    {[
                      ["first_name", "First name"],
                      ["last_name", "Last name"],
                      ["phone", "Phone"],
                      ["address_line_1", "Address"],
                      ["address_line_2", "Address line 2"],
                      ["city", "City"],
                      ["county", "County"],
                      ["postcode", "Postcode"],
                      ["country", "Country"],
                    ].map(([key, label]) => {
                      const value =
                        order.delivery_address?.[key];

                      if (
                        typeof value !== "string" ||
                        !value
                      ) {
                        return null;
                      }

                      return (
                        <div
                          key={key}
                          className={styles.statusRow}
                        >
                          <span>{label}</span>
                          <strong>{value}</strong>
                        </div>
                      );
                    })}

                    <div className={styles.statusRow}>
                      <span>Last status update</span>

                      <strong>
                        {order.status_updated_at
                          ? new Date(
                              order.status_updated_at
                            ).toLocaleString("en-GB")
                          : "Not updated"}
                      </strong>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        <div className={styles.pagination}>
          <button
            type="button"
            className={styles.secondaryButton}
            disabled={
              page <= 1 || loading || saving !== null
            }
            onClick={() => setPage((value) => value - 1)}
          >
            Previous
          </button>

          <span>
            Page {page} of {Math.max(1, Math.ceil(total / 30))}
          </span>

          <button
            type="button"
            className={styles.secondaryButton}
            disabled={
              page * 30 >= total ||
              loading ||
              saving !== null
            }
            onClick={() => setPage((value) => value + 1)}
          >
            Next
          </button>
        </div>
      </article>
    </div>
  );
}
