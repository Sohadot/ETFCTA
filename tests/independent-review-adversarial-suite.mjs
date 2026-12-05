import {
  CHANGE,
  OTHER_REVIEWER,
  REVIEWER,
  TARGET,
  appointment,
  appointedRegister,
  baseReview,
  clone,
  digestFor,
  loadReviewContext,
  runIndependentReview
} from './independent-review-helpers.mjs';

const ctx = await loadReviewContext();
const registry = ctx.registry;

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

let failed = false;
const neg = (name, r, register) => {
  const check = runIndependentReview(ctx, r, register);
  const ok = check.passed === false;
  console.log(`${ok ? 'PASS' : 'FAIL'} rejects ${name}`);
  if (!ok) console.log(`  unexpected pass; errors=${JSON.stringify(check.errors)}`);
  failed ||= !ok;
};
const pos = (name, r, register) => {
  const check = runIndependentReview(ctx, r, register);
  const ok = check.passed === true;
  console.log(`${ok ? 'PASS' : 'FAIL'} accepts ${name}`);
  if (!ok) console.log(`  errors=${check.errors.join(' | ')}`);
  failed ||= !ok;
};

const assertError = (name, r, register, needle) => {
  const check = runIndependentReview(ctx, r, register);
  const ok = check.passed === false && check.errors.some((error) => error.includes(needle));
  console.log(`${ok ? 'PASS' : 'FAIL'} asserts ${name}`);
  if (!ok) console.log(`  errors=${check.errors.join(' | ')}`);
  failed ||= !ok;
};

// Negative cases
neg('1. missing required approval', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointedRegister([]));
neg('2. nonexistent review target', clone(registry), appointedRegister([baseReview(registry, { target_id: 'DEC-DOES-NOT-EXIST', target_content_digest: 'a'.repeat(64) })]));
neg('3. incorrect target type', withDecisionTriggers(['legal_or_regulatory_sensitivity']), appointedRegister([baseReview(withDecisionTriggers(['legal_or_regulatory_sensitivity']), { target_kind: 'change', target_id: TARGET, target_content_digest: 'a'.repeat(64) })]));

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const approval = baseReview(r);
  r.decisions.find((d) => d.decision_id === TARGET).result = 'not_trend_following';
  assertError('4. stale revision after same-target mutation', r, appointedRegister([approval]), 'target_content_digest mismatch');
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity', 'issuer_objection']);
  neg('5. incomplete mandatory trigger coverage', r, appointedRegister([baseReview(r, { triggers: ['legal_or_regulatory_sensitivity'] })]));
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  neg('6. nonexistent evidence identifier', r, appointedRegister([baseReview(r, { evidence_reviewed: ['EVD-DOES-NOT-EXIST'] })]));
}
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  neg('7. existing but unrelated evidence', r, appointedRegister([baseReview(r, { evidence_reviewed: ['EVD-KMLM-SF-001'] })]));
}
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const evidence = r.evidence.find((e) => e.evidence_id === 'EVD-CTA-SF-001');
  evidence.admission.state = 'extracted';
  evidence.admission.history.push({ state: 'extracted', recorded_at: '2026-07-27T00:00:00Z', actor_id: 'ACT-ETFCTA-OPERATOR-001', note: 'adversarial demotion' });
  neg('8. evidence that does not satisfy admission requirements', r, appointedRegister([baseReview(r)]));
}

neg('9. unappointed reviewer', withDecisionTriggers(['legal_or_regulatory_sensitivity']), {
  reviewer_appointment_status: 'not_appointed',
  appointments: [],
  reviews: [baseReview(withDecisionTriggers(['legal_or_regulatory_sensitivity']))]
});

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  assertError(
    '10a. review before appointment effective date',
    r,
    appointedRegister([baseReview(r, { date: '2025-12-01' })], [appointment({ effective_from: '2026-01-01' })]),
    'no human-verified appointment covers'
  );
  assertError(
    '10b. review after appointment expiration',
    r,
    appointedRegister([baseReview(r, { date: '2026-08-01' })], [appointment({ effective_from: '2026-01-01', effective_to: '2026-06-30' })]),
    'no human-verified appointment covers'
  );
  assertError(
    '10c. review after revocation',
    r,
    appointedRegister([baseReview(r, { date: '2026-07-26' })], [appointment({ revoked_at: '2026-07-01' })]),
    'no human-verified appointment covers'
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  neg('11. reviewer with a disqualifying conflict', r, appointedRegister([baseReview(r, { conflict_present: true, conflict_disclosure: 'owns issuer shares', outcome: 'approved' })]));
  neg('12. classifier reviewing their own decision', r, appointedRegister(
    [baseReview(r, { reviewer_identity: 'ACT-ETFCTA-OPERATOR-001' })],
    [appointment({ appointment_id: 'APR-TEST-OP', reviewer_identity: 'ACT-ETFCTA-OPERATOR-001' })]
  ));
}
{
  const r = withChangeTriggers(['legal_or_regulatory_sensitivity']);
  neg('13. classifier reviewing an associated change event', r, appointedRegister(
    [baseReview(r, {
      target_kind: 'change',
      target_id: CHANGE,
      target_content_digest: digestFor(r, 'change', CHANGE),
      reviewer_identity: 'ACT-ETFCTA-OPERATOR-001',
      evidence_reviewed: ['EVD-CTA-SF-001']
    })],
    [appointment({ appointment_id: 'APR-TEST-OP', reviewer_identity: 'ACT-ETFCTA-OPERATOR-001' })]
  ));
}
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  neg('14. non-approving review outcome used as approval', r, appointedRegister([baseReview(r, { outcome: 'changes_required', agreement: 'disagree' })]));
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const approval = baseReview(r);
  const blocking = baseReview(r, {
    review_id: 'IRV-GATE-002',
    date: '2026-07-27',
    outcome: 'changes_required',
    agreement: 'disagree',
    approval_record: `signed:${REVIEWER}:2026-07-27`
  });
  assertError('15. older approval reused after later changes_required', r, appointedRegister([approval, blocking]), 'superseded by later changes_required');
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  assertError(
    '16. synthetic record_class cannot authorize',
    r,
    appointedRegister([baseReview(r, { record_class: 'synthetic', review_id: 'IRV-GATE-SYN-001' })]),
    'synthetic, pilot, or fixture review records cannot authorize'
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  assertError(
    'false trigger declaration on triggered target',
    r,
    appointedRegister([baseReview(r, { triggers: ['issuer_objection'] })]),
    'not an applicable governed condition'
  );
}

{
  const r = clone(registry);
  assertError(
    'known trigger declared when target has no applicable trigger',
    r,
    appointedRegister([baseReview(r, { triggers: ['legal_or_regulatory_sensitivity'] })]),
    'not an applicable governed condition'
  );
}

{
  const r = withChangeTriggers(['legal_or_regulatory_sensitivity']);
  // Plant unrelated evidence that shares the CTA source but is not on associated decisions.
  r.evidence.push({
    evidence_id: 'EVD-CTA-UNRELATED-001',
    source_id: 'SRC-CTA-497K-20251101',
    location: { section: 'unrelated' },
    evidence_summary: 'Unrelated observation from the same source.',
    supports: ['ECS-SF-R01'],
    status: 'direct_source',
    admission: { state: 'admitted', history: [{ state: 'admitted', recorded_at: '2026-07-26T12:00:00Z', actor_id: 'ACT-ETFCTA-OPERATOR-001', note: 'fixture' }] }
  });
  assertError(
    'unrelated same-source evidence on change target',
    r,
    appointedRegister([baseReview(r, {
      target_kind: 'change',
      target_id: CHANGE,
      target_content_digest: digestFor(r, 'change', CHANGE),
      evidence_reviewed: ['EVD-CTA-UNRELATED-001']
    })]),
    'not on an associated decision'
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const approval = baseReview(r);
  r.evidence.find((e) => e.evidence_id === 'EVD-CTA-SF-001').evidence_summary = 'Mutated evidence summary after approval.';
  assertError('evidence mutation invalidates prior approval digest', r, appointedRegister([approval]), 'target_content_digest mismatch');
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const approval = baseReview(r);
  r.decisions.find((d) => d.decision_id === TARGET).rule_version = '9.9.9';
  assertError('rule version mutation invalidates prior approval digest', r, appointedRegister([approval]), 'target_content_digest mismatch');
}

// Positive cases
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  pos('valid independent approval', r, appointedRegister([baseReview(r)]));
}
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity', 'issuer_objection']);
  pos('complete mandatory trigger coverage via multiple reviews', r, appointedRegister([
    baseReview(r, { review_id: 'IRV-ADV-001', triggers: ['legal_or_regulatory_sensitivity'] }),
    baseReview(r, {
      review_id: 'IRV-ADV-002',
      triggers: ['issuer_objection'],
      reviewer_identity: OTHER_REVIEWER,
      approval_record: `signed:${OTHER_REVIEWER}:2026-07-26`
    })
  ], [
    appointment(),
    appointment({ appointment_id: 'APR-TEST-002', reviewer_identity: OTHER_REVIEWER })
  ]));
}
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  pos('legitimate qualified approval with limitations', r, appointedRegister([baseReview(r, {
    outcome: 'approved_with_limitations',
    agreement: 'partial',
    limitations: ['Signal-horizon remains explicitly unknown under the reviewed disclosure.']
  })]));
}
pos('decisions that do not trigger mandatory review', clone(registry), appointedRegister([], [], 'not_appointed'));
{
  const r = withChangeTriggers(['legal_or_regulatory_sensitivity']);
  pos('valid change-target approval by appointed independent reviewer', r, appointedRegister([baseReview(r, {
    target_kind: 'change',
    target_id: CHANGE,
    target_content_digest: digestFor(r, 'change', CHANGE),
    evidence_reviewed: ['EVD-CTA-SF-001']
  })]));
}
{
  const r = clone(registry);
  pos('valid voluntary assurance on non-triggered production decision', r, appointedRegister([baseReview(r, {
    review_id: 'IRV-VOL-001',
    review_purpose: 'voluntary_assurance',
    triggers: [],
    outcome: 'approved',
    agreement: 'agree'
  })]));
}
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  pos('valid review within appointment period', r, appointedRegister(
    [baseReview(r, { date: '2026-03-15' })],
    [appointment({ effective_from: '2026-01-01', effective_to: '2026-12-31' })]
  ));
}
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  pos('historical review remains valid after later revocation', r, appointedRegister(
    [baseReview(r, { date: '2026-06-01' })],
    [appointment({ effective_from: '2026-01-01', revoked_at: '2026-08-01' })]
  ));
}
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const approval = baseReview(r, { date: '2026-07-26' });
  const blocking = baseReview(r, {
    review_id: 'IRV-GATE-002',
    date: '2026-07-27',
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const restored = baseReview(r, {
    review_id: 'IRV-GATE-003',
    date: '2026-07-28',
    outcome: 'approved',
    agreement: 'agree',
    target_content_digest: digestFor(r, 'decision', TARGET)
  });
  pos('later authorizing review restores coverage after changes_required', r, appointedRegister([approval, blocking, restored]));
}
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  // Voluntary review must not clear mandatory obligation by itself.
  assertError(
    'voluntary assurance cannot satisfy mandatory trigger coverage',
    r,
    appointedRegister([baseReview(r, { review_purpose: 'voluntary_assurance', triggers: [] })]),
    'requires valid independent approving review coverage'
  );
}

if (failed) process.exit(1);
console.log('PASS independent-review adversarial suite');
