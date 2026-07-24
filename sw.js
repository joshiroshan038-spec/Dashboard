/**
 * domainClassifier.js
 * Decides WHICH kind of dashboard this is (Sales, Inventory, HR, Finance...)
 * purely from which roles are present in the column profile — no ML call,
 * so it's instant and works offline. Every downstream engine (KPI/chart/
 * insight) reads `domain.type` to pick domain-specific logic.
 */

const DOMAIN_SIGNATURES = [
  { type: 'Sales', requires: ['revenue'], boosts: ['quantity', 'customer', 'product', 'region', 'discount', 'order_id'] },
  { type: 'Inventory', requires: ['stock_level'], boosts: ['warehouse', 'reorder_level', 'inventory_value', 'product'] },
  { type: 'Finance', requires: ['profit'], boosts: ['cost', 'budget', 'margin', 'revenue'] },
  { type: 'Purchase', requires: ['supplier'], boosts: ['cost', 'quantity', 'price'] },
  { type: 'HR', requires: ['employee'], boosts: ['attendance', 'rating', 'age', 'status'] },
  { type: 'CRM', requires: ['customer'], boosts: ['status', 'rating', 'employee'] },
  { type: 'Marketing', requires: [], boosts: ['discount', 'rating', 'category', 'customer'] },
  { type: 'Retail', requires: ['product'], boosts: ['category', 'brand', 'warehouse', 'quantity'] },
  { type: 'Generic Business', requires: [], boosts: [] },
];

export function classifyDomain(columnProfile) {
  const roles = new Set(columnProfile.map((c) => c.role));

  const scored = DOMAIN_SIGNATURES.map((sig) => {
    const meetsRequired = sig.requires.every((r) => roles.has(r));
    if (!meetsRequired) return { ...sig, score: -1 };
    const boostScore = sig.boosts.filter((r) => roles.has(r)).length;
    const requiredScore = sig.requires.length * 3;
    return { type: sig.type, score: requiredScore + boostScore };
  }).filter((s) => s.score >= 0);

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0] || { type: 'Generic Business', score: 0 };
  const alternates = scored.slice(1, 3).map((s) => s.type);
  const maxPossible = 12;

  return {
    type: top.type,
    confidence: Math.min(1, top.score / maxPossible),
    alternates,
  };
}
