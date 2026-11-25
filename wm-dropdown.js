/* wm-dropdown.js
   Custom dropdown from the design file. Replaces the native select popup.
   The real <select> stays in the page (hidden) so existing code keeps working:
   reading or setting select.value / selectedIndex and 'change' events all still work.
   Call window.wmDropdown(rootElement) after adding new selects (dialogs do this). */
(function () {
  'use strict';
  var CH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  var CK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
  var uid = 0, all = [];
  var vDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  var iDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');

  function build(sel, block) {
    if (sel.dataset.dd || sel.hasAttribute('data-native')) return;
    sel.dataset.dd = '1';
    var id = 'ddl' + (++uid), wrap = document.createElement('div');
    wrap.className = 'ds-dd sm' + (block ? ' block' : '');
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ds-dd-btn';
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', id);
    if (sel.title) btn.title = sel.title;
    if (sel.getAttribute('aria-label')) btn.setAttribute('aria-label', sel.getAttribute('aria-label'));
    if (sel.disabled) btn.disabled = true;
    var val = document.createElement('span'); val.className = 'ds-dd-val';
    var ch = document.createElement('span'); ch.className = 'ds-dd-ch'; ch.innerHTML = CH;
    btn.appendChild(val); btn.appendChild(ch);
    var list = document.createElement('ul'); list.className = 'ds-dd-list'; list.id = id; list.setAttribute('role', 'listbox'); list.tabIndex = -1;
    var opts = [].slice.call(sel.options), items = opts.map(function (o, i) {
      var li = document.createElement('li'); li.id = id + '-o' + i; li.setAttribute('role', 'option'); li.dataset.i = i;
      li.innerHTML = '<span>' + o.text.replace(/</g, '&lt;') + '</span>' + (o.dataset.hint ? '<small>' + o.dataset.hint + '</small>' : '') + CK;
      if (o.disabled) li.setAttribute('aria-disabled', 'true');
      list.appendChild(li); return li;
    });
    sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(btn); wrap.appendChild(list); wrap.appendChild(sel);
    sel.classList.add('sr-only'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    var cur = Math.max(0, sel.selectedIndex), act = cur, buf = '', bt;

    function paint() {
      val.textContent = opts[cur] ? opts[cur].text : '';
      items.forEach(function (li, i) { li.setAttribute('aria-selected', i === cur ? 'true' : 'false'); li.classList.toggle('active', i === act); });
      btn.removeAttribute('aria-activedescendant');
      if (wrap.classList.contains('open') && items[act]) btn.setAttribute('aria-activedescendant', items[act].id);
      btn.disabled = sel.disabled;
    }
    function isOpen() { return wrap.classList.contains('open'); }
    function open() {
      all.forEach(function (a) { if (a !== api) a.close(); });
      var r = btn.getBoundingClientRect();
      wrap.classList.toggle('up', window.innerHeight - r.bottom < 290 && r.top > 290);
      wrap.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); act = cur; paint();
      if (items[act]) items[act].scrollIntoView({ block: 'nearest' });
    }
    function close(f) { wrap.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); paint(); if (f) btn.focus(); }
    function setIndex(i) { iDesc.set.call(sel, i); }
    function pick(i) {
      if (opts[i].disabled) return;
      cur = act = i; setIndex(i); sel.dispatchEvent(new Event('change', { bubbles: true })); close(true);
    }
    function move(to) {
      var n = items.length, s = to > act ? 1 : -1, i = to;
      while (i >= 0 && i < n && opts[i].disabled) i += s;
      if (i < 0 || i >= n) return; act = i; paint(); items[act].scrollIntoView({ block: 'nearest' });
    }
    var api = { close: close, sync: function () { cur = act = Math.max(0, iDesc.get.call(sel)); paint(); } };
    all.push(api);

    // code that sets select.value / selectedIndex keeps the visible button in step
    Object.defineProperty(sel, 'value', { configurable: true, get: function () { return vDesc.get.call(this); }, set: function (v) { vDesc.set.call(this, v); api.sync(); } });
    Object.defineProperty(sel, 'selectedIndex', { configurable: true, get: function () { return iDesc.get.call(this); }, set: function (v) { iDesc.set.call(this, v); api.sync(); } });
    sel.addEventListener('change', api.sync);

    btn.addEventListener('click', function () { isOpen() ? close() : open(); });
    btn.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); if (!isOpen()) open(); else move(act + (k === 'ArrowDown' ? 1 : -1)); }
      else if (k === 'Home' || k === 'End') { if (isOpen()) { e.preventDefault(); move(k === 'Home' ? 0 : items.length - 1); } }
      else if (k === 'Enter' || k === ' ') { if (isOpen()) { e.preventDefault(); e.stopPropagation(); pick(act); } }
      else if (k === 'Escape') { if (isOpen()) { e.preventDefault(); e.stopPropagation(); close(true); } }
      else if (k === 'Tab') { if (isOpen()) close(); }
      else if (k.length === 1 && !e.ctrlKey && !e.metaKey) {
        buf += k.toLowerCase(); clearTimeout(bt); bt = setTimeout(function () { buf = ''; }, 600);
        var s = opts.findIndex(function (o) { return !o.disabled && o.text.toLowerCase().indexOf(buf) === 0; });
        if (s > -1) {
          if (isOpen()) { act = s; paint(); items[s].scrollIntoView({ block: 'nearest' }); }
          else { cur = act = s; setIndex(s); sel.dispatchEvent(new Event('change', { bubbles: true })); paint(); }
        }
      }
    });
    list.addEventListener('mousedown', function (e) { e.preventDefault(); });
    list.addEventListener('click', function (e) { var li = e.target.closest('li'); if (li) pick(+li.dataset.i); });
    list.addEventListener('mousemove', function (e) { var li = e.target.closest('li'); if (li && !opts[+li.dataset.i].disabled && +li.dataset.i !== act) { act = +li.dataset.i; paint(); } });
    paint();
  }

  document.addEventListener('click', function (e) {
    document.querySelectorAll('.ds-dd.open').forEach(function (w) { if (!w.contains(e.target)) w.querySelector('.ds-dd-btn').click(); });
  });

  window.wmDropdown = function (root, block) {
    (root || document).querySelectorAll('select').forEach(function (s) { build(s, block); });
  };
  window.addEventListener('DOMContentLoaded', function () { window.wmDropdown(document); });
})();
