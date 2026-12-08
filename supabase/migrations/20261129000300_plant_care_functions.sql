-- PlantWISE: Plant Care Functions
-- Watering history and care reminder completion.

BEGIN;

CREATE OR REPLACE FUNCTION public.mark_plant_watered(
    p_plant_id uuid
)
RETURNS timestamp with time zone
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
    v_watered_at timestamptz := now();
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Unauthorised';
    END IF;

    UPDATE public.user_plants
    SET last_watered_at = v_watered_at
    WHERE id = p_plant_id
      AND user_id = auth.uid();

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Plant not found';
    END IF;

    INSERT INTO public.plant_care_logs (
        plant_id,
        care_type,
        performed_at
    )
    VALUES (
        p_plant_id,
        'watering',
        v_watered_at
    );

    RETURN v_watered_at;
END;
$function$;


CREATE OR REPLACE FUNCTION public.complete_plant_reminder(
    p_reminder_id uuid
)
RETURNS timestamp with time zone
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
    v_plant_id uuid;
    v_care_type text;
    v_completed_at timestamptz := now();
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Unauthorised';
    END IF;

    UPDATE public.plant_reminders r
    SET is_completed = true
    WHERE r.id = p_reminder_id
      AND r.is_completed = false
      AND EXISTS (
          SELECT 1
          FROM public.user_plants p
          WHERE p.id = r.plant_id
            AND p.user_id = auth.uid()
      )
    RETURNING r.plant_id, r.reminder_type
    INTO v_plant_id, v_care_type;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Reminder not found or already completed';
    END IF;

    INSERT INTO public.plant_care_logs (
        plant_id,
        care_type,
        performed_at
    )
    VALUES (
        v_plant_id,
        v_care_type,
        v_completed_at
    );

    IF v_care_type = 'watering' THEN
        UPDATE public.user_plants
        SET last_watered_at = v_completed_at
        WHERE id = v_plant_id
          AND user_id = auth.uid();
    END IF;

    RETURN v_completed_at;
END;
$function$;


-- Restrict function execution permissions.

REVOKE ALL ON FUNCTION
    public.mark_plant_watered(uuid)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
    public.complete_plant_reminder(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.mark_plant_watered(uuid)
TO authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.complete_plant_reminder(uuid)
TO authenticated, service_role;

COMMIT;
