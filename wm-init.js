/* wm-init.js: sets the saved light/dark theme before the page paints, so there is no flash.
   Load it in <head>, before the stylesheets. */
(function () {
  var t = 'light';
  try { var s = localStorage.getItem('theme'); if (s === 'dark' || s === 'light') t = s; } catch (e) {}
  document.documentElement.setAttribute('data-theme', t);
  document.addEventListener('DOMContentLoaded', function () {
    var m = document.getElementById('metaTheme'); if (m) m.setAttribute('content', t === 'dark' ? '#9A7AFB' : '#573AFC');
    var c = document.getElementById('metaScheme'); if (c) c.setAttribute('content', t);
  });
})();
