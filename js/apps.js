// Installed apps via the Tizen Application API; a sample list when previewed in a desktop browser.
(function () {
  'use strict';

  var isTizen = typeof window.tizen !== 'undefined' && window.tizen.application;
  var homeApps = window.TV_HOME_CONFIG.homeApps;

  // A Samsung TV reports hundreds of installed packages (services, stubs, regional bloat, and
  // several hidden copies of each streaming app). Showing them all makes Home unusable. Instead we
  // surface only a curated set of recognised consumer apps, one tile per app, with a clean name and
  // a readable branded tile. SKIP drops anything system/background; RULES maps a package to a
  // canonical app (families split so YouTube, YouTube Kids and YouTube TV don't all read "YouTube").
  var SKIP = /service|daemon|agent|provider|framework|\bfw\b|-fw\b|engine|plugin|widget|bgservice|background|autofill|companion|syncplayer|cwservice|worker|beamctv|testbg|notification|category|settings|security|smart_|smarthub|eden|coba|iot-|bixby|gallery|e-?manual|magicinfo|cpref|preview|libaria|lib-aria|-ariafw|tv-?viewer|screen-?share|multiview|simplink|mediaoffload|unifiedsearch/;
  // [ test over id+name, canonical name, text colour, tile colour ]
  var RULES = [
    [/youtube.?kids|youtubekids/, 'YouTube Kids', '#ff0000', '#ffffff'],
    [/youtube.?tv|youtubetv/, 'YouTube TV', '#ffffff', '#ff0000'],
    [/youtube.?music|youtubemusic/, 'YouTube Music', '#ff0000', '#ffffff'],
    [/youtube|tizenyoutube|cobalt-yt/, 'YouTube', '#ff0000', '#ffffff'],
    [/netflix/, 'Netflix', '#e50914', '#000000'],
    [/primevideo|prime.?video|amazon.*video/, 'Prime Video', '#1ad4fb', '#00050d'],
    [/disney.?plus|disney\+/, 'Disney+', '#ffffff', '#0c204a'],
    [/disneynow/, 'DisneyNOW', '#ffffff', '#1b2a4a'],
    [/hulu/, 'Hulu', '#1ce783', '#0b0c0f'],
    [/hbomax|hbonow|hbogo|\bhbo\b|\bmax\b|wbd/, 'Max', '#ffffff', '#30117a'],
    [/peacock/, 'Peacock', '#ffffff', '#05060a'],
    [/apple.?tv|appletv|aria-dummy|aria-video|\baria\b/, 'Apple TV', '#ffffff', '#0a0a0a'],
    [/apple.?music/, 'Apple Music', '#ffffff', '#fa2d48'],
    [/paramount/, 'Paramount+', '#ffffff', '#0064ff'],
    [/\bespn\b/, 'ESPN', '#ffffff', '#c20a0a'],
    [/spotify/, 'Spotify', '#1ed760', '#0a0a0a'],
    [/pandora/, 'Pandora', '#ffffff', '#3668ff'],
    [/tubi/, 'Tubi', '#ffffff', '#7a08ff'],
    [/pluto/, 'Pluto TV', '#ffffff', '#1a0a66'],
    [/\bplex\b|\.plex/, 'Plex', '#e5a00d', '#1b1b1b'],
    [/sling/, 'Sling TV', '#ffffff', '#0a0a0a'],
    [/\bapm\b|amazon.?music/, 'Amazon Music', '#25d1da', '#05060a'],
    [/crunchyroll/, 'Crunchyroll', '#ffffff', '#f47521'],
    [/\btwitch\b/, 'Twitch', '#ffffff', '#9146ff'],
    [/fubo/, 'Fubo', '#ffffff', '#e8330a'],
    [/\bstarz\b/, 'Starz', '#ffffff', '#0a0a0a'],
    [/showtime/, 'Showtime', '#ffffff', '#c20000'],
    [/discovery\+|discoveryplus/, 'Discovery+', '#ffffff', '#1267ff'],
    [/britbox/, 'BritBox', '#ffffff', '#1b1b6b'],
    [/\bvudu\b|fandango/, 'Vudu', '#ffffff', '#3b5bdb'],
    [/philo/, 'Philo', '#ffffff', '#ec0a74'],
    [/amc\+|amcplus/, 'AMC+', '#ffffff', '#0a0a0a'],
    [/viaplay/, 'Viaplay', '#ffffff', '#e8120a'],
    [/knox-browser|web.?browser|\binternet\b/, 'Internet', '#ffffff', '#2b5bd7']
  ];
  function classify(a) {
    var hay = ((a.id || '') + ' ' + (a.name || '')).toLowerCase();
    if (SKIP.test(hay)) return null;
    for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(hay)) return RULES[i];
    return null;
  }

  function tr(key, values) {
    if (window.TVI18n) return window.TVI18n.text(key, values);
    return key.replace('{name}', values ? values.name : '{name}');
  }

  function selfId() {
    try { return tizen.application.getCurrentApplication().appInfo.id; } catch (e) { return ''; }
  }

  function iconUrl(p) {
    if (!p) return '';
    return p.charAt(0) === '/' ? 'file://' + p : p;
  }

  function sampleIcon(name, fg, bg) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="216"><rect width="400" height="216" fill="' + bg +
      '"/><text x="200" y="126" font-family="Helvetica, Arial" font-weight="700" font-size="46" text-anchor="middle" fill="' +
      fg + '">' + name + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  var SAMPLE = [
    ['sample.netflix', 'Netflix', '#e50914', '#000000'], ['sample.youtube', 'YouTube', '#ff0033', '#ffffff'],
    ['sample.prime', 'Prime Video', '#ffffff', '#0f79f3'], ['sample.apple', 'Apple TV', '#ffffff', '#1c1c1e'],
    ['sample.disney', 'Disney+', '#ffffff', '#0b2a43'], ['sample.max', 'Max', '#ffffff', '#002be7'],
    ['sample.spotify', 'Spotify', '#1ed760', '#121212'], ['sample.browser', 'Browser', '#ffffff', '#2b5bd7'],
    ['sample.livetv', 'Live TV', '#ffffff', '#3a3f4b'], ['sample.player', 'Media Player', '#ffffff', '#c2410c'],
    ['sample.manual', 'User Guide', '#ffffff', '#334155']
  ];

  function list() {
    if (!isTizen) {
      if (homeApps.length) return Promise.resolve(homeApps.map(function (a) {
        return { id: a.id, name: a.name, icon: a.icon, source: a.source, sample: true };
      }));
      return Promise.resolve(SAMPLE.map(function (s) {
        return { id: s[0], name: s[1], icon: sampleIcon(s[1], s[2], s[3]), sample: true };
      }));
    }
    return new Promise(function (resolve, reject) {
      tizen.application.getAppsInfo(function (infos) {
        var me = selfId();
        // One entry per canonical app. When several packages match (hidden stubs + the real app),
        // keep the best: a visible package wins, then the one with a real name.
        var best = {};
        infos.forEach(function (a) {
          if (a.id === me) return;
          var rule = classify(a);
          if (!rule) return;
          var name = rule[1], cur = best[name];
          var better = !cur || (a.show && !cur.show) ||
            (!!a.show === !!cur.show && (a.name || '').length > (cur.name || '').length);
          if (better) best[name] = { id: a.id, name: name, rawName: a.name, show: a.show, rule: rule };
        });
        var curated = Object.keys(best).map(function (n) {
          var b = best[n];
          return { id: b.id, name: b.name, icon: sampleIcon(b.name, b.rule[2], b.rule[3]), sample: true };
        });
        // Add anything the owner pinned in config (apps or HDMI/input sources) that isn't already shown.
        homeApps.forEach(function (h) {
          if (!curated.some(function (c) { return c.id === h.id; }))
            curated.push({ id: h.id, name: h.name, icon: h.icon, source: h.source, sample: !!h.icon });
        });
        resolve(curated);
      }, function (err) { reject(new Error(err && err.message || 'Could not read installed apps')); });
    });
  }

  function launch(id) {
    if (!isTizen) return Promise.reject(new Error(tr('Preview mode: apps only open on the TV')));
    return new Promise(function (resolve, reject) {
      var input = homeApps.filter(function (a) { return a.id === id && a.source; })[0];
      if (input) {
        tizen.systeminfo.getPropertyValue('VIDEOSOURCE', function (video) {
          var source = video.connected.filter(function (s) {
            return s.type === input.source.type && s.number === input.source.number;
          })[0];
          if (!source) { reject(new Error(tr('{name} is not connected', { name: input.name }))); return; }
          try {
            tizen.tvwindow.setSource(source, function () {
              try { tizen.application.getCurrentApplication().hide(); resolve(); } catch (e) { reject(e); }
            }, reject, 'MAIN');
          } catch (e) { reject(e); }
        }, reject);
        return;
      }
      tizen.application.launch(id, resolve, function (err) { reject(new Error(err && err.message || 'launch failed')); });
    });
  }

  function exit() {
    if (isTizen) { try { tizen.application.getCurrentApplication().exit(); } catch (e) { /* already exiting */ } }
  }

  window.TVApps = { list: list, launch: launch, exit: exit, isTizen: !!isTizen };
})();
