# Release Gate Standard

Standard ID: `RGS-001-v0.1.0`

A release is valid only through `npm run release:verify`. The command runs the GAL contract, data generation, schemas, nine ordered GAL gates, negative fixtures, export boundary, links, integrity verification, release completeness, and attestation generation/verification.

`RGS-R01` requires all nine gates to be enforced and passing. `RGS-R02` requires consistent site, data, GAL, schema, validator, term, claim, ontology, and standard versions. `RGS-R03` requires Changelog, Decision Log when sovereign meaning changes, release archive, route manifest, sitemap, llms.txt, exports, limitations, hashes, and attestation. `RGS-R04` rejects any change to governed content after attestation, verified against the attested content identity rather than Git history shape. `RGS-R05` prohibits attestation when any gate is failed or `not_run`.

## Content-bound attestation (merge-strategy independent)

The attestation binds to a **governed content identity**, not to a commit SHA. The `subject` records:

- `governed_tree_sha256` — a composite digest over the governed public surface (every admitted route's HTML), the integrity manifest (which transitively commits every governed data, knowledge, protocol, schema, and reference file), the route manifest, the changelog, and the release archive;
- `integrity_manifest_sha256` — the integrity manifest hash;
- `release_manifest_sha256` — the release archive hash.

At verification, `RGS-R04` recomputes these from the working tree and requires an exact match. The commit SHA is recorded as `source_commit_sha` for **provenance only** and is never a validity condition.

This makes the release gate independent of merge strategy: squash, rebase, and merge-commit all remain valid as long as the governed content is byte-identical, and any real change to governed content after attestation fails the gate. Because the governed digest excludes the attestation file itself, the attestation may be committed either alongside its content or in a following attestation-only commit; both verify. A governed-content change requires a fresh `release:verify`.
