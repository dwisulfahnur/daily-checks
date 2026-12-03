# Troubleshooting

[← Docs home](../README.md) · [Technical docs](README.md)

## Sign-in and email

**"Error sending confirmation email"**
Check **Supabase → Logs → Auth Logs** for the SMTP error. Usual causes: the sender address isn't on the Resend-verified domain, the SMTP username isn't `resend`, or the API key is wrong. See [Supabase setup](supabase.md#3-sign-in-email-through-resend).

**The email has a link but no code**
Add `{{ .Token }}` to both the **Magic Link** and the **Confirm signup** templates. A first sign-in with a new email uses Confirm signup ("Confirm your signup"), so it's easy to miss. The native apps can only sign in with the code.

**The email link opens the browser instead of the app**
Expected on macOS, iOS and the installed PWA. Type the code instead.

**The app shows "Setup needed"**
`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are missing from `.env` (or from the Cloudflare build variables). Restart the dev server after editing `.env`.

## macOS app

**"Daily Checks can't be opened" / "is damaged"**
The build is unsigned. Use **System Settings → Privacy & Security → Open Anyway**, or `xattr -cr "/Applications/Daily Checks.app"`. For public downloads, sign it ([Releasing](releasing.md)).

**Two menu bar icons**
More than one copy is running (e.g. `/Applications` and `src-tauri/target/...`). Quit the extras.

**The menu bar icon disappeared after editing `Cargo.toml`**
The Tauri CLI rewrites the `tauri` crate features from `tauri.conf.json`. Keep the tray declared under `app.trayIcon` instead of adding features by hand.

**`@tauri-apps/api` version mismatch warning**
The npm package must match the Rust `tauri` crate's minor version. It's pinned with `~2.12`; bump both together.

## macOS signing and notarization

**Importing the `.cer` fails with error -25294**
Import it into the login keychain from the terminal:

```bash
security import developerID_application.cer -k ~/Library/Keychains/login.keychain-db
```

**The identity shows as invalid / "0 valid identities"**
Apple's Developer ID **G2** intermediate certificate is missing. Download `DeveloperIDG2CA.cer` from apple.com/certificateauthority and import it the same way, then check `security find-identity -v -p codesigning`.

**Notarization fails with HTTP 401 "Invalid credentials"**
`APPLE_PASSWORD` is empty or wrong. It must be an app-specific password. Check `echo ${#APPLE_PASSWORD}` (should be 19), then `xcrun notarytool history …` ([Releasing](releasing.md#each-release)).

**`security add-generic-password`: "The specified item already exists in the keychain"**
Delete the old item first, then add it again:

```bash
security delete-generic-password -s daily-checks-notarize
security add-generic-password -a "<apple-id-email>" -s daily-checks-notarize -w
```

**The release stopped with "restoring version files"**
Nothing was committed; the version bump was undone. Fix the error above it and run the release again.

## iOS

**`xcodebuild requires Xcode, but active developer directory … is a command line tools instance`**
Install Xcode, then `sudo xcode-select -s /Applications/Xcode.app/Contents/Developer`.

**`SDK "iphonesimulator" cannot be located`**
Same cause: full Xcode isn't selected, or the iOS Simulator component isn't installed (*Xcode → Settings → Components*).

**`tauri ios init`: "`sudo` is required to install cocoapods using gem"**
Install CocoaPods with Homebrew instead, then run `npx tauri ios init` again:

```bash
brew install cocoapods
```

**"No code signing certificates found"**
Only matters for real devices. Simulator builds don't need signing. For a device, see [iOS app → Run on a real iPhone](ios.md#run-on-a-real-iphone).

**The app shows a blank screen in the simulator**
A debug build loads from the Vite dev server. Run `npm run dev` (or use `npx tauri ios dev`, which starts it for you).

**Live reload doesn't connect on a physical iPhone**
The phone must be on the same Wi-Fi as the Mac. If it still fails, check that the app's CSP (`src-tauri/tauri.conf.json`) allows the dev server's WebSocket.

**The iOS app icon is Tauri's default logo**
Regenerate the iOS icon set from `src-tauri/app-icon-ios.svg` ([iOS app → App icon](ios.md#app-icon)).
