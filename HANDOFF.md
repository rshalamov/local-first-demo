# Independent technical review handoff

**7 December 2026 · LocalFirst Lab · final review corrections.** Independent static review approved the base architecture and implementation at `5e667e0`. The follow-up validates the text of both replicas before reporting a comparison result and requires successful IndexedDB transactions before scenario 02 confirms storage. Local verification passed 23 unit tests, 45 repeated browser executions and 15 E2E executions from a clean local clone. Exact scope and environment are in `docs/RESULTS.md`. Independent re-review accepted `3c13076f4d3c2732f0b4851c784de635a419a5c0`, and the owner approved its public release.

## Start here

Read [README.ru.md](README.ru.md), [architecture](docs/ARCHITECTURE.md), [actual results](docs/RESULTS.md), [claim register](docs/CLAIMS.md) and [inherited-work audit](docs/AUDIT.md). The public source is at [rshalamov/local-first-demo](https://github.com/rshalamov/local-first-demo).

Use Node 24 LTS. In a clean copy:

```sh
npm ci
npm run browsers
npm run check
npm run test:e2e
npm run experiment
```

For manual review, run `npm start` and open `http://127.0.0.1:4173`. Stop the manual process before E2E or screenshot capture. In PowerShell, use `.cmd` wrappers if needed; verify that `node` is Node.js rather than Microsoft HPC's utility.

## Required review questions

1. **Isolation and initialization:** confirm separate Y.Doc, database and socket per replica; verify shared binary seed instead of independent initial inserts. Inspect `shared/document.ts`, `src/replica.ts` and E2E 03.
2. **Real merging:** confirm only Yjs applies CRDT updates; orchestration reads both strings for comparison but never copies one client document directly into the other. Inspect the wire envelope and `Y.applyUpdate` call sites.
3. **Baseline naming:** confirm server-arrival whole-document replacement, deterministic A→B scenario delivery and no timestamp-LWW claims.
4. **Failure paths.** Scenario 02 closes the WebSocket listener while HTTP stays available. E2E 16 aborts a transaction during the scenario and verifies FAIL with editable in-memory text.
5. **Idempotence:** confirm replay reuses one exact binary payload and that E2E checks six identical frames, not three new local transactions.
6. **Editor/persistence:** inspect deletion/Unicode paths and origin filtering. Verify storage error remains visible; no false saved claim. Review selection/IME limitations of a minimal textarea adapter.
7. **Reset/cache:** verify old DB handles close before deletion, new rooms isolate stale state, and SW only caches static shell files. Test an updated build and the first-load requirement.
8. **Evidence and licenses:** compare README/slides/claims with recorded results. Check runtime MIT notices, development MPL tooling, additional NOTICE files and owner attribution. No scientific PDFs or inherited unlicensed archive are distributed.
9. **Publication:** inspect tracked files, Git status and remote. Confirm no secrets, build output, browsers or node_modules in the source archive. Approve an exact commit before any push.

## Files and entry points

| Area | Files |
|---|---|
| Acceptance | `AGENTS.md`, `PLAN.md` |
| Setup | `package.json`, `package-lock.json`, TypeScript/Vite/ESLint/Playwright configs, `.nvmrc`, `.github/workflows/ci.yml` |
| App | `index.html`, `src/main.ts`, `src/replica.ts`, `src/storage.ts`, `src/style.css`, `public/icon.svg` |
| CRDT / protocol | `shared/document.ts`, `shared/protocol.ts` |
| Server | `server/main.ts`, `server/sync.ts` |
| Reproduction scripts | `scripts/build-sw.mjs`, `experiment.ts`, `capture.mjs`, `licenses.mjs`, `record-evidence.mjs` |
| Tests | `tests/unit/document.test.ts`, `tests/e2e/lab.spec.ts` |
| Documentation | English/Russian README; `docs/ARCHITECTURE.md`, `AUDIT.md`, `DEMO.md`, `SOURCES.md`, `CLAIMS.md`, `RESULTS.md` |
| Talk | `public/talk.html`, `docs/TALK.md`, `docs/screenshots/` |
| License / evidence | `LICENSE`, `THIRD_PARTY_NOTICES.md`, `docs/DEPENDENCIES.json`, `docs/licenses/`, `docs/evidence/` |

## Accepted limitations, not hidden TODOs

One browser page contains both logical clients; server state is memory-only. Custom protocol is not y-websocket-compatible and uses full-state join/recovery. Plain textarea has no sophisticated collaborative cursor/IME/undo binding. IndexedDB can be evicted; no backup/export facility or power-loss guarantee. Shell offline support requires a successful first production load and cache retention. Local-only security model. No performance or scalability claims. Remote CI is configured, not run; independently validate Ubuntu after approved publication.

## Release boundary

The public history starts with the existing GitHub README placeholder and the reviewed source snapshot. It excludes the original local history with unredacted transcripts. The release ZIP contains the redacted evidence and excludes Git history and installed dependencies.
