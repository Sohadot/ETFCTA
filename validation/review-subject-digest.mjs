import { createHash } from 'node:crypto';

/**
 * Review-subject digest (RSD-001).
 *
 * Canonical SHA-256 over the substantive content of a decision or change that
 * an independent review authorizes. The digest deliberately excludes the review
 * record itself to avoid circular dependency.
 *
 * Algorithm version: RSD-001-v1
 */

export const REVIEW_SUBJECT_DIGEST_VERSION = 'RSD-001-v1';

const sortKeys = (value) => {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortKeys(value[key])]));
  }
  return value;
};

export const canonicalJson = (value) => JSON.stringify(sortKeys(value));

const sourceSubject = (source) => source ? ({
  source_id: source.source_id,
  source_type: source.source_type,
  verification_status: source.verification_status,
  effective_date: source.effective_date ?? null,
  accession_number: source.accession_number ?? null,
  document_sha256: source.document_sha256 ?? source.preservation?.document_sha256 ?? null,
  preservation_status: source.preservation?.status ?? null,
  preservation_sha256: source.preservation?.document_sha256 ?? null
}) : null;

const evidenceSubject = (evidence, registry) => {
  const source = registry.sources.find((item) => item.source_id === evidence.source_id);
  return {
    evidence_id: evidence.evidence_id,
    source_id: evidence.source_id,
    admission_state: evidence.admission?.state ?? null,
    status: evidence.status ?? null,
    supports: [...(evidence.supports ?? [])].sort(),
    location: evidence.location ?? null,
    evidence_summary: evidence.evidence_summary ?? null,
    source: sourceSubject(source)
  };
};

const decisionSubject = (decision, registry) => ({
  kind: 'decision',
  decision_id: decision.decision_id,
  fund_id: decision.fund_id,
  dimension: decision.dimension,
  result: decision.result,
  rule_id: decision.rule_id,
  rule_version: decision.rule_version,
  sufficiency_result: decision.sufficiency_result,
  decision_status: decision.decision_status,
  decided_at: decision.decided_at,
  review_triggers: [...(decision.review_triggers ?? [])].sort(),
  evidence: [...(decision.evidence_ids ?? [])].sort().map((id) => {
    const evidence = registry.evidence.find((item) => item.evidence_id === id);
    return evidence ? evidenceSubject(evidence, registry) : { evidence_id: id, missing: true };
  })
});

const changeSubject = (change, registry) => ({
  kind: 'change',
  event_id: change.event_id,
  fund_id: change.fund_id,
  dimension: change.dimension,
  change_type: change.change_type,
  previous_value: change.previous_value,
  new_value: change.new_value,
  previous_decision_id: change.previous_decision_id,
  new_decision_id: change.new_decision_id,
  trigger: change.trigger,
  review_triggers: [...(change.review_triggers ?? [])].sort(),
  source_ids: [...(change.source_ids ?? [])].sort(),
  sources: [...(change.source_ids ?? [])].sort().map((id) => sourceSubject(registry.sources.find((item) => item.source_id === id))),
  associated_decisions: [change.previous_decision_id, change.new_decision_id]
    .filter(Boolean)
    .map((id) => {
      const decision = registry.decisions.find((item) => item.decision_id === id);
      return decision ? decisionSubject(decision, registry) : { decision_id: id, missing: true };
    })
});

export function buildReviewSubject(kind, record, registry) {
  if (kind === 'decision') return { digest_version: REVIEW_SUBJECT_DIGEST_VERSION, subject: decisionSubject(record, registry) };
  if (kind === 'change') return { digest_version: REVIEW_SUBJECT_DIGEST_VERSION, subject: changeSubject(record, registry) };
  throw new Error(`Unsupported review subject kind: ${kind}`);
}

export function computeReviewSubjectDigest(kind, record, registry) {
  const payload = buildReviewSubject(kind, record, registry);
  return createHash('sha256').update(canonicalJson(payload), 'utf8').digest('hex');
}
