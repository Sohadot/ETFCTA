import {
  TARGET,
  appointment,
  appointedRegister,
  baseReview,
  clone,
  ensureRules,
  loadReviewContext,
  runIndependentReview
} from './independent-review-helpers.mjs';

const ctx = await loadReviewContext();
await ensureRules();
const registry = ctx.registry;
const withTrigger = () => {
  const r = clone(registry);
  r.decisions.find((d) => d.decision_id === TARGET).review_triggers = ['legal_or_regulatory_sensitivity'];
  return r;
};

let failed = false;
const neg = (name, r, register) => {
  const ok = runIndependentReview(ctx, r, register).passed === false;
  console.log(`${ok ? 'PASS' : 'FAIL'} rejects ${name}`);
  failed ||= !ok;
};
const pos = (name, r, register) => {
  const ok = runIndependentReview(ctx, r, register).passed === true;
  console.log(`${ok ? 'PASS' : 'FAIL'} accepts ${name}`);
  failed ||= !ok;
};

pos('a registry with no review-triggering state', clone(registry), appointedRegister([], [], 'not_appointed'));
const triggered = withTrigger();
pos('a triggered state with a valid independent approving review', triggered, appointedRegister([baseReview(triggered)]));

neg('a triggered state with no second review', withTrigger(), appointedRegister([]));
neg('a reviewer who is the classifier of the decision', triggered, appointedRegister(
  [baseReview(triggered, { reviewer_identity: 'ACT-ETFCTA-OPERATOR-001' })],
  [appointment({ appointment_id: 'APR-TEST-OP', reviewer_identity: 'ACT-ETFCTA-OPERATOR-001' })]
));
neg('an undisclosed conflict of interest', triggered, appointedRegister([baseReview(triggered, { conflict_present: true, conflict_disclosure: '' })]));
neg('a reviewer modifying a decision without a reviewed evidence trail', triggered, appointedRegister([baseReview(triggered, { evidence_reviewed: [] })]));
neg('a review with no scope or rationale', triggered, appointedRegister([baseReview(triggered, { scope_reviewed: '', reasoning: '' })]));
neg('an approved outcome despite an unresolved conflict', triggered, appointedRegister([baseReview(triggered, { conflict_present: true, conflict_disclosure: 'holds shares in the issuer', outcome: 'approved' })]));
neg('a recused reviewer that still authorized the decision', triggered, appointedRegister([baseReview(triggered, { conflict_present: true, conflict_disclosure: 'advises the issuer', outcome: 'recused' })]));
neg('disagree with approved_with_limitations', triggered, appointedRegister([baseReview(triggered, {
  agreement: 'disagree',
  outcome: 'approved_with_limitations',
  limitations: ['disagrees with result']
})]));

if (failed) process.exit(1);
console.log('PASS independent-review suite (triggered states require a valid independent review)');
