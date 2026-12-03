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
  - *Site URL*: your deployed URL (use `http://localhost:5173` while developing).
  - *Redirect URLs*: exact URLs only — the deployed URL and `http://localhost:5173`. Avoid broad wildcards.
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

   The code is how the macOS and iOS apps sign in: there, the email link would open the browser instead of the app. `verifyOtp({ type: 'email' })` accepts the code from either email.

The Resend key lives only in the Supabase dashboard. It never goes in `.env` or the repo.

## Sign-in flow

| Where | What the user does |
|---|---|
| Web browser | Click the link **or** type the code |
| macOS / iOS app | Type the code (the app sends no redirect URL) |

Both use `supabase.auth.signInWithOtp`, then `verifyOtp` for the code. See `src/pages/Login.tsx`.

## Optional: local Supabase

For offline work with Docker: `npx supabase start` runs a local stack with the migrations applied, `npx supabase stop` stops it. Put the printed local URL and anon key in `.env.local` (it overrides `.env`; delete it to go back to the cloud). Local emails are captured at <http://127.0.0.1:54324>, no SMTP needed.

Problems? See [Troubleshooting → Sign-in](troubleshooting.md#sign-in-and-email).
