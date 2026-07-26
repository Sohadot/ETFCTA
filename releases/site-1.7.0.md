# ETFCTA Site 1.7.0 — Third Fund Coverage and General Acceptance Rule

Release date: 26 July 2026. Data release: 0.5.0.

This site release publishes the third governed fund, CTA, and the general governed acceptance rule that replaced the bounded two-fund test. It is Phase 2B of the Strategic Asset Development Plan; only CTA is admitted.

What changed:

- Admitted CTA (Simplify Managed Futures Strategy ETF) with a full evidence-linked dossier, evidence trail, and change timeline, all carrying structured data (Dataset / BreadcrumbList JSON-LD) and cross-links into the knowledge graph. Every CTA classification is derived from its SEC summary prospectus and preserved by content hash; the signal horizon is held as an explicit unknown and management mode is deliberately not classified.
- Lifted the two-fund lock into a general governed acceptance rule and generalized the public-export gates to derive from the registry dynamically, with no hand-maintained ticker lists.
- Added a coverage-admission negative/positive test suite proving the rule stays strict (rejecting a fund without a source pack, a candidate-only fund, a missing export, a ticker collision, and a dossier that drops a governed decision) while scaling to any number of funds.
- Updated the registry, home, changes, and methodology-gap surfaces and the governed count claims (three funds, sixteen initial admission events, four open gaps) to match the registry.

What did not change: no fourth fund; no performance, ranking, suitability, or SEO expansion; no new bilateral comparison object; no ECS rule change. The attestation binds to the governed content identity (merge-strategy independent) introduced in site 1.6.0.
