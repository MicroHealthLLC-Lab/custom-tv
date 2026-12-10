# Model registry

`registry.json` lists the Samsung Tizen TVs this launcher is kept working on, and the settings each
one needs. `tools/detect-model.sh` reads a TV's reported model over the network and resolves it to a
profile here; `tools/install.sh` stamps the chosen profile into `js/model.js` and sets the app's
`required_version` to match.

## How a TV is matched

1. **`match.byModelCode`** — the TV's internal `model` string (e.g. `20_NIKEM_QTV`). Most reliable.
2. **`match.byModelNamePrefix`** — a prefix of the marketing `modelName` (e.g. `QN65Q90T`). Used only
   if the code does not match. Keep these narrow; broad prefixes like `QN` span many years and are
   intentionally left out.
3. **`generic`** — the fallback. Any TV not matched installs on this. It assumes only APIs stable
   since Tizen 4.0 (2018), so it works on most modern Samsung TVs; confirm app-launch and HDMI
   switching, then promote the TV to a tested entry.

## Profile fields

| Field | Meaning |
| --- | --- |
| `status` | `tested` (verified on real hardware), `fallback` (the generic default) |
| `label` | Human-readable name shown by the installer |
| `platformCode` / `year` / `tizen` | Platform codename, model year, Tizen version (reference) |
| `requiredApiVersion` | Written into `config.xml` `required_version` at package time |
| `authorResolution` | Always `1920x1080` — Tizen TV web apps author at 1080p; the TV scales to the panel |
| `nativeResolution` | The panel's real resolution (reference only) |
| `hdmiInputs` | Number of HDMI inputs, for input-tile guidance |
| `inputSwitch` | API used to switch inputs (`tvwindow.setSource` on all current models) |
| `exampleModels` / `verifiedOn` | Model names covered, and the exact set it was verified on |

## Adding a tested TV

1. `tools/detect-model.sh <tv-ip>` and note the reported **model code** and **modelName**.
2. Add a profile under `profiles` (copy `nikem` as a template) with the real Tizen version and a
   `verifiedOn` line.
3. Map the model code under `match.byModelCode` to the new profile key.
4. Validate: `python3 -c 'import json;json.load(open("models/registry.json"))'`
5. Reinstall: `tools/install.sh <tv-ip>` and confirm the installer reports the new profile.

## Year to Tizen (quick reference)

These help when naming a new profile; always confirm against what the TV actually reports.

| Year | Tizen | Common platform codes |
| --- | --- | --- |
| 2018 | 4.0 | KANTM, MUSE |
| 2019 | 5.0 | MUSEM |
| 2020 | 5.5 | NIKEM *(verified: QN65Q90TAFXZA)* |
| 2021 | 6.0 | FTVB |
| 2022 | 6.5 | — |
| 2023 | 7.0 | — |
| 2024 | 8.0 | — |
