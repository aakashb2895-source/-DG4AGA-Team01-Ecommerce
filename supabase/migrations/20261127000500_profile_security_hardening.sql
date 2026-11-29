-- PlantWISE: Profile Security Hardening
-- Apply least-privilege access to personal profiles.

BEGIN;

REVOKE ALL PRIVILEGES
ON TABLE public.profiles
FROM PUBLIC, anon, authenticated;

REVOKE ALL PRIVILEGES (
    id,
    role,
    created_at,
    display_name,
    first_name,
    last_name,
    phone,
    notify_orders,
    notify_promotions,
    notify_plant_tips
)
ON TABLE public.profiles
FROM PUBLIC, anon, authenticated;

GRANT SELECT
ON TABLE public.profiles
TO authenticated;

GRANT UPDATE (
    display_name,
    first_name,
    last_name,
    phone,
    notify_orders,
    notify_promotions,
    notify_plant_tips
)
ON TABLE public.profiles
TO authenticated;

COMMIT;
