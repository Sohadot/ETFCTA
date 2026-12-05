# Reviewer Decision Boundary

Standard ID: `RDB-001-v0.2.0`
Status: governing reference
Adopted: 2026-07-26
Amended: 2026-12-05

## Purpose

To bound what an independent reviewer may and may not do, so that independent review strengthens the truth chain without becoming a second, unaudited author of it.

## What a reviewer may do

- **Authorize** a review-triggering state for publication (`approved` or `approved_with_limitations`) when the classification is supported by its cited evidence and the review satisfies the checklist and target-content binding.
- **Withhold** publication by returning `changes_required` or `not_resolved`.
- **Recuse** (`recused`) when a conflict is present.
- **Record limitations** that qualify an authorization without overturning it (`approved_with_limitations` requires substantive nonempty limitations).
- **Record voluntary assurance** (`review_purpose: voluntary_assurance`) on a non-triggered production decision without inventing a mandatory trigger. Voluntary assurance cannot waive a mandatory obligation.

## What a reviewer may not do

- **Edit a classification directly.** A reviewer does not rewrite a decision's result, evidence, or rule. A needed change flows back through the governed path — new or re-examined evidence, a new or revised decision, and an append-only change event — each with its own evidence trail. The `independent_review` gate treats an authorizing review that cites no reviewed evidence as invalid, and corrections still pass through the correction protocol.
- **Approve around a conflict.** A reviewer with a present conflict cannot authorize publication; the gate rejects it.
- **Review their own work.** A reviewer may not be the extractor, classifier, or publisher of the decision under review (including decisions associated with a change-target review); the gate rejects those identities.
- **Authorize while disagreeing.** Any authorizing outcome (`approved` or `approved_with_limitations`) cannot coexist with recorded `disagree`. Disagreement remains an auditable record via `changes_required`, `not_resolved`, or a non-authorizing review.
- **Bypass a later objection with an older approval.** A later `changes_required` or `not_resolved` on the same target supersedes earlier authorizing reviews until a subsequent valid authorizing review restores coverage.
- **Authorize a mutated subject.** An approval whose `target_content_digest` no longer matches the current subject is invalid.
- **Substitute frequency or opinion for evidence.** The reviewer applies the same evidentiary discipline as the classifier: direct disclosure, derived inference, or explicit unknown — never inference presented as fact.

## Separation of duties

The reviewer's authority is to *gate* publication of triggered states, not to *produce* classifications. Production remains with the extractor and classifier; publication of a triggered state additionally requires the reviewer's valid authorization. This separation is what converts single-operator output into an independently-checked record where the stakes require it, without collapsing the two roles into one.
