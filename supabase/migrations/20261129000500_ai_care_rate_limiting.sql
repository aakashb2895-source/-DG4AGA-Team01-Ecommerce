-- PlantWISE: AI Plant Care Rate Limiting
-- Maximum 5 requests per minute and 30 requests per day.

BEGIN;

CREATE TABLE public.ai_care_rate_limits (
    user_id uuid PRIMARY KEY
        REFERENCES auth.users(id) ON DELETE CASCADE,
    minute_start timestamptz NOT NULL DEFAULT now(),
    minute_count integer NOT NULL DEFAULT 0,
    day_start date NOT NULL DEFAULT CURRENT_DATE,
    day_count integer NOT NULL DEFAULT 0
);

-- Protect rate limit counters.

ALTER TABLE public.ai_care_rate_limits
ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES
ON TABLE public.ai_care_rate_limits
FROM PUBLIC, anon, authenticated;

GRANT ALL PRIVILEGES
ON TABLE public.ai_care_rate_limits
TO service_role;

-- Secure rate limiting function.

CREATE OR REPLACE FUNCTION public.check_ai_care_rate_limit()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_user UUID := auth.uid();
    v_now TIMESTAMPTZ := clock_timestamp();
    v_today DATE := (v_now AT TIME ZONE 'UTC')::date;
    v_row public.ai_care_rate_limits%ROWTYPE;
BEGIN
    IF v_user IS NULL THEN
        RETURN FALSE;
    END IF;

    INSERT INTO public.ai_care_rate_limits (
        user_id,
        minute_start,
        day_start
    )
    VALUES (v_user, v_now, v_today)
    ON CONFLICT (user_id) DO NOTHING;

    SELECT *
    INTO v_row
    FROM public.ai_care_rate_limits
    WHERE user_id = v_user
    FOR UPDATE;

    IF v_now >= v_row.minute_start + INTERVAL '1 minute' THEN
        v_row.minute_start := v_now;
        v_row.minute_count := 0;
    END IF;

    IF v_row.day_start <> v_today THEN
        v_row.day_start := v_today;
        v_row.day_count := 0;
    END IF;

    IF v_row.minute_count >= 5
       OR v_row.day_count >= 30 THEN
        RETURN FALSE;
    END IF;

    UPDATE public.ai_care_rate_limits
    SET
        minute_start = v_row.minute_start,
        minute_count = v_row.minute_count + 1,
        day_start = v_row.day_start,
        day_count = v_row.day_count + 1
    WHERE user_id = v_user;

    RETURN TRUE;
END;
$function$;

-- Restrict function execution.

REVOKE ALL ON FUNCTION
    public.check_ai_care_rate_limit()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.check_ai_care_rate_limit()
TO authenticated, service_role;

COMMIT;
