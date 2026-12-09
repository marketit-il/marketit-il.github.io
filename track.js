/* Market.IT – מדידת תנועה אנונימית: בלי עוגיות, בלי פרטים אישיים. */
(function () {
  'use strict';
  var URL_ = window.MIT_TRACK_URL || 'https://script.google.com/macros/s/AKfycbzWZYoR2gXtcpppYj-3VnpDTIFN873zyI8suohfxuHgTc67zhQ8XYsqgbKH041iaYwZ/exec';
  var qs = new URLSearchParams(location.search);
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  if (qs.get('me') === '1') ls('mit-internal', '1');           // צוות: פותחים פעם אחת עם ?me=1 ולא נספרים
  if (qs.get('me') === '0') ls('mit-internal', '0');
  var off = ls('mit-internal') === '1' || (navigator.webdriver && !window.MIT_TRACK_TEST);
  function rid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  var vid = ls('mit-vid'); if (!vid) { vid = rid(); ls('mit-vid', vid); }
  var sid; try { sid = sessionStorage.getItem('mit-sid'); if (!sid) { sid = rid(); sessionStorage.setItem('mit-sid', sid); } } catch (e) { sid = rid(); }
  var page = /request/.test(location.pathname) ? 'request' : 'home';
  var dev = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
  function rep() { return qs.get('rep') || ls('mit-rep') || ''; }
  var ref = ''; try { ref = document.referrer ? new URL(document.referrer).hostname : ''; if (ref === location.hostname) ref = ''; } catch (e) {}
  var q = [], ready = false;
  // שולחים רק אם הסקריפט בגוגל כבר מעודכן לגרסה שיודעת לקלוט תנועה
  function check() {
    var c = null; try { c = sessionStorage.getItem('mit-v'); } catch (e) {}
    if (c) { ready = c === '2'; return; }
    fetch(URL_ + '?ping=1').then(function (r) { return r.json(); }).then(function (j) {
      ready = !!(j && j.v >= 2); try { sessionStorage.setItem('mit-v', ready ? '2' : '0'); } catch (e) {}
      if (ready) flush(); else q.length = 0;
    }).catch(function () { q.length = 0; try { sessionStorage.setItem('mit-v', '0'); } catch (e) {} });
  }
  function push(ev, d, v) {
    if (off) return;
    q.push({ t: new Date().toISOString(), vid: vid, sid: sid, rep: rep(), page: page, dev: dev, ev: ev, d: d == null ? '' : String(d).slice(0, 120), v: v == null ? '' : v, ref: ref });
    if (q.length >= 15) flush();
  }
  function flush(beacon) {
    if (!ready || !q.length) return;
    var body = JSON.stringify({ _t: 'ev', events: q.splice(0, q.length) });
    try {
      if (beacon && navigator.sendBeacon && navigator.sendBeacon(URL_, body)) return;
      fetch(URL_, { method: 'POST', body: body, keepalive: true, mode: 'no-cors' });
    } catch (e) {}
  }
  // זמן שהייה: רק כשהדף גלוי
  var shown = document.visibilityState === 'visible' ? Date.now() : 0, acc = 0;
  function settle() { if (shown) { acc += Date.now() - shown; shown = 0; } }
  function reportTime() { settle(); var s = Math.round(acc / 1000); acc = 0; if (s > 0) push('time', page, Math.min(s, 1800)); }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { reportTime(); flush(true); } else { shown = Date.now(); }
  });
  window.addEventListener('pagehide', function () { reportTime(); flush(true); });
  // לחיצות: כל אלמנט עם data-ev
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-ev]');
    if (!el) return;
    var ev = el.getAttribute('data-ev');
    if (ev === 'like' && el.getAttribute('aria-pressed') === 'true') ev = 'unlike';
    if (ev === 'more' && el.getAttribute('aria-expanded') === 'true') return;
    push(ev, el.getAttribute('data-d'));
    if (ev === 'share' || ev === 'mituv' || ev === 'to_request') flush(true);
  }, true);
  window.mitTrack = function (ev, d, v) { push(ev, d, v); if (ev === 'lead') flush(); };
  if (!off) check();
  push('view', page, location.search.indexOf('rep=') > -1 ? 'link' : '');
  setInterval(function () { flush(); }, 20000);
  setTimeout(function () { flush(); }, 4000);
})();
