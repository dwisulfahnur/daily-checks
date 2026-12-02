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
2. In `src-tauri/tauri.conf.json`, add the team under `bundle`:

   ```json
   "iOS": { "developmentTeam": "9Y249293ZB" }
   ```

   (or set `APPLE_DEVELOPMENT_TEAM` in the environment).
3. Connect the phone, enable *Developer Mode* on it, and run:

   ```bash
   npx tauri ios dev --open    # opens Xcode; choose the phone as the run target
   ```

The phone loads the dev server over Wi-Fi: `tauri ios dev` passes the Mac's LAN address as `TAURI_DEV_HOST`, and `vite.config.ts` binds to it (HMR on port 5174).

## What's different on iOS

- Same as macOS: sign-in screen instead of the landing page, code-only sign-in.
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

iPhone apps can't be downloaded from a website; they go through Apple.

1. **Bundle ID.** The project currently uses `app.dailychecks.desktop`. It becomes permanent once registered in App Store Connect. To use a different iOS ID, set it in a `src-tauri/tauri.ios.conf.json` override and regenerate with `npx tauri ios init` **before** registering.
2. **Certificates.** iOS needs **Apple Distribution** (plus Apple Development for devices) and provisioning profiles. The **Developer ID** certificate used for the Mac DMG does not work for iOS.
3. **Build:** `npx tauri ios build` produces an `.ipa` to upload with Xcode's Organizer or Transporter.
4. **Review requirements:**
   - In-app account deletion (guideline 5.1.1(v)) — provided by **Delete account**, which needs migration `0003_delete_account.sql` applied ([Supabase setup](supabase.md)).
   - Apple may reject apps that are only a website in a wrapper (guideline 4.2). Native touches help.

Problems? See [Troubleshooting → iOS](troubleshooting.md#ios).
