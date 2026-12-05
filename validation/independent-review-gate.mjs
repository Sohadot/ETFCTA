import { validateSchema } from './schema-subset.mjs';
import { computeReviewSubjectDigest } from './review-subject-digest.mjs';

const nonEmpty = (value) => typeof value === 'string' && value.trim().length > 0;
const publishing = new Set(['approved', 'approved_with_limitations']);
const blockingOutcomes = new Set(['changes_required', 'not_resolved']);
const mandatoryTriggers = new Set([
  'source_conflict',
  'material_correction',
  'ecs_amendment',
  'legal_or_regulatory_sensitivity',
  'issuer_objection',
  'paid_classification_report',
  'commercial_relationship'
]);
const syntheticMarker = /(?:^|[-_])(TEST|SYNTHETIC|PILOT|FIXTURE|MR-001)(?:[-_]|$)/i;
const blockedReviewer = /^(?:chatgpt|cursor|dot|claude|gpt|copilot)(?:[-_\s].*)?$/i;

/** Chronological order: recorded_at (required for authorizing reviews), never review_id lexical order. */
const reviewInstant = (review) => {
  if (nonEmpty(review.recorded_at)) return Date.parse(review.recorded_at);
  if (nonEmpty(review.date)) return Date.parse(`${review.date}T00:00:00.000Z`);
  return Number.NaN;
};

const compareReviewOrder = (a, b) => {
  const aTime = reviewInstant(a);
  const bTime = reviewInstant(b);
  if (Number.isNaN(aTime) || Number.isNaN(bTime)) return String(a.review_id).localeCompare(String(b.review_id));
  if (aTime !== bTime) return aTime - bTime;
  // Same-instant tie-break uses explicit sequence when present; otherwise stable by insertion order proxy.
  const aSeq = Number.isInteger(a.sequence) ? a.sequence : 0;
  const bSeq = Number.isInteger(b.sequence) ? b.sequence : 0;
  if (aSeq !== bSeq) return aSeq - bSeq;
  return 0;
};

export function collectEntityTriggers(record, kind) {
  const set = new Set(record.review_triggers ?? []);
  if (kind === 'decision' && record.sufficiency_result === 'conflict') set.add('source_conflict');
  if (kind === 'change' && record.change_type === 'correction') set.add('material_correction');
  if (kind === 'change' && record.change_type === 'rule_changed') set.add('ecs_amendment');
  return set;
}

export function evaluateIndependentReview({
  registry,
  rules = null,
  reviewRegister = { reviews: [] },
  reviewSchema = null,
  appointmentSchema = null,
  productionAdmission = false,
  push
}) {
  const reviews = reviewRegister?.reviews ?? [];
  const appointments = reviewRegister?.appointments ?? [];
  const appointmentStatus = reviewRegister?.reviewer_appointment_status ?? 'not_appointed';

  const decisionById = (decisionId) => registry.decisions.find((d) => d.decision_id === decisionId);
  const changeById = (eventId) => registry.changes.find((c) => c.event_id === eventId);
  const associatedDecisionsFor = (kind, id) => {
    if (kind === 'decision') {
      const d = decisionById(id);
      return d ? [d] : [];
    }
    const change = changeById(id);
    if (!change) return [];
    return [change.new_decision_id, change.previous_decision_id].filter(Boolean).map(decisionById).filter(Boolean);
  };
  const disqualifiedActors = (kind, id) => {
    const actors = new Set();
    for (const decision of associatedDecisionsFor(kind, id)) {
      for (const action of decision.workflow?.actions ?? []) {
        if (['extractor', 'classifier', 'publisher'].includes(action.role) && nonEmpty(action.actor_id)) actors.add(action.actor_id);
      }
    }
    return actors;
  };
  const resolveTarget = (review) => {
    if (review.target_kind === 'decision') {
      const record = decisionById(review.target_id);
      return record ? { kind: 'decision', record, ok: true } : { kind: 'decision', record: null, ok: false };
    }
    if (review.target_kind === 'change') {
      const record = changeById(review.target_id);
      return record ? { kind: 'change', record, ok: true } : { kind: 'change', record: null, ok: false };
    }
    return { kind: review.target_kind, record: null, ok: false };
  };

  const evidenceSupportsTarget = (review, target) => {
    const ids = review.evidence_reviewed ?? [];
    if (!ids.length) return { ok: false, reason: 'an approving review requires a reviewed evidence trail' };
    for (const evidenceId of ids) {
      const evidence = registry.evidence.find((item) => item.evidence_id === evidenceId);
      if (!evidence) return { ok: false, reason: `reviewed evidence ${evidenceId} does not exist` };
      if (evidence.admission?.state !== 'admitted') return { ok: false, reason: `reviewed evidence ${evidenceId} is not admitted` };
      if (!target.ok) return { ok: false, reason: 'cannot associate evidence with a missing target' };
      if (target.kind === 'decision') {
        if (!(target.record.evidence_ids ?? []).includes(evidenceId)) {
          return { ok: false, reason: `reviewed evidence ${evidenceId} is not associated with decision ${target.record.decision_id}` };
        }
      } else {
        const associatedIds = new Set(associatedDecisionsFor('change', target.record.event_id).flatMap((d) => d.evidence_ids ?? []));
        if (!associatedIds.has(evidenceId)) {
          return { ok: false, reason: `reviewed evidence ${evidenceId} is not on an associated decision for change ${target.record.event_id}` };
        }
      }
    }
    return { ok: true };
  };

  const appointmentForReview = (review) => {
    const matches = appointments.filter((appointment) => appointment.reviewer_identity === review.reviewer_identity);
    return matches.find((appointment) => {
      if (appointment.identity_verification_status !== 'human_verified') return false;
      if (String(review.date) < String(appointment.effective_from)) return false;
      if (appointment.effective_to != null && String(review.date) > String(appointment.effective_to)) return false;
      if (appointment.revoked_at != null && String(review.date) >= String(appointment.revoked_at)) return false;
      return true;
    }) ?? null;
  };

  const reviewerEligible = (review) => {
    if (appointmentStatus !== 'appointed') {
      return { ok: false, reason: 'no independent reviewer is appointed; an actor string alone is not eligibility' };
    }
    if (!appointments.length) {
      return { ok: false, reason: 'appointments must record governed appointment records; list membership alone is insufficient' };
    }
    if (!nonEmpty(review.qualification_basis)) {
      return { ok: false, reason: 'qualification_basis is required (human-verified content; machine checks non-emptiness only)' };
    }
    if (blockedReviewer.test(String(review.reviewer_identity ?? '').trim())) {
      return { ok: false, reason: 'development assistants cannot be independent external reviewers of work they helped develop' };
    }
    if (review.record_class !== 'production') {
      return { ok: false, reason: 'authorizing reviews require explicit record_class=production' };
    }
    if (productionAdmission && syntheticMarker.test(review.review_id ?? '')) {
      return { ok: false, reason: 'synthetic, pilot, or fixture review records cannot authorize production publication' };
    }
    const appointment = appointmentForReview(review);
    if (!appointment) {
      return { ok: false, reason: `no human-verified appointment covers reviewer ${review.reviewer_identity} on review date ${review.date}` };
    }
    if (appointment.conflict_status === 'recused') {
      return { ok: false, reason: `appointment ${appointment.appointment_id} is recused` };
    }
    return { ok: true, appointment };
  };

  const triggersValidForPurpose = (review, entityTriggers) => {
    const purpose = review.review_purpose ?? 'mandatory';
    const claimed = review.triggers ?? [];
    if (purpose === 'voluntary_assurance') {
      if (claimed.length) return { ok: false, reason: 'voluntary_assurance reviews must not declare mandatory triggers' };
      return { ok: true };
    }
    if (!claimed.length) return { ok: false, reason: 'a mandatory review requires at least one trigger' };
    for (const trigger of claimed) {
      if (!mandatoryTriggers.has(trigger)) return { ok: false, reason: `fabricated or unknown trigger ${trigger}` };
      if (!entityTriggers.has(trigger)) return { ok: false, reason: `trigger ${trigger} is not an applicable governed condition on the target` };
    }
    return { ok: true };
  };

  const outcomeIntegrity = (review) => {
    if (review.agreement === 'disagree' && publishing.has(review.outcome)) {
      return { ok: false, reason: 'agreement=disagree is non-authorizing for approved and approved_with_limitations' };
    }
    if (review.outcome === 'approved_with_limitations') {
      const limitations = (review.limitations ?? []).filter((item) => nonEmpty(item));
      if (!limitations.length) return { ok: false, reason: 'approved_with_limitations requires substantive nonempty limitations' };
    }
    return { ok: true };
  };

  const digestFormatOk = (review) => /^[a-f0-9]{64}$/.test(review.target_content_digest ?? '');

  /**
   * Digest binding for authorization. Missing/malformed digests are fatal.
   * Well-formed but stale digests are non-authorizing for the current subject
   * without permanently invalidating the historical record (C-2).
   */
  const digestMatches = (review, target) => {
    if (!target.ok) return { ok: false, reason: 'cannot bind digest for a missing target', fatal: true };
    if (!digestFormatOk(review)) {
      return { ok: false, reason: 'authorizing review requires target_content_digest (RSD-001)', fatal: true };
    }
    const expected = computeReviewSubjectDigest(target.kind, target.record, registry, { rules });
    if (review.target_content_digest !== expected) {
      return {
        ok: false,
        fatal: false,
        stale: true,
        reason: `target_content_digest mismatch (stale or substituted subject); expected ${expected}`
      };
    }
    return { ok: true, expected };
  };

  const relatedReviews = (kind, id) => reviews
    .filter((item) => item.target_kind === kind && item.target_id === id)
    .sort(compareReviewOrder);

  /**
   * An earlier authorizing review stays superseded once a later blocking review
   * exists. A subsequent approving outcome does not revive the earlier record;
   * mandatory coverage must come from a new valid mandatory authorization that
   * explicitly resolves outstanding blocks.
   */
  const approvalNotSuperseded = (review, kind, id) => {
    const related = relatedReviews(kind, id);
    const index = related.findIndex((item) => item.review_id === review.review_id);
    if (index < 0) return { ok: false, reason: 'review not found on target timeline' };
    for (let i = index + 1; i < related.length; i += 1) {
      const later = related[i];
      if (blockingOutcomes.has(later.outcome)) {
        return { ok: false, reason: `superseded by later ${later.outcome} review ${later.review_id}; a later approval does not revive this authorization` };
      }
    }
    return { ok: true };
  };

  const isMandatoryPublishingReview = (review) =>
    publishing.has(review.outcome)
    && (review.review_purpose ?? 'mandatory') !== 'voluntary_assurance';

  /**
   * Eligibility to resolve a specific blocking review — not full target authorization.
   * Stale digests, ineligible reviewers, and insufficiently scoped claims are skipped
   * so a later current resolution of the same block remains discoverable (C-3).
   */
  const eligibleToResolveBlock = (candidate, block, kind, id) => {
    if (!isMandatoryPublishingReview(candidate)) return false;
    if (candidate.resolves_blocking_review_id !== block.review_id) return false;
    if (!nonEmpty(candidate.recorded_at)) return false;
    if (candidate.record_class !== 'production') return false;
    if (candidate.conflict_present !== false || !nonEmpty(candidate.conflict_disclosure)) return false;
    if (!nonEmpty(candidate.scope_reviewed) || !nonEmpty(candidate.reasoning)) return false;
    if (!outcomeIntegrity(candidate).ok) return false;
    if (!resolutionIntegrity(candidate, block).ok) return false;
    const target = resolveTarget(candidate);
    if (!target.ok) return false;
    if (disqualifiedActors(kind, id).has(candidate.reviewer_identity)) return false;
    if (!evidenceSupportsTarget(candidate, target).ok) return false;
    if (!reviewerEligible(candidate).ok) return false;
    // Current-subject binding: a stale resolution cannot satisfy current authorization.
    if (!digestMatches(candidate, target).ok) return false;
    return true;
  };

  /** Find a current-eligible mandatory approval that resolves a specific block. */
  const resolverForBlock = (related, blockIdx, throughIdx, kind, id) => {
    const block = related[blockIdx];
    let found = null;
    for (let i = blockIdx + 1; i <= throughIdx; i += 1) {
      const candidate = related[i];
      if (!eligibleToResolveBlock(candidate, block, kind, id)) continue;
      found = candidate;
    }
    return found;
  };

  /**
   * Explicit resolution of a blocking review: matching id, chronological order,
   * trigger coverage at least as broad as the block, and documented dispositions.
   */
  const resolutionIntegrity = (approval, block) => {
    if ((approval.review_purpose ?? 'mandatory') === 'voluntary_assurance') {
      return { ok: false, reason: 'voluntary_assurance cannot resolve a blocking review' };
    }
    if (approval.resolves_blocking_review_id !== block.review_id) {
      return { ok: false, reason: `approval does not explicitly resolve blocking review ${block.review_id}` };
    }
    const approvalTime = reviewInstant(approval);
    const blockTime = reviewInstant(block);
    if (Number.isNaN(approvalTime) || Number.isNaN(blockTime) || approvalTime < blockTime) {
      return { ok: false, reason: `resolving approval ${approval.review_id} must be chronologically after blocking review ${block.review_id}` };
    }
    if (approvalTime === blockTime) {
      const approvalSeq = Number.isInteger(approval.sequence) ? approval.sequence : 0;
      const blockSeq = Number.isInteger(block.sequence) ? block.sequence : 0;
      if (approvalSeq <= blockSeq) {
        return { ok: false, reason: `resolving approval ${approval.review_id} must order after blocking review ${block.review_id}` };
      }
    }
    const blockTriggers = block.triggers ?? [];
    const approvalTriggers = new Set(approval.triggers ?? []);
    const missingFromBlock = blockTriggers.filter((trigger) => !approvalTriggers.has(trigger));
    if (missingFromBlock.length) {
      return {
        ok: false,
        reason: `resolving approval ${approval.review_id} is narrower than blocking review ${block.review_id}; missing triggers: ${missingFromBlock.join(', ')}`
      };
    }
    if (!nonEmpty(approval.scope_reviewed)) {
      return { ok: false, reason: `resolving approval ${approval.review_id} requires relevant scope_reviewed` };
    }
    const dispositions = approval.objection_dispositions ?? [];
    if (!Array.isArray(dispositions) || dispositions.length === 0 || !dispositions.every((item) => nonEmpty(item))) {
      return {
        ok: false,
        reason: `resolving approval ${approval.review_id} requires nonempty objection_dispositions for blocking review ${block.review_id}`
      };
    }
    return { ok: true };
  };

  /**
   * Validate this review's claimed resolution against the specific block it
   * references. Does not require the review to resolve every concurrent block (C-3).
   */
  const claimedResolutionValid = (review, kind, id) => {
    const related = relatedReviews(kind, id);
    const index = related.findIndex((item) => item.review_id === review.review_id);
    if (index < 0) return { ok: false, reason: 'review not found on target timeline' };
    if (!nonEmpty(review.resolves_blocking_review_id)) return { ok: true };
    const targetBlock = related.find((item) => item.review_id === review.resolves_blocking_review_id);
    if (!targetBlock || !blockingOutcomes.has(targetBlock.outcome)) {
      return {
        ok: false,
        reason: `resolves_blocking_review_id ${review.resolves_blocking_review_id} does not identify a blocking review on this target`
      };
    }
    const blockIdx = related.findIndex((item) => item.review_id === targetBlock.review_id);
    if (blockIdx < 0 || blockIdx >= index) {
      return {
        ok: false,
        reason: `resolves_blocking_review_id ${review.resolves_blocking_review_id} must precede the resolving approval`
      };
    }
    return resolutionIntegrity(review, targetBlock);
  };

  /**
   * Authorization-stage check: every prior applicable blocking review must be
   * explicitly resolved by some mandatory approval at or before this review.
   */
  const outstandingBlocksResolved = (review, kind, id) => {
    const related = relatedReviews(kind, id);
    const index = related.findIndex((item) => item.review_id === review.review_id);
    if (index < 0) return { ok: false, reason: 'review not found on target timeline' };
    const claimed = claimedResolutionValid(review, kind, id);
    if (!claimed.ok) return claimed;
    for (let blockIdx = 0; blockIdx < index; blockIdx += 1) {
      const block = related[blockIdx];
      if (!blockingOutcomes.has(block.outcome)) continue;
      const resolver = resolverForBlock(related, blockIdx, index, kind, id);
      if (!resolver) {
        return {
          ok: false,
          reason: `blocking review ${block.review_id} remains unresolved; no current-eligible resolution satisfies the block`
        };
      }
      if (resolver.review_id === review.review_id) {
        const check = resolutionIntegrity(review, block);
        if (!check.ok) return check;
      }
    }
    return { ok: true };
  };

  /** A post-block mandatory approval must itself be a complete valid authorization (not voluntary). */
  const isResolvingMandatoryApproval = (review, kind, id, entityTriggers) => {
    if ((review.review_purpose ?? 'mandatory') === 'voluntary_assurance') return false;
    if (!publishing.has(review.outcome)) return false;
    if (!nonEmpty(review.recorded_at)) return false;
    if (review.record_class !== 'production') return false;
    if (review.conflict_present !== false || !nonEmpty(review.conflict_disclosure)) return false;
    if (!nonEmpty(review.scope_reviewed) || !nonEmpty(review.reasoning)) return false;
    if (!outcomeIntegrity(review).ok) return false;
    const target = resolveTarget(review);
    if (!target.ok) return false;
    if (disqualifiedActors(kind, id).has(review.reviewer_identity)) return false;
    if (!evidenceSupportsTarget(review, target).ok) return false;
    if (!reviewerEligible(review).ok) return false;
    if (!triggersValidForPurpose(review, entityTriggers).ok) return false;
    if (!digestMatches(review, target).ok) return false;
    if (!approvalNotSuperseded(review, kind, id).ok) return false;
    if (!outstandingBlocksResolved(review, kind, id).ok) return false;
    return true;
  };

  // Duplicate identity enforcement
  const reviewIds = reviews.map((r) => r.review_id).filter(Boolean);
  if (new Set(reviewIds).size !== reviewIds.length) push(false, 'duplicate review_id values are prohibited');
  const appointmentIds = appointments.map((a) => a.appointment_id).filter(Boolean);
  if (new Set(appointmentIds).size !== appointmentIds.length) push(false, 'duplicate appointment_id values are prohibited');

  if (appointmentSchema) {
    appointments.forEach((appointment, index) => {
      validateSchema(appointment, appointmentSchema, `appointment[${index}]`).forEach((error) => push(false, error));
    });
  }

  for (const review of reviews) {
    const label = review.review_id ?? '(missing id)';
    if (reviewSchema) validateSchema(review, reviewSchema, `review ${label}`).forEach((error) => push(false, error));
    if (publishing.has(review.outcome) && !nonEmpty(review.recorded_at)) {
      push(false, `${label}: authorizing reviews require recorded_at for chronological supersession`);
    }
    if (publishing.has(review.outcome) && review.record_class !== 'production') {
      push(false, `${label}: authorizing reviews require explicit record_class=production`);
    }
    const target = resolveTarget(review);
    push(target.ok, `${label}: review target ${review.target_kind}:${review.target_id} does not exist or does not match target_kind.`);
    if (review.conflict_present === true && !nonEmpty(review.conflict_disclosure)) push(false, `${label}: a declared conflict requires a disclosure.`);
    if (!nonEmpty(review.scope_reviewed) || !nonEmpty(review.reasoning)) push(false, `${label}: a review requires a scope and a rationale.`);
    const outcomeCheck = outcomeIntegrity(review);
    if (!outcomeCheck.ok) push(false, `${label}: ${outcomeCheck.reason}.`);
    if (publishing.has(review.outcome) && review.conflict_present === true) {
      push(false, `${label}: a reviewer with a conflict must recuse and cannot authorize publication.`);
    }
    if (target.ok) {
      const banned = disqualifiedActors(target.kind, review.target_id);
      if (banned.has(review.reviewer_identity)) {
        push(false, `${label}: reviewer is a disqualified participant (extractor/classifier/publisher) on the associated decision workflow.`);
      }
      const entityTriggers = collectEntityTriggers(target.record, target.kind);
      const purpose = review.review_purpose ?? 'mandatory';
      if (publishing.has(review.outcome) || purpose === 'voluntary_assurance') {
        const triggerCheck = triggersValidForPurpose(review, entityTriggers);
        push(triggerCheck.ok, `${label}: ${triggerCheck.reason}.`);
      }
      if (publishing.has(review.outcome)) {
        const evidenceCheck = evidenceSupportsTarget(review, target);
        push(evidenceCheck.ok, `${label}: ${evidenceCheck.reason}.`);
        const eligibility = reviewerEligible(review);
        push(eligibility.ok, `${label}: ${eligibility.reason}.`);
        const digestCheck = digestMatches(review, target);
        if (!digestCheck.ok && digestCheck.fatal) {
          push(false, `${label}: ${digestCheck.reason}.`);
        }
        // Well-formed stale digests: retain the historical record; do not push a
        // fatal gate failure. Authorization still requires digestMatches via
        // validApproval (C-2).
        if ((review.review_purpose ?? 'mandatory') !== 'voluntary_assurance') {
          // Per-review: validate only the claimed resolution target (C-3).
          // Complete concurrent-block coverage is enforced at authorization.
          const claimed = claimedResolutionValid(review, target.kind, review.target_id);
          if (!claimed.ok) push(false, `${label}: ${claimed.reason}.`);
        }
      }
    }
  }

  const validApproval = (review, kind, id, entityTriggers) => isResolvingMandatoryApproval(review, kind, id, entityTriggers);

  const triggered = [];
  for (const decision of registry.decisions) {
    const triggers = collectEntityTriggers(decision, 'decision');
    if (triggers.size) triggered.push({ kind: 'decision', id: decision.decision_id, triggers });
  }
  for (const change of registry.changes) {
    const triggers = collectEntityTriggers(change, 'change');
    if (triggers.size) triggered.push({ kind: 'change', id: change.event_id, triggers });
  }

  for (const entity of triggered) {
    const approvals = reviews.filter((review) => validApproval(review, entity.kind, entity.id, entity.triggers));
    const covered = new Set(approvals.flatMap((review) => review.triggers ?? []));
    const missing = [...entity.triggers].filter((trigger) => !covered.has(trigger));
    // Detect voluntary attempts to satisfy mandatory coverage after a block
    const voluntaryAttempts = reviews.filter((review) =>
      review.target_kind === entity.kind
      && review.target_id === entity.id
      && (review.review_purpose ?? 'mandatory') === 'voluntary_assurance'
      && publishing.has(review.outcome)
    );
    if (voluntaryAttempts.length && missing.length) {
      push(false, `${entity.id}: voluntary_assurance cannot reactivate or satisfy mandatory review authorization.`);
    }
    push(
      approvals.length >= 1 && missing.length === 0,
      `${entity.id}: a review-triggering state (${[...entity.triggers].join(', ')}) requires valid independent approving review coverage; missing triggers: ${missing.join(', ') || '(no valid approving review)'}.`
    );
  }
}
