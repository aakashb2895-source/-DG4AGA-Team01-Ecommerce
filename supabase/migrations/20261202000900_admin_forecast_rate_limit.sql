BEGIN;

CREATE TABLE IF NOT EXISTS
    public.admin_forecast_rate_limits (
        user_id uuid PRIMARY KEY
            REFERENCES auth.users(id)
            ON DELETE CASCADE,

        window_start timestamptz
            NOT NULL DEFAULT now(),

        request_count integer
            NOT NULL DEFAULT 0
            CHECK (request_count >= 0)
    );

ALTER TABLE public.admin_forecast_rate_limits
ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES
ON TABLE public.admin_forecast_rate_limits
FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION
    public.consume_admin_forecast_quota()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid;
    v_count integer;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL
       OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required'
            USING ERRCODE = '42501';
    END IF;

    INSERT INTO public.admin_forecast_rate_limits AS limits (
        user_id,
        window_start,
        request_count
    )
    VALUES (
        v_user_id,
        now(),
        1
    )
    ON CONFLICT (user_id)
    DO UPDATE SET
        window_start = CASE
            WHEN limits.window_start
                <= now() - interval '10 minutes'
            THEN now()
            ELSE limits.window_start
        END,

        request_count = CASE
            WHEN limits.window_start
                <= now() - interval '10 minutes'
            THEN 1
            ELSE LEAST(limits.request_count + 1, 6)
        END

    RETURNING request_count INTO v_count;

    RETURN v_count <= 5;
END;
$$;

REVOKE ALL ON FUNCTION
    public.consume_admin_forecast_quota()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.consume_admin_forecast_quota()
TO authenticated;

COMMIT;
