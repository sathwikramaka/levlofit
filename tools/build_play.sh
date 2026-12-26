#!/usr/bin/env bash
# Builds the signed app bundle for Google Play. Differences from the website's APK: no in-app updater, no permission to
# install apps, no update check. Nothing is uploaded; the owner does that in Play Console (docs/release/PLAY_RELEASE.md).
# Run from Git Bash at the repo root:  tools/build_play.sh
set -euo pipefail
cd "$(dirname "$0")/../app"

AAB=build/app/outputs/bundle/release/app-release.aab
rm -f "$AAB"
# Flutter's own look at the finished bundle fails on this computer ("failed to strip debug symbols") although it is
# right, so its result is not used: the bundle must exist and hold the symbols separately.
LEVLOFIT_PLAY=true flutter build appbundle --release --dart-define=LEVLOFIT_BACKEND=production --dart-define=LEVLOFIT_PLAY=true || true
FILES=$(unzip -l "$AAB") || { echo "The build made no bundle: see the lines above." >&2; exit 1; }
for lib in libflutter libapp; do
  grep -q "debugsymbols/arm64-v8a/$lib.so.sym" <<< "$FILES" || { echo "$lib still carries its debug symbols." >&2; exit 1; }
done

MANIFEST=$(find build/app/intermediates/merged_manifest/release -name AndroidManifest.xml | head -1)
[ -n "$MANIFEST" ] || { echo "No merged manifest found, so the permissions could not be checked." >&2; exit 1; }
if grep -qE "REQUEST_INSTALL_PACKAGES|\.updates\"" "$MANIFEST"; then echo "The updater is still in the Play build: do not upload it." >&2; exit 1; fi
echo "For Play Console: app/$AAB, version code $(grep -oE 'versionCode="[0-9]+"' "$MANIFEST" | grep -oE '[0-9]+')"
grep -oE 'uses-permission[^>]*android:name="[^"]*"' "$MANIFEST" | sed 's/.*name="/  /; s/"$//' | sort -u
