# Recommended branch protection (not applied)

Sovereign authorization required before changing repository settings. Current observation: `main` has no GitHub branch protection ruleset.

Recommended `main` rules (draft):

1. Require pull request before merge; dismiss stale approvals on new commits.
2. Require status check `verify` from workflow `Governance & Integrity`.
3. Require linear history or allow merge commit only if attestation remains content-bound (already true under RGS-R04).
4. Restrict force-pushes and deletions.
5. Do not grant Actions `contents: write` beyond current `contents: read` for the governance workflow.

Do not enable these settings from this PR automation.
