# Review Subject Digest

Standard ID: `RSD-001-v1`
Status: governing reference (implements IRS-001 target-content binding)
Adopted: 2026-12-05
Precedence: Subordinate to [IRS-001](INDEPENDENT-REVIEW-STANDARD.md).

## Purpose

An authorizing independent review must bind the substantive content actually reviewed. Target ID alone is insufficient: a mutated decision or change that keeps the same identifier must invalidate any earlier approval of the prior content.

## Algorithm

- **Name:** Review Subject Digest (`RSD-001`)
- **Version:** `RSD-001-v1`
- **Hash:** SHA-256 over UTF-8 canonical JSON
- **Canonicalization:** recursively sort object keys; preserve array order only where the subject builder explicitly sorts arrays (identifiers, triggers, supports)

Implementation: `validation/review-subject-digest.mjs`.

## Included fields

### Decision subject

`decision_id`, `fund_id`, `dimension`, `result`, `rule_id`, `rule_version`, `sufficiency_result`, `decision_status`, `decided_at`, sorted `review_triggers`, and for each cited evidence: `evidence_id`, `source_id`, `admission_state`, `status`, sorted `supports`, `location`, `evidence_summary`, plus the linked source's identity/verification/`effective_date`/accession/document and preservation digests.

### Change subject

`event_id`, `fund_id`, `dimension`, `change_type`, previous/new values and decision IDs, `trigger`, sorted `review_triggers`, sorted `source_ids` with source subjects, and the full decision subjects of `previous_decision_id` / `new_decision_id` when present.

## Excluded fields

- The review record itself (avoids circular dependency).
- Workflow actor timestamps and other non-substantive process metadata not listed above.
- Presentation, export, and attestation wrappers.

## Validation rule

Every authorizing review (`approved` or `approved_with_limitations`) MUST carry `target_content_digest` equal to the recomputed RSD-001-v1 digest of its target. Mismatch means the approval is invalid for the current target content (stale revision / silent substitution).

## Invalidation conditions

An authorizing review is invalid when any of the following hold:

1. Target missing or wrong kind.
2. Digests unequal after substantive mutation of the target, its evidence, linked sources, or applicable rule version fields included above.
3. A later `changes_required` or `not_resolved` review on the same target has not itself been superseded by a subsequent valid authorizing review dated after that blocking review.
4. Reviewer appointment invalid on the review date, conflict present, disagreement recorded, missing limitations for `approved_with_limitations`, or other IRS-001 gate failures.
