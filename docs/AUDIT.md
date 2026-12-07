# Audit of inherited Dot materials

Audit date: 7 December 2026. Input files supplied by the owner in Downloads:

| Material | Observed content |
|---|---|
| `local-first-lab.zip` | Seven files: HTML/CSS, `main.js`, server launcher, Node merge test, package manifest/lock, README |
| `HANDOFF.md` | Previous agent's 6 December snapshot, reported Linux checks and explicit missing features |
| `smoke-local-first.py` | Python Playwright smoke with Linux-specific process groups and `/tmp/chromium` |

ZIP SHA-256 verified locally: `2406f0a964670d92622b60eda598b4504f9dc025ce41ade33c77c6f735870567`.

The old handoff's pause instruction describes the previous session. The owner's new implementation request authorizes continuation. Original Downloads files were only read; development is in a new directory.

## Findings and disposition

| Finding | Decision and reason |
|---|---|
| Genuine Y.Doc/Y.Text integration and distinct client databases | Preserve the design and isolation invariant |
| `disableBc: true` in inherited y-websocket configuration | Preserve the no-hidden-transport requirement; final custom provider has no BroadcastChannel code at all |
| Correct simple concurrent-insertion/replay Node assertions | Port and extend as strict TypeScript/Vitest checks and a terminal fallback |
| Useful reload/reconnect smoke sequence | Reuse its experiment sequence in cross-platform TypeScript Playwright tests |
| Initial document was empty, no shared seed fixture | Add one common binary seed; avoid independent insertion of nonempty initial text |
| Output was `<pre>`, only fixed insertions | Add a plain-text editor with prefix/suffix Y.Text edits, plus deletion/Unicode checks |
| Provider `synced` meant initial load, not completion of every write | Use a tiny explicit IndexedDB layer to show transaction completion and flush before controlled reset |
| y-websocket 2.1.0 launcher imported a package-internal server path | Replace with an inspectable `ws` server needed for the baseline, listener stop/start, state inspection and exact wire replay |
| No snapshot baseline, journal, reset, TypeScript, lint or CI | Implement missing acceptance requirements |
| No Service Worker; previous offline claim required HTTP availability | Add build-generated static shell cache and test full browser offline reload |
| Old versions: Vite 6.4.1, Yjs 13.6.27, y-indexeddb 9.0.12 | Verify current releases; pin Vite 8.4.1 / Yjs 13.6.33 and compatible tooling; remove providers made redundant by explicit teaching transport/storage |
| Prior outcomes were reported only for cloud Linux | Treat as historical claims, not evidence for the final implementation; rerun checks on Windows |

The small original UI and provider wiring could not supply the requested controls or reliable transaction-status semantics. Their architectural principles and meaningful experiment sequence were retained; this was a scoped replacement with stated reasons, not a blind rewrite. No original archive is redistributed, and no unrelated project/template/source repository was copied.

## License and publication review

The inherited archive did not include a LICENSE. It was owner-supplied project material. The final implementation's original code is provided under MIT; the owner must confirm project attribution/licensing during release review. Runtime library implementations are dependencies, not copied algorithms. Full dependency metadata and installed notices are listed in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md). Scientific PDFs are not redistributed. The public GitHub repository was read for metadata only; no remote content, refs, settings, issue or PR was written.
