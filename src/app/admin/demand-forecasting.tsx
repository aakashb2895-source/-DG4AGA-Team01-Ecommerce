"use client";

import { useEffect, useRef, useState } from "react";

import {
  BrainCircuit,
  Package,
  TrendingUp,
  AlertTriangle,
  Database,
} from "lucide-react";

import type {
  ForecastHorizon,
  ForecastResponse,
} from "@/lib/admin/types";

import styles from "./admin.module.css";

export default function DemandForecasting({
  refresh,
}: {
  refresh: number;
}) {
  const [horizon, setHorizon] =
    useState<ForecastHorizon>(14);

  const [result, setResult] =
    useState<ForecastResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [explaining, setExplaining] = useState(false);
  const [error, setError] = useState("");

  const [onlyAlerts, setOnlyAlerts] = useState(false);

  const explanationRequest =
    useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    explanationRequest.current?.abort();

    async function loadForecast() {
      setLoading(true);
      setExplaining(false);
      setError("");
      setResult(null);

      try {
        const response = await fetch(
          "/api/admin/forecasting",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            cache: "no-store",
            signal: controller.signal,
            body: JSON.stringify({
              horizon,
              explain: false,
            }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "Unable to load forecasts."
          );
        }

        if (!controller.signal.aborted) {
          setResult(data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load forecasts."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadForecast();

    return () => {
      controller.abort();
      explanationRequest.current?.abort();
    };
  }, [horizon, refresh]);

  async function generateExplanation() {
    if (
      explaining ||
      loading ||
      !result?.forecast.eligible_products
    ) {
      return;
    }

    explanationRequest.current?.abort();

    const controller = new AbortController();

    explanationRequest.current = controller;

    setExplaining(true);
    setError("");

    try {
      const response = await fetch(
        "/api/admin/forecasting",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
          signal: controller.signal,
          body: JSON.stringify({
            horizon,
            explain: true,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to generate explanation."
        );
      }

      if (!controller.signal.aborted) {
        setResult(data);
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to generate explanation."
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setExplaining(false);
      }
    }
  }

  const forecast = result?.forecast;

  const products = forecast?.products.filter(
    (product) =>
      !onlyAlerts ||
      (product.suggested_reorder_quantity ?? 0) > 0
  ) ?? [];

  return (
    <section className={styles.forecasting}>
      <article className={styles.panel}>
        <div className={styles.aiHeading}>
          <BrainCircuit size={26} />
          <h2>Gemini demand forecasting</h2>
        </div>

        <p>
          Historical order analysis and AI-assisted
          inventory replenishment recommendations.
        </p>

        <div className={styles.toolbar}>
          <label htmlFor="forecast-horizon">
            Forecast horizon
          </label>

          <select
            id="forecast-horizon"
            value={horizon}
            onChange={(event) =>
              setHorizon(
                Number(event.target.value) as ForecastHorizon
              )
            }
          >
            <option value={7}>Next 7 days</option>
            <option value={14}>Next 14 days</option>
            <option value={30}>Next 30 days</option>
          </select>
        </div>

        <p className={styles.notice}>
          Forecasts use fictional checkout activity,
          not verified commercial sales. Predictions
          are advisory and do not automatically
          modify inventory.
        </p>
      </article>

      {loading && (
        <p role="status">
          Analysing historical demand...
        </p>
      )}

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}

      {!loading && forecast && (
        <>
          <div className={styles.metrics}>
            <article className={styles.metric}>
              <Package size={23} />
              <span>Active products</span>
              <strong>{forecast.total_products}</strong>
            </article>

            <article className={styles.metric}>
              <TrendingUp size={23} />
              <span>Forecast eligible</span>
              <strong>{forecast.eligible_products}</strong>
            </article>

            <article className={styles.metric}>
              <Database size={23} />
              <span>Insufficient history</span>
              <strong>
                {forecast.insufficient_data_products}
              </strong>
            </article>

            <article className={styles.metric}>
              <AlertTriangle size={23} />
              <span>Replenishment alerts</span>
              <strong>
                {forecast.replenishment_alerts}
              </strong>
            </article>
          </div>

          {forecast.eligible_products === 0 && (
            <article className={styles.panel}>
              <div className={styles.aiHeading}>
                <AlertTriangle size={22} />
                <h2>Insufficient historical data</h2>
              </div>

              <p>
                No reliable forecast can be generated
                using the currently available order history.
              </p>

              <p>Minimum eligibility requirements:</p>

              <ul>
                <li>
                  {forecast.minimum_history_days}
                  {" "}completed historical days.
                </li>
                <li>
                  {forecast.minimum_orders}
                  {" "}non-cancelled orders per product.
                </li>
                <li>
                  Orders across at least
                  {" "}{forecast.minimum_distinct_order_days}
                  {" "}distinct days.
                </li>
              </ul>

              <p>
                Forecast quantities remain unavailable
                until these requirements are satisfied.
              </p>
            </article>
          )}

          <article className={styles.panel}>
            <h2>Inventory demand recommendations</h2>

            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={onlyAlerts}
                onChange={(event) =>
                  setOnlyAlerts(event.target.checked)
                }
              />
              Show replenishment alerts only
            </label>

            {products.length === 0 ? (
              <p>No products match this filter.</p>
            ) : (
              <div className={styles.forecastTable}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>History days</th>
                      <th>Historical units</th>
                      <th>Recent units</th>
                      <th>Current stock</th>
                      <th>Forecast demand</th>
                      <th>Suggested reorder</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {products.map((product) => (
                      <tr key={product.product_id}>
                        <td>{product.product_name}</td>
                        <td>{product.history_days}</td>
                        <td>{product.historical_units}</td>
                        <td>{product.recent_units}</td>
                        <td>{product.stock_quantity}</td>

                        <td>
                          {product.forecast_units ?? "N/A"}
                        </td>

                        <td>
                          {product.suggested_reorder_quantity
                            ?? "N/A"}
                        </td>

                        <td>
                          <span
                            className={
                              product.recommendation_status
                                === "stock_adequate_for_forecast"
                                ? styles.forecastAdequate
                                : styles.forecastWarning
                            }
                          >
                            {!product.sufficient_data
                              ? "Insufficient data"
                              : (
                                  product.suggested_reorder_quantity
                                  ?? 0
                                ) > 0
                              ? "Review replenishment"
                              : "Stock adequate"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>

          <article className={styles.panel}>
            <div className={styles.aiHeading}>
              <BrainCircuit size={24} />
              <h2>AI inventory analysis</h2>
            </div>

            <p>
              Gemini explains the calculated forecasts
              without replacing their numerical values.
            </p>

            <button
              type="button"
              className={styles.button}
              disabled={
                explaining ||
                loading ||
                forecast.eligible_products === 0
              }
              onClick={generateExplanation}
            >
              <BrainCircuit size={18} />

              {explaining
                ? "Generating analysis..."
                : "Generate Gemini analysis"}
            </button>

            {result.ai_status === "insufficient_data" && (
              <p className={styles.notice}>
                Gemini analysis is unavailable because
                historical data is insufficient.
              </p>
            )}

            {result.ai_status === "rate_limited" && (
              <p role="status" className={styles.notice}>
                {result.message}
                {" "}Statistical forecasts remain available.
              </p>
            )}

            {result.ai_status === "unavailable" && (
              <p className={styles.notice}>
                {result.message}
              </p>
            )}

            {result.ai_status === "generated" && (
              <div className={styles.aiExplanation}>
                <strong>AI-generated advisory analysis</strong>

                <p>{result.ai_explanation}</p>

                <small>
                  Model: {result.ai_model}
                  {" | "}
                  Products analysed:
                  {" "}{result.ai_products_analyzed}
                  {" "}of {forecast.eligible_products}
                </small>
              </div>
            )}
          </article>

          <article className={styles.panel}>
            <h2>Forecast methodology and limitations</h2>

            <p>
              The statistical model combines a 60% weight
              on the recent 28-day daily average with
              a 40% weight on the available historical
              daily average, capped at 90 days.
            </p>

            <p>
              Historical analysis excludes cancelled
              orders and the current incomplete UTC day.
            </p>

            <p>
              Seasonality, stockout history, supplier
              lead times and safety stock are not
              currently modelled.
            </p>

            <p>
              Synthetic backtesting showed improvements
              over the historical average baseline in
              three of five scenarios, but real-world
              predictive accuracy remains unverified.
            </p>

            <small>
              Generated: {result.generated_at}
            </small>
          </article>
        </>
      )}
    </section>
  );
}
