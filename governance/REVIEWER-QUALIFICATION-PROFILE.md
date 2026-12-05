# Reviewer Qualification Profile

Standard ID: `RQP-001-v0.1.0`
Status: governing reference
Adopted: 2026-07-26
Appointment status: **not appointed** — no person holds this role; this profile defines what a person must satisfy before appointment.

## Purpose

To state, in advance and in public, the qualifications an independent reviewer must hold — so that appointment is a governed decision against a fixed bar, not an improvised convenience. The profile exists before any candidate does, which prevents fitting the bar to a person.

## Required qualifications

A candidate independent reviewer must demonstrate all of the following:

1. **Domain competence** — documented experience reading and interpreting managed-futures and derivatives fund disclosures (prospectuses, statements of additional information, SEC filings), sufficient to evaluate an ECS classification and its evidence.
2. **Methodological literacy** — the ability to apply and challenge a named, versioned ECS rule, and to distinguish a direct disclosure from a derived inference and from an explicit unknown.
3. **Independence** — no employment, advisory, ownership, or compensation relationship with an issuer, sponsor, or commercial counterparty of a fund under review, and no role as the extractor, classifier, or publisher of the decision being reviewed.
4. **Evidentiary discipline** — a record of reasoning from cited evidence and of stating limitations rather than overclaiming.
5. **Accountability** — willingness to attach a verifiable approval record (identity plus a signature or an equivalent auditable approval) to each review.

## Appointment

Appointment is recorded as a governed Decision Log entry and reflected in the Transparency Register, and as a machine-readable appointment record under [`REVIEWER-APPOINTMENT-SCHEMA.json`](REVIEWER-APPOINTMENT-SCHEMA.json) with:

- stable reviewer identity;
- appointment identifier;
- effective date and optional expiration;
- optional revocation date;
- qualification verification reference;
- conflict/recusal status;
- human identity verification status;
- verifiable appointment approval reference.

A reviewer name, string membership, or nonempty qualification statement is not proof of verified human identity. Only `identity_verification_status: human_verified` appointments may authorize reviews, and only when the review date falls within the appointment period and before any revocation. Historical reviews completed before a later revocation remain evaluable against the appointment state that existed on the review date; revocation ends authority to issue new reviews from that date forward.

Until appointment, the register's `reviewer_appointment_status` remains `not_appointed`, `appointments` stays empty, and no review record may claim a reviewer who does not exist.

## Standing conflicts

A reviewer who develops a conflict with a party in the category must recuse from the affected reviews (outcome `recused`) and disclose the conflict; a recused review cannot authorize publication. Recurring or unresolved conflicts trigger reconsideration of the appointment.
