# ETFCTA Site 1.8.0 — Independent Review Capability

Release date: 26 July 2026. Data release remains 0.5.0.

This site release establishes an independent review capability — a governed process, records, and blocking gate — without appointing a reviewer and without changing any current classification. It is Phase 2C of the Strategic Asset Development Plan, targeting the largest remaining institutional risk: single-operator review concentration (`RSK-008`).

What changed:

- Published the Independent Review Standard (IRS-001) and its supporting standards: Reviewer Qualification Profile, Conflict of Interest Disclosure, Second Review Checklist, Review Outcome Schema, and Reviewer Decision Boundary.
- Added a blocking `independent_review` release check: a review-triggering state cannot publish without a valid, independent, approving review recorded in an empty-by-default register and shaped by the review outcome schema. Triggers are source conflict, material correction, and ECS amendment (auto-detected from data), and legal or regulatory sensitivity, issuer objection, paid classification report, and commercial relationship (declared via `review_triggers`).
- Added a negative/positive test suite proving the seven required failures — a triggered state with no review, a reviewer who is the classifier, an undisclosed conflict, an authorization without a reviewed evidence trail, a review with no scope or rationale, an approval despite an unresolved conflict, and a recused reviewer that still authorized — and the valid-review pass.
- Updated the Risk Register, Transparency Register, Decision Log (DEC-ETFCTA-025), and the public Independence page; added the review schema and register to the integrity manifest.

What did not change: no reviewer is appointed (status `not_appointed`); no classification, ECS rule, fund, or data release changed; no fourth fund, subscription, paid report, API, or sponsorship was created. The attestation remains merge-strategy independent (content-bound identity from site 1.6.0).
