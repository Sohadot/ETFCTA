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
  ensureRules,
  loadReviewContext,
  runIndependentReview
} from './independent-review-helpers.mjs';

const ctx = await loadReviewContext();
await ensureRules();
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
  assertError('4. stale revision after same-target mutation', r, appointedRegister([approval]), 'requires valid independent approving review coverage');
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
  const approval = baseReview(r, { recorded_at: '2026-07-26T15:00:00.000Z', sequence: 1 });
  const blocking = baseReview(r, {
    review_id: 'IRV-GATE-002',
    date: '2026-07-27',
    recorded_at: '2026-07-27T12:00:00.000Z',
    sequence: 1,
    outcome: 'changes_required',
    agreement: 'disagree',
    approval_record: `signed:${REVIEWER}:2026-07-27`
  });
  assertError('15. older approval reused after later changes_required', r, appointedRegister([approval, blocking]), 'requires valid independent approving review coverage');
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  assertError(
    '16. synthetic record_class cannot authorize',
    r,
    appointedRegister([baseReview(r, { record_class: 'synthetic', review_id: 'IRV-GATE-SYN-001' })]),
    'record_class=production'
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
  assertError('evidence mutation invalidates prior approval digest', r, appointedRegister([approval]), 'requires valid independent approving review coverage');
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const approval = baseReview(r);
  r.decisions.find((d) => d.decision_id === TARGET).rule_version = '9.9.9';
  assertError('rule version mutation invalidates prior approval digest', r, appointedRegister([approval]), 'requires valid independent approving review coverage');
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
  const approval = baseReview(r, { recorded_at: '2026-07-26T15:00:00.000Z', sequence: 1 });
  const blocking = baseReview(r, {
    review_id: 'IRV-GATE-002',
    date: '2026-07-27',
    recorded_at: '2026-07-27T12:00:00.000Z',
    sequence: 1,
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const restored = baseReview(r, {
    review_id: 'IRV-GATE-003',
    date: '2026-07-28',
    recorded_at: '2026-07-28T09:00:00.000Z',
    sequence: 1,
    outcome: 'approved',
    agreement: 'agree',
    resolves_blocking_review_id: 'IRV-GATE-002',
    objection_dispositions: [
      'Re-reviewed primary disclosure after the requested clarification and confirmed ECS-SF-R01 still applies.'
    ],
    target_content_digest: digestFor(r, 'decision', TARGET)
  });
  pos('later authorizing review restores coverage after changes_required', r, appointedRegister([approval, blocking, restored]));
}
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  assertError(
    'voluntary assurance cannot satisfy mandatory trigger coverage',
    r,
    appointedRegister([baseReview(r, { review_purpose: 'voluntary_assurance', triggers: [] })]),
    'requires valid independent approving review coverage'
  );
}

// RSD-001-v2 bound-field mutations
for (const [label, mutate] of [
  ['reasoning_summary mutation invalidates prior approval digest', (r) => { r.decisions.find((d) => d.decision_id === TARGET).reasoning_summary = 'Mutated reasoning.'; }],
  ['limitations mutation invalidates prior approval digest', (r) => { r.decisions.find((d) => d.decision_id === TARGET).limitations = ['new limitation']; }],
  ['confidence mutation invalidates prior approval digest', (r) => { r.decisions.find((d) => d.decision_id === TARGET).confidence = 'low'; }],
  ['source locator mutation invalidates prior approval digest', (r) => {
    const sourceId = r.evidence.find((e) => e.evidence_id === 'EVD-CTA-SF-001').source_id;
    r.sources.find((s) => s.source_id === sourceId).locator = { ...(r.sources.find((s) => s.source_id === sourceId).locator ?? {}), url: 'https://example.invalid/mutated' };
  }],
  ['rule description mutation invalidates prior approval digest', (r) => {
    // Mutate the in-memory rules object used by the digest via ctx.rules
    const rule = ctx.rules.rules.find((item) => item.rule_id === 'ECS-SF-R01');
    rule.description = 'Mutated rule description for digest binding.';
  }]
]) {
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const approval = baseReview(r);
  mutate(r);
  assertError(label, r, appointedRegister([approval]), 'requires valid independent approving review coverage');
}
// Restore rule description after mutation tests
{
  const rule = ctx.rules.rules.find((item) => item.rule_id === 'ECS-SF-R01');
  rule.description = 'Classifies an explicitly disclosed trend-following strategy.';
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const early = baseReview(r, { review_id: 'IRV-Z-LATE-ID', recorded_at: '2026-07-26T10:00:00.000Z', sequence: 1 });
  const block = baseReview(r, {
    review_id: 'IRV-A-EARLY-ID',
    recorded_at: '2026-07-26T11:00:00.000Z',
    sequence: 1,
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  // Lexical review_id would put IRV-A before IRV-Z; chronology must use recorded_at.
  assertError(
    'chronological supersession uses recorded_at not lexical review_id',
    r,
    appointedRegister([early, block]),
    'requires valid independent approving review coverage'
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const approval = baseReview(r, { recorded_at: '2026-07-26T15:00:00.000Z' });
  const blocking = baseReview(r, {
    review_id: 'IRV-GATE-002',
    recorded_at: '2026-07-27T12:00:00.000Z',
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const voluntary = baseReview(r, {
    review_id: 'IRV-VOL-002',
    recorded_at: '2026-07-28T09:00:00.000Z',
    review_purpose: 'voluntary_assurance',
    triggers: []
  });
  assertError(
    'voluntary assurance cannot reactivate mandatory authorization after block',
    r,
    appointedRegister([approval, blocking, voluntary]),
    'voluntary_assurance cannot reactivate or satisfy mandatory review authorization'
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  assertError(
    'duplicate review_id values are rejected',
    r,
    appointedRegister([baseReview(r), baseReview(r, { review_id: 'IRV-GATE-001', sequence: 2, recorded_at: '2026-07-26T16:00:00.000Z' })]),
    'duplicate review_id'
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  assertError(
    'duplicate appointment_id values are rejected',
    r,
    appointedRegister(
      [baseReview(r)],
      [appointment(), appointment({ appointment_id: 'APR-TEST-001', reviewer_identity: OTHER_REVIEWER })]
    ),
    'duplicate appointment_id'
  );
}

// V1.2.1 — explicit blocking-review resolution
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const blocking = baseReview(r, {
    review_id: 'IRV-BLOCK-001',
    recorded_at: '2026-07-27T12:00:00.000Z',
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const silent = baseReview(r, {
    review_id: 'IRV-LATER-001',
    recorded_at: '2026-07-28T09:00:00.000Z',
    outcome: 'approved',
    agreement: 'agree'
  });
  assertError(
    'later mandatory approval without explicit blocking-review reference cannot authorize',
    r,
    appointedRegister([blocking, silent]),
    'requires valid independent approving review coverage'
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity', 'issuer_objection']);
  const blocking = baseReview(r, {
    review_id: 'IRV-BLOCK-002',
    recorded_at: '2026-07-27T12:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity', 'issuer_objection'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const narrower = baseReview(r, {
    review_id: 'IRV-LATER-002',
    recorded_at: '2026-07-28T09:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity'],
    resolves_blocking_review_id: 'IRV-BLOCK-002',
    objection_dispositions: ['Addressed only the legal sensitivity objection.'],
    outcome: 'approved',
    agreement: 'agree'
  });
  assertError(
    'narrower later approval cannot silently resolve an outstanding blocking review',
    r,
    appointedRegister([blocking, narrower]),
    'narrower than blocking review'
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const blocking = baseReview(r, {
    review_id: 'IRV-BLOCK-003',
    recorded_at: '2026-07-27T12:00:00.000Z',
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const unrelated = baseReview(r, {
    review_id: 'IRV-LATER-003',
    recorded_at: '2026-07-28T09:00:00.000Z',
    resolves_blocking_review_id: 'IRV-DOES-NOT-EXIST',
    objection_dispositions: ['Disposition against a non-existent block.'],
    outcome: 'approved',
    agreement: 'agree'
  });
  assertError(
    'unrelated later approval cannot silently resolve an outstanding blocking review',
    r,
    appointedRegister([blocking, unrelated]),
    'does not identify a blocking review'
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const stale = baseReview(r, {
    review_id: 'IRV-STALE-001',
    recorded_at: '2026-07-26T15:00:00.000Z',
    outcome: 'approved',
    agreement: 'agree'
  });
  const blocking = baseReview(r, {
    review_id: 'IRV-BLOCK-004',
    recorded_at: '2026-07-27T12:00:00.000Z',
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const restored = baseReview(r, {
    review_id: 'IRV-RESOLVE-004',
    recorded_at: '2026-07-28T09:00:00.000Z',
    resolves_blocking_review_id: 'IRV-BLOCK-004',
    objection_dispositions: [
      'Retained historical stale approval for audit; issued a new authorizing review after addressing the block.'
    ],
    outcome: 'approved',
    agreement: 'agree'
  });
  pos(
    'historical superseded approval retained while a later explicit resolution authorizes',
    r,
    appointedRegister([stale, blocking, restored])
  );
}

// V1.2.2 — C-2 historical review lifecycle (S2, S3, L1)
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const historical = baseReview(r, {
    review_id: 'IRV-S2-HIST',
    recorded_at: '2026-07-26T15:00:00.000Z'
  });
  r.decisions.find((d) => d.decision_id === TARGET).reasoning_summary = 'Revised after further disclosure review.';
  assertError(
    'S2 stale approval alone cannot authorize revised content',
    r,
    appointedRegister([historical]),
    'requires valid independent approving review coverage'
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const historical = baseReview(r, {
    review_id: 'IRV-S3-HIST',
    recorded_at: '2026-07-26T15:00:00.000Z'
  });
  r.decisions.find((d) => d.decision_id === TARGET).reasoning_summary = 'Revised subject content for S3.';
  const current = baseReview(r, {
    review_id: 'IRV-S3-CURRENT',
    recorded_at: '2026-07-28T12:00:00.000Z',
    target_content_digest: digestFor(r, 'decision', TARGET)
  });
  pos(
    'S3 retained historical approval plus valid current approval can authorize',
    r,
    appointedRegister([historical, current])
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  const historical = baseReview(r, {
    review_id: 'IRV-L1-HIST',
    recorded_at: '2026-07-26T15:00:00.000Z'
  });
  const evidence = r.evidence.find((e) => e.evidence_id === 'EVD-CTA-SF-001');
  const source = r.sources.find((s) => s.source_id === evidence.source_id);
  source.locator = { ...(source.locator ?? {}), url: 'https://example.invalid/l1-revised-locator' };
  const current = baseReview(r, {
    review_id: 'IRV-L1-CURRENT',
    recorded_at: '2026-07-29T09:00:00.000Z',
    target_content_digest: digestFor(r, 'decision', TARGET)
  });
  pos(
    'L1 source-metadata revision plus valid new approval can authorize without deleting history',
    r,
    appointedRegister([historical, current])
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity']);
  assertError(
    'missing digest remains fatal for authorizing reviews',
    r,
    appointedRegister([baseReview(r, { target_content_digest: '' })]),
    'requires target_content_digest'
  );
}

// V1.2.2 — C-3 concurrent blocking reviews (V2, V3, M1, I2)
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity', 'issuer_objection']);
  const blockA = baseReview(r, {
    review_id: 'IRV-V2-BLOCK-A',
    recorded_at: '2026-07-27T10:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const blockB = baseReview(r, {
    review_id: 'IRV-V2-BLOCK-B',
    recorded_at: '2026-07-27T11:00:00.000Z',
    triggers: ['issuer_objection'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const resolveA = baseReview(r, {
    review_id: 'IRV-V2-RES-A',
    recorded_at: '2026-07-28T09:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity'],
    resolves_blocking_review_id: 'IRV-V2-BLOCK-A',
    objection_dispositions: ['Resolved legal-sensitivity objections from BLOCK-A.'],
    outcome: 'approved',
    agreement: 'agree'
  });
  const resolveB = baseReview(r, {
    review_id: 'IRV-V2-RES-B',
    recorded_at: '2026-07-28T10:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity', 'issuer_objection'],
    resolves_blocking_review_id: 'IRV-V2-BLOCK-B',
    objection_dispositions: ['Resolved issuer-objection items from BLOCK-B; prior BLOCK-A resolution retained.'],
    outcome: 'approved',
    agreement: 'agree'
  });
  pos(
    'V2 concurrent blocks resolved in order A then B can authorize',
    r,
    appointedRegister([blockA, blockB, resolveA, resolveB])
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity', 'issuer_objection']);
  const blockA = baseReview(r, {
    review_id: 'IRV-V3-BLOCK-A',
    recorded_at: '2026-07-27T10:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const blockB = baseReview(r, {
    review_id: 'IRV-V3-BLOCK-B',
    recorded_at: '2026-07-27T11:00:00.000Z',
    triggers: ['issuer_objection'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const resolveB = baseReview(r, {
    review_id: 'IRV-V3-RES-B',
    recorded_at: '2026-07-28T09:00:00.000Z',
    triggers: ['issuer_objection'],
    resolves_blocking_review_id: 'IRV-V3-BLOCK-B',
    objection_dispositions: ['Resolved issuer-objection items from BLOCK-B first.'],
    outcome: 'approved',
    agreement: 'agree'
  });
  const resolveA = baseReview(r, {
    review_id: 'IRV-V3-RES-A',
    recorded_at: '2026-07-28T10:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity', 'issuer_objection'],
    resolves_blocking_review_id: 'IRV-V3-BLOCK-A',
    objection_dispositions: ['Resolved legal-sensitivity objections from BLOCK-A; prior BLOCK-B resolution retained.'],
    outcome: 'approved',
    agreement: 'agree'
  });
  pos(
    'V3 concurrent blocks resolved in order B then A can authorize',
    r,
    appointedRegister([blockA, blockB, resolveB, resolveA])
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity', 'issuer_objection']);
  const blockA = baseReview(r, {
    review_id: 'IRV-M1-BLOCK-A',
    recorded_at: '2026-07-27T10:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const blockB = baseReview(r, {
    review_id: 'IRV-M1-BLOCK-B',
    recorded_at: '2026-07-27T11:00:00.000Z',
    triggers: ['issuer_objection'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const resolveOnlyA = baseReview(r, {
    review_id: 'IRV-M1-RES-A',
    recorded_at: '2026-07-28T09:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity', 'issuer_objection'],
    resolves_blocking_review_id: 'IRV-M1-BLOCK-A',
    objection_dispositions: ['Resolved only BLOCK-A; BLOCK-B remains outstanding.'],
    outcome: 'approved',
    agreement: 'agree'
  });
  // Intermediate resolution of A alone must not fatal-fail the record, but
  // authorization must still fail while B is unresolved.
  assertError(
    'M1 unresolved concurrent block continues to prevent authorization',
    r,
    appointedRegister([blockA, blockB, resolveOnlyA]),
    'requires valid independent approving review coverage'
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity', 'issuer_objection']);
  const blockA = baseReview(r, {
    review_id: 'IRV-I2-BLOCK-A',
    recorded_at: '2026-07-27T10:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const blockB = baseReview(r, {
    review_id: 'IRV-I2-BLOCK-B',
    recorded_at: '2026-07-27T11:00:00.000Z',
    triggers: ['issuer_objection'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const badResolve = baseReview(r, {
    review_id: 'IRV-I2-BAD',
    recorded_at: '2026-07-28T09:00:00.000Z',
    triggers: ['issuer_objection'],
    resolves_blocking_review_id: 'IRV-I2-BLOCK-A',
    objection_dispositions: ['Insufficiently scoped attempt to clear BLOCK-A.'],
    outcome: 'approved',
    agreement: 'agree'
  });
  assertError(
    'I2 insufficiently scoped resolution of a concurrent block is rejected',
    r,
    appointedRegister([blockA, blockB, badResolve]),
    'narrower than blocking review'
  );
}

// C-3 final — stale intermediate resolution must not satisfy current authorization
{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity', 'issuer_objection']);
  const blockA = baseReview(r, {
    review_id: 'IRV-C3F-BLOCK-A',
    recorded_at: '2026-07-27T10:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const blockB = baseReview(r, {
    review_id: 'IRV-C3F-BLOCK-B',
    recorded_at: '2026-07-27T11:00:00.000Z',
    triggers: ['issuer_objection'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const resolveAStale = baseReview(r, {
    review_id: 'IRV-C3F-RES-A-STALE',
    recorded_at: '2026-07-28T09:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity'],
    resolves_blocking_review_id: 'IRV-C3F-BLOCK-A',
    objection_dispositions: ['Resolved BLOCK-A against subject revision A.'],
    outcome: 'approved',
    agreement: 'agree'
  });
  r.decisions.find((d) => d.decision_id === TARGET).reasoning_summary = 'Subject revision B after BLOCK-A resolution.';
  const resolveBCurrent = baseReview(r, {
    review_id: 'IRV-C3F-RES-B',
    recorded_at: '2026-07-29T10:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity', 'issuer_objection'],
    resolves_blocking_review_id: 'IRV-C3F-BLOCK-B',
    objection_dispositions: ['Resolved BLOCK-B against current subject revision B.'],
    outcome: 'approved',
    agreement: 'agree',
    target_content_digest: digestFor(r, 'decision', TARGET)
  });
  assertError(
    'C3F stale resolution A plus current resolution B is rejected',
    r,
    appointedRegister([blockA, blockB, resolveAStale, resolveBCurrent]),
    'requires valid independent approving review coverage'
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity', 'issuer_objection']);
  const blockA = baseReview(r, {
    review_id: 'IRV-C3F-MISS-A',
    recorded_at: '2026-07-27T10:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const blockB = baseReview(r, {
    review_id: 'IRV-C3F-MISS-B',
    recorded_at: '2026-07-27T11:00:00.000Z',
    triggers: ['issuer_objection'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const resolveBOnly = baseReview(r, {
    review_id: 'IRV-C3F-RES-B-ONLY',
    recorded_at: '2026-07-28T10:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity', 'issuer_objection'],
    resolves_blocking_review_id: 'IRV-C3F-MISS-B',
    objection_dispositions: ['Resolved only BLOCK-B; BLOCK-A never resolved.'],
    outcome: 'approved',
    agreement: 'agree'
  });
  assertError(
    'C3F missing resolution A plus current resolution B is rejected',
    r,
    appointedRegister([blockA, blockB, resolveBOnly]),
    'requires valid independent approving review coverage'
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity', 'issuer_objection']);
  const blockA = baseReview(r, {
    review_id: 'IRV-C3F-OK-A',
    recorded_at: '2026-07-27T10:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const blockB = baseReview(r, {
    review_id: 'IRV-C3F-OK-B',
    recorded_at: '2026-07-27T11:00:00.000Z',
    triggers: ['issuer_objection'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const resolveA = baseReview(r, {
    review_id: 'IRV-C3F-OK-RES-A',
    recorded_at: '2026-07-28T09:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity'],
    resolves_blocking_review_id: 'IRV-C3F-OK-A',
    objection_dispositions: ['Current-eligible resolution of BLOCK-A.'],
    outcome: 'approved',
    agreement: 'agree'
  });
  const resolveB = baseReview(r, {
    review_id: 'IRV-C3F-OK-RES-B',
    recorded_at: '2026-07-28T10:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity', 'issuer_objection'],
    resolves_blocking_review_id: 'IRV-C3F-OK-B',
    objection_dispositions: ['Current-eligible resolution of BLOCK-B.'],
    outcome: 'approved',
    agreement: 'agree'
  });
  pos(
    'C3F current valid resolutions A and B are accepted',
    r,
    appointedRegister([blockA, blockB, resolveA, resolveB])
  );
}

{
  const r = withDecisionTriggers(['legal_or_regulatory_sensitivity', 'issuer_objection']);
  const blockA = baseReview(r, {
    review_id: 'IRV-C3F-RENEW-A',
    recorded_at: '2026-07-27T10:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const blockB = baseReview(r, {
    review_id: 'IRV-C3F-RENEW-B',
    recorded_at: '2026-07-27T11:00:00.000Z',
    triggers: ['issuer_objection'],
    outcome: 'changes_required',
    agreement: 'disagree'
  });
  const resolveAStale = baseReview(r, {
    review_id: 'IRV-C3F-RENEW-A-STALE',
    recorded_at: '2026-07-28T09:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity'],
    resolves_blocking_review_id: 'IRV-C3F-RENEW-A',
    objection_dispositions: ['Historical resolution of BLOCK-A against revision A.'],
    outcome: 'approved',
    agreement: 'agree'
  });
  r.decisions.find((d) => d.decision_id === TARGET).reasoning_summary = 'Subject revision B; renew BLOCK-A resolution.';
  const resolveACurrent = baseReview(r, {
    review_id: 'IRV-C3F-RENEW-A-CUR',
    recorded_at: '2026-07-29T09:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity'],
    resolves_blocking_review_id: 'IRV-C3F-RENEW-A',
    objection_dispositions: ['Renewed BLOCK-A resolution against current subject revision B.'],
    outcome: 'approved',
    agreement: 'agree',
    target_content_digest: digestFor(r, 'decision', TARGET)
  });
  const resolveBCurrent = baseReview(r, {
    review_id: 'IRV-C3F-RENEW-B-CUR',
    recorded_at: '2026-07-29T10:00:00.000Z',
    triggers: ['legal_or_regulatory_sensitivity', 'issuer_objection'],
    resolves_blocking_review_id: 'IRV-C3F-RENEW-B',
    objection_dispositions: ['Current BLOCK-B resolution; historical stale BLOCK-A retained.'],
    outcome: 'approved',
    agreement: 'agree',
    target_content_digest: digestFor(r, 'decision', TARGET)
  });
  pos(
    'C3F historical stale resolution A renewed by current A with current B is accepted',
    r,
    appointedRegister([blockA, blockB, resolveAStale, resolveACurrent, resolveBCurrent])
  );
}

if (failed) process.exit(1);
console.log('PASS independent-review adversarial suite');
