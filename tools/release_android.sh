#!/usr/bin/env bash
# One-command Android release: bumps the version past the live one, builds the signed APK, rebuilds the site with it
# and deploys to Cloudflare Pages. Every installed version is then asked to update: 1.0.2+ apps read /version.json
# (min_build = this build, so the card cannot be dismissed), and the MIN_APP_BUILD secret makes the AI functions
# tell any older build, including 1.0.0 and 1.0.1, to download the new version. MIN_BUILD=<n> keeps older builds allowed.
# The version after x.y.9 is x.(y+1).0 and after x.9.9 is (x+1).0.0 (tools/next_version.sh, owner rule 2026-12-02).
# Run from Git Bash at the repo root after the app changes are committed:  tools/release_android.sh
# Then it commits the version bump, pushes the branch and publishes the same APK as a GitHub release vX.Y.Z (owner
# rule 2026-11-16: every release is on GitHub too). The push is never forced: if GitHub has moved on, it stops there.
# Needs the release keystore (app/android/key.properties), a wrangler login (npx wrangler login, once) and gh logged in.
# APK builds stay off CI on purpose: the keystore must never leave this machine (see .github/workflows/ci.yml).
set -euo pipefail
source "$(dirname "$0")/next_version.sh"   # before the cd, so a relative $0 still resolves
cd "$(dirname "$0")/.."

SITE=https://levlofit.pages.dev
live_build=$(curl -fsS "$SITE/version.json" | node -p 'JSON.parse(require("fs").readFileSync(0, "utf8")).build')

V=$(sed -n 's/^version: *//p' app/pubspec.yaml | tr -d '\r')
VERSION=${V%+*}
BUILD=${V#*+}
if [ "$BUILD" -le "$live_build" ]; then
  # Never reuse a version: phones and caches keep the old file under the same name.
  BUILD=$((live_build + 1))
  VERSION=$(next_version "$VERSION")   # each number runs 0 to 9: 1.1.9 -> 1.2.0, 1.9.9 -> 2.0.0 (owner rule 2026-12-02)
  sed -i "s/^version: .*/version: $VERSION+$BUILD/" app/pubspec.yaml
  sed -i "s/^const appVersion = .*/const appVersion = '$VERSION';/; s/^const appBuild = .*/const appBuild = $BUILD;/" \
    app/lib/app_version.dart
  echo "Version bumped to $VERSION+$BUILD (live is build $live_build)."
fi

(cd app && flutter test --no-pub test/release_helpers_test.dart \
  && flutter build apk --release --split-per-abi --dart-define=LEVLOFIT_BACKEND=production)

tools/build_site.sh
npx --yes wrangler pages deploy website/out --project-name levlofit --branch main

# The CDN can take a minute to serve the new file (release 1.1.6 stopped here once), so wait up to 2 minutes.
for try in $(seq 1 24); do
  served=$(curl -fsS "$SITE/version.json?$(date +%s)" | node -p 'JSON.parse(require("fs").readFileSync(0, "utf8")).build')
  [ "$served" = "$BUILD" ] && break
  sleep 5
done
[ "$served" = "$BUILD" ] || { echo "Deployed, but $SITE/version.json still says build $served after 2 minutes." >&2; exit 1; }
# Only now that the APK is live: older builds' coach, plan and body-check calls answer "update" (functions/_shared/rate.ts).
supabase secrets set "MIN_APP_BUILD=${MIN_BUILD:-$BUILD}" --project-ref ndeozgxowggkljluaccz

# GitHub release: the bump committed on its own, the branch pushed (never forced), the live APK attached.
# The living documents name the release they describe; without this the checks fail on the bump and on the release tag.
docs=(docs/product/{PRD,TRD,APP_FLOW,UI_UX_DESIGN_BRIEF,IMPLEMENTATION_PLAN}.md)
sed -i "s/^\(Last updated: \)[0-9-]*, for release [0-9.]*\./\1$(date +%F), for release $VERSION./" "${docs[@]}"
git add app/pubspec.yaml app/lib/app_version.dart "${docs[@]}"
git diff --cached --quiet || git commit -q -m "Release $VERSION (build $BUILD): version bump"
git push origin HEAD || { echo "Live, but the push was refused (GitHub has commits this branch lacks). Sort that out, then: gh release create v$VERSION ..." >&2; exit 1; }
PREV=$(git describe --tags --abbrev=0 HEAD^ 2>/dev/null || true)
OUT=website/out/download/levlofit-$VERSION.apk
SHA=$(sha256sum "$OUT" | cut -d' ' -f1)
SIZE=$(awk -v b="$(stat -c %s "$OUT")" 'BEGIN { printf "%.1f MB", b / 1000000 }')
NOTES=$(mktemp)
{
  echo "Levlofit $VERSION (build $BUILD) for Android, 64-bit phones (arm64-v8a)."
  echo
  echo "- File: levlofit-$VERSION.apk, $SIZE"
  echo "- SHA-256: $SHA"
  echo "- Signed with the Levlofit release key (CN=Levlofit, Hyderabad, IN)"
  echo "- Same file as $SITE/download/levlofit-$VERSION.apk"
  echo
  echo "Changes${PREV:+ since $PREV}:"
  git log --no-merges --format='- %s' ${PREV:+$PREV..}HEAD | grep -viE '^- (Release|Record|Release record)\b' | head -40 || true
  echo
  echo "iPhone: use the web app at $SITE/app/ (Safari, Share, Add to Home Screen)."
} > "$NOTES"
gh release create "v$VERSION" "$OUT" --target "$(git rev-parse HEAD)" --title "Levlofit $VERSION" --notes-file "$NOTES" --latest
rm -f "$NOTES"
echo "Live: Levlofit $VERSION (build $BUILD), site and GitHub release v$VERSION. Add a section to docs/release/RELEASE_RECORD.md."
