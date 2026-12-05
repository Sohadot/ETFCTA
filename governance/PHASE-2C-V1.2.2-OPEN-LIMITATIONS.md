# Phase 2C V1.2.2 — Open Limitations (Separate Decisions Required)

Recorded: 2026-12-05  
Scope: residual governance ambiguities and lower-priority risks identified during the independent diagnostic audit and bounded engineering closure. These are **not** resolved by C-1/C-2/C-3 code fixes.

## Governance decisions still required

1. **Operational independence attestation method** — No approved positive method may set `operationalIndependenceProven=true`. Device identity, tmpfs/multi-mount layouts on one host, and declared failure-domain labels remain supporting evidence only. A separately governed method and evidence standard are required before archival readiness can become `ready`.

2. **Multi-block resolution packaging** — Engineering now permits ordered concurrent resolutions and requires complete coverage at authorization. Whether a single authorizing review may resolve multiple blocking reviews in one record, and how objection dispositions must map 1:1 to objections, remains a governance drafting decision.

3. **Historical digest retention UX** — Stale well-formed digests no longer fatal-fail the gate, but operators still need a disclosed convention for annotating superseded approvals in the public register once reviews exist.

4. **Archive failure-domain taxonomy** — Distinct domain labels are required but not yet governed by a controlled vocabulary or evidence standard for “operationally independent storage.”

## Explicitly out of scope for V1.2.2

- Appointment of a production reviewer or recording of production reviews
- Admission of newly recovered documents
- Changes to the 16 classification decisions, fund records, evidence records, or historical source digests
- CTA preservation digest reconciliation
- Publish/deploy of site 1.8.1; historical site 1.8.0 attestation remains authoritative for that release
- Phase 2C advance or monetization activation
