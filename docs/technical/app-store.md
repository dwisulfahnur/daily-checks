# App Store (iOS and Mac)

[← Docs home](../README.md) · [Technical docs](README.md)

Daily Checks ships to the App Store as **one listing** for iPhone and Mac (universal purchase). Both apps use the bundle ID **`app.dailychecks`**, team **`9Y249293ZB`**. The DMG from GitHub ([Releasing](releasing.md)) keeps going alongside it.

| | iPhone | Mac App Store | Mac DMG (website) |
|---|---|---|---|
| Signed with | Apple Distribution (Xcode automatic signing) | Apple Distribution + Mac Installer Distribution | Developer ID Application |
| Sandbox | always | yes (`src-tauri/appstore/Entitlements.plist`) | no |
| Package | `.ipa` | `.pkg` | `.dmg` |
| Command | `npm run appstore -- ios` | `npm run appstore -- mac` | `npm run release` |

The iOS app is **iPhone only** (`TARGETED_DEVICE_FAMILY = 1`). iPads run it in iPhone compatibility mode.

## One-time setup

### 1. Certificates

Xcode → *Settings → Accounts* → sign in with the Apple ID on team `9Y249293ZB` → **Manage Certificates…** → **+**, and add:

- **Apple Distribution**: signs both the iPhone app and the Mac App Store app.
- **Mac Installer Distribution**: signs the Mac `.pkg`. It shows up in Keychain as *3rd Party Mac Developer Installer*.

Check that they're installed:

```bash
security find-identity -v | grep -E "Apple Distribution|3rd Party Mac Developer Installer"
```

### 2. App ID

On [developer.apple.com → Identifiers](https://developer.apple.com/account/resources/identifiers/list), add an **App ID** (type *App*) with the explicit bundle ID `app.dailychecks`. One App ID covers both iOS and macOS. Under **Capabilities**, enable **Associated Domains** (for the iPhone app's sign-in links, see [iOS app](ios.md#sign-in-links-universal-links)). Existing provisioning profiles don't include a newly enabled capability: regenerate them afterwards. Xcode's automatic signing does this for iOS on the next build.

### 3. Mac App Store provisioning profile

On [Profiles](https://developer.apple.com/account/resources/profiles/list), add a profile:

1. Type: **Mac App Store Connect** (under *Distribution*).
2. App ID: `app.dailychecks`.
3. Certificate: your Apple Distribution certificate.

Download it and save it as `src-tauri/appstore/DailyChecks_Mac_App_Store.provisionprofile`. Profiles are git-ignored. The profile expires with the certificate, after a year; download a new one then.

iOS needs no manual profile: Xcode's automatic signing creates one during `tauri ios build`.

### 4. App Store Connect record

On [App Store Connect](https://appstoreconnect.apple.com) → **Apps** → **+ New App**:

- Platforms: **iOS** and **macOS** (both in one record).
- Name: *Daily Checks*. Primary language, and a SKU such as `daily-checks`.
- Bundle ID: `app.dailychecks`.

### 5. Upload key

App Store Connect → *Users and Access → Integrations → App Store Connect API* → **Team Keys** → generate a key with **Developer** access.

- Download `AuthKey_<KEY_ID>.p8` (it can be downloaded only once) and move it to `~/.appstoreconnect/private_keys/`. **Never** put it in the repo.
- Add the key ID and issuer ID to your shell profile (they aren't secret on their own):

  ```bash
  export ASC_KEY_ID=XXXXXXXXXX
  export ASC_ISSUER_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
  ```

## Build and upload

```bash
npm run appstore -- ios --upload     # iPhone → TestFlight
npm run appstore -- mac --upload     # Mac → TestFlight
```

Leave out `--upload` to only build:

- iOS: `src-tauri/gen/apple/build/arm64/Daily Checks.ipa`
- Mac: `release/DailyChecks-<build>.pkg`

What [`scripts/appstore.sh`](../../scripts/appstore.sh) does:

- **iOS:** runs `tauri ios build --export-method app-store-connect`, then `xcrun altool --upload-app --type ios`.
- **Mac:**
  1. Builds a universal `.app` with the overlay config [`src-tauri/tauri.appstore.conf.json`](../../src-tauri/tauri.appstore.conf.json). The overlay adds the sandbox entitlements and embeds the provisioning profile.
  2. Signs the `.app` with Apple Distribution.
  3. Wraps it with `productbuild` into a `.pkg` signed by the installer certificate.
  4. Uploads it with `altool --type macos`.
- **Both:** clears the Developer ID and notarization variables (`APPLE_SIGNING_IDENTITY`, `APPLE_ID`, …) for the run, so a DMG setup in your shell can't leak into an App Store build.

### Versions and build numbers

The version comes from `src-tauri/tauri.conf.json`, which `npm run release` bumps. Apple rejects an upload whose build number it has already seen for that version. So, either:

- bump the version first (`npm run release -- patch`), or
- re-upload the same version with a build suffix: `npm run appstore -- ios --upload --build-number 2` uploads `0.0.5` as build `0.0.5.2`.

## Configuration for the App Store

| File | Purpose |
|---|---|
| `src-tauri/tauri.conf.json` → `identifier` | `app.dailychecks`, shared by all builds |
| `src-tauri/tauri.conf.json` → `bundle.iOS.developmentTeam` | `9Y249293ZB`, used for iOS automatic signing |
| `src-tauri/Info.plist` | Merged into the Mac app: `ITSAppUsesNonExemptEncryption = false` (only HTTPS), so uploads skip the export-compliance question |
| `src-tauri/gen/apple/project.yml` | iOS settings: iPhone only, same encryption key. Regenerate with `xcodegen generate --spec project.yml` in `src-tauri/gen/apple` |
| `src-tauri/gen/apple/daily-checks_iOS/PrivacyInfo.xcprivacy` | iOS privacy manifest: no tracking; email and user content collected for app functionality |
| `src-tauri/tauri.appstore.conf.json` | Mac App Store overlay: `.app` only, entitlements, embedded profile |
| `src-tauri/appstore/Entitlements.plist` | App Sandbox + outgoing network (Supabase) + team/app identifiers |

If an upload email reports **ITMS-91053 (missing API declaration)**, add the API category and reason it names to `PrivacyInfo.xcprivacy`.

## Submitting for review

Ready-to-paste text for every field (name, subtitle, description, keywords, privacy answers, review notes) is in [App Store listing](app-store-listing.md).

1. **TestFlight first.** Install the build on your own iPhone and Mac from TestFlight and sign in once.
2. In App Store Connect, fill in for each platform:
   - **Screenshots**: iPhone 6.9" (1320 × 2868) and Mac (e.g. 2880 × 1800). For iPhone, the simulator works:
     ```bash
     xcrun simctl io booted screenshot iphone-1.png
     ```
   - **Privacy Policy URL**: the site's `/privacy` page. **Support URL**: the site's `/support` page (needs `VITE_CONTACT_EMAIL` set in the web build).
   - **App Privacy**: *Data not used for tracking*. Collected and linked to the user: **Email Address** and **Other User Content**, both for *App Functionality*.
   - **Category**: Productivity. **Age rating**: 4+.
3. **App Review Information → Sign-in required.** Reviewers can't receive codes sent to their own email, so give them a dedicated review mailbox:
   - Create a mailbox without two-factor authentication (e.g. a new Outlook or Proton address) and sign up for Daily Checks with it once.
   - In the review notes, give the mailbox address and password, and explain: *"Enter the email on the sign-in screen, then open the mailbox and type the 6-digit code from the Daily Checks email."*
4. Submit the iOS and macOS versions.

### Common rejection reasons

| Guideline | What to check |
|---|---|
| 2.1 App completeness | The reviewer could sign in: test the review mailbox right before submitting |
| 5.1.1(v) Account deletion | **Delete account** in the app works; needs migrations `0003` and `0004` ([Supabase setup](supabase.md)). It emails a code, so the reviewer needs the review mailbox for this too |
| 4.2 Minimum functionality | Apple may reject apps that feel like a website in a wrapper. Point out native features in the notes: Mac menu bar checklist, window that keeps running in the menu bar, safe-area-aware iPhone UI |
| 2.3 Accurate metadata | Screenshots show the real app, no mentions of other platforms' stores |

Problems? See [Troubleshooting](troubleshooting.md).
