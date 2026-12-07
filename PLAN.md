# Plan and acceptance criteria

## 1. Audit and sources
- [x] Record inherited ZIP hash, scope, reusable concepts and justified replacements.
- [x] Verify primary papers, Yjs/MDN/tool documentation and exact dependency versions.

## 2. Implementation
- [x] Two independent replicas, common binary seed, plain-text editors, local transaction status, network controls, bounded event journal, state inspection and reset.
- [x] Server-arrival whole-document replacement loses a concurrent edit; real Yjs merges independent inserts.
- [x] One-click reproducible comparisons, explicit server stop/start, reconnection and repeated CRDT wire delivery.
- [x] Production Service Worker shell cache with a verified offline reload, or explicit unverified limitation.

## 3. Verification
- [x] Strict typecheck, lint, unit tests including permutations/deletion/idempotence, production build.
- [x] Browser tests: comparison, isolation, server outage, IndexedDB reload, recovery, duplicate messages, reset and offline shell.
- [x] No external demo requests; responsive UI and real screenshots inspected.
- [x] Clean clone npm ci/build/start/test; Windows executed, Linux covered by CI configuration (execution status explicit).

## 4. Handoff
- [x] English/Russian README, architecture diagrams, demo runbook, primary-source registry, claim-to-evidence map, actual results and license inventory.
- [x] 20–30 minute presentation materials and fallback demonstration.
- [x] Logical local commits, configured remote, clean Git status, no publication.

## 5. Final review corrections
- [x] Validate both replicas after delivery and show FAIL for an unexpected result.
- [x] Check transaction success separately from queue completion. Keep memory editing available.
- [x] Cover equal but incorrect texts and a transaction abort during scenario 02 with browser regressions.
- [x] Clarify the WebSocket/HTTP boundary and persisted state in the existing slide and docs.
- [x] Rerun the release checks, refresh screenshot evidence and redact local paths in packaged logs.
- [x] Verify offline reload after full Node shutdown and Service Worker cache replacement after a new build.

## Explicit release gates (outside the local implementation scope)
- [x] Independent static review of the base architecture and implementation (`5e667e0`).
- [x] Independent re-review and owner approval to publish `3c13076f4d3c2732f0b4851c784de635a419a5c0`.
- Review the Windows and Ubuntu results for the public commit in [GitHub Actions](https://github.com/rshalamov/local-first-demo/actions/workflows/ci.yml) before tagging a release.

Results and pending limitations are recorded in docs/RESULTS.md and HANDOFF.md; checkboxes are updated only after evidence exists.
