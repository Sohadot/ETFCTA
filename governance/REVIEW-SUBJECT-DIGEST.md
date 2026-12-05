# Review Subject Digest

Standard ID: `RSD-001-v2`
Status: governing reference (implements IRS-001 target-content binding)
Adopted: 2026-12-05
Amended: 2026-12-05 (v2 — bind reasoning, limitations, confidence, source locators, and full rule content)
Precedence: Subordinate to [IRS-001](INDEPENDENT-REVIEW-STANDARD.md).

## Purpose

An authorizing independent review must bind the substantive content actually reviewed. Target ID alone is insufficient: a mutated decision or change that keeps the same identifier must invalidate any earlier approval of the prior content.

## Algorithm

- **Name:** Review Subject Digest (`RSD-001`)
- **Version:** `RSD-001-v2`
- **Hash:** SHA-256 over UTF-8 canonical JSON
- **Canonicalization:** recursively sort object keys; preserve array order only where the subject builder explicitly sorts arrays

Implementation: `validation/review-subject-digest.mjs`.

## Included fields

### Decision subject

`decision_id`, `fund_id`, `dimension`, `result`, `rule_id`, `rule_version`, **full applicable rule content** (status, dimension, description, required evidence types, minimum sufficiency, result vocabulary, conflict behavior, review window), **`reasoning_summary`**, **`limitations`**, **`confidence`**, `sufficiency_result`, `decision_status`, `decided_at`, sorted `review_triggers`, and for each cited evidence: identity, admission, supports, location, summary, plus linked source **identity, authority, locator, accession, retrieval/effective dates, and digests**.

### Change subject

Change identity fields, sorted triggers/sources with full source subjects, and associated decision subjects (including rule content and reasoning fields above).

## Excluded fields

- The review record itself.
- Workflow actor timestamps and other non-substantive process metadata not listed above.
- Presentation, export, and attestation wrappers.

## Validation rule

Every authorizing review MUST carry `target_content_digest` equal to the recomputed RSD-001-v2 digest. Mismatch means the approval is invalid for current content.

## Invalidation conditions

An authorizing review is invalid when digests unequal after substantive mutation of bound fields; when superseded by a later unresolved blocking review on the same target; or when other IRS-001 gate failures apply. A later approval does not revive a superseded earlier approval; coverage must come from a new valid mandatory authorization.

Historical well-formed digests that no longer match the current subject remain auditable records and must not fatal-fail the gate by themselves; they simply cannot authorize the current revision. Missing or malformed digests remain fatal. Concurrent blocking reviews are resolved per explicit `resolves_blocking_review_id`; complete resolution of outstanding applicable blocks is required at authorization, not from each intermediate resolution.
