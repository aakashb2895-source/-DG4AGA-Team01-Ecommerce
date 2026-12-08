"use client";

import { useEffect, useState } from "react";

import type {
  AdminCustomer,
  AdminOrder,
} from "@/lib/admin/types";

import styles from "./admin.module.css";

type CustomerOrder = Pick<
  AdminOrder,
  "id" | "order_number" | "total" | "status" | "created_at"
>;

function customerName(customer: AdminCustomer) {
  return (
    [customer.first_name, customer.last_name]
      .filter(Boolean)
      .join(" ") ||
    customer.display_name ||
    "Unnamed customer"
  );
}

const money = (value: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(value);

export default function CustomerManagement() {
  const [customers, setCustomers] =
    useState<AdminCustomer[]>([]);

  const [selected, setSelected] =
    useState<AdminCustomer | null>(null);

  const [orders, setOrders] =
    useState<CustomerOrder[]>([]);

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [orderPage, setOrderPage] = useState(1);
  const [orderTotal, setOrderTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] =
    useState(false);

  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadCustomers() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/admin/customers?page=${page}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || "Unable to load customers."
          );
        }

        if (!controller.signal.aborted) {
          setCustomers(result.customers);
          setTotal(result.total ?? 0);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setCustomers([]);
          setTotal(0);
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load customers."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadCustomers();

    return () => controller.abort();
  }, [page]);

  useEffect(() => {
    if (!selected) return;

    const controller = new AbortController();
    const customerId = selected.id;

    async function loadHistory() {
      setHistoryLoading(true);
      setHistoryError("");
      setOrders([]);
      setOrderTotal(0);

      try {
        const params = new URLSearchParams({
          id: customerId,
          page: String(orderPage),
        });

        const response = await fetch(
          `/api/admin/customers?${params}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || "Unable to load purchase history."
          );
        }

        if (!controller.signal.aborted) {
          setOrders(result.orders);
          setOrderTotal(result.total ?? 0);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setHistoryError(
            err instanceof Error
              ? err.message
              : "Unable to load purchase history."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setHistoryLoading(false);
        }
      }
    }

    void loadHistory();

    return () => controller.abort();
  }, [selected, orderPage]);

  function viewCustomer(customer: AdminCustomer) {
    setOrders([]);
    setOrderTotal(0);
    setHistoryError("");
    setHistoryLoading(true);
    setOrderPage(1);
    setSelected({ ...customer });
  }

  return (
    <div className={styles.management}>
      <article className={styles.panel}>
        <div className={styles.header}>
          <div>
            <h2>Customer management</h2>
            <p>{total} registered customers</p>
          </div>
        </div>

        <p className={styles.notice}>
          Customer records are read-only.
          Authentication credentials and account roles
          cannot be modified here.
        </p>

        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}

        {loading ? (
          <p role="status">Loading customers...</p>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Registration date</th>
                  <th>Account type</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>{customerName(customer)}</td>

                    <td>
                      {new Date(
                        customer.created_at
                      ).toLocaleDateString("en-GB")}
                    </td>

                    <td>Customer</td>

                    <td>
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => viewCustomer(customer)}
                      >
                        View history
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {customers.length === 0 && !error && (
              <p>No registered customers found.</p>
            )}
          </div>
        )}

        <div className={styles.pagination}>
          <button
            type="button"
            className={styles.secondaryButton}
            disabled={page <= 1 || loading}
            onClick={() => {
              setSelected(null);
              setPage((value) => value - 1);
            }}
          >
            Previous
          </button>

          <span>
            Page {page} of {Math.max(1, Math.ceil(total / 30))}
          </span>

          <button
            type="button"
            className={styles.secondaryButton}
            disabled={page * 30 >= total || loading}
            onClick={() => {
              setSelected(null);
              setPage((value) => value + 1);
            }}
          >
            Next
          </button>
        </div>
      </article>

      {selected && (
        <article
          className={styles.panel}
          style={{ marginTop: 20 }}
        >
          <div className={styles.header}>
            <div>
              <h2>{customerName(selected)}</h2>
              <p>Customer purchase history</p>
            </div>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setSelected(null)}
            >
              Close
            </button>
          </div>

          <div className={styles.statusRow}>
            <span>Registered since</span>
            <strong>
              {new Date(
                selected.created_at
              ).toLocaleDateString("en-GB")}
            </strong>
          </div>

          {historyError && (
            <p role="alert" className={styles.error}>
              {historyError}
            </p>
          )}

          {historyLoading ? (
            <p role="status">Loading purchase history...</p>
          ) : !historyError && (
            <>
              <div className={styles.statusRow}>
                <span>Total recorded orders</span>
                <strong>{orderTotal}</strong>
              </div>

              <div className={styles.tableWrapper}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>Order number</th>
                      <th>Date</th>
                      <th>Order value</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td>{order.order_number}</td>

                        <td>
                          {new Date(
                            order.created_at
                          ).toLocaleDateString("en-GB")}
                        </td>

                        <td>{money(order.total)}</td>

                        <td>
                          <span
                            className={styles.orderStatus}
                            data-status={order.status}
                          >
                            {order.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {orders.length === 0 && (
                  <p>No purchase history available.</p>
                )}
              </div>

              <div className={styles.pagination}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  disabled={orderPage <= 1}
                  onClick={() => {
                    setHistoryLoading(true);
                    setOrderPage((value) => value - 1);
                  }}
                >
                  Previous
                </button>

                <span>
                  Page {orderPage} of{" "}
                  {Math.max(1, Math.ceil(orderTotal / 30))}
                </span>

                <button
                  type="button"
                  className={styles.secondaryButton}
                  disabled={orderPage * 30 >= orderTotal}
                  onClick={() => {
                    setHistoryLoading(true);
                    setOrderPage((value) => value + 1);
                  }}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </article>
      )}
    </div>
  );
}
