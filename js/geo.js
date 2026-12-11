// Runtime geolocation: find where the TV is by its public IP so weather follows the TV, no setup.
// Uses a free, no-key HTTPS service (ipwho.is). Result is cached for 7 days. Falls back silently to
// the location in config.js when offline or blocked. config.xml must allow the service origin.
(function () {
  'use strict';

  var CACHE_KEY = 'tvhome.geo.v1';
  var MAX_AGE = 7 * 24 * 3600e3;
  var SERVICE = 'https://ipwho.is/';

  function cached() {
    try {
      var c = JSON.parse(localStorage.getItem(CACHE_KEY));
      if (c && c.loc && Date.now() - c.at < MAX_AGE) return c.loc;
    } catch (e) { /* ignore */ }
    return null;
  }

  function valid(loc) {
    return loc && typeof loc.latitude === 'number' && typeof loc.longitude === 'number' &&
      Math.abs(loc.latitude) <= 90 && Math.abs(loc.longitude) <= 180;
  }

  // locate(callback): calls back with {name, latitude, longitude} or null. Never throws.
  function locate(callback) {
    var hit = cached();
    if (hit) { callback(hit); return; }
    if (typeof fetch === 'undefined') { callback(null); return; }
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl && setTimeout(function () { ctrl.abort(); }, 8000);
    fetch(SERVICE, ctrl ? { signal: ctrl.signal } : {}).then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (d) {
      if (!d || d.success === false) { callback(null); return; }
      var loc = {
        name: d.city || d.region || d.country || 'Local',
        latitude: Number(d.latitude),
        longitude: Number(d.longitude)
      };
      if (!valid(loc)) { callback(null); return; }
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), loc: loc })); } catch (e) { /* ignore */ }
      callback(loc);
    }).catch(function () { callback(null); }).then(function () { if (timer) clearTimeout(timer); });
  }

  window.TVGeo = { locate: locate, cached: cached };
})();
