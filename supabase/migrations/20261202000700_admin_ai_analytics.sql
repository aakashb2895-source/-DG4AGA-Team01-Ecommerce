BEGIN;

CREATE OR REPLACE FUNCTION public.admin_ai_analytics(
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

    IF p_days IS NULL
       OR p_days NOT IN (7, 30, 90, 365) THEN
        RAISE EXCEPTION 'Invalid analytics period'
            USING ERRCODE = '22023';
    END IF;

    v_start :=
        (
            date_trunc('day', now() AT TIME ZONE 'UTC')
            - (p_days - 1) * interval '1 day'
        ) AT TIME ZONE 'UTC';

    WITH events AS (
        SELECT *
        FROM public.ai_search_events
        WHERE created_at >= v_start
          AND created_at <= now()
    ),

    recommendations AS (
        SELECT r.*
        FROM public.ai_recommendation_events r
        JOIN events e ON e.id = r.search_id
    ),

    summary AS (
        SELECT
            count(*) AS total_searches,

            count(*) FILTER (
                WHERE result_count > 0
            ) AS matched_searches,

            count(*) FILTER (
                WHERE result_count = 0
            ) AS no_match_searches

        FROM events
    ),

    sources AS (
        SELECT
            source,
            count(*) AS searches,
            sum(result_count) AS recommendations
        FROM events
        GROUP BY source
    ),

    preferences AS (
        SELECT
            preference,
            count(*) AS searches
        FROM events e
        CROSS JOIN LATERAL
            unnest(e.preferences) AS preference
        GROUP BY preference
        ORDER BY searches DESC, preference
        LIMIT 20
    ),

    popular_products AS (
        SELECT
            p.id AS product_id,
            p.name AS product_name,
            p.stock_quantity,
            p.is_active,

            count(*) AS recommendation_count,

            count(*) FILTER (
                WHERE r.rank_position = 1
            ) AS first_rank_count,

            round(avg(r.rank_position), 2)
                AS average_rank

        FROM recommendations r
        JOIN public.products p
            ON p.id = r.product_id

        GROUP BY
            p.id,
            p.name,
            p.stock_quantity,
            p.is_active

        ORDER BY
            recommendation_count DESC,
            first_rank_count DESC,
            p.id

        LIMIT 10
    ),

    daily_activity AS (
        SELECT
            (created_at AT TIME ZONE 'UTC')::date
                AS day,

            count(*) AS searches,

            sum(result_count) AS recommendations

        FROM events
        GROUP BY 1
    )

    SELECT jsonb_build_object(
        'period_days', p_days,

        'total_searches', s.total_searches,

        'matched_searches', s.matched_searches,

        'no_match_searches', s.no_match_searches,

        'total_recommendations', (
            SELECT count(*) FROM recommendations
        ),

        'match_rate', CASE
            WHEN s.total_searches = 0 THEN NULL
            ELSE round(
                100.0 * s.matched_searches
                / s.total_searches,
                2
            )
        END,

        'sources', COALESCE(
            (
                SELECT jsonb_agg(
                    to_jsonb(x) ORDER BY x.source
                )
                FROM sources x
            ),
            '[]'::jsonb
        ),

        'popular_preferences', COALESCE(
            (
                SELECT jsonb_agg(
                    to_jsonb(x)
                    ORDER BY x.searches DESC, x.preference
                )
                FROM preferences x
            ),
            '[]'::jsonb
        ),

        'popular_products', COALESCE(
            (
                SELECT jsonb_agg(
                    to_jsonb(x)
                    ORDER BY
                        x.recommendation_count DESC,
                        x.first_rank_count DESC,
                        x.product_id
                )
                FROM popular_products x
            ),
            '[]'::jsonb
        ),

        'daily_activity', COALESCE(
            (
                SELECT jsonb_agg(
                    to_jsonb(x) ORDER BY x.day
                )
                FROM daily_activity x
            ),
            '[]'::jsonb
        )
    )
    INTO v_result
    FROM summary s;

    RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION
    public.admin_ai_analytics(integer)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.admin_ai_analytics(integer)
TO authenticated;

COMMIT;
