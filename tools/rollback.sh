#!/bin/bash
# Roll the Home launcher back to a previous version, or remove it entirely.
#
# Level 1 is always reversible. The strongest rollback is a full uninstall: the TV
# returns to Samsung's own Home screen with nothing of ours left on it. A version
# rollback reinstalls an earlier release from this repo (built and signed locally).
#
# Usage:
#   tools/rollback.sh <tv-ip> --list              List versions you can roll back to.
#   tools/rollback.sh <tv-ip> --to <tag|sha>      Reinstall that version.
#   tools/rollback.sh <tv-ip> --uninstall         Remove the app; TV reverts to Samsung Home.
#   tools/rollback.sh <tv-ip> --previous          Reinstall the previous release tag.
set -euo pipefail

TV="${1:-${TV_IP:-}}"
shift || true
ACTION=""; TARGET=""
while [ $# -gt 0 ]; do
  case "$1" in
    --list) ACTION="list" ;;
    --uninstall) ACTION="uninstall" ;;
    --previous) ACTION="previous" ;;
    --to) ACTION="to"; TARGET="${2:-}"; shift ;;
    *) echo "Unknown option: $1" >&2; exit 2 ;;
  esac
  shift
done
if [ -z "$TV" ] || [ -z "$ACTION" ]; then
  echo "Usage: tools/rollback.sh <tv-ip> [--list | --to <tag> | --previous | --uninstall]" >&2
  exit 2
fi
if ! printf '%s' "$TV" | grep -qE '^([0-9]{1,3}\.){3}[0-9]{1,3}$|^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$'; then
  echo "Refusing TV address '$TV': expected an IPv4 address or hostname." >&2; exit 2
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
APP_ID="TvHomeLnch.Home"
PKG_ID="TvHomeLnch"
SDB="$HOME/tizen-studio/tools/sdb"
git fetch --tags --prune origin >/dev/null 2>&1 || true

case "$ACTION" in
  list)
    echo "Current  : $(git describe --tags --always 2>/dev/null)"
    echo "Releases you can roll back to (newest last):"
    git tag -l 'v*' | sort -V | sed 's/^/  /' || true
    echo "Also: --uninstall  (remove the app; return to Samsung Home)"
    ;;
  uninstall)
    echo "Uninstalling $PKG_ID from $TV. The TV will use Samsung's Home screen afterward."
    "$SDB" connect "$TV" >/dev/null
    "$SDB" -s "$TV:26101" shell 0 vd_appuninstall "$PKG_ID" || \
      "$SDB" -s "$TV:26101" uninstall "$PKG_ID" || {
        echo "Automated uninstall failed. Remove it on the TV: Apps > hold the tile > Remove." >&2; exit 1; }
    echo "Removed. If you also set the Home button to this app (Level 2), run: tools/home-routing.py --set stock"
    ;;
  previous)
    PREV="$(git tag -l 'v*' | sort -V | tail -n2 | head -n1)"
    [ -n "$PREV" ] || { echo "No previous release tag found. Use --to <tag> or --list." >&2; exit 1; }
    echo "Rolling back to $PREV ..."
    git checkout -q "$PREV"; "$ROOT/tools/install.sh" "$TV"
    echo "Installed $PREV on $TV."
    ;;
  to)
    [ -n "$TARGET" ] || { echo "--to needs a tag or sha." >&2; exit 2; }
    echo "Reinstalling $TARGET ..."
    git checkout -q "$TARGET"; "$ROOT/tools/install.sh" "$TV"
    echo "Installed $TARGET on $TV."
    ;;
esac
