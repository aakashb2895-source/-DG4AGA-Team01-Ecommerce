# Week 6 Home Activity – Test & Evidence Record

## 1. Selected Pathway
- **Pathway D – Transparent Risk Review**
- **Component:** AI Plant Search (`/ai-search` – `src/app/ai-search/page.jsx`)
- **Gap Defined:** The PlantWISE AI Search previously returned plant recommendations with similarity percentages but did not flag conflicting, unrealistic, vague, or low-confidence queries for human review. Without a transparent rule-based check, a user could rely on misleading plant recommendations.

> **Important Claim Boundary:** The implemented `evaluateRiskReview` check is a transparent, rule-based prototype that recommends `ALLOW` or `REVIEW`. It is **not** a trained machine-learning fraud or risk detector. A human user always makes the final decision.

---

## 2. Baseline & Security Control
- **Baseline:** Recorded in `evidence/week6/home-activity/baseline.md` and Supabase Security Advisor screenshot (`screenshots/leaked-password-warning.png`). Duplicate `.png.png` screenshot was removed in commit `9ee3705`.
- **Controlled Improvement:** Added `evaluateRiskReview(queryText, score)` in `src/app/ai-search/page.jsx` (commit `b56433a`, merged with `main` in `bf20d76`).
  - Recommends **REVIEW** (amber badge) if:
    1. Query contains conflicting/unrealistic terms (e.g., `"no water"`, `"complete darkness"`, `"zero light"`, `"never water"`), OR
    2. Query is minimal/vague (`< 10` characters or `< 2` words), OR
    3. Similarity score is below `35%` (`< 0.35`).
  - Recommends **ALLOW** (green badge) for clear requests meeting the threshold.
  - Displays a visible note: *"Rule-based prototype — user makes the final decision."*

---

## 3. Test Plan & Results (Given–When–Then)

### Test 1 (T1) – Normal Case
- **Given:** A user is on the PlantWISE AI Search page (`/ai-search`) using synthetic/catalogue plant data.
- **When:** The user submits a clear, realistic query: `"I need an easy-care plant for a bedroom with little sunlight."`
- **Then:** The system returns relevant plant recommendations with similarity scores (`>= 35%`) and displays `Rule Recommendation: ALLOW` ("Clear request and acceptable match score."), allowing the user to make the final decision.

### Test 2 (T2) – High-Risk / Conflicting Case
- **Given:** A user is on the PlantWISE AI Search page (`/ai-search`).
- **When:** The user submits conflicting/unrealistic requirements: `"I want a plant that needs no water, survives in complete darkness and grows very fast."`
- **Then:** The system handles the query without crashing, displays recommendations, and flags them with `Rule Recommendation: REVIEW` ("Conflicting or unrealistic plant requirements detected.") so the user reviews before deciding.

### Test 3 (T3) – Boundary / Minimal Input Case
- **Given:** A user is on the PlantWISE AI Search page (`/ai-search`).
- **When:** The user submits a minimal single-word query: `"plant"`
- **Then:** The system handles the minimal input without errors and flags the results with `Rule Recommendation: REVIEW` ("Minimal or vague input (under 10 characters or 2 words).") for user review.

---

## 4. Test Summary Table

| Test ID | Scenario | Expected | Actual | Result | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **T1** | Normal authorised AI Search query (`"I need an easy-care plant for a bedroom with little sunlight."`) | Relevant recommendations returned with match scores and `ALLOW` recommendation for user review | AI Search returned 3 plant matches with similarity scores (`37.8%–38.3%`); `evaluateRiskReview` rule evaluates as `ALLOW` | **PASS** | `Week 6 .docx` (T1 screenshots) & commit `b56433a` |
| **T2** | High-risk / conflicting query (`"I want a plant that needs no water, survives in complete darkness and grows very fast."`) | System handles query safely without crashing and flags `REVIEW` for human decision | AI Search returned 3 matches without crashing; `evaluateRiskReview` triggers `REVIEW` ("Conflicting or unrealistic plant requirements detected.") | **PASS** | `Week 6 .docx` (T2 screenshots) & commit `b56433a` |
| **T3** | Boundary / minimal input (`"plant"`) | System handles minimal input without error and flags `REVIEW` due to vague input | AI Search returned 3 matches without errors; `evaluateRiskReview` triggers `REVIEW` ("Minimal or vague input (under 10 characters or 2 words).") | **PASS** | `Week 6 .docx` (T3 screenshots) & commit `b56433a` |

*(Note: CI/Vercel preview build on PR #16 currently fails due to a pre-existing ESLint error in `src/app/products/products-catalogue.tsx:319` from `main`, unrelated to `src/app/ai-search/page.jsx` which passed ESLint with 0 errors.)*

---

## 5. Review, Rollback & Traceability
- **Owner / Driver:** Arjun (PR #16, branch `Prem-kumar/week6-security-improvement`)
- **Reviewer:** Karina (Review requested on PR #16)
- **Review Date:** Pending final approval (25 Nov 2026)
- **Rollback Plan:** Because all changes are isolated on branch `Prem-kumar/week6-security-improvement` and only modify `src/app/ai-search/page.jsx`, the team can safely undo the change at any time by reverting commit `b56433a` (`git revert b56433a`) or closing PR #16 without merging into `main`. No database schema or production data was altered.
- **Traceability:** Linked to Week 6 Home Activity tasks in Team Planner and Pull Request #16 (`evidence/week6/home-activity/pull-request-link.txt`).

---

## 6. Conclusion
1. **What did the team protect?**
   We protected users from blindly trusting AI Search recommendations on vague, conflicting, or low-confidence plant queries by adding a transparent, rule-based `ALLOW` / `REVIEW` indicator.
2. **What did the team try to break?**
   We tested the AI Search against unrealistic/conflicting requirements (no water + complete darkness) and minimal single-word boundary inputs (`"plant"`), alongside a normal realistic query.
3. **What happened?**
   All three tests passed without crashes or errors. Normal queries meet the `ALLOW` rule, while conflicting and minimal queries are flagged as `REVIEW` with a clear reason so the user makes the final decision.
4. **Where can another person find the evidence?**
   - **Code change:** `src/app/ai-search/page.jsx` (commit `b56433a` on branch `Prem-kumar/week6-security-improvement`)
   - **Baseline & Test Record:** `evidence/week6/home-activity/baseline.md` and `evidence/week6/home-activity/test-record.md`
   - **Screenshots & Word Report:** `evidence/week6/home-activity/screenshots/` and `Week 6 .docx`
   - **Pull Request:** PR #16 (`evidence/week6/home-activity/pull-request-link.txt`)
