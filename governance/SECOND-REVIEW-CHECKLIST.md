# Second Review Checklist

Standard ID: `SRC-CHK-001-v0.1.0`
Status: governing reference
Adopted: 2026-07-26

An independent reviewer completes this checklist for each review-triggering state. Every item maps to a field on the review record (`REVIEW-OUTCOME-SCHEMA.json`) and, where noted, to an enforced check in the `independent_review` gate.

## Before review

1. **Identity** — record `reviewer_identity`. *(Gate: must differ from the decision's classifier.)*
2. **Qualification basis** — record `qualification_basis` against the Reviewer Qualification Profile.
3. **Conflict** — record `conflict_present` and an explicit `conflict_disclosure`. *(Gate: a present conflict cannot authorize publication; a declared conflict needs a disclosure.)*

## During review

4. **Scope** — record `scope_reviewed`: exactly which decision or change and which dimensions were examined. *(Gate: required.)*
5. **Evidence** — record `evidence_reviewed`: the evidence identifiers actually examined. *(Gate: an approving review must cite a reviewed evidence trail.)*
6. **Triggers** — record `triggers`: the review-triggering conditions addressed.
7. **Agreement** — record `agreement` (`agree` / `partial` / `disagree`). *(Gate: an `approved` outcome cannot record `disagree`.)*
8. **Reasoning** — record `reasoning` from the cited evidence. *(Gate: required.)*
9. **Limitations** — record `limitations` left open by the review.

## Outcome

10. **Terminal outcome** — record one of: `approved`, `approved_with_limitations`, `changes_required`, `not_resolved`, `recused`. Only the first two authorize publication.
11. **Approval record** — record `approval_record`: a signature or verifiable approval bound to the reviewer and date.
12. **Date** — record `date`.

## After review

A state whose review returns `changes_required` or `not_resolved` stays unpublished until a subsequent valid approving review exists. A `recused` review never authorizes publication. The reviewer may not edit the classification directly; changes flow back through the normal evidence-and-decision path with their own evidence trail (see [Reviewer Decision Boundary](REVIEWER-DECISION-BOUNDARY.md)).
