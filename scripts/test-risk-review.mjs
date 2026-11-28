import { evaluateRiskReview } from "../src/app/ai-search/risk-review.js";

const tests = [
  { id: "T4 (34.9% -> REVIEW)", query: "low light indoor plant", score: 0.349 },
  { id: "T5 (35.0% -> ALLOW)",  query: "low light indoor plant", score: 0.350 },
  { id: "T6 (35.1% -> ALLOW)",  query: "low light indoor plant", score: 0.351 },
  { id: "Additional (Max Risk)", query: "indoor plant full sun and no light never water", score: 0.10 }
];

for (const t of tests) {
  const result = evaluateRiskReview(t.query, t.score);
  console.log(`\n=== ${t.id} ===`);
  console.log("Input :", JSON.stringify({ queryText: t.query, score: t.score }));
  console.log("Output:", JSON.stringify(result));
}
