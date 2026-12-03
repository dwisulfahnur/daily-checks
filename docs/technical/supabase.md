# Supabase setup

[← Docs home](../README.md) · [Technical docs](README.md)

The app uses a cloud Supabase project for the database and sign-in. The schema itself is described in [Data model](data-model.md).

## 1. Create the project and schema

1. Create a free project at [supabase.com](https://supabase.com).
2. Apply the migrations in [`supabase/migrations/`](../../supabase/migrations/), in order:

   | File | Adds |
   |---|---|
   | `0001_init.sql` | Tables, enums, indexes, Row Level Security, signup trigger (profile + default categories) |
   | `0002_hardening.sql` | Value checks (color, icon, notes, weekdays, timezone), revokes anon access |
   | `0003_delete_account.sql` | `delete_account()` RPC without a code, still used by app builds up to 0.0.4. Drop it with a new migration once no shipped build calls it |
   | `0004_delete_account_reauth.sql` | `delete_account(code)`: **Delete account** in Settings only works with a code emailed by `supabase.auth.reauthenticate()` |

   Either paste each file into **SQL Editor**, or use the CLI:

   ```bash
   npx supabase login
   npx supabase link --project-ref <ref>
   npx supabase db push
   ```

3. Copy the project URL and **anon / publishable** key into `.env` ([Getting started](getting-started.md#2-configure-env)).

> `0003` and `0004` are required for the iOS App Store: Apple rejects apps that create accounts but can't delete them in-app.

## 2. Auth settings

- **Authentication → URL Configuration**
  - *Site URL*: the live website, `https://daily-checks.app`. Don't leave it on localhost: Supabase falls back to it for any link whose redirect isn't allowed, and the email link then points at `localhost`.
  - *Redirect URLs*: exact URLs only, no broad wildcards. Every sign-in link target must be listed (see [Sign-in flow](#sign-in-flow)):
    - `https://daily-checks.app/auth/callback` (website and iPhone app)
    - `dailychecks://auth/callback` (Mac app)
    - `http://localhost:5173/auth/callback` (development)
- **Email OTP expiry**: about 15 minutes.
- **Sign-ups**
  - Public service: keep *Allow new users to sign up* on, raise *Rate Limits → emails sent per hour* to fit your Resend plan, and consider CAPTCHA (Turnstile) under *Attack Protection* (needs CSP changes in `public/_headers` and `src-tauri/tauri.conf.json`).
  - Private use: turn sign-ups off once your devices are signed in.

## 3. Sign-in email through Resend

Supabase's built-in email sender is for testing only and heavily rate-limited, so sign-in emails go through [Resend](https://resend.com) SMTP.

1. **Resend → Domains**: add and verify your sending domain (DKIM plus the `send.` MX/SPF records).
2. **Resend → API Keys**: create a key with *Sending access*.
3. **Supabase → Authentication → Emails → SMTP Settings**:

   | Field | Value |
   |---|---|
   | Sender email | An address on the verified domain, e.g. `noreply@daily-checks.app` |
   | Sender name | `Daily Checks` |
   | Host | `smtp.resend.com` |
   | Port | `465` |
   | Username | `resend` |
   | Password | Your Resend API key (`re_…`) |

4. **Authentication → Email Templates**: include the one-time code in **both** of these templates. A new email address gets **Confirm signup**; an existing one gets **Magic Link**.

   ```html
   <h2>Sign in to Daily Checks</h2>
   <p>Your code: <strong>{{ .Token }}</strong></p>
   <p>Or <a href="{{ .ConfirmationURL }}">click here to sign in</a>.</p>
   ```

   Also check **Reauthentication**: it must contain `{{ .Token }}` (the default does). It's the code for **Delete account**.

   `{{ .ConfirmationURL }}` leads to the redirect URL the app asked for (see below). `verifyOtp({ type: 'email' })` accepts the code from either email.

The Resend key lives only in the Supabase dashboard. It never goes in `.env` or the repo.

## Sign-in flow

`signInWithOtp` sends one email with a link and a code. The client uses the **PKCE** flow (`flowType: 'pkce'` in `src/api/supabaseClient.ts`). The link carries a one-time code that only the browser or app that requested the email can exchange, because only it holds the matching secret. Another app that intercepts the link gets nothing.

| Where the email was requested | Link goes to (`emailRedirectTo`) | Opens |
|---|---|---|
| Web browser | `<this site>/auth/callback` | The site |
| iPhone app | `https://daily-checks.app/auth/callback` | The app, as a Universal Link. Without the app, the site, which can't finish the sign-in |
| Mac app | `dailychecks://auth/callback` | The installed app (custom URL scheme) |

`src/api/authLinks.ts` builds these URLs and parses them when they come back.

- **Browser:** `/auth/callback` (`src/pages/AuthCallback.tsx`) exchanges the code with `exchangeCodeForSession`. `detectSessionInUrl` is off, so this page is the only place the code is exchanged.
- **Native apps:** the deep-link plugin hands the URL to `src/components/DeepLinkSignIn.tsx`, which routes it to the same page.
- **Code:** typing the code (`verifyOtp`) always works, on any device. It's the fallback when the email is read somewhere other than where it was requested, which the callback page also explains.

Native setup:
- Universal Links: [iOS app](ios.md#sign-in-links-universal-links).
- URL scheme: [macOS app](macos.md#sign-in-links).

## Optional: local Supabase

For offline work with Docker: `npx supabase start` runs a local stack with the migrations applied, `npx supabase stop` stops it. Put the printed local URL and anon key in `.env.local` (it overrides `.env`; delete it to go back to the cloud). Local emails are captured at <http://127.0.0.1:54324>, no SMTP needed.

Problems? See [Troubleshooting → Sign-in](troubleshooting.md#sign-in-and-email).
