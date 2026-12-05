/**
 * Canonical preservation-obligation and archival-readiness evaluation.
 *
 * Required population is derived from the registry (admitted evidence +
 * governing preservation status), never from manifest recovery_status labels.
 * Manifest statuses cannot shrink that population.
 *
 * Filesystem device identity is supporting technical evidence for the
 * filesystem_device_id method only — not conclusive proof of operational
 * independence.
 */

const DIGEST = /^[a-f0-9]{64}$/;

/** Sources subject to independent recoverable-copy obligations. */
export function sourcesSubjectToPreservationObligation(registry) {
  const admittedSourceIds = new Set(
    (registry.evidence ?? [])
      .filter((item) => item.admission?.state === 'admitted')
      .map((item) => item.source_id)
  );
  return (registry.sources ?? []).filter((source) => {
    if (source.preservation?.status === 'preserved') return true;
    if (admittedSourceIds.has(source.source_id)) return true;
    return false;
  });
}

export function authoritativeExpectedDigest(source) {
  const digest = source.preservation?.document_sha256 ?? source.document_sha256 ?? null;
  return DIGEST.test(digest ?? '') ? digest : null;
}

/**
 * Evaluate whether one obligated source satisfies independent recovery.
 * @param {object} source registry source
 * @param {object|null} entry manifest entry
 * @param {{ independent_copies_verified?: number }} row verification row
 */
export function obligatedSourceSatisfaction(source, entry, row = {}) {
  if (!entry) {
    return { ok: false, reason: 'missing required manifest entry' };
  }
  const expected = authoritativeExpectedDigest(source);
  if (!expected) {
    return { ok: false, reason: 'required source lacks authoritative expected digest' };
  }
  // Manifest labels never discharge the obligation by themselves.
  const status = entry.recovery_status ?? 'unverified';
  if (status === 'digest_mismatch_unresolved') {
    return { ok: false, reason: 'unresolved historical digest blocks archival readiness' };
  }
  if (['unverified', 'unavailable', 'not_applicable', 'partial'].includes(status)
    && (row.independent_copies_verified ?? 0) < 2) {
    return {
      ok: false,
      reason: `manifest recovery_status=${status} cannot remove or satisfy the preservation obligation`
    };
  }
  if (entry.sha256 && entry.sha256 !== expected) {
    return { ok: false, reason: 'manifest digest differs from authoritative expected digest' };
  }
  if ((row.independent_copies_verified ?? 0) < 2) {
    return { ok: false, reason: 'independent recoverable copies not verified' };
  }
  return { ok: true };
}

/**
 * Aggregate archival readiness from distinct outcome components.
 * Device-identity results must already be reflected in per-source
 * independent_copies_verified (supporting evidence only).
 */
export function evaluateArchivalReadiness({
  obligatedSources,
  perSource,
  manifestValidation,
  fileVerification,
  independentCopyRestoration,
  errors = []
}) {
  const blockers = [];
  for (const source of obligatedSources) {
    const item = perSource.get(source.source_id) ?? { entry: null, row: {} };
    const result = obligatedSourceSatisfaction(source, item.entry, item.row);
    if (!result.ok) blockers.push(`${source.source_id}: ${result.reason}`);
  }
  const archivalReadiness = (
    manifestValidation === 'passed'
    && fileVerification === 'passed'
    && independentCopyRestoration === 'passed'
    && errors.length === 0
    && blockers.length === 0
    && obligatedSources.length > 0
  ) ? 'ready' : 'not_ready';
  return { archivalReadiness, blockers };
}

/**
 * Count independently verified copies from restored identities.
 * Distinct device IDs support filesystem_device_id evidence; they do not
 * alone prove operational failure-domain independence.
 */
export function countIndependentlyVerifiedCopies(verifiedIdentities) {
  const withEvidence = verifiedIdentities.filter((item) => item.independent && item.deviceKey);
  const deviceKeys = new Set(withEvidence.map((item) => item.deviceKey));
  if (withEvidence.length >= 2 && deviceKeys.size >= 2) {
    return {
      independent_copies_verified: withEvidence.length,
      claim: 'two_copies_restored_with_supporting_device_evidence',
      deviceEvidenceSupportsMethod: true,
      operationalIndependenceProven: false
    };
  }
  if (withEvidence.length >= 2 && deviceKeys.size < 2) {
    return {
      independent_copies_verified: 0,
      claim: 'device_identity_does_not_support_independence_method',
      deviceEvidenceSupportsMethod: false,
      operationalIndependenceProven: false,
      error: 'copies share filesystem device identity; device identity is supporting evidence only and does not establish independent failure domains'
    };
  }
  return {
    independent_copies_verified: 0,
    claim: 'independent_copy_restoration_not_demonstrated',
    deviceEvidenceSupportsMethod: false,
    operationalIndependenceProven: false
  };
}
