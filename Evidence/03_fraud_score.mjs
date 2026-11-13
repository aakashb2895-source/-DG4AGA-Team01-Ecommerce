// DG4AGA Week 6 rule-based fraud score
// Run with: node 03_fraud_score.mjs

function calculateFraudScore(order) {
  let score = 0;
  const reasons = [];

  if (order.newDevice) {
    score += 20;
    reasons.push('new device +20');
  }

  if (order.total > 500) {
    score += 30;
    reasons.push('order over £500 +30');
  }

  if (order.failedPayments >= 3) {
    score += 35;
    reasons.push('three or more failed payments +35');
  }

  if (order.shippingCountry !== order.billingCountry) {
    score += 20;
    reasons.push('country mismatch +20');
  }

  const decision = score >= 60 ? 'REVIEW' : 'ALLOW';
  return { score, decision, reasons };
}

const examples = [
  {
    id: 'normal-order',
    newDevice: false,
    total: 45,
    failedPayments: 0,
    shippingCountry: 'GB',
    billingCountry: 'GB'
  },
  {
    id: 'suspicious-order',
    newDevice: true,
    total: 720,
    failedPayments: 4,
    shippingCountry: 'FR',
    billingCountry: 'GB'
  }
];

for (const order of examples) {
  console.log(order.id, calculateFraudScore(order));
}

export { calculateFraudScore };

