# ETFCTA Decision Log

This log records sovereign product, standard, evidence, publication, and independence decisions—not routine implementation changes.

## DEC-ETFCTA-001 — Category intelligence positioning

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** A fund database would not preserve how category judgments formed.
- **Decision:** ETFCTA is a governed Managed Futures ETF Category Intelligence Source.
- **Rationale:** The defensible asset is category language plus verifiable classification memory.
- **Alternatives considered:** ETF directory; editorial site; performance comparison portal.
- **Consequences:** Every tool must read from the governed truth chain.
- **Affected files:** `governance/CATEGORY-INTELLIGENCE-CHARTER.md`, `index.html`
- **Evidence of implementation:** `f4e985e`, charter precedence and interface thesis.
- **Supersedes / superseded by:** None / None

## DEC-ETFCTA-002 — Structural Fingerprints are not scores

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** Filled visual intensity can imply quality or superiority.
- **Decision:** Fingerprints represent structure and knowledge state only.
- **Rationale:** Neutral state symbols preserve uncertainty without ranking funds.
- **Alternatives considered:** Radar chart; aggregate score; filled/empty quality blocks.
- **Consequences:** Scores and quality-like visual intensity are prohibited.
- **Affected files:** `spec/ECS-001-v0.1.0.md`, `index.html`, `assets/styles.css`
- **Evidence of implementation:** `52e6fca`, five-state vocabulary and UI.
- **Supersedes / superseded by:** None / None

## DEC-ETFCTA-003 — One governed truth chain

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** Tools can drift into independent, unauditable factual stores.
- **Decision:** All public output follows `Fund → Source → Evidence → Decision → Change`.
- **Rationale:** Separation preserves provenance, replaceability, and history.
- **Alternatives considered:** Monolithic fund JSON; tool-specific datasets.
- **Consequences:** Cross-record references and ownership are validator-enforced.
- **Affected files:** `schemas/`, `validation/registry-validator.mjs`
- **Evidence of implementation:** `52e6fca`, `c7bbde9`.
- **Supersedes / superseded by:** None / None

## DEC-ETFCTA-004 — Evidence admission precedes publication

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** Discovery or extraction alone does not establish truth.
- **Decision:** Knowledge crosses the ten-stage EAP-001 workflow before publication.
- **Rationale:** Candidates must not silently become evidence or decisions.
- **Alternatives considered:** Manual editorial approval without states; automatic filing ingestion.
- **Consequences:** Admission transitions are chronological and validator-enforced.
- **Affected files:** `protocol/EVIDENCE-ADMISSION-PROTOCOL.md`, `schemas/evidence.schema.json`
- **Evidence of implementation:** `f4e985e`, `c7bbde9`.
- **Supersedes / superseded by:** None / None

## DEC-ETFCTA-005 — Static-first, versioned publication

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** A founding registry does not require a live synchronization claim.
- **Decision:** Publish static, versioned human and machine-readable releases.
- **Rationale:** Reproducibility and auditability outrank false real-time appearance.
- **Alternatives considered:** “Latest Global Sync”; mutable API-first state.
- **Consequences:** Release date and per-record freshness replace synchronization claims.
- **Affected files:** `data/registry.json`, `governance/MACHINE-READABLE-PUBLICATION-POLICY.md`
- **Evidence of implementation:** `52e6fca`, `f4e985e`.
- **Supersedes / superseded by:** None / None

## DEC-ETFCTA-006 — No real fund before executable gate

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** Example data contained a risk of unsupported claims becoming seed truth.
- **Decision:** Keep the public registry empty until schemas, rules, sufficiency, review, and negative tests pass.
- **Rationale:** Coverage growth cannot precede evidence integrity.
- **Alternatives considered:** DBMF seed record; illustrative public fund entry.
- **Consequences:** Synthetic fixtures live only under `tests/fixtures/`.
- **Affected files:** `data/registry.json`, `tests/fixtures/canonical-valid.json`
- **Evidence of implementation:** `c7bbde9`; public counts remain zero.
- **Supersedes / superseded by:** None / None

## DEC-ETFCTA-007 — Sufficiency and review are derived

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** Manually asserted `pass` and arbitrary review dates could bypass governance.
- **Decision:** The validator derives sufficiency from active-rule requirements and computes review dates from named windows.
- **Rationale:** Decision status must be reproducible from admitted records.
- **Alternatives considered:** Reviewer-entered sufficiency; minimum “future date” check.
- **Consequences:** Declared and derived results must match exactly.
- **Affected files:** `protocol/rules.json`, `protocol/review-windows.json`, `validation/registry-validator.mjs`
- **Evidence of implementation:** `c7bbde9`, negative tests.
- **Supersedes / superseded by:** None / None

## DEC-ETFCTA-008 — Sprint 0C remains explicitly blocked

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** A passing synthetic chain proves mechanics, not production readiness.
- **Decision:** Fixture success does not authorize real-fund admission.
- **Rationale:** Publication also requires claims, roles, preservation, and release governance.
- **Alternatives considered:** Automatically unlock 0C after green tests.
- **Consequences:** `production_admission_authorized` remains `false` pending deliberate approval.
- **Affected files:** `protocol/release-gate.json`, `governance/RELEASE-AND-PUBLICATION-GOVERNANCE.md`
- **Evidence of implementation:** `c7bbde9` plus current release governance.
- **Supersedes / superseded by:** None / None

## DEC-ETFCTA-009 — Sprint 0B closed; canonical admission opened

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** The executable gate, active rules, derived sufficiency, review windows, decision roles, canonical fixture, and negative tests all pass.
- **Decision:** Close Sprint 0B and open Sprint 0C for one canonical real fund only: KMLM.
- **Rationale:** A single bounded admission is the smallest test of the complete real-world chain.
- **Alternatives considered:** Broader registry import; DBMF-first admission; remaining indefinitely on synthetic fixtures.
- **Consequences:** Research is limited to KMLM; production publication remains unauthorized until the complete real-fund gate passes.
- **Affected files:** `protocol/release-gate.json`, `data/registry.json`, future `sources/KMLM/`, `evidence/KMLM/`, and dossier route.
- **Evidence of implementation:** `9c57900`, green Sprint 0B gate and twelve negative tests.
- **Supersedes / superseded by:** Supersedes the operational block in DEC-ETFCTA-008 while retaining its rule that fixture success alone cannot authorize publication / None

## DEC-ETFCTA-010 — KMLM canonical fund admission

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** Sprint 0C required one end-to-end real-fund admission without expanding coverage.
- **Decision:** Admit and publish KMLM as ETFCTA's sole canonical real-fund record in release 0.3.0.
- **Rationale:** Five verified official sources, six admitted evidence records, and five rule-bound decisions pass the production gate; signal horizon remains explicitly not determinable from reviewed sources.
- **Alternatives considered:** Delay publication for a standalone index methodology; infer signal horizon from daily evaluation; add a second fund.
- **Consequences:** The public registry contains one fund, one dossier, one evidence trail, and no comparison, performance claim, score, or recommendation.
- **Affected files:** `data/registry.json`, `sources/KMLM/source-pack.json`, `funds/kmlm/`, `protocol/rules.json`, `protocol/release-gate.json`
- **Evidence of implementation:** Release 0.3.0 gate and negative test suite.
- **Supersedes / superseded by:** Completes the admission opened by DEC-ETFCTA-009 / None

## DEC-ETFCTA-011 — Sprint 0D adversarial DBMF admission

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** KMLM proved the clean index-based path; ECS next required a materially different active replication strategy.
- **Decision:** Admit DBMF independently as the second and final fund in release 0.4.0.
- **Rationale:** Primary documents support active managed-futures replication, broad long/short derivatives, and a commodity subsidiary while leaving index-tracking status explicitly undetermined.
- **Alternatives considered:** Treat DBMF as tracking the SG CTA Index; reduce implementation to swaps; add a comparison page or broader import.
- **Consequences:** Registry scope is exactly KMLM plus DBMF. Unsupported benchmark and implementation shortcuts are validator-prohibited.
- **Affected files:** `data/registry.json`, `sources/DBMF/`, `funds/dbmf/`, `protocol/rules.json`, `validation/registry-validator.mjs`
- **Evidence of implementation:** Release 0.4.0 gate and negative tests.
- **Supersedes / superseded by:** Completes Sprint 0D / None

## DEC-ETFCTA-012 — Publish the public reference surface

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** Two materially different fund admissions proved ECS generalization; isolated files were no longer an adequate discovery surface.
- **Decision:** Publish Sprint 1 as a static, indexable, agent-readable reference surface without expanding the fund registry.
- **Rationale:** Researchers need navigable methodology, reference language, per-fund data, and traceable structural comparison while the governed registry remains the sole factual authority.
- **Alternatives considered:** Add a third fund; broad programmatic SEO; performance comparison; migrate canonical data into many independently edited files.
- **Consequences:** The site exposes 17 governed routes, generated fund/release JSON, sitemap and metadata, and a broken-link gate. Comparison remains structural only.
- **Affected files:** `registry/`, `methodology/`, `classification-standard/`, `evidence-admission/`, `independence/`, `known-limitations/`, `reference/`, `compare/`, `data/funds/`, `data/releases/`, `route-manifest.json`
- **Evidence of implementation:** Green release validation, fourteen negative tests, and the 17-route broken-link gate.
- **Supersedes / superseded by:** Opens the public reference phase after DEC-ETFCTA-011 / None

## DEC-ETFCTA-013 — Public export boundary

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** Generated fund JSON inherited internal preservation locators from the canonical registry, exposing non-portable development paths.
- **Decision:** Publish source preservation through an explicit allowlisted projection and never copy internal preservation locators into public exports.
- **Rationale:** Public provenance must remain useful without leaking implementation-local details or implying that restricted temporary paths are publicly retrievable.
- **Alternatives considered:** Delete all preservation information; make the canonical registry public-only; retain local locators with warning text.
- **Consequences:** Public exports disclose status, SHA-256, access, retrievability, and nullable public locator. Recursive negative tests reject six internal path forms.
- **Affected files:** `schemas/public-export.schema.json`, `scripts/generate-public-data.mjs`, `validation/public-export-validator.mjs`, `scripts/check-public-exports.mjs`, `data/funds/`
- **Evidence of implementation:** Two valid public exports, six passing negative leak tests, and green release/link gates.
- **Supersedes / superseded by:** Closes the deployment blocker identified after DEC-ETFCTA-012 / None

## DEC-ETFCTA-014 — Initialize category memory without invented history

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** The registry had current decisions but no append-only event establishing how those states first entered public memory.
- **Decision:** Represent each first publication as `initial_admission`, with a null previous state and the admitted decision as the new state.
- **Rationale:** Initial admission is historically meaningful but must remain distinct from a claim that the fund or its disclosure changed on the admission date.
- **Alternatives considered:** Leave change history empty; classify admissions as evidence improvements; invent pre-admission states from historical inference.
- **Consequences:** Eleven admission events establish the baseline for future fund, disclosure, evidence, rule, and correction events. Public pages state that no post-admission change exists yet.
- **Affected files:** `data/registry.json`, `schemas/change.schema.json`, `spec/vocabularies.json`, `reference/ontology.json`, `changes/`, `review-calendar/`, `funds/*/changes/`, `data/changes.json`
- **Evidence of implementation:** Green append-only validation, negative admission-history test, public export boundary, and 21-route link gate.
- **Supersedes / superseded by:** Begins Sprint 2 category memory after DEC-ETFCTA-013 / None

## DEC-ETFCTA-015 — Correct memory initialization time semantics

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** Sequential minute values were generated to order the eleven initial-admission events and were not actual independent recording times.
- **Decision:** Use the actual memory-creation commit time `2026-07-18T14:55:35Z` for the full batch and order events with explicit sequence values.
- **Rationale:** `recorded_at` must represent real creation time; ordering belongs in sequence metadata.
- **Consequences:** Every baseline event declares retrospective initialization, batch `ETFCTA-MEMORY-INIT-20260718`, site release 1.1.0, and its decision-origin data release.
- **Affected files:** `data/registry.json`, `schemas/change.schema.json`, public change exports.
- **Evidence of implementation:** Commit timestamp for `64ec347` and green append-only validation.
- **Supersedes / superseded by:** Corrects generated time semantics in DEC-ETFCTA-014 / None

## DEC-ETFCTA-016 — Publish evidence intelligence without scoring

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** Users could trace individual evidence but lacked a consolidated view of coverage, freshness boundaries, and open gaps.
- **Decision:** Publish qualitative evidence states, methodology gaps, source proof boundaries, and a governed challenge route.
- **Rationale:** Evidence strength and absence must be operationally visible without collapsing heterogeneous states into a score.
- **Consequences:** Coverage uses complete, corroborated, unresolved, missing, not available, and not assessed states. External link recency and newer-version status remain explicitly unverified in Sprint 3.
- **Affected files:** `evidence-status/`, `methodology-gaps/`, `sources/`, `evidence-challenge/`, `data/evidence-status.json`, `data/methodology-gaps.json`
- **Evidence of implementation:** Public export boundary, evidence pages, machine exports, and challenge workflow.
- **Supersedes / superseded by:** Opens Sprint 3 after corrected category-memory initialization / None

## DEC-ETFCTA-017 — Establish the Governance Automation Layer

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** Expanding the reference corpus before its production controls are stable would multiply later review and migration risk.
- **Decision:** Establish GAL-001 as the mandatory, fail-closed control plane for all future public knowledge and deliver it through Sprints 4A–4D before Sprint 5 corpus expansion.
- **Rationale:** Knowledge quality must be produced by a governed system, not recovered through retrospective cleanup.
- **Consequences:** Nine ordered gates have stable IDs, owners, delivery sprints, checks, and measurable outputs. Planned controls cannot be reported as executed or passed.
- **Affected files:** `governance/GOVERNANCE_AUTOMATION_CHARTER.md`, `protocol/governance-automation.json`, `scripts/check-governance-contract.mjs`, `protocol/release-gate.json`
- **Evidence of implementation:** Executable contract check covering all nine layers and their declared metrics.
- **Supersedes / superseded by:** Opens Sprint 4A after DEC-ETFCTA-016 / None

## DEC-ETFCTA-018 — Enforce the first four GAL gates

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** GAL-001 defined controls and measurements but did not yet execute page-level governance or emit gate evidence.
- **Decision:** Enforce content governance, reference integrity, editorial governance, and technical quality for every admitted public route before publication.
- **Rationale:** Reference-corpus expansion remains unsafe until authored pages are evidence-linked, connected, bounded, and technically valid by construction.
- **Consequences:** All 25 routes require content manifests; four gate reports emit measurements and stable violations; 14 adversarial fixtures must fail; Sprint 5 remains blocked pending 4C and 4D.
- **Affected files:** `content/content-manifest.json`, `governance/*-STANDARD.md`, `validation/governance-gates.mjs`, `scripts/run-governance-gates.mjs`, `tests/governance-gate-suite.mjs`
- **Evidence of implementation:** Four passing GAL artifacts, zero gate violations, and all negative fixtures rejected.
- **Supersedes / superseded by:** Executes the Sprint 4B controls declared by DEC-ETFCTA-017 / None

## DEC-ETFCTA-019 — Enforce semantic consistency and ontology boundaries

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** Sprint 4B governed routes and classification-decision claims but did not prevent definition drift, arbitrary relations, stale derived counts, or generic-only limitations on deep pages.
- **Decision:** Enforce KCS-001 and OGS-001 through canonical term, claim, definition-lock, entity, and relationship registries before corpus expansion.
- **Rationale:** A growing corpus must reuse the same meanings and derive factual counts from governed data rather than trusted prose.
- **Consequences:** Published definitions match canonical text; changes require migrations; general claims are typed and recomputed; deep pages require specific limitations; relationship signatures and decision ownership are blocking controls.
- **Affected files:** `knowledge/`, `governance/KNOWLEDGE-CONSISTENCY-STANDARD.md`, `governance/ONTOLOGY-GOVERNANCE-STANDARD.md`, `validation/governance-gates.mjs`, `tests/semantic-gate-suite.mjs`
- **Evidence of implementation:** Six passing enforced GAL gates, eight rejected semantic fixtures, and a committed site 1.3.0 attestation.
- **Supersedes / superseded by:** Executes Sprint 4C under DEC-ETFCTA-017 / None

## DEC-ETFCTA-020 — Complete GAL with reproducible release attestation

- **Date:** 2026-07-18
- **Status:** Ratified
- **Context:** Six enforced gates protected content and meaning, but source reachability, supply-chain integrity, and release attestation still depended on manual execution.
- **Decision:** Enforce EVS-001, SSS-001, and RGS-001 and require `release:verify` as the only release path.
- **Rationale:** Corpus expansion requires evidence freshness, technical provenance, and a release claim cryptographically bound to one immutable content commit.
- **Consequences:** All nine GAL gates block release; external link states are measured; governed files and gate artifacts are hashed; site attestations reference a release-content commit and are stored in the immediately following attestation commit.
- **Affected files:** `governance/*STANDARD.md`, `security/`, `integrity/`, `scripts/release.mjs`, `scripts/check-external-links.mjs`, `tests/release-gate-suite.mjs`
- **Evidence of implementation:** Nine passing gate reports, 15 rejected 4D fixtures, integrity verification, and committed site 1.5.0 attestation.
- **Supersedes / superseded by:** Completes Sprints 4A–4D under DEC-ETFCTA-017 / None

## DEC-ETFCTA-021 — Manage the asset toward reference infrastructure under governed strategy

- **Date:** 2026-07-26
- **Status:** Ratified
- **Context:** The asset holds a complete governance and integrity spine but only two admitted funds, no income, a single operator, and no independent second review. A management mandate called for it to become a strategic, sovereign, reference-grade, trustworthy, and income-generating digital asset without weakening its credibility.
- **Decision:** Adopt a Strategic Asset Development Plan and a Value Capture and Monetization Standard (VCM-001), both subordinate to the Category Intelligence Charter; define the mandated properties as testable states with owning gates; and harden the reproducibility of the verification pipeline before any expansion or monetization.
- **Rationale:** Credibility is the asset's only real capital. "Sovereign" and "reference" are earned by traceability and adoption, not declared; income must be gated behind coverage and independence so it never trades long-run sovereignty for short-run cash. The green verification path must be reproducible off one machine before growth begins.
- **Consequences:** Monetization is blocked until Phase 3 (after coverage and independence gates); every revenue surface carries a classification firewall (VCM-R01); the external-link observation step is wired into `verify:all` and enforced in a SHA-pinned, least-privilege CI workflow; structured data and a responsible-disclosure policy are published; no data release or new public route is created by this increment.
- **Affected files:** `governance/STRATEGIC-ASSET-DEVELOPMENT-PLAN.md`, `governance/VALUE-CAPTURE-AND-MONETIZATION-STANDARD.md`, `.github/workflows/governance.yml`, `package.json`, `index.html`, `SECURITY.md`, `README.md`, `CHANGELOG.md`
- **Evidence of implementation:** All nine GAL gates green on a clean re-attested commit; `npm run verify:all` reproduces the release path; site release 1.5.0 re-attested with no data-release change.
- **Supersedes / superseded by:** Opens the asset-management phase after DEC-ETFCTA-020 / None

## DEC-ETFCTA-022 — Phase 1: deepen KMLM/DBMF, automate parity, disclose operator identity

- **Date:** 2026-07-26
- **Status:** Ratified
- **Context:** With the foundation hardened (DEC-ETFCTA-021), the two covered funds carried only shallow dossiers, human/JSON parity was unautomated, and the operator identity was undisclosed. Phase 1 of the Strategic Asset Development Plan calls for depth on existing coverage before any expansion.
- **Decision:** Deepen the KMLM and DBMF dossiers, trails, timelines, and structural comparison into fully evidence-linked reference objects with structured data; add and enforce a human/JSON parity gate; disclose Sohadot as owner, publisher, and independent operator with contact `agent@sohadot.com`; and publish a single-operator review model with mandatory independent-review triggers, without appointing a fictitious second reviewer.
- **Rationale:** Reference status is earned by traceable depth, not breadth; parity converts "no drift between prose and data" from a promise into an enforced gate; disclosing the operator and stating the single-operator concentration openly is more trustworthy than implying a larger team. Independent review is reserved for the situations where its cost is justified.
- **Consequences:** All KMLM/DBMF routes carry evidence-linked derivation and structured data; `scripts/check-parity.mjs` blocks `validate`, `verify:all`, and `release:verify` on any dossier/registry drift; the Independence policy, Transparency Register, Known Limitations, and RSK-008 reflect the disclosed operator and review model; site release is raised to 1.6.0 with data release unchanged at 0.4.0; no fund, performance, ranking, SEO, or monetization was added.
- **Affected files:** `funds/kmlm/`, `funds/dbmf/`, `compare/kmlm-vs-dbmf/index.html`, `independence/index.html`, `scripts/check-parity.mjs`, `package.json`, `scripts/release.mjs`, `governance/INDEPENDENCE-AND-SPONSORSHIP-POLICY.md`, `governance/TRANSPARENCY-AND-DISCLOSURE-REGISTER.md`, `governance/KNOWN_LIMITATIONS.md`, `governance/RISK_REGISTER.md`, `route-manifest.json`, `releases/site-1.6.0.md`
- **Evidence of implementation:** All nine GAL gates plus the parity gate green on a clean re-attested commit; `release:verify` regenerates the site 1.6.0 attestation; human/JSON parity passes for 2 funds, 11 decisions, and 13 evidence records.
- **Supersedes / superseded by:** Executes Phase 1 under DEC-ETFCTA-021 / None

## DEC-ETFCTA-023 — Bind the release attestation to governed content identity, not Git history

- **Date:** 2026-07-26
- **Status:** Ratified
- **Context:** Phase 1 verification revealed that every ordinary GitHub merge strategy (squash, rebase, merge-commit) rewrites or reshapes commit history, and the release attestation bound its validity to an exact commit SHA. As a result, PR #1's squash merge left `main` failing its own `release_governance` gate. A sovereign, reference-grade asset cannot depend on a maintainer remembering to fast-forward merge.
- **Decision:** Rebind the attestation to a governed content identity — a composite `governed_tree_sha256` over the public route HTML, the integrity manifest, the route manifest, the changelog, and the release archive, plus the integrity and release-manifest hashes. `RGS-R04` recomputes that identity at verification and requires an exact match; the commit SHA is retained only as `source_commit_sha` provenance. Remove the Git-topology (`HEAD^` / attestation-only-commit) detection entirely.
- **Rationale:** The attestation should prove what was verified — the governed bytes — not the shape of Git history. Content identity is invariant under any merge strategy that preserves content, and strictly detects any post-attestation change to governed content.
- **Consequences:** Squash, rebase, and merge-commit are all valid when governed content is byte-identical; any change to governed content (data via the integrity manifest, or HTML routes directly, or the release archive) after attestation fails `RGS-R04`; the fast-forward-only merge requirement is removed; PR #2 can be merged from GitHub with any strategy and `main` stays green. Negative and positive fixtures cover all three merge strategies plus attestation-only addition.
- **Affected files:** `validation/governance-gates.mjs`, `scripts/run-governance-gates.mjs`, `scripts/release.mjs`, `scripts/verify-release-attestation.mjs`, `tests/release-gate-suite.mjs`, `governance/RELEASE-GATE-STANDARD.md`, `releases/site-1.6.0.md`
- **Evidence of implementation:** Release-gate suite proves rejection of governed-content, integrity, release-archive, and missing-digest changes, and acceptance of rewritten-SHA, squash, merge-commit, and attestation-only scenarios; `release:verify` regenerates the content-bound site 1.6.0 attestation; all nine GAL gates plus parity green.
- **Supersedes / superseded by:** Hardens the release binding introduced by DEC-ETFCTA-020 / None

## DEC-ETFCTA-024 — Lift the two-fund lock into a general governed acceptance rule

- **Date:** 2026-07-26
- **Status:** Ratified
- **Context:** The Sprint 0D restriction hard-coded the registry to exactly KMLM and DBMF. Its purpose — proving the system generalizes only after two structurally different cases succeed — was satisfied. With a fully evidence-verified admission package for a third fund (CTA) available, keeping the lock would convert a quality guard into an artificial growth obstacle.
- **Decision:** Replace the fixed `KMLM + DBMF` check with a general per-fund acceptance rule and admit CTA as the third and only new fund in data release 0.5.0. The governing rule: "The two-fund restriction was a bounded generalization test, not a permanent coverage policy. From data release 0.5.0 onward, publication eligibility is determined by evidence admission and release governance, not by a fixed ticker allowlist."
- **Rationale:** Eligibility must be earned by evidence and release governance, not granted by a ticker allowlist, and denied by nothing arbitrary. A published fund must carry a verified legal identity, an accepted primary source, admitted evidence, active-rule decisions, at least one classified dimension, and a future review; declared unknowns remain first-class results.
- **Consequences:** `validation/registry-validator.mjs` enforces the general rule and unique tickers; public exports derive dynamically from the registry with no ticker lists; a coverage-admission negative/positive suite blocks a fund without a source pack, a candidate-only fund, a missing export, a ticker collision, and a dossier that drops a governed decision; CTA is admitted with an explicit signal-horizon unknown and no active-management claim; data release is 0.5.0 and site release 1.7.0; expansion beyond CTA is blocked until this change is merged and `main` passes `verify:all`.
- **Affected files:** `validation/registry-validator.mjs`, `scripts/check-public-exports.mjs`, `scripts/run-governance-gates.mjs`, `scripts/validate.mjs`, `tests/coverage-admission-suite.mjs`, `data/registry.json`, `route-manifest.json`, `sitemap.xml`, `llms.txt`, `content/content-manifest.json`, `knowledge/claim-registry.json`, `funds/cta/`, `registry/index.html`, `index.html`, `changes/index.html`, `methodology-gaps/index.html`
- **Evidence of implementation:** All nine GAL gates plus parity and the coverage-admission suite green; `release:verify` regenerates the site 1.7.0 attestation; the registry publishes three governed funds (KMLM, DBMF, CTA).
- **Supersedes / superseded by:** Generalizes the bounded admission constraint after DEC-ETFCTA-021 / None

## DEC-ETFCTA-025 — Establish an independent review capability without appointing a reviewer

- **Date:** 2026-07-26
- **Status:** Ratified
- **Context:** Coverage is dynamic and the technical governance is mature, but the largest remaining institutional risk is that the asset still depends on a single operator (`RSK-008`). Adding a fourth fund would increase coverage without addressing that weakness, and monetization must not begin on a single-operator base.
- **Decision:** Build an independent review capability — not a person. Publish the Independent Review Standard (IRS-001), Reviewer Qualification Profile, Conflict of Interest Disclosure, Second Review Checklist, Review Outcome Schema, and Reviewer Decision Boundary; and enforce a blocking `independent_review` release check that prevents publication of any review-triggering state without a valid, independent, approving review. Do not appoint a reviewer: the status stays `not_appointed` until a real, qualified person exists.
- **Rationale:** The stakes-based triggers (source conflict, material correction, ECS amendment, legal or regulatory sensitivity, issuer objection, paid classification report, commercial relationship) are exactly the states where single-operator judgment is least acceptable. Making independent review mandatory and auditable for them — and blocked by construction until obtained — converts a documented intention into an operational control, and is the step that moves ETFCTA from technically governed toward institutionally trustworthy.
- **Consequences:** The `independent_review` check is a required release check; review-triggering states cannot publish without a valid approving review in an empty-by-default register; a review may not be authored by the classifier, may not approve around a present conflict, and may not edit a classification directly; declared and auto-detected triggers both bind; a negative/positive suite proves the seven required failures and the valid-review pass. No reviewer is appointed, no classification changed, and no paid or sponsored surface was created. Site release rises to 1.8.0 with data release unchanged at 0.5.0.
- **Affected files:** `governance/INDEPENDENT-REVIEW-STANDARD.md`, `governance/REVIEWER-QUALIFICATION-PROFILE.md`, `governance/CONFLICT-OF-INTEREST-DISCLOSURE.md`, `governance/SECOND-REVIEW-CHECKLIST.md`, `governance/REVIEWER-DECISION-BOUNDARY.md`, `governance/REVIEW-OUTCOME-SCHEMA.json`, `governance/independent-review-register.json`, `validation/registry-validator.mjs`, `schemas/decision.schema.json`, `schemas/change.schema.json`, `protocol/release-gate.json`, `scripts/validate.mjs`, `scripts/integrity-manifest.mjs`, `tests/independent-review-suite.mjs`, `independence/index.html`
- **Evidence of implementation:** `independent_review` passes on the real registry (no triggers); the independent-review suite proves seven rejections and two acceptances; all nine GAL gates, parity, coverage-admission, and the new suite are green; `release:verify` regenerates the site 1.8.0 attestation.
- **Supersedes / superseded by:** Operationalizes the review-model triggers disclosed in DEC-ETFCTA-022 / None

## DEC-ETFCTA-026 — Phase 2C integrity alignment (DR-01–DR-04) and DBMF metadata correction

- **Date:** 2026-12-05
- **Status:** Ratified (owner-authorized remediation on `hardening/phase-2c-integrity-v1`)
- **Context:** Executive technical review of draft PR #5 accepted intermediate hardening and authorized narrowly scoped resolutions of DR-01–DR-04, restricted DR-05 investigation, preservation-verifier integrity fixes, and governance consistency to the seven IRS-001 triggers.
- **Decision:** (1) Any `agreement: disagree` is non-authorizing for both `approved` and `approved_with_limitations`; require substantive limitations for the latter; define supersession by later `changes_required`/`not_resolved`. (2) Mandate RSD-001 target-content digests for authorizing reviews. (3) Require human-verified appointment records with temporal validity. (4) Add `voluntary_assurance` as a distinct review purpose that cannot satisfy mandatory triggers. (5) Correct `SRC-DBMF-SEC-485BPOS-202606` `effective_date` from `2026-06-01` to `2026-04-30` as source-metadata only, preserving prior value in `metadata_corrections`. (6) Align Independence policy and public Independence surface to all seven mandatory triggers.
- **Rationale:** Credibility requires fail-closed review integrity, cryptographic subject binding, and honest preservation claims without inventing reviewers or rewriting classification outcomes.
- **Consequences:** Schemas, validator, governance docs, adversarial suites, and preservation tooling update on the hardening branch; no production reviewer appointed; no independent review recorded; classification results unchanged; CTA historical byte recovery remains blocked pending owner archive access.
- **Affected files:** `validation/independent-review-gate.mjs`, `validation/review-subject-digest.mjs`, `governance/REVIEW-OUTCOME-SCHEMA.json`, `governance/REVIEWER-APPOINTMENT-SCHEMA.json`, `governance/INDEPENDENT-REVIEW-STANDARD.md`, `governance/INDEPENDENCE-AND-SPONSORSHIP-POLICY.md`, `data/registry.json`, `scripts/verify-preservation.mjs`, related tests and public Independence surface
- **Evidence of implementation:** Branch commits on `hardening/phase-2c-integrity-v1` / draft PR #5
- **Supersedes / superseded by:** Amends operational detail of DEC-ETFCTA-025 without weakening its no-fabricated-reviewer boundary / None
