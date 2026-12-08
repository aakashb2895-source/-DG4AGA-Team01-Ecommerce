export type OrderStatus =
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export type AnalyticsPeriod = 7 | 30 | 90 | 365;

export type StoreAnalytics = {
  period_days: AnalyticsPeriod;
  order_value: number;
  delivered_order_value: number;
  total_orders: number;
  cancelled_orders: number;
  registered_customers: number;
  new_customers: number;
  total_products: number;
  active_products: number;
  low_stock_products: number;
  out_of_stock_products: number;

  daily_sales: {
    day: string;
    orders: number;
    order_value: number;
  }[];

  order_statuses: {
    status: OrderStatus;
    count: number;
  }[];

  best_sellers: {
    product_id: string;
    product_name: string;
    units_sold: number;
    product_value: number;
  }[];

  inventory_alerts: {
    id: string;
    name: string;
    stock_quantity: number;
    price: number;
  }[];
};

export type AdminCategory = {
  id: string;
  name: string;
  created_at: string;
};

export type AdminProduct = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  short_description: string | null;
  origin: string | null;
  size: string | null;
  care: string | null;
  light_requirements: string | null;
  watering: string | null;
  soil_type: string | null;
  care_level: string | null;
  price: number;
  stock_quantity: number;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type AdminOrder = {
  id: string;
  user_id: string;
  order_number: string;
  delivery_address: Record<string, unknown>;
  subtotal: number;
  delivery_fee: number;
  total: number;
  status: OrderStatus;
  payment_method: string;
  created_at: string;
  status_updated_at: string | null;

  order_items: {
    id: string;
    product_id: string;
    product_name: string;
    quantity: number;
    unit_price: number;
  }[];
};

export type AdminCustomer = {
  id: string;
  display_name: string | null;
  first_name: string | null;
  last_name: string | null;
  created_at: string;
};

export type AiSearchSource =
  | "gemini"
  | "semantic"
  | "chatbot";

export type AiAnalytics = {
  period_days: AnalyticsPeriod;
  total_searches: number;
  matched_searches: number;
  no_match_searches: number;
  total_recommendations: number;
  match_rate: number | null;

  sources: {
    source: AiSearchSource;
    searches: number;
    recommendations: number;
  }[];

  popular_preferences: {
    preference: string;
    searches: number;
  }[];

  popular_products: {
    product_id: string;
    product_name: string;
    stock_quantity: number;
    is_active: boolean;
    recommendation_count: number;
    first_rank_count: number;
    average_rank: number;
  }[];

  daily_activity: {
    day: string;
    searches: number;
    recommendations: number;
  }[];
};

export type ForecastHorizon = 7 | 14 | 30;

export type ForecastProduct = {
  product_id: string;
  product_name: string;
  stock_quantity: number;
  history_days: number;
  historical_units: number;
  historical_orders: number;
  distinct_order_days: number;
  recent_units: number;
  sufficient_data: boolean;
  estimated_daily_demand: number | null;
  forecast_units: number | null;
  suggested_reorder_quantity: number | null;

  recommendation_status:
    | "insufficient_data"
    | "replenishment_recommended"
    | "stock_adequate_for_forecast";
};

export type DemandForecast = {
  horizon_days: ForecastHorizon;
  historical_window_days: number;
  historical_window_end: string;
  method: string;
  payment_mode: "fictional";
  minimum_history_days: number;
  minimum_orders: number;
  minimum_distinct_order_days: number;
  total_products: number;
  eligible_products: number;
  insufficient_data_products: number;
  replenishment_alerts: number;
  products: ForecastProduct[];
};

export type ForecastResponse = {
  forecast: DemandForecast;
  generated_at: string;
  timezone: string;
  ai_explanation: string | null;

  ai_status:
    | "insufficient_data"
    | "not_requested"
    | "unavailable"
    | "rate_limited"
    | "generated";

  message?: string;
  ai_products_analyzed?: number;
  ai_model?: string;
};
