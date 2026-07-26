# Security Policy

ETFCTA is a static, dependency-free reference asset. It runs no server, database, user accounts, payment surface, or telemetry, which keeps its runtime attack surface intentionally small. Security here means the **integrity of the classification memory** as much as conventional application security.

## Scope

In scope for a security report:

- Integrity or provenance weaknesses in the truth chain (`Fund → Source → Evidence → Decision → Change`), the integrity manifest, or the release attestation.
- Supply-chain concerns in the build, validation, or release scripts, or the CI workflow.
- Exposure of secret-like material, local paths, or internal preservation locators in public output (governed by `SSS-R01`).
- Ways to make a governance gate report `pass` while a controlled condition is actually violated.

Classification disputes (a fund you believe is misclassified) are **not** security issues — use the public challenge and appeals process below.

## Reporting

- **Security or integrity vulnerabilities:** open a GitHub security advisory on this repository, or email the operator at `agent@sohadot.com`, or file a minimal issue that describes the class of problem without publishing exploit detail against third-party sources. Do not include credentials, tokens, or private source bytes in a report.
- **Classification challenges and appeals:** follow the [Public Challenge and Appeals Protocol](governance/PUBLIC-CHALLENGE-AND-APPEALS-PROTOCOL.md) and the evidence-challenge issue template.

Please allow a reasonable window for triage before public disclosure. As a solo-operated project (see Risk Register `RSK-008`), response is best-effort; a named operator identity and formal intake channel are scheduled governance items, not yet live.

## What we commit to

- Governed files are hashed in `integrity/manifest.json`; releases are cryptographically attested to a single content commit.
- CI runs the nine governance gates, schema validation, and the test corpus on every change, with least-privilege permissions and SHA-pinned actions (`SSS-R05`).
- Commit-signature verification is currently an explicit, non-blocking `not_measured` metric and will be enforced when the environment supports it.
