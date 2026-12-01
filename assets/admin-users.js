/* System administration · users.
   admin-users.html: "Người dùng & phân quyền" (System Admin only): user list with filters, invite, system role, lock / unlock,
   bulk actions, and the role × permission reference ("Vai trò & quyền").
   user-detail.html?u=<id|me>: profile, access (system role, KB roles, PII) and activity. Anyone can open their own profile
   (avatar menu › Xem hồ sơ); other users' profiles are System Admin only.
   Mock: users from admin-data.js, kept in this browser (ecp-users-v1). The signed-in user follows the mock role. */
(function () {
  var P = window.ECP_KB, AD = window.ECP_ADMIN_DATA;
  var qs = new URLSearchParams(location.search);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var norm = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase(); };
  var lang = function () { return document.documentElement.lang || 'vi'; };
  var parts = function (d, o) { return new Intl.DateTimeFormat(lang(), o).formatToParts(d).filter(function (x) { return x.type !== 'literal'; }).map(function (x) { return x.value; }); };
  var fmtD = function (iso) { return iso ? parts(new Date(iso.length > 10 ? iso : iso + 'T00:00'), { day: '2-digit', month: '2-digit', year: 'numeric' }).join('/') : '–'; };
  var fmtDT = function (iso) { return iso ? fmtD(iso) + ' ' + new Intl.DateTimeFormat(lang(), { hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) : 'Chưa đăng nhập'; };
  var today = function () { var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  var toast = function (m) { if (P && P.toast) P.toast(m); };
  var initials = function (n) { var w = n.split(/\s+/); return (w[0][0] + w[w.length - 1][0]).toUpperCase(); };

  var KEY = 'ecp-users-v1', U = null;
  try { if (qs.get('mock') === 'reset') localStorage.removeItem(KEY); U = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (!U) U = AD.build();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(U)); } catch (e) {} }
  function user(id) { return U.filter(function (u) { return u.id === id; })[0]; }
  function role() { return document.documentElement.getAttribute('data-role') || 'owner'; }
  /* the header always shows Nguyễn Lan; her system role follows the mock role switch (System Admin when role=admin) */
  function me() { return 'nl'; }
  function isAdmin() { return role() === 'admin'; }
  function kbName(id) { var k = P.get(id); return k ? k.name : id; }

  var SYS = { admin: ['System Admin', 'chip-info'], user: ['Người dùng', 'chip-neutral'] };
  var ST = { active: ['Đang hoạt động', 'chip-success'], locked: ['Đã khóa', 'chip-error'], invited: ['Đã mời', 'chip-warning'], disabled: ['Ngừng sử dụng', 'chip-neutral'] };
  var KBR = { owner: 'Owner', steward: 'Steward', consumer: 'Consumer' };
  var chip = function (m, k) { return '<span class="chip ' + m[k][1] + '">' + m[k][0] + '</span>'; };
  var av = function (u, big) { return '<span class="avatar' + (big ? ' ad-av-lg' : '') + '" aria-hidden="true">' + initials(u.name) + '</span>'; };
  var ICO = {
    plus: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    more: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>',
    lock: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    trash: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    ok: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
    no: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>'
  };

  function dlg(o) {
    var d = document.createElement('dialog');
    d.className = 'q-dialog ad-dlg' + (o.size ? ' is-' + o.size : '');
    d.setAttribute('aria-label', o.title);
    d.innerHTML = '<h2>' + esc(o.title) + '</h2><div class="ad-dlg-body">' + (o.html || '') + '</div><div class="qd-foot"></div>';
    var foot = d.querySelector('.qd-foot');
    (o.actions || [{ l: 'Đóng' }]).forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (a.cls || 'btn-secondary'); b.textContent = a.l;
      b.addEventListener('click', function () { if (a.fn && a.fn(d) === false) return; d.close(); });
      foot.appendChild(b);
    });
    d.addEventListener('close', function () { d.remove(); });
    document.body.appendChild(d); d.showModal();
    if (o.mount) o.mount(d);
    return d;
  }
  function crumbs(list) {
    var nav = $('.app-header .breadcrumb'); if (!nav) return;
    nav.innerHTML = list.map(function (c, i) { return i === list.length - 1 ? '<span class="crumb-current" aria-current="page">' + esc(c[0]) + '</span>' : (c[1] ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' : '<span>' + esc(c[0]) + '</span>') + '<span class="sep" aria-hidden="true">›</span>'; }).join('');
  }
  function denied(root, what) {
    root.innerHTML = '<section class="card ad-denied"><h1 class="page-title">' + esc(what) + '</h1><p><b>Bạn không có quyền xem mục này.</b></p><p class="muted">Mục này chỉ dành cho System Admin. Cần thêm quyền? Liên hệ System Admin.</p><a class="btn btn-secondary" href="user-detail.html?u=me">Xem hồ sơ của tôi</a></section>';
  }
  /* guards shared by list and detail: never lock or demote yourself, keep at least one active System Admin */
  function admins() { return U.filter(function (u) { return u.sys === 'admin' && u.status === 'active'; }); }
  function guard(ids, act) {
    if (ids.indexOf(me()) !== -1 && (act === 'lock' || act === 'demote' || act === 'disable')) return 'Bạn không thể tự khóa hoặc tự gỡ quyền System Admin của chính mình.';
    if (act === 'lock' || act === 'demote' || act === 'disable') {
      var left = admins().filter(function (u) { return ids.indexOf(u.id) === -1; });
      if (!left.length) return 'Hệ thống cần ít nhất một System Admin đang hoạt động.';
    }
    return '';
  }

  /* ======================= Người dùng & phân quyền ======================= */
  var F = { q: '', sys: '', st: '', dept: '' }, SEL = {}, TAB = qs.get('tab') === 'roles' ? 'roles' : 'users';
  function viewUsers(root) {
    crumbs([['Quản trị hệ thống', ''], ['Người dùng & phân quyền', '']]);
    if (!isAdmin()) return denied(root, 'Người dùng & phân quyền');
    var c = { all: U.length, active: 0, locked: 0, invited: 0, admin: 0 };
    U.forEach(function (u) { c[u.status] = (c[u.status] || 0) + 1; if (u.sys === 'admin') c.admin++; });
    root.innerHTML = '<div class="ad-head"><div><h1 class="page-title">Người dùng & phân quyền</h1><p class="muted">Tài khoản đăng nhập bằng SSO MSB. Gán vai trò hệ thống và quyền theo từng Knowledge Base.</p></div>' +
        '<button class="btn btn-primary" type="button" data-invite>' + ICO.plus + 'Thêm người dùng</button></div>' +
      '<div class="ad-stats">' + [['Tổng người dùng', c.all], ['Đang hoạt động', c.active], ['Đã mời', c.invited || 0], ['Đã khóa', c.locked || 0], ['System Admin', c.admin]].map(function (s) { return '<div class="card ad-stat"><span class="muted text-sm">' + s[0] + '</span><b>' + s[1] + '</b></div>'; }).join('') + '</div>' +
      '<div class="tabs ad-tabs" role="tablist" aria-label="Người dùng & phân quyền"><button role="tab" type="button" data-tab="users" aria-selected="' + (TAB === 'users') + '">Người dùng</button><button role="tab" type="button" data-tab="roles" aria-selected="' + (TAB === 'roles') + '">Vai trò & quyền</button></div>' +
      '<div data-pane></div>';
    $$('[data-tab]', root).forEach(function (b) { b.addEventListener('click', function () { TAB = b.getAttribute('data-tab'); history.replaceState(null, '', TAB === 'roles' ? '?tab=roles' : location.pathname); viewUsers(root); }); });
    $('[data-invite]', root).addEventListener('click', function () { invite(root); });
    if (TAB === 'roles') return rolesPane($('[data-pane]', root));
    usersPane($('[data-pane]', root), root);
  }
  function usersPane(box, root) {
    var depts = []; U.forEach(function (u) { if (u.dept && depts.indexOf(u.dept) === -1) depts.push(u.dept); }); depts.sort();
    var sel = function (k, label, opts) { return '<label class="sr-only" for="f-' + k + '">' + label + '</label><select class="input ad-sel" id="f-' + k + '" data-f="' + k + '"><option value="">' + label + ': Tất cả</option>' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (F[k] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
    box.innerHTML = '<div class="page-toolbar ad-tool"><label class="sr-only" for="f-q">Tìm người dùng</label><input class="input ad-search" id="f-q" type="search" placeholder="Tìm theo tên, email hoặc mã nhân viên…" value="' + esc(F.q) + '" data-f="q">' +
        sel('sys', 'Vai trò hệ thống', [['admin', 'System Admin'], ['user', 'Người dùng']]) + sel('st', 'Trạng thái', Object.keys(ST).map(function (k) { return [k, ST[k][0]]; })) + sel('dept', 'Phòng ban', depts.map(function (d) { return [d, d]; })) +
        '<button class="btn btn-ghost" type="button" data-clear hidden>Xóa lọc</button></div>' +
      '<div class="ad-bulk" data-bulk hidden><span class="grow" data-bulk-n></span><button class="btn btn-sm btn-secondary" type="button" data-b="role">Đổi vai trò hệ thống</button><button class="btn btn-sm btn-secondary" type="button" data-b="unlock">Mở khóa</button><button class="btn btn-sm btn-danger-outline" type="button" data-b="lock">Khóa tài khoản</button><button class="btn btn-sm btn-ghost" type="button" data-b="clear">Bỏ chọn</button></div>' +
      '<div class="card ad-card"><div class="ad-scroll"><table class="table ad-table"><caption class="sr-only">Người dùng</caption><thead><tr><th class="ad-ck" scope="col"><input type="checkbox" data-all aria-label="Chọn tất cả người dùng đang hiển thị"></th><th scope="col">Người dùng</th><th scope="col">Phòng ban</th><th scope="col">Vai trò hệ thống</th><th scope="col">Quyền Knowledge Base</th><th scope="col">Trạng thái</th><th scope="col">Đăng nhập gần nhất</th><th class="ad-act" scope="col"><span class="sr-only">Thao tác</span></th></tr></thead><tbody data-rows></tbody></table></div><div class="ad-foot muted text-sm" data-count></div></div>';
    function rows() {
      var q = norm(F.q.trim());
      return U.filter(function (u) { return (!q || norm(u.name + ' ' + u.email + ' ' + u.emp).indexOf(q) !== -1) && (!F.sys || u.sys === F.sys) && (!F.st || u.status === F.st) && (!F.dept || u.dept === F.dept); });
    }
    function draw() {
      var list = rows();
      $('[data-rows]', box).innerHTML = list.length ? list.map(function (u) {
        var n = { owner: 0, steward: 0, consumer: 0 }; u.kbRoles.forEach(function (r) { n[r.role]++; });
        var kb = ['owner', 'steward', 'consumer'].filter(function (k) { return n[k]; }).map(function (k) { return KBR[k] + ' ' + n[k]; }).join(' · ');
        return '<tr data-href="user-detail.html?u=' + u.id + '"><td class="ad-ck"><input type="checkbox" data-ck="' + u.id + '"' + (SEL[u.id] ? ' checked' : '') + ' aria-label="Chọn ' + esc(u.name) + '"></td>' +
          '<td><div class="ad-who">' + av(u) + '<span><a class="ad-name" href="user-detail.html?u=' + u.id + '">' + esc(u.name) + '</a>' + (u.id === me() ? ' <span class="muted text-sm">(bạn)</span>' : '') + '<span class="muted text-sm">' + esc(u.email) + '</span></span></div></td>' +
          '<td><span class="ad-dept">' + esc(u.dept) + '</span></td><td>' + chip(SYS, u.sys) + '</td><td>' + (kb ? '<span class="text-sm">' + kb + '</span>' : '<span class="muted text-sm">Chưa có quyền KB</span>') + '</td>' +
          '<td>' + chip(ST, u.status) + '</td><td class="nowrap text-sm">' + fmtDT(u.last) + '</td>' +
          '<td class="ad-act"><button class="icon-btn" type="button" data-menu="' + u.id + '" aria-haspopup="menu" aria-label="Thao tác cho ' + esc(u.name) + '">' + ICO.more + '</button></td></tr>';
      }).join('') : '<tr><td colspan="8"><div class="ad-empty"><b>Không có người dùng khớp bộ lọc</b><button class="btn btn-secondary btn-sm" type="button" data-clear2>Xóa lọc</button></div></td></tr>';
      var n = Object.keys(SEL).filter(function (k) { return SEL[k]; }).length;
      $('[data-bulk]', box).hidden = !n; $('[data-bulk-n]', box).textContent = 'Đã chọn ' + n + ' người dùng';
      $('[data-count]', box).textContent = 'Hiển thị ' + list.length + ' / ' + U.length + ' người dùng';
      $('[data-clear]', box).hidden = !(F.q || F.sys || F.st || F.dept);
      var all = $('[data-all]', box), vis = list.filter(function (u) { return SEL[u.id]; }).length;
      all.checked = list.length > 0 && vis === list.length; all.indeterminate = vis > 0 && vis < list.length;
    }
    $$('[data-f]', box).forEach(function (el) { el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', function () { F[el.getAttribute('data-f')] = el.value; draw(); }); });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button,input,a');
      if (b && (b.matches('[data-clear]') || b.matches('[data-clear2]'))) { F = { q: '', sys: '', st: '', dept: '' }; return viewUsers(root); }
      if (b && b.matches('[data-all]')) { rows().forEach(function (u) { SEL[u.id] = b.checked; }); return draw(); }
      if (b && b.matches('[data-ck]')) { SEL[b.getAttribute('data-ck')] = b.checked; return draw(); }
      if (b && b.matches('[data-menu]')) return menu(b, user(b.getAttribute('data-menu')), root);
      if (b && b.matches('[data-b]')) {
        var ids = Object.keys(SEL).filter(function (k) { return SEL[k]; }), act = b.getAttribute('data-b');
        if (act === 'clear') { SEL = {}; return draw(); }
        if (act === 'role') return sysRoleDlg(ids, root);
        return lockDlg(ids, act === 'lock', root);
      }
      if (b) return;
      var tr = e.target.closest('[data-href]'); if (tr) location.href = tr.getAttribute('data-href');
    });
    draw();
  }
  var openMenu = null;
  function menu(btn, u, root) {
    if (openMenu) { openMenu.remove(); openMenu = null; }
    var m = document.createElement('div'); m.className = 'menu ad-menu'; m.setAttribute('role', 'menu');
    m.innerHTML = '<a class="menu-item" role="menuitem" href="user-detail.html?u=' + u.id + '">Xem chi tiết</a><a class="menu-item" role="menuitem" href="user-detail.html?u=' + u.id + '&tab=access">Quản lý quyền KB</a>' +
      '<button class="menu-item" role="menuitem" type="button" data-m="role">Đổi vai trò hệ thống</button>' +
      (u.status === 'invited' ? '<button class="menu-item" role="menuitem" type="button" data-m="resend">Gửi lại lời mời</button>' : '') +
      '<div class="menu-sep" role="separator"></div>' + (u.status === 'locked' ? '<button class="menu-item" role="menuitem" type="button" data-m="unlock">Mở khóa</button>' : '<button class="menu-item is-danger" role="menuitem" type="button" data-m="lock">Khóa tài khoản</button>');
    document.body.appendChild(m);
    var r = btn.getBoundingClientRect(); m.style.position = 'fixed'; m.style.top = (r.bottom + 4) + 'px'; m.style.left = Math.max(8, r.right - 200) + 'px';
    openMenu = m; var first = m.querySelector('.menu-item'); if (first) first.focus();
    m.addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]'); if (!b) return;
      var a = b.getAttribute('data-m'); m.remove(); openMenu = null;
      if (a === 'role') sysRoleDlg([u.id], root);
      else if (a === 'resend') toast('Đã gửi lại lời mời tới ' + u.email + '.');
      else lockDlg([u.id], a === 'lock', root);
    });
    setTimeout(function () { document.addEventListener('click', function close(e) { if (openMenu && !openMenu.contains(e.target)) { openMenu.remove(); openMenu = null; document.removeEventListener('click', close); } }); }, 0);
    m.addEventListener('keydown', function (e) { if (e.key === 'Escape') { m.remove(); openMenu = null; btn.focus(); } });
  }
  function names(ids) { return ids.map(function (i) { return user(i).name; }); }
  function lockDlg(ids, lock, root, after) {
    var err = lock ? guard(ids, 'lock') : '';
    if (err) return dlg({ title: 'Không thể khóa', html: '<p>' + esc(err) + '</p>' });
    dlg({ title: (lock ? 'Khóa ' : 'Mở khóa ') + (ids.length > 1 ? ids.length + ' tài khoản' : 'tài khoản ' + user(ids[0]).name) + '?',
      html: (ids.length > 1 ? '<ul>' + names(ids).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') +
        (lock ? '<p>Người dùng bị đăng xuất ngay và không đăng nhập được cho tới khi được mở khóa. Quyền KB và ủy quyền được giữ nguyên.</p><div class="field"><label for="lk-r">Lý do <span class="req">*</span></label><textarea class="input" id="lk-r" rows="2" placeholder="Ví dụ: Nghỉ việc, đang điều tra truy cập bất thường"></textarea><span class="field-err" data-e hidden>Nhập lý do để ghi vào nhật ký truy cập.</span></div>' : '<p>Người dùng đăng nhập lại được bằng SSO với các quyền hiện có.</p>'),
      actions: [{ l: 'Hủy' }, { l: lock ? 'Khóa tài khoản' : 'Mở khóa', cls: lock ? 'btn-danger' : 'btn-primary', fn: function (d) {
        if (lock) { var r = $('#lk-r', d).value.trim(), e = $('[data-e]', d); e.hidden = !!r; if (!r) return false; }
        ids.forEach(function (i) { var u = user(i); if (lock) { u.status = 'locked'; u.lockNote = $('#lk-r', d).value.trim(); } else if (u.status === 'locked') u.status = 'active'; });
        SEL = {}; save(); toast((lock ? 'Đã khóa ' : 'Đã mở khóa ') + ids.length + ' tài khoản.'); (after || viewUsers)(root);
      } }] });
  }
  function sysRoleDlg(ids, root, after) {
    var cur = ids.length === 1 ? user(ids[0]).sys : '';
    dlg({ title: 'Đổi vai trò hệ thống', html: '<p class="text-sm">' + esc(names(ids).join(', ')) + '</p><fieldset class="ad-fs"><legend class="field-label">Vai trò hệ thống</legend>' +
        '<label class="ad-opt"><input type="radio" name="sr" value="user"' + (cur === 'user' ? ' checked' : '') + '><span><b>Người dùng</b><span class="muted text-sm">Dùng Enterprise Search, Knowledge Graph và các KB được cấp quyền.</span></span></label>' +
        '<label class="ad-opt"><input type="radio" name="sr" value="admin"' + (cur === 'admin' ? ' checked' : '') + '><span><b>System Admin</b><span class="muted text-sm">Toàn quyền: người dùng & phân quyền, cấu hình chung, mô hình, lưu trữ, nhật ký truy cập.</span></span></label></fieldset>' +
        '<p class="field-err" data-e hidden></p><p class="muted text-sm">Quyền Owner / Steward / Consumer của từng KB không đổi.</p>',
      actions: [{ l: 'Hủy' }, { l: 'Lưu', cls: 'btn-primary', fn: function (d) {
        var v = ($('input[name="sr"]:checked', d) || {}).value, e = $('[data-e]', d);
        if (!v) { e.textContent = 'Chọn một vai trò.'; e.hidden = false; return false; }
        var err = v === 'user' ? guard(ids.filter(function (i) { return user(i).sys === 'admin'; }), 'demote') : '';
        if (err) { e.textContent = err; e.hidden = false; return false; }
        ids.forEach(function (i) { user(i).sys = v; }); SEL = {}; save(); toast('Đã cập nhật vai trò hệ thống cho ' + ids.length + ' người dùng.'); (after || viewUsers)(root);
      } }] });
  }
  /* invite: pick a person from the MSB directory (mock list), set system role and first KB access */
  var DIRECTORY = [['Lương Thảo', 'thao.luong@msb.com.vn', 'Khối Khách hàng cá nhân'], ['Mai Tiến', 'tien.mai@msb.com.vn', 'Khối Công nghệ'], ['Cao Ngọc', 'ngoc.cao@msb.com.vn', 'Khối Quản trị rủi ro'], ['Hồ Phúc', 'phuc.ho@msb.com.vn', 'Khối Vận hành']];
  function invite(root) {
    var kbs = P.all();
    dlg({ title: 'Thêm người dùng', size: 'md', html: '<div class="field"><label for="iv-p">Người dùng trong danh bạ MSB <span class="req">*</span></label><select class="input" id="iv-p"><option value="">Chọn người…</option>' +
        DIRECTORY.filter(function (p) { return !U.some(function (u) { return u.email === p[1]; }); }).map(function (p, i) { return '<option value="' + i + '">' + esc(p[0]) + ' · ' + esc(p[1]) + ' · ' + esc(p[2]) + '</option>'; }).join('') + '</select><span class="field-hint">Tài khoản đăng nhập qua SSO MSB; thông tin cá nhân đồng bộ từ danh bạ.</span><span class="field-err" data-e hidden>Chọn người dùng.</span></div>' +
        '<div class="field"><label for="iv-s">Vai trò hệ thống</label><select class="input" id="iv-s"><option value="user">Người dùng</option><option value="admin">System Admin</option></select></div>' +
        '<fieldset class="ad-fs"><legend class="field-label">Quyền Knowledge Base <span class="muted">(tùy chọn)</span></legend><div class="ad-kbpick">' + kbs.map(function (k) { return '<div class="ad-kbrow"><span>' + esc(k.name) + '</span><label class="sr-only" for="iv-k-' + k.id + '">Vai trò ở ' + esc(k.name) + '</label><select class="input input-sm" id="iv-k-' + k.id + '" data-kb="' + k.id + '"><option value="">Không có quyền</option><option value="consumer">Consumer</option><option value="steward">Steward</option><option value="owner">Owner</option></select></div>'; }).join('') + '</div></fieldset>',
      actions: [{ l: 'Hủy' }, { l: 'Gửi lời mời', cls: 'btn-primary', fn: function (d) {
        var v = $('#iv-p', d).value, e = $('[data-e]', d); e.hidden = v !== ''; if (v === '') return false;
        var p = DIRECTORY[+v], id = 'u' + Date.now().toString(36), kr = [];
        $$('[data-kb]', d).forEach(function (s) { if (s.value) kr.push({ kb: s.getAttribute('data-kb'), role: s.value, by: user(me()).name, at: today() }); });
        U.unshift({ id: id, name: p[0], email: p[1], dept: p[2], title: '', emp: '', mgr: null, status: 'invited', last: null, created: today(), sys: $('#iv-s', d).value, pii: false, phone: '', kbRoles: kr });
        save(); toast('Đã gửi lời mời tới ' + p[1] + '.'); viewUsers(root);
      } }] });
  }
  /* role × permission reference (the platform's built-in roles; KB roles are assigned per user) */
  function rolesPane(box) {
    var R = ['System Admin', 'Owner', 'Steward', 'Consumer'];
    var G = [
      ['Khai thác', [['Enterprise Search, Ask và Knowledge Graph (trong KB được cấp)', [1, 1, 1, 1]], ['Xem Knowledge Overview và chi tiết KB', [1, 1, 1, 1]]]],
      ['Knowledge Base', [['Tạo Knowledge Base', [1, 1, 0, 0]], ['Tải lên, sửa, xóa tài liệu', [1, 1, 1, 0]], ['Sửa Graph tài liệu, Publish Version', [1, 1, 1, 0]], ['Duyệt thay đổi và evolution', [1, 1, 2, 0]], ['Ủy quyền duyệt cho Steward', [1, 1, 0, 0]]]],
      ['Chất lượng', [['Evaluation Lab: tạo bộ câu hỏi, chạy kiểm thử, chấm', [1, 1, 1, 0]], ['Xử lý vấn đề Quality của KB', [1, 1, 1, 0]]]],
      ['Quản trị', [['Ontology Studio, Taxonomy, Metadata Management', [1, 1, 0, 0]], ['Người dùng & phân quyền', [1, 0, 0, 0]], ['Cấu hình chung, mô hình, lưu trữ', [1, 0, 0, 0]], ['Quyền truy cập PII, nhật ký truy cập', [1, 0, 0, 0]]]]
    ];
    var mark = function (v) { return v === 1 ? '<span class="ad-yes">' + ICO.ok + '<span class="sr-only">Có</span></span>' : v === 2 ? '<span class="ad-part">Khi được ủy quyền</span>' : '<span class="ad-no">' + ICO.no + '<span class="sr-only">Không</span></span>'; };
    box.innerHTML = '<div class="card ad-card"><p class="muted text-sm ad-rnote">System Admin là vai trò hệ thống. Owner, Steward và Consumer là vai trò theo từng Knowledge Base, gán ở chi tiết người dùng (tab Quyền truy cập) hoặc khi mời.</p><div class="ad-scroll"><table class="table ad-table ad-matrix"><caption class="sr-only">Quyền theo vai trò</caption><thead><tr><th scope="col">Quyền</th>' + R.map(function (r) { return '<th scope="col" class="ad-c">' + r + '</th>'; }).join('') + '</tr></thead><tbody>' +
      G.map(function (g) { return '<tr class="ad-grp"><th scope="rowgroup" colspan="5">' + g[0] + '</th></tr>' + g[1].map(function (p) { return '<tr><th scope="row">' + esc(p[0]) + '</th>' + p[1].map(function (v) { return '<td class="ad-c">' + mark(v) + '</td>'; }).join('') + '</tr>'; }).join(''); }).join('') + '</tbody></table></div></div>';
  }

  /* ======================= Chi tiết người dùng ======================= */
  function viewUser(root) {
    var id = qs.get('u') === 'me' || !qs.get('u') ? me() : qs.get('u'), u = user(id), self = id === me(), tab = qs.get('tab') || 'info';
    if (!u) { crumbs([['Người dùng', ''], ['Không tìm thấy', '']]); root.innerHTML = '<section class="card ad-denied"><b>Không tìm thấy người dùng</b>' + (isAdmin() ? '<a class="btn btn-secondary" href="admin-users.html">Về danh sách người dùng</a>' : '') + '</section>'; return; }
    if (!self && !isAdmin()) { crumbs([['Hồ sơ người dùng', '']]); return denied(root, 'Hồ sơ người dùng'); }
    crumbs(self && !isAdmin() ? [['Hồ sơ của tôi', '']] : [['Quản trị hệ thống', ''], ['Người dùng & phân quyền', 'admin-users.html'], [u.name, '']]);
    var admin = isAdmin(), mgr = u.mgr && user(u.mgr);
    root.innerHTML = '<div class="ad-uhead">' + av(u, true) + '<div class="ad-uh-main"><div class="ad-trow"><h1 class="page-title">' + esc(u.name) + '</h1>' + chip(SYS, u.sys) + chip(ST, u.status) + (self ? '<span class="chip chip-neutral">Bạn</span>' : '') + '</div>' +
        '<p class="muted">' + esc([u.title, u.dept].filter(Boolean).join(' · ')) + '</p><p class="text-sm"><a class="link" href="mailto:' + esc(u.email) + '">' + esc(u.email) + '</a></p></div>' +
        '<div class="ad-uh-acts">' + (self ? '<a class="btn btn-secondary" href="settings.html?s=general">Cài đặt cá nhân</a>' : '') +
          (admin && !self ? '<button class="btn btn-secondary" type="button" data-sys>Đổi vai trò hệ thống</button>' + (u.status === 'locked' ? '<button class="btn btn-primary" type="button" data-unlock>Mở khóa</button>' : '<button class="btn btn-danger-outline" type="button" data-lock>' + ICO.lock + 'Khóa tài khoản</button>') : '') + '</div></div>' +
      (u.status === 'locked' ? '<div class="ad-banner is-err" role="status">Tài khoản đang bị khóa' + (u.lockNote ? ': ' + esc(u.lockNote) : '') + '. Người dùng không đăng nhập được.</div>' : u.status === 'invited' ? '<div class="ad-banner" role="status">Đã gửi lời mời ngày ' + fmtD(u.created) + '. Tài khoản kích hoạt khi người dùng đăng nhập SSO lần đầu.</div>' : '') +
      '<div class="tabs ad-tabs" role="tablist" aria-label="Hồ sơ người dùng">' + [['info', 'Thông tin'], ['access', 'Quyền truy cập'], ['activity', 'Hoạt động']].map(function (t) { return '<button role="tab" type="button" data-t="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div><div data-pane></div>';
    var pane = $('[data-pane]', root);
    function show(t) {
      tab = t; $$('[data-t]', root).forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-t') === t)); });
      var q = new URLSearchParams(location.search); if (t === 'info') q.delete('tab'); else q.set('tab', t); history.replaceState(null, '', '?' + q.toString());
      if (t === 'info') pane.innerHTML = '<div class="ad-grid2"><section class="card ad-card"><h2 class="card-title">Thông tin cá nhân</h2><dl class="ad-kv">' +
          [['Họ và tên', u.name], ['Email', u.email], ['Điện thoại', u.phone || '–'], ['Mã nhân viên', u.emp || '–'], ['Phòng ban', u.dept || '–'], ['Chức danh', u.title || '–'], ['Quản lý trực tiếp', mgr ? '<a class="link" href="user-detail.html?u=' + mgr.id + '">' + esc(mgr.name) + '</a>' : '–', true]].map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + (r[2] ? r[1] : esc(r[1])) + '</dd>'; }).join('') +
          '</dl><p class="muted text-sm">Thông tin đồng bộ từ danh bạ nội bộ MSB. Liên hệ IT để thay đổi.</p></section>' +
        '<section class="card ad-card"><h2 class="card-title">Tài khoản</h2><dl class="ad-kv"><dt>Đăng nhập qua</dt><dd>SSO MSB</dd><dt>Trạng thái</dt><dd>' + chip(ST, u.status) + '</dd><dt>Ngày tạo</dt><dd>' + fmtD(u.created) + '</dd><dt>Đăng nhập gần nhất</dt><dd>' + fmtDT(u.last) + '</dd><dt>Xác thực 2 lớp</dt><dd>' + (u.sys === 'admin' ? 'Bắt buộc (System Admin)' : 'Theo SSO MSB') + '</dd></dl></section></div>';
      else if (t === 'access') access();
      else pane.innerHTML = '<section class="card ad-card"><h2 class="card-title">Hoạt động gần đây</h2><ol class="ad-feed">' + (u.status === 'invited' ? '<li><span class="muted">Chưa có hoạt động: người dùng chưa đăng nhập.</span></li>' : AD.ACTIVITY.map(function (a) { return '<li><span class="muted text-sm nowrap">' + fmtDT(a[0]) + '</span><span>' + esc(a[1]) + '</span>' + (a[2] ? '<a class="link text-sm" href="' + a[2] + '">Mở</a>' : '<span></span>') + '</li>'; }).join('')) + '</ol>' +
        (admin ? '<p class="muted text-sm">Nhật ký đầy đủ ở <a class="link" href="settings.html?s=audit">Cài đặt › Nhật ký truy cập</a>.</p>' : '') + '</section>';
    }
    function access() {
      var kbs = P.all();
      pane.innerHTML = '<section class="card ad-card"><div class="ad-chead"><h2 class="card-title">Vai trò hệ thống</h2>' + (admin && !self ? '<button class="btn btn-secondary btn-sm" type="button" data-sys>Đổi</button>' : '') + '</div><p>' + chip(SYS, u.sys) + ' <span class="muted text-sm">' + (u.sys === 'admin' ? 'Toàn quyền quản trị hệ thống.' : 'Dùng nền tảng theo quyền của từng Knowledge Base.') + '</span></p></section>' +
        '<section class="card ad-card"><div class="ad-chead"><h2 class="card-title">Quyền theo Knowledge Base (' + u.kbRoles.length + ')</h2>' + (admin ? '<button class="btn btn-secondary btn-sm" type="button" data-addkb>' + ICO.plus + 'Thêm quyền KB</button>' : '') + '</div>' +
          (u.kbRoles.length ? '<div class="ad-scroll"><table class="table ad-table"><caption class="sr-only">Quyền theo Knowledge Base</caption><thead><tr><th scope="col">Knowledge Base</th><th scope="col">Vai trò</th><th scope="col">Cấp bởi</th><th scope="col">Từ ngày</th>' + (admin ? '<th class="ad-act" scope="col"><span class="sr-only">Gỡ</span></th>' : '') + '</tr></thead><tbody>' +
            u.kbRoles.map(function (r, i) { return '<tr><td><a class="link" href="kb-workspace.html?kb=' + encodeURIComponent(r.kb) + '">' + esc(kbName(r.kb)) + '</a></td><td>' + (admin ? '<label class="sr-only" for="kr-' + i + '">Vai trò</label><select class="input input-sm ad-rsel" id="kr-' + i + '" data-kr="' + i + '">' + Object.keys(KBR).map(function (k) { return '<option value="' + k + '"' + (k === r.role ? ' selected' : '') + '>' + KBR[k] + '</option>'; }).join('') + '</select>' : KBR[r.role]) + '</td><td>' + esc(r.by) + '</td><td class="nowrap">' + fmtD(r.at) + '</td>' +
              (admin ? '<td class="ad-act"><button class="icon-btn" type="button" data-rm="' + i + '" aria-label="Gỡ quyền ở ' + esc(kbName(r.kb)) + '" title="Gỡ quyền">' + ICO.trash + '</button></td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>'
            : '<p class="muted">Chưa có quyền ở Knowledge Base nào. Người dùng chỉ thấy tri thức công khai.</p>') + '</section>' +
        '<section class="card ad-card"><div class="ad-chead"><h2 class="card-title">Dữ liệu nhạy cảm (PII)</h2>' + (admin ? '<span class="switch-wrap"><span class="muted text-sm" id="pii-l">' + (u.pii ? 'Được xem' : 'Ẩn') + '</span><button class="switch" type="button" role="switch" aria-checked="' + u.pii + '" aria-labelledby="pii-t" aria-describedby="pii-l" data-pii></button></span>' : '') + '</div>' +
          '<p id="pii-t" class="text-sm">' + (u.pii ? 'Người dùng xem được giá trị PII chưa che (CCCD, số tài khoản, số điện thoại) trong KB được cấp quyền.' : 'Giá trị PII hiển thị dạng đã che.') + '</p>' + (admin ? '<p class="muted text-sm">Chính sách PII chi tiết ở <a class="link" href="settings.html?s=pii">Cài đặt › Quyền truy cập PII</a>.</p>' : '') + '</section>';
      pane.onchange = function (e) { var s = e.target.closest('[data-kr]'); if (!s) return; var r = u.kbRoles[+s.getAttribute('data-kr')]; r.role = s.value; r.by = user(me()).name; r.at = today(); save(); toast('Đã đổi vai trò ở ' + kbName(r.kb) + ' thành ' + KBR[r.role] + '.'); access(); };
      pane.onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.matches('[data-sys]')) return sysRoleDlg([u.id], root, render);
        if (b.matches('[data-pii]')) { u.pii = !u.pii; save(); toast(u.pii ? 'Đã cho phép xem PII.' : 'Đã tắt quyền xem PII.'); return access(); }
        if (b.matches('[data-rm]')) { var r = u.kbRoles[+b.getAttribute('data-rm')]; return dlg({ title: 'Gỡ quyền ở ' + kbName(r.kb) + '?', html: '<p>' + esc(u.name) + ' sẽ không còn vai trò ' + KBR[r.role] + ' ở Knowledge Base này.' + (r.role === 'owner' ? ' Hãy chắc KB còn ít nhất một Owner khác.' : '') + '</p>', actions: [{ l: 'Hủy' }, { l: 'Gỡ quyền', cls: 'btn-danger', fn: function () { u.kbRoles.splice(u.kbRoles.indexOf(r), 1); save(); access(); } }] }); }
        if (b.matches('[data-addkb]')) {
          var free = kbs.filter(function (k) { return !u.kbRoles.some(function (r) { return r.kb === k.id; }); });
          if (!free.length) return toast('Người dùng đã có quyền ở mọi Knowledge Base.');
          return dlg({ title: 'Thêm quyền Knowledge Base', html: '<div class="field"><label for="ak-k">Knowledge Base</label><select class="input" id="ak-k">' + free.map(function (k) { return '<option value="' + k.id + '">' + esc(k.name) + '</option>'; }).join('') + '</select></div><div class="field"><label for="ak-r">Vai trò</label><select class="input" id="ak-r"><option value="consumer">Consumer · xem và hỏi đáp</option><option value="steward">Steward · biên tập tài liệu và Graph</option><option value="owner">Owner · quản lý KB và duyệt</option></select></div>',
            actions: [{ l: 'Hủy' }, { l: 'Thêm quyền', cls: 'btn-primary', fn: function (d) { u.kbRoles.push({ kb: $('#ak-k', d).value, role: $('#ak-r', d).value, by: user(me()).name, at: today() }); save(); toast('Đã thêm quyền.'); access(); } }] });
        }
      };
    }
    $$('[data-t]', root).forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-t')); }); });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('.ad-uh-acts button'); if (!b) return;
      if (b.matches('[data-sys]')) sysRoleDlg([u.id], root, render);
      if (b.matches('[data-lock]')) lockDlg([u.id], true, root, render);
      if (b.matches('[data-unlock]')) lockDlg([u.id], false, root, render);
    });
    show(tab);
  }

  function render() {
    var root = document.getElementById('ad-root'); if (!root) return;
    var mine = user(me()); if (mine) mine.sys = isAdmin() ? 'admin' : 'user';
    var fresh = root.cloneNode(false); root.parentNode.replaceChild(fresh, root); root = fresh;
    if (document.body.getAttribute('data-page') === 'user') viewUser(root); else viewUsers(root);
  }
  document.addEventListener('DOMContentLoaded', render);
  document.addEventListener('ecp-rolechange', render);
})();
