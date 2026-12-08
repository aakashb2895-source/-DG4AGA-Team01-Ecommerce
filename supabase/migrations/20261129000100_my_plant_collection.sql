-- PlantWISE: My Plant Collection
-- Personal plants, care logs, reminders and growth journal.

BEGIN;

CREATE TABLE public.user_plants (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL DEFAULT auth.uid()
        REFERENCES auth.users(id) ON DELETE CASCADE,
    product_id uuid
        REFERENCES public.products(id) ON DELETE SET NULL,
    plant_name text NOT NULL
        CHECK (char_length(trim(plant_name)) BETWEEN 1 AND 150),
    nickname text,
    image_url text,
    location text,
    acquired_date date,
    watering_interval_days integer
        CHECK (watering_interval_days BETWEEN 1 AND 365),
    last_watered_at timestamptz,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.plant_care_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    plant_id uuid NOT NULL
        REFERENCES public.user_plants(id) ON DELETE CASCADE,
    care_type text NOT NULL
        CHECK (care_type IN (
            'watering',
            'fertilising',
            'repotting',
            'pruning',
            'other'
        )),
    performed_at timestamptz NOT NULL DEFAULT now(),
    notes text
);

CREATE TABLE public.plant_reminders (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    plant_id uuid NOT NULL
        REFERENCES public.user_plants(id) ON DELETE CASCADE,
    reminder_type text NOT NULL
        CHECK (reminder_type IN (
            'watering',
            'fertilising',
            'repotting',
            'pruning',
            'other'
        )),
    due_date date NOT NULL,
    is_completed boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.plant_journal (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    plant_id uuid NOT NULL
        REFERENCES public.user_plants(id) ON DELETE CASCADE,
    title text NOT NULL,
    notes text,
    image_url text,
    entry_date date NOT NULL DEFAULT CURRENT_DATE,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX user_plants_user_idx
    ON public.user_plants(user_id);

CREATE INDEX plant_care_logs_plant_idx
    ON public.plant_care_logs(plant_id);

CREATE INDEX plant_reminders_plant_idx
    ON public.plant_reminders(plant_id);

CREATE INDEX plant_journal_plant_idx
    ON public.plant_journal(plant_id);

-- Enable security immediately.
ALTER TABLE public.user_plants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plant_care_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plant_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plant_journal ENABLE ROW LEVEL SECURITY;

COMMIT;
