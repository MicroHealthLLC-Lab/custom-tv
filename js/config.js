// Edit these and reinstall (tools/install.sh) to change location or defaults.
window.TV_HOME_CONFIG = {
  // Fallback weather location, used only until runtime geolocation resolves (js/geo.js looks up
  // the TV's location by IP on startup and overrides this). Find coordinates at open-meteo.com docs.
  location: { name: 'Fairfax', latitude: 38.8462, longitude: -77.3064 },
  geolocate: true,
  locale: 'en-US',
  weatherRefreshMinutes: 15,
  // Tiles pinned first, in this order. List installed app IDs with:
  //   ~/tizen-studio/tools/sdb -s <tv-ip>:26101 shell 0 vd_applist   (use the app_tizen_id lines)
  // `name` and `icon` are optional and override what the TV reports.
  // Inputs are not apps: give them an `input.*` id and a `source`.
  homeApps: [
    // { id: 'org.tizen.netflix-app', name: 'Netflix' },
    // { id: 'input.hdmi1', name: 'Game console', icon: 'css/app-icons/hdmi.svg', source: { type: 'HDMI', number: 1 } },
    // { id: 'input.hdmi2', name: 'HDMI 2', icon: 'css/app-icons/hdmi.svg', source: { type: 'HDMI', number: 2 } }
  ],
  // Apps whose id or name contains one of these come first, in this order.
  favoriteOrder: [
    'netflix', 'youtube', 'prime', 'amazon', 'apple', 'disney', 'hbo', 'max',
    'hulu', 'peacock', 'spotify', 'twitch', 'plex', 'jellyfin', 'browser'
  ],
  // language: 'en-GB' or 'pt-PT'. hidden: [] shows every installed app on first run;
  // null hides everything not listed in homeApps. Viewers can change all of these in Settings.
  defaults: { language: 'en-GB', unit: 'F', clock: '12', scenery: 'auto', effects: false, hidden: [] }
};
