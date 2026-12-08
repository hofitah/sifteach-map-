/* Anonymous answers → Google Sheet (tab "תשובות").
   Sends what people chose / typed in the guide, WITHOUT name, email or phone.
   Rows: date | anonymous id | page | section | question | answer.
   Sent when the visitor leaves the page, and only what changed since the last send. */
(function () {
  'use strict';
  var URL_ = window.SIFTEACH_ANSWERS_URL;
  if (!URL_) return;
  var page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
  var SKIP_IDS = /^(gName|gEmail|gPhone|regName|regEmail|regPhone)$/;
  var anon;
  try {
    anon = localStorage.getItem('sifteach:anon');
    if (!anon) { anon = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()).slice(0, 13); localStorage.setItem('sifteach:anon', anon); }
  } catch (e) { anon = 'na'; }

  var clean = function (s) { return (s || '').replace(/\s+/g, ' ').trim(); };
  function sectionOf(el) {
    var sec = el.closest('section, [data-hero]') || el.parentElement;
    var h = sec && sec.querySelector('h2, h3');
    return clean(h ? h.textContent : '').slice(0, 120);
  }
  function collect() {
    var root = document.getElementById('page-inner'); if (!root) return [];
    var rows = [];
    // multiple-choice / tick boxes (pressed buttons)
    var groups = {};
    root.querySelectorAll('button[aria-pressed="true"]').forEach(function (b) {
      var pv = b.parentElement && b.parentElement.previousElementSibling;
      var q = clean(pv ? pv.textContent : '').slice(0, 200) || 'סימונים';
      var k = sectionOf(b) + '\u0001' + q;
      (groups[k] = groups[k] || []).push(clean(b.textContent).replace(/^✓\s*/, '').slice(0, 200));
    });
    Object.keys(groups).forEach(function (k) { var p = k.split('\u0001'); rows.push([p[0], p[1], groups[k].join(' | ')]); });
    // sliders
    root.querySelectorAll('input[type=range]').forEach(function (r) { rows.push([sectionOf(r), clean(r.getAttribute('aria-label') || r.id), r.value]); });
    // ticked checkboxes
    var ticks = [];
    root.querySelectorAll('input[type=checkbox]:checked').forEach(function (c) { var l = c.closest('label'); ticks.push(clean(l ? l.textContent : c.id).slice(0, 200)); });
    if (ticks.length) rows.push(['', "צ'קבוקסים מסומנים", ticks.join(' | ')]);
    // free text (never the personal-details fields)
    root.querySelectorAll('input[type=text], input:not([type]), textarea').forEach(function (f) {
      if (!f.id || SKIP_IDS.test(f.id) || !clean(f.value)) return;
      var l = root.querySelector('label[for="' + f.id + '"]');
      rows.push([sectionOf(f), clean(l ? l.textContent : (f.getAttribute('aria-label') || f.placeholder || f.id)).slice(0, 200), f.value.slice(0, 2000)]);
    });
    return rows;
  }
  function send() {
    var rows = collect(); if (!rows.length) return;
    var data = JSON.stringify(rows), key = 'sifteach:sent:' + page;
    try { if (localStorage.getItem(key) === data) return; localStorage.setItem(key, data); } catch (e) {}
    var body = new URLSearchParams({ type: 'answers', anon: anon, page: page, rows: data });
    try { fetch(URL_, { method: 'POST', mode: 'no-cors', body: body, keepalive: true }); } catch (e) {}
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') send(); });
  window.addEventListener('pagehide', send);
  // also when leaving through a link inside the site
  document.addEventListener('click', function (e) { var a = e.target.closest('a[href]'); if (a && !a.target) send(); }, true);
})();
