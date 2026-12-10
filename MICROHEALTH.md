# MicroHealthLLC-Lab fork notes

This is MicroHealthLLC-Lab's fork of [berteotti/custom-tv](https://github.com/berteotti/custom-tv),
a custom Home screen app for Samsung Tizen TVs. It tracks upstream and adds a model registry,
model detection, and update/rollback tooling so the same launcher can be kept current across
several TVs — with the app's code coming from this repo, not from Samsung.

**Scope:** this fork is used at **Level 1 only** — the launcher is installed as an ordinary
Samsung *Developer Mode* app. It does not replace or modify the TV's firmware, and it does not
change where the TV gets its own system/firmware updates. Samsung firmware (and its security
patches) stays exactly as it is. "Updates come from this repo" means the **launcher app's** code
comes from here; it is built and signed locally and side-loaded onto the TV.

> Level 2 and Level 3 (the Home-button takeover and the privacy/root extras) are **not used** in
> this fork's workflow. Their upstream tooling is still present but untouched. Don't run them unless
> you have read the upstream guides in `docs/` fully and accept the risk they describe.

## Why not custom firmware

Samsung TVs run only firmware Samsung has signed; altering it is the most likely way to brick a set
and does not carry across models. Installing the launcher as a Developer Mode app gets the ad-free,
custom Home experience with a clean undo (uninstall) and no firmware risk. For ad/telemetry blocking
across every TV without touching any of them, use network-level DNS filtering on the router instead.

## What this fork adds

| Area | What | Files |
| --- | --- | --- |
| Multi-model | A registry of supported TVs and per-model settings | `models/registry.json`, `models/README.md` |
| Model detection | Reads a TV's reported model and picks its profile; stamps `js/model.js` into the build | `tools/detect-model.sh`, `js/model.js` |
| Install | Detects the model and sets `config.xml` `required_version` to match the profile | `tools/install.sh` (patched) |
| Update | Pulls the newest release from this repo, builds, signs locally, installs | `tools/update.sh` |
| Rollback | Reinstall any earlier release, or uninstall entirely (back to Samsung Home) | `tools/rollback.sh` |
| Hardening | Coerce the one un-coerced weather field; validate the TV-IP argument | `js/main.js`, `tools/install.sh` |

A security review of the whole repo (web app, install tooling, config.xml, the vendored root tool)
found **no critical or high issues** and confirmed Level 1 is safe to use. The two low-severity
hardening items it raised are applied here.

## Install on a TV (Level 1)

Prerequisites (one-time, on this computer): Tizen Studio with the TV extension, a free Samsung
author/distributor certificate profile named `tv-home`, and the TV in Developer Mode pointed at this
computer's IP. See `docs/1-install.md`.

```bash
tools/install.sh <tv-ip>          # detects the model, builds, signs, installs, launches
TVHOME_MODEL=generic tools/install.sh <tv-ip>   # force a profile, skip detection
```

The installer prints which profile it used (e.g. `nikem (required API 2.3)`).

## Keep it current, from this repo only

```bash
tools/update.sh <tv-ip> --check   # show installed vs. latest release, change nothing
tools/update.sh <tv-ip>           # move to the latest release and install
tools/update.sh <tv-ip> --ref v1.1.0   # install a specific version
```

The code always comes from `origin` (MicroHealthLLC-Lab/custom-tv). It is built and signed on this
machine with your own certificate; nothing installs onto the TV that you did not build here.

## Rollback (always available)

```bash
tools/rollback.sh <tv-ip> --list        # versions you can return to
tools/rollback.sh <tv-ip> --previous    # reinstall the previous release
tools/rollback.sh <tv-ip> --to v1.1.0   # reinstall a specific release
tools/rollback.sh <tv-ip> --uninstall   # remove the app; TV returns to Samsung Home
```

`--uninstall` is the full safety net: it removes the launcher completely, leaving the TV on
Samsung's own Home screen with nothing of ours installed.

## Adding another TV

1. With the new TV on the network, read what it reports (no pairing needed):
   `tools/detect-model.sh <tv-ip>`
2. If it already matches a profile (`status: tested`), just `tools/install.sh <tv-ip>`.
3. If it falls back to `generic`, the app still installs and uses only APIs stable since Tizen 4.0.
   Confirm the app list and HDMI switching work, then add a tested entry to `models/registry.json`
   keyed by the model code it reported (see `models/README.md`).

## Staying in sync with upstream

```bash
git fetch upstream
git merge upstream/main        # review, run: node --test tools/*.test.cjs
```

Keep fork-specific files (`models/`, `tools/detect-model.sh`, `tools/update.sh`,
`tools/rollback.sh`, `js/model.js`, this file) and re-apply the small `install.sh` patch if upstream
touches it.
