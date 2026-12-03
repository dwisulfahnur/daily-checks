# Daily Checks

A personal daily checklist: categories, routines that reset each day, one-off tasks, overdue, history and streaks. One React + Vite + TypeScript web build serves every platform: the website (Cloudflare), the macOS app and the iOS app (Tauri v2). Signed out, data lives in the device's localStorage; signing in uploads it to Supabase, which then holds the data and sign-in.

## Docs: read before changing things

Everything is documented in [`docs/`](docs/README.md). Read the relevant page before working in an area. Update it in the same change if what it says stops being true.

| Working on… | Read |
|---|---|
| Layout, layers, routing, platform flags | [architecture](docs/technical/architecture.md) |
| Tables, RLS, how the daily reset works | [data-model](docs/technical/data-model.md), [supabase](docs/technical/supabase.md) |
| Which tasks show on which day, streaks, timezones | [scheduling-and-streaks](docs/technical/scheduling-and-streaks.md) |
| Running locally, scripts, tests, commits | [getting-started](docs/technical/getting-started.md), [development](docs/technical/development.md) |
| Website deploy, CSP / security headers | [deploy-web](docs/technical/deploy-web.md) |
| macOS app, menu bar, DMG release | [macos](docs/technical/macos.md), [releasing](docs/technical/releasing.md) |
| iOS app, simulator, device | [ios](docs/technical/ios.md) |
| App Store (iPhone and Mac) | [app-store](docs/technical/app-store.md) |
| Known errors | [troubleshooting](docs/technical/troubleshooting.md) |
| What users see (keep in sync with UI changes) | [user-guide](docs/user-guide/README.md) |

## Commands

```bash
npm run dev                      # web app on :5173 (needs .env)
npm test && npm run lint && npm run build   # run before committing
cargo check --manifest-path src-tauri/Cargo.toml [--target aarch64-apple-ios-sim]   # if src-tauri/ changed
npm run desktop:dev              # macOS app
npx tauri ios dev                # iOS app (simulator or device)
npm run release -- patch         # macOS DMG → GitHub Release (asks before pushing)
npm run appstore -- ios|mac [--upload] [--build-number N]   # App Store builds
```

## Rules

- **Commits:** follow [`.claude/skills/commit/SKILL.md`](.claude/skills/commit/SKILL.md): one change per commit, single-line Conventional Commit message. Commit only when asked.
- **Pushing** `main` redeploys the live website (Cloudflare). Push only when asked.
- **Secrets never go in the repo or the chat:** `.env`, the Supabase service_role key, the Resend key, Apple passwords, `.p12`, `.p8`, provisioning profiles. Only the Supabase **anon** key belongs in client code. When a secret is needed, the user stores it themselves (e.g. `security add-generic-password … -w`, `~/.appstoreconnect/private_keys/`).
- **Supabase:** develop against the cloud project configured in `.env`. Don't create `.env.local` or a local Supabase stack. Schema changes go in a new numbered file in `supabase/migrations/`; never edit an applied migration.
- **Auth** is email one-time code (magic link on the web) sent through Resend SMTP. Don't add password login.
- **Logic placement:** scheduling and streak rules belong in pure TypeScript in `src/core/`, with Vitest tests, not in components.
- **Platform checks** come from `src/platform.ts`:
  - `isNativeApp`: any Tauri app.
  - `isDesktop`: the macOS app.
  - `isMobileApp`: iOS or other mobile.

  Desktop-only Rust (tray, window hiding) stays under `#[cfg(desktop)]` in `src-tauri/src/lib.rs`.
- **Bundle ID** is `app.dailychecks`, shared by the web-downloaded Mac app, the Mac App Store app and the iPhone app. Don't change it.
- **iOS project** (`src-tauri/gen/apple/`): edit `project.yml`, then run `xcodegen generate --spec project.yml` in that folder. Revert the noise this leaves in the `.xcscheme` file.
- **Build output** (`dist/`, `src-tauri/target/`, `release/`, `*.dmg`, `*.pkg`, `*.ipa`) is never committed.
