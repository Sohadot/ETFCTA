# Independent Review Standard

Standard ID: `IRS-001-v0.2.0`
Status: governing reference (subordinate to the Category Intelligence Charter)
Adopted: 2026-07-26
Amended: 2026-12-05 (Phase 2C integrity alignment; prior adopted text retained in history via Decision Log)
Precedence: The [Category Intelligence Charter](CATEGORY-INTELLIGENCE-CHARTER.md) and the [Independence and Sponsorship Policy](INDEPENDENCE-AND-SPONSORSHIP-POLICY.md) govern this standard.

## Purpose

ETFCTA operates under a disclosed single-operator review model. That concentration (`RSK-008`) is the asset's largest institutional risk. This standard defines a **capability**, not a person: the governed process, records, and blocking gate that make an independent second review *mandatory and auditable* for the states where the stakes justify it — before any income or wider expansion depends on them.

No independent reviewer is appointed. The reviewer appointment status is `not_appointed` and stays so until a real, qualified person exists (see the [Reviewer Qualification Profile](REVIEWER-QUALIFICATION-PROFILE.md) and [Reviewer Appointment Schema](REVIEWER-APPOINTMENT-SCHEMA.json)). ETFCTA does not invent a reviewer to imply capacity it does not have.

## States that require an independent second review

An independent review is **mandatory** for any of the following review-triggering states:

1. `source_conflict` — a conflict between admitted primary sources (auto-detected when a decision's sufficiency is `conflict`).
2. `material_correction` — a correction that changes a published decision (auto-detected from a `correction` change event).
3. `ecs_amendment` — a material amendment to the ECS standard or a governed rule (auto-detected from a `rule_changed` change event).
4. `legal_or_regulatory_sensitivity` — a legally or regulatorily sensitive claim (identity, trademark, or dispute exposure).
5. `issuer_objection` — a formal objection from an issuer.
6. `paid_classification_report` — a paid report tied to a classification.
7. `commercial_relationship` — sponsorship or a commercial relationship with a party inside the category.

Triggers 1–3 are derived from the data and cannot be hidden by omission. Triggers 4–7 are declared on the decision or change via `review_triggers`. Declaring any trigger, or matching an auto-detected one, makes the state unpublishable until a valid authorizing review exists that covers every applicable trigger.

## Voluntary independent assurance

`voluntary_assurance` is an explicit review purpose distinct from mandatory triggers. It may be recorded against a production decision or change that has **no** applicable mandatory trigger, for assurance or Phase 2 exit contribution, without inventing a mandatory trigger.

A voluntary review:

- requires the same appointment, human-verified identity, independence, conflict assessment, admitted evidence, [target-content binding](REVIEW-SUBJECT-DIGEST.md), scope, reasoning, verifiable approval, and outcome integrity as a mandatory review;
- MUST NOT declare mandatory triggers;
- MUST NOT satisfy, waive, or replace any applicable mandatory review obligation;
- MUST NOT be fulfilled by MR-001 pilot feedback, synthetic fixtures, or development-assistant output.

A valid voluntary review of a real production decision may contribute to the Phase 2 exit requirement for an independent review of a production decision. It does not independently satisfy the complete Phase 2 exit gate.

## The blocking gate

The `independent_review` check in `validation/registry-validator.mjs` (via `validation/independent-review-gate.mjs`, a required release check) blocks publication of any review-triggering state that lacks valid, independent, authorizing review coverage recorded in `governance/independent-review-register.json` and shaped by [`REVIEW-OUTCOME-SCHEMA.json`](REVIEW-OUTCOME-SCHEMA.json).

A review authorizes publication only when:

- `outcome` is `approved` or `approved_with_limitations`;
- `agreement` is not `disagree`;
- `approved_with_limitations` carries substantive nonempty limitations;
- the reviewer holds a human-verified appointment valid on the review date;
- the reviewer is independent of extractor/classifier/publisher roles on associated decisions;
- no conflict is present;
- scope, rationale, and admitted target-relevant evidence are recorded;
- `target_content_digest` matches the current [RSD-001](REVIEW-SUBJECT-DIGEST.md) subject digest;
- the approval has not been superseded by a later unresolved `changes_required` / `not_resolved` on the same target;
- when a prior blocking review exists on the same target, a later mandatory approval explicitly references that blocking review (`resolves_blocking_review_id`), covers at least its triggers and scope obligations, records nonempty `objection_dispositions`, binds the current subject digest, and is chronologically after the block; voluntary assurance never resolves a block;
- for mandatory reviews, every claimed trigger is an actual applicable governed condition, and all applicable triggers are covered.

Historical review records remain auditable. A superseded or stale approval does not authorize current publication, and retaining that historical record does not permanently prevent a later valid resolving review.

The gate is enforced by `npm run verify:all` and `release:verify`.

## What a review must record

Every review record carries: review purpose, reviewer identity, qualification basis, conflict presence and disclosure, scope reviewed, evidence reviewed, agreement, reasoning, limitations, date, target-content digest, and a signature or verifiable approval record — with one of the terminal outcomes `approved`, `approved_with_limitations`, `changes_required`, `not_resolved`, or `recused`. Only the first two authorize publication, and only when the integrity rules above hold. See the [Second Review Checklist](SECOND-REVIEW-CHECKLIST.md) and [Reviewer Decision Boundary](REVIEWER-DECISION-BOUNDARY.md).

## Boundary

This standard does not appoint a reviewer, change any current classification, or create any paid or sponsored surface. It makes the capability real in governance and code so that, the moment a qualified independent reviewer is appointed, triggered states can be reviewed and published under audit — and cannot be published otherwise.
