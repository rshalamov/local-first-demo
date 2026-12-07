# Verified source register

Checked 7 December 2026. Primary sources only. Titles and identifiers are bibliographic facts; explanations in this repository are paraphrases, not quotations. No scientific PDF is redistributed. A successful page fetch is not a library/version compatibility test; that evidence comes from installation and executable checks.

| ID | Primary source | Relevant location and use | Verification |
|---|---|---|---|
| S1 | Martin Kleppmann, Adam Wiggins, Peter van Hardenberg, Mark McGranaghan. **Local-first software: You own your data, in spite of the cloud.** Onward! 2019, pp. 154–178. [DOI](https://doi.org/10.1145/3359591.3359737), [author/institution article](https://www.inkandswitch.com/local-first/), [published PDF](https://www.inkandswitch.com/local-first/static/local-first.pdf) | Local-first ideals, collaboration and data ownership; context for the talk, not a proof of this lab | Article and PDF opened; authors, year and DOI checked |
| S2 | Marc Shapiro, Nuno Preguiça, Carlos Baquero, Marek Zawirski. **A comprehensive study of Convergent and Commutative Replicated Data Types.** INRIA RR-7506, January 2011. [Author-hosted report](https://www.lip6.fr/Marc.Shapiro/papers/2011/Comprehensive-CRDTs-RR7506-2011-01.pdf), [author bibliography](https://www.lip6.fr/Marc.Shapiro/pubs.html) | §2.2–2.3: replication models and convergence conditions | Author-hosted 50-page PDF fetched. HAL landing page was access-denied; not used as evidence |
| S3 | Same authors. **Conflict-free Replicated Data Types.** SSS 2011. [Author preprint](https://www.lip6.fr/Marc.Shapiro/papers/2011/CRDTs_SSS-2011.pdf) | §2: strong eventual consistency and sufficient conditions; distinguishes convergence from application meaning | Author-hosted 15-page PDF opened |
| S4 | [Yjs — Document Updates](https://docs.yjs.dev/api/document-updates) | `Y.applyUpdate`, `Y.encodeStateAsUpdate`, state vectors; update order and duplicate-delivery properties | Official documentation read |
| S5 | [Yjs — Y.Text](https://docs.yjs.dev/api/shared-types/y.text) | Insert/delete/observe API; UTF-16 positions | Official documentation read |
| S6 | [Yjs — Custom Provider](https://docs.yjs.dev/tutorials/creating-a-custom-provider) | Provider distributes/stores Yjs updates; the tutorial is incomplete and is not copied as a complete implementation | Official page read; limitations recorded |
| S7 | [MDN — IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) | Transactional browser storage, origin scope, quotas and eviction references | Official MDN page read |
| S8 | [MDN — Using Service Workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers) | Install/activate/fetch and cache lifecycle, localhost context | Official MDN guide read |
| S9 | [Vite — Getting Started](https://vite.dev/guide/), [Releases](https://vite.dev/releases) | Build tooling and Node compatibility; supported release lines | Official docs read; registry exact release checked |
| S10 | [Vitest — Getting Started](https://vitest.dev/guide/) | Runner setup and required Node/Vite versions | Official docs read; exact package engines inspected |
| S11 | [Playwright — Installation](https://playwright.dev/docs/intro) | Chromium installation, browser tests and platform support | Official docs read; installed browser version recorded in results |
| S12 | [TypeScript 5.9 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-9.html), [typescript-eslint compatibility](https://typescript-eslint.io/users/dependency-versions/) | Deliberately use TS 5.9.3 within the linter's supported range, rather than blindly selecting registry's newest major | Official docs and supported `<6.1.0` range read |
| S13 | [ws official repository](https://github.com/websockets/ws) | Node WebSocket server API and MIT license | Official repository read; installed license retained |
| S14 | [Node.js release schedule/status](https://nodejs.org/en/about/previous-releases) | Node 24 LTS as reproducible tested runtime | Official status page read |
| S15 | [Yjs official releases](https://github.com/yjs/yjs/releases) | Stable 13.6.33 selected; 14 release candidates excluded | Official release list read and registry checked |
| S16 | [actions/checkout v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1), [setup-node v7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0), [upload-artifact v7.0.2](https://github.com/actions/upload-artifact/releases/tag/v7.0.2) | CI dependencies | Official release pages and Git refs checked; workflow pins the corresponding commit SHAs; remote execution pending |

## Version selection

The official npm registry (`npm view <package> version/engines`) was queried, then exact versions were installed and captured by lockfile integrity hashes. Final direct runtime dependencies: **Yjs 13.6.33**, **ws 8.23.1**. Tooling: Vite 8.4.1, Vitest 5.1.2, Playwright 1.65.2, TypeScript 5.9.3, ESLint 10.16.0, typescript-eslint 8.74.0. The installed package manifest and `docs/DEPENDENCIES.json` are authoritative for all direct/transitive versions.

The registry reported TypeScript 7.0.2 as latest; the linter's official compatibility page supports TypeScript below 6.1.0. Version 5.9.3 was therefore pinned and verified instead of mixing unsupported tooling. Node 24.22.3 was actually used for the final checks. An initial dependency-install command used the system npm wrapper's Node 25 and emitted engine warnings; the clean-clone installation uses Node 24 explicitly.

These are preparation-time versions, not a promise that they remain latest. The lab has no external runtime source/API requests. Bibliographic links are for reading outside the offline demonstration.
