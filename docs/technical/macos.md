# macOS app

[← Docs home](../README.md) · [Technical docs](README.md)

[`src-tauri/`](../../src-tauri/) wraps the web build in a native window using Tauri v2 and the system WebKit. The DMG is about 3 MB.

## Requirements

- Rust: `curl https://sh.rustup.rs -sSf | sh`
- For universal (Apple Silicon + Intel) builds: `rustup target add x86_64-apple-darwin`
- `.env` with the Supabase variables — they're baked in at build time, as for the web

## Commands

| Command | Does |
|---|---|
| `npm run desktop:dev` | Run the app against the Vite dev server, with live reload |
| `npm run desktop:build` | Build an Apple Silicon DMG in `src-tauri/target/release/bundle/dmg/` |
| `npm run desktop:build:universal` | One DMG for Apple Silicon and Intel |
| `npm run release -- patch` | Full signed release to GitHub — see [Releasing](releasing.md) |

## What's different from the web

- Opens on Today instead of the landing page. Signs in from Settings with the email's **code** or **link** (see [Sign-in links](#sign-in-links)).
- **Closing the window hides it**; the app keeps running in the menu bar. Click the Dock icon or use the menu bar to bring it back. Quit with ⌘Q or **Quit Daily Checks**.
- Window: 1000×760, minimum 380×560. Requires macOS 11+.

## Menu bar icon

A checkmark icon sits in the menu bar while the app runs. Its menu:

```
Today's Tasks (3/5)  ▸   ☑ Water plants
                         ☐ Standup  ·  09:30
                         …
───────────
New Task…
Open Daily Checks
───────────
Quit Daily Checks        ⌘Q
```

- **Today's Tasks** lists today's tasks with checkmarks; clicking one checks or unchecks it. It shows "Loading…" or "Nothing scheduled today" when there's nothing to list. It works signed out too, with the tasks saved on the Mac. (The Rust side still has a "Sign in to see your tasks" state for `tasks: null`, which the web app no longer sends.) After 30 tasks, a "N more in the app…" item opens the window.
- **New Task…** opens the window on Today with the new-task form open.
- The list refreshes when you change tasks in the app, every 2 minutes (to pick up changes from other devices), and at midnight.

The icon is a template image, so macOS tints it for light and dark menu bars. Source: `src-tauri/tray-icon.svg` → `src-tauri/icons/tray.png` (44×44):

```bash
npx tauri icon src-tauri/tray-icon.svg -o <tmp-dir> -p 44   # then copy the 44px PNG to icons/tray.png
```

The tray is declared in `tauri.conf.json` under `app.trayIcon`. Keep it there: the Tauri CLI rewrites the `tauri` crate's Cargo features from the config, and the tray only gets compiled in when the config declares it.

## How the menu bar talks to the web app

The menu lives in Rust (`src-tauri/src/lib.rs`, module `desktop`), but the tasks live in the web app. They exchange messages:

| Direction | Message | Purpose |
|---|---|---|
| Web → Rust | command `set_tray_tasks({ tasks })` | Rebuild the menu. `tasks: null` means signed out |
| Rust → Web | event `toggle-task` (task id) | A task was clicked in the menu |
| Rust → Web | event `new-task` | **New Task…** was clicked |

On the web side:

- `src/components/DesktopTraySync.tsx` (mounted only when `isDesktop`) computes today's tasks, sends them with `set_tray_tasks`, and handles `toggle-task` using the same optimistic toggle as the UI.
- `AppShell` in `src/App.tsx` listens for `new-task` and navigates to Today with `state: { newTask }`, which `src/pages/Today.tsx` turns into an open form.

All menu bar code is behind `#[cfg(desktop)]`, so the iOS build doesn't include it ([iOS app](ios.md)).

## App icon

`src-tauri/app-icon.svg` is the source for `src-tauri/icons/*` (macOS style: a rounded square with transparent margins):

```bash
npx tauri icon src-tauri/app-icon.svg
```

## Configuration (`src-tauri/tauri.conf.json`)

| Key | Value / note |
|---|---|
| `identifier` | `app.dailychecks`, shared with the iOS and Mac App Store apps. macOS ties app data (the sign-in session) to it — don't change it again. Versions up to 0.0.4 used `app.dailychecks.desktop`, so their users sign in once after updating |
| `version` | Bumped by `npm run release`; keep it equal to `package.json` |
| `app.security.csp` | The app's CSP (allows Supabase and Tauri IPC). Keep in sync with `public/_headers` |
| `bundle.targets` | `app`, `dmg` |
| `bundle.macOS.minimumSystemVersion` | `11.0` |

## Unsigned builds

macOS blocks unsigned apps that were downloaded ("can't be opened" / "is damaged"). For local testing, allow it under **System Settings → Privacy & Security → Open Anyway**, or run:

```bash
xattr -cr "/Applications/Daily Checks.app"
```

Public downloads should be signed and notarized — see [Releasing](releasing.md).

## Sign-in links

Sign-in emails requested in the Mac app link to `dailychecks://auth/callback?code=…`. The scheme is registered in `tauri.conf.json` → `plugins.deep-link.desktop.schemes`, which puts `CFBundleURLTypes` in the app's Info.plist. Clicking the link opens the app (showing its window if it was hidden in the menu bar), and `DeepLinkSignIn` finishes the sign-in ([Supabase → Sign-in flow](supabase.md#sign-in-flow)).

- macOS only registers the scheme for a **bundled app**, ideally installed in `/Applications`. Under `npm run desktop:dev` the link does nothing; use the code.
- Test with `open 'dailychecks://auth/callback?code=test'`: the app should come forward and show "This sign-in link didn't work".
- Some mail apps (e.g. Gmail in a browser) warn about or block non-`https` links. Apple Mail opens them. The code always works.
- No sandbox entitlement is needed for a URL scheme, so the Mac App Store build works the same.
