/* Metadata Management (config-metadata.html): tab "Trường metadata" (shared field catalog, detail panel: Cấu hình / Đang dùng ở /
   Lịch sử) and tab "Schema" (fields grouped per object type; P1 uses the default schema of KB and of document).
   Data and rules: ECP_META (meta-catalog.js). URL: ?tab=fields|schema&field=<key>&schema=<id> */
(function () {
  var M = window.ECP_META, qs = new URLSearchParams(location.search);
  var V = { tab: qs.get('tab') === 'schema' ? 'schema' : 'fields', field: qs.get('field') || '', schema: qs.get('schema') || 'kb-default', q: '', scope: '', st: '', sq: '', hist: false };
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
    search: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
  };
  var USE_TIP = { filter: 'Chỉ lấy nội dung khớp giá trị.', boost: 'Ưu tiên nội dung khớp, không loại bỏ nội dung khác.', display: 'Agent đọc để trích dẫn, không dùng khi tìm.' };
  function sync() {
    var p = new URLSearchParams(location.search); p.set('tab', V.tab);
    if (V.tab === 'fields' && V.field) p.set('field', V.field); else p.delete('field');
    if (V.tab === 'schema') p.set('schema', V.schema); else p.delete('schema');
    p.delete('mock');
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
      '<td class="mm-acts">' + moreBtn('data-fmenu="' + f.key + '"', f.label) + '</td></tr>';
  }
  function fieldPanel(f) {
    var sch = M.schemasOf(f), kbs = M.kbs(f);
    return '<aside class="card mm-panel" aria-labelledby="mp-t"><div class="mm-phead"><div class="grow"><h2 id="mp-t">' + esc(f.label) + '</h2><span class="mono muted text-sm">' + esc(f.key) + '</span></div>' + stChip(f) +
        '<button class="btn btn-secondary btn-sm" type="button" data-fedit="' + f.key + '">Sửa</button><button class="icon-btn" type="button" data-pclose aria-label="Đóng chi tiết">' + ICO.close + '</button></div>' +
      '<section class="mm-psec"><h3>Cấu hình</h3><dl class="mm-kv">' +
        '<dt>Kiểu dữ liệu</dt><dd>' + M.TYPES[f.type] + (f.type === 'Dropdown' ? '<div class="mm-opts">' + f.opts.map(function (o) { return '<span class="chip chip-neutral">' + esc(o) + '</span>'; }).join('') + '</div>' : '') + '</dd>' +
        '<dt>Phạm vi</dt><dd>' + M.SCOPES[f.scope] + '</dd>' +
        '<dt>Dùng khi tìm kiếm</dt><dd><span class="chip chip-info">' + M.USES[f.use] + '</span> <span class="muted text-sm">' + USE_TIP[f.use] + '</span></dd>' +
        '<dt>Mô tả cho agent</dt><dd>' + esc(f.hint) + '</dd>' +
        '<dt>Cập nhật</dt><dd>' + esc(f.by) + ' · ' + DTT.format(new Date(f.at)) + '</dd></dl></section>' +
      '<section class="mm-psec"><h3>Đang dùng ở</h3><dl class="mm-kv">' +
        '<dt>Schema</dt><dd>' + (sch.length ? sch.map(function (s) { return '<button class="mm-link" type="button" data-goschema="' + s.id + '">' + esc(s.name) + '</button>'; }).join('<br>') : '<span class="muted">Chưa thuộc schema nào</span>') + '</dd>' +
        '<dt>Knowledge Base</dt><dd>' + (kbs.length ? kbs.map(function (k) { return '<a class="link" href="kb-workspace.html?kb=' + encodeURIComponent(k.id) + '&amp;tab=overview">' + esc(k.name) + '</a>'; }).join('<br>') : '<span class="muted">0 KB</span>') + '</dd>' +
        '<dt>Tài liệu</dt><dd>' + (f.docs ? NUM.format(f.docs) + ' tài liệu có giá trị' : '<span class="muted">0 tài liệu</span>') + '</dd></dl></section>' +
      '<section class="mm-psec"><h3>Lịch sử</h3>' + logList(f.log) + '</section></aside>';
  }
  function fieldsTab() {
    var r = fieldRows(), f = V.field && M.get(V.field);
    return '<div class="toolbar mm-tools"><label class="sr-only" for="mm-q">Tìm trường metadata</label><span class="mm-search">' + ICO.search + '<input id="mm-q" class="input" type="search" placeholder="Tìm theo tên hoặc key" value="' + esc(V.q) + '"></span>' +
        sel('mm-scope', 'Phạm vi', M.SCOPES, V.scope) + sel('mm-st', 'Trạng thái', { on: 'Đang dùng', off: 'Ngừng dùng' }, V.st) +
        '<span class="spacer"></span><button class="btn btn-primary" type="button" data-fadd>+ Thêm trường metadata</button></div>' +
      '<div class="mm-split' + (f ? ' has-panel' : '') + '"><div class="card mm-card"><table class="table mm-table"><caption class="sr-only">Trường metadata</caption><thead><tr><th scope="col">Tên hiển thị / Key</th><th scope="col">Kiểu dữ liệu</th>' +
        '<th scope="col">Phạm vi</th><th scope="col">Đang dùng ở</th><th scope="col">Trạng thái</th><th scope="col"><span class="sr-only">Thao tác</span></th></tr></thead><tbody>' +
        (r.length ? r.map(fieldRow).join('') : '<tr><td colspan="6" class="mm-empty muted">Không có trường phù hợp với bộ lọc.</td></tr>') + '</tbody></table></div>' + (f ? fieldPanel(f) : '') + '</div>';
  }

  /* ---------- tab Schema ---------- */
  function schemaTab() {
    var q = V.sq.trim().toLowerCase(), list = M.schemas().filter(function (s) { return !q || s.name.toLowerCase().indexOf(q) >= 0; }), s = M.schema(V.schema);
    return '<div class="mm-split has-panel is-schema"><div><div class="toolbar mm-tools"><label class="sr-only" for="mm-sq">Tìm schema</label><span class="mm-search">' + ICO.search + '<input id="mm-sq" class="input" type="search" placeholder="Tìm schema" value="' + esc(V.sq) + '"></span>' +
        '<span class="spacer"></span><button class="btn btn-primary" type="button" data-sadd>+ Tạo schema</button></div>' +
        '<div class="card mm-card"><table class="table mm-table is-schemas"><caption class="sr-only">Schema metadata</caption><thead><tr><th scope="col">Tên schema</th><th scope="col">Loại đối tượng</th><th scope="col" class="num">Số trường</th></tr></thead><tbody>' +
        (list.length ? list.map(function (x) {
          return '<tr data-ssel="' + x.id + '"' + (x.id === V.schema ? ' aria-current="true"' : '') + '><td><button class="mm-rowbtn" type="button" data-ssel-btn="' + x.id + '"><b>' + esc(x.name) + '</b></button>' + (x.def ? ' <span class="chip chip-neutral">Mặc định</span>' : '') + '</td>' +
            '<td>' + M.TARGETS[x.target] + '</td><td class="num tnum">' + x.fields.length + '</td></tr>';
        }).join('') : '<tr><td colspan="3" class="mm-empty muted">Không có schema phù hợp.</td></tr>') + '</tbody></table></div>' +
        '<p class="muted text-sm mm-rule">Mỗi loại đối tượng dùng schema mặc định. Form Tạo KB tự áp dụng schema KB mặc định. Một trường có thể nằm trong nhiều schema và dùng chung key, kiểu dữ liệu, danh sách giá trị.</p></div>' +
      (s ? schemaPanel(s) : '') + '</div>';
  }
  function schemaPanel(s) {
    var other = s.def && M.defSchema(s.target === 'kb' ? 'doc' : 'kb'), rows = s.fields.map(M.get).filter(Boolean);
    var inh = function (f) { return other && other.fields.indexOf(f.key) >= 0 ? '<span class="chip chip-info" title="' + (s.target === 'kb' ? 'Trường có trong cả schema tài liệu: tài liệu kế thừa giá trị KB, trừ khi có giá trị riêng.' : 'Trường có trong cả schema KB: lấy giá trị KB khi tài liệu chưa có giá trị riêng.') + '">' + (s.target === 'kb' ? 'Tài liệu kế thừa' : 'Kế thừa từ KB') + '</span>' : ''; };
    return '<aside class="card mm-panel" aria-labelledby="sp-t"><div class="mm-phead"><div class="grow"><h2 id="sp-t">' + esc(s.name) + '</h2><span class="muted">' + M.TARGETS[s.target] + '</span></div>' + (s.def ? '<span class="chip chip-neutral">Mặc định</span>' : '') + '</div>' +
      '<section class="mm-psec"><div class="mm-shead"><h3>Trường trong schema <span class="muted">(' + rows.length + ')</span></h3><button class="btn btn-primary btn-sm" type="button" data-sfadd>+ Thêm trường</button></div>' +
        (rows.length ? '<div class="mm-sbox"><table class="table mm-table is-sfields"><caption class="sr-only">Trường trong ' + esc(s.name) + '</caption><thead><tr><th scope="col">Tên trường</th><th scope="col">Kiểu dữ liệu</th><th scope="col"><span class="sr-only">Thao tác</span></th></tr></thead><tbody>' +
          rows.map(function (f) {
            return '<tr' + (f.active ? '' : ' class="mm-off"') + '><td><button class="mm-link" type="button" data-gofield="' + f.key + '"><b>' + esc(f.label) + '</b></button> ' + inh(f) + (f.active ? '' : ' <span class="chip chip-neutral">Ngừng dùng</span>') + '</td><td>' + M.TYPES[f.type] + '</td>' +
              '<td class="mm-acts">' + moreBtn('data-sfmenu="' + f.key + '"', f.label) + '</td></tr>';
          }).join('') + '</tbody></table></div>' : '<p class="muted mm-empty">Schema chưa có trường nào. Bấm "+ Thêm trường" để chọn từ danh mục.</p>') +
        (s.def ? '<p class="muted text-sm mm-rule">' + (s.target === 'kb' ? 'Tài liệu chỉ kế thừa giá trị KB với trường có trong cả hai schema. Tài liệu có giá trị riêng thì dùng giá trị riêng.' : 'Trường có trong cả schema KB lấy giá trị từ KB khi tài liệu chưa có giá trị riêng.') + '</p>' :
          '<p class="muted text-sm mm-rule">P1 mỗi loại đối tượng dùng schema mặc định, nên schema này chưa được áp dụng cho ' + M.TARGETS[s.target] + '.</p>') + '</section>' +
      '<section class="mm-psec"><button class="mm-link is-u" type="button" data-shist aria-expanded="' + V.hist + '">' + (V.hist ? 'Ẩn lịch sử' : 'Xem lịch sử') + '</button>' + (V.hist ? logList(s.log) : '') + '</section></aside>';
  }

  function render() {
    main.innerHTML = '<div class="page-header mm-head"><div class="page-header-main"><h1 class="page-title">Metadata Management</h1>' +
      '<p class="page-subtitle">Danh mục trường metadata dùng chung và schema theo loại đối tượng. Agent dùng kiểu dữ liệu, cách dùng và mô tả của trường để lọc và xếp hạng khi tìm kiếm.</p></div></div>' +
      '<nav class="tabs mm-tabs" role="tablist" aria-label="Metadata Management">' + [['fields', 'Trường metadata'], ['schema', 'Schema']].map(function (t) {
        return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (V.tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</nav>' +
      '<div class="mm-body" role="tabpanel">' + (V.tab === 'fields' ? fieldsTab() : schemaTab()) + '</div>';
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
      '<button class="btn btn-secondary" type="button" data-x>Hủy</button><button class="btn ' + (danger ? 'btn-danger' : 'btn-primary') + '" type="button" data-ok>' + okLabel + '</button></div>';
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); });
    Array.prototype.forEach.call(d.querySelectorAll('[data-x]'), function (b) { b.addEventListener('click', function () { d.close(); }); });
    d.querySelector('[data-ok]').addEventListener('click', function () { if (onOk(d) !== false) d.close(); });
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
      '<div class="field mm-wide"><span class="field-label">Phạm vi áp dụng</span>' + radios('mf-scope', M.SCOPES, v.scope) + '<span class="field-hint">' + (f ? 'Đổi phạm vi không tự thêm hay gỡ trường khỏi schema.' : 'Trường mới được thêm vào schema mặc định của loại đối tượng tương ứng.') + '</span></div>' +
      '<div class="field mm-wide"><span class="field-label">Dùng khi tìm kiếm</span>' + radios('mf-use', M.USES, v.use) + '<span class="field-hint">Lọc: ' + USE_TIP.filter + ' Tăng điểm: ' + USE_TIP.boost + ' Chỉ hiển thị: ' + USE_TIP.display + '</span></div>' +
      '<div class="field mm-wide"><label for="mf-hint">Mô tả cho agent <span class="kf-req" aria-hidden="true">*</span></label><textarea id="mf-hint" class="textarea input" rows="3" maxlength="300" placeholder="Trường này nghĩa là gì và agent nên dùng khi nào">' + esc(v.hint) + '</textarea><span class="field-err" data-mf-err="hint" hidden></span></div></div>';
    var d = dialog('kf-dlg mm-dlg', f ? 'Sửa trường metadata' : 'Thêm trường metadata', body, f ? 'Lưu' : 'Thêm', function (d) {
      Array.prototype.forEach.call(d.querySelectorAll('[data-mf-err]'), function (e) { e.hidden = true; });
      var type = $('#mf-type').value, p = { label: $('#mf-label').value.trim(), type: type, opts: type === 'Dropdown' ? opts.slice() : [], scope: $('[name=mf-scope]:checked').value, use: $('[name=mf-use]:checked').value, hint: $('#mf-hint').value.trim() };
      if (!f) p.key = $('#mf-key').value.trim();
      var r = f ? M.update(f.key, p) : M.add(p);
      if (!r.ok) { var e = $('[data-mf-err="' + (r.field || 'label') + '"]'); e.textContent = r.err; e.hidden = false; var inp = $(r.field === 'opts' ? '#mf-opt' : '#mf-' + (r.field || 'label')); if (inp) inp.focus(); return false; }
      V.field = r.ok.key; render();
      toast(f ? 'Đã lưu trường "' + p.label + '".' : 'Đã thêm trường "' + p.label + '"' + (r.schemas.length ? ' vào ' + r.schemas.map(function (s) { return s.name; }).join(' và ') : '') + '.');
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
      confirmDlg('Ngừng dùng "' + f.label + '"?', 'Trường không còn hiện ở form KB và tab Metadata của tài liệu. Giá trị đã gán (' + usage(f).replace(/<[^>]+>/g, '') + ') được giữ nguyên, trường vẫn nằm trong schema và có thể kích hoạt lại sau.', 'Ngừng dùng', false, function () {
        M.update(key, { active: false }); render(); toast('Đã ngừng dùng "' + f.label + '".'); });
    } } : { l: 'Kích hoạt lại', fn: function () { M.update(key, { active: true }); render(); toast('Đã kích hoạt lại "' + f.label + '".'); } });
    if (!M.inUse(f)) items.push({ l: 'Xóa', danger: true, fn: function () {
      confirmDlg('Xóa "' + f.label + '"?', 'Trường chưa thuộc schema nào và chưa có KB hay tài liệu nào dùng nên được xóa hẳn khỏi danh mục.', 'Xóa', true, function () { M.remove(key); if (V.field === key) V.field = ''; render(); toast('Đã xóa "' + f.label + '".'); });
    } });
    openMenu(btn, items);
  }
  function schemaFieldMenu(btn, key) {
    var s = M.schema(V.schema), f = M.get(key);
    openMenu(btn, [{ l: 'Xem trường', fn: function () { V.tab = 'fields'; V.field = key; render(); } }, { l: 'Gỡ khỏi schema', danger: true, fn: function () {
      var other = s.def && M.defSchema(s.target === 'kb' ? 'doc' : 'kb'), both = other && other.fields.indexOf(key) >= 0;
      confirmDlg('Gỡ "' + f.label + '" khỏi ' + s.name + '?', 'Chỉ bỏ liên kết với schema này: trường vẫn có trong danh mục dùng chung và trong các schema khác. ' + M.TARGETS[s.target] + ' không còn chọn được trường này; giá trị đã gán được giữ.' +
        (both ? ' Tài liệu sẽ không còn kế thừa giá trị KB của trường này.' : ''), 'Gỡ khỏi schema', true, function () { M.removeField(s.id, key); render(); toast('Đã gỡ "' + f.label + '" khỏi ' + s.name + '.'); });
    } }]);
  }
  function addToSchema() {
    var s = M.schema(V.schema), c = M.candidates(s);
    var body = c.length ? '<p class="qd-body">Chọn trường đã có trong danh mục (đang dùng, phạm vi cho phép ' + M.TARGETS[s.target] + ').</p><ul class="mm-pick">' + c.map(function (f) {
      return '<li><label class="check"><input type="checkbox" value="' + f.key + '"> <span><b>' + esc(f.label) + '</b> <span class="muted text-sm">' + M.TYPES[f.type] + ' · ' + M.SCOPES[f.scope] + '</span></span></label></li>'; }).join('') + '</ul><p class="field-err" data-pick-err hidden>Chọn ít nhất 1 trường.</p>'
      : '<p class="qd-body">Mọi trường phù hợp đã có trong schema. Tạo trường mới ở tab Trường metadata.</p>';
    dialog('mm-pickdlg', 'Thêm trường vào ' + s.name, body, 'Thêm', function (d) {
      if (!c.length) return;
      var keys = Array.prototype.map.call(d.querySelectorAll('.mm-pick input:checked'), function (i) { return i.value; });
      if (!keys.length) { d.querySelector('[data-pick-err]').hidden = false; return false; }
      M.addFields(s.id, keys); render(); toast('Đã thêm ' + keys.length + ' trường vào ' + s.name + '.');
    });
  }
  function createSchema() {
    var pickHtml = function (t) {
      var c = M.all().filter(function (f) { return f.active && (f.scope === 'both' || f.scope === t); });
      return c.map(function (f) { return '<li><label class="check"><input type="checkbox" value="' + f.key + '"> <span><b>' + esc(f.label) + '</b> <span class="muted text-sm">' + M.TYPES[f.type] + '</span></span></label></li>'; }).join('');
    };
    var body = '<div class="field"><label for="sc-name">Tên schema <span class="kf-req" aria-hidden="true">*</span></label><input id="sc-name" class="input" maxlength="80" placeholder="VD: Metadata KB khối Tín dụng"><span class="field-err" data-sc-err hidden></span></div>' +
      '<div class="field"><label for="sc-target">Loại đối tượng</label><select id="sc-target" class="input" aria-describedby="sc-target-h">' + Object.keys(M.TARGETS).map(function (k) { return '<option value="' + k + '">' + M.TARGETS[k] + '</option>'; }).join('') + '</select>' +
        '<span class="field-hint" id="sc-target-h">P1 có Knowledge Base và Tài liệu; danh sách sẽ thêm loại khác (VD: Role). Mỗi loại đang dùng schema mặc định.</span></div>' +
      '<div class="field"><span class="field-label" id="sc-f-l">Các trường</span><ul class="mm-pick" role="group" aria-labelledby="sc-f-l" data-sc-fields>' + pickHtml('kb') + '</ul><span class="field-hint">Chỉ liệt kê trường đang dùng có phạm vi phù hợp với loại đối tượng.</span></div>';
    var d = dialog('kf-dlg mm-dlg is-narrow', 'Tạo schema', body, 'Tạo schema', function (d) {
      var r = M.createSchema({ name: d.querySelector('#sc-name').value.trim(), target: d.querySelector('#sc-target').value, fields: Array.prototype.map.call(d.querySelectorAll('[data-sc-fields] input:checked'), function (i) { return i.value; }) });
      if (!r.ok) { var e = d.querySelector('[data-sc-err]'); e.textContent = r.err; e.hidden = false; d.querySelector('#sc-name').focus(); return false; }
      V.schema = r.ok.id; V.hist = false; render(); toast('Đã tạo schema "' + r.ok.name + '".');
    });
    d.querySelector('#sc-target').addEventListener('change', function () { d.querySelector('[data-sc-fields]').innerHTML = pickHtml(this.value); });
    d.querySelector('#sc-name').focus();
  }

  /* ---------- events ---------- */
  main.addEventListener('click', function (e) {
    var b, t = e.target;
    if ((b = t.closest('[data-tab]'))) { V.tab = b.getAttribute('data-tab'); render(); main.querySelector('[data-tab="' + V.tab + '"]').focus(); return; }
    if ((b = t.closest('[data-fmenu]'))) return fieldMenu(b, b.getAttribute('data-fmenu'));
    if ((b = t.closest('[data-sfmenu]'))) return schemaFieldMenu(b, b.getAttribute('data-sfmenu'));
    if (t.closest('[data-fadd]')) return fieldForm(null);
    if ((b = t.closest('[data-fedit]'))) return fieldForm(b.getAttribute('data-fedit'));
    if (t.closest('[data-pclose]')) { var k = V.field; V.field = ''; render(); var r = main.querySelector('[data-fsel-btn="' + k + '"]'); if (r) r.focus(); return; }
    if ((b = t.closest('[data-goschema]'))) { V.tab = 'schema'; V.schema = b.getAttribute('data-goschema'); V.hist = false; return render(); }
    if ((b = t.closest('[data-gofield]'))) { V.tab = 'fields'; V.field = b.getAttribute('data-gofield'); return render(); }
    if (t.closest('[data-sadd]')) return createSchema();
    if (t.closest('[data-sfadd]')) return addToSchema();
    if (t.closest('[data-shist]')) { V.hist = !V.hist; render(); main.querySelector('[data-shist]').focus(); return; }
    if ((b = t.closest('[data-fsel]'))) { V.field = b.getAttribute('data-fsel'); render(); var x = main.querySelector('[data-fsel-btn="' + V.field + '"]'); if (x) x.focus(); return; }
    if ((b = t.closest('[data-ssel]'))) { V.schema = b.getAttribute('data-ssel'); V.hist = false; render(); var y = main.querySelector('[data-ssel-btn="' + V.schema + '"]'); if (y) y.focus(); return; }
  });
  main.addEventListener('keydown', function (e) {
    var tab = e.target.closest('[role=tab]'); if (!tab || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    V.tab = V.tab === 'fields' ? 'schema' : 'fields'; render(); main.querySelector('[data-tab="' + V.tab + '"]').focus();
  });
  function keepFocus(id, fn) { var el = document.getElementById(id), pos = el.selectionStart; fn(el.value); render(); el = document.getElementById(id); el.focus(); if (pos != null) el.setSelectionRange(pos, pos); }
  main.addEventListener('input', function (e) {
    if (e.target.id === 'mm-q') keepFocus('mm-q', function (v) { V.q = v; });
    if (e.target.id === 'mm-sq') keepFocus('mm-sq', function (v) { V.sq = v; });
  });
  main.addEventListener('change', function (e) { var m = { 'mm-scope': 'scope', 'mm-st': 'st' }[e.target.id]; if (m) { V[m] = e.target.value; render(); document.getElementById(e.target.id).focus(); } });
  render();
})();
