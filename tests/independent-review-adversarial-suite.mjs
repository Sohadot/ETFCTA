import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { validateRegistry } from '../validation/registry-validator.mjs';

// Adversarial regression suite for IRS-001 independent-review hardening (Phase 2C).
// Fixtures are synthetic and isolated from production appointment/review records.

const root = process.cwd();
const load = async (file) => JSON.parse(await readFile(path.join(root, file), 'utf8'));
const schemaFiles = (await readdir(path.join(root, 'schemas'))).filter((f) => f.endsWith('.schema.json'));
const schemas = Object.fromEntries(await Promise.all(schemaFiles.map(async (f) => [f.split('.')[0], await load(`schemas/${f}`)])));
const reviewSchema = await load('governance/REVIEW-OUTCOME-SCHEMA.json');
const ctx = {
  schemas,
  rules: await load('protocol/rules.json'),
  reviewWindows: await load('protocol/review-windows.json'),
  vocab: await load('spec/vocabularies.json'),
  ontology: await load('reference/ontology.json'),
  glossary: await load('reference/glossary.json'),
  releaseGate: await load('protocol/release-gate.json'),
  reviewSchema
};
const registry = await load('data/registry.json');
const clone = (v) => structuredClone(v);

const TARGET = 'DEC-CTA-SF-001';
const CHANGE = 'CHG-CTA-ADMISSION-012';
const REVIEWER = 'INDEPENDENT-REVIEWER-A';
const OTHER_REVIEWER = 'INDEPENDENT-REVIEWER-B';

const withDecisionTriggers = (triggers) => {
  const r = clone(registry);
  r.decisions.find((d) => d.decision_id === TARGET).review_triggers = triggers;
  return r;
};
const withChangeTriggers = (triggers) => {
  const r = clone(registry);
  r.changes.find((c) => c.event_id === CHANGE).review_triggers = triggers;
  return r;
};
const baseReview = (over = {}) => ({
  review_id: 'IRV-ADV-001',
  target_kind: 'decision',
  target_id: TARGET,
  triggers: ['legal_or_regulatory_sensitivity'],
  reviewer_identity: REVIEWER,
  qualification_basis: 'CFA charterholder with managed-futures disclosure experience',
  conflict_present: false,
  conflict_disclosure: 'none',
  scope_reviewed: 'CTA strategy-family classification and its evidence',
  evidence_reviewed: ['EVD-CTA-SF-001'],
  agreement: 'agree',
  reasoning: 'The primary disclosure supports the trend-following result under ECS-SF-R01.',
  limitations: [],
  date: '2026-07-26',
  approval_record: `signed:${REVIEWER}:2026-07-26`,
  outcome: 'approved',
  ...over
});
const appointed = (reviews, reviewers = [REVIEWER, OTHER_REVIEWER]) => ({
  reviewer_appointment_status: 'appointed',
  appointed_reviewers: reviewers,
  reviews
});
const unappointed = (reviews) => ({
  reviewer_appointment_status: 'not_appointed',
  appointed_reviewers: [],
  reviews
});

const run = (r, register) => validateRegistry({
  registry: r,
  ...ctx,
  reviewRegister: register,
  fixturePassed: true,
  negativeTestsPassed: true
}).checks.independent_review;

let failed = false;
const neg = (name, r, register) => {
  const check = run(r, register);
  const ok = check.passed === false;
  console.log(`${ok ? 'PASS' : 'FAIL'} rejects ${name}`);
  if (!ok) console.log(`  unexpected pass; errors=${JSON.stringify(check.errors)}`);
  failed ||= !ok;
};
const pos = (name, r, register) => {
  const check = run(r, register);
  const ok = check.passed === true;
  console.log(`${ok ? 'PASS' : 'FAIL'} accepts ${name}`);
  if (!ok) console.log(`  errors=${check.errors.join(' | ')}`);
  failed ||= !ok;
};

// --- Negative cases (mandate §5) ---
neg('1. missing required approval', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointed([]));
neg('2. nonexistent review target', clone(registry), appointed([baseReview({ target_id: 'DEC-DOES-NOT-EXIST' })]));
neg('3. incorrect target type', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointed([baseReview({ target_kind: 'change', target_id: TARGET })]));
neg('4. stale target revision / approval transfer to unrelated decision', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointed([baseReview({ target_id: 'DEC-CTA-MB-001', evidence_reviewed: ['EVD-CTA-MB-001'], triggers: ['legal_or_regulatory_sensitivity'] })]));
neg('5. incomplete mandatory trigger coverage', withDecisionTriggers(['legal_or_regulatory_sensitivity', 'issuer_objection']), appointed([baseReview({ triggers: ['legal_or_regulatory_sensitivity'] })]));
neg('6. nonexistent evidence identifier', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointed([baseReview({ evidence_reviewed: ['EVD-DOES-NOT-EXIST'] })]));
neg('7. existing but unrelated evidence', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointed([baseReview({ evidence_reviewed: ['EVD-KMLM-SF-001'] })]));
neg('8. evidence that does not satisfy admission requirements', (() => {
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const evidence = r.evidence.find((e) => e.evidence_id === 'EVD-CTA-SF-001');
  evidence.admission.state = 'extracted';
  evidence.admission.history.push({ state: 'extracted', recorded_at: '2026-07-27T00:00:00Z', actor_id: 'ACT-ETFCTA-OPERATOR-001', note: 'adversarial demotion' });
  // Keep decision sufficiency coherent enough for other checks; gate must still reject on evidence admission.
  return r;
})(), appointed([baseReview()]));
neg('9. unappointed reviewer', withDecisionTriggers(['legal_or_regulatory_sensitivity']), unappointed([baseReview()]));
neg('10. reviewer whose appointment is invalid at the relevant date', withDecisionTriggers(['legal_or_regulatory_sensitivity']), {
  reviewer_appointment_status: 'appointed',
  appointed_reviewers: [OTHER_REVIEWER],
  reviews: [baseReview()]
});
neg('11. reviewer with a disqualifying conflict', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointed([baseReview({ conflict_present: true, conflict_disclosure: 'owns issuer shares', outcome: 'approved' })]));
neg('12. classifier reviewing their own decision', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointed([baseReview({ reviewer_identity: 'ACT-ETFCTA-OPERATOR-001' })], [REVIEWER, 'ACT-ETFCTA-OPERATOR-001']));
neg('13. classifier reviewing an associated change event', withChangeTriggers(['legal_or_regulatory_sensitivity']), appointed([baseReview({
  target_kind: 'change',
  target_id: CHANGE,
  triggers: ['legal_or_regulatory_sensitivity'],
  reviewer_identity: 'ACT-ETFCTA-OPERATOR-001',
  evidence_reviewed: ['EVD-CTA-SF-001']
})], [REVIEWER, 'ACT-ETFCTA-OPERATOR-001']));
neg('14. non-approving review outcome used as approval', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointed([baseReview({ outcome: 'changes_required', agreement: 'disagree' })]));
neg('15. improper reuse of an earlier approval', (() => {
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  r.decisions.find((d) => d.decision_id === 'DEC-CTA-MB-001').review_triggers = ['issuer_objection'];
  return r;
})(), appointed([baseReview()]));
neg('16. synthetic or pilot feedback used as formal independent review', (() => {
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  // Production registry_id remains ETFCTA — synthetic review_id must not authorize.
  return r;
})(), appointed([baseReview({ review_id: 'IRV-TEST-PILOT-001' })]));

// Fabricated trigger must not satisfy a mandatory trigger
neg('fabricated trigger cannot satisfy a mandatory trigger', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointed([baseReview({ triggers: ['issuer_objection'] })]));

// --- Positive cases ---
pos('valid independent approval', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointed([baseReview()]));
pos('complete mandatory trigger coverage via multiple reviews', withDecisionTriggers(['legal_or_regulatory_sensitivity', 'issuer_objection']), appointed([
  baseReview({ review_id: 'IRV-ADV-001', triggers: ['legal_or_regulatory_sensitivity'] }),
  baseReview({ review_id: 'IRV-ADV-002', triggers: ['issuer_objection'], reviewer_identity: OTHER_REVIEWER, approval_record: `signed:${OTHER_REVIEWER}:2026-07-26` })
]));
pos('properly associated admitted evidence', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointed([baseReview({ evidence_reviewed: ['EVD-CTA-SF-001'] })]));
pos('valid reviewer eligibility', withDecisionTriggers(['commercial_relationship']), appointed([baseReview({ triggers: ['commercial_relationship'] })]));
pos('legitimate qualified approval where explicitly permitted', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointed([baseReview({
  outcome: 'approved_with_limitations',
  agreement: 'partial',
  limitations: ['Signal-horizon remains explicitly unknown under the reviewed disclosure.']
})]));
pos('decisions that do not trigger mandatory review', clone(registry), unappointed([]));
pos('valid change-target approval by appointed independent reviewer', withChangeTriggers(['legal_or_regulatory_sensitivity']), appointed([baseReview({
  target_kind: 'change',
  target_id: CHANGE,
  triggers: ['legal_or_regulatory_sensitivity'],
  evidence_reviewed: ['EVD-CTA-SF-001']
})]));

// P0-06 ambiguity tracker: governance forbids approved+disagree; it is silent on
// approved_with_limitations+disagree. Until sovereign interpretation, the gate
 // continues to accept the latter. This positive documents current policy text.
pos('P0-06 tracked ambiguity: disagree + approved_with_limitations (pending policy)', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointed([baseReview({
  agreement: 'disagree',
  outcome: 'approved_with_limitations',
  limitations: ['Reviewer disagrees with the result but records limitations only.']
})]));

if (failed) process.exit(1);
console.log('PASS independent-review adversarial suite');
