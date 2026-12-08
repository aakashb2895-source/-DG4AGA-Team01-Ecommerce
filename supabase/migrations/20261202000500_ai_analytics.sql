BEGIN;

CREATE TABLE public.ai_search_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    source text NOT NULL
        CHECK (source IN (
            'gemini',
            'semantic',
            'chatbot'
        )),

    preferences text[] NOT NULL DEFAULT '{}',

    result_count integer NOT NULL
        CHECK (result_count BETWEEN 0 AND 3),

    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ai_recommendation_events (
    search_id uuid NOT NULL
        REFERENCES public.ai_search_events(id)
        ON DELETE CASCADE,

    product_id uuid NOT NULL
        REFERENCES public.products(id)
        ON DELETE RESTRICT,

    rank_position integer NOT NULL
        CHECK (rank_position BETWEEN 1 AND 3),

    PRIMARY KEY (search_id, product_id),

    UNIQUE (search_id, rank_position)
);

CREATE TABLE public.ai_analytics_rate_limits (
    user_id uuid PRIMARY KEY
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    window_start timestamptz NOT NULL DEFAULT now(),

    event_count integer NOT NULL DEFAULT 0
        CHECK (event_count >= 0)
);

CREATE INDEX ai_search_events_created_at_idx
    ON public.ai_search_events(created_at);

CREATE INDEX ai_recommendation_product_idx
    ON public.ai_recommendation_events(product_id);

ALTER TABLE public.ai_search_events
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.ai_recommendation_events
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.ai_analytics_rate_limits
    ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
    public.ai_search_events,
    public.ai_recommendation_events,
    public.ai_analytics_rate_limits
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
    public.ai_search_events,
    public.ai_recommendation_events
TO authenticated;

CREATE POLICY "Administrators can view AI searches"
ON public.ai_search_events
FOR SELECT TO authenticated
USING (public.is_admin());

CREATE POLICY "Administrators can view AI recommendations"
ON public.ai_recommendation_events
FOR SELECT TO authenticated
USING (public.is_admin());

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

COMMIT;
