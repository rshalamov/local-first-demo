# Actual verification results

Final review checks ran on **7 December 2026**, Europe/Moscow, against implementation commit `8870bca38f47337b31ec0ecae72f83ca003c82d5` on base `5e667e0bec669bfb8be02e1ed5dcbf6cd2f51a27`. The [final transcripts](evidence/review/) include [structured browser results](evidence/review/e2e-summary.json). The original verification remains in [the parent evidence directory](evidence/).

## Environment

Windows x64; Node **24.22.3** (bundled runtime invoked explicitly), npm **11.6.2**; Playwright **1.65.2**, Chromium **159.0.8154.6** (Playwright build 1255). Dependency/browser download required internet. Runtime demonstration assets are local. Browser tests use production builds and one worker to avoid competing server-control experiments.

The final checks explicitly invoked Node 24.22.3 because this machine also has Node 25 and the Microsoft HPC command named `node.exe`.

## Executed commands

| Check | Observed result |
|---|---|
| `npm run check` | PASS. Lint, strict typecheck, **23/23 unit tests** and production build including the generated Service Worker |
| `npm run test:e2e:repeat` | **45/45 browser executions PASS** across 15 tests × 3, with zero skipped, unexpected or flaky results and no retries |
| `npm run experiment` | PASS; real Yjs convergence, original line and both inserts once, duplicate application ×10 unchanged, baseline loses A |
| `npm run screenshots` | PASS. Seven captures regenerated from the final production build, including the corrected slide 9 |
| Fresh local clone | `npm ci --offline --no-audit` installed 139 packages from cached registry tarballs, without inherited dependencies or build output. `npm run check` and **15/15 E2E tests** passed. The clone's tracked files stayed clean |
| Full Node.js shutdown | PASS. After test process exit, both ports refused TCP. Chromium reloaded the cached shell, restored a saved document and committed another local edit |
| Service Worker update | PASS. A second build activated a new cache, removed the old one and served the new slide title after Node.js exited again. The local edit survived |
| Secret-pattern scan and `git diff --check` | PASS for the packaged source tree. The pattern scan covers common token formats and private-key headers |

The final build emitted 95.03 kB JS and 10.64 kB CSS before gzip. The earlier license review covers 165 lockfile entries, 131 installed license texts and 10 additional notices. Dependencies and the lockfile are unchanged by this revision.

## Experimental outcomes

| Experiment | Observation and oracle |
|---|---|
| Shared seed | One original line after merging independently created seeded docs. Live authors have different client IDs. |
| Concurrent insert / order permutations | Both independent lines survive, clients' strings agree, duplicates do not create extra lines. Relative order may vary across runs. |
| Dependency reordered | A causally dependent incremental update delivered before its predecessor is correctly incorporated once both are applied. |
| Deletion and independent insertion | Finite unit case converges with the expected deletion and retained insertion. |
| State vectors and deletion | Unit case has equal vectors with different visible text until deletion update is delivered; UI does not treat vector equality as proof. |
| Baseline arrival order | A then B yields B's complete text. The regression test keeps A's insertion in both replicas and confirms that the UI reports FAIL. |
| CRDT content check | Each replica must contain the same text with each expected line exactly once. Injecting a second copy of the seed or A's insertion produces equal texts and FAIL. |
| No hidden synchronization | BroadcastChannel constructor throws in all browser tests; isolated offline edit does not affect the other replica; no sent/received messages and distinct DB names. Source has no storage-event transport. |
| Real synchronization outage | TCP connection on :1234 is refused. The HTTP control endpoint still responds with `online: false`, and both editors accept independent changes. |
| IndexedDB restore | Saved divergent strings survive same-URL reload; no new client network messages occur before explicit connect. |
| Reconnect and automatic retry | Full-state recovery retains the independent edits; connected clients also retry after listener restoration without manual connect. |
| Duplicate wire delivery | Six incoming update frames are byte-for-byte identical (three per client); both strings remain unchanged. |
| Free text | Replacement, emoji, deletion to empty and reload work in tested editor paths. |
| Reset | Old room databases removed, new room selected, seed remains clean after clients join server. |
| Offline shell | After SW cache/controller readiness, browser networking is fully disabled; reload and local editing succeed, control API shows unavailable. |
| Storage denial | Injected IndexedDB.open failure shows error badges; memory editing and A→B WebSocket exchange continue, without a saved claim. |
| Transaction abort during scenario 02 | After the listener stops, the test aborts A's real IndexedDB transaction. B saves successfully. The scenario reports FAIL for A, advises against reloading and leaves A editable in memory. |
| Browser errors/external HTTP | Every E2E execution asserts no uncaught page error and no application request outside the local HTTP origin. |
| Small screen | 390×844 viewport: no horizontal overflow; real mobile screenshot inspected. |

## Service Worker check across builds

The separate Chromium check used the clean clone and a fresh browser context with network access enabled. It opened the first build, saved an edit, stopped the full Node process and checked TCP refusal on `4173` and `1234` before reloading. The second build changed the title of `talk.html` in the verification clone. The check restarted Node, called `registration.update()`, verified that only the new shell cache remained, and checked the new title. It stopped Node again and reloaded both pages to verify the updated static asset and the retained IndexedDB edit. The temporary source edit was restored. The activation check explicitly requested the update. The [transcript](evidence/review/sw.txt) records both results.

## Evidence files

- `evidence/review/`: final check, experiment, repeated E2E, clean clone, screenshot and Service Worker transcripts. `e2e-summary.json` records browser statuses, repeat indices, attempts and durations.
- `evidence/`: original verification reports from the base revision, retained separately from the review run.
- `screenshots/01-laboratory.png` through `07-talk.png`: actual UI captures; no simulated product screenshots.

Published copies of the logs replace absolute local paths with placeholders such as `<repository>` and `<clean-clone>`. Edited transcripts carry a redaction notice. Test results, counts and timings are preserved. The public history excludes the earlier local commits containing the original paths.

## Local repository and release artifacts

These local checks apply to the independently accepted snapshot `3c13076f4d3c2732f0b4851c784de635a419a5c0`. The public import preserves the tested application and updates publication documentation. CI runs for the public SHA are listed in [GitHub Actions](https://github.com/rshalamov/local-first-demo/actions/workflows/ci.yml). Source downloads are available from [GitHub Releases](https://github.com/rshalamov/local-first-demo/releases).

## Not executed / known limits

The local review did not execute Ubuntu or macOS. Remote Windows and Ubuntu CI results are tracked separately in GitHub Actions. Firefox, WebKit, real mobile devices, assistive-technology audits, crash/power-loss durability, browser eviction, adversarial protocol inputs, large-document scaling and multi-device UX were outside the review scope.

Independent review accepted the fixes and the owner approved publication. The server remains a local teaching service with in-memory state.
