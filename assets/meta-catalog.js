/* Metadata Management (config-metadata.html): the shared catalog of metadata fields.
   Field: { key, label, type, opts, scope, use, hint, active, docs, by, at, log }
     key    snake_case, unique, fixed after create (^[a-z][a-z0-9_]{1,39}$)
     type   Text | Number | Date | Boolean | Dropdown (fixed once the field is in use)
     scope  both | kb | doc: the KB form offers kb + both fields, the document Metadata tab doc + both fields.
            A document inherits a KB value only for a "both" field; its own value wins.
     use    filter (lọc) | boost (tăng điểm) | display (chỉ hiển thị): how agents use it in retrieval
     active false = Ngừng dùng: not offered in forms, values already set are kept
     docs   documents with a value (mock count); KB use is counted from ECP_KB (KB metadata is kept as [label, value])
   Excel import adds field definitions and their valid values; actual values are still set on the KB or the document.
   Managing the catalog (add, edit, import, Ngừng dùng, delete): System Admin and KB Owner; others view only.
   Mock: changes are kept in this browser (localStorage ecp-meta-catalog); ?mock=reset clears them. */
(function () {
  var KEY = 'ecp-meta-catalog-v3';
  function L(at, by, t) { return { at: at, by: by, t: t }; }
  var FIELDS = [
    { key: 'phong_ban', label: 'Phòng ban', type: 'Dropdown', opts: ['Khối Khách hàng cá nhân', 'Khối Khách hàng doanh nghiệp', 'Khối Tín dụng', 'Khối Quản trị rủi ro', 'Khối Vận hành', 'Khối Nhân sự'],
      scope: 'both', use: 'filter', hint: 'Đơn vị ban hành hoặc sở hữu nội dung. Lọc theo phòng ban của người hỏi khi câu hỏi nói về quy định nội bộ của một khối.', docs: 412, by: 'Nguyễn Lan', at: '2026-09-02T10:15',
      log: [L('2026-11-12T09:30', 'Nguyễn Lan', 'Thêm giá trị "Khối Nhân sự"'), L('2026-10-03T14:20', 'Trần Hải', 'Đổi cách dùng khi tìm kiếm: Tăng điểm → Lọc'), L('2026-09-02T10:15', 'Nguyễn Lan', 'Tạo trường')] },
    { key: 'linh_vuc', label: 'Lĩnh vực', type: 'Dropdown', opts: ['Tín dụng', 'Tín dụng doanh nghiệp', 'Tiền gửi', 'Thẻ', 'Ngân hàng số', 'Tuân thủ', 'Vận hành', 'Nhân sự'],
      scope: 'both', use: 'filter', hint: 'Lĩnh vực nghiệp vụ. Dùng để thu hẹp tìm kiếm khi câu hỏi nêu rõ lĩnh vực.', docs: 538, by: 'Nguyễn Lan', at: '2026-09-02T10:20' },
    { key: 'nghiep_vu', label: 'Nghiệp vụ', type: 'Text', scope: 'both', use: 'boost', hint: 'Tên nghiệp vụ cụ thể (VD: Cấp tín dụng, Mở tài khoản). Tăng điểm kết quả khớp nghiệp vụ trong câu hỏi.', docs: 296, by: 'Trần Hải', at: '2026-09-10T14:00' },
    { key: 'san_pham', label: 'Sản phẩm', type: 'Text', scope: 'both', use: 'filter', hint: 'Tên sản phẩm áp dụng. Lọc khi câu hỏi nhắc tới một sản phẩm cụ thể.', docs: 341, by: 'Trần Hải', at: '2026-09-10T14:05' },
    { key: 'doi_tuong_kh', label: 'Đối tượng khách hàng', type: 'Dropdown', opts: ['KHCN', 'KHDN lớn', 'SME', 'Hộ kinh doanh'], scope: 'both', use: 'filter',
      hint: 'Phân khúc khách hàng mà nội dung áp dụng. Tránh trả lời quy định KHCN cho câu hỏi về doanh nghiệp.', docs: 223, by: 'Nguyễn Lan', at: '2026-10-01T09:00' },
    { key: 'kenh', label: 'Kênh', type: 'Dropdown', opts: ['Quầy giao dịch', 'Ngân hàng số', 'Contact center'], scope: 'both', use: 'boost', hint: 'Kênh phục vụ. Ưu tiên nội dung đúng kênh người hỏi đang dùng.', docs: 87, by: 'Trần Minh Tuấn', at: '2026-10-05T16:30' },
    { key: 'ma_sp_noi_bo', label: 'Mã sản phẩm nội bộ', type: 'Text', scope: 'doc', use: 'filter', hint: 'Mã sản phẩm trong danh mục sản phẩm. Khớp chính xác khi câu hỏi chứa mã.', docs: 9, by: 'Trần Hải', at: '2026-08-02T14:10' },
    { key: 'ngay_ra_soat', label: 'Ngày rà soát định kỳ', type: 'Date', scope: 'doc', use: 'display', hint: 'Hạn rà soát lại văn bản. Agent ghi chú khi văn bản đã quá hạn rà soát.', docs: 14, by: 'Trần Hải', at: '2026-08-02T14:12' },
    { key: 'muc_uu_tien', label: 'Mức độ ưu tiên', type: 'Dropdown', opts: ['Cao', 'Trung bình', 'Thấp'], scope: 'doc', use: 'boost', hint: 'Ưu tiên khi nhiều tài liệu cùng trả lời được một câu hỏi.', docs: 3, by: 'Nguyễn Lan', at: '2026-10-20T11:00' },
    { key: 'vung_ap_dung', label: 'Vùng áp dụng', type: 'Dropdown', opts: ['Toàn quốc', 'Miền Bắc', 'Miền Trung', 'Miền Nam'], scope: 'both', use: 'filter', hint: 'Phạm vi địa lý của quy định.', docs: 0, active: false, by: 'Trần Minh Tuấn', at: '2026-07-14T08:45',
      log: [L('2026-10-28T10:00', 'Trần Minh Tuấn', 'Ngừng dùng: chưa có KB hay tài liệu nào dùng'), L('2026-07-14T08:45', 'Trần Minh Tuấn', 'Tạo trường')] }
  ];
  var TYPES = { Text: 'Văn bản', Number: 'Số', Date: 'Ngày', Boolean: 'Có / Không', Dropdown: 'Danh sách chọn' };
  var SCOPES = { both: 'KB và tài liệu', kb: 'Chỉ KB', doc: 'Chỉ tài liệu' };
  var USES = { filter: 'Lọc', boost: 'Tăng điểm', display: 'Chỉ hiển thị' };
  var ME = 'Nguyễn Lan';
  function canManage() { var r = document.documentElement.getAttribute('data-role') || 'owner'; return r === 'admin' || r === 'owner'; }

  var S;
  try { if (new URLSearchParams(location.search).get('mock') === 'reset') localStorage.removeItem(KEY); S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (!S || !Array.isArray(S.fields)) S = { fields: JSON.parse(JSON.stringify(FIELDS)) };
  S.fields.forEach(function (f) { if (f.active === undefined) f.active = true; if (!f.log) f.log = [L(f.at, f.by, 'Tạo trường')]; });
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; } }
  function now() { var d = new Date(), p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function log(o, t) { o.log = o.log || []; o.log.unshift(L(now(), ME, t)); }

  /* ---------- fields ---------- */
  function all() { return S.fields.slice(); }
  function get(key) { return S.fields.filter(function (f) { return f.key === key; })[0] || null; }
  function byLabel(l) { l = (l || '').trim().toLowerCase(); return S.fields.filter(function (f) { return f.label.toLowerCase() === l; })[0] || null; }
  function kbs(f) { var P = window.ECP_KB; return P ? P.all().filter(function (k) { return (k.meta || []).some(function (r) { return r[0].toLowerCase() === f.label.toLowerCase(); }); }) : []; }
  function inUse(f) { return f.docs > 0 || kbs(f).length > 0; }
  function check(f, old) {
    if (!old && !/^[a-z][a-z0-9_]{1,39}$/.test(f.key)) return { field: 'key', err: 'Key gồm chữ thường không dấu, số và dấu gạch dưới, bắt đầu bằng chữ, 2–40 ký tự.' };
    if (!old && get(f.key)) return { field: 'key', err: 'Đã có key "' + f.key + '".' };
    if (!f.label) return { field: 'label', err: 'Nhập tên hiển thị.' };
    if (S.fields.some(function (x) { return x !== old && x.label.toLowerCase() === f.label.toLowerCase(); })) return { field: 'label', err: 'Đã có trường tên "' + f.label + '".' };
    if (f.type === 'Dropdown' && !(f.opts || []).length) return { field: 'opts', err: 'Danh sách chọn cần ít nhất 1 giá trị.' };
    if (!f.hint) return { field: 'hint', err: 'Mô tả cho agent biết trường này dùng để làm gì khi tìm kiếm.' };
    return null;
  }
  function add(f) {
    var c = check(f); if (c) return c;
    f.active = true; f.docs = 0; f.by = ME; f.at = now(); f.log = [L(f.at, ME, 'Tạo trường')]; S.fields.push(f);
    return persist() ? { ok: f } : { err: 'Không lưu được. Hãy thử lại.' };
  }
  function diffText(f, p) {
    var t = [];
    if (p.label !== undefined && p.label !== f.label) t.push('Đổi tên: ' + f.label + ' → ' + p.label);
    if (p.type !== undefined && p.type !== f.type) t.push('Đổi kiểu dữ liệu: ' + TYPES[f.type] + ' → ' + TYPES[p.type]);
    if (p.opts) {
      var a = p.opts.filter(function (o) { return (f.opts || []).indexOf(o) < 0; }), r = (f.opts || []).filter(function (o) { return p.opts.indexOf(o) < 0; });
      if (a.length) t.push('Thêm giá trị ' + a.map(function (o) { return '"' + o + '"'; }).join(', '));
      if (r.length) t.push('Gỡ giá trị ' + r.map(function (o) { return '"' + o + '"'; }).join(', '));
    }
    if (p.scope !== undefined && p.scope !== f.scope) t.push('Đổi phạm vi: ' + SCOPES[f.scope] + ' → ' + SCOPES[p.scope]);
    if (p.use !== undefined && p.use !== f.use) t.push('Đổi cách dùng khi tìm kiếm: ' + USES[f.use] + ' → ' + USES[p.use]);
    if (p.hint !== undefined && p.hint !== f.hint) t.push('Sửa mô tả cho agent');
    if (p.active !== undefined && p.active !== f.active) t.push(p.active ? 'Kích hoạt lại' : 'Ngừng dùng');
    return t;
  }
  function update(key, patch) {
    var f = get(key), c = check(Object.assign({}, f, patch), f); if (c) return c;
    diffText(f, patch).forEach(function (t) { log(f, t); });
    Object.assign(f, patch, { by: ME, at: now() }); return persist() ? { ok: f } : { err: 'Không lưu được. Hãy thử lại.' };
  }
  function remove(key) { var f = get(key); if (!f || inUse(f)) return false; S.fields.splice(S.fields.indexOf(f), 1); return persist(); }

  /* ---------- Excel import (Nhập danh mục metadata) ----------
     Columns (row 1, any order): Tên hiển thị, Key, Kiểu dữ liệu, Phạm vi áp dụng, Giá trị hợp lệ (";"-separated), Dùng khi tìm kiếm, Mô tả cho agent.
     check(): each data row → { row, label, key, st: 'ok' | 'dup' | 'err', msg, field }. A key already in the catalog or earlier in
     the file is skipped (existing fields are never changed). Only 'ok' rows are saved, after the user confirms. */
  var COLS = { label: 'Tên hiển thị', key: 'Key', type: 'Kiểu dữ liệu', scope: 'Phạm vi áp dụng', opts: 'Giá trị hợp lệ', use: 'Dùng khi tìm kiếm', hint: 'Mô tả cho agent' };
  function rev(o) { var r = {}; Object.keys(o).forEach(function (k) { r[o[k].toLowerCase()] = k; }); return r; }
  function checkRows(table) {
    var head = (table[0] || []).map(function (h) { return String(h || '').trim().toLowerCase(); }), idx = {}, out = [], seen = {};
    var missing = Object.keys(COLS).filter(function (k) { idx[k] = head.indexOf(COLS[k].toLowerCase()); return idx[k] < 0; });
    if (missing.length) return { err: 'File không đúng mẫu: thiếu cột ' + missing.map(function (k) { return '"' + COLS[k] + '"'; }).join(', ') + '. Hãy tải mẫu Excel và điền lại.' };
    var RT = rev(TYPES), RS = rev(SCOPES), RU = rev(USES);
    for (var i = 1; i < table.length; i++) {
      var r = table[i] || [], v = {}; Object.keys(COLS).forEach(function (k) { v[k] = String(r[idx[k]] == null ? '' : r[idx[k]]).trim(); });
      if (!Object.keys(v).some(function (k) { return v[k]; })) continue;
      var f = { key: v.key, label: v.label, type: RT[v.type.toLowerCase()], scope: RS[v.scope.toLowerCase()], use: RU[v.use.toLowerCase()], hint: v.hint,
        opts: v.opts ? v.opts.split(/[;\n]/).map(function (x) { return x.trim(); }).filter(function (x, j, a) { return x && a.indexOf(x) === j; }) : [] };
      var e = [];
      if (!v.label) e.push('Thiếu tên hiển thị'); else if (byLabel(v.label) && (!get(v.key))) e.push('Trùng tên hiển thị');
      if (!v.key) e.push('Thiếu key'); else if (!/^[a-z][a-z0-9_]{1,39}$/.test(v.key)) e.push('Key sai định dạng');
      if (!v.type) e.push('Thiếu kiểu dữ liệu'); else if (!f.type) e.push('Kiểu dữ liệu không hợp lệ');
      if (!v.scope) e.push('Thiếu phạm vi áp dụng'); else if (!f.scope) e.push('Phạm vi không hợp lệ');
      if (f.type === 'Dropdown' && !f.opts.length) e.push('Thiếu giá trị hợp lệ');
      if (!v.use) e.push('Thiếu cách dùng khi tìm kiếm'); else if (!f.use) e.push('Cách dùng không hợp lệ');
      if (!v.hint) e.push('Thiếu mô tả cho agent');
      var st = 'ok', msg = 'Sẵn sàng';
      if (v.key && get(v.key)) { st = 'dup'; msg = 'Trùng key · Bỏ qua'; }
      else if (v.key && seen[v.key]) { st = 'dup'; msg = 'Trùng key trong file (dòng ' + seen[v.key] + ') · Bỏ qua'; }
      else if (e.length) { st = 'err'; msg = e.join(' · '); }
      if (v.key && !seen[v.key]) seen[v.key] = i + 1;
      if (f.type !== 'Dropdown') f.opts = [];
      out.push({ row: i + 1, label: v.label, key: v.key, st: st, msg: msg, field: f });
    }
    if (!out.length) return { err: 'File không có dòng dữ liệu nào. Điền trường metadata từ dòng 2.' };
    return { rows: out };
  }
  function importRows(rows, file) {
    var ok = rows.filter(function (r) { return r.st === 'ok'; }), at = now();
    ok.forEach(function (r) { var f = r.field; f.active = true; f.docs = 0; f.by = ME; f.at = at; f.log = [L(at, ME, 'Tạo trường (nhập từ ' + file + ')')]; S.fields.push(f); });
    var e = { at: at, by: ME, file: file, added: ok.length, dup: rows.filter(function (r) { return r.st === 'dup'; }).length, err: rows.filter(function (r) { return r.st === 'err'; }).length };
    (S.imports = S.imports || []).unshift(e);
    return persist() ? { ok: e } : { err: 'Không lưu được. Hãy thử lại.' };
  }
  function imports() { return (S.imports || []).slice(); }

  /* fields an object type (kb | doc) may carry, by scope; forms offer only active ones */
  function fieldsOf(target) { return S.fields.filter(function (f) { return f.scope === 'both' || f.scope === target; }); }
  function forKb() { return fieldsOf('kb').filter(function (f) { return f.active; }); }
  function forDoc() { return fieldsOf('doc').filter(function (f) { return f.active; }); }
  /* a document inherits the KB value of a field only when the field applies to both KB and document */
  function inherits(label) { var f = byLabel(label); return !!f && f.scope === 'both'; }

  window.ECP_META = { TYPES: TYPES, SCOPES: SCOPES, USES: USES, canManage: canManage, all: all, get: get, byLabel: byLabel, kbs: kbs, inUse: inUse,
    add: add, update: update, remove: remove, checkRows: checkRows, importRows: importRows, imports: imports, fieldsOf: fieldsOf, forKb: forKb, forDoc: forDoc, inherits: inherits };
})();
