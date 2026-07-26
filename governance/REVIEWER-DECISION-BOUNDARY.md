# Reviewer Decision Boundary

Standard ID: `RDB-001-v0.1.0`
Status: governing reference
Adopted: 2026-07-26

## Purpose

To bound what an independent reviewer may and may not do, so that independent review strengthens the truth chain without becoming a second, unaudited author of it.

## What a reviewer may do

- **Authorize** a review-triggering state for publication (`approved` or `approved_with_limitations`) when the classification is supported by its cited evidence and the review satisfies the checklist.
- **Withhold** publication by returning `changes_required` or `not_resolved`.
- **Recuse** (`recused`) when a conflict is present.
- **Record limitations** that qualify an authorization without overturning it.

## What a reviewer may not do

- **Edit a classification directly.** A reviewer does not rewrite a decision's result, evidence, or rule. A needed change flows back through the governed path — new or re-examined evidence, a new or revised decision, and an append-only change event — each with its own evidence trail. The `independent_review` gate treats an authorizing review that cites no reviewed evidence as invalid, and corrections still pass through the correction protocol.
- **Approve around a conflict.** A reviewer with a present conflict cannot authorize publication; the gate rejects it.
- **Review their own work.** A reviewer may not be the extractor, classifier, or publisher of the decision under review; the gate rejects a reviewer identity equal to the classifier.
- **Approve while disagreeing.** An `approved` outcome cannot coexist with a recorded `disagree`.
- **Substitute frequency or opinion for evidence.** The reviewer applies the same evidentiary discipline as the classifier: direct disclosure, derived inference, or explicit unknown — never inference presented as fact.

## Separation of duties

The reviewer's authority is to *gate* publication of triggered states, not to *produce* classifications. Production remains with the extractor and classifier; publication of a triggered state additionally requires the reviewer's valid authorization. This separation is what converts single-operator output into an independently-checked record where the stakes require it, without collapsing the two roles into one.
