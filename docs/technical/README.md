# Technical documentation

[← Docs home](../README.md)

For developers working on Daily Checks. Looking for how to *use* the app? See the [User guide](../user-guide/README.md).

## Start here

| Page | Read it when you want to… |
|---|---|
| [Overview](overview.md) | Understand the platforms, tech stack and key design ideas |
| [Getting started](getting-started.md) | Run the app on your machine |
| [Supabase setup](supabase.md) | Create the database, auth and sign-in email |

## How it works

| Page | Covers |
|---|---|
| [Architecture](architecture.md) | Code layout, layers, routing, platform detection |
| [Data model](data-model.md) | Tables, Row Level Security, how daily reset works |
| [Scheduling & streaks](scheduling-and-streaks.md) | Which tasks show on which day, overdue, streaks, timezones |

## Platforms

| Page | Covers |
|---|---|
| [Web deploy](deploy-web.md) | Cloudflare Workers / Vercel, security headers, PWA |
| [macOS app](macos.md) | Tauri desktop app, menu bar icon, building a DMG |
| [iOS app](ios.md) | Tauri iOS project, simulator, device |
| [App Store](app-store.md) | Publishing the iPhone and Mac apps: certificates, build, upload, review |
| [App Store listing](app-store-listing.md) | Copy-paste text for App Store Connect: description, keywords, privacy, review notes |
| [Releasing](releasing.md) | Signing, notarization, `npm run release` |

## Working on the code

| Page | Covers |
|---|---|
| [Development workflow](development.md) | Scripts, tests, lint, commit rules |
| [Troubleshooting](troubleshooting.md) | Known build, signing and setup errors and their fixes |
