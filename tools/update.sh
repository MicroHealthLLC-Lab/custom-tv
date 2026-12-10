#!/bin/bash
# Update the Home launcher on a TV from the MicroHealthLLC-Lab/custom-tv repo.
#
# The code of record is this Git repository (origin = MicroHealthLLC-Lab/custom-tv).
# This script fetches the newest released version from there, then builds, signs
# (with YOUR local Samsung Developer certificate) and installs it. The TV only ever
# runs a build you made on this machine; nothing is pulled from Samsung.
#
# Usage:
#   tools/update.sh <tv-ip>            Move to the latest release tag (or main if none) and install.
#   tools/update.sh <tv-ip> --check    Show installed vs. latest available; install nothing.
#   tools/update.sh <tv-ip> --ref <tag|branch|sha>   Install a specific version.
#
# Rollback is the sibling script: tools/rollback.sh
set -euo pipefail

TV="${1:-${TV_IP:-}}"
shift || true
MODE="install"; REF=""
while [ $# -gt 0 ]; do
  case "$1" in
    --check) MODE="check" ;;
    --ref) REF="${2:-}"; shift ;;
    *) echo "Unknown option: $1" >&2; exit 2 ;;
  esac
  shift
done
if [ -z "$TV" ]; then echo "Usage: tools/update.sh <tv-ip> [--check] [--ref <tag>]" >&2; exit 2; fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [ -n "$(git status --porcelain)" ]; then
  echo "Working tree has local changes. Commit or stash them before updating, so an update stays reversible." >&2
  exit 1
fi

echo "Fetching from origin (MicroHealthLLC-Lab/custom-tv)..."
git fetch --tags --prune origin >/dev/null 2>&1

CURRENT="$(git describe --tags --always 2>/dev/null || git rev-parse --short HEAD)"
# Latest release = highest semver-looking tag vX.Y.Z; fall back to origin/main.
LATEST_TAG="$(git tag -l 'v*' | sort -V | tail -n1)"
TARGET="${REF:-${LATEST_TAG:-origin/main}}"

echo "Installed here : $CURRENT"
echo "Latest release : ${LATEST_TAG:-'(none yet; origin/main is newest)'}"
echo "Would install  : $TARGET"

if [ "$MODE" = "check" ]; then exit 0; fi

echo "Checking out $TARGET ..."
git checkout -q "$TARGET"
echo "Building and installing on $TV ..."
"$ROOT/tools/install.sh" "$TV"
echo "Done. Installed $TARGET on $TV. To go back: tools/rollback.sh $TV"
