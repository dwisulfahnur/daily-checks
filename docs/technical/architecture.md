# Architecture

[← Docs home](../README.md) · [Technical docs](README.md)

## Layers

```
pages / components   React UI (Tailwind)
        │
      hooks          TanStack Query hooks, auth context
        │
       api           Supabase calls (no React)
        │
       core          Pure TypeScript domain logic (no React, no DOM, no Supabase)
```

Each layer only imports from the layers below it. `src/core` and `src/api` have no DOM or React dependencies, so they can move into a shared package for a React Native (Expo) app later.

## Folder layout

```
src/
  core/         types, dates, schedule, streaks + core.test.ts   → Scheduling & streaks doc
  api/          supabaseClient, profile, categories, tasks, completions, account
  hooks/        auth.tsx (session context), data.ts (query + mutation hooks)
  pages/        Today, History, Categories, Login, Landing, Legal, Setup
  components/   TaskForm, TaskItem, DayHeader, Modal, ProgressRing, DownloadSection,
                DesktopTraySync, PublicLayout, Logo
  platform.ts   Browser vs native app detection, Tauri bridge
  App.tsx       Routes and app shell (header, bottom nav, account menu)
supabase/       SQL migrations                                    → Data model doc
src-tauri/      Rust shell for macOS / iOS                        → macOS app, iOS app docs
scripts/        release.sh                                        → Releasing doc
public/         _headers (CSP), manifest.webmanifest, favicon
```

## Data flow

- **Queries** (`src/hooks/data.ts`): `useTasks`, `useCategories`, `useCompletions`, `useTimezone`. Each loads the whole set for the user once and caches it; screens filter in memory with `src/core` functions. The data is small (one person's checklist), so this keeps every screen instant.
- **Mutations**: `useSaveTask`, `useUpdateTask`, `useDeleteTask`, `useSaveCategory`, … invalidate the matching query on success.
- **Check / uncheck** (`useToggleCompletion`) is **optimistic**: the cache updates immediately, the request runs in the background, and the cache re-syncs afterwards (rolled back on error).

## Routing (`src/App.tsx`)

| Signed in? | Route | Page |
|---|---|---|
| No | `/` | Landing (web) or Login (native apps) |
| No | `/login` | Login |
| Any | `/privacy`, `/terms` | Legal pages |
| Yes | `/` | Today |
| Yes | `/history` | History |
| Yes | `/categories` | Categories |

Unknown paths redirect to `/`. Missing Supabase env vars show the **Setup** page.

## Platform detection (`src/platform.ts`)

The same bundle runs in a browser, the macOS app and the iOS app. Three flags decide platform-specific behaviour:

| Flag | True in | Controls |
|---|---|---|
| `isNativeApp` | macOS and iOS apps (Tauri) | Login instead of Landing at `/`; code-only sign-in; no "Back to home" link |
| `isMobileApp` | iOS / Android app | — (used to derive `isDesktop`) |
| `isDesktop` | macOS app (and future Windows/Linux) | Menu bar icon sync and its events |

`isNativeApp` checks for `__TAURI_INTERNALS__`. `isMobileApp` uses the user agent (iPads report "Macintosh", so a Mac UA with touch points counts as mobile).

Helpers that are no-ops outside the desktop app:

- `invokeDesktop(command, args)` — call a Rust command.
- `onDesktopEvent(name, handler)` — listen to an event from Rust; returns an unsubscribe function.

The Rust side and the menu bar messages are described in [macOS app](macos.md#how-the-menu-bar-talks-to-the-web-app).

## Styling

- Tailwind CSS v4 with a few custom utilities in `src/index.css` (`card`, `btn`, `btn-primary`, `btn-ghost`, `input`, `icon-btn`, `section-title`).
- Dark mode follows the system.
- Mobile-first: bottom navigation on small screens, top navigation from `sm`.
- Safe areas: `viewport-fit=cover` plus `env(safe-area-inset-*)` padding on the headers, bottom nav, sheets and login page, for notched iPhones.
- Inputs are 16px on phones, because iOS zooms into any focused input smaller than that.
