# Second Review Checklist

Standard ID: `SRC-CHK-001-v0.2.0`
Status: governing reference
Adopted: 2026-07-26
Amended: 2026-12-05

An independent reviewer completes this checklist for each review. Every item maps to a field on the review record (`REVIEW-OUTCOME-SCHEMA.json`) and, where noted, to an enforced check in the `independent_review` gate.

## Before review

1. **Purpose** — record `review_purpose` (`mandatory` or `voluntary_assurance`). *(Gate: voluntary reviews cannot declare or satisfy mandatory triggers.)*
2. **Identity** — record `reviewer_identity` against a human-verified appointment valid on the review date. *(Gate: appointment period, identity_verification_status, and independence from extractor/classifier/publisher.)*
3. **Qualification basis** — record `qualification_basis` against the Reviewer Qualification Profile. *(Machine checks non-emptiness; substantive competence is human-verified.)*
4. **Conflict** — record `conflict_present` and an explicit `conflict_disclosure`. *(Gate: a present conflict cannot authorize publication; a declared conflict needs a disclosure.)*

## During review

5. **Scope** — record `scope_reviewed`: exactly which decision or change and which dimensions were examined. *(Gate: required.)*
6. **Evidence** — record `evidence_reviewed`: the evidence identifiers actually examined. *(Gate: authorizing reviews require admitted, target-associated evidence.)*
7. **Triggers** — for mandatory reviews, record `triggers` that are actual applicable governed conditions; for voluntary assurance, use an empty trigger list.
8. **Subject digest** — compute and record `target_content_digest` under RSD-001-v1. *(Gate: must match the current subject.)*
9. **Agreement** — record `agreement` (`agree` / `partial` / `disagree`). *(Gate: any `disagree` is non-authorizing.)*
10. **Reasoning** — record `reasoning` from the cited evidence. *(Gate: required.)*
11. **Limitations** — record `limitations`. *(Gate: `approved_with_limitations` requires substantive nonempty limitations.)*

## Outcome

12. **Terminal outcome** — record one of: `approved`, `approved_with_limitations`, `changes_required`, `not_resolved`, `recused`. Only the first two authorize publication when integrity rules hold.
13. **Approval record** — record `approval_record`: a signature or verifiable approval bound to the reviewer and date.
14. **Date** — record `date` within the appointment validity period.

## After review

A state whose review returns `changes_required` or `not_resolved` stays unpublished until a subsequent valid authorizing review exists dated after that blocking outcome. A `recused` review never authorizes publication. The reviewer may not edit the classification directly; changes flow back through the normal evidence-and-decision path with their own evidence trail (see [Reviewer Decision Boundary](REVIEWER-DECISION-BOUNDARY.md)).
