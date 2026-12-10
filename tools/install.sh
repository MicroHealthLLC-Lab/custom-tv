#!/bin/bash
# Package, install and launch the Home app on the TV.
# Usage: tools/install.sh <tv-ip>   (or set TV_IP)
# Signs with the Tizen Studio certificate profile named in TVHOME_PROFILE (default: tv-home).
set -euo pipefail

TV="${1:-${TV_IP:-}}"
if [ -z "$TV" ]; then
  echo "Usage: tools/install.sh <tv-ip>   (or set TV_IP)" >&2
  exit 2
fi
# Accept only an IPv4 address or a plain hostname, so a value like "-x" can't be
# misread as an sdb/tizen flag (argument injection).
if ! printf '%s' "$TV" | grep -qE '^([0-9]{1,3}\.){3}[0-9]{1,3}$|^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$'; then
  echo "Refusing TV address '$TV': expected an IPv4 address or hostname." >&2
  exit 2
fi
PROFILE="${TVHOME_PROFILE:-tv-home}"
APP_ID="TvHomeLnch.Home"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TIZEN="$HOME/tizen-studio/tools/ide/bin/tizen"
SDB="$HOME/tizen-studio/tools/sdb"
BUILD="$ROOT/build"
export PATH="$HOME/tizen-studio/jdk/Contents/Home/bin:$PATH"

rm -rf "$BUILD"
mkdir -p "$BUILD/src"
cp -R "$ROOT/config.xml" "$ROOT/index.html" "$ROOT/icon.png" "$ROOT/css" "$ROOT/js" "$BUILD/src/"

# Detect the TV model and stamp build/src/js/model.js with the matched profile.
# Override with TVHOME_MODEL=<profile-key> to skip the network query.
DETECT="$ROOT/tools/detect-model.sh"
PROFILE_LINE="$("$DETECT" "$TV" --stamp "$BUILD/src" || true)"
PROFILE_KEY="$(printf '%s\n' "$PROFILE_LINE" | tail -n1 | awk '{print $1}')"
REQ_API="$(printf '%s\n' "$PROFILE_LINE" | tail -n1 | awk '{print $2}')"
if [ -n "${REQ_API:-}" ]; then
  # Keep config.xml's required_version in step with the profile (does not touch the repo copy).
  sed -i.bak -E "s/(required_version=\")[^\"]*(\")/\1$REQ_API\2/" "$BUILD/src/config.xml" && rm -f "$BUILD/src/config.xml.bak"
fi
echo "Packaging profile: ${PROFILE_KEY:-generic} (required API ${REQ_API:-2.3})"

"$TIZEN" cli-config "profiles.path=$HOME/tizen-studio-data/profile/profiles.xml" >/dev/null
"$TIZEN" package -t wgt -s "$PROFILE" -o "$BUILD" -- "$BUILD/src"
WGT="$(ls "$BUILD"/*.wgt)"

"$SDB" connect "$TV" >/dev/null
SERIAL="$TV:26101"
"$TIZEN" install -n "$(basename "$WGT")" -s "$SERIAL" -- "$BUILD"
"$TIZEN" run -p "$APP_ID" -s "$SERIAL"
