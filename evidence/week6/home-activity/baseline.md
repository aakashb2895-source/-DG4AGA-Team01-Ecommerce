# Week 6 Security Baseline – Pathway D (Transparent Risk Review)

## 1. Affected Component
- **File:** `src/app/ai-search/page.jsx` (AI Semantic Plant Search)
- **Supporting Module Added (PR #16):** `src/app/ai-search/risk-review.js`

## 2. Original AI Search Behaviour (Before Improvement)
- Prior to PR #16 (reference: `origin/main:src/app/ai-search/page.jsx`), the AI Search page ran browser-based semantic similarity matching via the AI Web Worker and displayed top plant matches with only a raw cosine similarity percentage.
- There was **no rule-based risk evaluation**, **no ALLOW/REVIEW decision indicator**, **no human-in-the-loop disclaimer**, and **no warning** when a user entered conflicting/unrealistic plant care requirements (e.g., *"full sun and complete darkness"*) or when similarity scores fell below a safe confidence threshold (`< 35.0%`).

## 3. Identified Risk
- **Over-reliance on opaque AI similarity scores:** Users could receive low-confidence or contradictory plant recommendations presented with the same visual certainty as strong matches, leading to poor plant care advice without transparency into why a result might need manual review.

## 4. Before-Improvement Evidence (Code Reference)
- **Baseline Code Reference:** `origin/main:src/app/ai-search/page.jsx` (prior to commit `b56433a` and PR #16). In the baseline implementation, result cards rendered `item.name`, `item.description`, and similarity percentage directly without invoking `evaluateRiskReview()`.

## 5. Updated Rollback Plan (Pathway D)
1. **Immediate Code Rollback:** Revert PR #16 on `main` using `git revert <merge-commit-sha>` (or remove the `evaluateRiskReview` import/UI block from `src/app/ai-search/page.jsx` and delete `src/app/ai-search/risk-review.js`).
2. **Verify Build & Lint:** Run `npm run lint` and `npm run build` to confirm the application compiles cleanly in its pre-PR #16 state.
3. **Redeploy & Notify:** Push the revert commit so CI/CD redeploys the previous stable build, and notify the team in Planner/GitHub before attempting any further changes.
4. Do not restore broad `SECURITY DEFINER` execution permissions on Supabase without a separate security review.

## 6. Checked By
- **Prem Kumar** – initial baseline, Pathway D implementation, and unit/manual test verification.
- **Karina** – PR #16 code review.

---

## 7. Additional Security Observations (Supabase Baseline Findings)

# Week 6 - Baseline Record

**Project:** DG4AGA Team 01 E-commerce  
**Website:** PlantWISE  
**Branch:** Prem-kumar/week6-security-improvement

## Current Behaviour

The PlantWISE application uses Supabase Authentication.

During earlier checks, the Supabase Security Advisor initially displayed three warnings.

Two warnings concerned execution permissions on the `public.handle_new_user()` SECURITY DEFINER function.

After the execution permissions were revoked from the `PUBLIC`, `anon`, and `authenticated` roles, a SQL verification query returned `false` for both anonymous and authenticated execution permissions.

The Security Advisor subsequently displayed one remaining warning concerning leaked password protection.

A separate registration attempt displayed the message "Error sending confirmation email". The authentication logs indicated that the default email service was restricted to sending test emails to authorised addresses.

## Risk

Overly broad execution permissions on a SECURITY DEFINER function may increase security exposure.

Disabled leaked password protection means known compromised passwords are not automatically rejected through that feature.

Email delivery restrictions may prevent some users from completing registration.

These are observed configuration issues and potential risks, not proof of a successful security exploit.

## Affected Component

- Supabase Authentication
- PostgreSQL function `public.handle_new_user()`
- Email confirmation and password security settings

## Evidence

Earlier Supabase Security Advisor screenshots showed three warnings initially and one warning after the function permission changes.

SQL query results showed:

- `anon_can_execute = false`
- `authenticated_can_execute = false`

Authentication logs showed an email delivery error during registration.

Sanitised screenshots will be added to the `screenshots/` directory.
