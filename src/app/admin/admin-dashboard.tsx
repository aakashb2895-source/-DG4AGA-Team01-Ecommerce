"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  LayoutDashboard,
  Sprout,
  Layers,
  Package,
  Users,
  BarChart3,
  BrainCircuit,
  RefreshCw,
  PoundSterling,
  ShoppingBag,
  AlertTriangle,
} from "lucide-react";

import type {
  AnalyticsPeriod,
  StoreAnalytics,
} from "@/lib/admin/types";

import styles from "./admin.module.css";
import ProductManagement from "./product-management";
import CategoryManagement from "./category-management";
import OrderManagement from "./order-management";
import CustomerManagement from "./customer-management";
import AiIntelligence from "./ai-intelligence";

const navigation = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Sprout },
  { id: "categories", label: "Categories", icon: Layers },
  { id: "orders", label: "Orders", icon: Package },
  { id: "customers", label: "Customers", icon: Users },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "intelligence", label: "AI Intelligence", icon: BrainCircuit },
] as const;

type Section = (typeof navigation)[number]["id"];

const money = (value: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(value);

export default function AdminDashboard({
  email,
}: {
  email: string;
}) {
  const [section, setSection] =
    useState<Section>("overview");

  const [period, setPeriod] =
    useState<AnalyticsPeriod>(30);

  const [analytics, setAnalytics] =
    useState<StoreAnalytics | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAnalytics() {
      setLoading(true);
      setError("");
      setAnalytics(null);

      try {
        const response = await fetch(
          `/api/admin/analytics?days=${period}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || "Unable to load analytics."
          );
        }

        if (!controller.signal.aborted) {
          setAnalytics(result.analytics);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load analytics."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadAnalytics();

    return () => controller.abort();
  }, [period, refresh]);

  const metrics = analytics
    ? [
        {
          label: "Order value",
          value: money(analytics.order_value),
          icon: PoundSterling,
        },
        {
          label: "Total orders",
          value: analytics.total_orders,
          icon: ShoppingBag,
        },
        {
          label: "Registered customers",
          value: analytics.registered_customers,
          icon: Users,
        },
        {
          label: "Active products",
          value: analytics.active_products,
          icon: Sprout,
        },
        {
          label: "Low stock",
          value: analytics.low_stock_products,
          icon: AlertTriangle,
        },
        {
          label: "Out of stock",
          value: analytics.out_of_stock_products,
          icon: Package,
        },
      ]
    : [];

  return (
    <section className={styles.dashboard}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <Sprout size={30} />
          <div>
            <strong>PlantWISE</strong>
            <small>Administration</small>
          </div>
        </div>

        <nav aria-label="Administrator navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={section === id ? "page" : undefined}
              className={
                section === id
                  ? styles.navActive
                  : styles.navButton
              }
              onClick={() => setSection(id)}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <strong>Administrator</strong>
          <small>{email}</small>
          <Link href="/">View storefront</Link>
        </div>
      </aside>

      <div className={styles.workspace}>
        <header className={styles.header}>
          <div>
            <span className={styles.badge}>
              Administrator workspace
            </span>
            <h1>
              {navigation.find(
                (item) => item.id === section
              )?.label}
            </h1>
            <p>Manage and monitor your PlantWISE store.</p>
          </div>

          <button
            className={styles.button}
            onClick={() => setRefresh((value) => value + 1)}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </header>

        {(section === "overview" ||
          section === "analytics") && (
          <>
            <div className={styles.toolbar}>
              <label htmlFor="analytics-period">
                Reporting period
              </label>

              <select
                id="analytics-period"
                value={period}
                onChange={(event) =>
                  setPeriod(
                    Number(event.target.value) as AnalyticsPeriod
                  )
                }
              >
                <option value={7}>Last 7 days</option>
                <option value={30}>Last 30 days</option>
                <option value={90}>Last 90 days</option>
                <option value={365}>Last 365 days</option>
              </select>
            </div>

            <p className={styles.notice}>
              Financial figures represent fictional checkout
              order values, not actual payments received.
              Inventory and customer totals are current totals.
            </p>

            {loading && (
              <p role="status">Loading store analytics...</p>
            )}

            {error && (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            )}

            {!loading && analytics && (
              <>
                <div className={styles.metrics}>
                  {metrics.map(({ label, value, icon: Icon }) => (
                    <article
                      key={label}
                      className={styles.metric}
                    >
                      <Icon size={23} />
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </article>
                  ))}
                </div>

                <div className={styles.panels}>
                  <article className={styles.panel}>
                    <h2>Daily order value</h2>

                    {analytics.daily_sales.length === 0 ? (
                      <p>No orders recorded for this period.</p>
                    ) : (
                      <div className={styles.chart}>
                        {analytics.daily_sales.map((day) => (
                          <div
                            key={day.day}
                            className={styles.chartRow}
                          >
                            <small>{day.day}</small>
                            <div className={styles.track}>
                              <div
                                className={styles.bar}
                                style={{
                                  width: `${
                                    (day.order_value /
                                      Math.max(
                                        1,
                                        ...analytics.daily_sales.map(
                                          (item) => item.order_value
                                        )
                                      )) * 100
                                  }%`,
                                }}
                              />
                            </div>
                            <strong>{money(day.order_value)}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>

                  <article className={styles.panel}>
                    <h2>Order status</h2>

                    {analytics.order_statuses.length === 0 && (
                      <p>No orders recorded.</p>
                    )}

                    {analytics.order_statuses.map((item) => (
                      <div
                        className={styles.statusRow}
                        key={item.status}
                      >
                        <span>{item.status}</span>
                        <strong>{item.count}</strong>
                      </div>
                    ))}

                    <div className={styles.statusRow}>
                      <span>Delivered order value</span>
                      <strong>
                        {money(analytics.delivered_order_value)}
                      </strong>
                    </div>
                  </article>

                  <article className={styles.panel}>
                    <h2>Best-selling products</h2>

                    {analytics.best_sellers.length === 0 && (
                      <p>No sales data available.</p>
                    )}

                    {analytics.best_sellers.map((product) => (
                      <div
                        key={product.product_id}
                        className={styles.statusRow}
                      >
                        <span>{product.product_name}</span>
                        <strong>{product.units_sold} sold</strong>
                      </div>
                    ))}
                  </article>

                  <article className={styles.panel}>
                    <h2>Inventory alerts</h2>

                    {analytics.inventory_alerts.length === 0 && (
                      <p>No low-stock products.</p>
                    )}

                    {analytics.inventory_alerts.map((product) => (
                      <div
                        key={product.id}
                        className={styles.statusRow}
                      >
                        <span>{product.name}</span>
                        <strong className={styles.warning}>
                          {product.stock_quantity} remaining
                        </strong>
                      </div>
                    ))}
                  </article>
                </div>

                <article className={styles.panel}>
                  <h2>Customer activity</h2>
                  <div className={styles.statusRow}>
                    <span>New customer registrations in period</span>
                    <strong>{analytics.new_customers}</strong>
                  </div>
                  <div className={styles.statusRow}>
                    <span>Total registered customers</span>
                    <strong>{analytics.registered_customers}</strong>
                  </div>
                </article>
              </>
            )}
          </>
        )}

        {section === "products" && (
          <ProductManagement key={refresh} />
        )}

        {section === "categories" && (
          <CategoryManagement key={refresh} />
        )}

        {section === "orders" && (
          <OrderManagement key={refresh} />
        )}

        {section === "customers" && (
          <CustomerManagement key={refresh} />
        )}

        {section === "intelligence" && (
          <AiIntelligence refresh={refresh} />
        )}
      </div>
    </section>
  );
}
