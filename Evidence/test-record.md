# Week 6 Security Workshop Test Record

## Team details

- Team number: Team 01
- Driver: To be confirmed with team
- Checker: To be confirmed with team
- Tester: To be confirmed with team
- Recorder: To be confirmed with team
- Branch: `shubhi/week6-security-improvement`
- Date: 13 November 2026

## Test 1 - Trusted purchase

| Item | Record |
|---|---|
| Input | Product 1, quantity 2 |
| Expected result | Unit price £30.00, remaining stock 3 |
| Actual result | Unit price £30.00, remaining stock 3 |
| Pass or fail | PASS |
| Evidence file | `trusted-purchase.png` |

The purchase function reads the product price directly from the database and does not accept a browser-supplied price parameter.

## Test 2 - RLS ownership

| Session | Request | Expected | Actual | Pass or fail |
|---|---|---|---|---|
| Customer A | Read own order | 1 row | 1 row | PASS |
| Customer A | Read Customer B order | 0 rows | 0 rows | PASS |

Evidence file: `rls-negative-test.png`

Additional checks:
- Customer B could read only Customer B's orders.
- Tests used a simulated authenticated role in Supabase SQL Editor.
- Duplicate workshop test orders were removed.

## Test 3 - Fraud score

| Example | Expected score | Actual score | Expected decision | Actual decision |
|---|---:|---:|---|---|
| Normal order | 0 | 0 | ALLOW | ALLOW |
| Suspicious order | 105 | 105 | REVIEW | REVIEW |
| Boundary case | 65 | 65 | REVIEW | REVIEW |

Automated test results:
- Tests passed: 1
- Tests failed: 0
- Overall status: PASS for executed tests

Evidence file: `fraud-score.png`

## Controlled project adaptation

- Project gap selected: Checkout and trusted purchase protection
- Planned change: Implement a secure purchase flow that reads product prices from the database, validates quantity, and updates stock atomically.
- Owner: To be confirmed with team
- Reviewer: To be confirmed with team
- Positive test: Valid purchase uses database price and reduces stock correctly.
- Negative test: Reject insufficient stock and invalid quantities.
- Rollback plan: Revert the proposed code changes and database migration if testing fails.

This adaptation is proposed for the PlantWISE project. The completed security tests were performed using workshop sandbox objects.

## Exit ticket

**What did we protect?**

We tested trusted product pricing, stock protection, order ownership using Row Level Security (RLS), and rule-based fraud detection.

**What did we try to break?**

We attempted purchases with insufficient stock and invalid quantities, tested cross-customer order visibility, and evaluated suspicious orders using fraud scoring.

**What happened?**

The tested security controls behaved as expected. Invalid purchases were rejected, stock remained unchanged after failed purchases, simulated RLS tests restricted order visibility, and fraud scoring returned the expected decisions.

**Where is the evidence?**

The test record and three supporting screenshots are stored in `evidence/week6/workshop/`.