# ETFCTA Site 1.6.0 — Phase 1: Dossier Depth, Parity, and Operator Identity

Release date: 26 July 2026. Data release remains 0.4.0.

This site release deepens the existing KMLM and DBMF reference surface without adding any fund, performance, ranking, or SEO expansion. It is Phase 1 of the Strategic Asset Development Plan and stays within the scope of the two covered funds.

What changed:

- The KMLM and DBMF dossiers and evidence trails were deepened into fully evidence-linked reference objects: every ECS decision is shown with its rule, evidence records (including corroborating records), rule-derived reasoning, source locators, knowledge state, and explicit limits. Trails now publish every admitted evidence record.
- Structured data (Dataset and BreadcrumbList JSON-LD) was added to all KMLM and DBMF routes and the structural comparison; the comparison object was deepened into shared-structure, divergence, different-unknowns, and evidence-coverage views.
- A human/JSON parity gate (`scripts/check-parity.mjs`) was added and wired into `validate`, `verify:all`, and `release:verify`. It guarantees the published dossiers, trails, and timelines cannot drift from the canonical registry, closing the prior KNOWN_LIMITATIONS item.
- The operator identity was disclosed: Sohadot as owner, publisher, and independent operator, contact `agent@sohadot.com`, with a published single-operator review model. No independent second reviewer is appointed; independent review is mandatory only on conflict, material correction, standard amendment, legally sensitive claims, or paid classification-related activity. RSK-008 is updated accordingly.
- The internal knowledge graph was strengthened with cross-links among dossiers, trails, timelines, the comparison, and the reference pages.

This release also hardens the release protocol so it no longer depends on Git history shape. The attestation now binds to a governed **content identity** — a composite digest over the public route HTML, the integrity manifest, the route manifest, the changelog, and the release archive, plus the integrity and release-manifest hashes — with the commit SHA kept only as provenance. `RGS-R04` recomputes that identity at verification and rejects any change to governed content after attestation. Squash, rebase, and merge-commit are all accepted when the governed content is byte-identical, which removes the earlier requirement to fast-forward merge. Negative and positive fixtures cover all three merge strategies.

What did not change: no new fund; no performance, ranking, or suitability content; no new public route; no monetization surface; no change to the classification data (data release 0.4.0) or any ECS rule. The attestation records the governed content identity, gate results, integrity and release-manifest hashes, versions, provenance commit, and external-link observation summary.
