
-- DG4AGA Week 6 RLS ownership test
-- Read-only tests using simulated authenticated identities.
-- No permanent database changes.

BEGIN;

-- TEST 1: Customer A session
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub =
  '11111111-1111-1111-1111-111111111111';

-- Customer A should see their own orders.
SELECT
  'A own orders' AS test_name,
  id, buyer_id, product_id, quantity, unit_price
FROM public.workshop_orders
WHERE buyer_id = '11111111-1111-1111-1111-111111111111';

-- Customer A should NOT see Customer B's orders.
SELECT
  'A cannot see B' AS test_name,
  id, buyer_id, product_id, quantity, unit_price
FROM public.workshop_orders
WHERE buyer_id = '22222222-2222-2222-2222-222222222222';

ROLLBACK;

BEGIN;

-- TEST 2: Customer B session
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub =
  '22222222-2222-2222-2222-222222222222';

-- Customer B should see their own orders.
SELECT
  'B own orders' AS test_name,
  id, buyer_id, product_id, quantity, unit_price
FROM public.workshop_orders
WHERE buyer_id = '22222222-2222-2222-2222-222222222222';

-- Customer B should NOT see Customer A's orders.
SELECT
  'B cannot see A' AS test_name,
  id, buyer_id, product_id, quantity, unit_price
FROM public.workshop_orders
WHERE buyer_id = '11111111-1111-1111-1111-111111111111';

ROLLBACK;
