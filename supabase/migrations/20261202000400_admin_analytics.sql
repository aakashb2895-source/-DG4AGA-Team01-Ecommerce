BEGIN;

CREATE OR REPLACE FUNCTION public.admin_store_analytics(
    p_days integer DEFAULT 30
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_start timestamptz;
    v_result jsonb;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required'
        USING ERRCODE = '42501';
    END IF;

    IF p_days IS NULL OR p_days NOT IN (7, 30, 90, 365) THEN
        RAISE EXCEPTION 'Invalid analytics period'
        USING ERRCODE = '22023';
    END IF;

    v_start := (
        date_trunc('day', now() AT TIME ZONE 'UTC')
        - (p_days - 1) * interval '1 day'
    ) AT TIME ZONE 'UTC';

    SELECT jsonb_build_object(

        'period_days', p_days,

        'order_value', (
            SELECT COALESCE(SUM(total), 0)
            FROM public.orders
            WHERE status <> 'Cancelled'
            AND created_at >= v_start
        ),

        'delivered_order_value', (
            SELECT COALESCE(SUM(total), 0)
            FROM public.orders
            WHERE status = 'Delivered'
            AND created_at >= v_start
        ),

        'total_orders', (
            SELECT COUNT(*)
            FROM public.orders
            WHERE created_at >= v_start
        ),

        'cancelled_orders', (
            SELECT COUNT(*)
            FROM public.orders
            WHERE status = 'Cancelled'
            AND created_at >= v_start
        ),

        'registered_customers', (
            SELECT COUNT(*)
            FROM public.profiles
            WHERE role = 'customer'
        ),

        'new_customers', (
            SELECT COUNT(*)
            FROM public.profiles
            WHERE role = 'customer'
            AND created_at >= v_start
        ),

        'total_products', (
            SELECT COUNT(*) FROM public.products
        ),

        'active_products', (
            SELECT COUNT(*)
            FROM public.products
            WHERE is_active = true
        ),

        'low_stock_products', (
            SELECT COUNT(*)
            FROM public.products
            WHERE is_active = true
            AND stock_quantity BETWEEN 1 AND 5
        ),

        'out_of_stock_products', (
            SELECT COUNT(*)
            FROM public.products
            WHERE is_active = true
            AND stock_quantity = 0
        ),

        'daily_sales', (
            SELECT COALESCE(
                jsonb_agg(to_jsonb(d) ORDER BY d.day),
                '[]'::jsonb
            )
            FROM (
                SELECT
                    (created_at AT TIME ZONE 'UTC')::date AS day,
                    COUNT(*) AS orders,
                    SUM(total) AS order_value
                FROM public.orders
                WHERE status <> 'Cancelled'
                AND created_at >= v_start
                GROUP BY 1
            ) d
        ),

        'order_statuses', (
            SELECT COALESCE(
                jsonb_agg(to_jsonb(s)),
                '[]'::jsonb
            )
            FROM (
                SELECT status, COUNT(*) AS count
                FROM public.orders
                WHERE created_at >= v_start
                GROUP BY status
            ) s
        ),

        'best_sellers', (
            SELECT COALESCE(
                jsonb_agg(
                    to_jsonb(b)
                    ORDER BY b.units_sold DESC, b.product_id
                ),
                '[]'::jsonb
            )
            FROM (
                SELECT
                    oi.product_id,
                    p.name AS product_name,
                    SUM(oi.quantity) AS units_sold,
                    SUM(
                        oi.quantity * oi.unit_price
                    ) AS product_value
                FROM public.order_items oi
                JOIN public.orders o
                    ON o.id = oi.order_id
                JOIN public.products p
                    ON p.id = oi.product_id
                WHERE o.status <> 'Cancelled'
                AND o.created_at >= v_start
                GROUP BY oi.product_id, p.name
                ORDER BY units_sold DESC, oi.product_id
                LIMIT 10
            ) b
        ),

        'inventory_alerts', (
            SELECT COALESCE(
                jsonb_agg(
                    to_jsonb(i)
                    ORDER BY i.stock_quantity, i.id
                ),
                '[]'::jsonb
            )
            FROM (
                SELECT
                    id,
                    name,
                    stock_quantity,
                    price
                FROM public.products
                WHERE is_active = true
                AND stock_quantity <= 5
                ORDER BY stock_quantity, id
                LIMIT 50
            ) i
        )

    ) INTO v_result;

    RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION
    public.admin_store_analytics(integer)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.admin_store_analytics(integer)
TO authenticated;

COMMIT;
