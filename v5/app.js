/* Shell + router. Level 1 = ECP workspace, Level 2 = one Knowledge Base. Routes are plain hashes:
   #overview #knowledge-bases #activities #notifications #account #help · #kb-<id>-<page> · #kb-<id>-doc-<docId> */
(function () {
  var D = window.ECP, U = window.UI, I = U.I, esc = U.esc;
  var app = document.getElementById('app'), side = document.getElementById('side'), top = document.getElementById('top'), content = document.getElementById('content');
  var S = { collapsed: U.load('collapsed', false), open: U.load('open', { quality: true }) };
  var theme = U.load('theme', 'system');
  function applyTheme() { if (theme === 'system') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', theme); }
  applyTheme();

  var L1 = [
    { h: 'General' },
    { id: 'overview', l: 'Overview', i: 'grid' }, { id: 'knowledge-bases', l: 'Knowledge Bases', i: 'db' }, { id: 'access', l: 'Access management', i: 'lock' },
    { id: 'activities', l: 'My Activities', i: 'activity' }, { id: 'notifications', l: 'Notifications', i: 'bell', cnt: true },
    { h: 'Personal' },
    { id: 'account', l: 'Settings', i: 'gear' }, { id: 'help', l: 'Help & Support', i: 'help' }
  ];
  var L2 = [
    { h: 'Workspace' },
    { id: 'overview', l: 'Overview', i: 'grid' }, { id: 'sources', l: 'Sources', i: 'file' }, { id: 'construction', l: 'Construction', i: 'layers' },
    { h: 'Knowledge management' },
    { g: 'quality', l: 'Quality', i: 'shieldc', kids: [['content', 'Content & Chunks'], ['correction', 'Knowledge Correction'], ['issues', 'AI Issues']] },
    { id: 'metadata', l: 'Metadata Definition', i: 'tag' },
    { h: 'Discovery & testing' },
    { id: 'playground', l: 'Explorer', i: 'compass' },
    { g: 'evaluation', l: 'Evaluation', i: 'flask', kids: [['dataset', 'Dataset & Test Cases'], ['golden', 'Golden Set'], ['results', 'Criteria & Results']] },
    { h: 'Governance' },
    { id: 'versions', l: 'Versions', i: 'branch' }, { id: 'access', l: 'Settings', i: 'gear' }
  ];
  var PAGE_LABEL = {}; L2.forEach(function (x) { if (x.id) PAGE_LABEL[x.id] = [x.l]; if (x.kids) x.kids.forEach(function (k) { PAGE_LABEL[k[0]] = [x.l, k[1]]; }); });
  PAGE_LABEL.access = ['Settings', 'People & agents'];

  function kb(id) { for (var i = 0; i < D.KBS.length; i++) if (D.KBS[i].id === id) return D.KBS[i]; return null; }
  function unread() { return D.NOTI.filter(function (n) { return n.unread; }).length; }
  function parse() {
    var h = (location.hash || '').slice(1) || 'overview', m;
    if ((m = /^kb-([a-z0-9]+)-doc-([a-z0-9]+)$/.exec(h)) && kb(m[1])) return { lvl: 2, kb: kb(m[1]), page: 'doc', doc: m[2] };
    if ((m = /^kb-([a-z0-9]+)-job-([0-9]+)$/.exec(h)) && kb(m[1])) return { lvl: 2, kb: kb(m[1]), page: 'job', job: m[2] };
    if ((m = /^kb-([a-z0-9]+)-([a-z]+)$/.exec(h)) && kb(m[1]) && PAGE_LABEL[m[2]]) return { lvl: 2, kb: kb(m[1]), page: m[2] };
    if ((m = /^kb-([a-z0-9]+)$/.exec(h)) && kb(m[1])) return { lvl: 2, kb: kb(m[1]), page: 'overview' };
    if (window.L1P[h]) return { lvl: 1, page: h };
    return { lvl: 1, page: 'overview' };
  }

  /* ---------- sidebar ---------- */
  function brand() { return '<a class="brand" href="#overview" aria-label="MSB Context Platform home"><img class="logo logo-light" src="assets/msb_logo_black.svg" alt="MSB" height="32"><img class="logo logo-dark" src="assets/msb_logo_white.svg" alt="MSB" height="32"><img class="logo-symbol" src="assets/msb_symbol.svg" alt="MSB" height="32"><span class="brand-name">Context Platform</span></a>'; }
  function navItem(href, label, icon, on, extra) { return '<a class="nav-i' + (on ? ' is-on' : '') + '" href="#' + href + '"' + (on ? ' aria-current="page"' : '') + ' title="' + esc(label) + '">' + I(icon) + '<span class="lbl">' + esc(label) + '</span>' + (extra || '') + '</a>'; }
  function sideL1(r) {
    var n = unread();
    return brand() + '<nav class="side-scroll">' + L1.map(function (x) {
      if (x.h) return '<div class="nav-h">' + x.h + '</div>';
      return navItem(x.id, x.l, x.i, r.page === x.id, x.cnt && n ? '<span class="cnt">' + n + '</span>' : '');
    }).join('') + '</nav>' + foot();
  }
  function sideL2(r) {
    var k = r.kb, cur = r.page === 'doc' ? 'sources' : r.page === 'job' ? 'construction' : r.page;
    return brand() + '<a class="back-link" href="#knowledge-bases" title="All Knowledge Bases">' + I('arrowl') + '<span class="lbl">All Knowledge Bases</span></a>' +
      '<button type="button" class="kb-switch" data-kbswitch aria-label="Switch Knowledge Base" title="' + esc(k.name) + '"><span class="kb-ico ' + k.tone + '">' + I(k.icon) + '</span><span class="lbl grow trunc" style="font-weight:600">' + esc(k.name) + '</span><span class="lbl faint">' + I('chevd') + '</span></button>' +
      '<nav class="side-scroll">' + L2.map(function (x) {
        if (x.h) return '<div class="nav-h">' + x.h + '</div>';
        if (x.id) return navItem('kb-' + k.id + '-' + x.id, x.l, x.i, cur === x.id);
        var has = x.kids.some(function (c) { return c[0] === cur; }), open = S.open[x.g] || has;
        return '<div class="nav-grp' + (open ? ' is-open' : '') + (has ? ' has-on' : '') + '"><button type="button" class="nav-i" data-grp="' + x.g + '" aria-expanded="' + open + '" title="' + x.l + '">' + I(x.i) + '<span class="lbl">' + x.l + '</span><span class="chev">' + I('chevr') + '</span></button><div class="nav-sub">' +
          x.kids.map(function (c) { return '<a class="nav-i' + (cur === c[0] ? ' is-on' : '') + '" href="#kb-' + k.id + '-' + c[0] + '"' + (cur === c[0] ? ' aria-current="page"' : '') + '><span class="lbl">' + c[1] + '</span></a>'; }).join('') + '</div></div>';
      }).join('') + '</nav>' + foot();
  }
  function foot() { return '<div class="side-foot"><button type="button" class="nav-i collapse-btn" data-collapse title="' + (S.collapsed ? 'Expand sidebar' : 'Collapse sidebar') + '">' + I('panel') + '<span class="lbl">' + (S.collapsed ? 'Expand' : 'Collapse') + ' sidebar</span></button></div>'; }

  /* ---------- top bar ---------- */
  function topbar(crumbs) {
    var n = unread();
    return '<button type="button" class="btn btn-g btn-i menu-btn" data-mopen aria-label="Open navigation">' + I('menu') + '</button>' +
      '<nav class="crumbs grow" aria-label="Breadcrumb">' + crumbs.map(function (c, i) {
        var last = i === crumbs.length - 1;
        return (i ? (i <= crumbs.length - 2 ? '<span class="hide-m" style="display:contents">' + I('chevr') + '</span>' : I('chevr')) : '') + (last ? '<b class="trunc">' + esc(c[0]) + '</b>' : '<a class="trunc' + (i < crumbs.length - 2 ? ' hide-m' : '') + '" href="#' + c[1] + '">' + esc(c[0]) + '</a>');
      }).join('') + '</nav>' +
      '<button type="button" class="btn btn-g btn-i bell" data-bell aria-haspopup="dialog" aria-label="Notifications' + (n ? ', ' + n + ' unread' : '') + '">' + I('bell') + (n ? '<span class="dot"></span>' : '') + '</button>' +
      '<button type="button" class="avatar" data-me aria-label="Account menu">' + U.initials(U.user(D.ME).name) + '</button>';
  }

  /* ---------- render ---------- */
  var timers = [];
  window.APP = {
    kb: kb, rerender: render,
    every: function (fn, ms) { timers.push(setInterval(fn, ms)); },
    go: function (h) { if (location.hash.slice(1) === h) render(); else location.hash = h; },
    refreshChrome: function () { var r = parse(); side.innerHTML = r.lvl === 2 ? sideL2(r) : sideL1(r); var ka = content.querySelector('.kbh .acts'); if (ka && r.lvl === 2 && r.page !== 'doc') ka.innerHTML = hdrActs(r.kb); var b = top.querySelector('.bell'); if (b) { var n = unread(); b.innerHTML = I('bell') + (n ? '<span class="dot"></span>' : ''); } },
    setTheme: function (t) { theme = t; U.save('theme', t); applyTheme(); }, theme: function () { return theme; }
  };
  function render() {
    timers.forEach(clearInterval); timers = []; U.closeMenu(); U.closeAll(); closeBell(); closeKbPop();
    var r = parse(), out;
    app.classList.toggle('is-collapsed', !!S.collapsed); app.classList.remove('is-mopen');
    if (r.lvl === 1) {
      out = window.L1P[r.page](r);
      side.innerHTML = sideL1(r);
      top.innerHTML = topbar(out.crumbs || [[out.title]]);
      view('<div class="page">' + out.html + '</div>');
      document.title = out.title + ' · ECP';
    } else {
      var k = r.kb, lab = r.page === 'doc' ? ['Sources'] : r.page === 'job' ? ['Construction'] : PAGE_LABEL[r.page], sub = r.page === 'doc' || r.page === 'job';
      out = (window.L2P[r.page] || window.L2P.overview)(r);
      side.innerHTML = sideL2(r);
      var cr = [['Knowledge Bases', 'knowledge-bases'], [k.name, 'kb-' + k.id + '-overview']];
      if (r.page !== 'overview') { cr.push([lab[0], 'kb-' + k.id + '-' + (r.page === 'doc' ? 'sources' : r.page === 'job' ? 'construction' : r.page)]); if (lab[1] && !sub) cr.push([lab[1]]); if (out.crumb) cr.push([out.crumb]); }
      if (r.page === 'overview') cr[1] = [k.name];
      if (!sub && !lab[1] && r.page !== 'overview') cr[cr.length - 1] = [lab[0]];
      top.innerHTML = topbar(cr);
      view((out.doc ? docHeader(k, out.doc) : kbHeader(k)) + '<div class="page">' + out.html + '</div>');
      document.title = k.name + ' · ' + (lab[1] || lab[0]) + ' · ECP';
      k.accessed = D.NOW.toISOString();
    }
    content.scrollTop = 0;
    if (out.mount) out.mount(viewRoot);
  }
  /* each render gets a fresh root element, so listeners added by a page die with it */
  var viewRoot = null;
  function view(html) { content.innerHTML = ''; viewRoot = document.createElement('div'); viewRoot.innerHTML = html; content.appendChild(viewRoot); }
  function kbHeader(k) {
    return '<div class="kbh"><div class="kbh-in"><span class="kb-ico lg ' + k.tone + '">' + I(k.icon) + '</span><div class="grow"><div class="row wrap" style="gap:10px"><h1 class="trunc">' + esc(k.name) + '</h1>' + U.st(k.status) + '</div>' +
      '<div class="meta"><span class="kbid">KB ID: ' + esc(k.code) + '<button type="button" class="kbid-c" data-kbcopy="' + esc(k.code) + '" title="Copy KB ID" aria-label="Copy KB ID">' + I('copy') + '</button></span><span>' + I('branch') + 'Published <b style="font-weight:600;color:var(--fg)">' + k.ver + '</b></span><span>' + I('clock') + 'Updated ' + U.rel(k.updated) + '</span><span>' + I('user') + 'Owner: ' + esc(U.user(k.owner).name) + '</span></div></div>' +
      '<div class="acts row">' + hdrActs(k) + '</div></div></div>';
  }

  /* header actions on every KB page: Publish only when the KB has unpublished changes, Upload always (same style everywhere) */
  function hdrActs(k) {
    var ed = k.role === 'Owner' || k.role === 'Collaborator', n = ed ? window.L2U.unpub(k).length : 0;
    return (n ? '<button type="button" class="btn" data-kbpublish title="' + n + ' unpublished change' + (n > 1 ? 's' : '') + '">' + I('send') + '<span class="lbl">Publish</span><span class="cnt-chip">' + n + '</span></button>' : '') +
      (ed ? '<button type="button" class="btn btn-p" data-kbupload>' + I('upload') + '<span class="lbl">Upload</span></button>' : '') + '<button type="button" class="btn btn-i" data-kbmore aria-label="More actions">' + I('more') + '</button>';
  }
  /* Document Detail: the header shows the open document instead of the KB (breadcrumb still names the KB) */
  var UPF = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Ho_Chi_Minh' });
  function docHeader(k, d) {
    var ed = k.role === 'Owner' || k.role === 'Collaborator';
    return '<div class="kbh"><div class="kbh-in"><span class="kb-ico lg ft" title="' + esc(d.type) + ' file">' + I('file') + '<b>' + esc(d.type) + '</b></span><div class="grow"><div class="row wrap" style="gap:8px"><h1 class="trunc">' + esc(d.name) + '</h1>' + U.st(d.draft ? 'Draft' : d.status) + '<span class="ver">' + esc(d.ver) + '</span></div>' +
      '<div class="meta"><span>' + I('file') + esc(d.type) + '</span><span>' + esc(d.size) + '</span><span>' + I('user') + 'Uploaded by ' + esc(U.user(d.by).name) + '</span><span>' + I('clock') + 'Updated ' + UPF.format(new Date(d.updated)).replace(',', '') + '</span></div></div>' +
      '<div class="acts row">' + (d.draft && ed ? '<button type="button" class="btn btn-g btn-d" data-dcancel>Cancel draft</button><button type="button" class="btn" data-dpub>' + I('send') + '<span class="lbl">Publish version</span></button>' : '') + hdrActs(k) + '</div></div></div>';
  }
  window.UPF = function (iso) { return UPF.format(new Date(iso)).replace(',', ''); };

  /* ---------- global events ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target, b;
    if ((b = t.closest('[data-collapse]'))) { S.collapsed = !S.collapsed; U.save('collapsed', S.collapsed); app.classList.toggle('is-collapsed', S.collapsed); APP.refreshChrome(); return; }
    if (t.closest('[data-mopen]')) { app.classList.add('is-mopen'); return; }
    if (app.classList.contains('is-mopen') && !t.closest('.side')) app.classList.remove('is-mopen');
    if ((b = t.closest('[data-grp]'))) {
      if (S.collapsed && window.innerWidth > 760) {
        var gx = L2.filter(function (x) { return x.g === b.getAttribute('data-grp'); })[0], kid = parse().kb.id;
        U.menu(b, [{ h: gx.l }].concat(gx.kids.map(function (c) { return { label: c[1], on: location.hash === '#kb-' + kid + '-' + c[0], fn: function () { location.hash = 'kb-' + kid + '-' + c[0]; } }; })), true);
        return;
      }
      var g = b.getAttribute('data-grp'), grp = b.parentNode, open = !grp.classList.contains('is-open');
      grp.classList.toggle('is-open', open); b.setAttribute('aria-expanded', open); S.open[g] = open; U.save('open', S.open); return;
    }
    if ((b = t.closest('[data-kbcopy]'))) { window.COPY(b.getAttribute('data-kbcopy'), 'KB ID copied'); return; }
    if ((b = t.closest('[data-kbswitch]'))) { U.closeMenu(); closeBell(); kbPop ? closeKbPop() : openKbPop(b); return; }
    if ((b = t.closest('[data-me]'))) {
      var u = U.user(D.ME), lang = (window.PREF && window.PREF.lang) || 'English';
      function setLang(l) { if (window.PREF) window.PREF.lang = l; U.save('lang', l); U.toast(l === 'Tiếng Việt' ? 'Đã chuyển sang Tiếng Việt' : 'Language set to English'); }
      U.menu(b, [{ h: u.name + ' · ' + u.email }, { label: 'View profile', icon: 'user', fn: function () { location.hash = 'account'; } }, '-', { h: 'Theme' },
        { label: 'System', icon: 'monitor', on: theme === 'system', fn: function () { APP.setTheme('system'); } }, { label: 'Light', icon: 'sun', on: theme === 'light', fn: function () { APP.setTheme('light'); } }, { label: 'Dark', icon: 'moon', on: theme === 'dark', fn: function () { APP.setTheme('dark'); } },
        '-', { h: 'Language' }, { label: 'Tiếng Việt', icon: 'globe', on: lang === 'Tiếng Việt', fn: function () { setLang('Tiếng Việt'); } }, { label: 'English', icon: 'globe', on: lang === 'English', fn: function () { setLang('English'); } },
        '-', { label: 'Help & Support', icon: 'help', fn: function () { location.hash = 'help'; } }, { label: 'Sign out', icon: 'logout', fn: signOut }]);
      return;
    }
    if ((b = t.closest('[data-bell]'))) { U.closeMenu(); bellOpen ? closeBell() : openBell(b); return; }
    if (t.closest('[data-kbshare]')) return window.KBACT.share(parse().kb);
    if (t.closest('[data-kbpublish]')) return window.KBACT.publish(parse().kb);
    if (t.closest('[data-kbupload]')) return window.L2U.upload(parse().kb);
    if ((b = t.closest('[data-kbmore]'))) { var pr = parse(); return window.KBACT.more(b, pr.kb, null, true, pr.doc ? window.L2U.docs(pr.kb).filter(function (x) { return x.id === pr.doc; })[0] : null); }
    if ((b = t.closest('[data-pg]')) && window.PAGER) { var p = b.getAttribute('data-pg').split(':'); window.PAGER[p[0]] = +p[1]; render(); return; }
  });
  /* ---------- KB switcher: search accessible KBs by name, open one's Overview, or create a new KB ---------- */
  var kbPop = null;
  function closeKbPop() { if (kbPop) { kbPop.remove(); kbPop = null; } }
  function openKbPop(anchor) {
    var cur = parse().kb, el = document.createElement('div'); el.className = 'npop kbpop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Switch Knowledge Base');
    el.innerHTML = '<div class="kbpop-s"><label class="search"><span class="sr">Search KB by name</span>' + I('search') + '<input class="inp" id="kbp-q" placeholder="Search KB by name..." autocomplete="off"></label></div><div class="kbpop-l" role="listbox"></div><div class="kbpop-f"><button type="button" class="btn btn-p btn-sm" data-kbpnew>' + I('plus') + 'Create Knowledge Base</button></div>';
    function list(q) {
      q = (q || '').toLowerCase().trim();
      var ks = D.KBS.filter(function (k) { return !q || k.name.toLowerCase().indexOf(q) !== -1; }).sort(function (a, c) { return a.id === cur.id ? -1 : c.id === cur.id ? 1 : c.accessed < a.accessed ? -1 : 1; });
      el.querySelector('.kbpop-l').innerHTML = ks.length ? ks.map(function (k) { var on = k.id === cur.id; return '<button type="button" class="kbpop-i' + (on ? ' is-on' : '') + '" role="option" aria-selected="' + on + '" data-kbgo="' + k.id + '"><span class="kb-ico ' + k.tone + '">' + I(k.icon) + '</span><span class="grow trunc">' + esc(k.name) + '</span>' + (on ? I('check') : '') + '</button>'; }).join('') : '<div class="ac-empty">No Knowledge Bases match</div>';
    }
    list(''); document.body.appendChild(el);
    var r = anchor.getBoundingClientRect(); el.style.top = (r.bottom + 6) + 'px'; el.style.left = Math.max(8, r.left) + 'px'; el.style.width = Math.max(300, r.width) + 'px';
    el.querySelector('#kbp-q').addEventListener('input', function (e) { list(e.target.value); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'kbp-q') { var f = el.querySelector('[data-kbgo]'); if (f) f.click(); } });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-kbgo]');
      if (b) { closeKbPop(); location.hash = 'kb-' + b.getAttribute('data-kbgo') + '-overview'; return; }
      if (e.target.closest('[data-kbpnew]')) { closeKbPop(); window.KBACT.create(); }
    });
    kbPop = el; el.querySelector('#kbp-q').focus();
  }
  document.addEventListener('click', function (e) { if (kbPop && !kbPop.contains(e.target) && !e.target.closest('[data-kbswitch]')) closeKbPop(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && kbPop) { closeKbPop(); var b = side.querySelector('[data-kbswitch]'); if (b) b.focus(); } });
  /* ---------- notifications dropdown: latest items first, "View all" opens the Notifications page ---------- */
  var NIC = { processing: 'layers', share: 'share', permission: 'lock', approval: 'users', publish: 'send' }, bellOpen = null;
  function closeBell() { if (bellOpen) { bellOpen.remove(); bellOpen = null; } }
  function openBell(anchor) {
    var el = document.createElement('div'); el.className = 'npop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Notifications');
    function draw() {
      var n = unread(), list = D.NOTI.slice().sort(function (a, c) { return a.at < c.at ? 1 : -1; }).slice(0, 6);
      el.innerHTML = '<div class="npop-h"><b class="grow">Notifications</b>' + (n ? '<button type="button" class="btn btn-g btn-sm" data-nall>' + I('check') + 'Mark all as read</button>' : '') + '</div>' +
        '<div class="npop-b">' + (list.length ? list.map(function (x) { return '<button type="button" class="npop-i' + (x.unread ? ' is-unread' : '') + '" data-ngo="' + x.id + '"><span class="ico-sq ' + (x.ic === 'acc' ? 'acc' : x.ic) + '">' + I(NIC[x.type]) + '</span><span class="grow" style="min-width:0"><span class="t">' + esc(x.t) + '</span><span class="xs faint">' + esc(x.d) + ' · ' + U.rel(x.at) + '</span></span>' + (x.unread ? '<span class="udot" aria-label="Unread"></span>' : '') + '</button>'; }).join('') : '<div class="empty sm"><b>You are all caught up</b></div>') + '</div>' +
        '<a class="npop-f" href="#notifications" data-nview>View all notifications' + I('arrowr') + '</a>';
    }
    draw(); document.body.appendChild(el);
    var r = anchor.getBoundingClientRect(); el.style.top = (r.bottom + 6) + 'px'; el.style.right = Math.max(8, window.innerWidth - r.right) + 'px';
    el.addEventListener('click', function (e) {
      var b;
      if (e.target.closest('[data-nall]')) { D.NOTI.forEach(function (x) { x.unread = false; }); draw(); APP.refreshChrome(); return; }
      if ((b = e.target.closest('[data-ngo]'))) { var x = D.NOTI.filter(function (y) { return y.id === +b.getAttribute('data-ngo'); })[0]; x.unread = false; closeBell(); APP.refreshChrome(); location.hash = 'kb-' + x.kb + '-' + x.go; return; }
      if (e.target.closest('[data-nview]')) closeBell();
    });
    bellOpen = el;
  }
  document.addEventListener('click', function (e) { if (bellOpen && !bellOpen.contains(e.target) && !e.target.closest('[data-bell]')) closeBell(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && bellOpen) { closeBell(); var b = top.querySelector('[data-bell]'); if (b) b.focus(); } });
  function signOut() {
    U.confirm({ title: 'Sign out?', text: 'You will need to sign in again to access your Knowledge Bases.', ok: 'Sign out', fn: function () {
      content.innerHTML = '<div class="page"><div class="panel empty" style="max-width:420px;margin:60px auto"><img class="logo logo-light" src="assets/msb_logo_black.svg" alt="MSB" height="24"><img class="logo logo-dark" src="assets/msb_logo_white.svg" alt="MSB" height="24"><b style="font-size:16px;margin-top:8px">You are signed out</b><p>Sign in with your MSB account to continue.</p><button type="button" class="btn btn-p" data-signin style="margin-top:8px">Sign in</button></div></div>';
      content.querySelector('[data-signin]').onclick = function () { U.toast('Signed in as ' + U.user(D.ME).name); render(); };
    } });
  }
  window.addEventListener('hashchange', render);
  render();
})();
