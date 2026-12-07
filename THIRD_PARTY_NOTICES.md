# Third-party code and license inventory

Original lab implementation: MIT, see [LICENSE](LICENSE). The implementation was developed from an earlier owner-supplied prototype; the original prototype archive was not distributed and did not include a separate license. The final implementation retains its architectural concepts and experiment sequence. No unrelated third-party application/template repository or scientific PDF was copied into the project.

## Runtime dependencies

| Package | Locked version | Declared license | Retained notice |
|---|---|---|---|
| yjs | 13.6.33 | MIT | [Yjs](docs/licenses/yjs-13.6.33.txt) |
| ws | 8.23.1 | MIT | [ws](docs/licenses/ws-8.23.1.txt) |
| lib0 (transitive) | 0.2.120 | MIT | [lib0](docs/licenses/lib0-0.2.120.txt) |
| isomorphic.js (transitive) | 0.2.5 | MIT | [isomorphic.js](docs/licenses/isomorphic.js-0.2.5.txt) |

Yjs implements the CRDT algorithm. The project does not present that algorithm as original work. `ws` provides the Node server; the browser uses its built-in WebSocket. The prototype's y-websocket/y-indexeddb packages are not final dependencies.

## Development dependencies

Generated [docs/DEPENDENCIES.json](docs/DEPENDENCIES.json) lists **165 lockfile entries**, including optional platform packages; every entry declares a license. **131 installed package license files and 10 additional notice files** were copied verbatim into `docs/licenses/` on the tested Windows x64 installation, including Playwright's NOTICE and ThirdPartyNotices files. Optional packages for other operating systems are represented by lockfile metadata, not falsely reported as installed/read. Regenerate on another platform with `npm run licenses` to capture its installed notices.

Declared license counts: MIT 119, Apache-2.0 18, MPL-2.0 12, ISC 6, BSD-2-Clause 6, BSD-3-Clause 2, BlueOak-1.0.0 2. These counts describe metadata entries, not distinct projects or a legal opinion.

The MPL-2.0 entries are unmodified `lightningcss` development tooling and its platform binaries. They are used during the Vite build and are not imported as application runtime modules. No MPL source file was modified or incorporated into lab source. Its installed license text is retained. Before distributing bundled tools or binaries rather than source plus lockfile, independently check the distribution's notice/source obligations.

Playwright/Chromium downloads are testing tools stored outside the repository. Browser binaries, node_modules and build outputs are not included in the source archive. The project itself does not distribute those browser binaries. No fonts, remote images, stock assets or third-party icons are included; the icon and visual design are original HTML/CSS/SVG.

## Inventory procedure

`scripts/licenses.mjs` reads the lockfile's license fields and copies the primary LICENSE/LICENCE text plus other top-level files named with license/notice/copyright in each installed package. It does not claim a complete automated scan of embedded source headers. Scientific works are cited in [SOURCES.md](docs/SOURCES.md), not relicensed under this project's MIT license.
