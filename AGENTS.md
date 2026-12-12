# AGENTS.md — Anchor

This guide is for AI coding agents (and humans) working in this repo. Keep it tight, local-first, and harbor-calm.

## Project: Anchor
- **What:** Calm, local-first workspace for ideas/principles/decisions. Same React frontend runs on web (Vite) + Tauri 2 desktop/mobile shell.
- **Stack:** Vite + React 19 + TypeScript + Tauri 2. No Next.js, no Tailwind admin wholesale — shadcn/ui and Tauri templates were *references* only.
- **Repo:** `https://github.com/racstan/Anchor.git` (branch `main` is source of truth)

## Deployment — We Ship on Cloudflare Pages

> Web app = classic Cloudflare Pages project `anchorsapp` serving `dist/` plus Pages Functions for the API routes.

### Live
- **Production URL:** https://anchor.racstan.dev (custom domain of the Pages project `anchorsapp`; https://anchorsapp.pages.dev still works)
- **Landing page + Plus waitlist:** https://anchors.pages.dev, a separate Pages project `anchors` whose source lives outside this repo (`LandingPages/anchor`). `WAITLIST_URL` in `src/lib/plan.ts` points there.
- **Config:** `wrangler.jsonc` (`name` `anchorsapp`, `pages_build_output_dir` `./dist`). With no `404.html`, Pages serves `index.html` for unknown paths (SPA fallback), so new top-level routes need no config.
- **Functions:** `functions/api/anchor-ai.ts` and `functions/api/license.ts` call the fetch-style handlers; `functions/api/_middleware.ts` returns a JSON 404 for any other `/api/*` path.

### Deploy
```bash
npm run build          # must pass first (runs tsc -b)
npx wrangler pages deploy dist --project-name anchorsapp --branch main   # Wrangler is signed in; `npx wrangler whoami` to check
```
- **Auto-deploy:** connect `racstan/Anchor` (`main`) in Cloudflare → Workers & Pages → anchorsapp → Settings → Builds (build `npm run build`, output `dist`). Until connected, deploy by hand.

### API Relay
- `/api/anchor-ai` → `handleAIRequest` in `src/lib/ai-relay.ts`: forwards a same-origin POST `{ url, method, headers, body }` (GET/POST only, 2 MiB cap, no redirects) to the AI provider hosts in `RELAY_ALLOWED_HOSTS`; a new built-in provider's host must be added there (a test checks). Loopback and unlisted custom hosts are called directly from the browser. No persistence, never log keys.
- **Security headers:** `public/_headers` (web CSP etc.) and `app.security.csp` in `src-tauri/tauri.conf.json` must allow any new external origin the app loads from; no inline scripts (the theme boot script is `public/theme-boot.js`).
- `/api/license` → `handleLicenseRequest` in `src/lib/license-relay.ts`: only activate/validate/deactivate (`src/lib/license-endpoints.ts`).
- Both are pure `(Request) => Promise<Response>`. `vite-ai-proxy.ts` / `vite-license-proxy.ts` adapt them to Node via `vite-node-adapter.ts` for `vite dev`/`preview` (and legacy Vercel). One copy of the logic; tests in `src/lib/relays.test.ts`.

### Environment
- No env vars needed. AI credentials are user-supplied at runtime and stored client-side (and in the sync vault when cloud sync is on). `.env.local` is gitignored.

### Verify Deployment
```bash
curl -I https://anchor.racstan.dev/projects/x            # 200 html
curl -X POST https://anchor.racstan.dev/api/license -d '{"action":"bogus"}'   # 400
curl https://anchor.racstan.dev/api/anchor-ai            # 405
```

### Legacy Vercel
- `vercel.json` and `api/` are legacy: Vercel (https://anchor-chi-eight.vercel.app) stays up until the Developer retires it. Don't extend them.
- Dropbox redirect URI is `https://anchor.racstan.dev/dropbox/callback` (`DROPBOX_RELEASE_REDIRECT_URI` in `src/lib/sync.ts`); it must be registered in the Dropbox App Console.

### Common Pitfalls for Agents
- Run `npm run build` before `wrangler pages deploy`; Pages serves whatever is in `dist/`.
- Keep `functions/` code free of Node APIs (only `Request`/`Response`/`fetch`).
- **Tauri ≠ Cloudflare:** `src-tauri/` is never built there. Only `dist/` and `functions/` ship.

## Releases — GitHub (Windows / Linux / macOS / Android)

> Desktop + Android ship via GitHub Releases (Tauri), separate from Vercel web.

- **Workflow:** `.github/workflows/release.yml`
- **Trigger:** `git tag vX.Y.Z && git push origin vX.Y.Z` (or `workflow_dispatch` in GitHub UI)
- **What builds:**
  - `publish-desktop` (matrix): `windows-latest` → `msi`+`nsis`, `ubuntu-22.04` → `deb`+`AppImage`, `macos-latest` → `dmg` for both `aarch64` and `x86_64`
  - `android` (ubuntu): `tauri android build --ci --apk true --aab true` → signed universal release `apk` + `aab`. Direct-APK Android releases can download and launch the system installer from inside Anchor; Android still requires user confirmation and may require the one-time install-from-this-source permission. The in-app Tauri updater plugin remains desktop-only.
- **Tooling:** `tauri-apps/tauri-action@v0`, `dtolnay/rust-toolchain@stable`, `actions/setup-node@v4`, `actions/setup-java@v4` + `android-actions/setup-android@v3`
- **Release creation:** Tauri action creates GitHub Release `vX.Y.Z` and attaches desktop bundles; the Android job uses `gh release upload` to append the signed `apk/aab`. It also uploads `anchor-android-apk-aab` as a workflow artifact.
- **Version source:** `src-tauri/tauri.conf.json` (`version`) + `package.json` (`version`) + `src-tauri/Cargo.toml` — keep them in sync before tagging (currently `0.1.24`).
- **Local test before tag:**
  ```bash
  npm run build                      # must pass
  npm run tauri build                # dry-run desktop bundler locally (linux only)
  npm run tauri android build        # needs Android SDK + JDK 17 + rust android targets
  ```
- **Cut a release:**
  ```bash
  npm version patch|minor|major --no-git-tag-version  # or edit package.json/tauri.conf.json/Cargo.toml manually, keep sync
  git add package.json src-tauri/tauri.conf.json src-tauri/Cargo.toml
  git commit -m "chore(release): v0.1.0"
  git tag v0.1.0
  git push origin main --follow-tags      # pushes commit + tag → Actions builds → Release appears in ~15-25 min
  # or trigger manually: gh workflow run release.yml -f tag=v0.1.0
  ```
- **Signing:** Desktop updater artifacts are signed with `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` GitHub Secrets. Android release artifacts are signed with `ANDROID_KEY_BASE64`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD`; the keystore is reconstructed only in CI and never committed.

## Local Dev (agents)
```bash
npm install
npm run dev      # Vite on :5173, Tauri host handling via TAURI_DEV_HOST
npm run lint     # oxlint
npm test         # vitest run
npm run build    # tsc -b && vite build → dist/
```

## Repo Layout
- `src/App.tsx` — shell + views (sidebar, home, anchors, projects, decide, walkthrough, settings)
- `src/App.css` — harbor design system, responsive + collapsed sidebar
- `src/lib/anchors.ts`, `workspace.ts`, `ai.ts`, `notifications.ts`, `security.ts`
- Workspace records carry stable machine IDs, scope-aware anchor references (`GLOBAL-ANCHOR-0001`, `tr-0001` for Trading Rulebook), readable per-type serials for other records (`P-0001`, `N-0001`, `D-0001`, `M-0001`), and timestamps; `normalizeAnchorState` migrates older local/backup data. New anchors are off the daily rotation by default. Notifications support fixed times, selected weekdays, and repeating intervals; Android schedules are handed to the OS. Sync carries profile, appearance, notification schedules, and the AI connection including its API key; manual exports omit the AI key, while Dropbox/WebDAV credentials and device PINs remain local. Sync is serialized and always runs pull → merge → push.
- `functions/api/` — Cloudflare Pages Functions (API routes); `src/lib/ai-relay.ts`, `license-relay.ts` — relay logic
- `api/`, `vite-ai-proxy.ts` — legacy Vercel / Node adapters (dev relay)
- `src-tauri/` — Tauri 2 shell
- `wrangler.jsonc` — deploy config (`vercel.json` is legacy)

## Recent Fixes to Remember
- **Sidebar collapsed:** hide nav labels/counts (`span`/`small`) when `.sidebar-collapsed` — prevents “hideous” clipped text. See `src/App.css` @ `min-width: 701px`.
- **Settings stacked:** `settings-layout` is now single centered column (`760px`), linear order `01 Profile → 02 Appearance → 03 Security → 04 AI → 05 Notifications → 06 Updates → 07 Sync → 08 Data` — no side-by-side cards or inner grids. See `src/App.tsx` `SettingsView` + `src/App.css` `.settings-layout`.

---
*If you change deployment (domain, framework, env), update this file + `README.md` + `wrangler.jsonc` together.*
