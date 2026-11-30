# 1. Vibe mode keeps its data in its own vault file

Date: 2026-11-30
Status: Accepted

## Context

Vibe mode is a minimal mode for keeping Lists of Items (see `GLOSSARY.md`). It must never show anything from Full mode, and Full mode must never show Vibe mode data. Full mode keeps everything in one `AnchorState`, which is saved under one browser storage key, included in backups and AI context, and synced as `anchor-vault.json`.

## Decision

Vibe mode data has its own model, its own browser storage key, its own backup file and its own sync file, `vibe-vault.json`, which sits next to `anchor-vault.json` in the same Dropbox or WebDAV folder. It is never part of `AnchorState`. The modes share only device and person settings: theme, profile name, PIN lock and the sync connection. One sync tap syncs both files.

Vibe sync records deletions so that a deleted List or Item does not come back from another device. The latest edit wins per Item, and the latest reordering wins per List.

## Alternatives considered

- **Add Lists to `AnchorState`.** One file to sync, but every Full mode feature (search, AI tools, backups, merge) would need a filter to keep Vibe data out, and a missed filter leaks it.
- **A section inside Full mode.** Rejected by the product goal: Vibe mode must feel like its own minimal space.

## Consequences

- People with sync on get a second file in their sync folder. Merging the two later would need a migration.
- Sync does two pull → merge → push passes. A failure in one must not block or corrupt the other.
- Full mode's existing merge does not yet record deletions; Vibe mode's does. They differ on purpose until Full mode is fixed.
