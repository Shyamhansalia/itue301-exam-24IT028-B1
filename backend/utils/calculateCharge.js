// Rule: Rs 50 + (Rs 20 x weightKg); express = x1.5; round to nearest rupee.
module.exports = function calculateCharge(weightKg, service) {
  const base = 50 + 20 * weightKg;
  return Math.round(service === 'express' ? base * 1.5 : base);
};
