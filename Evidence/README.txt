DG4AGA WEEK 6 WORKSHOP STARTER PACK

Run the files in this order:

1. 01_workshop_sandbox.sql
   Run in the Supabase SQL Editor after checking the project name.
   It creates and resets only objects with the workshop_ prefix.

2. 02_rls_negative_test.sql
   Run in the Supabase SQL Editor.
   It tests Customer A access inside a transaction and ends with ROLLBACK.

3. 03_fraud_score.mjs
   Run in a terminal with:
   node 03_fraud_score.mjs

4. 04_fraud_score.test.mjs
   Run in a terminal with:
   node 04_fraud_score.test.mjs

5. test-record-template.md
   Copy this file into evidence/week6/test-record.md and complete the actual results.

Important:
- Do not paste a service-role key into the code or screenshots.
- Do not use real customer data.
- Check the selected Supabase project before running SQL.
- Adapt one idea to the real project only after team review.
