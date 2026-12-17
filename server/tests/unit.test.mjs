import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeHandle, normalizePhone } from '../src/utils/normalize.js';
import { calculateRiskMetrics } from '../src/services/risk.service.js';

test('normalizeHandle strips @, whitespace, trailing slashes, and lowercases', () => {
  assert.equal(normalizeHandle('  @Lux_Bags.Official/ '), 'lux_bags.official');
  assert.equal(normalizeHandle('@@@shopName'), 'shopname');
  assert.equal(normalizeHandle('   '), undefined);
});

test('normalizePhone strips +91/0 prefixes, retains digits only, and rejects too-short strings', () => {
  assert.equal(normalizePhone('+91 98765-43210'), '9876543210');
  assert.equal(normalizePhone('09876543210'), '9876543210');
  assert.equal(normalizePhone('9876543210'), '9876543210');
  assert.equal(normalizePhone('123'), undefined);
});

test('calculateRiskMetrics scores high-severity scam reports and reduces on positive reviews', () => {
  const highRisk = calculateRiskMetrics([
    { type: 'scam_report', category: 'blocked_after_payment', amountLost: 5000 },
    { type: 'scam_report', category: 'non_delivery', amountLost: 4000 },
  ]);
  assert.equal(highRisk.riskLevel, 'HIGH');
  assert.ok(highRisk.riskScore >= 66);
  assert.equal(highRisk.verifiedReportCount, 2);

  const mitigated = calculateRiskMetrics([
    { type: 'scam_report', category: 'fake_product', amountLost: 1000 },
    { type: 'positive_review', category: 'genuine_experience', amountLost: 0 },
    { type: 'positive_review', category: 'genuine_experience', amountLost: 0 },
  ]);
  assert.equal(mitigated.riskLevel, 'LOW');
  assert.equal(mitigated.positiveReviewCount, 2);
});
