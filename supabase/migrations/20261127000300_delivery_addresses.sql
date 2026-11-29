-- PlantWISE: Delivery Address Management
BEGIN;

CREATE TABLE IF NOT EXISTS public.delivery_addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL
        REFERENCES auth.users(id) ON DELETE CASCADE,
    label TEXT NOT NULL DEFAULT 'Home',
    first_name TEXT NOT NULL CHECK (length(trim(first_name)) > 0),
    last_name TEXT NOT NULL CHECK (length(trim(last_name)) > 0),
    phone TEXT NOT NULL CHECK (length(trim(phone)) > 0),
    address_line_1 TEXT NOT NULL CHECK (length(trim(address_line_1)) > 0),
    address_line_2 TEXT,
    city TEXT NOT NULL CHECK (length(trim(city)) > 0),
    county TEXT,
    postcode TEXT NOT NULL CHECK (length(trim(postcode)) > 0),
    country TEXT NOT NULL DEFAULT 'United Kingdom',
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS delivery_addresses_user_id_idx
ON public.delivery_addresses (user_id);

CREATE UNIQUE INDEX IF NOT EXISTS delivery_addresses_default_idx
ON public.delivery_addresses (user_id)
WHERE is_default = TRUE;

ALTER TABLE public.delivery_addresses
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.delivery_addresses
FROM PUBLIC, anon, authenticated;

GRANT SELECT, DELETE
ON TABLE public.delivery_addresses
TO authenticated;

GRANT INSERT (
    user_id, label, first_name, last_name, phone,
    address_line_1, address_line_2, city, county,
    postcode, country, is_default
)
ON TABLE public.delivery_addresses
TO authenticated;

GRANT UPDATE (
    label, first_name, last_name, phone,
    address_line_1, address_line_2, city, county,
    postcode, country, is_default
)
ON TABLE public.delivery_addresses
TO authenticated;

DROP POLICY IF EXISTS "Users can view own addresses"
ON public.delivery_addresses;

CREATE POLICY "Users can view own addresses"
ON public.delivery_addresses
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can add own addresses"
ON public.delivery_addresses;

CREATE POLICY "Users can add own addresses"
ON public.delivery_addresses
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own addresses"
ON public.delivery_addresses;

CREATE POLICY "Users can update own addresses"
ON public.delivery_addresses
FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own addresses"
ON public.delivery_addresses;

CREATE POLICY "Users can delete own addresses"
ON public.delivery_addresses
FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- Automatically update the modification timestamp.

CREATE OR REPLACE FUNCTION public.set_delivery_address_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS delivery_addresses_updated_at
ON public.delivery_addresses;

CREATE TRIGGER delivery_addresses_updated_at
BEFORE UPDATE ON public.delivery_addresses
FOR EACH ROW
EXECUTE FUNCTION public.set_delivery_address_updated_at();

-- Set a default delivery address.

CREATE OR REPLACE FUNCTION public.set_default_delivery_address(
    p_address_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
    v_user_id UUID := auth.uid();
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(v_user_id::text, 0)
    );

    PERFORM 1
    FROM public.delivery_addresses
    WHERE id = p_address_id
    AND user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Address not found';
    END IF;

    UPDATE public.delivery_addresses
    SET is_default = FALSE
    WHERE user_id = v_user_id
    AND is_default = TRUE
    AND id <> p_address_id;

    UPDATE public.delivery_addresses
    SET is_default = TRUE
    WHERE id = p_address_id
    AND user_id = v_user_id;
END;
$function$;

-- Delete an address and replace the default if necessary.

CREATE OR REPLACE FUNCTION public.delete_delivery_address(
    p_address_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
    v_user_id UUID := auth.uid();
    v_was_default BOOLEAN;
    v_next_address_id UUID;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(v_user_id::text, 0)
    );

    DELETE FROM public.delivery_addresses
    WHERE id = p_address_id
    AND user_id = v_user_id
    RETURNING is_default INTO v_was_default;

    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;

    IF v_was_default THEN
        SELECT id
        INTO v_next_address_id
        FROM public.delivery_addresses
        WHERE user_id = v_user_id
        ORDER BY created_at ASC, id ASC
        LIMIT 1;

        IF v_next_address_id IS NOT NULL THEN
            PERFORM public.set_default_delivery_address(
                v_next_address_id
            );
        END IF;
    END IF;

    RETURN TRUE;
END;
$function$;

REVOKE ALL ON FUNCTION
public.set_default_delivery_address(UUID)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
public.delete_delivery_address(UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.set_default_delivery_address(UUID)
TO authenticated, service_role;

GRANT EXECUTE ON FUNCTION
public.delete_delivery_address(UUID)
TO authenticated, service_role;

COMMIT;
