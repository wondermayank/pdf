/* wm-shell.js
   Site shell: loader, dark/light toggle, mobile menu, header hide-on-scroll, back-to-top
   and the Intro.js guided tour. Copied from the design file, plus the tour.
   Load as a normal <script> (not a module) at the end of <body>, before app.js. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ---------- LOADER ---------- */
  var loader = $('#loader');
  function hideLoader() { if (loader) loader.classList.add('hide'); }
  window.addEventListener('DOMContentLoaded', function () { setTimeout(hideLoader, 200); });
  setTimeout(hideLoader, 1500);

  /* ---------- THEME (only changes when the button is pressed) ---------- */
  var themeBtn = $('#themeBtn');
  function syncIcons() {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (themeBtn) themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
  }
  syncIcons();
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var de = document.documentElement, next = de.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    function apply() {
      de.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      var mt = $('#metaTheme'); if (mt) mt.setAttribute('content', next === 'dark' ? '#9A7AFB' : '#573AFC');
      var ms = $('#metaScheme'); if (ms) ms.setAttribute('content', next);
      syncIcons();
    }
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduce) { apply(); return; }
    var r = themeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    var rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    de.classList.add('theme-swap');
    var t = document.startViewTransition(apply);
    t.ready.then(function () {
      de.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + rad + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
    });
    t.finished.then(function () { de.classList.remove('theme-swap'); }, function () { de.classList.remove('theme-swap'); });
  });

  /* ---------- MOBILE MENU ---------- */
  var ham = $('#hamBtn'), menu = $('#mobileMenu');
  function closeMenu() { if (menu) menu.classList.remove('open'); if (ham) ham.setAttribute('aria-expanded', 'false'); }
  if (ham && menu) {
    ham.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      ham.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    menu.querySelectorAll('a,button').forEach(function (el) { el.addEventListener('click', closeMenu); });
  }

  /* ---------- HEADER hides on scroll down, returns on scroll up ---------- */
  (function () {
    var n = $('.nav'); if (!n) return;
    var last = window.scrollY, tick = false;
    function f() {
      var y = window.scrollY, d = y - last;
      if (Math.abs(d) > 6) { n.classList.toggle('up', d > 0 && y > 120); last = y; if (n.classList.contains('up')) closeMenu(); }
      if (y < 40) n.classList.remove('up');
      tick = false;
    }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(f); } }, { passive: true });
  })();

  /* ---------- BACK TO TOP ---------- */
  var tt = $('#toTop');
  if (tt) {
    var tk = false;
    var chk = function () { tt.classList.toggle('show', window.pageYOffset > 400); tk = false; };
    window.addEventListener('scroll', function () { if (!tk) { tk = true; requestAnimationFrame(chk); } }, { passive: true });
    chk();
  }

  /* ---------- INTRO.JS TOUR ----------
     Needs intro.js from the CDN (see index.html). Runs once on the first visit,
     and any time a button with data-tour="start" is pressed. */
  var TOUR_KEY = 'wm.pdf.tourDone';
  function steps() {
    return [
      { title: 'Welcome', intro: 'Quick 30 second tour of your PDF editor. Everything runs in your browser, so your files never leave your device.' },
      { element: '.file-actions [data-action="open"]', title: 'Open a PDF', intro: 'Start here, or just drag a PDF anywhere onto the page. You can also merge PDFs or turn images into a PDF.' },
      { element: '.modes', title: 'Three modes', intro: '<b>Edit</b> changes the content, <b>Pages</b> reorders, rotates and splits, <b>Convert</b> compresses and exports.' },
      { element: '#toolrail', title: 'Editing tools', intro: 'Edit existing text, add text, highlight, draw, add shapes, whiteout, insert images, sign and fill forms. Shortcut keys are on each tool.' },
      { element: '#propbar', title: 'Tool options', intro: 'Colour, font, size and stroke for the tool you picked appear here.' },
      { element: '.zoom', title: 'Zoom and undo', intro: 'Zoom in and out, or press Fit to match the page width. Undo and redo are right beside it.' },
      { element: '.file-actions [data-action="save"]', title: 'Save your PDF', intro: 'When you are done, press Save PDF. It downloads a new file and keeps your original untouched.' },
      { element: '#themeBtn', title: 'Light and dark', intro: 'Switch the theme any time. The tour is always in the Tour button in the header.' }
    ];
  }
  function startTour() {
    if (!window.introJs) return;
    closeMenu();
    if (window.__pdfEditor && window.__pdfEditor.setMode) { try { window.__pdfEditor.setMode('edit'); } catch (e) {} }
    window.scrollTo(0, 0);
    var tour = window.introJs().setOptions({
      steps: steps().filter(function (s) { var el = s.element && $(s.element); return !s.element || (el && el.offsetParent !== null); }),
      showProgress: true, showBullets: false, exitOnOverlayClick: true, scrollToElement: true,
      nextLabel: 'Next', prevLabel: 'Back', doneLabel: 'Done', skipLabel: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', hidePrev: true,
      tooltipClass: 'wm-tour', highlightClass: 'wm-tour-hl'
    });
    function done() { try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {} }
    tour.oncomplete(done); tour.onexit(done);
    tour.start();
  }
  window.wmStartTour = startTour;
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-tour="start"]');
    if (b) { e.preventDefault(); startTour(); }
  });
  window.addEventListener('load', function () {
    var seen = false; try { seen = localStorage.getItem(TOUR_KEY) === '1'; } catch (e) {}
    if (!seen && document.body.dataset.tool === 'home') setTimeout(startTour, 1200);
  });

  /* ---------- upload areas work with the keyboard too (Enter or Space) ---------- */
  document.addEventListener('keydown', function (e) {
    var d = e.target.closest && e.target.closest('.file-drop');
    if (d && d === e.target && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); d.click(); }
  });
})();
