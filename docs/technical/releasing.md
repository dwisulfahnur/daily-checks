# Releasing

[← Docs home](../README.md) · [Technical docs](README.md)

This page covers the **macOS** release to GitHub. The web app deploys itself on every push to `main` ([Web deploy](deploy-web.md)); the App Store builds for iPhone and Mac have their own script ([App Store](app-store.md)).

## One command

```bash
npm run release -- patch          # 0.0.2 → 0.0.3
npm run release -- minor          # 0.0.2 → 0.1.0
npm run release -- 1.0.0 --draft  # explicit version, draft release
```

| Option | Effect |
|---|---|
| `--arm64` | Apple Silicon only (default: universal) |
| `--draft` | Create the GitHub release as a draft |
| `--yes` | Don't ask before pushing |

[`scripts/release.sh`](../../scripts/release.sh) runs these steps:

1. **Checks:** `gh` installed and signed in, on `main`, clean working tree, in sync with `origin/main`, `.env` has the Supabase variables, the tag doesn't exist yet, the Intel Rust target is installed.
2. **Bump** the version in `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`.
3. **Test and lint.**
4. **Build** the DMG (signed and notarized if the Apple variables are set) and copy it to `release/DailyChecks.dmg`.
5. **Ask** for confirmation.
6. **Commit** `Release vX.Y.Z`, tag it, push, and create the GitHub release with the DMG attached and generated notes.

If anything fails before the commit, the version files are restored.

The DMG always has the same name, so this link always serves the newest release (use it for `VITE_MAC_DOWNLOAD_URL`):

```
https://github.com/<owner>/<repo>/releases/latest/download/DailyChecks.dmg
```

## Signing and notarization

Without signing, macOS blocks the downloaded app. With these environment variables set, Tauri signs and notarizes during the build:

| Variable | Value |
|---|---|
| `APPLE_SIGNING_IDENTITY` | `Developer ID Application: <Name> (<TEAM_ID>)` |
| `APPLE_ID` | Your Apple ID email |
| `APPLE_PASSWORD` | An **app-specific** password (appleid.apple.com → Sign-In and Security) — not your Apple ID password |
| `APPLE_TEAM_ID` | Your 10-character team ID |

### One-time setup

1. **Apple Developer Program** membership ($99/year).
2. **Certificate.** In Keychain Access, create a certificate signing request. At developer.apple.com → *Certificates*, create a **Developer ID Application** certificate (G2 Sub-CA), download it, then import it:

   ```bash
   security import developerID_application.cer -k ~/Library/Keychains/login.keychain-db
   ```

   Make sure Apple's **Developer ID G2** intermediate certificate is installed too (`DeveloperIDG2CA.cer` from apple.com/certificateauthority). Check:

   ```bash
   security find-identity -v -p codesigning   # should list 1 valid "Developer ID Application" identity
   ```

3. **Store the app-specific password in the Keychain**, typed in your own terminal (never paste it into chats or files):

   ```bash
   security add-generic-password -a "<apple-id-email>" -s daily-checks-notarize -w
   ```

### Each release

```bash
export APPLE_SIGNING_IDENTITY="Developer ID Application: <Name> (<TEAM_ID>)"
export APPLE_ID="<apple-id-email>"
export APPLE_TEAM_ID="<TEAM_ID>"
export APPLE_PASSWORD="$(security find-generic-password -s daily-checks-notarize -w)"
npm run release -- patch
```

Check the credentials first with `xcrun notarytool history --apple-id "$APPLE_ID" --team-id "$APPLE_TEAM_ID" --password "$APPLE_PASSWORD"`.

## Never commit

`.env`, `.p12` certificates, the app-specific password, the Supabase service_role key, the Resend key, or build output (`dist/`, `src-tauri/target/`, `release/`, `*.dmg`). These are all covered by `.gitignore` or live outside the repo.

Problems? See [Troubleshooting → Signing](troubleshooting.md#macos-signing-and-notarization).
