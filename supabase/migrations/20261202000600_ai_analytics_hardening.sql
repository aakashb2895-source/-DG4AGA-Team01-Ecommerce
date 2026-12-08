BEGIN;

CREATE TABLE public.ai_search_event_owners (
    event_id uuid PRIMARY KEY
        REFERENCES public.ai_search_events(id)
        ON DELETE CASCADE,

    user_id uuid NOT NULL
        REFERENCES auth.users(id)
        ON DELETE CASCADE
);

CREATE INDEX ai_search_event_owners_user_idx
    ON public.ai_search_event_owners(user_id);

ALTER TABLE public.ai_search_event_owners
    ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.ai_search_event_owners
FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_ai_search(
    p_event_id uuid,
    p_source text,
    p_preferences text[],
    p_product_ids uuid[]
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_event_id uuid;
    v_owner uuid;
    v_count integer;
    v_product_id uuid;
    v_rank integer := 0;

    v_allowed_preferences text[] := ARRAY[
        'low-light',
        'full-sun',
        'partial-shade',
        'indirect-light',
        'easy-care',
        'moderate-care',
        'advanced-care',
        'drought-tolerant',
        'frequent-watering',
        'budget',
        'small-plants',
        'large-plants',
        'indoor',
        'outdoor',
        'flowering',
        'succulents',
        'office',
        'highly-rated',
        'in-stock',
        'other'
    ];
BEGIN
    IF v_user_id IS NULL OR NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = v_user_id
          AND role = 'customer'
    ) THEN
        RAISE EXCEPTION 'Customer authentication required'
            USING ERRCODE = '42501';
    END IF;

    IF p_event_id IS NULL
       OR p_source IS NULL
       OR p_source NOT IN (
           'gemini', 'semantic', 'chatbot'
       ) THEN
        RAISE EXCEPTION 'Invalid search event'
            USING ERRCODE = '22023';
    END IF;

    -- Serialize submissions sharing the same event ID.
    PERFORM pg_advisory_xact_lock(
        hashtextextended(p_event_id::text, 0)
    );

    IF EXISTS (
        SELECT 1
        FROM public.ai_search_events
        WHERE id = p_event_id
    ) THEN
        SELECT user_id INTO v_owner
        FROM public.ai_search_event_owners
        WHERE event_id = p_event_id;

        IF v_owner IS DISTINCT FROM v_user_id THEN
            RAISE EXCEPTION 'Invalid event ownership'
                USING ERRCODE = '42501';
        END IF;

        RETURN p_event_id;
    END IF;

    IF p_preferences IS NULL
       OR cardinality(p_preferences) > 10
       OR array_position(
           p_preferences, NULL::text
       ) IS NOT NULL
       OR NOT (
           p_preferences <@ v_allowed_preferences
       ) THEN
        RAISE EXCEPTION 'Invalid search preferences'
            USING ERRCODE = '22023';
    END IF;

    IF p_product_ids IS NULL
       OR cardinality(p_product_ids) > 3
       OR array_position(
           p_product_ids, NULL::uuid
       ) IS NOT NULL THEN
        RAISE EXCEPTION 'Invalid recommendations'
            USING ERRCODE = '22023';
    END IF;

    IF cardinality(p_product_ids) <> (
        SELECT count(DISTINCT item)
        FROM unnest(p_product_ids) AS item
    ) THEN
        RAISE EXCEPTION 'Duplicate recommendations'
            USING ERRCODE = '22023';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM unnest(p_product_ids) AS item
        WHERE NOT EXISTS (
            SELECT 1
            FROM public.products
            WHERE id = item
              AND is_active = true
        )
    ) THEN
        RAISE EXCEPTION 'Invalid catalogue product'
            USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.ai_analytics_rate_limits AS limits (
        user_id,
        window_start,
        event_count
    )
    VALUES (v_user_id, now(), 1)

    ON CONFLICT (user_id) DO UPDATE
    SET
        window_start = CASE
            WHEN limits.window_start
                 <= now() - interval '1 minute'
            THEN now()
            ELSE limits.window_start
        END,

        event_count = CASE
            WHEN limits.window_start
                 <= now() - interval '1 minute'
            THEN 1
            ELSE limits.event_count + 1
        END

    RETURNING event_count INTO v_count;

    IF v_count > 20 THEN
        RAISE EXCEPTION 'Analytics rate limit exceeded'
            USING ERRCODE = 'P0001';
    END IF;

    INSERT INTO public.ai_search_events (
        id,
        source,
        preferences,
        result_count
    )
    VALUES (
        p_event_id,
        p_source,
        ARRAY(
            SELECT DISTINCT preference
            FROM unnest(p_preferences) AS preference
            ORDER BY preference
        ),
        cardinality(p_product_ids)
    )
    ON CONFLICT (id) DO NOTHING
    RETURNING id INTO v_event_id;

    IF v_event_id IS NULL THEN
        RETURN p_event_id;
    END IF;

    INSERT INTO public.ai_search_event_owners (
        event_id, user_id
    )
    VALUES (
        v_event_id, v_user_id
    );

    FOREACH v_product_id IN ARRAY p_product_ids
    LOOP
        v_rank := v_rank + 1;

        INSERT INTO public.ai_recommendation_events (
            search_id,
            product_id,
            rank_position
        )
        VALUES (
            v_event_id,
            v_product_id,
            v_rank
        );
    END LOOP;

    RETURN v_event_id;
END;
$$;


REVOKE ALL ON FUNCTION public.record_ai_search(
    uuid, text, text[], uuid[]
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.record_ai_search(
    uuid, text, text[], uuid[]
)
TO authenticated;

CREATE OR REPLACE FUNCTION public.purge_expired_ai_analytics()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_deleted bigint;
BEGIN
    DELETE FROM public.ai_search_events
    WHERE created_at < now() - interval '365 days';

    GET DIAGNOSTICS v_deleted = ROW_COUNT;

    DELETE FROM public.ai_analytics_rate_limits
    WHERE window_start < now() - interval '1 day';

    RETURN v_deleted;
END;
$$;

REVOKE ALL ON FUNCTION
    public.purge_expired_ai_analytics()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.purge_expired_ai_analytics()
TO service_role;

COMMIT;
