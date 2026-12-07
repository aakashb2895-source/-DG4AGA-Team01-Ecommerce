BEGIN;

-- Secure administrator role verification.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.is_admin()
TO authenticated;

-- Ensure row-level security remains enabled.
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Administrator product management.
GRANT INSERT ON public.products TO authenticated;

GRANT UPDATE (
  name,
  description,
  category_id,
  price,
  stock_quantity,
  image_url,
  is_active,
  updated_at
) ON public.products TO authenticated;

CREATE POLICY "Administrators can view all products"
ON public.products
FOR SELECT TO authenticated
USING (public.is_admin());

CREATE POLICY "Administrators can create products"
ON public.products
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "Administrators can update products"
ON public.products
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Administrator category management.
GRANT INSERT ON public.categories TO authenticated;
GRANT UPDATE (name) ON public.categories TO authenticated;

CREATE POLICY "Administrators can create categories"
ON public.categories
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "Administrators can update categories"
ON public.categories
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Administrator order management.
CREATE POLICY "Administrators can view all orders"
ON public.orders
FOR SELECT TO authenticated
USING (public.is_admin());

CREATE POLICY "Administrators can view all order items"
ON public.order_items
FOR SELECT TO authenticated
USING (public.is_admin());

-- Administrator customer visibility.
CREATE POLICY "Administrators can view customer profiles"
ON public.profiles
FOR SELECT TO authenticated
USING (
  public.is_admin()
  AND role = 'customer'
);

COMMIT;
