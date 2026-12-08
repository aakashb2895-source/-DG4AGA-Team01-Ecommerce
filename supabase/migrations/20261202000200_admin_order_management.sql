BEGIN;

ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS status_updated_at
timestamptz;

CREATE OR REPLACE FUNCTION public.admin_update_order_status(
  p_order_id uuid,
  p_new_status text
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required'
      USING ERRCODE = '42501';
  END IF;

  IF p_new_status IS NULL OR p_new_status NOT IN (
    'Processing',
    'Shipped',
    'Delivered',
    'Cancelled'
  ) THEN
    RAISE EXCEPTION 'Invalid order status'
      USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found'
      USING ERRCODE = 'P0002';
  END IF;

  -- Repeated requests must not restore stock twice.
  IF v_order.status = p_new_status THEN
    RETURN v_order;
  END IF;

  IF NOT (
    (
      v_order.status = 'Processing'
      AND p_new_status IN ('Shipped', 'Cancelled')
    )
    OR
    (
      v_order.status = 'Shipped'
      AND p_new_status = 'Delivered'
    )
  ) THEN
    RAISE EXCEPTION 'Invalid order status transition'
      USING ERRCODE = '22023';
  END IF;

  -- Restore inventory when an unshipped order is cancelled.
  IF p_new_status = 'Cancelled' THEN

    PERFORM p.id
    FROM public.products p
    JOIN public.order_items oi
      ON oi.product_id = p.id
    WHERE oi.order_id = p_order_id
    ORDER BY p.id
    FOR UPDATE OF p;

    UPDATE public.products p
    SET stock_quantity = p.stock_quantity + oi.quantity,
        updated_at = now()
    FROM public.order_items oi
    WHERE oi.order_id = p_order_id
      AND oi.product_id = p.id;

  END IF;

  UPDATE public.orders
  SET status = p_new_status,
      status_updated_at = now()
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$$;

REVOKE ALL ON FUNCTION
public.admin_update_order_status(uuid, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.admin_update_order_status(uuid, text)
TO authenticated;

COMMIT;
