import { GoogleGenAI } from "@google/genai";

import {
  requireAdminApi,
  adminResponse,
} from "@/lib/admin/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 30;

type ForecastProduct = {
  product_id: string;
  product_name: string;
  stock_quantity: number;
  history_days: number;
  historical_units: number;
  historical_orders: number;
  recent_units: number;
  sufficient_data: boolean;
  forecast_units: number | null;
  suggested_reorder_quantity: number | null;
  recommendation_status: string;
};

export async function POST(request: Request) {
  const auth = await requireAdminApi();

  if (!auth.ok) return auth.response;

  let body;

  try {
    body = await request.json();
  } catch {
    return adminResponse(
      { error: "Invalid request." },
      400
    );
  }

  const horizon = body?.horizon ?? 14;
  const explain = body?.explain === true;

  if (![7, 14, 30].includes(horizon)) {
    return adminResponse(
      { error: "Invalid forecast horizon." },
      400
    );
  }

  const { data, error } = await auth.supabase.rpc(
    "admin_demand_forecasting",
    { p_horizon: horizon }
  );

  if (error?.code === "42501") {
    return adminResponse(
      { error: "Administrator access required." },
      403
    );
  }

  if (error || !data) {
    return adminResponse(
      { error: "Unable to calculate demand forecasts." },
      500
    );
  }

  const base = {
    forecast: data,
    generated_at: new Date().toISOString(),
    timezone: "UTC",
    ai_explanation: null,
  };

  if (data.eligible_products === 0) {
    return adminResponse({
      ...base,
      ai_status: "insufficient_data",
      message:
        "Insufficient historical order data for forecasting.",
    });
  }

  if (!explain) {
    return adminResponse({
      ...base,
      ai_status: "not_requested",
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;

  if (
    !apiKey ||
    !model ||
    process.env.GEMINI_DISABLED === "true"
  ) {
    return adminResponse({
      ...base,
      ai_status: "unavailable",
      message:
        "Gemini is unavailable. Statistical forecasts remain available.",
    });
  }

  // Enforce database-backed Gemini request limits.
  const {
    data: quotaAllowed,
    error: quotaError,
  } = await auth.supabase.rpc(
    "consume_admin_forecast_quota"
  );

  if (quotaError?.code === "42501") {
    return adminResponse(
      { error: "Administrator access required." },
      403
    );
  }

  if (quotaError || typeof quotaAllowed !== "boolean") {
    return adminResponse({
      ...base,
      ai_status: "unavailable",
      message:
        "Unable to verify Gemini request quota. Statistical forecasts remain available.",
    });
  }

  if (!quotaAllowed) {
    return adminResponse({
      ...base,
      ai_status: "rate_limited",
      message:
        "Gemini request limit reached. Please try again later, within 10 minutes.",
    });
  }

  const products = (
    data.products as ForecastProduct[]
  )
    .filter((product) => product.sufficient_data)
    .slice(0, 20)
    .map((product) => ({
      product_id: product.product_id,
      current_stock: product.stock_quantity,
      history_days: product.history_days,
      historical_units: product.historical_units,
      historical_orders: product.historical_orders,
      recent_units: product.recent_units,
      forecast_units: product.forecast_units,
      suggested_reorder_quantity:
        product.suggested_reorder_quantity,
      recommendation_status:
        product.recommendation_status,
    }));

  const controller = new AbortController();

  const timer = setTimeout(
    () => controller.abort(),
    18000
  );

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 18000,
      },
    });

    const response = await ai.models.generateContent({
      model,

      contents: JSON.stringify({
        horizon_days: horizon,
        payment_mode: "fictional",
        eligible_products: data.eligible_products,
        products,
      }),

      config: {
        temperature: 0.1,
        maxOutputTokens: 1024,
        abortSignal: controller.signal,

        systemInstruction: `
You are the PlantWISE inventory analysis assistant.

Explain the supplied statistical demand forecasts.

Rules:
- Use only the supplied aggregate product statistics.
- Do not calculate replacement forecast quantities.
- Do not invent sales, customer activity or market trends.
- Orders represent fictional checkout activity.
- Do not claim guaranteed forecasting accuracy.
- Explain replenishment priorities and limitations.
- Acknowledge that supplier lead times, safety stock,
  stockout history and seasonality are not modelled.
- Recommendations require administrator review.
- Do not request or perform inventory changes.
- Return a concise plain-text explanation.
        `,
      },
    });

    const explanation = response.text?.trim();

    if (!explanation || explanation.length > 6000) {
      throw new Error("Invalid Gemini explanation");
    }

    return adminResponse({
      ...base,
      ai_status: "generated",
      ai_explanation: explanation,
      ai_products_analyzed: products.length,
      ai_model: model,
    });

  } catch {
    return adminResponse({
      ...base,
      ai_status: "unavailable",
      message:
        "Gemini could not generate an explanation. Statistical forecasts remain available.",
    });

  } finally {
    clearTimeout(timer);
  }
}
