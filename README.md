# ☑️ Daily Checks

A personal daily checklist for home, office and personal projects — synced across devices.

**Features:** custom categories · recurring routines (every day / chosen weekdays) that reset automatically · one-off tasks with an overdue list · priority & due time · history heatmap & streaks · installable on your phone (PWA).

**Stack:** React + Vite + TypeScript, Tailwind CSS, TanStack Query, Supabase (Postgres + Auth + RLS).

## Setup

### 1. Supabase project
1. Create a free project at [supabase.com](https://supabase.com).
2. **SQL Editor:** run the files in [`supabase/migrations/`](supabase/migrations/) in order (`0001_init.sql`, `0002_hardening.sql`, `0003_delete_account.sql`).
   (Or with the CLI: `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push`.)
3. **Authentication → URL Configuration:** set *Site URL* to `http://localhost:5173`. Add your deployed URL to *Redirect URLs* later (exact URLs, no broad wildcards).
4. **Sign-ups:** set the email OTP expiry to ~15 minutes.
   - *Public / free service:* keep *Authentication → Sign In / Providers → Allow new users to sign up* **on**. Raise *Authentication → Rate Limits → emails sent per hour* to fit your Resend plan, and consider enabling CAPTCHA (Turnstile) under *Attack Protection* (needs CSP changes in `public/_headers`).
   - *Private use:* once you've signed in on your devices, turn sign-ups **off**.

### 2. Sign-in email (Resend SMTP)
Supabase's built-in email sender is only for testing and is heavily rate-limited, so sign-in emails go through [Resend](https://resend.com).

1. **Resend → Domains:** add and verify your sending domain (DKIM + `send.` MX/SPF records).
2. **Resend → API Keys:** create a key with *Sending access*.
3. **Supabase → Authentication → Emails → SMTP Settings:** enable custom SMTP:

   | Field | Value |
   |---|---|
   | Sender email | an address on the verified domain, e.g. `noreply@daily-checks.app` |
   | Sender name | `Daily Checks` |
   | Host | `smtp.resend.com` |
   | Port | `465` |
   | Username | `resend` |
   | Password | your Resend API key (`re_…`) |

4. **Authentication → Email Templates → Magic Link:** include the one-time code, e.g.
   ```html
   <h2>Sign in to Daily Checks</h2>
   <p>Your code: <strong>{{ .Token }}</strong></p>
   <p>Or <a href="{{ .ConfirmationURL }}">click here to sign in</a>.</p>
   ```
   The code lets you sign in on a phone or in the installed app on iPhone, where the email link opens Safari instead of the app.

If sign-in shows **"Error sending confirmation email"**, check **Supabase → Logs → Auth Logs** for the SMTP error. The usual causes: a sender address that isn't on the verified domain, a username other than `resend`, or a wrong API key.

### 3. Run the app
```bash
cp .env.example .env   # then fill in the values below
npm install
npm run dev            # http://localhost:5173
```

`.env` (git-ignored):

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co   # Project Settings → API
VITE_SUPABASE_ANON_KEY=<publishable / anon key>       # never the service_role / secret key
```

Optional: `VITE_CONTACT_EMAIL` shows a contact address on the Privacy and Terms pages. `VITE_MAC_DOWNLOAD_URL` and `VITE_WINDOWS_DOWNLOAD_URL` turn on the landing page's download buttons, which show "Coming soon" until set.

Only variables prefixed with `VITE_` are sent to the browser. Keep any other secrets, like the Resend key, unprefixed.

Sign in with your email: click the link or enter the code. New accounts get three starter categories: Home, Office, Personal Project.

To try it on your phone over the same Wi-Fi, run `npm run dev -- --host` and open the printed network URL. Sign in with the code, since the email link points to the *Site URL*.

### Optional: local Supabase
For offline development with Docker: `npx supabase start` applies the migration to a local stack, and `npx supabase stop` stops it. Put the printed local URL and anon key in `.env.local`, which overrides `.env` (delete it to go back to the cloud). Local emails don't need SMTP; they are captured at http://127.0.0.1:54324.

## Scripts

| Command | |
|---|---|
| `npm run dev` | Dev server |
| `npm test` | Unit tests for scheduling & streak logic |
| `npm run build` | Type-check + production build |
| `npm run lint` | oxlint |

## How it works

- A task is *done for day D* if a row exists in `task_completions` for `(task, D)`. A new day has no rows, so recurring tasks reset by themselves — no cron job — and every past day stays in history.
- Days are calculated in your timezone (taken from your browser on first sign-in and stored in `profiles`).
- **Archive** a routine to stop it from today on while keeping its history; **Delete** removes it and its history.
- Row Level Security makes every row visible only to its owner.
- Known limitation: editing a routine's schedule (e.g. daily → weekdays) also changes how past days are counted in history/streaks.

## Project layout

```
src/core/    Pure TypeScript domain logic (types, dates, scheduling, streaks) + tests
src/api/     Supabase data access
src/hooks/   Auth context + React Query hooks (optimistic check/uncheck)
src/pages/   Today, History, Categories, Login, Landing, Legal
src/components/
```

`src/core` and `src/api` have no DOM/React dependencies so they can be shared with a future React Native (Expo) app.

## Deploy

**Cloudflare (Workers):** build command `npm run build`, deploy command `npx wrangler deploy`. Under *Settings → Build → Variables and secrets*, set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `NODE_VERSION=22`. [`wrangler.jsonc`](wrangler.jsonc) serves `dist` with an SPA fallback, and `public/_headers` adds the security headers (CSP, `X-Frame-Options`, …).

**Vercel:** build command `npm run build`, output `dist`, the two `VITE_SUPABASE_*` env vars. [`vercel.json`](vercel.json) has the SPA fallback and headers.

Then in Supabase, set *Site URL* to the deployed URL and add it to *Redirect URLs* (keep `http://localhost:5173` there for local dev).

## macOS app (Tauri)

[`src-tauri/`](src-tauri/) wraps the same web build in a native macOS window (WebKit, ~3 MB DMG). Needs the Rust toolchain (`curl https://sh.rustup.rs -sSf | sh`).

| Command | |
|---|---|
| `npm run desktop:dev` | Run the app against the Vite dev server |
| `npm run desktop:build` | Build `src-tauri/target/release/bundle/dmg/Daily Checks_<version>_aarch64.dmg` |
| `npm run desktop:build:universal` | One DMG for Apple Silicon + Intel (first run `rustup target add x86_64-apple-darwin`) |
| `npm run release -- patch` | Bump the version, build a universal DMG, commit, tag, push and create a GitHub Release (see [`scripts/release.sh`](scripts/release.sh); needs `brew install gh && gh auth login`) |

- The Supabase URL and anon key come from `.env` at build time, the same as for the web build.
- The desktop app opens on the sign-in screen instead of the landing page. Sign in with the **code** from the email, because the link opens your browser.
- A checkmark icon sits in the menu bar while the app runs (menu: Open / Quit). Closing the window hides it; quit from the menu bar icon or with ⌘Q. The icon is `src-tauri/icons/tray.png`, generated from `src-tauri/tray-icon.svg` with `npx tauri icon src-tauri/tray-icon.svg -o <dir> -p 44`.
- The desktop CSP lives in `src-tauri/tauri.conf.json` (`app.security.csp`), not `public/_headers`.
- Bump `version` in `src-tauri/tauri.conf.json` for each release. Change `identifier` before your first public release, since macOS ties app data to it.
- **Unsigned builds:** macOS blocks them when downloaded ("can't be opened" or "is damaged"). Users can allow them under **System Settings → Privacy & Security → Open Anyway**, or run `xattr -cr "/Applications/Daily Checks.app"`. To distribute publicly, sign and notarize with an Apple Developer ID ($99/year) by setting `APPLE_SIGNING_IDENTITY`, `APPLE_ID`, `APPLE_PASSWORD` and `APPLE_TEAM_ID` before `npm run desktop:build`.
