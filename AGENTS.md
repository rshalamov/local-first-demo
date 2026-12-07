# Contributor guidelines

- Use strict TypeScript and real Yjs updates. Keep documents, IndexedDB databases and WebSocket connections separate per replica; no hidden cross-replica transport.
- Initialize every Y.Doc with the same encoded seed update, not independent insertions.
- Describe the snapshot baseline accurately: server-arrival whole-document replacement, not timestamp-based LWW.
- Preserve explicit network controls, genuine synchronization outages and transaction-based storage status. A failed write must never report success; keep memory editing available.
- Keep the running app self-contained and local. Do not introduce external runtime services.
- Test convergence, reconnect, duplicate delivery, reset, storage failure and offline shell loading in Chromium.
- Keep commands portable across Windows and Linux. Run `npm ci`, `npm run check`, `npm run test:e2e` and `npm run experiment` before release.
- Document actual results, assumptions and limitations. Cite primary sources; retain third-party licenses and do not invent experimental outcomes.
