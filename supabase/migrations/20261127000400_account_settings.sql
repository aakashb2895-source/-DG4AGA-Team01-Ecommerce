-- PlantWISE: Account Settings
-- Store personal notification preferences.

BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS notify_orders
    BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS notify_promotions
    BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS notify_plant_tips
    BOOLEAN NOT NULL DEFAULT FALSE;

REVOKE UPDATE (
  notify_orders,
  notify_promotions,
  notify_plant_tips
)
ON TABLE public.profiles
FROM PUBLIC, anon, authenticated;

GRANT UPDATE (
  notify_orders,
  notify_promotions,
  notify_plant_tips
)
ON TABLE public.profiles
TO authenticated;

COMMIT;
