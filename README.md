# LocalFirst Lab

[![CI](https://github.com/rshalamov/local-first-demo/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rshalamov/local-first-demo/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Русская версия](README.ru.md) · [Architecture](docs/ARCHITECTURE.md) · [Releases](https://github.com/rshalamov/local-first-demo/releases)

An interactive playground for exploring local-first web applications, offline editing and conflict resolution with CRDTs. Compare two independent logical replicas of a document using whole-document replacement and real Yjs updates.

![LocalFirst Lab v1.0.0](docs/screenshots/01-laboratory.png)

*Application screenshot from v1.0.0.*

## Features

- Compare server-arrival snapshot replacement with CRDT merging of concurrent edits.
- Disconnect individual replicas or stop and restart the actual WebSocket listener.
- Restore independent documents from IndexedDB after reloading the page.
- Replay identical CRDT updates and inspect idempotence.
- Inspect replica state, state vectors, storage status and network events.
- Reload the cached application shell offline after a successful first visit.

## Quick start

Requirements: **Node.js 24 LTS**, npm and Git. Internet access is needed to install dependencies; the running lab uses only local resources.

```sh
git clone https://github.com/rshalamov/local-first-demo.git
cd local-first-demo
npm ci
npm run build
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The HTTP server uses port 4173; the separately controllable WebSocket listener uses port 1234. Use the exact loopback host shown above. Stop the process with Ctrl+C.

On Windows, use `npm.cmd` and `npx.cmd` if PowerShell blocks script wrappers.

## Experiments

| Control | What to observe |
|---|---|
| **Перезапись → 01** | The later-arriving snapshot B overwrites the entire document; A's insertion is lost. |
| **Yjs CRDT → 01** | Both independent insertions and the shared initial line remain exactly once; replica texts agree. |
| **02** | Stop synchronization, edit both copies, wait for IndexedDB confirmation, then reload the same URL. Restart the listener and connect both replicas to merge the changes. |
| **03** after CRDT scenario 01 | Replay the same update three times per replica. Incoming counters increase without changing the text. |

The UI is in Russian. Editors also support free text input. See the [experiment guide](docs/DEMO.md) for detailed steps, expected outcomes and troubleshooting. Open [/talk.html](http://127.0.0.1:4173/talk.html) while the app is running for an illustrated technical guide.

## Architecture

```mermaid
flowchart LR
    A["Replica A / Y.Doc"] <--> S["WebSocket server"]
    B["Replica B / Y.Doc"] <--> S
    A <--> IA[("IndexedDB A")]
    B <--> IB[("IndexedDB B")]
```

TypeScript, Vite, Yjs, IndexedDB, native WebSocket and Node.js `ws`. A Service Worker caches the built application shell. Each replica has a separate document, database and socket; there is no hidden cross-replica transport.

The baseline replaces snapshots in server-arrival order, not by comparing timestamps. The custom protocol sends full Yjs state on reconnect and incremental updates during live editing; it is not compatible with `y-websocket`.

## Development and verification

```sh
npm run browsers
npm run check
npm run test:e2e
npm run experiment
```

Stop the manually started server before E2E; ports 4173 and 1234 must be free. CI covers Windows and Ubuntu, lint, type checking, production build, unit tests, Chromium E2E and the terminal CRDT experiment.

Use `npm run test:e2e:repeat` for repeated runs and `npm run screenshots` to capture the application. For development, run `npm run dev` alongside the built server; Service Worker caching is enabled only in the production build.

## Scope and limitations

Both logical replicas share one browser page, not two physical devices. The server stores data in memory and is intended for localhost only: no authentication, TLS or durable server database. Do not use the same replica identity in multiple tabs of one room.

IndexedDB can be evicted; a completed transaction is not a backup or a power-loss guarantee. Offline shell loading requires a successful first load and retained cache. CRDT convergence does not guarantee application-level intent resolution or business invariants.

## Documentation

- [Architecture](docs/ARCHITECTURE.md) and [experiment guide](docs/DEMO.md)
- [Technical FAQ](docs/FAQ.md)
- [Verification results](docs/RESULTS.md) and [claims mapped to evidence](docs/CLAIMS.md)
- [Primary sources](docs/SOURCES.md)
- [License](LICENSE) and [third-party notices](THIRD_PARTY_NOTICES.md)
