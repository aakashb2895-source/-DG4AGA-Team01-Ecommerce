-- PlantWISE: My Plant Collection Security
-- Row-Level Security and least-privilege permissions.

BEGIN;

ALTER TABLE public.user_plants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plant_care_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plant_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plant_journal ENABLE ROW LEVEL SECURITY;

-- Remove default permissions.

REVOKE ALL PRIVILEGES ON TABLE
    public.user_plants,
    public.plant_care_logs,
    public.plant_reminders,
    public.plant_journal
FROM PUBLIC, anon, authenticated;

-- Grant authenticated users CRUD permissions.

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
    public.user_plants,
    public.plant_care_logs,
    public.plant_reminders,
    public.plant_journal
TO authenticated;

-- Plant ownership policy.

CREATE POLICY "Users manage their own plants"
ON public.user_plants
AS PERMISSIVE
FOR ALL
TO authenticated
USING (
    user_id = (SELECT auth.uid())
)
WITH CHECK (
    user_id = (SELECT auth.uid())
);

-- Care log ownership policy.

CREATE POLICY "Users manage their own care logs"
ON public.plant_care_logs
AS PERMISSIVE
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.user_plants p
        WHERE p.id = plant_care_logs.plant_id
        AND p.user_id = (SELECT auth.uid())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.user_plants p
        WHERE p.id = plant_care_logs.plant_id
        AND p.user_id = (SELECT auth.uid())
    )
);

-- Reminder ownership policy.

CREATE POLICY "Users manage their own reminders"
ON public.plant_reminders
AS PERMISSIVE
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.user_plants p
        WHERE p.id = plant_reminders.plant_id
        AND p.user_id = (SELECT auth.uid())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.user_plants p
        WHERE p.id = plant_reminders.plant_id
        AND p.user_id = (SELECT auth.uid())
    )
);

-- Growth journal ownership policy.

CREATE POLICY "Users manage their own journal"
ON public.plant_journal
AS PERMISSIVE
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.user_plants p
        WHERE p.id = plant_journal.plant_id
        AND p.user_id = (SELECT auth.uid())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.user_plants p
        WHERE p.id = plant_journal.plant_id
        AND p.user_id = (SELECT auth.uid())
    )
);

COMMIT;
