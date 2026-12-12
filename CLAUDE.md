# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

AGENTS.md (imported above) covers the stack, deploy, release and the main commands. This file adds only what AGENTS.md leaves out.

## Commands

- Single test file: `npx vitest run src/lib/sync.test.ts`. Single test by name: `npx vitest run -t "merges"`.
- Tests live next to the code as `src/lib/*.test.ts`. They cover only `src/lib`; there are no component tests for `App.tsx`.
- `npm run build` runs `tsc -b`, so type errors fail the Cloudflare deploy. Run it before pushing.

## Architecture

- **Two huge files hold the UI.** `src/App.tsx` (~10k lines) has every view, plus routing and state wiring. `src/App.css` (~12k lines) is the whole design system. Grep for the view or class you need and read line ranges. Don't open either file whole.
- **Logic stays in `src/lib`.** Each module owns one concern and its own `localStorage` key, versioned with a `-v1` suffix (`anchor-state-v1`, `anchor-ai-settings-v1`, `anchor-sync-settings-v1`, …). Attachment blobs go to IndexedDB (`attachments.ts`), not `localStorage`.
- **State shape:** `AnchorState` in `anchors.ts` holds projects, anchors, decisions, notes and journal entries. All loaded or imported data goes through `normalizeAnchorState`, which migrates older shapes. If you add a field, extend `normalizeAnchorState` and both merge paths: `mergeWorkspaceState` in `workspace.ts` (backup import) and `mergeSyncState` in `sync.ts` (cloud sync).
- **Routing** is hand-rolled with the History API: `readAppRoute` and `appRoutePath` in `App.tsx`. Deep links work on Cloudflare through the Cloudflare Pages SPA fallback (no `404.html`); only legacy Vercel needs a `vercel.json` rewrite.
- **AI:** `ai.ts` holds the provider adapters and the tool-using agent loop. `ai-tools.ts` holds the read-only workspace tools. Browser calls go through `/api/anchor-ai`: a Cloudflare Pages Function (`functions/api/anchor-ai.ts`) in production, calling `handleAIRequest` from `src/lib/ai-relay.ts`; `vite-ai-proxy.ts` adapts the same function for dev and preview.
- **Vibe mode** (terms in `GLOSSARY.md`, why in `docs/adr/0001-vibe-mode-separate-vault.md`): a separate minimal mode of Lists and Items. Its data lives in `src/lib/vibe.ts` (own storage key, merge with deletion records) and syncs as `vibe-vault.json` beside the main vault; its UI is `src/VibeMode.tsx`. Never mix it into `AnchorState`.
- **Snapshot mode** (terms in `GLOSSARY.md`, why in ADRs 0003 and 0004, how in `docs/architecture/snapshot-mode.md`): voice Snapshots with their own storage, audio store and ZIP export in `src/lib/snapshot*.ts`; UI in `src/SnapshotMode.tsx`. Never mix it into `AnchorState`, Full mode search, backups, sync or AI context.
- **Plans** (terms in `GLOSSARY.md`, why in `docs/adr/0002-licence-keys-not-accounts.md`): `src/lib/plan.ts` holds the plan state (`anchor-plan-v1`, device-only) and `hasPlus`, the one place that decides what Plus unlocks. Never check the licence anywhere else. `/api/license` relays to Lemon Squeezy (`src/lib/license-relay.ts`, called by `functions/api/license.ts` and `vite-license-proxy.ts`); UI is `src/PlanUI.tsx` and `src/planState.ts`.
- **Native shell:** `src-tauri/src/lib.rs` only registers plugins. The updater and process plugins are desktop-only. Platform behaviour is gated in the TS code (`updater.ts`, `notifications.ts`, `sync.ts` Dropbox deep link through the `anchor://` scheme).

## Releases

- When you bump the version, also update the version line in `README.md` and add an entry to `APP_CHANGELOG` in `src/lib/changelog.ts`. The in-app update dialog shows that list.
