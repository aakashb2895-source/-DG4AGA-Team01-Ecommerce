BEGIN;

-- Ensure catalogue compatibility with the starter schema.
ALTER TABLE public.products
    ADD COLUMN IF NOT EXISTS short_description text,
    ADD COLUMN IF NOT EXISTS origin text,
    ADD COLUMN IF NOT EXISTS size text,
    ADD COLUMN IF NOT EXISTS care text,
    ADD COLUMN IF NOT EXISTS light_requirements text,
    ADD COLUMN IF NOT EXISTS watering text,
    ADD COLUMN IF NOT EXISTS soil_type text,
    ADD COLUMN IF NOT EXISTS care_level text;

-- Match the existing hosted catalogue's nullable description.
ALTER TABLE public.products
    ALTER COLUMN description DROP NOT NULL;


REVOKE ALL PRIVILEGES ON TABLE
    public.products,
    public.categories
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
    public.products,
    public.categories
TO anon, authenticated;

GRANT INSERT ON public.products
TO authenticated;

GRANT UPDATE (
    name,
    description,
    short_description,
    origin,
    size,
    care,
    light_requirements,
    watering,
    soil_type,
    care_level,
    category_id,
    price,
    stock_quantity,
    image_url,
    is_active,
    updated_at
)
ON public.products
TO authenticated;

GRANT INSERT ON public.categories
TO authenticated;

GRANT UPDATE (name)
ON public.categories
TO authenticated;

COMMIT;
