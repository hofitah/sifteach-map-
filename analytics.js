/* Analytics: Google Analytics 4 + Microsoft Clarity.
   Loads only when IDs are set in config.js AND the visitor agreed in the cookie notice.
   Measures clicks, toggles, station progress and completion. Never sends what people type
   (only that a field was filled) and never sends name / email / phone. */
(function () {
  'use strict';
  var GA = window.SIFTEACH_GA_ID, CL = window.SIFTEACH_CLARITY_ID;
  var KEY = 'sifteach:consent';
  var page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
  var queue = [], ready = false;

  // Public tracker used by the other scripts. Safe to call even when analytics is off.
  window.sifteachTrack = function (name, params) {
    params = Object.assign({ page: page }, params || {});
    if (!ready) { queue.push([name, params]); return; }
    try { if (window.gtag) window.gtag('event', name, params); } catch (e) {}
    try {
      if (window.clarity) {
        window.clarity('event', name);
        Object.keys(params).forEach(function (k) { if (k !== 'page') window.clarity('set', name + ':' + k, String(params[k])); });
      }
    } catch (e) {}
  };

  if (!GA && !CL) return; // nothing configured yet → no banner, no cookies
  if (/(accessibility|privacy)\.html$/.test(location.pathname) === false) { /* banner shown on all pages */ }

  function load() {
    if (GA) {
      var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA;
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', GA, { anonymize_ip: true });
    }
    if (CL) {
      (function (c, l, a, r, i, t, y) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
        y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      })(window, document, 'clarity', 'script', CL);
      window.clarity('consent');
    }
    ready = true;
    queue.splice(0).forEach(function (q) { window.sifteachTrack(q[0], q[1]); });
    wire();
  }

  // What people click, toggle and fill in (labels only, never typed text).
  function label(el) { return (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80); }
  function wire() {
    document.addEventListener('click', function (e) {
      var el = e.target.closest('a, button'); if (!el || el.closest('#cookie-note')) return;
      var href = el.getAttribute('href') || '';
      if (/weekly-checklist\.pdf/.test(href)) return window.sifteachTrack('file_download', { file: 'weekly_checklist' });
      if (/chatgpt\.com/.test(href)) return window.sifteachTrack('chatgpt_open', {});
      if (el.id === 'downloadCompass') return window.sifteachTrack('file_download', { file: 'compass' });
      if (el.hasAttribute('aria-pressed')) return window.sifteachTrack('toggle', { item: label(el), on: el.getAttribute('aria-pressed') !== 'true' });
      window.sifteachTrack('click', { item: label(el), to: href || null });
    }, true);
    // completion, wherever the last station was ticked (map or station page)
    document.addEventListener('click', function () { setTimeout(function () {
      try {
        var d = (JSON.parse(localStorage.getItem('sifteach:index') || '{}').done) || {};
        var n = Object.keys(d).filter(function (k) { return d[k]; }).length;
        if (n >= 11 && !localStorage.getItem('sifteach:completeSent')) { localStorage.setItem('sifteach:completeSent', '1'); window.sifteachTrack('journey_complete', { stations: n }); }
      } catch (e) {}
    }, 50); });
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t.type === 'range') return window.sifteachTrack('slider', { item: t.getAttribute('aria-label') || t.id, value: Number(t.value) });
      if (t.type === 'checkbox') return window.sifteachTrack('checkbox', { item: label(t.closest('label') || t), on: t.checked });
      if (/^(text|email|tel|search)$|textarea/i.test(t.type || t.tagName) && t.id && !/^(gName|gEmail|gPhone|regName|regEmail|regPhone)$/.test(t.id))
        window.sifteachTrack('field_filled', { field: t.id, filled: !!t.value.trim() });
    }, true);
  }

  // Cookie notice (shown once, after the entry form closes).
  function choice(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved === 'yes') return load();
  if (saved === 'no') return;
  function showNote() {
    if (document.getElementById('cookie-note')) return;
    var st = document.createElement('style');
    st.textContent = '#cookie-note{position:fixed;inset-inline:16px;bottom:16px;z-index:900;max-width:620px;margin-inline:auto;background:#fff;border:2px solid #7A1C2B;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.18);padding:16px 18px;font-family:Heebo,Arial,sans-serif;color:#24211F;direction:rtl;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center}' +
      '#cookie-note p{margin:0;flex:1 1 300px;font-size:15px;line-height:1.5}#cookie-note a{color:#7A1C2B}' +
      '#cookie-note button{font:inherit;font-size:15px;font-weight:700;min-height:40px;padding:0 16px;border-radius:10px;cursor:pointer;border:2px solid #C1272D}' +
      '#cookie-note .yes{background:#C1272D;color:#fff}#cookie-note .no{background:#fff;color:#C1272D}';
    document.head.appendChild(st);
    var n = document.createElement('div'); n.id = 'cookie-note'; n.setAttribute('role', 'region'); n.setAttribute('aria-label', 'הודעת עוגיות');
    n.innerHTML = '<p>כדי לשפר את המדריך אנחנו מודדים באופן אנונימי איך משתמשים באתר (Google Analytics ו-Microsoft Clarity). לא נאסף תוכן שכתבת. <a href="privacy.html">למדיניות הפרטיות</a></p>' +
      '<button type="button" class="yes">מאשר/ת</button><button type="button" class="no">לא, תודה</button>';
    document.body.appendChild(n);
    n.querySelector('.yes').onclick = function () { choice('yes'); n.remove(); load(); };
    n.querySelector('.no').onclick = function () { choice('no'); n.remove(); };
  }
  if (document.getElementById('gate')) document.addEventListener('sifteach:gate-closed', showNote, { once: true });
  else showNote();
})();
