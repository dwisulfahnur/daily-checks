#!/usr/bin/env bash
# Build the macOS app and publish it as a GitHub Release.
#
#   npm run release -- <version|patch|minor|major> [--arm64] [--draft] [--yes]
#
#   npm run release -- patch          # 0.1.0 -> 0.1.1
#   npm run release -- 0.2.0 --draft  # explicit version, release stays a draft
#
# Steps: check → bump version → test + lint → build DMG → commit + tag →
#        push → create GitHub Release with DailyChecks.dmg attached.
#
# The DMG gets a fixed name, so this link always serves the newest release:
#   https://github.com/<owner>/<repo>/releases/latest/download/DailyChecks.dmg
#
# Options:
#   --arm64  build for Apple Silicon only (default: universal, Apple Silicon + Intel)
#   --draft  create the release as a draft (not visible / not "latest" until published)
#   --yes    don't ask for confirmation before pushing
#
# Signing: if APPLE_SIGNING_IDENTITY (and the notarization vars APPLE_ID,
# APPLE_PASSWORD, APPLE_TEAM_ID) are set, Tauri signs and notarizes the app.
set -euo pipefail

cd "$(dirname "$0")/.."

ASSET_NAME="DailyChecks.dmg"
VERSION_FILES=(package.json package-lock.json src-tauri/tauri.conf.json src-tauri/Cargo.toml src-tauri/Cargo.lock)

red() { printf '\033[31m%s\033[0m\n' "$*"; }
bold() { printf '\033[1m%s\033[0m\n' "$*"; }
die() { red "Error: $*" >&2; exit 1; }

# ── Arguments ────────────────────────────────────────────────────────────────
BUMP="" UNIVERSAL=1 DRAFT=0 YES=0
for arg in "$@"; do
  case "$arg" in
    --arm64) UNIVERSAL=0 ;;
    --draft) DRAFT=1 ;;
    --yes | -y) YES=1 ;;
    -h | --help) sed -n '2,22p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    -*) die "unknown option $arg" ;;
    *) [[ -z "$BUMP" ]] || die "only one version argument allowed"; BUMP="$arg" ;;
  esac
done
[[ -n "$BUMP" ]] || die "missing version. Usage: npm run release -- <version|patch|minor|major> [--arm64] [--draft] [--yes]"

# ── Pre-flight checks ────────────────────────────────────────────────────────
command -v gh >/dev/null || die "GitHub CLI not found. Install it with: brew install gh && gh auth login"
gh auth status >/dev/null 2>&1 || die "GitHub CLI is not signed in. Run: gh auth login"

BRANCH=$(git rev-parse --abbrev-ref HEAD)
[[ "$BRANCH" == "main" ]] || die "releases are made from main (you're on $BRANCH)"
[[ -z "$(git status --porcelain)" ]] || die "working tree has uncommitted changes; commit or stash them first"
git fetch --quiet origin main
[[ "$(git rev-parse HEAD)" == "$(git rev-parse origin/main)" ]] || die "main is not in sync with origin/main; pull or push first"

[[ -f .env ]] || die ".env not found (the build needs VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY)"
grep -q '^VITE_SUPABASE_URL=.\+' .env && grep -q '^VITE_SUPABASE_ANON_KEY=.\+' .env \
  || die ".env must set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY"

if [[ $UNIVERSAL == 1 ]] && ! rustup target list --installed | grep -q x86_64-apple-darwin; then
  die "universal build needs the Intel target. Run: rustup target add x86_64-apple-darwin  (or pass --arm64)"
fi

# ── Work out the new version ─────────────────────────────────────────────────
CURRENT=$(node -p "require('./src-tauri/tauri.conf.json').version")
case "$BUMP" in
  patch | minor | major)
    VERSION=$(node -e '
      const [ma, mi, pa] = process.argv[1].split(".").map(Number)
      const v = { major: [ma + 1, 0, 0], minor: [ma, mi + 1, 0], patch: [ma, mi, pa + 1] }[process.argv[2]]
      console.log(v.join("."))' "$CURRENT" "$BUMP") ;;
  *) VERSION="${BUMP#v}" ;;
esac
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "version must look like 1.2.3 (got $VERSION)"
TAG="v$VERSION"
git rev-parse -q --verify "refs/tags/$TAG" >/dev/null && die "tag $TAG already exists"
git ls-remote --exit-code --tags origin "$TAG" >/dev/null 2>&1 && die "tag $TAG already exists on origin"

bold "Releasing $TAG (current: $CURRENT, $([[ $UNIVERSAL == 1 ]] && echo universal || echo arm64), $([[ $DRAFT == 1 ]] && echo draft || echo published))"
[[ -n "${APPLE_SIGNING_IDENTITY:-}" ]] || red "Note: APPLE_SIGNING_IDENTITY is not set, so the app will be unsigned (macOS warns users who download it)."

# If the script stops after bumping but before committing, put the version files back.
BUMPED=0 COMMITTED=0
restore() {
  if [[ $BUMPED == 1 && $COMMITTED == 0 ]]; then
    red "Stopped before committing; restoring version files."
    git checkout -- "${VERSION_FILES[@]}" 2>/dev/null || true
  fi
}
trap restore EXIT

# ── Bump version everywhere ──────────────────────────────────────────────────
BUMPED=1
npm version "$VERSION" --no-git-tag-version --allow-same-version >/dev/null
node -e '
  const fs = require("fs"), p = "src-tauri/tauri.conf.json"
  const c = JSON.parse(fs.readFileSync(p, "utf8")); c.version = process.argv[1]
  fs.writeFileSync(p, JSON.stringify(c, null, 2) + "\n")' "$VERSION"
# First `version = ` line in Cargo.toml is the [package] version.
sed -i '' "1,/^version = /s/^version = \".*\"/version = \"$VERSION\"/" src-tauri/Cargo.toml

# ── Test, lint, build ────────────────────────────────────────────────────────
bold "Running tests and lint…"
npm test --silent
npm run lint --silent

bold "Building the macOS app…"
if [[ $UNIVERSAL == 1 ]]; then
  npx tauri build --target universal-apple-darwin
  BUNDLE_DIR="src-tauri/target/universal-apple-darwin/release/bundle/dmg"
else
  npx tauri build
  BUNDLE_DIR="src-tauri/target/release/bundle/dmg"
fi
DMG=$(ls -t "$BUNDLE_DIR"/*_"$VERSION"_*.dmg 2>/dev/null | head -1)
[[ -n "$DMG" ]] || die "no DMG for $VERSION found in $BUNDLE_DIR"

mkdir -p release
cp "$DMG" "release/$ASSET_NAME"
bold "Built release/$ASSET_NAME ($(du -h "release/$ASSET_NAME" | cut -f1))"

# ── Confirm, then commit, tag, push, release ─────────────────────────────────
if [[ $YES == 0 ]]; then
  printf 'Commit, tag %s, push to origin and create the GitHub release? [y/N] ' "$TAG"
  read -r answer
  [[ "$answer" =~ ^[Yy]$ ]] || { echo "Cancelled. The DMG is still in release/."; exit 1; }
fi

git add "${VERSION_FILES[@]}"
git commit --quiet -m "Release $TAG"
git tag -a "$TAG" -m "Daily Checks $TAG"
COMMITTED=1

git push --quiet origin main
git push --quiet origin "$TAG"

RELEASE_ARGS=(--title "Daily Checks $TAG" --generate-notes --verify-tag)
[[ $DRAFT == 1 ]] && RELEASE_ARGS+=(--draft)
gh release create "$TAG" "release/$ASSET_NAME" "${RELEASE_ARGS[@]}"

REPO=$(gh repo view --json nameWithOwner -q .nameWithOwner)
bold "Done: $TAG"
echo "Release page:   https://github.com/$REPO/releases/tag/$TAG"
[[ $DRAFT == 1 ]] && echo "It's a draft: publish it on the release page to make it the latest download."
echo "Latest download: https://github.com/$REPO/releases/latest/download/$ASSET_NAME"
