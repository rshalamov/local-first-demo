# Architecture

## Scope

The lab models two logical clients on one page. They share UI rendering and experiment orchestration but never share a mutable document, persistence database or connection. The UI can inspect both replicas for comparison. Document exchange occurs only through the WebSocket server. This is a controlled laboratory, not process isolation or a production collaborative editor.

```mermaid
flowchart LR
  subgraph Browser[Browser page — shared UI process]
    EA[Editor A] --> YA[Y.Doc A / plain snapshot A]
    EB[Editor B] --> YB[Y.Doc B / plain snapshot B]
    YA --> IA[(IndexedDB A)]
    YB --> IB[(IndexedDB B)]
    YA <--> WA[WebSocket A]
    YB <--> WB[WebSocket B]
    SW[Service Worker] --> CACHE[(Shell cache only)]
  end
  WA <--> SYNC[127.0.0.1:1234 — sync listener]
  WB <--> SYNC
  SYNC --> ROOM[Room: Y.Doc or whole-document snapshot]
  UI[Server control] --> HTTP[127.0.0.1:4173 — static HTTP + control API]
  HTTP -. start / stop listener .-> SYNC
```

There is no BroadcastChannel, `storage` event listener, or shared document object store. The room name in the URL is an experiment namespace. Database names include room, mode and replica ID. Modes use different server-room keys and databases. On reload clients deliberately start disconnected. Two tabs with the same room and replica ID would address the same logical local database; this unsupported arrangement is excluded from the demo.

## Files and responsibilities

| File | Responsibility |
|---|---|
| `shared/document.ts` | Exact shared seed history, Y.Doc factory, minimal prefix/suffix textarea edit |
| `shared/protocol.ts` | Wire types, size limits and runtime envelope validation |
| `src/replica.ts` | One replica: document, persistence status, network lifecycle and counters |
| `src/storage.ts` | One IndexedDB per replica; resolve writes on transaction completion |
| `src/main.ts` | UI, orchestration, event journal, comparison and reset |
| `server/sync.ts` | Rooms, whole-document baseline, Yjs apply/broadcast, exact replay |
| `server/main.ts` | Loopback static server and serialized listener control |
| `scripts/build-sw.mjs` | Content-versioned precache generated from built files |
| `tests/unit/`, `tests/e2e/` | Semantic checks and browser experiments |

## Common initialization

One temporary Y.Doc with a fixed **seed author ID 1** inserts `План проекта\n` once. The exported `SEED_UPDATE` is applied to every new client/server document. Each live document retains its own randomly assigned Yjs client ID for later operations. Re-inserting identical visible text independently would create different items and duplicate the initial content during merging. The fixed ID is reserved for the immutable seed only, never for two live writers.

## CRDT transport

The wire protocol is intentionally small and not compatible with `y-websocket`. `update.data` contains the bytes of a genuine Yjs update represented as a JSON number array; this encoding is verbose but inspectable. Local `Y.Text` transactions yield incremental updates. Updates received with origin `network` are persisted and rendered but never echoed back as new local operations.

```mermaid
sequenceDiagram
  participant A as Replica A
  participant IDB as IndexedDB A
  participant S as Sync listener
  participant B as Replica B
  A->>A: Edit Y.Text (synchronous local transaction)
  par Local persistence
    A->>IDB: Put full binary Yjs state
    IDB-->>A: Transaction complete → saved badge
  and Network when connected
    A->>S: Incremental Yjs update
    S->>S: Y.applyUpdate(serverDoc, bytes)
    S->>B: Same update bytes
    B->>B: Y.applyUpdate(origin = network)
    S-->>A: Echo + server state + ACK
  end
```

On each connection the client first sends its full locally restored state. The server applies it, sends its complete merged state back to the joining socket, and broadcasts the incoming update to room participants. The encoded local Y.Doc state is the recovery source. This depends on surviving local state and eventual delivery.

Connected edits subsequently transmit incremental updates. `state` messages contain inspectable server text, revision (accepted-message count), state vector and encoded size. `ack` acknowledges server processing of a request; it says nothing about every peer's receipt or disk durability. The UI's text-equality badge is a comparison of visible strings, not a proof of complete causal history. State vectors do not alone encode deletion information; equal vectors are not used as a correctness oracle.

For replay the server stores the most recently accepted update bytes and broadcasts that exact payload three times to each client. It creates no Y.Text transaction. E2E inspects six equal incoming update frames and unchanged replica text. Clicking an insertion button again is a different user action and is allowed to insert another line.

## Whole-document baseline

This mode sends the entire plain string for each local edit and on reconnect. The server assigns that string as the room state, broadcasts it and increases its arrival revision. The comparison scenario disconnects both clients, prepends different lines, connects A and waits for ACK, then connects B. B's stale-but-later-received snapshot overwrites A. This is an intentionally simple server-arrival policy, not a timestamp-based LWW register or a claim that all server-based applications lose edits.

## Persistence and failures

CRDT storage contains the current Y.Doc encoded as a full binary update, including the CRDT deletion metadata needed for merging. Each successful write replaces the previously stored value. The event journal is a separate, bounded view of this session. Baseline storage contains the complete string. Every edit immediately changes memory. Saving and sending proceed independently. IndexedDB serializes transactions for each replica. The write-version counter allows only the latest write to set the badge. `waitForWrites()` drains the pending writes, and scenario 02 checks that both replicas independently report `saved` after `IDBTransaction.oncomplete`. If a write fails, the scenario reports FAIL and the editors remain usable in memory.

Storage failure is shown explicitly; memory editing remains available. A reload before completion can lose the latest edit. Browser eviction, cleared site data and power loss are outside the demonstrated guarantees. There is no `beforeunload` claim that asynchronous writes are guaranteed to finish.

Disconnect cancels reconnect attempts. A network failure while connection is desired triggers a one-second retry. Reload resets that desired state to disconnected. The server-control API closes the actual TCP listener and terminates sockets; the HTTP server remains available so the presenter can restart synchronization. Stopping the full Node process stops both services and erases server memory.

## Reset and offline shell

Reset flushes and closes the old replicas, deletes both mode databases for the current room, then selects a new random room. Old server-room memory is never reused. Rooms are bounded to 300 per server run; restart the server to clear them. The journal keeps at most 160 entries. Text input is limited to 20,000 UTF-16 code units; payload envelopes are limited for this lab, not hardened against hostile peers.

The production build generates a Service Worker with a content-derived cache name. It precaches the index, JS, CSS, local icon and HTML slides. Query parameters identify experiments, not different shell files; cached navigation ignores them. Only those explicit static paths are intercepted. `/api/sync`, WebSocket traffic and document data are never cached by the worker. A first successful online load is required; development mode does not install a worker. New builds activate a fresh cache, so reload after rebuilding. Chromium offline-reload evidence is in E2E 10.

## Deliberate limitations

Loopback binding and origin checks reduce accidental exposure; there is no authentication or production threat-model claim. The JSON protocol does not authenticate update authors. There is no rich-text binding, undo manager, remote cursor, IME stress test, multi-device UI, database compaction strategy or performance benchmark. Full-state saving and recovery favor simplicity over scaling. Scientific context and API references are indexed in [SOURCES.md](SOURCES.md); experimental claims are mapped in [CLAIMS.md](CLAIMS.md).
