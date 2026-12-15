/* Shared UI helpers: icons, formatting, menus, modals, drawers, toasts, tables, graph canvas. */
(function () {
  var D = window.ECP;
  var P = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
    db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    layers: '<path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
    shieldc: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    compass: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z"/>',
    flask: '<path d="M9 3h6"/><path d="M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2.2h12.4a1.5 1.5 0 0 0 1.3-2.2L14 9V3"/><path d="M7 15h10"/>',
    branch: '<path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    more: '<circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="19" cy="12" r="1.2" fill="currentColor"/>',
    chevd: '<path d="m6 9 6 6 6-6"/>', chevr: '<path d="m9 18 6-6-6-6"/>', chevl: '<path d="m15 18-6-6 6-6"/>',
    arrowl: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>', arrowr: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    listv: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>', check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>', info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    panel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>', minus: '<path d="M5 12h14"/>', download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', grip: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
    play: '<path d="M6 3l14 9-14 9z"/>', copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14 21 3"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    refresh: '<path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 18h.01"/>',
    wallet: '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20M16 15h2"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    server: '<rect x="2" y="3" width="20" height="8" rx="2"/><rect x="2" y="13" width="20" height="8" rx="2"/><path d="M6 7h.01M6 17h.01"/>',
    graph: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="10" cy="18" r="2.5"/><path d="M8.4 6.4l7.2 1.2M7.1 8.3l2 7.3M16.4 10l-4.8 6.2"/>',
    bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9.5 13.5h.01M14.5 13.5h.01M9.5 17h5"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    spark: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.85L12 16.9l-5.25 2.75 1-5.85L3.5 9.7l5.9-.9z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    compare: '<path d="M16 3h5v5M8 21H3v-5M21 3l-7 7M3 21l7-7"/>',
    undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>',
    filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54z"/>'
  };
  function I(n, cls) { return '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || P.file) + '</svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var RTF = new Intl.RelativeTimeFormat(window.LANG === 'vi' ? 'vi' : 'en', { numeric: 'auto' });
  function rel(iso) {
    var m = Math.round((new Date(iso) - D.NOW) / 60000), a = Math.abs(m);
    if (a < 1) return 'just now';
    if (a < 60) return RTF.format(m, 'minute');
    if (a < 1440) return RTF.format(Math.round(m / 60), 'hour');
    if (a < 10080) return RTF.format(Math.round(m / 1440), 'day');
    return date(iso);
  }
  var DF = new Intl.DateTimeFormat(window.LOC, { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });
  var DTF = new Intl.DateTimeFormat(window.LOC, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
  function date(iso) { return DF.format(new Date(iso)); }
  function dtime(iso) { return DTF.format(new Date(iso)); }
  var NF = new Intl.NumberFormat(window.LANG === 'vi' ? 'vi-VN' : 'en-US');
  function num(n) { return NF.format(n); }
  function pct(v) { return v == null ? '—' : Math.round(v * 100) + '%'; }
  function user(id) { return D.USERS[id] || { name: id, c: '' }; }
  function initials(name) { var p = name.split(' '); return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }
  function av(id, sm) { var u = user(id); return '<span class="avatar' + (sm ? ' sm' : '') + ' ' + u.c + '" aria-hidden="true">' + (id === 'sys' ? I('gear') : initials(u.name)) + '</span>'; }
  function who(id) { return '<span class="row" style="gap:7px">' + av(id, true) + '<span class="trunc">' + esc(user(id).name) + '</span></span>'; }
  var STMAP = { Active: 'ok', Inactive: '', Draft: 'warn', Published: 'ok', Processing: 'run', Failed: 'err', Completed: 'ok', Partial: 'warn', Cancelled: '', Running: 'run', Queued: '', Extracting: 'run', Chunking: 'run', Parsing: 'run', Done: 'ok', Current: 'acc', Archived: '', Unpublished: 'warn', Pass: 'ok', Fail: 'err', Review: 'warn' };
  function st(s, label) { return '<span class="st ' + (STMAP[s] || '') + '">' + esc(label || s) + '</span>'; }

  /* ---------- storage ---------- */
  function load(k, d) { try { var v = localStorage.getItem('ecp4-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem('ecp4-' + k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- toast ---------- */
  /* act = [label, hash]: adds a link and keeps the toast longer */
  function toast(t, act) {
    var box = document.getElementById('toasts'), el = document.createElement('div');
    el.className = 'toast'; el.innerHTML = I('check') + '<span>' + esc(t) + '</span>' + (act ? '<a class="toast-a" href="#' + act[1] + '">' + esc(act[0]) + '</a>' : ''); box.appendChild(el);
    setTimeout(function () { el.remove(); }, act ? 6000 : 2600);
  }

  /* ---------- menu ---------- */
  var curMenu = null;
  function closeMenu() { if (curMenu) { curMenu.el.remove(); curMenu = null; } }
  function menu(anchor, items, side) {
    if (curMenu && curMenu.anchor === anchor) { closeMenu(); return; }
    closeMenu();
    var el = document.createElement('div'); el.className = 'menu'; el.setAttribute('role', 'menu');
    el.innerHTML = items.map(function (it, i) {
      if (it === '-') return '<hr>';
      if (it.h) return '<div class="mh">' + esc(it.h) + '</div>';
      return '<button type="button" role="menuitem" data-mi="' + i + '" class="' + (it.danger ? 'danger ' : '') + (it.on ? 'is-on' : '') + '">' + (it.icon ? I(it.icon) : '') + '<span>' + esc(it.label) + '</span>' + (it.on ? '<span style="margin-left:auto">' + I('check') + '</span>' : '') + '</button>';
    }).join('');
    document.body.appendChild(el);
    var r = anchor.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
    var left = Math.min(Math.max(8, r.right - w), window.innerWidth - w - 8), top = r.bottom + 4;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4);
    if (side) { left = r.right + 8; top = Math.min(r.top, window.innerHeight - h - 8); }
    el.style.left = left + 'px'; el.style.top = top + 'px';
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-mi]'); if (!b) return; var it = items[+b.getAttribute('data-mi')]; closeMenu(); it.fn && it.fn(); });
    curMenu = { el: el, anchor: anchor };
    var first = el.querySelector('button'); if (first) first.focus();
  }
  document.addEventListener('click', function (e) { if (curMenu && !curMenu.el.contains(e.target) && !curMenu.anchor.contains(e.target)) closeMenu(); }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (curMenu) { var a = curMenu.anchor; closeMenu(); a.focus(); } else if (stack.length) stack[stack.length - 1].close(); }
    if (curMenu && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      var bs = [].slice.call(curMenu.el.querySelectorAll('button')), i = bs.indexOf(document.activeElement);
      bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus(); e.preventDefault();
    }
  });
  window.addEventListener('resize', closeMenu);
  document.addEventListener('scroll', closeMenu, true);

  /* ---------- modal / drawer ---------- */
  var stack = [];
  function modal(o) {
    var sc = document.createElement('div'); sc.className = 'scrim' + (o.drawer ? ' right' : '');
    var btns = (o.buttons || [{ label: 'Close' }]).map(function (b, i) { return '<button type="button" class="btn ' + (b.cls || '') + '" data-mb="' + i + '">' + esc(b.label) + '</button>'; }).join('');
    sc.innerHTML = '<div class="' + (o.drawer ? 'drawer' : 'modal' + (o.wide ? ' wide' : '')) + '" role="dialog" aria-modal="true" aria-labelledby="mdl-h"><div class="modal-h"><div class="grow"><h2 id="mdl-h">' + esc(o.title) + '</h2>' + (o.sub ? '<p class="muted sm" style="margin-top:2px">' + o.sub + '</p>' : '') + '</div><button type="button" class="btn btn-g btn-i btn-sm" data-mx aria-label="Close">' + I('x') + '</button></div><div class="modal-b">' + o.body + '</div>' + (btns ? '<div class="modal-f">' + btns + '</div>' : '') + '</div>';
    var prev = document.activeElement;
    function close(ok) { if (!sc.parentNode) return; sc.remove(); stack.splice(stack.indexOf(api), 1); if (prev && prev.focus) prev.focus(); if (ok !== true && o.onCancel) o.onCancel(); }
    var api = { close: close, el: sc };
    sc.addEventListener('mousedown', function (e) { if (e.target === sc) close(); });
    sc.addEventListener('click', function (e) {
      if (e.target.closest('[data-mx]')) return close();
      var b = e.target.closest('[data-mb]'); if (!b) return;
      var def = (o.buttons || [{ label: 'Close' }])[+b.getAttribute('data-mb')];
      if (!def.fn) return close();
      if (def.fn(sc, close) !== false) close(true);
    });
    document.body.appendChild(sc); stack.push(api);
    if (o.mount) o.mount(sc, close);
    var f = sc.querySelector('.modal-b input, .modal-b select, .modal-b textarea') || sc.querySelector('[data-mb]'); if (f) f.focus();
    return api;
  }
  function confirmDlg(o) {
    return modal({ title: o.title, body: '<p class="muted">' + o.text + '</p>', buttons: [{ label: 'Cancel' }, { label: o.ok || 'Confirm', cls: o.danger ? 'btn-dp' : 'btn-p', fn: function () { o.fn(); } }] });
  }
  function need(sc, sel, msg) {
    var el = sc.querySelector(sel); if (el.value.trim()) return true;
    el.focus(); el.style.borderColor = 'var(--err)'; var h = el.parentNode.querySelector('.err-t');
    if (!h) { h = document.createElement('span'); h.className = 'err-t xs'; h.style.color = 'var(--err)'; el.parentNode.appendChild(h); }
    h.textContent = msg; return false;
  }

  /* ---------- pagination ---------- */
  function pager(total, page, size, key) {
    var pages = Math.max(1, Math.ceil(total / size)), a = total ? (page - 1) * size + 1 : 0, b = Math.min(total, page * size);
    return '<div class="pager"><span>' + a + '–' + b + ' of ' + num(total) + '</span><span class="grow"></span><button type="button" class="btn btn-sm btn-i" data-pg="' + key + ':' + (page - 1) + '" aria-label="Previous page"' + (page <= 1 ? ' disabled' : '') + '>' + I('chevl') + '</button><span>Page ' + page + ' of ' + pages + '</span><button type="button" class="btn btn-sm btn-i" data-pg="' + key + ':' + (page + 1) + '" aria-label="Next page"' + (page >= pages ? ' disabled' : '') + '>' + I('chevr') + '</button></div>';
  }

  /* ---------- graph canvas ----------
     o: { nodes:[{id,n,k,x,y,sub}], edges:[{id,s,o,r}], w, h, sel:{t,id}, link:bool, onSelect(t,id), onLink(s,o) } */
  function graph(o) {
    var byId = {}; o.nodes.forEach(function (n) { byId[n.id] = n; });
    var edges = o.edges.filter(function (e) { return byId[e.s] && byId[e.o]; });
    var s = '<svg viewBox="0 0 ' + o.w + ' ' + o.h + '" role="img" aria-label="Graph with ' + o.nodes.length + ' nodes"><defs><marker id="ah" viewBox="0 0 10 10" refX="22" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="var(--line-2)"/></marker></defs>';
    edges.forEach(function (e) {
      var a = byId[e.s], b = byId[e.o], on = o.sel && o.sel.t === 'e' && o.sel.id === e.id;
      s += '<g data-ge="' + e.id + '" style="cursor:pointer"><line class="g-edge' + (e.cls ? ' ' + e.cls : '') + (on ? ' is-sel' : '') + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" marker-end="url(#ah)"/><line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="transparent" stroke-width="12"/>' +
        (e.r ? '<text class="g-elabel" x="' + ((a.x + b.x) / 2) + '" y="' + ((a.y + b.y) / 2 - 5) + '" text-anchor="middle">' + esc(e.r) + '</text>' : '') + '</g>';
    });
    o.nodes.forEach(function (n) {
      var on = o.sel && o.sel.t === 'n' && o.sel.id === n.id, r = n.r || 10;
      s += '<g class="g-node ' + (n.k || '') + (on ? ' is-sel' : '') + '" data-gn="' + n.id + '" tabindex="0" role="button" aria-label="' + esc(n.n) + '"><circle cx="' + n.x + '" cy="' + n.y + '" r="' + r + '"/><text x="' + n.x + '" y="' + (n.y + r + 14) + '" text-anchor="middle">' + esc(n.n.length > 30 ? n.n.slice(0, 29) + '…' : n.n) + '</text></g>';
    });
    s += '<line class="g-drag" data-gd x1="0" y1="0" x2="0" y2="0" style="display:none"/></svg>';
    var zb = '<div class="gzoom" role="group" aria-label="Zoom"><button type="button" data-gz="out" aria-label="Zoom out" title="Zoom out">−</button><span data-gzv>100%</span><button type="button" data-gz="in" aria-label="Zoom in" title="Zoom in">+</button><button type="button" data-gz="fit" aria-label="Reset zoom" title="Reset zoom">' + I('refresh') + '</button></div>';
    var html = '<div class="gwrap' + (o.link ? ' is-link' : '') + '" data-graph>' + s + zb + (o.link ? '<div class="gtip">Drag from one entity to another to create a relationship</div>' : '') + '</div>';
    function mount(root) {
      var wrap = root.querySelector('[data-graph]'); if (!wrap) return;
      var svg = wrap.querySelector('svg'), line = svg.querySelector('[data-gd]'), from = null;
      function pt(ev) { var p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
      svg.addEventListener('pointerdown', function (ev) {
        var g = ev.target.closest('[data-gn]'); if (!g || !o.link) return;
        from = byId[g.getAttribute('data-gn')]; line.setAttribute('x1', from.x); line.setAttribute('y1', from.y); line.setAttribute('x2', from.x); line.setAttribute('y2', from.y); line.style.display = '';
        svg.setPointerCapture(ev.pointerId); ev.preventDefault();
      });
      svg.addEventListener('pointermove', function (ev) { if (!from) return; var p = pt(ev); line.setAttribute('x2', p.x); line.setAttribute('y2', p.y); });
      svg.addEventListener('pointerup', function (ev) {
        if (!from) return; line.style.display = 'none';
        var p = pt(ev), hit = null;
        o.nodes.forEach(function (n) { if (n !== from && Math.hypot(n.x - p.x, n.y - p.y) < 22) hit = n; });
        var f = from; from = null;
        if (hit) o.onLink && o.onLink(f.id, hit.id); else if (Math.hypot(f.x - p.x, f.y - p.y) < 6) o.onSelect && o.onSelect('n', f.id);
      });
      svg.addEventListener('click', function (ev) {
        if (o.link) return;
        var g = ev.target.closest('[data-gn]'), e = ev.target.closest('[data-ge]');
        if (g) o.onSelect && o.onSelect('n', g.getAttribute('data-gn')); else if (e) o.onSelect && o.onSelect('e', e.getAttribute('data-ge'));
      });
      svg.addEventListener('keydown', function (ev) { var g = ev.target.closest('[data-gn]'); if (g && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); o.onSelect && o.onSelect('n', g.getAttribute('data-gn')); } });
    }
    return { html: html, mount: mount };
  }
  /* graph zoom and pan, delegated so it also works on graphs copied into the expanded view */
  function gzVB(svg) { if (!svg.dataset.vb) svg.dataset.vb = svg.getAttribute('viewBox'); return svg.getAttribute('viewBox').split(' ').map(Number); }
  function gzSet(svg, vb) {
    var b = svg.dataset.vb.split(' ').map(Number), z = b[2] / vb[2];
    svg.setAttribute('viewBox', vb.map(function (v) { return Math.round(v * 10) / 10; }).join(' '));
    var w = svg.closest('.gwrap'), l = w && w.querySelector('[data-gzv]'); if (l) l.textContent = Math.round(z * 100) + '%';
    if (w) w.classList.toggle('is-z', z > 1.01);
  }
  function gzStep(svg, f, cx, cy) {
    var vb = gzVB(svg), b = svg.dataset.vb.split(' ').map(Number), z = b[2] / vb[2], nz = Math.max(.5, Math.min(4, z * f)), k = z / nz;
    if (cx == null) { cx = vb[0] + vb[2] / 2; cy = vb[1] + vb[3] / 2; }
    gzSet(svg, [cx - (cx - vb[0]) * k, cy - (cy - vb[1]) * k, vb[2] * k, vb[3] * k]);
  }
  function gzReset(wrap) { var svg = wrap.querySelector('svg'); if (svg && svg.dataset.vb) gzSet(svg, svg.dataset.vb.split(' ').map(Number)); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-gz]'); if (!b) return;
    var svg = b.closest('.gwrap').querySelector('svg'), a = b.getAttribute('data-gz'); gzVB(svg);
    if (a === 'fit') gzSet(svg, svg.dataset.vb.split(' ').map(Number)); else gzStep(svg, a === 'in' ? 1.25 : .8);
  });
  document.addEventListener('wheel', function (e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    var svg = e.target.closest && e.target.closest('.gwrap svg'); if (!svg) return;
    e.preventDefault(); gzVB(svg);
    var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; p = p.matrixTransform(svg.getScreenCTM().inverse());
    gzStep(svg, e.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y);
  }, { passive: false });
  var gzPan = null;
  document.addEventListener('pointerdown', function (e) {
    var svg = e.target.closest && e.target.closest('.gwrap svg'); if (!svg || e.target.closest('[data-gn],[data-ge]')) return;
    gzVB(svg); gzPan = { svg: svg, x: e.clientX, y: e.clientY, vb: svg.getAttribute('viewBox').split(' ').map(Number) }; svg.closest('.gwrap').classList.add('is-pan');
  });
  document.addEventListener('pointermove', function (e) {
    if (!gzPan) return;
    var s = gzPan.vb[2] / gzPan.svg.clientWidth; gzSet(gzPan.svg, [gzPan.vb[0] - (e.clientX - gzPan.x) * s, gzPan.vb[1] - (e.clientY - gzPan.y) * s, gzPan.vb[2], gzPan.vb[3]]);
  });
  document.addEventListener('pointerup', function () { if (gzPan) { gzPan.svg.closest('.gwrap').classList.remove('is-pan'); gzPan = null; } });
  /* lay nodes on a circle when they have no coordinates */
  function ring(nodes, w, h) {
    var cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 50;
    nodes.forEach(function (n, i) { var a = -Math.PI / 2 + i * 2 * Math.PI / nodes.length; n.x = Math.round(cx + R * Math.cos(a) * (w > h ? 1.35 : 1)); n.y = Math.round(cy + R * Math.sin(a)); });
    return nodes;
  }

  function closeAll() { while (stack.length) stack[stack.length - 1].close(); }
  /* word-level diff of two texts: [['=', text] | ['-', text] | ['+', text]] */
  function wdiff(a, b) {
    var x = a.split(/(\s+)/), y = b.split(/(\s+)/), n = x.length, m = y.length, L = [], i, j, out = [];
    for (i = n; i >= 0; i--) { L[i] = []; for (j = m; j >= 0; j--) L[i][j] = i === n || j === m ? 0 : x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]); }
    function push(t, s) { var l = out[out.length - 1]; if (l && l[0] === t) l[1] += s; else out.push([t, s]); }
    for (i = 0, j = 0; i < n || j < m;) {
      if (i < n && j < m && x[i] === y[j]) { push('=', x[i]); i++; j++; }
      else if (j < m && (i === n || L[i][j + 1] >= L[i + 1][j])) push('+', y[j++]);
      else push('-', x[i++]);
    }
    /* group each changed stretch (only whitespace between edits) into one removed block then one added block, so it reads like a sentence */
    var g = [], k = 0;
    while (k < out.length) {
      if (out[k][0] === '=') { g.push(out[k++]); continue; }
      var del = '', ins = '';
      while (k < out.length && (out[k][0] !== '=' || (!out[k][1].trim() && k + 1 < out.length && out[k + 1][0] !== '='))) { if (out[k][0] !== '+') del += out[k][1]; if (out[k][0] !== '-') ins += out[k][1]; k++; }
      if (del) g.push(['-', del]); if (ins) g.push(['+', ins]);
    }
    return g;
  }
  window.UI = { closeAll: closeAll, I: I, esc: esc, rel: rel, date: date, dtime: dtime, num: num, pct: pct, user: user, av: av, who: who, st: st, load: load, save: save, toast: toast, menu: menu, closeMenu: closeMenu, modal: modal, confirm: confirmDlg, need: need, pager: pager, graph: graph, gzReset: gzReset, ring: ring, initials: initials, wdiff: wdiff };
})();
