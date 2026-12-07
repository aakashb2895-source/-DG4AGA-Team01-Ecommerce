BEGIN;

CREATE OR REPLACE FUNCTION public.admin_demand_forecasting(
    p_horizon integer DEFAULT 14
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_end timestamptz;
    v_start timestamptz;
    v_result jsonb;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required'
            USING ERRCODE = '42501';
    END IF;

    IF p_horizon IS NULL
       OR p_horizon NOT IN (7, 14, 30) THEN
        RAISE EXCEPTION 'Invalid forecast horizon'
            USING ERRCODE = '22023';
    END IF;

    v_end :=
        date_trunc(
            'day',
            now() AT TIME ZONE 'UTC'
        ) AT TIME ZONE 'UTC';

    v_start := v_end - interval '90 days';

    WITH product_history AS (
        SELECT
            p.id AS product_id,
            p.name AS product_name,
            p.stock_quantity,

            GREATEST(
                0,
                LEAST(
                    90,
                    (v_end AT TIME ZONE 'UTC')::date
                    -
                    GREATEST(
                        (p.created_at AT TIME ZONE 'UTC')::date + 1,
                        (v_start AT TIME ZONE 'UTC')::date
                    )
                )
            ) AS history_days,

            COALESCE(
                sum(oi.quantity) FILTER (
                    WHERE o.id IS NOT NULL
                ),
                0
            ) AS historical_units,

            count(DISTINCT o.id)
                AS historical_orders,

            count(DISTINCT (
                o.created_at AT TIME ZONE 'UTC'
            )::date) AS distinct_order_days,

            COALESCE(
                sum(oi.quantity) FILTER (
                    WHERE o.created_at >=
                        v_end - interval '28 days'
                ),
                0
            ) AS recent_units

        FROM public.products p

        LEFT JOIN public.order_items oi
            ON oi.product_id = p.id

        LEFT JOIN public.orders o
            ON o.id = oi.order_id
            AND o.status <> 'Cancelled'
            AND o.created_at >= v_start
            AND o.created_at < v_end
            AND o.created_at >= (
                (
                    (p.created_at AT TIME ZONE 'UTC')::date + 1
                )::timestamp AT TIME ZONE 'UTC'
            )

        WHERE p.is_active = true

        GROUP BY
            p.id,
            p.name,
            p.stock_quantity,
            p.created_at
    ),

    assessed AS (
        SELECT
            *,

            (
                history_days >= 28
                AND historical_orders >= 5
                AND distinct_order_days >= 4
            ) AS sufficient_data

        FROM product_history
    ),

    calculated AS (
        SELECT
            *,

            CASE
                WHEN sufficient_data THEN
                    round(
                        (
                            0.6 * recent_units::numeric / 28
                        ) + (
                            0.4 * historical_units::numeric
                            / NULLIF(history_days, 0)
                        ),
                        4
                    )
                ELSE NULL
            END AS estimated_daily_demand

        FROM assessed
    ),

    forecasts AS (
        SELECT
            *,

            CASE
                WHEN sufficient_data THEN
                    ceil(
                        estimated_daily_demand * p_horizon
                    )
                ELSE NULL
            END AS forecast_units

        FROM calculated
    ),

    recommendations AS (
        SELECT
            *,

            CASE
                WHEN sufficient_data THEN
                    GREATEST(
                        0,
                        forecast_units - stock_quantity
                    )
                ELSE NULL
            END AS suggested_reorder_quantity,

            CASE
                WHEN NOT sufficient_data THEN
                    'insufficient_data'

                WHEN forecast_units > stock_quantity THEN
                    'replenishment_recommended'

                ELSE
                    'stock_adequate_for_forecast'
            END AS recommendation_status

        FROM forecasts
    )

    SELECT jsonb_build_object(
        'horizon_days', p_horizon,
        'historical_window_days', 90,
        'historical_window_end', v_end,
        'method', 'weighted_historical_daily_average',
        'payment_mode', 'fictional',
        'minimum_history_days', 28,
        'minimum_orders', 5,
        'minimum_distinct_order_days', 4,

        'total_products', count(*),

        'eligible_products', count(*) FILTER (
            WHERE sufficient_data
        ),

        'insufficient_data_products', count(*) FILTER (
            WHERE NOT sufficient_data
        ),

        'replenishment_alerts', count(*) FILTER (
            WHERE suggested_reorder_quantity > 0
        ),

        'products', COALESCE(
            jsonb_agg(
                to_jsonb(r)
                ORDER BY
                    suggested_reorder_quantity DESC NULLS LAST,
                    historical_units DESC,
                    product_id
            ),
            '[]'::jsonb
        )
    )
    INTO v_result
    FROM recommendations r;

    RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION
    public.admin_demand_forecasting(integer)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.admin_demand_forecasting(integer)
TO authenticated;

COMMIT;
