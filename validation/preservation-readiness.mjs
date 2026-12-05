/**
 * Canonical preservation-obligation and archival-readiness evaluation.
 *
 * Required population is derived from the registry (admitted evidence +
 * governing preservation status), never from manifest recovery_status labels.
 *
 * Operational independence is NEVER established by filesystem device identity
 * or declared failure-domain labels alone. No positive operational-independence
 * attestation method is approved in-repo; until a separately governed method
 * and evidence exist, operationalIndependenceProven remains false and
 * archival_readiness remains not_ready.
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
 * Evaluate whether one obligated source satisfies independent recovery for
 * archival readiness. Requires recoverable + passed restoration claims AND
 * operationalIndependenceProven === true (which no in-repo method may assert).
 */
export function obligatedSourceSatisfaction(source, entry, row = {}) {
  if (!entry) {
    return { ok: false, reason: 'missing required manifest entry' };
  }
  const expected = authoritativeExpectedDigest(source);
  if (!expected) {
    return { ok: false, reason: 'required source lacks authoritative expected digest' };
  }
  const status = entry.recovery_status ?? 'unverified';
  if (status === 'digest_mismatch_unresolved') {
    return { ok: false, reason: 'unresolved historical digest blocks archival readiness' };
  }
  if (status !== 'recoverable') {
    return {
      ok: false,
      reason: `recovery_status=${status} is not recoverable; manifest status cannot satisfy the preservation obligation`
    };
  }
  if (entry.restoration_verification !== 'passed') {
    return {
      ok: false,
      reason: `restoration_verification=${entry.restoration_verification ?? 'missing'} is not passed`
    };
  }
  if (entry.sha256 && entry.sha256 !== expected) {
    return { ok: false, reason: 'manifest digest differs from authoritative expected digest' };
  }
  if ((row.independent_copies_verified ?? 0) < 2) {
    return { ok: false, reason: 'independent recoverable copies not verified' };
  }
  if (row.operationalIndependenceProven !== true) {
    return {
      ok: false,
      reason: 'operationalIndependenceProven is required; device identity and failure-domain labels alone never establish operational independence'
    };
  }
  return { ok: true };
}

/**
 * Aggregate archival readiness from distinct outcome components.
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
 * Evaluate restored copy identities.
 *
 * Distinct device IDs and distinct failure-domain labels are supporting
 * technical observations only. They MUST NOT set operationalIndependenceProven.
 * No approved positive operational-independence attestation method exists yet.
 */
export function countIndependentlyVerifiedCopies(verifiedIdentities, options = {}) {
  const withEvidence = verifiedIdentities.filter((item) => item.independent && item.deviceKey);
  const deviceKeys = new Set(withEvidence.map((item) => item.deviceKey));
  const sameHost = options.sameHost === true
    || withEvidence.some((item) => item.sameHost === true)
    || (options.hostIds && new Set(withEvidence.map((item) => item.hostId).filter(Boolean)).size === 1);

  if (withEvidence.length >= 2 && deviceKeys.size >= 2) {
    // Same-host / tmpfs-style multi-device layouts remain not operationally independent.
    return {
      independent_copies_verified: withEvidence.length,
      claim: sameHost
        ? 'same_host_multi_device_supporting_evidence_only_not_operationally_independent'
        : 'two_copies_restored_with_supporting_device_evidence_only',
      deviceEvidenceSupportsMethod: true,
      operationalIndependenceProven: false,
      sameHostLayout: Boolean(sameHost)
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
