# Conflict of Interest Disclosure

Standard ID: `COI-001-v0.1.0`
Status: governing reference
Adopted: 2026-07-26

## Purpose

To make conflict disclosure a mandatory, recorded, and auditable part of every independent review — never an implicit assumption of impartiality.

## What must be disclosed

Before a review authorizes anything, the reviewer must record, on the review, both:

- `conflict_present` — a boolean stating whether any conflict exists; and
- `conflict_disclosure` — an explicit statement. When no conflict exists, the disclosure must still be explicit (for example, `none`); silence is not a disclosure.

A conflict includes any employment, advisory, ownership, compensation, familial, or other relationship with an issuer, sponsor, index provider, or commercial counterparty of a fund under review, or any interest in the classification outcome.

## Effect on authorization

- If `conflict_present` is true, the reviewer **must recuse** (outcome `recused`) or return `changes_required` / `not_resolved`. A reviewer with a present conflict **cannot** authorize publication; the `independent_review` gate rejects an `approved` or `approved_with_limitations` outcome whenever `conflict_present` is true.
- A declared conflict without a disclosure statement fails the gate.
- The reviewer may never be the extractor, classifier, or publisher of the decision under review; the gate rejects a review whose reviewer identity equals the decision's classifier.

## Record

Every disclosure lives on the review record in `governance/independent-review-register.json` and is retained as part of the audit trail. Commercial relationships that create standing conflicts are additionally recorded in the [Transparency and Disclosure Register](TRANSPARENCY-AND-DISCLOSURE-REGISTER.md).
