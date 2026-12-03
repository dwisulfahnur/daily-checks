# iOS app

[← Docs home](../README.md) · [Technical docs](README.md)

The iOS app is the same Tauri project as the [macOS app](macos.md), built for iPhone and iPad. The generated Xcode project lives in [`src-tauri/gen/apple/`](../../src-tauri/gen/apple/) and is committed (its `build/`, `Externals/` and `xcuserdata/` folders are git-ignored).

## Requirements

1. **Xcode** from the App Store, then:

   ```bash
   sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
   sudo xcodebuild -license accept
   ```

   Open Xcode once and add the **iOS Simulator** under *Settings → Components*.
2. Rust iOS targets:

   ```bash
   rustup target add aarch64-apple-ios aarch64-apple-ios-sim
   ```

3. CocoaPods and XcodeGen via Homebrew (install CocoaPods with brew, not `gem`, which needs sudo):

   ```bash
   brew install cocoapods xcodegen
   ```

## Run in the simulator

```bash
npx tauri ios dev            # pick a simulator; live reload from Vite
```

No signing is needed for the simulator. To produce a simulator build without the dev loop:

```bash
npx tauri ios build --debug --target aarch64-sim
# → src-tauri/gen/apple/build/arm64-sim/Daily Checks.app
```

A **debug** build loads pages from the Vite dev server, so `npm run dev` must be running when you open it.

## Run on a real iPhone

1. Xcode → *Settings → Accounts*: sign in with your Apple ID (team `9Y249293ZB`). Xcode creates an **Apple Development** certificate.
2. The team is already set in `src-tauri/tauri.conf.json` under `bundle.iOS.developmentTeam` (`9Y249293ZB`).
3. Connect the phone, enable *Developer Mode* on it, and run:

   ```bash
   npx tauri ios dev --open    # opens Xcode; choose the phone as the run target
   ```

The phone loads the dev server over Wi-Fi: `tauri ios dev` passes the Mac's LAN address as `TAURI_DEV_HOST`, and `vite.config.ts` binds to it (HMR on port 5174).

## What's different on iOS

- Same as macOS: no landing page. Sign in with the code or the email link (see below).
- **No menu bar features.** The Rust tray, menu and hide-on-close code is compiled only for desktop (`#[cfg(desktop)]`). On iOS, `set_tray_tasks` is an empty stub, and the web app doesn't call it because `isDesktop` is false (see [Architecture](architecture.md#platform-detection-srcplatformts)).
- Layout respects the notch and home indicator (`viewport-fit=cover` + safe-area insets), and inputs are 16px so iOS doesn't zoom in on focus.

## App icon

iOS needs a full-bleed square with **no transparency** — iOS rounds the corners itself, and App Store Connect rejects icons with an alpha channel. So iOS has its own source, `src-tauri/app-icon-ios.svg`:

```bash
npx tauri icon src-tauri/app-icon-ios.svg -o <tmp-dir>
cp <tmp-dir>/ios/*.png src-tauri/gen/apple/Assets.xcassets/AppIcon.appiconset/
# remove the alpha channel
cd src-tauri/gen/apple/Assets.xcassets/AppIcon.appiconset
for f in *.png; do sips -s format jpeg "$f" --out /tmp/flat.jpg >/dev/null && sips -s format png /tmp/flat.jpg --out "$f" >/dev/null; done
```

Don't run `npx tauri icon` on this SVG without `-o`: it would overwrite the macOS icons too.

## Publishing (TestFlight / App Store)

iPhone apps can't be downloaded from a website; they go through Apple. The app is iPhone only, with bundle ID `app.dailychecks`. Certificates, App Store Connect, build and upload (`npm run appstore -- ios --upload`) and review: see [App Store](app-store.md).

Problems? See [Troubleshooting → iOS](troubleshooting.md#ios).

## Sign-in links (Universal Links)

Sign-in emails requested in the iPhone app link to `https://daily-checks.app/auth/callback?code=…`. iOS opens that link in the app instead of Safari, and the app finishes the sign-in ([Supabase → Sign-in flow](supabase.md#sign-in-flow)).

| Piece | Where |
|---|---|
| Link pattern | `tauri.conf.json` → `plugins.deep-link.mobile` (host `daily-checks.app`, path `/auth/callback`) |
| Entitlement | `com.apple.developer.associated-domains` = `applinks:daily-checks.app` in `gen/apple/daily-checks_iOS/daily-checks_iOS.entitlements` |
| Website file | [`public/.well-known/apple-app-site-association`](../../public/.well-known/apple-app-site-association), app ID `9Y249293ZB.app.dailychecks`, served as JSON (`public/_headers`) |
| App ID capability | developer.apple.com → Identifiers → `app.dailychecks` → **Associated Domains** enabled (see [App Store](app-store.md#2-app-id)) |

- Check the file Apple sees: `curl -v https://app-site-association.cdn-apple.com/a/v1/daily-checks.app`. Apple's CDN caches it, so a change can take a while to show up.
- Universal Links only open the app when they're **tapped** in another app, like Mail. Pasting the link into Safari's address bar opens the website.
- Test on a device (or the simulator) with the app installed, after the website with the file is deployed.
