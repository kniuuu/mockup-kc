/* Metadata Management (config-metadata.html): list, search / filter, add, edit, Ngừng dùng / Kích hoạt lại and delete of the
   metadata keys in ECP_META (meta-catalog.js). Rules: key and (once in use) type are fixed; a key in use cannot be deleted, only
   set to Ngừng dùng (hidden from the KB / document pickers, values already set are kept). */
(function () {
  var M = window.ECP_META, F = { q: '', scope: '', use: '', st: '' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(m) { (window.ECP_toast || function () {})(m); }
  var DT = new Intl.DateTimeFormat(document.documentElement.lang || 'vi', { day: '2-digit', month: '2-digit', year: 'numeric' });
  var NUM = new Intl.NumberFormat(document.documentElement.lang || 'vi');
  var ICO = {
    edit: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
    off: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="m6.5 6.5 11 11"/></svg>',
    on: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v8"/><path d="M6.3 6.3a8 8 0 1 0 11.4 0"/></svg>',
    trash: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    close: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };
  var USE_CHIP = { filter: 'chip-info', boost: 'chip-warning', display: 'chip-neutral' };
  var main = document.getElementById('main');

  function usage(f) {
    var k = M.kbs(f).length, parts = [];
    if (k) parts.push(k + ' KB'); if (f.docs) parts.push(NUM.format(f.docs) + ' tài liệu');
    return parts.length ? parts.join(' · ') : '<span class="muted">Chưa dùng</span>';
  }
  function rows() {
    var q = F.q.trim().toLowerCase();
    return M.all().filter(function (f) {
      return (!q || f.key.indexOf(q) >= 0 || f.label.toLowerCase().indexOf(q) >= 0) && (!F.scope || f.scope === F.scope) && (!F.use || f.use === F.use) &&
        (!F.st || (F.st === 'on') === f.active);
    });
  }
  function rowHtml(f) {
    var used = M.inUse(f);
    return '<tr' + (f.active ? '' : ' class="mm-off"') + '><td><b>' + esc(f.label) + '</b><span class="cell-sub mono">' + esc(f.key) + '</span></td>' +
      '<td>' + M.TYPES[f.type] + (f.type === 'Dropdown' ? '<span class="cell-sub" title="' + esc(f.opts.join(', ')) + '">' + f.opts.length + ' giá trị</span>' : '') + '</td>' +
      '<td>' + M.SCOPES[f.scope] + '</td>' +
      '<td><span class="chip ' + USE_CHIP[f.use] + '">' + M.USES[f.use] + '</span></td>' +
      '<td class="mm-hint"><span title="' + esc(f.hint) + '">' + esc(f.hint) + '</span></td>' +
      '<td class="nowrap">' + usage(f) + '</td>' +
      '<td><span class="chip ' + (f.active ? 'chip-success' : 'chip-neutral') + '">' + (f.active ? 'Đang dùng' : 'Ngừng dùng') + '</span></td>' +
      '<td class="nowrap">' + esc(f.by || '—') + '<span class="cell-sub">' + (f.at ? DT.format(new Date(f.at)) : '') + '</span></td>' +
      '<td class="mm-acts"><button class="icon-btn" type="button" data-mm-edit="' + f.key + '" title="Sửa" aria-label="Sửa ' + esc(f.label) + '">' + ICO.edit + '</button>' +
        (f.active ? '<button class="icon-btn" type="button" data-mm-off="' + f.key + '" title="Ngừng dùng" aria-label="Ngừng dùng ' + esc(f.label) + '">' + ICO.off + '</button>'
          : '<button class="icon-btn" type="button" data-mm-on="' + f.key + '" title="Kích hoạt lại" aria-label="Kích hoạt lại ' + esc(f.label) + '">' + ICO.on + '</button>') +
        (used ? '' : '<button class="icon-btn" type="button" data-mm-del="' + f.key + '" title="Xóa" aria-label="Xóa ' + esc(f.label) + '">' + ICO.trash + '</button>') + '</td></tr>';
  }
  function sel(id, label, opts, v) {
    return '<label class="sr-only" for="' + id + '">' + label + '</label><select id="' + id + '" class="input mm-sel"><option value="">' + label + ': Tất cả</option>' +
      Object.keys(opts).map(function (k) { return '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + opts[k] + '</option>'; }).join('') + '</select>';
  }
  function render() {
    var r = rows(), all = M.all(), on = all.filter(function (f) { return f.active; }).length;
    main.innerHTML = '<div class="page-header"><div class="page-header-main"><h1 class="page-title">Metadata Management</h1>' +
      '<p class="page-subtitle">Danh mục key metadata dùng chung. Knowledge Base và tài liệu chọn key từ đây để gán giá trị; agent dùng kiểu dữ liệu, cách dùng và mô tả của key để lọc và xếp hạng khi tìm kiếm.</p></div>' +
      '<button class="btn btn-primary" type="button" data-mm-add>+ Thêm metadata</button></div>' +
      '<div class="toolbar mm-tools"><label class="sr-only" for="mm-q">Tìm metadata</label><input id="mm-q" class="input mm-q" type="search" placeholder="Tìm theo tên hoặc key" value="' + esc(F.q) + '">' +
        sel('mm-scope', 'Phạm vi', M.SCOPES, F.scope) + sel('mm-use', 'Cách dùng', M.USES, F.use) + sel('mm-st', 'Trạng thái', { on: 'Đang dùng', off: 'Ngừng dùng' }, F.st) +
        '<span class="spacer"></span><span class="muted text-sm">' + all.length + ' key · ' + on + ' đang dùng</span></div>' +
      '<div class="card mm-card"><table class="table mm-table"><caption class="sr-only">Danh mục metadata</caption><thead><tr><th scope="col">Tên hiển thị / Key</th><th scope="col">Kiểu dữ liệu</th><th scope="col">Phạm vi</th>' +
        '<th scope="col">Dùng khi tìm kiếm</th><th scope="col">Mô tả cho agent</th><th scope="col">Đang dùng ở</th><th scope="col">Trạng thái</th><th scope="col">Cập nhật</th><th scope="col"><span class="sr-only">Thao tác</span></th></tr></thead>' +
        '<tbody>' + (r.length ? r.map(rowHtml).join('') : '<tr><td colspan="9" class="mm-empty muted">Không có metadata phù hợp với bộ lọc.</td></tr>') + '</tbody></table></div>';
  }

  /* add / edit */
  function form(f) {
    var edit = !!f, used = edit && M.inUse(f), v = f || { key: '', label: '', type: 'Text', opts: [], scope: 'both', use: 'filter', hint: '' };
    var radios = function (name, opts, cur) { return '<div class="mm-radios" role="radiogroup">' + Object.keys(opts).map(function (k) { return '<label class="check"><input type="radio" name="' + name + '" value="' + k + '"' + (k === cur ? ' checked' : '') + '> ' + opts[k] + '</label>'; }).join('') + '</div>'; };
    return '<div class="mm-grid">' +
      '<div class="field"><label for="mf-label">Tên hiển thị <span class="kf-req" aria-hidden="true">*</span></label><input id="mf-label" class="input" maxlength="60" value="' + esc(v.label) + '" placeholder="VD: Phòng ban"><span class="field-err" data-mf-err="label" hidden></span></div>' +
      '<div class="field"><label for="mf-key">Key <span class="kf-req" aria-hidden="true">*</span></label><input id="mf-key" class="input mono" maxlength="40" value="' + esc(v.key) + '"' + (edit ? ' readonly' : ' placeholder="VD: phong_ban"') + ' aria-describedby="mf-key-h">' +
        '<span class="field-hint" id="mf-key-h">' + (edit ? 'Key không đổi sau khi tạo.' : 'Tự gợi ý từ tên. Chữ thường không dấu, số, dấu gạch dưới. Không đổi được sau khi tạo.') + '</span><span class="field-err" data-mf-err="key" hidden></span></div>' +
      '<div class="field"><label for="mf-type">Kiểu dữ liệu</label><select id="mf-type" class="input"' + (used ? ' disabled' : '') + ' aria-describedby="mf-type-h">' + Object.keys(M.TYPES).map(function (k) { return '<option value="' + k + '"' + (k === v.type ? ' selected' : '') + '>' + M.TYPES[k] + '</option>'; }).join('') + '</select>' +
        '<span class="field-hint" id="mf-type-h">' + (used ? 'Không đổi được vì key đang được dùng.' : 'Agent so khớp giá trị theo kiểu này (VD: Ngày lọc được theo khoảng).') + '</span></div>' +
      '<div class="field" data-mf-optsf' + (v.type === 'Dropdown' ? '' : ' hidden') + '><label for="mf-opts">Giá trị chọn <span class="kf-req" aria-hidden="true">*</span></label><textarea id="mf-opts" class="textarea input" rows="4" aria-describedby="mf-opts-h">' + esc((v.opts || []).join('\n')) + '</textarea>' +
        '<span class="field-hint" id="mf-opts-h">Mỗi dòng một giá trị.</span><span class="field-err" data-mf-err="opts" hidden></span></div>' +
      '<div class="field mm-wide"><span class="field-label">Phạm vi áp dụng</span>' + radios('mf-scope', M.SCOPES, v.scope) + '<span class="field-hint">KB: chọn ở form Knowledge Base, tài liệu kế thừa giá trị. Tài liệu: chọn ở tab Metadata của tài liệu.</span></div>' +
      '<div class="field mm-wide"><span class="field-label">Dùng khi tìm kiếm</span>' + radios('mf-use', M.USES, v.use) + '<span class="field-hint">Lọc: chỉ lấy nội dung khớp giá trị. Tăng điểm: ưu tiên nội dung khớp nhưng không loại bỏ nội dung khác. Chỉ hiển thị: agent đọc để trích dẫn, không dùng khi tìm.</span></div>' +
      '<div class="field mm-wide"><label for="mf-hint">Mô tả cho agent <span class="kf-req" aria-hidden="true">*</span></label><textarea id="mf-hint" class="textarea input" rows="3" maxlength="300" placeholder="Trường này nghĩa là gì và agent nên dùng khi nào">' + esc(v.hint) + '</textarea><span class="field-err" data-mf-err="hint" hidden></span></div></div>';
  }
  function slug(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^[^a-z]+/, '').slice(0, 40); }
  function openForm(key) {
    var f = key ? M.get(key) : null, d = document.createElement('dialog'), keyTouched = !!f;
    d.className = 'q-dialog kf-dlg mm-dlg'; d.setAttribute('aria-labelledby', 'mf-t');
    d.innerHTML = '<div class="kf-head"><h2 id="mf-t">' + (f ? 'Sửa metadata' : 'Thêm metadata') + '</h2><button class="icon-btn" type="button" data-x aria-label="Đóng">' + ICO.close + '</button></div>' +
      '<div class="kf-body">' + form(f) + '</div><div class="qd-foot kf-foot"><button class="btn btn-secondary" type="button" data-x>Hủy</button><button class="btn btn-primary" type="button" data-ok>' + (f ? 'Lưu' : 'Thêm') + '</button></div>';
    document.body.appendChild(d);
    var $ = function (s) { return d.querySelector(s); };
    d.addEventListener('close', function () { d.remove(); });
    Array.prototype.forEach.call(d.querySelectorAll('[data-x]'), function (b) { b.addEventListener('click', function () { d.close(); }); });
    $('#mf-type').addEventListener('change', function () { $('[data-mf-optsf]').hidden = this.value !== 'Dropdown'; });
    $('#mf-key').addEventListener('input', function () { keyTouched = true; });
    $('#mf-label').addEventListener('input', function () { if (!keyTouched) $('#mf-key').value = slug(this.value); });
    $('[data-ok]').addEventListener('click', function () {
      Array.prototype.forEach.call(d.querySelectorAll('[data-mf-err]'), function (e) { e.hidden = true; });
      var type = $('#mf-type').value, v = { label: $('#mf-label').value.trim(), type: type, opts: type === 'Dropdown' ? $('#mf-opts').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean) : [],
        scope: $('[name=mf-scope]:checked').value, use: $('[name=mf-use]:checked').value, hint: $('#mf-hint').value.trim(), by: 'Nguyễn Lan', at: new Date().toISOString().slice(0, 16) };
      if (!f) v.key = $('#mf-key').value.trim();
      var r = f ? M.update(f.key, v) : M.add(v);
      if (!r.ok) { var e = $('[data-mf-err="' + (r.field || 'label') + '"]'); e.textContent = r.err; e.hidden = false; var inp = $('#mf-' + (r.field || 'label')); if (inp) inp.focus(); return; }
      d.close(); render(); toast(f ? 'Đã lưu metadata "' + v.label + '".' : 'Đã thêm metadata "' + v.label + '". KB và tài liệu đã chọn được key này.');
    });
    d.showModal(); $('#mf-label').focus();
  }
  function confirmDlg(title, body, okLabel, danger, fn) {
    var d = document.createElement('dialog'); d.className = 'q-dialog'; d.setAttribute('aria-labelledby', 'mc-t');
    d.innerHTML = '<h2 id="mc-t">' + esc(title) + '</h2><p class="qd-body">' + body + '</p><div class="qd-foot"><button class="btn btn-secondary" type="button" data-x>Hủy</button><button class="btn ' + (danger ? 'btn-danger' : 'btn-primary') + '" type="button" data-ok>' + okLabel + '</button></div>';
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); });
    d.querySelector('[data-x]').addEventListener('click', function () { d.close(); });
    d.querySelector('[data-ok]').addEventListener('click', function () { d.close(); fn(); });
    d.showModal();
  }
  main.addEventListener('click', function (e) {
    var b;
    if (e.target.closest('[data-mm-add]')) return openForm(null);
    if ((b = e.target.closest('[data-mm-edit]'))) return openForm(b.getAttribute('data-mm-edit'));
    if ((b = e.target.closest('[data-mm-off]'))) {
      var f = M.get(b.getAttribute('data-mm-off'));
      return confirmDlg('Ngừng dùng "' + f.label + '"?', 'Key sẽ không còn hiện ở form KB và tab Metadata của tài liệu. Giá trị đã gán (' + usage(f).replace(/<[^>]+>/g, '') + ') được giữ nguyên và có thể kích hoạt lại sau.', 'Ngừng dùng', false, function () {
        M.update(f.key, { active: false }); render(); toast('Đã ngừng dùng "' + f.label + '".');
      });
    }
    if ((b = e.target.closest('[data-mm-on]'))) { var g = M.get(b.getAttribute('data-mm-on')); M.update(g.key, { active: true }); render(); return toast('Đã kích hoạt lại "' + g.label + '".'); }
    if ((b = e.target.closest('[data-mm-del]'))) {
      var h = M.get(b.getAttribute('data-mm-del'));
      return confirmDlg('Xóa "' + h.label + '"?', 'Key chưa được KB hay tài liệu nào dùng nên được xóa hẳn khỏi danh mục.', 'Xóa', true, function () { M.remove(h.key); render(); toast('Đã xóa "' + h.label + '".'); });
    }
  });
  main.addEventListener('input', function (e) { if (e.target.id === 'mm-q') { F.q = e.target.value; var pos = e.target.selectionStart; render(); var q = document.getElementById('mm-q'); q.focus(); q.setSelectionRange(pos, pos); } });
  main.addEventListener('change', function (e) { var m = { 'mm-scope': 'scope', 'mm-use': 'use', 'mm-st': 'st' }[e.target.id]; if (m) { F[m] = e.target.value; render(); document.getElementById(e.target.id).focus(); } });
  render();
})();
