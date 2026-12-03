# Web deploy

[← Docs home](../README.md) · [Technical docs](README.md)

The web app is a static build (`npm run build` → `dist/`) with an SPA fallback.

## Cloudflare Workers (current host)

Pushing to `main` triggers a Cloudflare rebuild of the live site.

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Variables | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `NODE_VERSION=22` (plus any optional `VITE_*`, see [Getting started](getting-started.md#2-configure-env)) |

[`wrangler.jsonc`](../../wrangler.jsonc) serves `dist/` as static assets, with `not_found_handling: "single-page-application"` so `/history` works on reload.

To show the Mac download button, set `VITE_MAC_DOWNLOAD_URL` to the always-latest release link:

```
https://github.com/<owner>/<repo>/releases/latest/download/DailyChecks.dmg
```

## Vercel (alternative)

Build command `npm run build`, output `dist`, the two `VITE_SUPABASE_*` variables. [`vercel.json`](../../vercel.json) holds the SPA rewrite and the security headers.

## After deploying

In Supabase → **Authentication → URL Configuration**, set *Site URL* to the deployed URL and add it to *Redirect URLs* (keep `http://localhost:5173` for local development).

## Security headers

[`public/_headers`](../../public/_headers) is copied into `dist/` and applied by Cloudflare:

- **CSP**: only same-origin scripts, styles and fonts; network access only to `*.supabase.co` (HTTPS and WebSocket); no framing.
- `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, a strict referrer policy, and camera / microphone / geolocation disabled.

The native apps don't use this file; their CSP is in `src-tauri/tauri.conf.json`. When you add a new external service, update **both**.

## PWA

[`public/manifest.webmanifest`](../../public/manifest.webmanifest) makes the site installable: **Share → Add to Home Screen** on iPhone, **Install app** on Android/Chrome. It opens standalone, without browser chrome. Sign in with the code, since email links open the normal browser.

## Landing page

Signed-out visitors on the web see `src/pages/Landing.tsx`, including the **Get it on every device** download section (`src/components/DownloadSection.tsx`). It highlights the card for the visitor's platform and shows "Coming soon" for any platform whose download URL isn't set.

## Apple app site association

[`public/.well-known/apple-app-site-association`](../../public/.well-known/apple-app-site-association) lets the iPhone app open sign-in links (`/auth/callback`) on this domain ([iOS app](ios.md#sign-in-links-universal-links)). It must be served at exactly `https://daily-checks.app/.well-known/apple-app-site-association`, over HTTPS, as JSON with no redirect. `public/_headers` sets its `Content-Type`.
