# ETFCTA Strategic Asset Development Plan

Status: governing reference (subordinate to the Category Intelligence Charter)
Adopted: 2026-07-26
Precedence: The [Category Intelligence Charter](CATEGORY-INTELLIGENCE-CHARTER.md) governs this plan. Where any ambition below appears to conflict with the Charter, the Charter wins and the ambition is deferred, not the Charter bent.

## Why this document exists

ETFCTA is being managed toward a single outcome: a **strategic, sovereign, reference-grade digital asset** that is trusted precisely because it refuses to say more than its evidence permits, and that earns durable income *without* renting out its credibility. This plan states the conceptual story, the contextual frame, the operating perspective, and the phased, gate-bound roadmap that turns that outcome from a claim into a governed process.

The plan is deliberately honest about the gap between ambition and current state. As of this writing the asset holds **two admitted funds (KMLM, DBMF), zero income, a single operator, and no independent second review.** Every "sovereign / deterministic / reference" property below is therefore described as *engineered-for*, with the concrete gate that converts it into *proven*.

## Part I — The conceptual story

Three sentences carry the whole thesis, and they are already the site's spine:

> The ETF wrapper made managed futures accessible. It did not make them understandable.
> Same label does not mean same exposure.
> A classification without evidence history is only an opinion.

The deeper story is about **the collapse of context**. When a strategy that once lived in a hedge-fund partnership — with its private methodology, its counterparties, its collateral, its signal horizon — is repackaged into a one-line ETF label, the *structure survives but the context is destroyed.* Two funds carrying the same "managed futures" label can differ in strategy family, market breadth, implementation route, and directional flexibility. The retail and advisor audience inherits the label and loses the map.

ETFCTA's role is not to rebuild the funds' secrets. It is to **reconstruct verifiable context**: to record, for each fund, exactly what the primary disclosures establish, exactly what they do *not* establish, and exactly when that judgment must be revisited. The asset's product is not "answers." It is **defensible memory** — a chain from `Fund → Source → Evidence → Decision → Change` that a skeptical professional can audit end to end.

That reframing is the intelligent perspective the asset is built on: **in a category drowning in performance marketing, the scarce and defensible position is structural truth with a paper trail.** Everyone else sells the answer. ETFCTA sells the *derivation*, and the derivation is what survives scrutiny, litigation, and time.

## Part II — The contextual frame

Four forces make this asset viable and time it well:

1. **Product proliferation.** Managed-futures and liquid-alternative ETFs are multiplying faster than any neutral party is classifying them by structure. Labels are diverging from exposures.
2. **Disclosure asymmetry.** The truth exists — in prospectuses, SAIs, 485BPOS filings, holdings files — but it is dispersed, mutable, and hard to preserve. Whoever preserves and derives it consistently owns a reference position.
3. **Machine consumption.** LLMs, screeners, and allocators increasingly ingest structured category data. A governed, machine-readable registry with stable IDs and citations is disproportionately valuable to them — and disproportionately hard to fake.
4. **Trust scarcity.** Issuer-sponsored "education" and performance listicles are abundant and cheap. Independent, evidence-bound, non-advisory classification is rare and expensive to produce. Rarity is the moat.

The asset is therefore positioned as **reference infrastructure**, not media. Media competes on volume and recency; infrastructure competes on being *cited, depended upon, and hard to replace.*

## Part III — The four mandated properties, defined as testable states

The management mandate names four properties. Each is defined here as a **testable state with an owning gate**, so "sovereign" and "deterministic" stop being adjectives and become audit outcomes.

### 1. Deterministic (حتمي)

*Definition:* Given the same admitted sources, the published classification is reproducible by rule, not by opinion; and the pipeline that proves it is reproducible by machine, not by a person remembering to run a step.

- **Engineered:** rule-based ECS classification; dependency-free validators; nine ordered GAL gates; cryptographic release attestation bound to one content commit.
- **Gap closed this increment:** the validation pipeline was *red by default* because the external-link observation step feeding the evidence gate (EVS-R04/R06) was not wired into any command or CI. Added `check:external-links` / `verify:all` scripts and a SHA-pinned, least-privilege CI workflow so the green path is reproducible off one machine.
- **Remaining gap → gate:** determinism of *coverage* (human/JSON parity, canonical-route parity) is not yet automated because too few dossiers exist. Owner gate: parity check, activated at Phase 2.

### 2. Reference (مرجعي)

*Definition:* External parties cite ETFCTA IDs and routes as the canonical structural description of a fund.

- **Engineered:** stable governed IDs (`ETFCTA-FUND-…`, `SRC-…`, `EVD-…`, `DEC-…`), canonical URLs, a machine-readable registry, `llms.txt`, structured data (Dataset/Organization JSON-LD added this increment).
- **Remaining gap → gate:** reference status is *earned by adoption*, not declared. Tracked as a lagging indicator (inbound citations, machine ingestion), never as a self-claim. No page may assert "authoritative"; authority is demonstrated by traceability.

### 3. Sovereign (سيادي)

*Definition:* No issuer, sponsor, or commercial counterparty can alter a classification outcome, buy rank, or buy admission.

- **Engineered:** the Charter's independence and commercial boundaries; disclosed-and-separated sponsorship; the five collapse risks; append-only change history.
- **Remaining gap → gate:** sovereignty is fragile under a **solo operator** (RSK-008). True independence requires a named operator identity, a public challenge-intake channel, and an independent second-review capacity. Owner gate: second-review trigger on the first production decision. These are governance-of-people steps the plan schedules but does not fabricate.

### 4. Trustworthy / honest (موثوق صادق)

*Definition:* Every published statement is either a preserved primary fact, a rule-derived inference explicitly labeled as such, or an explicit statement of non-disclosure — never inference dressed as fact.

- **Engineered:** the claims/inference boundary; knowledge-state labels (`derived_ecs`, `not_disclosed`, `not_determinable_…`); prohibited-language editorial gate; per-page limitations requirement.
- **Standing rule:** absence of disclosure never becomes absence of a feature; "not determinable" is a first-class, published result (as it already is for KMLM signal horizon and DBMF benchmark relationship).

## Part IV — Growth without collapse: SEO, links, and content

The mandate asks for strong SEO, strong internal linking, and ultra-high-quality deep content. The Charter simultaneously **prohibits** SEO landing-page spam, empty ticker pages, keyword variants, and comparisons without sufficient evidence. These are reconciled by one principle:

> **Every route must add a distinct, evidence-governed reference object or workflow.** SEO is a *consequence* of unique, cited, structurally-true reference objects — never a page type of its own.

Operating rules for the content/SEO program:

- **Depth over breadth.** One fully-derived, fully-cited dossier out-ranks and out-lasts fifty thin ticker pages, and it cannot be commoditized by a competitor scraping labels.
- **Internal links form a knowledge graph,** not a link farm: dossiers ↔ dimensions ↔ evidence ↔ sources ↔ changes ↔ glossary terms ↔ strategy families. The reference gate already enforces no-orphan routes and admitted-target links; expansion inherits that discipline.
- **Structured data on every reference route** (Dataset, Article/Report, BreadcrumbList, DefinedTerm) so machine consumers ingest the derivation, not just the prose. Started on the home route this increment.
- **Honest metadata.** Unique meta descriptions, accurate titles, canonical tags — no clickbait, no unqualified superlatives (the editorial gate blocks them by construction).

## Part V — Income with value maximization

Monetization is governed separately and gate-bound by the [Value Capture and Monetization Standard](VALUE-CAPTURE-AND-MONETIZATION-STANDARD.md). The strategic stance in one line:

> **Sell access, distribution, and depth — never outcomes, rank, or admission.** Revenue must increase the utility or reach of the reference asset without touching a single classification result.

Value is *maximized* not by extracting the most from the smallest audience, but by making the asset so depended-upon that access to it — machine-readable feeds, professional depth, licensed integration, disclosed sponsorship of *coverage capacity* — is worth paying for. The moat is credibility; monetization must spend from that account carefully and disclose every withdrawal. Monetization activation is **blocked until Phase 2 coverage and independence gates pass** — charging for a two-fund registry would trade long-run sovereignty for short-run cash, which the Charter's growth-collapse risk forbids.

## Part VI — Phased roadmap (gate-bound)

Each phase has an entry gate; no phase begins until the prior gate is green. This is the anti-growth-collapse control.

- **Phase 0 — Foundation hardening (this increment).** Fix the red-by-default pipeline; add reproducible CI; add structured data; publish this plan, the monetization standard, and a responsible-disclosure policy. *Exit gate:* all nine GAL gates green in CI on a clean re-attested commit.
- **Phase 1 — Depth on existing coverage.** Deepen KMLM and DBMF into fully-linked reference dossiers with structured data and a governed comparison object; expand the glossary/knowledge graph. No new funds yet. *Exit gate:* human/JSON parity check automated and green; every reference route non-orphan.
- **Phase 2 — Governed coverage expansion + independence.** Admit new funds only at the pace evidence quality allows; stand up the named-operator identity, public challenge channel, and second-review capacity. *Exit gate:* first production decision carries an independent second review (a valid `voluntary_assurance` review of a real production decision may contribute but does not alone complete the gate); challenge protocol is live; all seven IRS-001 mandatory triggers remain intact.
- **Phase 3 — Monetization activation.** Turn on the lowest-risk, highest-trust revenue surfaces first (machine-readable licensed feed, professional depth), each with disclosure and a classification-firewall. *Exit gate:* Value Capture Standard's per-surface gates pass; independence audit clean.
- **Phase 4 — Reference-infrastructure scale.** API, alerts, and integrations as governed workflows over the same truth chain; category-level intelligence products. *Exit gate:* sustained external citation/ingestion evidence; no independence violations on record.

## Part VII — What this plan will not do

To keep the asset honest, the following are explicitly out of bounds regardless of commercial pressure: fabricating funds, evidence, or coverage; inventing performance, ranking, or suitability claims; buying or selling classification outcomes; publishing thin SEO pages; expanding coverage faster than the evidence gate allows; or activating paid surfaces before the independence and coverage gates pass. Each of these maps to one of the Charter's five collapse risks, and the Charter has precedence.

## Review

This plan is reviewed at each phase-gate transition and at least annually. Progress is recorded as governed change and decision-log entries, never as unverified narrative.
