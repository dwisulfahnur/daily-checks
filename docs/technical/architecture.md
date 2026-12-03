# Architecture

[← Docs home](../README.md) · [Technical docs](README.md)

## Layers

```
pages / components   React UI (Tailwind)
        │
      hooks          TanStack Query hooks, auth context
        │
       api           Supabase or local-storage calls (no React)
        │
       core          Pure TypeScript domain logic (no React, no DOM, no Supabase)
```

Each layer only imports from the layers below it. `src/core` and `src/api` have no DOM or React dependencies, so they can move into a shared package for a React Native (Expo) app later.

## Folder layout

```
src/
  core/         types, dates, schedule, streaks + core.test.ts   → Scheduling & streaks doc
  api/          supabaseClient, profile, categories, tasks, completions, account,
                backend (local vs cloud switch), localStore, sync (+ local.test.ts)
  hooks/        auth.tsx (session context), data.ts (query + mutation hooks)
  pages/        Today, History, Categories, Settings, Login, Landing, Legal, Setup
  components/   TaskForm, TaskItem, DayHeader, Modal, ProgressRing, DownloadSection,
                DesktopTraySync, PublicLayout, Logo, SignInForm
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

## Local and cloud mode

The app works without an account. Every function in `src/api` (except `account.ts` and `sync.ts`) checks `isCloud()` from `src/api/backend.ts`:

| Mode | When | Data goes to |
|---|---|---|
| **local** | Signed out, or signed in while this device's data is still uploading | `localStorage` key `dc.local.v1`, via `src/api/localStore.ts` |
| **cloud** | Signed in, nothing left to upload | Supabase |

Only `AuthProvider` (`src/hooks/auth.tsx`) switches mode, and it clears the TanStack Query cache whenever it does, so screens never mix the two stores. The hooks and pages don't know which mode is active.

- **Local store:** starts with the same three starter categories as a new account. It enforces the database's check constraints, so anything saved locally can be uploaded later. Signed out, the day follows the device's timezone.
- **Upload on sign-in:** when a session appears and the local store has changes, `uploadLocalData()` (`src/api/sync.ts`) runs before the switch to cloud. See [Data model → Data saved before sign-in](data-model.md#data-saved-before-sign-in).
  - The app stays in local mode until the upload finishes. Writes made meanwhile are sent on a further pass, except deletes and unchecks.
  - If the upload fails, the app stays local and Settings shows the error with **Try again** or **Discard**. It also retries on the next launch.
- **Sign out:** the app goes back to local mode. The local store is empty again after an upload, apart from the starter categories.

## Routing (`src/App.tsx`)

| Route | Page |
|---|---|
| `/` | Today. On the web, a first-time signed-out visitor sees **Landing** instead until they choose **Get started** (`hasStarted()` in `localStore.ts`) |
| `/history` | History |
| `/categories` | Categories |
| `/settings` | Settings: account, sign in / sign out, upload status, delete account |
| `/login` | Standalone sign-in page (redirects to `/` when signed in) |
| `/auth/callback` | Where emailed sign-in links land; finishes the sign-in ([Supabase → Sign-in flow](supabase.md#sign-in-flow)) |
| `/privacy`, `/terms` | Legal pages |
| `/support` | Public help page with FAQ and contact; the App Store Support URL |

Signed in or not, the same app shell and pages are used. Unknown paths redirect to `/`. Missing Supabase env vars show the **Setup** page.

## Platform detection (`src/platform.ts`)

The same bundle runs in a browser, the macOS app and the iOS app. Three flags decide platform-specific behaviour:

| Flag | True in | Controls |
|---|---|---|
| `isNativeApp` | macOS and iOS apps (Tauri) | Never shows Landing; sign-in links arrive as deep links (`DeepLinkSignIn`); no "Back to home" link |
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
