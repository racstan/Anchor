# 2. Anchor Plus uses licence keys, not accounts

Date: 2026-12-01
Status: Accepted

## Context

Anchor is local-first: data lives on the device and syncs through the person's own Dropbox or WebDAV. There is no Anchor server holding user data, and the repository is public. Anchor Plus (see `GLOSSARY.md`) needs a way to know that a device has paid.

## Decision

Payment goes through Lemon Squeezy, which emails a licence key. The person pastes it into Settings → Plan, and Anchor activates it through a small relay, `api/license.ts`, that forwards only to Lemon Squeezy's public License API (activate, validate, deactivate). The relay needs no secret, stores nothing and never logs keys.

The plan state (key, instance, kind, last check) is kept in `anchor-plan-v1` on that device only. It is never synced or exported. It is re-checked about weekly; if the service cannot be reached, Plus keeps working for 30 days after the last good check. A key that comes back invalid, expired or refunded returns the device to Free. Data is never touched or removed by a plan change.

The gating is honest client-side gating: every check goes through helpers in `src/lib/plan.ts`. Because the source is public, a determined person can bypass it; that is accepted. The aim is a fair, clear line for people who want to pay, not copy protection.

Devices that already had sync on when this shipped keep Plus until 2027-03-31, recorded once on the device.

## Alternatives considered

- **User accounts.** Needs a server, passwords, a privacy policy and data we do not want to hold; it contradicts the local-first promise.
- **Store billing (Google Play, App Store).** Heavy review and fees now; licence keys work on every platform. Can be added later beside keys.
- **Hard enforcement or obfuscation.** Not possible in a public client and would cost honest users clarity.
