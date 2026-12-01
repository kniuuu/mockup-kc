/* Metadata Management (config-metadata.html): the one shared field catalog (P1) with a detail panel (Cấu hình / Đang dùng ở / Lịch sử)
   and "Nhập danh mục" (Excel import of field definitions). Data and rules: ECP_META (meta-catalog.js).
   Add / edit / import / Ngừng dùng / delete only for roles that manage metadata (ECP_META.canManage); others view only.
   URL: ?field=<key> opens that field's panel; ?mock=import opens the import preview with a sample file. */
(function () {
  var M = window.ECP_META, qs = new URLSearchParams(location.search);
  var V = { field: qs.get('field') || '', q: '', scope: '', st: '' };
  var main = document.getElementById('main');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(m) { (window.ECP_toast || function () {})(m); }
  var LANG = document.documentElement.lang || 'vi';
  var DT = new Intl.DateTimeFormat(LANG, { day: '2-digit', month: '2-digit', year: 'numeric' });
  var DTT = new Intl.DateTimeFormat(LANG, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  var NUM = new Intl.NumberFormat(LANG);
  var ICO = {
    more: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>',
    close: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    search: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    upload: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7 9l5-5 5 5M5 15v4h14v-4"/></svg>',
    download: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 15v4h14v-4"/></svg>',
    swap: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h14l-3-3M20 16H6l3 3"/></svg>',
    info: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8h.01"/></svg>',
    ok: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>',
    warn: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 3 20h18z"/><path d="M12 10v4M12 17h.01"/></svg>',
    err: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="m9.5 9.5 5 5M14.5 9.5l-5 5"/></svg>',
    xls: '<svg class="mm-xls" viewBox="0 0 32 40" aria-hidden="true"><path d="M2 2h20l8 8v28H2z" fill="var(--surface-2)" stroke="var(--border)"/><rect x="0" y="14" width="18" height="16" rx="2" fill="var(--chip-success-fg)"/><path d="m5 18 8 8M13 18l-8 8" stroke="#fff" stroke-width="2"/></svg>'
  };
  var CAN = M.canManage();
  var USE_TIP = { filter: 'Chỉ lấy nội dung khớp giá trị.', boost: 'Ưu tiên nội dung khớp, không loại bỏ nội dung khác.', display: 'Agent đọc để trích dẫn, không dùng khi tìm.' };
  function sync() {
    var p = new URLSearchParams(location.search);
    if (V.field) p.set('field', V.field); else p.delete('field');
    p.delete('mock'); p.delete('tab');
    try { history.replaceState(null, '', location.pathname + '?' + p.toString()); } catch (e) {}
  }
  function usage(f) {
    var k = M.kbs(f).length, parts = [];
    if (k) parts.push(k + ' KB'); if (f.docs) parts.push(NUM.format(f.docs) + ' tài liệu');
    return parts.length ? parts.join(' · ') : '<span class="muted">Chưa dùng</span>';
  }
  function stChip(f) { return '<span class="chip ' + (f.active ? 'chip-success' : 'chip-neutral') + '">' + (f.active ? 'Đang dùng' : 'Ngừng dùng') + '</span>'; }
  function sel(id, label, opts, v) {
    return '<label class="sr-only" for="' + id + '">' + label + '</label><select id="' + id + '" class="input mm-sel"><option value="">' + label + ': Tất cả</option>' +
      Object.keys(opts).map(function (k) { return '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + opts[k] + '</option>'; }).join('') + '</select>';
  }
  function moreBtn(attr, label) { return '<button class="icon-btn mm-more" type="button" ' + attr + ' aria-haspopup="menu" aria-label="Thao tác ' + esc(label) + '">' + ICO.more + '</button>'; }
  function logList(log) {
    return log && log.length ? '<ol class="mm-log">' + log.map(function (x) { return '<li><span class="mm-logt">' + esc(x.t) + '</span><span class="muted text-sm">' + esc(x.by) + ' · ' + DTT.format(new Date(x.at)) + '</span></li>'; }).join('') + '</ol>'
      : '<p class="muted text-sm">Chưa có thay đổi.</p>';
  }

  /* ---------- tab Trường metadata ---------- */
  function fieldRows() {
    var q = V.q.trim().toLowerCase();
    return M.all().filter(function (f) {
      return (!q || f.key.indexOf(q) >= 0 || f.label.toLowerCase().indexOf(q) >= 0) && (!V.scope || f.scope === V.scope) && (!V.st || (V.st === 'on') === f.active);
    });
  }
  function fieldRow(f) {
    var on = f.key === V.field;
    return '<tr data-fsel="' + f.key + '"' + (on ? ' aria-current="true"' : '') + (f.active ? '' : ' class="mm-off"') + '>' +
      '<td><button class="mm-rowbtn" type="button" data-fsel-btn="' + f.key + '"><b>' + esc(f.label) + '</b><span class="cell-sub mono">' + esc(f.key) + '</span></button></td>' +
      '<td>' + M.TYPES[f.type] + '</td><td>' + M.SCOPES[f.scope] + '</td><td class="nowrap">' + usage(f) + '</td><td>' + stChip(f) + '</td>' +
      '<td class="mm-acts">' + (CAN ? moreBtn('data-fmenu="' + f.key + '"', f.label) : '') + '</td></tr>';
  }
  function fieldPanel(f) {
    var kbs = M.kbs(f);
    return '<aside class="card mm-panel" aria-labelledby="mp-t"><div class="mm-phead"><div class="grow"><h2 id="mp-t">' + esc(f.label) + '</h2><span class="mono muted text-sm">' + esc(f.key) + '</span></div>' + stChip(f) +
        (CAN ? '<button class="btn btn-secondary btn-sm" type="button" data-fedit="' + f.key + '">Sửa</button>' : '') + '<button class="icon-btn" type="button" data-pclose aria-label="Đóng chi tiết">' + ICO.close + '</button></div>' +
      '<section class="mm-psec"><h3>Cấu hình</h3><dl class="mm-kv">' +
        '<dt>Kiểu dữ liệu</dt><dd>' + M.TYPES[f.type] + (f.type === 'Dropdown' ? '<div class="mm-opts">' + f.opts.map(function (o) { return '<span class="chip chip-neutral">' + esc(o) + '</span>'; }).join('') + '</div>' : '') + '</dd>' +
        '<dt>Phạm vi áp dụng</dt><dd>' + M.SCOPES[f.scope] + (f.scope === 'both' ? '<div class="muted text-sm">Tài liệu kế thừa giá trị KB, trừ khi có giá trị riêng.</div>' : '') + '</dd>' +
        '<dt>Dùng khi tìm kiếm</dt><dd><span class="chip chip-info">' + M.USES[f.use] + '</span> <span class="muted text-sm">' + USE_TIP[f.use] + '</span></dd>' +
        '<dt>Mô tả cho agent</dt><dd>' + esc(f.hint) + '</dd>' +
        '<dt>Cập nhật</dt><dd>' + esc(f.by) + ' · ' + DTT.format(new Date(f.at)) + '</dd></dl></section>' +
      '<section class="mm-psec"><h3>Đang dùng ở</h3><dl class="mm-kv">' +
        '<dt>Knowledge Base</dt><dd>' + (kbs.length ? kbs.map(function (k) { return '<a class="link" href="kb-workspace.html?kb=' + encodeURIComponent(k.id) + '&amp;tab=overview">' + esc(k.name) + '</a>'; }).join('<br>') : '<span class="muted">0 KB</span>') + '</dd>' +
        '<dt>Tài liệu</dt><dd>' + (f.docs ? NUM.format(f.docs) + ' tài liệu có giá trị' : '<span class="muted">0 tài liệu</span>') + '</dd></dl></section>' +
      '<section class="mm-psec"><h3>Lịch sử</h3>' + logList(f.log) + '</section></aside>';
  }
  function fieldsTab() {
    var r = fieldRows(), f = V.field && M.get(V.field);
    return '<div class="toolbar mm-tools"><label class="sr-only" for="mm-q">Tìm trường metadata</label><span class="mm-search">' + ICO.search + '<input id="mm-q" class="input" type="search" placeholder="Tìm theo tên hoặc key" value="' + esc(V.q) + '"></span>' +
        sel('mm-scope', 'Phạm vi', M.SCOPES, V.scope) + sel('mm-st', 'Trạng thái', { on: 'Đang dùng', off: 'Ngừng dùng' }, V.st) +
        '<span class="spacer"></span>' + (M.imports().length ? '<button class="btn btn-ghost" type="button" data-implog>Lịch sử nhập</button>' : '') +
        (CAN ? '<button class="btn btn-secondary" type="button" data-imp>' + ICO.upload + 'Nhập danh mục</button><button class="btn btn-primary" type="button" data-fadd>+ Thêm trường metadata</button>' : '') + '</div>' + (V.done ? doneBanner(V.done) : '') +
      '<div class="mm-split' + (f ? ' has-panel' : '') + '"><div class="card mm-card"><table class="table mm-table"><caption class="sr-only">Trường metadata</caption><thead><tr><th scope="col">Tên hiển thị / Key</th><th scope="col">Kiểu dữ liệu</th>' +
        '<th scope="col">Phạm vi áp dụng</th><th scope="col">Đang dùng ở</th><th scope="col">Trạng thái</th><th scope="col"><span class="sr-only">Thao tác</span></th></tr></thead><tbody>' +
        (r.length ? r.map(fieldRow).join('') : '<tr><td colspan="6" class="mm-empty muted">Không có trường phù hợp với bộ lọc.</td></tr>') + '</tbody></table></div>' + (f ? fieldPanel(f) : '') + '</div>';
  }

  function render() {
    main.innerHTML = '<div class="page-header mm-head"><div class="page-header-main"><h1 class="page-title">Metadata Management</h1>' +
      '<p class="page-subtitle">Danh mục trường metadata dùng chung cho Knowledge Base và tài liệu. Agent dùng kiểu dữ liệu, cách dùng và mô tả của trường để lọc và xếp hạng khi tìm kiếm.' + (CAN ? '' : ' Bạn có quyền xem.') + '</p></div></div>' +
      fieldsTab();
    sync();
  }

  /* ---------- floating ⋯ menu ---------- */
  var menu = null;
  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  function openMenu(btn, items) {
    closeMenu();
    menu = document.createElement('div'); menu.className = 'menu mm-menu'; menu.setAttribute('role', 'menu');
    menu.innerHTML = items.map(function (it) { return '<button class="menu-item' + (it.danger ? ' is-danger' : '') + '" type="button" role="menuitem">' + it.l + '</button>'; }).join('');
    document.body.appendChild(menu);
    var r = btn.getBoundingClientRect();
    menu.style.top = (r.bottom + window.scrollY + 4) + 'px'; menu.style.left = Math.max(8, r.right + window.scrollX - menu.offsetWidth) + 'px';
    Array.prototype.forEach.call(menu.children, function (b, i) { b.addEventListener('click', function () { closeMenu(); items[i].fn(); }); });
    menu.firstChild.focus();
  }
  document.addEventListener('click', function (e) { if (menu && !menu.contains(e.target) && !e.target.closest('.mm-more')) closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu) { closeMenu(); e.stopPropagation(); } }, true);

  /* ---------- dialogs ---------- */
  function dialog(cls, title, body, okLabel, onOk, danger) {
    var d = document.createElement('dialog'); d.className = 'q-dialog ' + cls; d.setAttribute('aria-labelledby', 'dg-t');
    d.innerHTML = (cls.indexOf('kf-dlg') >= 0 ? '<div class="kf-head"><h2 id="dg-t">' + esc(title) + '</h2><button class="icon-btn" type="button" data-x aria-label="Đóng">' + ICO.close + '</button></div><div class="kf-body">' + body + '</div><div class="qd-foot kf-foot">'
      : '<h2 id="dg-t">' + esc(title) + '</h2>' + body + '<div class="qd-foot">') +
      (onOk ? '<button class="btn btn-secondary" type="button" data-x>Hủy</button><button class="btn ' + (danger ? 'btn-danger' : 'btn-primary') + '" type="button" data-ok>' + okLabel + '</button>' : '<button class="btn btn-secondary" type="button" data-x>' + okLabel + '</button>') + '</div>';
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); });
    Array.prototype.forEach.call(d.querySelectorAll('[data-x]'), function (b) { b.addEventListener('click', function () { d.close(); }); });
    if (onOk) d.querySelector('[data-ok]').addEventListener('click', function () { if (onOk(d) !== false) d.close(); });
    d.showModal(); return d;
  }
  function confirmDlg(title, text, okLabel, danger, fn) { dialog('', title, '<p class="qd-body">' + text + '</p>', okLabel, function () { fn(); }, danger); }
  function slug(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^[^a-z]+/, '').slice(0, 40); }
  function radios(name, opts, cur) { return '<div class="mm-radios" role="radiogroup">' + Object.keys(opts).map(function (k) { return '<label class="check"><input type="radio" name="' + name + '" value="' + k + '"' + (k === cur ? ' checked' : '') + '> ' + opts[k] + '</label>'; }).join('') + '</div>'; }

  /* add / edit a field: one step; Danh sách chọn edits its values in place */
  function fieldForm(key) {
    var f = key ? M.get(key) : null, used = f && M.inUse(f), v = f || { key: '', label: '', type: 'Text', opts: [], scope: 'both', use: 'filter', hint: '' }, opts = (v.opts || []).slice(), keyTouched = !!f;
    var body = '<div class="mm-grid">' +
      '<div class="field"><label for="mf-label">Tên hiển thị <span class="kf-req" aria-hidden="true">*</span></label><input id="mf-label" class="input" maxlength="60" value="' + esc(v.label) + '" placeholder="VD: Phòng ban"><span class="field-err" data-mf-err="label" hidden></span></div>' +
      '<div class="field"><label for="mf-key">Key <span class="kf-req" aria-hidden="true">*</span></label><input id="mf-key" class="input mono" maxlength="40" value="' + esc(v.key) + '"' + (f ? ' readonly' : ' placeholder="VD: phong_ban"') + ' aria-describedby="mf-key-h">' +
        '<span class="field-hint" id="mf-key-h">' + (f ? 'Key không đổi sau khi tạo.' : 'Tự gợi ý từ tên. Chữ thường không dấu, số, dấu gạch dưới. Không đổi được sau khi tạo.') + '</span><span class="field-err" data-mf-err="key" hidden></span></div>' +
      '<div class="field"><label for="mf-type">Kiểu dữ liệu</label><select id="mf-type" class="input"' + (used ? ' disabled' : '') + ' aria-describedby="mf-type-h">' + Object.keys(M.TYPES).map(function (k) { return '<option value="' + k + '"' + (k === v.type ? ' selected' : '') + '>' + M.TYPES[k] + '</option>'; }).join('') + '</select>' +
        '<span class="field-hint" id="mf-type-h">' + (used ? 'Không đổi được vì trường đang được dùng.' : 'Agent so khớp giá trị theo kiểu này (VD: Ngày lọc được theo khoảng).') + '</span></div><div></div>' +
      '<div class="field mm-wide" data-mf-optsf' + (v.type === 'Dropdown' ? '' : ' hidden') + '><span class="field-label" id="mf-opts-l">Giá trị chọn <span class="kf-req" aria-hidden="true">*</span></span>' +
        '<div class="mm-optbox" role="group" aria-labelledby="mf-opts-l"><span class="mm-optchips" data-optchips></span><span class="mm-optadd"><label class="sr-only" for="mf-opt">Giá trị mới</label><input id="mf-opt" class="input input-sm" maxlength="80" placeholder="Nhập giá trị rồi nhấn Enter"><button class="btn btn-secondary btn-sm" type="button" data-optadd>Thêm</button></span></div>' +
        '<span class="field-err" data-mf-err="opts" hidden></span></div>' +
      '<div class="field mm-wide"><span class="field-label">Phạm vi áp dụng</span>' + radios('mf-scope', M.SCOPES, v.scope) + '<span class="field-hint">KB: chọn ở form Knowledge Base. Tài liệu: chọn ở tab Metadata của tài liệu. Trường "KB và tài liệu": tài liệu kế thừa giá trị KB, trừ khi có giá trị riêng.</span></div>' +
      '<div class="field mm-wide"><span class="field-label">Dùng khi tìm kiếm</span>' + radios('mf-use', M.USES, v.use) + '<span class="field-hint">Lọc: ' + USE_TIP.filter + ' Tăng điểm: ' + USE_TIP.boost + ' Chỉ hiển thị: ' + USE_TIP.display + '</span></div>' +
      '<div class="field mm-wide"><label for="mf-hint">Mô tả cho agent <span class="kf-req" aria-hidden="true">*</span></label><textarea id="mf-hint" class="textarea input" rows="3" maxlength="300" placeholder="Trường này nghĩa là gì và agent nên dùng khi nào">' + esc(v.hint) + '</textarea><span class="field-err" data-mf-err="hint" hidden></span></div></div>';
    var d = dialog('kf-dlg mm-dlg', f ? 'Sửa trường metadata' : 'Thêm trường metadata', body, f ? 'Lưu' : 'Thêm', function (d) {
      Array.prototype.forEach.call(d.querySelectorAll('[data-mf-err]'), function (e) { e.hidden = true; });
      var type = $('#mf-type').value, p = { label: $('#mf-label').value.trim(), type: type, opts: type === 'Dropdown' ? opts.slice() : [], scope: $('[name=mf-scope]:checked').value, use: $('[name=mf-use]:checked').value, hint: $('#mf-hint').value.trim() };
      if (!f) p.key = $('#mf-key').value.trim();
      var r = f ? M.update(f.key, p) : M.add(p);
      if (!r.ok) { var e = $('[data-mf-err="' + (r.field || 'label') + '"]'); e.textContent = r.err; e.hidden = false; var inp = $(r.field === 'opts' ? '#mf-opt' : '#mf-' + (r.field || 'label')); if (inp) inp.focus(); return false; }
      V.field = r.ok.key; render();
      toast(f ? 'Đã lưu trường "' + p.label + '".' : 'Đã thêm trường "' + p.label + '".');
    });
    var $ = function (s) { return d.querySelector(s); };
    function chips() {
      $('[data-optchips]').innerHTML = opts.map(function (o, i) { return '<span class="chip chip-pick">' + esc(o) + '<button type="button" class="chip-x" data-optdel="' + i + '" aria-label="Gỡ giá trị ' + esc(o) + '">×</button></span>'; }).join('') || '<span class="muted text-sm">Chưa có giá trị.</span>';
    }
    function addOpt() {
      var inp = $('#mf-opt'), val = inp.value.trim(), err = $('[data-mf-err="opts"]'); err.hidden = true;
      if (!val) return;
      if (opts.some(function (o) { return o.toLowerCase() === val.toLowerCase(); })) { err.textContent = 'Đã có giá trị "' + val + '".'; err.hidden = false; return; }
      opts.push(val); inp.value = ''; chips(); inp.focus();
    }
    chips();
    $('[data-optadd]').addEventListener('click', addOpt);
    $('#mf-opt').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addOpt(); } });
    $('[data-optchips]').addEventListener('click', function (e) { var b = e.target.closest('[data-optdel]'); if (b) { opts.splice(+b.getAttribute('data-optdel'), 1); chips(); $('#mf-opt').focus(); } });
    $('#mf-type').addEventListener('change', function () { $('[data-mf-optsf]').hidden = this.value !== 'Dropdown'; });
    $('#mf-key').addEventListener('input', function () { keyTouched = true; });
    $('#mf-label').addEventListener('input', function () { if (!keyTouched) $('#mf-key').value = slug(this.value); });
    $('#mf-label').focus();
  }
  function fieldMenu(btn, key) {
    var f = M.get(key), items = [{ l: 'Xem chi tiết', fn: function () { V.field = key; render(); } }, { l: 'Sửa', fn: function () { fieldForm(key); } }];
    items.push(f.active ? { l: 'Ngừng dùng', fn: function () {
      confirmDlg('Ngừng dùng "' + f.label + '"?', 'Trường không còn hiện ở form KB và tab Metadata của tài liệu. Giá trị đã gán (' + usage(f).replace(/<[^>]+>/g, '') + ') được giữ nguyên và có thể kích hoạt lại sau.', 'Ngừng dùng', false, function () {
        M.update(key, { active: false }); render(); toast('Đã ngừng dùng "' + f.label + '".'); });
    } } : { l: 'Kích hoạt lại', fn: function () { M.update(key, { active: true }); render(); toast('Đã kích hoạt lại "' + f.label + '".'); } });
    if (!M.inUse(f)) items.push({ l: 'Xóa', danger: true, fn: function () {
      confirmDlg('Xóa "' + f.label + '"?', 'Trường chưa có KB hay tài liệu nào dùng nên được xóa hẳn khỏi danh mục.', 'Xóa', true, function () { M.remove(key); if (V.field === key) V.field = ''; render(); toast('Đã xóa "' + f.label + '".'); });
    } });
    openMenu(btn, items);
  }
  /* ---------- Nhập danh mục metadata (Excel) ---------- */
  /* minimal .xlsx reader: unzip (DecompressionStream) → first worksheet as rows of cell text */
  function readXlsx(buf) {
    var dv = new DataView(buf), e = buf.byteLength - 22, files = {}, td = new TextDecoder();
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) return Promise.reject(new Error('zip'));
    for (var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true), i = 0; i < n; i++) {
      var nl = dv.getUint16(p + 28, true), name = td.decode(new Uint8Array(buf, p + 46, nl));
      files[name] = { comp: dv.getUint16(p + 10, true), size: dv.getUint32(p + 20, true), off: dv.getUint32(p + 42, true) };
      p += 46 + nl + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
    }
    function text(name) {
      var f = files[name]; if (!f) return Promise.resolve('');
      var data = new Uint8Array(buf, f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true), f.size);
      return f.comp === 0 ? Promise.resolve(td.decode(data)) : new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    }
    var sheet = Object.keys(files).filter(function (k) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(k); }).sort()[0];
    if (!sheet) return Promise.reject(new Error('sheet'));
    return Promise.all([text('xl/sharedStrings.xml'), text(sheet)]).then(function (x) {
      var dp = new DOMParser(), ss = [], rows = [];
      if (x[0]) Array.prototype.forEach.call(dp.parseFromString(x[0], 'application/xml').getElementsByTagName('si'), function (si) {
        ss.push(Array.prototype.map.call(si.getElementsByTagName('t'), function (t) { return t.textContent; }).join(''));
      });
      Array.prototype.forEach.call(dp.parseFromString(x[1], 'application/xml').getElementsByTagName('row'), function (r) {
        var out = [];
        Array.prototype.forEach.call(r.getElementsByTagName('c'), function (c) {
          var col = 0, ref = (c.getAttribute('r') || '').replace(/\d+/g, ''); for (var j = 0; j < ref.length; j++) col = col * 26 + ref.charCodeAt(j) - 64;
          var t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], is = c.getElementsByTagName('t');
          out[col - 1] = t === 's' ? ss[+v.textContent] : t === 'inlineStr' ? Array.prototype.map.call(is, function (z) { return z.textContent; }).join('') : v ? v.textContent : '';
        });
        rows[+r.getAttribute('r') - 1] = out;
      });
      for (var k = 0; k < rows.length; k++) if (!rows[k]) rows[k] = [];
      return rows;
    });
  }
  /* sample preview for review (?mock=import): rows 2–5 of a metadata.xlsx with 2 new fields, 1 duplicate key, 1 error */
  var SAMPLE = [['Tên hiển thị', 'Key', 'Kiểu dữ liệu', 'Phạm vi áp dụng', 'Giá trị hợp lệ', 'Dùng khi tìm kiếm', 'Mô tả cho agent'],
    ['Hình thức bảo đảm', 'hinh_thuc_bao_dam', 'Danh sách chọn', 'KB và tài liệu', 'Thế chấp; Cầm cố; Bảo lãnh; Không có TSBĐ', 'Lọc', 'Hình thức bảo đảm của khoản tín dụng. Lọc khi câu hỏi nêu rõ có hay không có tài sản bảo đảm.'],
    ['Loại khoản vay', 'loai_khoan_vay', 'Danh sách chọn', 'Chỉ tài liệu', 'Ngắn hạn; Trung hạn; Dài hạn', 'Lọc', 'Kỳ hạn khoản vay mà văn bản quy định.'],
    ['Sản phẩm', 'san_pham', 'Văn bản', 'KB và tài liệu', '', 'Lọc', 'Tên sản phẩm áp dụng.'],
    ['Kênh giao dịch', 'kenh_giao_dich', '', 'KB và tài liệu', '', 'Tăng điểm', 'Kênh khách hàng thực hiện giao dịch.']];
  var RES = { ok: ['chip-success', ICO.ok], dup: ['chip-warning', ICO.warn], err: ['chip-error', ICO.err] };
  function kb(n) { return n < 1024 ? n + ' B' : NUM.format(Math.round(n / 1024)) + ' KB'; }
  function importDlg(sample) {
    var st = { file: null, rows: null, err: '' };
    var d = document.createElement('dialog'); d.className = 'q-dialog kf-dlg mm-dlg mm-imp'; d.setAttribute('aria-labelledby', 'im-t');
    d.innerHTML = '<div class="kf-head"><h2 id="im-t">Nhập danh mục metadata</h2><button class="icon-btn" type="button" data-x aria-label="Đóng">' + ICO.close + '</button></div>' +
      '<div class="kf-body"><div class="mm-impinfo">' + ICO.info + '<span class="grow">Nhập trường metadata theo mẫu Excel của KC: Tên hiển thị, Key, Kiểu dữ liệu, Phạm vi áp dụng, Giá trị hợp lệ, Dùng khi tìm kiếm, Mô tả cho agent. Trường đã có trong danh mục được giữ nguyên.</span>' +
        '<a class="btn btn-secondary btn-sm" href="assets/metadata-template.xlsx" download="mau-danh-muc-metadata.xlsx">' + ICO.download + 'Tải mẫu Excel</a></div>' +
        '<input type="file" id="im-file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden><div data-im-body></div></div>' +
      '<div class="qd-foot kf-foot"><button class="btn btn-secondary" type="button" data-x>Hủy</button><button class="btn btn-primary" type="button" data-ok disabled>Nhập 0 trường</button></div>';
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); });
    var $ = function (q) { return d.querySelector(q); }, input = $('#im-file');
    function paint() {
      var b = $('[data-im-body]'), rows = st.rows || [], c = { ok: 0, dup: 0, err: 0 }; rows.forEach(function (r) { c[r.st]++; });
      if (!st.file) b.innerHTML = '<button class="mm-drop" type="button" data-im-pick>' + ICO.upload + '<b>Chọn file .xlsx</b><span class="muted text-sm">hoặc kéo thả file vào đây</span></button>';
      else b.innerHTML = '<div class="mm-file">' + ICO.xls + '<span class="grow"><b>' + esc(st.file.name) + '</b><span class="muted text-sm">' + kb(st.file.size) + '</span></span><button class="btn btn-secondary btn-sm" type="button" data-im-pick>' + ICO.swap + 'Đổi file</button></div>' +
        (st.err ? '<p class="mm-imperr" role="alert">' + ICO.err + esc(st.err) + '</p>' :
          '<div class="mm-impsum" role="status"><span class="is-ok">' + ICO.ok + c.ok + ' trường mới</span><span class="is-dup">' + ICO.warn + c.dup + ' key trùng</span><span class="is-err">' + ICO.err + c.err + ' dòng lỗi</span></div>' +
          '<div class="mm-impbox"><table class="table mm-table mm-imptable"><caption class="sr-only">Xem trước dữ liệu nhập</caption><thead><tr><th scope="col">Dòng Excel</th><th scope="col">Tên trường / Key</th><th scope="col">Kết quả</th></tr></thead><tbody>' +
          rows.map(function (r) { return '<tr><td class="tnum">' + r.row + '</td><td><b>' + (esc(r.label) || '<span class="muted">(trống)</span>') + '</b><span class="cell-sub mono">' + (esc(r.key) || '—') + '</span></td><td><span class="chip ' + RES[r.st][0] + ' mm-res">' + RES[r.st][1] + esc(r.msg) + '</span></td></tr>'; }).join('') +
          '</tbody></table></div>');
      var ok = $('[data-ok]'); ok.textContent = 'Nhập ' + c.ok + ' trường'; ok.disabled = !c.ok;
    }
    function load(name, size, table) { st.file = { name: name, size: size }; var r = M.checkRows(table); st.rows = r.rows || null; st.err = r.err || ''; paint(); }
    function take(file) {
      if (!file) return;
      if (!/\.xlsx$/i.test(file.name)) { st.file = { name: file.name, size: file.size }; st.rows = null; st.err = 'Chỉ nhận file .xlsx theo mẫu Excel của KC.'; return paint(); }
      file.arrayBuffer().then(readXlsx).then(function (t) { load(file.name, file.size, t); }, function () { st.file = { name: file.name, size: file.size }; st.rows = null; st.err = 'Không đọc được file. Hãy lưu lại dưới dạng .xlsx và thử lại.'; paint(); });
    }
    input.addEventListener('change', function () { take(input.files[0]); input.value = ''; });
    d.addEventListener('click', function (e) { if (e.target.closest('[data-im-pick]')) input.click(); });
    d.addEventListener('dragover', function (e) { e.preventDefault(); });
    d.addEventListener('drop', function (e) { e.preventDefault(); take(e.dataTransfer.files[0]); });
    Array.prototype.forEach.call(d.querySelectorAll('[data-x]'), function (b) { b.addEventListener('click', function () { d.close(); }); });
    $('[data-ok]').addEventListener('click', function () {
      var r = M.importRows(st.rows, st.file.name);
      if (!r.ok) { st.err = r.err; return paint(); }
      d.close(); V.done = r.ok; V.field = ''; render();
      toast('Đã nhập ' + r.ok.added + ' trường từ ' + r.ok.file + '.');
    });
    if (sample) load('metadata.xlsx', 12 * 1024, SAMPLE); else paint();
    d.showModal();
  }
  function doneBanner(x) {
    return '<div class="mm-done" role="status">' + ICO.ok + '<span class="grow">Đã nhập <b>' + x.added + ' trường</b> từ ' + esc(x.file) + '.' + (x.dup ? ' Bỏ qua ' + x.dup + ' key trùng.' : '') + (x.err ? ' ' + x.err + ' dòng lỗi không được nhập.' : '') + '</span>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-implog>Lịch sử nhập</button><button class="icon-btn" type="button" data-done-x aria-label="Đóng thông báo">' + ICO.close + '</button></div>';
  }
  function importLog() {
    var l = M.imports();
    dialog('kf-dlg mm-dlg', 'Lịch sử nhập danh mục', '<table class="table mm-table"><caption class="sr-only">Lịch sử nhập</caption><thead><tr><th scope="col">Thời điểm</th><th scope="col">Người nhập</th><th scope="col">File</th><th scope="col" class="num">Đã nhập</th><th scope="col" class="num">Key trùng</th><th scope="col" class="num">Dòng lỗi</th></tr></thead><tbody>' +
      l.map(function (x) { return '<tr><td class="nowrap">' + DTT.format(new Date(x.at)) + '</td><td>' + esc(x.by) + '</td><td>' + esc(x.file) + '</td><td class="num tnum">' + x.added + '</td><td class="num tnum">' + x.dup + '</td><td class="num tnum">' + x.err + '</td></tr>'; }).join('') + '</tbody></table>', 'Đóng', null);
  }

  /* ---------- events ---------- */
  main.addEventListener('click', function (e) {
    var b, t = e.target;
    if ((b = t.closest('[data-fmenu]'))) return fieldMenu(b, b.getAttribute('data-fmenu'));
    if (t.closest('[data-fadd]')) return fieldForm(null);
    if (t.closest('[data-imp]')) return importDlg(false);
    if (t.closest('[data-implog]')) return importLog();
    if (t.closest('[data-done-x]')) { V.done = null; return render(); }
    if ((b = t.closest('[data-fedit]'))) return fieldForm(b.getAttribute('data-fedit'));
    if (t.closest('[data-pclose]')) { var k = V.field; V.field = ''; render(); var r = main.querySelector('[data-fsel-btn="' + k + '"]'); if (r) r.focus(); return; }
    if ((b = t.closest('[data-fsel]'))) { V.field = b.getAttribute('data-fsel'); render(); var x = main.querySelector('[data-fsel-btn="' + V.field + '"]'); if (x) x.focus(); return; }
  });
  function keepFocus(id, fn) { var el = document.getElementById(id), pos = el.selectionStart; fn(el.value); render(); el = document.getElementById(id); el.focus(); if (pos != null) el.setSelectionRange(pos, pos); }
  main.addEventListener('input', function (e) {
    if (e.target.id === 'mm-q') keepFocus('mm-q', function (v) { V.q = v; });
  });
  main.addEventListener('change', function (e) { var m = { 'mm-scope': 'scope', 'mm-st': 'st' }[e.target.id]; if (m) { V[m] = e.target.value; render(); document.getElementById(e.target.id).focus(); } });
  /* the role switcher (user menu) changes what this user may do */
  new MutationObserver(function () { var c = M.canManage(); if (c !== CAN) { CAN = c; closeMenu(); render(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-role'] });
  render();
  if (qs.get('mock') === 'import' && CAN) importDlg(true);
})();
