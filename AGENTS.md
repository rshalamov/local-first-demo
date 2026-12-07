# LocalFirst Lab — contributor contract

- Prepare for the 8 December 2026 university talk (20–30 minutes). Do not publish, push, or deploy before independent review and owner approval.
- Audit inherited work before changes; keep provenance in docs/AUDIT.md. Do not copy third-party source without its license.
- Use strict TypeScript, actual Yjs updates, independent replica storage and WebSocket connections. No BroadcastChannel, storage events, or direct A-to-B data copying.
- Seed all Y.Doc instances with the same encoded update, never independently insert the initial text.
- The baseline is server-arrival-order whole-document replacement, not a timestamp-based LWW register. Name it accurately.
- Offline editing, IndexedDB restore, reconnect convergence and duplicate delivery must be exercised in Chromium. Stop the actual synchronization listener in the outage test.
- A saved indicator means an IndexedDB transaction completed; it does not promise survival of eviction or power loss.
- Commands must work on Windows and Linux without shell-specific syntax. npm ci, lint, typecheck, unit, build and E2E are acceptance gates. Verify a fresh local clone.
- Keep technical claims linked to primary sources and named experiments. Never invent outcomes or timings. Separate local checks from unexecuted CI.
- Keep all demo resources local. Document limits of the custom protocol, server persistence, security and offline shell caching.

## Review checklist

Run npm run check and npm run test:e2e; inspect docs/RESULTS.md and HANDOFF.md. Check reset isolation, common seed, deletion/replacement edits, reconnect during outage, and duplicate wire messages. Review dependency notices and source registry. Public release remains owner-controlled.
