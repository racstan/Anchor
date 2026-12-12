# 3. Snapshots are a separate mode inside Anchor, not their own app

Date: 2026-12-12
Status: Accepted

## Context

Snapshots capture moments of deep introspection, mostly by voice, so they can be reviewed once the feeling has faded (see `GLOSSARY.md`). They need what Anchor already has: a PIN lock, local-first storage, sync, export, and desktop and Android apps with a release pipeline. They are also more private than anything in Full mode, and capture must take one tap.

## Decision

Snapshots live in a third mode, Snapshot mode, built like Vibe mode (ADR 0001): their own model, storage, backup and sync files, never part of `AnchorState`, never in Full mode's search, dashboard, backups or AI context. The only links to Full mode are actions the person takes: turning a Review's next action into an Anchor, or writing a Journal entry about a Snapshot.

Snapshots are kept out of AI unless the person turns on "Allow AI on Snapshots" in Settings (off by default, with a warning that Anchor cannot control what AI providers do with the data). Even then a Snapshot is sent only when the person runs an AI action on it.

Capture has its own entry point (a home-screen shortcut) that opens a capture-only screen without the PIN. That screen can record and save but shows no past Snapshots; everything else in Snapshot mode needs the PIN.

## Considered options

- **A standalone app.** Cleanest brand and the lightest start, but it would rebuild the PIN lock, sync, export, updater and release pipeline, and lose the link from a Review to an Anchor.
- **A section of Full mode beside the Journal.** Least work, but every Full mode feature would need a filter to keep Snapshots out, and a missed filter leaks the most private data in the app.
