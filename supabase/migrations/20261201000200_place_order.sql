BEGIN;

ALTER TABLE public.orders
ADD COLUMN request_id uuid NOT NULL DEFAULT gen_random_uuid();

ALTER TABLE public.orders
ADD CONSTRAINT orders_unique_request
UNIQUE (user_id, request_id);

CREATE FUNCTION public.place_order(
  p_address_id uuid,
  p_items jsonb,
  p_request_id uuid,
  p_expected_total numeric
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_address jsonb;
  v_item record;
  v_product record;
  v_subtotal numeric := 0;
  v_delivery numeric := 0;
  v_total numeric := 0;
  v_items jsonb := '[]'::jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = v_user_id AND role = 'customer'
  ) THEN
    RAISE EXCEPTION 'Customer account required';
  END IF;

  IF p_request_id IS NULL THEN
    RAISE EXCEPTION 'Request ID required';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      v_user_id::text || p_request_id::text, 0
    )
  );

  SELECT id INTO v_order_id
  FROM public.orders
  WHERE user_id = v_user_id
    AND request_id = p_request_id;

  IF FOUND THEN
    RETURN v_order_id;
  END IF;

  SELECT to_jsonb(a) - 'user_id'
  INTO v_address
  FROM public.delivery_addresses a
  WHERE a.id = p_address_id
    AND a.user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid delivery address';
  END IF;

  IF p_items IS NULL
     OR jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'Invalid basket';
  END IF;

  IF jsonb_array_length(p_items) = 0
     OR jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'Invalid basket size';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_items) AS e(item)
    WHERE jsonb_typeof(item) <> 'object'
       OR NOT (item ? 'product_id')
       OR NOT (item ? 'quantity')
       OR NOT (item ? 'unit_price')
  ) THEN
    RAISE EXCEPTION 'Invalid basket item';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_items) AS e(item)
    CROSS JOIN LATERAL jsonb_object_keys(item) AS k(key)
    WHERE key NOT IN (
      'product_id', 'quantity', 'unit_price'
    )
  ) THEN
    RAISE EXCEPTION 'Unexpected basket field';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_items)
      AS x(product_id uuid, quantity integer, unit_price numeric)
    GROUP BY product_id
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate product';
  END IF;

  FOR v_item IN
    SELECT *
    FROM jsonb_to_recordset(p_items)
      AS x(product_id uuid, quantity integer, unit_price numeric)
    ORDER BY product_id
  LOOP
    IF v_item.product_id IS NULL
       OR v_item.quantity IS NULL
       OR v_item.quantity < 1
       OR v_item.unit_price IS NULL THEN
      RAISE EXCEPTION 'Invalid product or quantity';
    END IF;

    SELECT id, name, price, stock_quantity, image_url
    INTO v_product
    FROM public.products
    WHERE id = v_item.product_id
      AND is_active = true
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product unavailable';
    END IF;

    IF v_product.stock_quantity < v_item.quantity THEN
      RAISE EXCEPTION 'Insufficient stock';
    END IF;

    IF v_product.price <> v_item.unit_price THEN
      RAISE EXCEPTION 'Product price has changed';
    END IF;

    v_subtotal := v_subtotal
      + (v_product.price * v_item.quantity);

    v_items := v_items || jsonb_build_array(
      jsonb_build_object(
        'product_id', v_product.id,
        'product_name', v_product.name,
        'image_url', v_product.image_url,
        'quantity', v_item.quantity,
        'unit_price', v_product.price
      )
    );
  END LOOP;

  v_delivery := CASE
    WHEN v_subtotal >= 50 THEN 0
    WHEN v_subtotal <= 0 THEN 0
    ELSE 3.99
  END;

  v_total := v_subtotal + v_delivery;

  IF p_expected_total IS DISTINCT FROM v_total THEN
    RAISE EXCEPTION 'Order total has changed';
  END IF;

  INSERT INTO public.orders (
    user_id,
    request_id,
    delivery_address,
    subtotal,
    delivery_fee,
    total
  )
  VALUES (
    v_user_id,
    p_request_id,
    v_address,
    v_subtotal,
    v_delivery,
    v_total
  )
  RETURNING id INTO v_order_id;

  INSERT INTO public.order_items (
    order_id,
    product_id,
    product_name,
    image_url,
    quantity,
    unit_price
  )
  SELECT
    v_order_id,
    x.product_id,
    x.product_name,
    x.image_url,
    x.quantity,
    x.unit_price
  FROM jsonb_to_recordset(v_items) AS x(
    product_id uuid,
    product_name text,
    image_url text,
    quantity integer,
    unit_price numeric
  );

  UPDATE public.products p
  SET stock_quantity = p.stock_quantity - x.quantity
  FROM jsonb_to_recordset(v_items)
    AS x(product_id uuid, quantity integer)
  WHERE p.id = x.product_id;

  RETURN v_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(
  uuid, jsonb, uuid, numeric
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.place_order(
  uuid, jsonb, uuid, numeric
) TO authenticated;

COMMIT;