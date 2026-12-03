#!/usr/bin/env bash
# Build Daily Checks for the App Store and (optionally) upload it to App Store Connect.
#
#   npm run appstore -- <ios|mac> [--upload] [--build-number N]
#
#   npm run appstore -- ios --upload           # build the iPhone app, upload to TestFlight
#   npm run appstore -- mac --upload           # build the sandboxed Mac app, upload
#   npm run appstore -- ios --build-number 2   # 0.0.5 -> build 0.0.5.2 (re-upload same version)
#
# The version comes from src-tauri/tauri.conf.json. Every upload needs a build
# number Apple hasn't seen for that version: bump the version, or pass --build-number.
#
# Needs (see docs/technical/app-store.md):
#   iOS  Xcode signed in to team 9Y249293ZB (automatic signing)
#   mac  "Apple Distribution" + "3rd Party Mac Developer Installer" certificates in the
#        keychain, and src-tauri/appstore/DailyChecks_Mac_App_Store.provisionprofile
#   upload  ASC_KEY_ID and ASC_ISSUER_ID set, with AuthKey_<ASC_KEY_ID>.p8 in
#           ~/.appstoreconnect/private_keys/
set -euo pipefail

cd "$(dirname "$0")/.."

red() { printf '\033[31m%s\033[0m\n' "$*"; }
bold() { printf '\033[1m%s\033[0m\n' "$*"; }
die() { red "Error: $*" >&2; exit 1; }

PLATFORM="" UPLOAD=0 BUILD_NUMBER=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    ios | mac) PLATFORM="$1" ;;
    --upload) UPLOAD=1 ;;
    --build-number) shift; BUILD_NUMBER="${1:-}"; [[ "$BUILD_NUMBER" =~ ^[0-9]+$ ]] || die "--build-number needs a number" ;;
    -h | --help) sed -n '2,19p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) die "unknown argument $1" ;;
  esac
  shift
done
[[ -n "$PLATFORM" ]] || die "missing platform. Usage: npm run appstore -- <ios|mac> [--upload] [--build-number N]"

[[ -f .env ]] || die ".env not found (the build needs VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY)"
grep -q '^VITE_SUPABASE_URL=.\+' .env && grep -q '^VITE_SUPABASE_ANON_KEY=.\+' .env \
  || die ".env must set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY"

if [[ $UPLOAD == 1 ]]; then
  [[ -n "${ASC_KEY_ID:-}" && -n "${ASC_ISSUER_ID:-}" ]] || die "set ASC_KEY_ID and ASC_ISSUER_ID to upload"
  KEY_FOUND=0
  for dir in ./private_keys ~/private_keys ~/.private_keys ~/.appstoreconnect/private_keys; do
    [[ -f "$dir/AuthKey_$ASC_KEY_ID.p8" ]] && KEY_FOUND=1
  done
  [[ $KEY_FOUND == 1 ]] || die "AuthKey_$ASC_KEY_ID.p8 not found; put it in ~/.appstoreconnect/private_keys/"
fi

VERSION=$(node -p "require('./src-tauri/tauri.conf.json').version")
BUILD="$VERSION${BUILD_NUMBER:+.$BUILD_NUMBER}"

# The DMG release signs with Developer ID and notarizes from these variables;
# App Store builds must not, so drop them for this run.
unset APPLE_SIGNING_IDENTITY APPLE_CERTIFICATE APPLE_CERTIFICATE_PASSWORD \
  APPLE_ID APPLE_PASSWORD APPLE_TEAM_ID APPLE_API_KEY APPLE_API_ISSUER APPLE_API_KEY_PATH

upload() {
  bold "Uploading $2 to App Store Connect…"
  xcrun altool --upload-app --type "$1" --file "$2" --apiKey "$ASC_KEY_ID" --apiIssuer "$ASC_ISSUER_ID"
  bold "Uploaded. It appears in App Store Connect → TestFlight after Apple finishes processing."
}

if [[ $PLATFORM == ios ]]; then
  bold "Building iOS $VERSION (build $BUILD) for the App Store"
  npx tauri ios build --export-method app-store-connect ${BUILD_NUMBER:+--build-number "$BUILD_NUMBER"}
  IPA=$(ls -t src-tauri/gen/apple/build/arm64/*.ipa 2>/dev/null | head -1)
  [[ -n "$IPA" ]] || die "no .ipa found in src-tauri/gen/apple/build/arm64/"
  bold "Built $IPA"
  [[ $UPLOAD == 1 ]] && upload ios "$IPA"
  exit 0
fi

# ── Mac App Store ────────────────────────────────────────────────────────────
PROFILE=src-tauri/appstore/DailyChecks_Mac_App_Store.provisionprofile
[[ -f "$PROFILE" ]] || die "$PROFILE not found; download the Mac App Store profile from developer.apple.com"
rustup target list --installed | grep -q x86_64-apple-darwin \
  || die "universal build needs the Intel target. Run: rustup target add x86_64-apple-darwin"

APP_IDENTITY=$(security find-identity -v -p codesigning | sed -n 's/.*"\(Apple Distribution:.*\)"$/\1/p' | head -1)
INSTALLER_IDENTITY=$(security find-identity -v | sed -n 's/.*"\(3rd Party Mac Developer Installer:.*\)"$/\1/p' | head -1)
[[ -n "$APP_IDENTITY" ]] || die "no \"Apple Distribution\" certificate in the keychain"
[[ -n "$INSTALLER_IDENTITY" ]] || die "no \"3rd Party Mac Developer Installer\" (Mac Installer Distribution) certificate in the keychain"

bold "Building macOS $VERSION (build $BUILD) for the Mac App Store"
echo "  app signed with:       $APP_IDENTITY"
echo "  installer signed with: $INSTALLER_IDENTITY"
APPLE_SIGNING_IDENTITY="$APP_IDENTITY" npx tauri build \
  --target universal-apple-darwin --bundles app \
  --config src-tauri/tauri.appstore.conf.json \
  --config "{\"bundle\":{\"macOS\":{\"bundleVersion\":\"$BUILD\"}}}"

APP="src-tauri/target/universal-apple-darwin/release/bundle/macos/Daily Checks.app"
[[ -d "$APP" ]] || die "app bundle not found at $APP"
mkdir -p release
PKG="release/DailyChecks-$BUILD.pkg"
xcrun productbuild --sign "$INSTALLER_IDENTITY" --component "$APP" /Applications "$PKG"
bold "Built $PKG"
[[ $UPLOAD == 1 ]] && upload macos "$PKG"
exit 0
