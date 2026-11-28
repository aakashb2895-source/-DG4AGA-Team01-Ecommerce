// Pathway D: Transparent rule-based risk review prototype
// Scoring rules (0-100 scale, threshold >= 40 triggers REVIEW):
//   +60 pts: Conflicting or unrealistic plant requirements
//   +40 pts: Minimal or vague input (< 10 characters or < 2 words)
//   +40 pts: Low similarity score (< 35.0% / 0.35)
// Limitation: Keyword-based detection only matches predefined phrases
// and may miss paraphrased, misspelled, or novel unrealistic queries.

export const RISK_THRESHOLD = 40;
export const SIMILARITY_THRESHOLD = 0.35;

export function evaluateRiskReview(queryText, score) {
  const trimmed = (queryText || "").trim();
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const lower = trimmed.toLowerCase();
  const numericScore = Number(score) || 0;

  let riskScore = 0;
  const reasons = [];

  const hasConflictingTerms =
    lower.includes("no water") ||
    lower.includes("complete darkness") ||
    lower.includes("zero light") ||
    lower.includes("never water");

  if (hasConflictingTerms) {
    riskScore += 60;
    reasons.push("Conflicting or unrealistic plant requirements detected (+60).");
  }

  if (trimmed.length < 10 || wordCount < 2) {
    riskScore += 40;
    reasons.push("Minimal or vague input — under 10 characters or 2 words (+40).");
  }

  if (numericScore < SIMILARITY_THRESHOLD) {
    riskScore += 40;
    reasons.push("Low similarity score — below 35.0% threshold (+40).");
  }

  riskScore = Math.min(100, riskScore);
  const decision = riskScore >= RISK_THRESHOLD ? "REVIEW" : "ALLOW";

  return {
    riskScore,
    decision,
    reason:
      reasons.length > 0
        ? reasons.join(" ")
        : "Clear request and acceptable match score.",
  };
}
