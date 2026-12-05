# Phase 2C — Sovereign decision requests

Status: design / recommendation only. No IRS-001, schema, Charter, or VCM-001 amendment is applied by this document.

## DR-01 — `disagree` + `approved_with_limitations` (P0-06)

**Ambiguity.** [Reviewer Decision Boundary](../governance/REVIEWER-DECISION-BOUNDARY.md) and the Second Review Checklist forbid `approved` + `disagree`. Neither text states whether `approved_with_limitations` + `disagree` may authorize publication. The current gate accepts that pairing.

**Recommended resolution.** Fail-closed: treat any `disagree` agreement as non-authorizing, regardless of outcome. Qualified dissent belongs in `changes_required` / `not_resolved`, or in `approved_with_limitations` only with `partial` agreement and explicit limitations.

**Alternatives.** (a) Permit `approved_with_limitations` + `disagree` when limitations enumerate the dissent; (b) require `partial` whenever limitations are present.

**Consequences.** Recommended path blocks publication on unresolved disagreement and needs a one-line gate + checklist update after approval. Existing production reviews: none recorded, so no historical rewrite.

## DR-02 — Target revision binding (P0-01)

**Gap.** Reviews bind by `target_kind` + `target_id` only. The outcome schema has no `target_content_digest` / `target_revision` field, so mutation-after-review cannot be machine-detected beyond append-only identity.

**Recommended resolution.** Add optional-then-required `target_content_digest` (SHA-256 over the governed target record) to `REVIEW-OUTCOME-SCHEMA.json`, and require digest equality for approving reviews.

**Alternatives.** Bind to `decided_at` / change `recorded_at` + sequence only (weaker).

**Consequences.** Schema + validator change; no production reviews to migrate.

## DR-03 — DBMF SEC effective-date metadata (P0-09)

**Finding.** Canonical `SRC-DBMF-SEC-485BPOS-202606` records `effective_date: 2026-06-01`. Official EDGAR index for accession `0001193125-26-196761` shows Filing Date and Effectiveness Date **2026-04-30**.

**Recommended resolution.** Metadata correction only: set `effective_date` to `2026-04-30` in canonical registry/source records; preserve `2026-06-01` in audit/change history via a `correction` change event or decision-log note. Keep stable `source_id` unless a separate identity review requires otherwise.

**Not in scope without approval.** Classification reassessment; generated-export-only edits; accession or locator changes.

**Downstream.** `data/registry.json`, `data/funds/dbmf.json`, `data/evidence-status.json`, and regenerated public exports after canonical correction.

## DR-04 — Voluntary independent review purpose (Phase 2 exit)

**Gap.** Phase 2 exit requires an independent review of a production decision. Current CTA disclosure work has not established a genuine mandatory IRS-001 trigger. IRS-001 defines seven mandatory triggers only; no voluntary purpose exists.

**Recommended resolution.** Add an explicit non-authorizing-by-default purpose `voluntary_assurance` that:
- preserves all seven mandatory triggers unchanged;
- still requires appointment, identity, independence, COI, evidence trail, and outcome integrity;
- cannot satisfy a mandatory trigger;
- cannot be fulfilled by MR-001 pilot feedback, synthetic tests, or development assistants (ChatGPT / Cursor / Dot / similar);
- is separately declareable for Phase 2 exit assurance without inventing a mandatory trigger.

**Alternatives.** Wait for a genuine mandatory trigger; or appoint a reviewer and apply voluntary process under Decision Log without schema change (weaker machine auditability).

**Consequences.** Requires owner approval before amending IRS-001 / outcome schema / Phase 2 exit text. This workstream does not amend those instruments.

## DR-05 — Historical CTA source bytes (P0-07)

**Finding.** Historical digest `3c97b198…089eff` for `SRC-CTA-497K-20251101` is not recoverable from authorized repository history or configured local archive roots. A later-retrieved digest `005e071f…0a260e` remains unresolved. The historical digest must not be overwritten.

**Recovery request to asset owner.** Locate the original reviewed bytes (or two independent archive copies) whose SHA-256 equals `3c97b1983f65041a80bf13d86b90a8e0dd26500c320531066da5f51eb4089eff`, place them under a restricted archive reachable via `ETFCTA_ARCHIVE_ROOT`, and record opaque `archive_reference` / `relative_path` entries in the preservation-copies manifest. Then re-run `npm run verify:preservation`.
