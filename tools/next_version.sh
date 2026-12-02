#!/usr/bin/env bash
# The next release version (owner rule 2026-12-02). Each number runs 0 to 9: after x.y.9 comes x.(y+1).0, and after
# x.9.9 comes (x+1).0.0. So 1.1.8 -> 1.1.9 -> 1.2.0, and 1.9.9 -> 2.0.0 (pubspec needs three parts, so "2.0" is 2.0.0).
# Sourced by tools/release_android.sh; tested by tools/next_version.test.mjs.
next_version() {
  local major minor patch
  [[ "$1" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "next_version: not X.Y.Z: $1" >&2; return 1; }
  IFS=. read -r major minor patch <<<"$1"
  major=$((10#$major)) minor=$((10#$minor)) patch=$((10#$patch))
  if [ "$patch" -eq 9 ]; then
    patch=0
    if [ "$minor" -eq 9 ]; then
      minor=0
      major=$((major + 1))
    else
      minor=$((minor + 1))
    fi
  else
    patch=$((patch + 1))
  fi
  echo "$major.$minor.$patch"
}
