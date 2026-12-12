# Snapshot mode

Terms are in `GLOSSARY.md`; the reasons are in `docs/adr/0003-snapshot-mode-inside-anchor.md` and `docs/adr/0004-snapshot-sync-needs-a-passphrase.md`.

## Files

- `src/lib/snapshot.ts`: the model (`Snapshot`, `SnapshotReview`, `SnapshotFollowUp`), storage (`anchor-snapshot-state-v1`), device-only settings (`anchor-snapshot-settings-v1`, only `allowAI`), pure state changes, search and filters, merge with deletion records, the readable text export and the capture URL check.
- `src/lib/snapshot-media.ts`: audio blobs in their own IndexedDB database `anchor-snapshot-media-v1`, apart from Full mode attachments.
- `src/lib/snapshot-archive.ts` and `src/lib/zip.ts`: the export ZIP (`snapshots/<moment-title>.txt` with its audio beside it, plus `snapshots.json` with a `media` map) and its import. The ZIP writer stores without compression; the reader also opens deflated entries.
- `src/SnapshotMode.tsx` / `.css`: recorder, card deck, list, detail, Review queue, settings and the capture-only screen (`SnapshotCapture`).
- `src/App.tsx`: holds `snapshots` and `snapshotSettings` state, renders `SnapshotCapture` before the PIN check when `captureOnly` is set, renders `SnapshotMode` when `appMode === 'snapshot'`, and provides the three links out: `draftSnapshotReview` (AI), `makeAnchorFromSnapshot` (prefills the Anchor composer) and `writeJournalAboutSnapshot` (prefills a Journal draft).

## Rules

- Snapshot data never enters `AnchorState`, Full mode search, the dashboard, Full mode backups, AI context or the vault sync. Sync arrives later, end-to-end encrypted (ADR 0004).
- A Snapshot is created the moment recording stops (`capturedAt` is when recording started). Deck cards then patch fields one at a time. Keeping an empty card (whitespace, no emotion, no intensity: `isDeckCardEmpty`) is refused with a shake and a hint; only a swipe left skips.
- Pinned Snapshots are never deleted: `deleteSnapshots` skips them, so bulk delete leaves them too.
- One Review per Snapshot. Saving it the first time sets `reviewedAt`; later edits keep that date. Follow-ups are added only after a Review.
- AI runs only from "Suggest with AI" on one Snapshot, only while "Allow AI on Snapshots" is on, and sends text only, never audio.

## Capture-only entry

- Web: `/snapshot/capture`. Native: the deep link `anchor://snapshot/capture` (`tauri.conf.json` deep-link config; `App.tsx` sets `captureOnly` from the deep-link handler).
- The screen records and fills the deck for the Snapshot it just made, and shows nothing else. "Open Snapshots" clears the route and goes through the PIN.
- Android: the generated project is not committed, so `scripts/prepare-android-snapshot.mjs` runs in CI after `tauri android init`. It adds `RECORD_AUDIO` and `MODIFY_AUDIO_SETTINGS` (wry requests them at runtime when the page calls `getUserMedia`) and a static launcher shortcut "Capture a Snapshot".
- macOS: `src-tauri/Info.plist` carries `NSMicrophoneUsageDescription`.
