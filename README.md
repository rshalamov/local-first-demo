# LocalFirst Lab

[![Verify LocalFirst Lab](https://github.com/rshalamov/local-first-demo/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rshalamov/local-first-demo/actions/workflows/ci.yml)

[Русская версия](README.ru.md) · [Demo runbook](docs/DEMO.md) · [Architecture](docs/ARCHITECTURE.md) · [Review handoff](HANDOFF.md)

An interactive laboratory for a 20–30 minute university talk on **local-first web applications, synchronization and conflict resolution with CRDTs**, prepared for 8 December 2026. Two independent client replicas demonstrate whole-document replacement versus real Yjs merging, local persistence, outages and duplicate delivery.

LocalFirst Lab is an independently reviewed educational project licensed under MIT. Source and release downloads are available on GitHub. [Repository](https://github.com/rshalamov/local-first-demo) · [Releases](https://github.com/rshalamov/local-first-demo/releases) · [License](LICENSE)

![Running LocalFirst Lab](docs/screenshots/01-laboratory.png)

## Run

Use **Node.js 24 LTS**, npm and Git. Versions are pinned in `package-lock.json`. Internet access is needed for the initial dependency/browser installation, not for the demonstration.

```sh
git clone https://github.com/rshalamov/local-first-demo.git
cd local-first-demo
npm ci
npm run build
npm start
```

Open **http://127.0.0.1:4173**. One Node process serves the built application on port 4173 and runs an independently stoppable WebSocket listener on port 1234. Keep that terminal open; Ctrl+C stops it. Use the exact host `127.0.0.1`, which is included in the demo's origin allowlist.

Windows PowerShell: use `npm.cmd` / `npx.cmd` if execution policy blocks the `.ps1` wrappers. Check `node --version`; Microsoft HPC Pack also has an unrelated `node.exe`. If it shadows Node.js, place your Node.js installation first in PATH. Do not run this project with the HPC utility or Node 25, which Vitest 5 does not support.

## Experiments

1. Select **Перезапись** and click **01**. Both replicas independently prepend a line while disconnected. A's snapshot arrives first, B's second. B replaces the entire text and A's insertion is lost.
2. Select **Yjs CRDT** and click **01**. The same independent inserts are merged by Yjs. Both survive. Their relative order may vary across runs; both replicas agree within a run.
3. Click **02**. The WebSocket listener closes and terminates its sockets. The HTTP server stays available. Reload the same URL after both replicas show **✓ В IndexedDB**. Both copies restore, initially disconnected. If a write fails, the scenario shows FAIL and the edits remain available in memory.
4. Click the server control to start the listener; connect A and B. Full Yjs state on reconnect recovers missed changes, then incremental updates carry live edits.
5. After CRDT scenario 01, click **03**. The server delivers the exact same saved update three more times to each client. The received counters increase; the text stays unchanged.

Editors support free plain-text input, insertion and deletion. State inspection shows each database name, Yjs state vector, encoded-state size and server acknowledgements. The event journal is bounded to 160 rows. Reset deletes both modes' databases in the current room and assigns a fresh room, isolating the old server history. Switching modes retains separate mode-specific data.

## Verify

```sh
npm run browsers
npm run check
npm run test:e2e
npm run experiment
```

`check` runs lint, strict typecheck, unit tests and the production build. E2E starts and stops its own production server, so ports 4173 and 1234 must be free. `npm run test:e2e:repeat` repeats the browser suite three times. For Windows and Ubuntu job status, see [GitHub Actions](https://github.com/rshalamov/local-first-demo/actions/workflows/ci.yml). The [review results](docs/RESULTS.md) record the local checks that preceded publication.

`npm run screenshots` starts its own server and captures the real application. `npm run licenses` regenerates lockfile metadata and installed license texts. `npm run dev` optionally serves the frontend on port 5173 while `npm start` provides the API/WebSocket; Service Worker caching is enabled only in the built production app.

## Design and boundaries

- TypeScript, Vite, Yjs, IndexedDB, native browser WebSocket and Node `ws`; no framework, Docker, CDN, account or external service.
- Separate `Y.Doc`, database and socket per replica. No BroadcastChannel, shared document store or direct A-to-B data transport. Both live on one page, so they share a browser process and failure domain.
- All documents receive the same binary seed history. The baseline uses server-arrival order, **not timestamp-based LWW**.
- The tiny teaching protocol wraps real Yjs binary updates in JSON byte arrays. It is not the standard `y-websocket` protocol and sends full state on reconnect rather than an optimized state-vector handshake.
- The server stores rooms only in memory. IndexedDB is not a backup and can be evicted. The saved badge reports completed transactions, not power-loss durability. Connection/ACK badges are not acknowledgements from every peer or durable server commits.
- Production Service Worker precaches the shell after a successful first load on localhost. A fully offline reload is tested in Chromium. A cold first visit without the HTTP server, deleted caches, private-mode restrictions or an unsupported browser cannot be promised.
- Local loopback demo only: no user authentication, TLS, durable server database, rich-text/selection binding, production security hardening or performance/scalability claims. Do not run different tabs as the same replica identity in the same room.

## Materials and evidence

- [Architecture and sequence diagrams](docs/ARCHITECTURE.md)
- [Demonstration and recovery instructions](docs/DEMO.md)
- [Verified primary sources](docs/SOURCES.md) and [claim-to-evidence register](docs/CLAIMS.md)
- [Inherited-work audit](docs/AUDIT.md), [actual test results](docs/RESULTS.md), [license review](THIRD_PARTY_NOTICES.md)
- [Speaker notes and 25-minute timing](docs/TALK.md); open `/talk.html` for a self-contained 13-slide deck (arrow keys, F for fullscreen, P for print)
- [Independent review handoff](HANDOFF.md), [acceptance plan](PLAN.md), [contributor requirements](AGENTS.md)

The project is MIT-licensed; dependencies retain their own licenses. Papers are referenced, not redistributed.
