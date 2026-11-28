<img width="757" height="833" alt="image" src="https://github.com/user-attachments/assets/f0918a7d-8622-4933-8f08-5e5afbea6e41" /># Week 6 Security Workshop Test Record

## Team Details

- **Team number:** Team 01
- **Driver:** To be confirmed with team
- **Checker:** To be confirmed with team
- **Tester:** To be confirmed with team
- **Recorder:** To be confirmed with team
- **Branch:** `shubhi/week6-security-improvement`
- **Original workshop date:** 13 November 2026
- **Evidence review and correction:** 18 November 2026
- **Pull Request:** #15

## Test 1 – Trusted Purchase

| Item | Record |
|---|---|
| Input | Product 1, quantity 2 |
| Expected result | Unit price £30.00, remaining stock 3 |
| Actual result | Unit price £30.00, remaining stock 3 |
| Pass or fail | PASS |
| Evidence file | `trusted-purchase.png` |

The workshop purchase function retrieved the product price from the database rather than accepting a browser-supplied price parameter.

Additional negative tests were performed for insufficient stock and invalid quantities. These requests were rejected without reducing the remaining stock.

**Scope:** Tested using isolated workshop database objects, not the live PlantWISE checkout flow.

## Test 2 – Row Level Security (RLS) Ownership

The RLS tests were performed in the Supabase SQL Editor using simulated authenticated identities.

**Customer A:** `11111111-1111-1111-1111-111111111111`

**Customer B:** `22222222-2222-2222-2222-222222222222`

Before testing, the workshop database was checked to confirm that both customers had existing orders.

| Session | Request | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| Customer A | Read own orders | At least 1 row | Own order visible | PASS |
| Customer A | Read Customer B's orders | 0 rows | 0 rows | PASS |
| Customer B | Read own orders | At least 1 row | Own order visible | PASS |
| Customer B | Read Customer A's orders | 0 rows | 0 rows | PASS |

### RLS Evidence

**Evidence file:** `rls-negative-test.png`

The combined evidence image contains the results of all four RLS tests, including own-order visibility and blocked cross-customer access.

Each simulated customer identity could access its own workshop orders but could not access the other customer's orders.

**Limitation:** These tests used simulated authenticated identities in the Supabase SQL Editor, not actual application login sessions.

**Status:** PASS for the four executed SQL Editor tests. Evidence is ready for reviewer verification once uploaded to the PR.

## Test 3 – Fraud Scoring

| Example | Expected Score | Actual Score | Expected Decision | Actual Decision |
|---|---:|---:|---|---|
| Normal order | 0 | 0 | ALLOW | ALLOW |
| Suspicious order | 105 | 105 | REVIEW | REVIEW |
| Boundary case | 65 | 65 | REVIEW | REVIEW |

### Automated Test Results

- **Tests passed:** 1
- **Tests failed:** 0
- **Overall status:** PASS

The fraud scoring prototype was executed locally using Node.js and produced the expected scores and decisions.

**Evidence file:** `fraud-score.png`

## Controlled Project Adaptation

- **Project gap selected:** Checkout and trusted purchase protection
- **Proposed improvement:** Implement a secure purchase flow that reads product prices from the database, validates quantities, and updates stock atomically.
- **Owner:** To be confirmed with team
- **Reviewer:** To be confirmed with team
- **Positive test:** Valid purchase uses the database price and reduces stock correctly.
- **Negative tests:** Reject insufficient stock and invalid quantities.
- **Rollback plan:** Revert proposed code changes and database migration if testing fails.

This adaptation remains a proposal for PlantWISE. The completed security tests were performed using isolated workshop objects and do not demonstrate that the live checkout has been modified.

## Pull Request and CI Review

**Pull Request:** #15

**Reviewer:** Arjan Madam, Team 01

**Review outcome:** Partially satisfactory – corrections required before approval.

### Follow-up Checklist

- [x] Execute Customer A own-order test.
- [x] Execute Customer A cross-user negative test.
- [x] Execute Customer B own-order test.
- [x] Execute Customer B cross-user negative test.
- [x] Prepare combined RLS evidence image.
- [x] Update test record with all four RLS results.
- [ ] Verify updated RLS SQL script and evidence are committed and pushed.
- [ ] Investigate and resolve or explain the Next.js CI/build failure.
- [ ] Resolve Vercel deployment access issue with the team owner, or document why deployment is not required for the workshop.
- [ ] Request final review of PR #15.

**Approval status:** Pending final review.

## Exit Ticket

### What did we protect?

We tested trusted product pricing, stock protection, order ownership using Row Level Security (RLS), and rule-based fraud detection.

### What did we try to break?

We attempted purchases with insufficient stock and invalid quantities, tested cross-customer order visibility in both directions, and evaluated suspicious orders using fraud scoring.

### What happened?

The trusted purchase tests returned the expected database price and stock values. Invalid purchases were rejected without reducing stock.

All four simulated RLS ownership tests returned the expected results: each customer could view their own orders but not the other customer's orders.

The fraud scoring prototype produced the expected ALLOW and REVIEW decisions, and the automated test passed.

### Where is the evidence?

The test record, SQL scripts, JavaScript fraud scoring files, and supporting screenshots are stored in the repository's `Evidence/` folder.

**Final workshop status:** Practical tests completed; PR evidence verification, CI investigation, and reviewer approval pending.

## CI and Deployment Review

### Next.js CI
- **Build status:** PASS
- **Result:** The Next.js application build completed successfully.
- **Warnings:** 11 warnings and 1 notice were reported.
- **Notice:** Node.js 20 deprecation notice.
- **ESLint:** Warnings were reported, including image optimisation suggestions and unused variables.
- **Evidence:** GitHub Actions build job for PR #15.

### Vercel Deployment
- **Deployment status:** Not completed.
- **Issue:** Vercel reported that the contributor was not a member of the project team.
- **Team decision:** Deployment was not required for this workshop.
- **Action:** No live deployment changes were made.

### Final Status
The Next.js CI build passed. Vercel deployment was not required, following the team's decision. The deployment access issue is documented for review.
