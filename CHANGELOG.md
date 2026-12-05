# Changelog

## Phase 2C Integrity Closure Candidate — site release 1.8.1 — 2026-12-05

- Corrective candidate on `hardening/phase-2c-integrity-v1`: RSD-001-v2 subject binding, supersession semantics, preservation outcome honesty, seven-trigger alignment, DBMF metadata correction, and `voluntary_assurance`.
- Preserves the original published site 1.8.0 attestation and release identity. Does not appoint a reviewer, change classifications, admit evidence, merge, or deploy.

## Phase 2C — Independent Review Capability — site release 1.8.0 — 2026-07-26

- Established an independent review capability without appointing a reviewer: published the Independent Review Standard (IRS-001), Reviewer Qualification Profile, Conflict of Interest Disclosure, Second Review Checklist, Review Outcome Schema, and Reviewer Decision Boundary.
- Added a blocking `independent_review` release check that prevents publication of any review-triggering state (source conflict, material correction, ECS amendment, legal/regulatory sensitivity, issuer objection, paid classification report, commercial relationship) without a valid, independent, approving review recorded in an empty-by-default register.
- Added optional `review_triggers` to the decision and change schemas for declaring stakes-based triggers; auto-detected triggers (conflict, correction, rule change) cannot be hidden by omission.
- Added a negative/positive suite (`tests/independent-review-suite.mjs`) proving the seven required rejections and the valid-review acceptance; added the review schema and register to the integrity manifest.
- Updated the Risk Register (RSK-008), Transparency Register, Decision Log (DEC-ETFCTA-025), and the public Independence page. Raised site release to 1.8.0; data release unchanged at 0.5.0.
- Scope held: no reviewer appointed, no classification/ECS/fund change, no fourth fund, and no subscription, paid report, API, or sponsorship.

## Phase 2B — Third Governed Fund (CTA) and General Acceptance Rule — site release 1.7.0 — 2026-07-26

- Admitted the third governed fund, CTA (Simplify Managed Futures Strategy ETF), from its SEC summary prospectus (Form 497K) preserved by content hash: explicit trend following, multi-asset, direct futures with a wholly-owned Cayman commodity subsidiary, long/short, and an explicit signal-horizon unknown. Management mode is deliberately not classified because the reviewed source does not state active management explicitly.
- Lifted the two-fund lock into a general governed acceptance rule: a fund publishes only with a verified legal identity, an accepted primary source, admitted evidence, decisions derived from active ECS rules, at least one classified dimension, a future review, and a unique ticker. "The two-fund restriction was a bounded generalization test, not a permanent coverage policy. From data release 0.5.0 onward, publication eligibility is determined by evidence admission and release governance, not by a fixed ticker allowlist."
- Generalized the public-export and public-file gates to derive dynamically from `data/registry.json`, removing hand-maintained ticker lists in `check-public-exports` and `run-governance-gates`.
- Added a coverage-admission negative/positive suite (`tests/coverage-admission-suite.mjs`) rejecting a fund without a source pack, a candidate-only fund, a fund without a future review, a ticker collision, a missing public export, and a dossier that drops a governed decision — while accepting the multi-fund registry with no hard-coded count.
- Published the CTA dossier, evidence trail, and change timeline with structured data; updated the registry, home, changes, and methodology-gap surfaces and the governed count claims (three funds, sixteen initial admission events, four open gaps).
- Raised data release to 0.5.0 and site release to 1.7.0. Scope held: only CTA admitted; no performance, ranking, SEO, monetization, or new bilateral comparison object.

## Phase 1 — Dossier Depth, Parity, and Operator Identity — site release 1.6.0 — 2026-07-26

- Deepened the KMLM and DBMF dossiers and evidence trails into fully evidence-linked reference objects: each ECS decision now carries its rule, evidence records (including corroborating records), rule-derived reasoning, source locators, knowledge state, and explicit limits; trails publish every admitted evidence record.
- Added structured data (Dataset and BreadcrumbList JSON-LD) to all KMLM and DBMF routes and deepened the KMLM/DBMF structural comparison into shared-structure, divergence, different-unknowns, and evidence-coverage views.
- Added a human/JSON parity gate (`scripts/check-parity.mjs`) wired into `validate`, `verify:all`, and `release:verify`, guaranteeing the dossiers, trails, and timelines cannot drift from the canonical registry; closed the corresponding KNOWN_LIMITATIONS item.
- Disclosed the operator identity: Sohadot as owner, publisher, and independent operator (`agent@sohadot.com`), with a published single-operator review model and mandatory independent-review triggers; no fictitious second reviewer is created (status not appointed). Updated the Independence policy, Transparency Register, Known Limitations, and RSK-008.
- Strengthened the internal knowledge graph with cross-links among dossiers, trails, timelines, the comparison, and reference pages.
- Hardened the release protocol to be merge-strategy independent: the attestation now binds to a governed content identity (`governed_tree_sha256` over the public route HTML, integrity manifest, route manifest, changelog, and release archive, plus the integrity and release-manifest hashes) instead of a commit SHA, which is kept only as provenance. `RGS-R04` recomputes that identity and rejects any change to governed content after attestation; squash, rebase, and merge-commit are all accepted when governed content is byte-identical. Added negative and positive fixtures for all three merge strategies.
- Scope held: no new fund, no performance, ranking, SEO expansion, or monetization; no new public route; data release unchanged at 0.4.0.

## Asset Management — Strategic Direction and Pipeline Hardening — 2026-07-26

- Added the Strategic Asset Development Plan: the conceptual thesis, contextual frame, the four mandated properties (deterministic, reference, sovereign, trustworthy) defined as testable states with owning gates, and a gate-bound phased roadmap.
- Added the Value Capture and Monetization Standard (VCM-001): a classification firewall, permitted revenue surfaces each behind a coverage-and-independence gate, prohibited actions, and a Phase-3 activation gate.
- Fixed the red-by-default validation pipeline: the external-link observation step feeding the evidence gate (EVS-R04/R06) was not wired into any command; added `check:external-links` and `verify:all` scripts.
- Added a SHA-pinned, least-privilege GitHub Actions workflow that reproduces the release-verification path in CI, closing the SSS-R05 intent that had no committed workflow.
- Added structured data (Organization / WebSite / Dataset JSON-LD), robots, and Open Graph / Twitter metadata to the home route for machine-consumable reference positioning.
- Added a responsible-disclosure Security Policy routed to the public challenge protocol.
- No data release change (still 0.4.0) and no new public route; site release remains 1.5.0 and was re-attested to the new content commit.

## Sprint 4D — Evidence, Security, Release and Metrics — site release 1.5.0 — 2026-07-18

- Enforced evidence governance, security and supply-chain, and release governance to complete all nine GAL gates.
- Added live external-link observations with redirect, rate-limit, temporary-failure, dead, and reachable states; dead links block release.
- Added source-hash, verification, freshness, withdrawal, supersession, and primary-claim-source controls.
- Added secret, local-path, dependency, license, workflow pinning, shell review, and governed-file integrity controls while keeping commit signatures explicitly not measured.
- Added one-command release verification, immutable attestation generation, a site 1.5.0 release archive, and 15 release/security/evidence negative fixtures.

## Sprint 4C — Knowledge Consistency and Ontology Enforcement — 2026-07-18

- Enforced canonical definition, definition-lock, glossary alignment, claim derivation, page-specific limitation, entity, and relationship controls.
- Added five canonical published terms, two strategy entities, six allowed relation types, eight relationship instances, and four general derived claims.
- Added eight semantic negative fixtures covering conflicts, unknown terms, aliases, relations, migrations, derived counts, fund ownership, and generic-only limitations.
- Archived the site 1.3.0 GAL attestation with hashes for its four original gate artifacts.
- Restored unique meta descriptions to fund dossiers and trails and raised site release to 1.4.0 without changing data release 0.4.0.

## Sprint 4B — Executable Quality and Integrity Gates — 2026-07-18

- Enforced content governance, reference integrity, editorial governance, and technical quality under GAL-001.
- Added one governed content manifest covering all 25 public routes and four versioned implementation standards.
- Added auditable per-gate JSON artifacts with measurements and stable rule violations.
- Added 14 negative fixtures covering unsupported claims, quotation locators, review dates, route integrity, JSON-LD, recommendation language, accessibility structure, budgets, and external dependencies.
- Corrected dossier canonicals, sitemap coverage, and three orphan reference routes discovered by the new gates.

## Sprint 4A — Governance Automation Charter — 2026-07-18

- Ratified GAL-001 and the rule that no knowledge enters the corpus outside governance.
- Added a machine-readable contract for nine ordered gates and 32 non-scoring operational metrics.
- Added fail-closed contract validation while preserving honest `partial` and `planned` implementation states.

## Sprint 3 — Evidence Intelligence — 2026-07-18

- Corrected memory initialization timestamps to the actual creation commit time and added explicit batch, sequence, recording-mode, site-release, and decision-origin metadata.
- Published evidence coverage, source freshness boundaries, methodology gaps, source-type proof limits, and an evidence challenge route.
- Added public evidence-status and methodology-gap exports without aggregate scores.
- Added a structured GitHub evidence-challenge issue form governed by EAP-001.

## Sprint 2 — Category Memory — 2026-07-18

- Added eleven append-only `initial_admission` events covering the current KMLM and DBMF dimensions.
- Added public change-event and review-calendar exports derived from the canonical registry.
- Published the classification memory hub, per-fund timelines, and review calendar.
- Added one negative test preventing initial-admission events from claiming a prior published state.
- Added a live activity section while preserving zero post-admission changes and zero corrections.
- Separated site release 1.1.0 from data release 0.4.0.

## Public Export Boundary — 2026-07-18

- Added the versioned `ETFCTA-PUBLIC-EXPORT-001-v0.1.0` projection schema.
- Replaced internal preservation locators in public fund JSON with access, retrievability, and nullable public-locator fields.
- Added recursive leak detection and six negative tests for temporary paths, Windows paths, file URLs, restricted-local locators, localhost, and loopback addresses.
- Integrated public-data generation and export validation into the validation command.

## Public Reference Surface — 2026-07-18

- Added an indexable registry hub for the two governed funds.
- Published methodology, classification, evidence-admission, independence, and limitations routes.
- Published five bounded reference-language routes grounded in KMLM and DBMF decisions.
- Added the first structure-only comparison with an explicit non-superiority and non-suitability boundary.
- Added canonical metadata, Open Graph metadata, structured data, sitemap, robots policy, route manifest, and a broken-link gate.
- Added generated per-fund and release JSON surfaces while retaining `data/registry.json` as the single canonical source.

## 0.4.0 — 2026-07-18

- Admitted DBMF independently as the adversarial second-fund test.
- Added five verified official sources, seven admitted evidence records, six governed decisions, and an explicit unknown benchmark relationship.
- Added executable guards against unsupported SG CTA Index tracking and swap-only implementation claims.
- Published one DBMF dossier and one independent evidence trail; no comparison, performance analysis, chart, score, or third fund was added.

## 0.3.0 — 2026-07-18

- Admitted KMLM as the sole canonical real fund.
- Published five verified official sources, six admitted evidence records, five confirmed ECS decisions, and one explicit unknown state.
- Added the KMLM dossier and traceable source/evidence page.
- Added production rules for combined subsidiary implementation, long/short flexibility, and bounded signal-horizon non-disclosure.
- No performance commentary, comparison, score, recommendation, or second fund was added.

## [0.2.0] — Release candidate

- Adopted the Category Intelligence Charter and EAP-001.
- Added source preservation, admission history, ontology, glossary, and review governance.
- Added five narrow active ECS rules and named review windows.
- Added derived sufficiency, cross-record ownership checks, and executable release-gate reporting.
- Added a clearly synthetic canonical fixture and twelve negative tests.
- Added semantic commit-message validation.
- Added pre-0C operational governance, decision memory, risk, limitations, and release archives.
- Kept production admission disabled and the public registry empty.

## [0.1.0] — 2026-07-18

- Established ECS-001 v0.1.0 and the five-record truth chain.
- Added JSON Schemas, neutral Structural Fingerprint states, static registry metadata, and founding interface.
- Published an intentionally empty registry with zero real fund claims.
