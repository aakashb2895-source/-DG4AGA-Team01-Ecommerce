-- PlantWISE: Personal Wishlist
BEGIN;

CREATE TABLE IF NOT EXISTS public.wishlists (
    user_id UUID NOT NULL
        REFERENCES auth.users(id) ON DELETE CASCADE,
    product_id UUID NOT NULL
        REFERENCES public.products(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS wishlists_product_id_idx
ON public.wishlists (product_id);

ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.wishlists
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, DELETE
ON TABLE public.wishlists TO authenticated;

DROP POLICY IF EXISTS "Users can view own wishlist"
ON public.wishlists;

CREATE POLICY "Users can view own wishlist"
ON public.wishlists
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can add to own wishlist"
ON public.wishlists;

CREATE POLICY "Users can add to own wishlist"
ON public.wishlists
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete from own wishlist"
ON public.wishlists;

CREATE POLICY "Users can delete from own wishlist"
ON public.wishlists
FOR DELETE TO authenticated
USING (auth.uid() = user_id);

COMMIT;
