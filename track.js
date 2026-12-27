/* Counts visits for the games that have no counter of their own, so the arcade hub sees every game.
     <script src="/track.js" data-game="golf" defer></script>
   Inside the lobby, the lobby already reports opens, rounds, scores and time. This adds only what the lobby can't see:
   how fast the page loaded, frames per second, a count of page errors, and that somebody is still playing.
   Opened on its own address, it reports the whole visit, and the game's own moments through bbaTrack().
   The same anonymous numbers as hub.js: a random id kept in this browser, device type, browser family, screen width,
   how the game is controlled, the website the visit came from and any utm tag. No names, no error text, no IP address.
   Nothing is sent from test copies, automated browsers or crawlers, or when the visitor switched counting off
   (?hub=off, or the browser's Global Privacy Control). */
(function () {
  var URL_ = 'https://tdjvnhuygpobdcmhlcms.supabase.co/rest/v1/rpc/hub_track', KEY = 'sb_publishable_hQBcSsJqxa9vLTCAwx2W-w_ZlZDVMxy';
  var tag = document.currentScript, page = (tag && tag.getAttribute('data-game')) || '', game = page, q = new URLSearchParams(location.search);
  function kept(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return v === undefined ? null : v; }
  if (q.get('hub') === 'off' || q.get('hub') === 'on') kept('bbh.off', q.get('hub') === 'off' ? '1' : '0');
  var quiet = !page || kept('bbh.off') === '1' || !!navigator.globalPrivacyControl || navigator.webdriver || /[?&](solo|nohub)=/.test(location.search) || /^\?demo/.test(location.search) ||
    /bot|crawl|spider|headless|lighthouse|preview|monitor/i.test(navigator.userAgent) || /^(localhost|127\.|192\.168\.|10\.)|\.local$/.test(location.hostname) || location.protocol === 'file:';
  var framed = window.parent !== window, lobby = false;
  if (framed) try { lobby = window.parent.location.origin === location.origin; } catch (e) {}
  // Cedar Crush lives on another address. In the lobby its browser id would be a second one for the same person, and the lobby counts that visit already.
  if (framed && !lobby && (q.get('arcade') === '1' || /^https:\/\/(www\.)?bigbangarcade\.com\//.test(document.referrer))) quiet = true;
  // The Daily Circuit opens in a panel, not a cabinet, so nothing else keeps its time.
  var clock = !lobby || tag.hasAttribute('data-clock');

  function id(n) { var c = 'abcdefghijklmnopqrstuvwxyz0123456789', o = '', a = crypto.getRandomValues(new Uint8Array(n)); for (var i = 0; i < n; i++) o += c[a[i] % 36]; return o; }
  var vid = kept('bbh.vid'); if (!vid && !quiet) kept('bbh.vid', vid = id(20));
  var sid = id(16), ua = navigator.userAgent, input = '', ref = framed ? 'embedded' : '', utm = [q.get('utm_source'), q.get('utm_campaign')].filter(Boolean).join(' ').slice(0, 40);
  try { if (document.referrer && !lobby) ref = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) {}
  var device = /iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'tablet' : /Mobi|Android|iPhone|iPod/i.test(ua) ? 'phone' : /Quest|Oculus|Vision/i.test(ua) ? 'headset' : 'desktop';
  var browser = /OculusBrowser/.test(ua) ? 'Quest' : /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung' : /Firefox\//.test(ua) ? 'Firefox' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Other';
  var width = Math.round(screen.width || innerWidth || 0), sent = [];
  function send(kind, secs, val, as) {
    var row = { p_game: as || game, p_kind: kind, p_vid: vid, p_sid: sid, p_secs: secs || 0, p_device: device, p_ref: ref, p_build: null, p_val: typeof val === 'number' && isFinite(val) ? Math.round(val) : null, p_browser: browser, p_input: input || null, p_utm: utm || null, p_w: width || null };
    if (sent.push(row) > 60) sent.shift(); if (quiet) return;
    try { fetch(URL_, { method: 'POST', keepalive: true, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(row) }).catch(function () {}); } catch (e) {}
  }

  var played = false, last = 0, frames = 0, since = performance.now(), errors = 0;
  function act(e) {
    last = Date.now(); input = e.type === 'keydown' ? 'keys' : e.type === 'touchstart' || e.pointerType === 'touch' ? 'touch' : input || 'mouse';
    if (!played) { played = true; if (!lobby) send('play'); }
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (k) { addEventListener(k, act, { passive: true, capture: true }); });
  (function tick() { frames++; requestAnimationFrame(tick); })();
  // Time counts only while the page is showing and somebody has touched the game in the last 90 seconds.
  setInterval(function () {
    var now = performance.now(), fps = frames * 1000 / Math.max(1, now - since); frames = 0; since = now;
    try { if (played && [].some.call(navigator.getGamepads(), function (g) { return g && g.connected; })) { input = 'pad'; last = Date.now(); } } catch (e) {}
    if (played && document.visibilityState === 'visible' && Date.now() - last < 90000) send('beat', clock ? 30 : 0, fps > 1 && fps < 400 ? fps : null);
  }, 30000);
  addEventListener('error', function (e) { if (e && e.message && errors++ < 3) send('error'); });

  // The page's load time, and on its own address the moment the game could really be played.
  var ready = false; function isReady() { if (!ready && !lobby) { ready = true; send('ready', 0, performance.now()); } }
  function wait(tries) {
    var p = window[page + 'Ready']; if (p && typeof p.then === 'function') return p.then(function (ok) { if (ok !== false) isReady(); }, function () {});
    if (document.querySelector('[data-ready="yes"]') || tag.getAttribute('data-ready') === 'load') return isReady();
    if (tries < 360) setTimeout(function () { wait(tries + 1); }, 250);
  }
  if (!lobby) send('load');
  function loaded() { setTimeout(function () { send('pageload', 0, performance.now()); wait(0); }, 0); }
  if (document.readyState === 'complete') loaded(); else addEventListener('load', loaded);

  // Games tell the lobby about rounds and scores. On their own address there is no lobby, so the same rules run here.
  var stats = null, early = [];
  window.bbaTrack = function (d) {
    if (d && /^[a-z0-9]{2,12}$/.test(d.game || '')) game = d.game; if (lobby || !d) return;
    if (stats) take(d); else if (early.length < 40) early.push(d);
  };
  function take(d) { var m = {}; for (var k in d) m[k] = d[k]; m.v = 1; m.game = game; if (tag.hasAttribute('data-circuit')) stats.circuit(m); else stats.cabinet(page, m); }
  if (!lobby) import(new URL('/arcade-stats.js?v=detail1', tag.src || location.href).href).then(function (m) {
    stats = m.createGameStats(function (g, kind, val) { if (kind === 'play') { if (played) return; played = true; last = Date.now(); } send(kind, 0, val, g); });
    early.splice(0).forEach(take);
  }).catch(function () {});
  window.bbaTracker = { game: page, quiet: quiet, lobby: lobby, sent: sent };
})();
