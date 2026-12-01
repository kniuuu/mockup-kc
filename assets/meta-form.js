/* "Thêm / Sửa trường metadata": the one-step field form, used by Metadata Management (meta-mgmt.js, in a dialog) and by the
   review page metadata-types.html (inline). Tên hiển thị, Key (suggested from the name), Kiểu dữ liệu, then only what the type needs:
   Danh sách chọn → Giá trị hợp lệ (add, edit in place, remove) + Chọn một / Chọn nhiều; Số nguyên / Số thập phân → Đơn vị (optional);
   then Mô tả cho agent. html(v, o) → markup; mount(root, v, o) → { values(), showErr(field, msg) }.
   v: field (or a draft for "Thêm"); o: { edit: true (key read-only), used: true (type locked), idp: id prefix } */
(function () {
  var M = window.ECP_META;
  var DEC = (new Intl.NumberFormat(document.documentElement.lang || 'vi').formatToParts(1.5).filter(function (p) { return p.type === 'decimal'; })[0] || { value: '.' }).value;
  var HINT = {
    string: 'Giữ nguyên ký tự đã nhập, kể cả số 0 ở đầu (VD: 00125).',
    integer: 'Chỉ nhận số nguyên (VD: 5). Agent lọc được theo khoảng.',
    decimal: 'Nhận phần thập phân (VD: 85' + DEC + '5). Agent lọc được theo khoảng.',
    date: 'Chọn trên lịch, hiển thị dd/mm/yyyy. Agent lọc được theo khoảng ngày.',
    datetime: 'Chọn ngày và giờ, hiển thị dd/mm/yyyy hh:mm.',
    boolean: 'Có hoặc Không. Để trống là Chưa gán, khác với Không.',
    enum: 'Chỉ chọn trong các giá trị hợp lệ bên dưới.'
  };
  var X = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function slug(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^[^a-z]+/, '').slice(0, 40); }
  function typeHint(t, used) { return (used ? 'Không đổi được vì trường đang được dùng. ' : '') + HINT[t]; }
  function optRow(p, o, i) {
    return '<li class="mm-optrow"><label class="sr-only" for="' + p + 'opt' + i + '">Giá trị ' + (i + 1) + '</label><input id="' + p + 'opt' + i + '" class="input input-sm" data-opt maxlength="80" value="' + esc(o) + '">' +
      '<button class="icon-btn" type="button" data-optdel aria-label="Gỡ giá trị ' + esc(o) + '" title="Gỡ">' + X + '</button></li>';
  }

  function html(v, o) {
    o = o || {}; var p = o.idp || 'mf-', t = v.type || 'string';
    return '<div class="mm-grid">' +
      '<div class="field"><label for="' + p + 'label">Tên hiển thị <span class="kf-req" aria-hidden="true">*</span></label><input id="' + p + 'label" class="input" maxlength="60" value="' + esc(v.label) + '" placeholder="VD: Phòng ban"><span class="field-err" data-mf-err="label" hidden></span></div>' +
      '<div class="field"><label for="' + p + 'key">Key <span class="kf-req" aria-hidden="true">*</span></label><input id="' + p + 'key" class="input mono" maxlength="40" value="' + esc(v.key) + '"' + (o.edit ? ' readonly' : ' placeholder="VD: phong_ban"') + ' aria-describedby="' + p + 'key-h">' +
        '<span class="field-hint" id="' + p + 'key-h">' + (o.edit ? 'Key không đổi sau khi tạo.' : 'Tự gợi ý từ tên. Chữ thường không dấu, số, dấu gạch dưới. Không đổi được sau khi tạo.') + '</span><span class="field-err" data-mf-err="key" hidden></span></div>' +
      '<div class="field"><label for="' + p + 'type">Kiểu dữ liệu</label><select id="' + p + 'type" class="input" data-mf-type' + (o.used ? ' disabled' : '') + ' aria-describedby="' + p + 'type-h">' +
        Object.keys(M.TYPES).map(function (k) { return '<option value="' + k + '"' + (k === t ? ' selected' : '') + '>' + M.TYPES[k] + '</option>'; }).join('') + '</select>' +
        '<span class="field-hint" id="' + p + 'type-h" data-mf-typeh>' + esc(typeHint(t, o.used)) + '</span></div>' +
      '<div class="field" data-mf-unitf' + (M.NUMERIC.indexOf(t) < 0 ? ' hidden' : '') + '><label for="' + p + 'unit">Đơn vị <span class="muted">(tùy chọn)</span></label><input id="' + p + 'unit" class="input" maxlength="12" value="' + esc(v.unit) + '" placeholder="VD: %, ngày" aria-describedby="' + p + 'unit-h"><span class="field-hint" id="' + p + 'unit-h">Hiện cạnh ô nhập và giá trị.</span></div>' +
      '<div class="field mm-wide" data-mf-optsf' + (t === 'enum' ? '' : ' hidden') + '><span class="field-label" id="' + p + 'opts-l">Giá trị hợp lệ <span class="kf-req" aria-hidden="true">*</span></span>' +
        '<div class="mm-optbox" role="group" aria-labelledby="' + p + 'opts-l"><ol class="mm-optlist" data-optlist>' + (v.opts || []).map(function (x, i) { return optRow(p, x, i); }).join('') + '</ol>' +
        '<p class="muted text-sm" data-optempty' + ((v.opts || []).length ? ' hidden' : '') + '>Chưa có giá trị.</p>' +
        '<span class="mm-optadd"><label class="sr-only" for="' + p + 'opt">Giá trị mới</label><input id="' + p + 'opt" class="input input-sm" maxlength="80" placeholder="Nhập giá trị rồi nhấn Enter"><button class="btn btn-secondary btn-sm" type="button" data-optadd>Thêm</button></span></div>' +
        '<span class="field-err" data-mf-err="opts" hidden></span>' +
        '<span class="field-label" id="' + p + 'multi-l">Cách chọn</span><div class="mm-radios" role="radiogroup" aria-labelledby="' + p + 'multi-l">' +
          [['one', 'Chọn một', 'Mỗi KB / tài liệu chọn 1 giá trị'], ['many', 'Chọn nhiều', 'Chọn được nhiều giá trị, hiển thị dạng chip']].map(function (r) {
            return '<label class="check"><input type="radio" name="' + p + 'multi" value="' + r[0] + '"' + ((r[0] === 'many') === !!v.multi ? ' checked' : '') + '> ' + r[1] + ' <span class="muted text-sm">· ' + r[2] + '</span></label>';
          }).join('') + '</div></div>' +
      '<div class="field mm-wide"><label for="' + p + 'hint">Mô tả cho agent <span class="kf-req" aria-hidden="true">*</span></label><textarea id="' + p + 'hint" class="textarea input" rows="3" maxlength="300" placeholder="Trường này nghĩa là gì và agent nên dùng khi nào">' + esc(v.hint) + '</textarea><span class="field-err" data-mf-err="hint" hidden></span></div></div>';
  }

  function mount(root, v, o) {
    o = o || {}; var p = o.idp || 'mf-', keyTouched = !!o.edit || !!v.key, n = (v.opts || []).length;
    var $ = function (s) { return root.querySelector(s); };
    function opts() { return Array.prototype.map.call(root.querySelectorAll('[data-opt]'), function (i) { return i.value.trim(); }); }
    function err(field, msg) { var e = $('[data-mf-err="' + field + '"]'); if (e) { e.textContent = msg || ''; e.hidden = !msg; } }
    function syncEmpty() { $('[data-optempty]').hidden = !!root.querySelector('[data-opt]'); }
    function addOpt() {
      var inp = $('#' + p + 'opt'), val = inp.value.trim(); err('opts', '');
      if (!val) return;
      if (opts().some(function (x) { return x.toLowerCase() === val.toLowerCase(); })) { err('opts', 'Đã có giá trị "' + val + '".'); return; }
      $('[data-optlist]').insertAdjacentHTML('beforeend', optRow(p, val, n++)); inp.value = ''; syncEmpty(); inp.focus();
    }
    $('[data-optadd]').addEventListener('click', addOpt);
    $('#' + p + 'opt').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addOpt(); } });
    $('[data-optlist]').addEventListener('click', function (e) {
      var b = e.target.closest('[data-optdel]'); if (!b) return;
      var li = b.closest('li'), next = li.nextElementSibling || li.previousElementSibling; li.remove(); syncEmpty();
      (next ? next.querySelector('[data-opt]') : $('#' + p + 'opt')).focus();
    });
    $('[data-mf-type]').addEventListener('change', function () {
      $('[data-mf-optsf]').hidden = this.value !== 'enum'; $('[data-mf-unitf]').hidden = M.NUMERIC.indexOf(this.value) < 0;
      $('[data-mf-typeh]').textContent = typeHint(this.value, o.used);
    });
    $('#' + p + 'key').addEventListener('input', function () { keyTouched = true; });
    $('#' + p + 'label').addEventListener('input', function () { if (!keyTouched) $('#' + p + 'key').value = slug(this.value); });
    return {
      showErr: err,
      clear: function () { Array.prototype.forEach.call(root.querySelectorAll('[data-mf-err]'), function (e) { e.hidden = true; }); },
      values: function () {
        var type = $('[data-mf-type]').value, enm = type === 'enum', num = M.NUMERIC.indexOf(type) >= 0;
        var r = { label: $('#' + p + 'label').value.trim(), key: $('#' + p + 'key').value.trim(), type: type, opts: enm ? opts() : [],
          multi: enm && !!root.querySelector('[name="' + p + 'multi"][value="many"]:checked'), unit: num ? $('#' + p + 'unit').value.trim() : '', hint: $('#' + p + 'hint').value.trim() };
        return r;
      }
    };
  }
  window.ECP_MF = { html: html, mount: mount };
})();
