# Overview

[← Docs home](../README.md) · [Technical docs](README.md)

## What it does

- **Categories** — group tasks by area of life (Home, Office, Personal Project are created for every new account). Add, rename, recolor, reorder and archive them.
- **Recurring routines** — tasks that repeat every day or on chosen weekdays. They reset by themselves each morning.
- **One-off tasks** — tasks for a single date. Unfinished ones from earlier days appear in an **Overdue** list, where you can move them to today, complete or delete them.
- **Priority & due time** — tasks sort undone first, then by priority, then by due time. A due time that has passed is highlighted.
- **History & streaks** — a monthly heatmap of how much you finished each day, a streak for each routine, and overall / best streaks of "perfect" days.
- **No account needed** — signed out, data is saved on the device; signing in uploads it to the account.
- **Synced everywhere** — the same account on web, phone, Mac and iPhone.

## Platforms

| Platform | How it's delivered | Doc |
|---|---|---|
| Web | Static site on Cloudflare Workers (or Vercel) | [Web deploy](deploy-web.md) |
| Phone (PWA) | "Add to Home Screen" from the browser | [Web deploy](deploy-web.md#pwa) |
| macOS | Tauri app: DMG from GitHub Releases or the Mac App Store, menu bar icon | [macOS app](macos.md), [App Store](app-store.md) |
| iOS | Tauri app via TestFlight / App Store | [iOS app](ios.md), [App Store](app-store.md) |
| Windows | Not built yet (shown as "Coming soon" on the landing page) | — |

All platforms run the same web build (`dist/`); the native apps wrap it in the system WebView.

## Tech stack

| Area | Tool |
|---|---|
| UI | React 19, React Router, Tailwind CSS v4, lucide icons |
| Data fetching | TanStack Query (caching, optimistic check/uncheck) |
| Backend | Supabase: Postgres, Auth (email code / magic link), Row Level Security |
| Email | Resend SMTP for sign-in emails |
| Dates | date-fns plus small timezone helpers in `src/core/dates.ts` |
| Native apps | Tauri v2 (Rust) |
| Tooling | Vite, TypeScript, Vitest, oxlint |
| Hosting | Cloudflare Workers static assets |

## Key design ideas

1. **No cron job resets tasks.** A task is done for a day only if a completion row exists for that day, so a new day starts empty. See [Data model](data-model.md#how-the-daily-reset-works).
2. **Framework-free domain logic.** Scheduling and streak rules live in `src/core` as pure TypeScript with unit tests, so they can be reused by a future React Native app. See [Architecture](architecture.md).
3. **Security in the database.** Every table has Row Level Security; the client only ever holds the public anon key. See [Data model](data-model.md#row-level-security).
