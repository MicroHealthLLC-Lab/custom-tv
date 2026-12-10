// Default model profile. tools/detect-model.sh overwrites this at install time with the
// profile matched from models/registry.json for the TV you install onto. This committed
// copy keeps the desktop preview and a hand-built package working without detection.
window.TV_MODEL = window.TV_MODEL || {
  profile: 'generic',
  label: 'Generic Tizen TV (2018+)',
  status: 'fallback',
  tizen: '',
  requiredApiVersion: '2.3',
  hdmiInputs: 4,
  inputSwitch: 'tvwindow.setSource',
  detectedModelCode: '',
  detectedModelName: '',
  detectedResolution: ''
};
