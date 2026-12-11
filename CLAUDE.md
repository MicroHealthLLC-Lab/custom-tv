# CLAUDE.md — installing this app on a Samsung Tizen TV (runbook)

This is the exact, proven procedure for building, signing and installing the TV Home launcher
onto a Samsung Tizen TV from this Linux machine. It was worked out the hard way; follow it instead
of rediscovering. Level 1 only (Developer Mode app) — no firmware changes. See [MICROHEALTH.md](MICROHEALTH.md)
for project scope and [models/README.md](models/README.md) for multi-model support.

Placeholders: `<TV_IP>` = the TV's LAN IP (find with `tools/detect-model.sh` or the router).
`<HOST_IP>` = this computer's LAN IP (`ip -4 -br addr`). The signing profile is `tv-companion`.

## 0. One-time toolchain setup on this machine (already done here; redo only if ~/tizen-studio is gone)

This box could not run Tizen Studio's GUI installer (needs GTK2 + X) and could not reach
`download.tizen.org` / `archive.ubuntu.com` (blocked); Fedora lacks the installer's legacy libs.
The toolchain was installed by **extracting the SDK straight out of the `.bin`** — no GUI, no apt,
no container:

```bash
# 1. The web-IDE installer .bin is a self-extracting archive; payload starts at line 165.
tail -n +165 ~/web-ide_Tizen_Studio_6.1_ubuntu-64.bin | tar xz -C /tmp/tz   # yields tizen-sdk.zip
# 2. tizen-sdk.zip IS the full SDK laid out. Extract it:
unzip -q /tmp/tz/tizen-sdk.zip -d ~/tizen-studio
# 3. The GUI installer normally writes sdk.info; create it by hand:
cat > ~/tizen-studio/sdk.info <<EOF
TIZEN_SDK_INSTALLED_PATH=$HOME/tizen-studio
TIZEN_SDK_DATA_PATH=$HOME/tizen-studio-data
JDK_PATH=$HOME/tizen-studio/jdk
EOF
mkdir -p ~/tizen-studio-data
# 4. Samsung TV CA certs (needed to issue the cert) ship ONLY in the Samsung Certificate Extension.
#    Download tizen-certificate-extension_2.0.73.zip (from a browser that can reach download.tizen.org),
#    then place its cert plugin jar where the cert tool looks:
python3 - <<'PY'
import zipfile
outer=zipfile.ZipFile("/home/$USER/tizen-certificate-extension_2.0.73.zip")
outer.extract("binary/cert-add-on_2.0.73_ubuntu-64.zip","/tmp/certext")
inner=zipfile.ZipFile("/tmp/certext/binary/cert-add-on_2.0.73_ubuntu-64.zip")
jar=[n for n in inner.namelist() if n.endswith("certificate-manager/plugins/org.tizen.common.cert_"+"".join(c for c in "")+ "") or ("org.tizen.common.cert_" in n and n.endswith(".jar"))][0]
inner.extract(jar,"/tmp/certext")
PY
# then: cp the extracted org.tizen.common.cert_*.jar into BOTH
#   ~/tizen-studio/tools/certificate-manager/plugins/  and  ~/tizen-studio/ide/plugins/
```

Verify: `~/tizen-studio/tools/sdb version` and `~/tizen-studio/tools/ide/bin/tizen version` both print
versions (sdb 4.2.25, Tizen CLI 2.5.25). The Samsung sign-in helper is the reviewed-safe
`dragoshont/tizen-tv-builder` at `~/tizen-tv-builder-src/tizen-tv-builder` (its `tv` command defaults
to `~/tizen-studio`).

## 1. Enable Developer Mode on the TV (needs the TV remote — only the owner can do this)

- TV → **Apps** → **App Settings** (gear) → type **12345**.
  - The One Remote has **no number keys**: plug in a USB/Bluetooth keyboard and type 12345 on the
    Apps screen, or use the SmartThings app's on-screen keypad.
- Set **Developer Mode = On**, **Host PC IP = `<HOST_IP>`** (this computer — double-check every octet;
  a wrong IP here is the #1 failure), then **restart the TV**.
- Confirm it took: `curl -s http://<TV_IP>:8001/api/v2/ | python3 -c 'import json,sys;d=json.load(sys.stdin)["device"];print(d["developerMode"],d["developerIP"])'`
  must show `1` and `<HOST_IP>`.

## 2. Connect

```bash
SDB=~/tizen-studio/tools/sdb
$SDB kill-server; $SDB start-server
$SDB connect <TV_IP>        # retry a few times right after the TV reboots
$SDB devices                # expect: <TV_IP>:26101  device  <MODEL>
```

## 3. Create the Samsung signing certificate (one browser sign-in, first time per machine)

```bash
cd ~/tizen-tv-builder-src/tizen-tv-builder
BROWSER=/usr/bin/true setsid python3 tools/tizen.py tv cert add <TV_IP> > ~/cert.log 2>&1 < /dev/null &
```
It listens on `127.0.0.1:4794` and prints a Samsung sign-in URL. Open that URL **in a browser on
THIS machine** (the loopback callback must reach this host). To open it in the user's running Chrome,
pull the display env from a Chrome process and launch it:
```bash
eval $(tr '\0' '\n' < /proc/$(pgrep -f 'chrome' | head -1)/environ | grep -E '^(DISPLAY|WAYLAND_DISPLAY|XDG_RUNTIME_DIR|XAUTHORITY)=' | sed 's/^/export /')
google-chrome "<the printed sign-in URL>" &
```
The user signs in (password goes only to Samsung; the tool receives only the OAuth token and sends
it only to `svdca.samsungqbe.com`). On success `~/cert.log` shows "Samsung issued your certificate"
and the active profile becomes **`tv-companion`** (`tizen security-profiles list`). This profile is
reused for all later installs; no sign-in needed again unless it expires or a new TV's DUID needs
adding (`tv cert add <OTHER_TV_IP>`).

## 4. Build, sign and install

```bash
cd ~/custom-tv
TVHOME_PROFILE=tv-companion bash tools/install.sh <TV_IP>
```
`install.sh` auto-detects the TV model, stamps `js/model.js`, sets `config.xml` required_version,
packages a signed `.wgt`, installs and launches it. Expect "successfully installed" + "successfully
launched". The app id is `TvHomeLnch.Home`.

## 5. Update / rollback

```bash
TVHOME_PROFILE=tv-companion bash tools/update.sh   <TV_IP>              # latest release
TVHOME_PROFILE=tv-companion bash tools/rollback.sh <TV_IP> --uninstall  # back to Samsung Home
```

## Gotchas we hit (so you don't again)

- `download.tizen.org`, `archive.ubuntu.com`, `security.ubuntu.com` are blocked from this box;
  `docker.io`, `github.com`, `account.samsung.com`, `svdca.samsungqbe.com` work. Get Tizen downloads
  via a browser, not curl here.
- The Tizen `.bin` dependency check is only `dpkg -l grep zip` (Ubuntu) and `[ -z "$DISPLAY" ]`; it
  bundles its own JDK. Extracting `tizen-sdk.zip` sidesteps all of it.
- The builder's `tv` subcommand takes **no** `--tizen/--sdb` flags — pass them and the arg parser
  rejects `cert add`. Just `python3 tools/tizen.py tv cert add <TV_IP>`.
- Do not `pkill -f tizen.py` / `pkill -f 'cert add'` — the pattern matches your own shell and kills it.
- Samsung sign-in callback is loopback (`localhost:4794`): the browser MUST run on this machine.
