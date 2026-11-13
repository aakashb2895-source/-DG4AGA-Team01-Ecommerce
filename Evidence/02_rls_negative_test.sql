-- DG4AGA Week 6 RLS negative test
-- The transaction rolls back, so the test does not keep any changes.

begin;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

-- Expected result: one row owned by Customer A.
select id, buyer_id, product_id, quantity, unit_price
from public.workshop_orders
order by id;

-- Expected result: zero rows because this order belongs to Customer B.
select id, buyer_id, product_id, quantity, unit_price
from public.workshop_orders
where buyer_id = '22222222-2222-2222-2222-222222222222';

rollback;

