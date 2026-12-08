BEGIN;

-- Remove existing broad table privileges.
REVOKE ALL PRIVILEGES ON TABLE
    public.products,
    public.categories
FROM PUBLIC, anon, authenticated;

-- Remove existing explicit column privileges.
DO $$
DECLARE
    v_table text;
    v_columns text;
BEGIN
    FOREACH v_table IN ARRAY
        ARRAY['products', 'categories']
    LOOP
        SELECT string_agg(
            quote_ident(column_name),
            ', ' ORDER BY ordinal_position
        )
        INTO v_columns
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = v_table;

        EXECUTE format(
            'REVOKE ALL PRIVILEGES (%s)
             ON TABLE public.%I
             FROM PUBLIC, anon, authenticated',
            v_columns,
            v_table
        );
    END LOOP;
END;
$$;

-- Preserve public catalogue visibility.
GRANT SELECT ON TABLE
    public.products,
    public.categories
TO anon, authenticated;

-- Permit only approved product fields during insertion.
GRANT INSERT (
    category_id,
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
    price,
    stock_quantity,
    image_url,
    is_active
)
ON public.products
TO authenticated;

-- Permit only approved product fields during updates.
GRANT UPDATE (
    category_id,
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
    price,
    stock_quantity,
    image_url,
    is_active
)
ON public.products
TO authenticated;

-- Category management is restricted to category names.
GRANT INSERT (name)
ON public.categories
TO authenticated;

GRANT UPDATE (name)
ON public.categories
TO authenticated;

-- Automatically maintain product modification timestamps.
CREATE OR REPLACE FUNCTION
    public.plantwise_set_product_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at := clock_timestamp();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS
    plantwise_product_updated_at
ON public.products;

CREATE TRIGGER plantwise_product_updated_at
BEFORE UPDATE ON public.products
FOR EACH ROW
EXECUTE FUNCTION
    public.plantwise_set_product_updated_at();

REVOKE ALL ON FUNCTION
    public.plantwise_set_product_updated_at()
FROM PUBLIC, anon, authenticated;

COMMIT;
