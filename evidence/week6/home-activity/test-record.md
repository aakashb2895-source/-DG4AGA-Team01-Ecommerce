# Week 6 Home Activity – Test & Evidence Record

## 1. Selected Pathway
- **Pathway D – Transparent Risk Review**
- **Component:** AI Plant Search (`/ai-search` – `src/app/ai-search/page.jsx` & `src/app/ai-search/risk-review.js`)
- **Gap Defined:** The PlantWISE AI Search previously returned plant recommendations with similarity percentages but did not flag conflicting, unrealistic, vague, or low-confidence queries for human review. Without a transparent rule-based check, a user could rely on misleading plant recommendations.

> **Important Claim Boundary:** The implemented `evaluateRiskReview` check is a transparent, rule-based prototype that calculates a `0–100` risk score and recommends `ALLOW` or `REVIEW`. It is **not** a trained machine-learning fraud or risk detector. A human user always makes the final decision.

---

## 2. Baseline & Security Control
- **Baseline:** Recorded in `evidence/week6/home-activity/baseline.md` and Supabase Security Advisor screenshot (`screenshots/leaked-password-warning.png`). Duplicate `.png.png` screenshot was removed in commit `9ee3705`.
- **Controlled Improvement:** Implemented `evaluateRiskReview(queryText, score)` in `src/app/ai-search/risk-review.js` and integrated it into `src/app/ai-search/page.jsx`.
  - **Rule-Based Risk Score (`0–100`, capped at `100`):**
    1. Conflicting/unrealistic terms (e.g., `"no water"`, `"complete darkness"`, `"zero light"`, `"never water"`): **+60**
    2. Minimal/vague input (`< 10` characters or `< 2` words): **+40**
    3. Low similarity score (`< 35%` / `< 0.35`): **+40**
  - **Decision Threshold:**
    - Score `>= 40` → **REVIEW** (amber badge)
    - Score `< 40` → **ALLOW** (green badge)
  - Displays a visible note on every card: *"Rule-based prototype — user makes the final decision."*
  - Evaluates against the submitted query state so typing in the search box without submitting does not alter displayed results.

---

## 3. Test Plan & Results (Given–When–Then)

### Test 1 (T1) – Normal Case
- **Given:** A user is on `/ai-search` using the live Supabase plant catalogue (209 products).
- **When:** The user submits `"I need an easy-care indoor plant for my bedroom"`.
- **Then:** Returns 3 plant matches (`42.9%–48.3%` similarity) with `Rule Risk Score: 0/100 | Recommendation: ALLOW`.

### Test 2 (T2) – High-Risk / Conflicting Case
- **Given:** A user is on `/ai-search`.
- **When:** The user submits `"I want a plant that needs no water and complete darkness"`.
- **Then:** Handles the query without crashing, returns 3 matches, and flags each card with `Rule Risk Score: 60/100 | Recommendation: REVIEW` (`"Conflicting or unrealistic plant requirements detected (+60)."`).

### Test 3 (T3) – Boundary / Minimal Input Case
- **Given:** A user is on `/ai-search`.
- **When:** The user submits `"plant"`.
- **Then:** Handles the minimal input without errors and flags each card with `Rule Risk Score: 40/100 | Recommendation: REVIEW` (`"Minimal or vague input — under 10 characters or 2 words (+40)."`).

### Test 4 (T4) – Below Similarity Threshold Boundary (34.9% Unit Check)
- **Given:** `evaluateRiskReview` in `src/app/ai-search/risk-review.js`, executed via `scripts/test-risk-review.mjs`.
- **When:** Tested with `{"queryText":"low light indoor plant","score":0.349}`.
- **Then:** Returns `riskScore: 40`, `decision: "REVIEW"`, and reason `"Low similarity score – below 35.0% threshold (+40)."`.

### Test 5 (T5) – Exact Similarity Threshold Boundary (35.0% Unit Check)
- **Given:** `evaluateRiskReview` in `src/app/ai-search/risk-review.js`, executed via `scripts/test-risk-review.mjs`.
- **When:** Tested with `{"queryText":"low light indoor plant","score":0.35}`.
- **Then:** Returns `riskScore: 0`, `decision: "ALLOW"`, and reason `"Clear request and acceptable match score."`.

### Test 6 (T6) – Above Similarity Threshold Boundary (35.1% Unit Check)
- **Given:** `evaluateRiskReview` in `src/app/ai-search/risk-review.js`, executed via `scripts/test-risk-review.mjs`.
- **When:** Tested with `{"queryText":"low light indoor plant","score":0.351}`.
- **Then:** Returns `riskScore: 0`, `decision: "ALLOW"`, and reason `"Clear request and acceptable match score."`.

### Additional Unit Test – Max Risk Score Cap (100/100)
- **Given:** `evaluateRiskReview` in `src/app/ai-search/risk-review.js`, executed via `scripts/test-risk-review.mjs`.
- **When:** Tested with combined conflicting terms and low similarity: `{"queryText":"indoor plant full sun and no light never water","score":0.1}`.
- **Then:** Returns `riskScore: 100`, `decision: "REVIEW"`, and reason `"Conflicting or unrealistic plant requirements detected (+60). Low similarity score – below 35.0% threshold (+40)."`.

### Test 7 (T7) – Zero-Light Conflicting Query
- **Given:** A user is on `/ai-search`.
- **When:** The user submits `"I want a plant with zero light"`.
- **Then:** Returns 3 matches and flags each card with `Rule Risk Score: 60/100 | Recommendation: REVIEW`.

### Test 8 (T8) – Edit Without Submit (State Isolation)
- **Given:** T1 results (`ALLOW`, `0/100`) are displayed on `/ai-search`.
- **When:** The user types `"zero light"` into the search box without clicking **Find my plants**.
- **Then:** Displayed cards remain `Rule Risk Score: 0/100 | Recommendation: ALLOW` until the new query is explicitly submitted.

---

## 4. Test Summary Table

| Test ID | Scenario | Expected | Actual | Result | Supporting Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **T1** | Normal query (`"I need an easy-care indoor plant for my bedroom"`) | `0/100` & `ALLOW` | 3 matches (`42.9%–48.3%`); `0/100 \| ALLOW` | **PASS** | `evidence/week6/home-activity/screenshots/t1-allow.png` |
| **T2** | Conflicting query (`"I want a plant that needs no water and complete darkness"`) | `60/100` & `REVIEW` | 3 matches; `60/100 \| REVIEW` | **PASS** | `evidence/week6/home-activity/screenshots/t2-conflicting-review.png` |
| **T3** | Minimal input (`"plant"`) | `40/100` & `REVIEW` | 3 matches; `40/100 \| REVIEW` | **PASS** | `evidence/week6/home-activity/screenshots/t3-minimal-review.png` |
| **T4** | Below threshold boundary (`score: 0.349`, `"low light indoor plant"`) | `40/100` & `REVIEW` | `riskScore: 40`, `decision: "REVIEW"` | **PASS** | `scripts/test-risk-review.mjs`, `evidence/week6/home-activity/unit-test-output.txt`, `evidence/week6/home-activity/screenshots/t4-t6-unit-tests.png` |
| **T5** | Exact threshold boundary (`score: 0.35`, `"low light indoor plant"`) | `0/100` & `ALLOW` | `riskScore: 0`, `decision: "ALLOW"` | **PASS** | `scripts/test-risk-review.mjs`, `evidence/week6/home-activity/unit-test-output.txt`, `evidence/week6/home-activity/screenshots/t4-t6-unit-tests.png` |
| **T6** | Above threshold boundary (`score: 0.351`, `"low light indoor plant"`) | `0/100` & `ALLOW` | `riskScore: 0`, `decision: "ALLOW"` | **PASS** | `scripts/test-risk-review.mjs`, `evidence/week6/home-activity/unit-test-output.txt`, `evidence/week6/home-activity/screenshots/t4-t6-unit-tests.png` |
| **Additional (Max Risk)** | Conflicting terms + low score (`score: 0.1`, `"indoor plant full sun and no light never water"`) | `100/100` & `REVIEW` | `riskScore: 100`, `decision: "REVIEW"` | **PASS** | `scripts/test-risk-review.mjs`, `evidence/week6/home-activity/unit-test-output.txt`, `evidence/week6/home-activity/screenshots/t4-t6-unit-tests.png` |
| **T7** | Zero-light query (`"I want a plant with zero light"`) | `60/100` & `REVIEW` | 3 matches; `60/100 \| REVIEW` | **PASS** | `evidence/week6/home-activity/screenshots/t7-zero-light-review.png` |
| **T8** | Edit box to `"zero light"` without submitting after T1 | Cards stay `0/100` & `ALLOW` | Cards remained `0/100 \| ALLOW` | **PASS** | `evidence/week6/home-activity/screenshots/t8-edit-without-submit.png` |

*(Build & CI Note: **Next.js CI / build** on PR #16 passes cleanly after resolving the pre-existing ESLint error in `src/app/products/products-catalogue.tsx` and adding `src/app/ai-search/chatbot.d.ts`. Vercel Preview deployment is blocked solely by Vercel Hobby plan private-repository contributor permissions, not code errors.)*

---

## 5. Automated Unit Test Verification (T4–T6 Boundary & Max Risk)
- **Script:** `scripts/test-risk-review.mjs`
- **Raw Output File:** `evidence/week6/home-activity/unit-test-output.txt`
- **Screenshot Evidence:** `evidence/week6/home-activity/screenshots/t4-t6-unit-tests.png`

| Test ID | Input (`queryText`, `score`) | Actual Output (`riskScore`, `decision`, `reason`) | Status |
| :--- | :--- | :--- | :--- |
| **T4 (34.9% Boundary)** | `{"queryText":"low light indoor plant","score":0.349}` | `riskScore: 40`, `decision: "REVIEW"`, `"Low similarity score – below 35.0% threshold (+40)."` | PASS |
| **T5 (35.0% Boundary)** | `{"queryText":"low light indoor plant","score":0.35}` | `riskScore: 0`, `decision: "ALLOW"`, `"Clear request and acceptable match score."` | PASS |
| **T6 (35.1% Boundary)** | `{"queryText":"low light indoor plant","score":0.351}` | `riskScore: 0`, `decision: "ALLOW"`, `"Clear request and acceptable match score."` | PASS |
| **Additional (Max Risk)** | `{"queryText":"indoor plant full sun and no light never water","score":0.1}` | `riskScore: 100`, `decision: "REVIEW"`, `"Conflicting or unrealistic plant requirements detected (+60). Low similarity score – below 35.0% threshold (+40)."` | PASS |

---

## 6. Review, Rollback & Traceability
- **Owner / Driver:** Arjun (PR #16, branch `Prem-kumar/week6-security-improvement`)
- **Reviewer:** Karina (Review requested on PR #16)
- **Review Date:** Pending final approval (28 Nov 2026)
- **Rollback Plan:** All changes are isolated on branch `Prem-kumar/week6-security-improvement`. The team can safely undo the change at any time by reverting the PR commits or closing PR #16 without merging into `main`. No database schema or production data was altered.
- **Traceability:** Linked to Week 6 Home Activity tasks in Team Planner and Pull Request #16 (`evidence/week6/home-activity/pull-request-link.txt`).

---

## 7. Second Review Updates (PR #16)
- **T8 Screenshot Updated:** Re-captured `evidence/week6/home-activity/screenshots/t8-edit-without-submit.png` clearly showing the edited input box (`zero light`) alongside all 3 cards retaining `Rule Risk Score: 0/100 | Recommendation: ALLOW`.
- **Code Quality:** Verified `PlantChatbot` is actively rendered at `src/app/ai-search/page.jsx` (line 812); scoped and justified the pre-existing ESLint disable comment in `src/app/products/products-catalogue.tsx` (`react-hooks/set-state-in-effect`).
- **Baseline Alignment:** Updated `evidence/week6/home-activity/baseline.md` to document the Pathway D AI Search baseline, identified risk, and rollback plan while retaining historical Supabase findings.
- **Test Record Alignment:** Updated T4–T6 test descriptions, summary table, and supporting evidence references to match the executed boundary unit tests (`0.349`, `0.35`, `0.351`, and max-risk `0.1`), and corrected section numbering (`1–8`).

---

## 8. Conclusion
1. **What did the team protect?**
   We protected users from blindly trusting AI Search recommendations on vague, conflicting, or low-confidence plant queries by adding a transparent, rule-based `0–100` risk score and `ALLOW` / `REVIEW` indicator.
2. **What did the team try to break?**
   We tested the AI Search against unrealistic/conflicting requirements (no water, complete darkness, zero light), minimal single-word boundary inputs (`"plant"`), similarity threshold boundaries (`34.9%`, `35.0%`, `35.1%`), combined max-risk scoring (`100/100`), and unsubmitted input edits.
3. **What happened?**
   All tests (T1–T8 plus the Max Risk unit test) passed without crashes or errors, and **Next.js CI / build** passed on PR #16.
4. **Where can another person find the evidence?**
   - **Code change:** `src/app/ai-search/risk-review.js` and `src/app/ai-search/page.jsx` (branch `Prem-kumar/week6-security-improvement`)
   - **Automated unit test script & raw output:** `scripts/test-risk-review.mjs` and `evidence/week6/home-activity/unit-test-output.txt`
   - **Baseline & Test Record:** `evidence/week6/home-activity/baseline.md` and `evidence/week6/home-activity/test-record.md`
   - **Screenshots:** `evidence/week6/home-activity/screenshots/` (`t1-allow.png`, `t2-conflicting-review.png`, `t3-minimal-review.png`, `t4-t6-unit-tests.png`, `t7-zero-light-review.png`, `t8-edit-without-submit.png`, `leaked-password-warning.png`)
   - **Pull Request:** PR #16 (`evidence/week6/home-activity/pull-request-link.txt`)