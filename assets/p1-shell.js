/* Enterprise Knowledge Platform · P1 navigation shell.
   <body data-nav="platform" data-active="kb-list">  → Platform nav (Overview · Knowledge Service · Administration)
   <body data-nav="kb" data-kb="<id>" data-active="overview"> → KB workspace nav (6 menus) */
(function () {
  var I = {
    home: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    kb: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 0 1 0 7M21 20c0-2.6-1.6-4.8-4-5.6"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
    sources: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    onto: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v5M12 12l-6 5M12 12l6 5"/>',
    build: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
    quality: '<path d="M9 12l2 2 4-4"/><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/>',
    explore: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    back: '<path d="m15 6-6 6 6 6"/>'
  };
  function ico(k) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + I[k] + '</svg>'; }
  function item(href, icon, label, key, active, soon) {
    var on = key === active;
    return '<li><a class="nav-item' + (on ? ' active' : '') + '" href="' + href + '"' + (on ? ' aria-current="page"' : '') + '>' + ico(icon) +
      '<span class="nav-text">' + label + '</span>' + (soon ? '<span class="p1-soon" title="Màn hình chưa dựng">sắp có</span>' : '') + '</a></li>';
  }
  function section(label, items) { return '<div class="nav-section">' + (label ? '<div class="nav-label">' + label + '</div>' : '') + '<ul>' + items.join('') + '</ul></div>'; }

  function platformNav(a) {
    return section('', [item('#', 'home', 'Overview', 'dashboard', a, true)]) +
      section('Knowledge Service', [item('p1-kb-list.html', 'kb', 'Knowledge Base', 'kb-list', a)]) +
      section('Administration', [item('#', 'users', 'Người dùng', 'users', a, true), item('#', 'cog', 'Cấu hình', 'config', a, true)]);
  }
  function kbNav(a, kb) {
    var base = '?kb=' + encodeURIComponent(kb.id);
    var st = P1.STATUS[kb.status];
    return '<div class="p1-kb-ctx"><a class="p1-back" href="p1-kb-list.html">' + ico('back') + '<span>Tất cả Knowledge Base</span></a>' +
      '<div class="p1-kb-card"><div class="p1-kb-name" title="' + kb.name + '">' + kb.name + '</div>' +
      '<div class="p1-kb-meta"><span>' + kb.domain + '</span><span class="chip ' + st.chip + '">' + st.label + '</span></div></div></div>' +
      section('Knowledge Base', [
        item('p1-kb-overview.html' + base, 'home', 'Overview', 'overview', a),
        item('#', 'sources', 'Sources', 'sources', a, true),
        item('#', 'onto', 'Ontology', 'ontology', a, true),
        item('#', 'build', 'Construction', 'construction', a, true),
        item('#', 'quality', 'Quality', 'quality', a, true),
        item('#', 'explore', 'Explorer', 'explorer', a, true)
      ]);
  }

  function render() {
    var b = document.body, nav = b.getAttribute('data-nav'), a = b.getAttribute('data-active');
    var kbId = new URLSearchParams(location.search).get('kb') || b.getAttribute('data-kb');
    var kb = nav === 'kb' ? P1.kb(kbId) : null;
    var crumbs = nav === 'kb'
      ? '<a href="p1-kb-list.html">Knowledge Service</a><span class="sep" aria-hidden="true">›</span><a href="p1-kb-overview.html?kb=' + kb.id + '">' + kb.name + '</a><span class="sep" aria-hidden="true">›</span><span class="crumb-current" aria-current="page">' + b.getAttribute('data-title') + '</span>'
      : '<span>Knowledge Service</span><span class="sep" aria-hidden="true">›</span><span class="crumb-current" aria-current="page">' + b.getAttribute('data-title') + '</span>';
    document.getElementById('p1-header').outerHTML =
      '<header class="app-header"><div class="hdr-brand"><img class="logo logo-light" src="assets/msb_logo_black.svg" alt="MSB" height="20"><img class="logo logo-dark" src="assets/msb_logo_white.svg" alt="MSB" height="20"><span class="brand-text">Knowledge<br>Platform</span></div>' +
      '<div class="hdr-main"><nav class="breadcrumb" aria-label="Breadcrumb">' + crumbs + '</nav>' +
      '<div class="user-menu"><button class="user-btn" type="button" aria-label="Tài khoản Nguyễn Lan"><span class="avatar" aria-hidden="true">NL</span><span class="role" aria-hidden="true">Nguyễn Lan</span></button></div></div></header>';
    document.getElementById('p1-sidebar').outerHTML =
      '<aside class="sidebar" id="sidebar"><nav class="sidebar-nav" aria-label="Điều hướng chính">' +
      (nav === 'kb' ? kbNav(a, kb) : platformNav(a)) +
      '<div class="nav-bottom"><button class="theme-toggle" type="button" data-p1-theme></button></div></nav></aside>';
    syncTheme();
    document.querySelector('[data-p1-theme]').addEventListener('click', function () {
      var t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', t);
      try { localStorage.setItem('p1-theme', t); } catch (e) {}
      syncTheme();
    });
    document.querySelectorAll('a.nav-item[href="#"]').forEach(function (x) {
      x.addEventListener('click', function (e) { e.preventDefault(); P1.toast('Màn hình này sẽ dựng ở các bước sau.'); });
    });
  }
  function syncTheme() {
    var d = document.documentElement.getAttribute('data-theme') === 'dark';
    var t = document.querySelector('[data-p1-theme]'); if (t) t.textContent = d ? '☀  Giao diện sáng' : '☾  Giao diện tối';
  }
  try { var s = localStorage.getItem('p1-theme'); if (s) document.documentElement.setAttribute('data-theme', s); } catch (e) {}

  var toastTimer;
  P1.toast = function (msg) {
    var t = document.getElementById('p1-toast');
    if (!t) { t = document.createElement('div'); t.id = 'p1-toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  };
  P1.fmtNum = function (n) { return new Intl.NumberFormat(document.documentElement.lang || 'vi').format(n); };
  P1.fmtDate = function (iso) {
    return new Intl.DateTimeFormat(document.documentElement.lang || 'vi', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  };
  P1.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  document.addEventListener('DOMContentLoaded', render);
})();
