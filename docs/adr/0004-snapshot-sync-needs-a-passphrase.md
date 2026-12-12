# 4. Snapshots sync only end-to-end encrypted with a passphrase

Date: 2026-12-12
Status: Accepted

## Context

Full mode and Vibe mode sync as readable JSON to the person's Dropbox or WebDAV folder, so the provider can read them. Snapshots are raw emotional recordings, and the product promise is "local only, or end-to-end encrypted if a cloud is used". Voice notes are also too large to live inside one vault JSON file.

## Decision

Snapshots stay on the device by default. Syncing them is a separate opt-in (Anchor Plus) that needs a passphrase. Each Snapshot and each audio, photo or video file is encrypted on the device before upload and stored as its own file beside the other vault files. The passphrase is never synced or stored in readable form. A forgotten passphrase makes the synced copies unrecoverable; copies on the device are unaffected.

## Consequences

- Snapshot sync differs from Full mode and Vibe mode sync on purpose. Do not "simplify" it into the readable vault.
- Passphrase encryption, planned for v2, arrives in v1 for anyone who syncs Snapshots.
- Exports are readable by design (a ZIP of text files and media), so the person is responsible for where they keep them.
