const CATEGORY_SEVERITY_WEIGHTS = {
  blocked_after_payment: 32,
  non_delivery: 28,
  impersonation: 28,
  fake_tracking: 24,
  fake_product: 20,
  genuine_experience: 0,
};

/**
 * Pure deterministic risk calculation (0-100) from verified community reports.
 * Kept side-effect free so it can be unit-tested independently of MongoDB/AI.
 */
export function calculateRiskMetrics(verifiedItems = []) {
  let scamPoints = 0;
  let verifiedReportCount = 0;
  let positiveReviewCount = 0;

  for (const item of verifiedItems) {
    if (item.type === 'positive_review') {
      positiveReviewCount += 1;
      continue;
    }

    verifiedReportCount += 1;
    const baseWeight = CATEGORY_SEVERITY_WEIGHTS[item.category] ?? 20;
    const lossBonus = Math.min(10, Math.round((Number(item.amountLost) || 0) / 1000));
    scamPoints += baseWeight + lossBonus;
  }

  const rawScore = scamPoints - positiveReviewCount * 10;
  const riskScore = Math.max(0, Math.min(100, rawScore));

  let riskLevel = 'LOW';
  if (riskScore >= 66) {
    riskLevel = 'HIGH';
  } else if (riskScore >= 31) {
    riskLevel = 'MEDIUM';
  }

  return {
    riskScore,
    riskLevel,
    verifiedReportCount,
    positiveReviewCount,
  };
}
