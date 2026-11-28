import assert from 'node:assert/strict';
import { calculateFraudScore } from './03_fraud_score.mjs';

const normal = calculateFraudScore({
  newDevice: false,
  total: 45,
  failedPayments: 0,
  shippingCountry: 'GB',
  billingCountry: 'GB'
});

assert.equal(normal.score, 0);
assert.equal(normal.decision, 'ALLOW');

const suspicious = calculateFraudScore({
  newDevice: true,
  total: 720,
  failedPayments: 4,
  shippingCountry: 'FR',
  billingCountry: 'GB'
});

assert.equal(suspicious.score, 105);
assert.equal(suspicious.decision, 'REVIEW');
assert.equal(suspicious.reasons.length, 4);

const boundary = calculateFraudScore({
  newDevice: false,
  total: 700,
  failedPayments: 3,
  shippingCountry: 'GB',
  billingCountry: 'GB'
});

assert.equal(boundary.score, 65);
assert.equal(boundary.decision, 'REVIEW');

console.log('All fraud-score tests passed.');
