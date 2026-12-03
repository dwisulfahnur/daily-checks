# Getting started

[← Docs home](../README.md) · [Technical docs](README.md)

## Requirements

- Node.js 22+
- A Supabase project (free tier is fine) — see [Supabase setup](supabase.md)
- For the native apps only: Rust ([rustup.rs](https://rustup.rs)) and, for iOS, Xcode — see [macOS app](macos.md) and [iOS app](ios.md)

## 1. Install

```bash
npm install
cp .env.example .env
```

## 2. Configure `.env`

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co   # Project Settings → API
VITE_SUPABASE_ANON_KEY=<publishable / anon key>       # never the service_role / secret key
```

Optional variables:

| Variable | Effect |
|---|---|
| `VITE_CONTACT_EMAIL` | Contact address on the Privacy, Terms and Support pages. Set it for the live site: Apple requires contact details on the Support URL |
| `VITE_MAC_DOWNLOAD_URL` | Turns on the landing page's "Download for Mac" button |
| `VITE_WINDOWS_DOWNLOAD_URL` | Turns on the "Download for Windows" button |

Only variables prefixed with `VITE_` are bundled into the app, and anything bundled is public. Never put the Supabase service_role key or the Resend key in a `VITE_` variable. `.env` is git-ignored.

If the Supabase variables are missing, the app shows a **Setup needed** screen instead of crashing.

## 3. Run

```bash
npm run dev        # http://localhost:5173
```

Sign in with your email: click the link or type the code from the email. New accounts start with three categories: Home, Office, Personal Project.

### On your phone (same Wi-Fi)

```bash
npm run dev -- --host
```

Open the printed network URL on the phone and sign in with the **code** — the email link points to the Supabase *Site URL*, not your laptop.

## Next steps

- Understand the code: [Architecture](architecture.md)
- Day-to-day commands and commit rules: [Development workflow](development.md)
- Run as a native app: [macOS app](macos.md), [iOS app](ios.md)
