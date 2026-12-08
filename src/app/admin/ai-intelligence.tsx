"use client";

import { useEffect, useState } from "react";

import {
  Search,
  Sprout,
  Target,
  SearchX,
} from "lucide-react";

import type {
  AiAnalytics,
  AiSearchSource,
  AnalyticsPeriod,
} from "@/lib/admin/types";

import styles from "./admin.module.css";
import DemandForecasting from "./demand-forecasting";

const sourceLabels: Record<AiSearchSource, string> = {
  gemini: "Gemini AI",
  semantic: "Semantic Search",
  chatbot: "AI Chatbot",
};

const sources: AiSearchSource[] = [
  "gemini",
  "semantic",
  "chatbot",
];

function formatPreference(value: string) {
  return value
    .replace(/-/g, " ")
    .replace(/^./, (letter) => letter.toUpperCase());
}

export default function AiIntelligence({
  refresh,
}: {
  refresh: number;
}) {
  const [period, setPeriod] =
    useState<AnalyticsPeriod>(30);

  const [analytics, setAnalytics] =
    useState<AiAnalytics | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadAnalytics() {
      setLoading(true);
      setError("");
      setAnalytics(null);

      try {
        const response = await fetch(
          `/api/admin/ai-analytics?days=${period}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || "Unable to load AI analytics."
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
              : "Unable to load AI analytics."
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
          label: "Total AI searches",
          value: analytics.total_searches,
          icon: Search,
        },
        {
          label: "Recommendations",
          value: analytics.total_recommendations,
          icon: Sprout,
        },
        {
          label: "Search match rate",
          value:
            analytics.match_rate === null
              ? "N/A"
              : `${analytics.match_rate}%`,
          icon: Target,
        },
        {
          label: "No-match searches",
          value: analytics.no_match_searches,
          icon: SearchX,
        },
      ]
    : [];

  return (
    <section className={styles.intelligence}>
      <div className={styles.toolbar}>
        <label htmlFor="ai-reporting-period">
          Reporting period
        </label>

        <select
          id="ai-reporting-period"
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
        Analytics represent client-reported activity from
        authenticated customers. Raw search queries and
        chatbot conversations are not stored by this tracker.
        Match rate measures whether recommendations were
        returned, not their accuracy or purchase conversion.
        Reporting dates use UTC.
      </p>

      {loading && (
        <p role="status">Loading AI intelligence...</p>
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

          {analytics.total_searches === 0 && (
            <p className={styles.notice}>
              No AI activity has been recorded for this
              reporting period.
            </p>
          )}

          <div className={styles.panels}>
            <article className={styles.panel}>
              <h2>AI search methods</h2>

              <div className={styles.chart}>
                {sources.map((source) => {
                  const item = analytics.sources.find(
                    (entry) => entry.source === source
                  );

                  const searches = item?.searches ?? 0;

                  const percentage =
                    analytics.total_searches > 0
                      ? (searches /
                          analytics.total_searches) * 100
                      : 0;

                  return (
                    <div key={source}>
                      <div className={styles.statusRow}>
                        <span>{sourceLabels[source]}</span>
                        <strong>
                          {searches} ({percentage.toFixed(1)}%)
                        </strong>
                      </div>

                      <div className={styles.track}>
                        <div
                          className={styles.bar}
                          style={{
                            width: `${percentage}%`,
                          }}
                        />
                      </div>

                      <small>
                        {item?.recommendations ?? 0}
                        {" "}recommendations
                      </small>
                    </div>
                  );
                })}
              </div>
            </article>

            <article className={styles.panel}>
              <h2>Popular customer preferences</h2>

              <p>
                Rule-based preference categories.
                One search may contain multiple preferences.
              </p>

              {analytics.popular_preferences.length === 0 && (
                <p>No preference data available.</p>
              )}

              <div className={styles.chart}>
                {analytics.popular_preferences.map((item) => (
                  <div key={item.preference}>
                    <div className={styles.statusRow}>
                      <span>
                        {formatPreference(item.preference)}
                      </span>
                      <strong>{item.searches}</strong>
                    </div>

                    <div className={styles.track}>
                      <div
                        className={styles.bar}
                        style={{
                          width: `${
                            (item.searches /
                              Math.max(
                                1,
                                ...analytics.popular_preferences.map(
                                  (entry) => entry.searches
                                )
                              )) * 100
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className={styles.panel}>
              <h2>Daily AI activity</h2>

              {analytics.daily_activity.length === 0 && (
                <p>No daily activity recorded.</p>
              )}

              <div className={styles.aiDailyChart}>
                {analytics.daily_activity.map((day) => (
                  <div key={day.day}>
                    <div className={styles.statusRow}>
                      <span>{day.day}</span>
                      <strong>{day.searches} searches</strong>
                    </div>

                    <div className={styles.track}>
                      <div
                        className={styles.bar}
                        style={{
                          width: `${
                            (day.searches /
                              Math.max(
                                1,
                                ...analytics.daily_activity.map(
                                  (entry) => entry.searches
                                )
                              )) * 100
                          }%`,
                        }}
                      />
                    </div>

                    <small>
                      {day.recommendations} recommendations
                    </small>
                  </div>
                ))}
              </div>
            </article>

            <article className={styles.panel}>
              <h2>Recommendation coverage</h2>

              <div className={styles.statusRow}>
                <span>Matched searches</span>
                <strong>{analytics.matched_searches}</strong>
              </div>

              <div className={styles.statusRow}>
                <span>No-match searches</span>
                <strong>{analytics.no_match_searches}</strong>
              </div>

              <div className={styles.statusRow}>
                <span>Recommendations per search</span>
                <strong>
                  {analytics.total_searches > 0
                    ? (
                        analytics.total_recommendations /
                        analytics.total_searches
                      ).toFixed(2)
                    : "N/A"}
                </strong>
              </div>
            </article>
          </div>

          <article className={styles.panel}>
            <h2>Most recommended products</h2>

            <p>
              Recommendation frequency is not a measure
              of sales or customer satisfaction.
              Stock levels reflect current inventory.
            </p>

            {analytics.popular_products.length === 0 ? (
              <p>No product recommendations recorded.</p>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Recommendations</th>
                      <th>First-ranked</th>
                      <th>Average rank</th>
                      <th>Stock</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {analytics.popular_products.map((product) => (
                      <tr key={product.product_id}>
                        <td>{product.product_name}</td>
                        <td>{product.recommendation_count}</td>
                        <td>{product.first_rank_count}</td>
                        <td>{product.average_rank.toFixed(2)}</td>
                        <td>
                          <span
                            className={
                              product.stock_quantity <= 5
                                ? styles.warning
                                : undefined
                            }
                          >
                            {product.stock_quantity}
                          </span>
                        </td>
                        <td>
                          {product.is_active
                            ? "Active"
                            : "Inactive"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        </>
      )}

      <DemandForecasting refresh={refresh} />
    </section>
  );
}
