# Claim-to-evidence register

The lab demonstrates specific finite executions. Passing tests do not constitute a new proof of Yjs or universal correctness across all failure models. Source IDs refer to [SOURCES.md](SOURCES.md). Test names/labels are stable experiment identifiers in `tests/e2e/lab.spec.ts` and `tests/unit/document.test.ts`.

| ID | Claim with precise scope | Source/context | Implementation and executable evidence |
|---|---|---|---|
| C1 | Local-first is a broader architectural/user-control idea than adding a cache | S1 | Architecture scope and limitations; no claim that this lab satisfies every ideal |
| C2 | Convergence guarantees require the delivery/model conditions of the chosen CRDT | S2 §2.3, S3 §2 | Unit reversed/concurrent/causally dependent delivery; final text checks; no general-purpose proof claim |
| C3 | After A then B in overwrite mode, both replicas must contain B's exact snapshot with no insertion from A | Lab baseline | `Room.receive(snapshot)`, E2E 02 and terminal experiment. E2E 15 confirms FAIL when both replicas keep A |
| C4 | The CRDT comparison passes when both replicas agree and each expected line occurs exactly once | S4/S5 for API meaning | Shared seed and Y.Text transactions, E2E 01 and reversed-delivery unit cases. E2E 14 injects a duplicate seed or A insertion and confirms FAIL even when the texts agree |
| C5 | The common binary seed gives all replicas the same initial CRDT items | Initialization invariant | `SEED_UPDATE`, common-history unit test and E2E 01 |
| C6 | Local editing continues with the WebSocket listener closed and HTTP still available | Server and client behavior | E2E 04–06 verifies TCP refusal on :1234, an HTTP status response reporting `online: false`, and offline edits. E2E 11 verifies retry |
| C7 | Separate local documents survive same-URL reload after completed writes without opening sockets | S7 supplies API context; browser result is experimental | E2E 04–06 checks both strings and zero traffic immediately after reload |
| C8 | Reconnection merges retained offline changes in this small protocol | S4 supplies update semantics | Full-state join exchange; E2E 04–06 checks both inserts + extra free text |
| C9 | Reapplying one update does not duplicate its effect; repeated insert-button clicks are different operations | S4 | Unit repeated applies, terminal repeat ×10, E2E 07 verifies six equal update frames + unchanged strings |
| C10 | Offline replicas do not exchange document data through BroadcastChannel or a common document store | Own code invariant | E2E 03 disables BroadcastChannel by throwing, checks divergent strings, zero network traffic and distinct DB names; source inspection confirms no storage-event transport |
| C11 | A cached production shell can reload with all browser networking unavailable in tested Chromium | S8 provides SW lifecycle context | E2E 10: wait for controller/cache, set browser offline, reload, recover and edit local documents |
| C12 | The saved badge and scenario 02 require successful completion of the latest IndexedDB transaction for each replica | S7 for transaction semantics | `LocalStore.save` resolves on `tx.oncomplete`. `waitForWrites()` drains the queue. The scenario also checks `storage === 'saved'`. E2E 16 aborts a write during the scenario and verifies FAIL with editable in-memory text |
| C13 | Free text replacement, deletion and emoji work for tested edits and persist across reload | S5 for UTF-16 API positions | Unit edit cases; E2E 08, including empty document reload |
| C14 | Reset isolates stale server history and removes both current-room mode databases | Own code invariant | E2E 09 checks different room, old databases absent, initial text after connecting |
| C15 | Storage failure is visible and memory/network editing still works | Failure-handling contract | E2E 13 denies `IndexedDB.open` and verifies live A→B exchange. E2E 16 aborts A's transaction while B saves successfully and verifies that A remains editable |
| C16 | Build/start/test from a clean local clone is reproducible in the recorded Windows environment | Own release criterion | Clean-clone evidence in RESULTS.md; remote clone remains unavailable until publication |
| C17 | Each successful write replaces the stored value with the current encoded Y.Doc state. The UI event journal is separate and bounded | Persistence scope | `Y.encodeStateAsUpdate`, `LocalStore.save` and UI journal limit in `src/main.ts` |
| C18 | Chromium can reload the cached shell following full Node process exit and serve the next build after a requested worker update | S8 for lifecycle semantics | Separate check recorded in [RESULTS.md](RESULTS.md) and its [transcript](evidence/review/sw.txt). Both TCP ports refused connections during the offline reloads |

## Claims intentionally excluded

No assertion of distributed linearizability, globally meaningful intent resolution, latency/throughput improvements, infinite offline retention, exactly-once transport, guaranteed power-loss durability, browser-wide support or production readiness. An ACK is not durable commit. Matching visible strings does not prove complete histories; state-vector equality alone would not prove equality of deletion sets. The lab's baseline is not presented as the only alternative to CRDTs.
