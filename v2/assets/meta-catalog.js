/* Metadata Management (config-metadata.html): the shared catalog of metadata fields.
   Field: { key, label, type, opts, multi, unit, hint, active, docs, by, at, log }
     key    snake_case, unique, fixed after create (^[a-z][a-z0-9_]{1,39}$)
     type   string | integer | decimal | date | datetime | boolean | enum (fixed once the field is in use);
            how each is entered and stored: meta-input.js
     opts   enum only: the valid values; multi = true lets one KB / document pick several (Chọn nhiều), else one (Chọn một)
     unit   integer / decimal only, optional: shown beside the input and the value (VD: %)
     Every active field is offered on both the KB form and the document Metadata tab.
     A document inherits the KB value of a field; its own value wins.
     active false = Ngừng dùng: not offered in forms, values already set are kept
     docs   documents with a value (mock count); KB use is counted from ECP_KB (KB metadata is kept as [label, value])
   Excel import adds field definitions and their valid values; actual values are still set on the KB or the document.
   Managing the catalog (add, edit, import, Ngừng dùng, delete): System Admin and KB Owner; others view only.
   Mock: changes are kept in this browser (localStorage ecp-meta-catalog); ?mock=reset clears them. */
(function () {
  var KEY = 'ecp-meta-catalog-v4';
  function L(at, by, t) { return { at: at, by: by, t: t }; }
  var FIELDS = [
    { key: 'phong_ban', label: 'Phòng ban', type: 'enum', opts: ['Khối Khách hàng cá nhân', 'Khối Khách hàng doanh nghiệp', 'Khối Tín dụng', 'Khối Quản trị rủi ro', 'Khối Vận hành', 'Khối Nhân sự'],
      hint: 'Đơn vị ban hành hoặc sở hữu nội dung. Lọc theo phòng ban của người hỏi khi câu hỏi nói về quy định nội bộ của một khối.', docs: 412, by: 'Nguyễn Lan', at: '2026-09-02T10:15',
      log: [L('2026-11-12T09:30', 'Nguyễn Lan', 'Thêm giá trị "Khối Nhân sự"'), L('2026-10-03T14:20', 'Trần Hải', 'Sửa mô tả cho agent'), L('2026-09-02T10:15', 'Nguyễn Lan', 'Tạo trường')] },
    { key: 'linh_vuc', label: 'Lĩnh vực', type: 'enum', opts: ['Tín dụng', 'Tín dụng doanh nghiệp', 'Tiền gửi', 'Thẻ', 'Ngân hàng số', 'Tuân thủ', 'Vận hành', 'Nhân sự'],
      hint: 'Lĩnh vực nghiệp vụ. Dùng để thu hẹp tìm kiếm khi câu hỏi nêu rõ lĩnh vực.', docs: 538, by: 'Nguyễn Lan', at: '2026-09-02T10:20' },
    { key: 'nghiep_vu', label: 'Nghiệp vụ', type: 'string', hint: 'Tên nghiệp vụ cụ thể (VD: Cấp tín dụng, Mở tài khoản). Tăng điểm kết quả khớp nghiệp vụ trong câu hỏi.', docs: 296, by: 'Trần Hải', at: '2026-09-10T14:00' },
    { key: 'san_pham', label: 'Sản phẩm', type: 'string', hint: 'Tên sản phẩm áp dụng. Lọc khi câu hỏi nhắc tới một sản phẩm cụ thể.', docs: 341, by: 'Trần Hải', at: '2026-09-10T14:05' },
    { key: 'doi_tuong_kh', label: 'Đối tượng khách hàng', type: 'enum', opts: ['KHCN', 'KHDN lớn', 'SME', 'Hộ kinh doanh'], hint: 'Phân khúc khách hàng mà nội dung áp dụng. Tránh trả lời quy định KHCN cho câu hỏi về doanh nghiệp.', docs: 223, by: 'Nguyễn Lan', at: '2026-10-01T09:00' },
    { key: 'kenh', label: 'Kênh', type: 'enum', multi: true, opts: ['Quầy giao dịch', 'App', 'Web', 'Contact center'], hint: 'Kênh phục vụ. Ưu tiên nội dung đúng kênh người hỏi đang dùng.', docs: 87, by: 'Trần Minh Tuấn', at: '2026-10-05T16:30',
      log: [L('2026-10-05T16:30', 'Trần Minh Tuấn', 'Đổi cách chọn: Chọn một → Chọn nhiều'), L('2026-10-05T16:28', 'Trần Minh Tuấn', 'Thêm giá trị "App", "Web" · Gỡ giá trị "Ngân hàng số"'), L('2026-09-12T10:00', 'Trần Minh Tuấn', 'Tạo trường')] },
    { key: 'ma_sp_noi_bo', label: 'Mã sản phẩm nội bộ', type: 'string', hint: 'Mã sản phẩm trong danh mục sản phẩm. Khớp chính xác khi câu hỏi chứa mã.', docs: 9, by: 'Trần Hải', at: '2026-08-02T14:10' },
    { key: 'ngay_ra_soat', label: 'Ngày rà soát định kỳ', type: 'date', hint: 'Hạn rà soát lại văn bản. Agent ghi chú khi văn bản đã quá hạn rà soát.', docs: 14, by: 'Trần Hải', at: '2026-08-02T14:12' },
    { key: 'muc_uu_tien', label: 'Mức độ ưu tiên', type: 'enum', opts: ['Cao', 'Trung bình', 'Thấp'], hint: 'Ưu tiên khi nhiều tài liệu cùng trả lời được một câu hỏi.', docs: 3, by: 'Nguyễn Lan', at: '2026-10-20T11:00' },
    /* sample fields for the data types the 10 fields above do not use */
    { key: 'so_ngay_xu_ly', label: 'Số ngày xử lý', type: 'integer', hint: 'Số ngày làm việc để hoàn tất nghiệp vụ. Agent trả lời câu hỏi về thời gian xử lý và lọc theo khoảng (VD: dưới 7 ngày).', docs: 18, by: 'Trần Hải', at: '2026-11-18T09:10' },
    { key: 'ty_le_tai_tro', label: 'Tỷ lệ tài trợ', type: 'decimal', unit: '%', hint: 'Tỷ lệ tài trợ tối đa trên giá trị phương án. Agent so sánh với tỷ lệ khách hỏi.', docs: 12, by: 'Trần Hải', at: '2026-11-18T09:20' },
    { key: 'thoi_diem_ap_dung', label: 'Thời điểm bắt đầu áp dụng', type: 'datetime', hint: 'Thời điểm quy định bắt đầu có hiệu lực, tới giờ. Agent bỏ qua nội dung chưa tới thời điểm áp dụng.', docs: 6, by: 'Nguyễn Lan', at: '2026-11-19T15:00' },
    { key: 'yeu_cau_tsbd', label: 'Yêu cầu tài sản bảo đảm', type: 'boolean', hint: 'Sản phẩm có cần tài sản bảo đảm không. Chưa gán nghĩa là chưa xác định, khác với Không.', docs: 31, by: 'Nguyễn Lan', at: '2026-11-19T15:10' },
    { key: 'vung_ap_dung', label: 'Vùng áp dụng', type: 'enum', opts: ['Toàn quốc', 'Miền Bắc', 'Miền Trung', 'Miền Nam'], hint: 'Phạm vi địa lý của quy định.', docs: 0, active: false, by: 'Trần Minh Tuấn', at: '2026-07-14T08:45',
      log: [L('2026-10-28T10:00', 'Trần Minh Tuấn', 'Ngừng dùng: chưa có KB hay tài liệu nào dùng'), L('2026-07-14T08:45', 'Trần Minh Tuấn', 'Tạo trường')] }
  ];
  var TYPES = { string: 'Văn bản', integer: 'Số nguyên', decimal: 'Số thập phân', date: 'Ngày', datetime: 'Ngày và giờ', boolean: 'Có / Không', enum: 'Danh sách chọn' };
  var NUMERIC = ['integer', 'decimal'];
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
    if (f.type === 'enum' && !(f.opts || []).length) return { field: 'opts', err: 'Danh sách chọn cần ít nhất 1 giá trị hợp lệ.' };
    if (f.type === 'enum' && (f.opts || []).some(function (o) { return !o; })) return { field: 'opts', err: 'Giá trị hợp lệ không được để trống.' };
    if (f.type === 'enum' && f.opts.some(function (o, i) { return f.opts.map(function (x) { return x.toLowerCase(); }).indexOf(o.toLowerCase()) !== i; })) return { field: 'opts', err: 'Giá trị hợp lệ bị trùng.' };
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
    if (p.multi !== undefined && !!p.multi !== !!f.multi && p.type === 'enum' && f.type === 'enum') t.push('Đổi cách chọn: ' + (f.multi ? 'Chọn nhiều → Chọn một' : 'Chọn một → Chọn nhiều'));
    if (p.unit !== undefined && (p.unit || '') !== (f.unit || '')) t.push('Đổi đơn vị: ' + (f.unit || '—') + ' → ' + (p.unit || '—'));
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
     Columns (row 1, any order): Tên hiển thị, Key, Kiểu dữ liệu, Giá trị hợp lệ (";"-separated), Mô tả cho agent.
     Kiểu dữ liệu: one of the 7 TYPES labels (or its code, e.g. enum); Giá trị hợp lệ is read only for Danh sách chọn (imported as Chọn một).
     check(): each data row → { row, label, key, st: 'ok' | 'dup' | 'err', msg, field }. A key already in the catalog or earlier in
     the file is skipped (existing fields are never changed). Only 'ok' rows are saved, after the user confirms. */
  var COLS = { label: 'Tên hiển thị', key: 'Key', type: 'Kiểu dữ liệu', opts: 'Giá trị hợp lệ', hint: 'Mô tả cho agent' };
  function rev(o) { var r = {}; Object.keys(o).forEach(function (k) { r[o[k].toLowerCase()] = k; }); return r; }
  function checkRows(table) {
    var head = (table[0] || []).map(function (h) { return String(h || '').trim().toLowerCase(); }), idx = {}, out = [], seen = {};
    var missing = Object.keys(COLS).filter(function (k) { idx[k] = head.indexOf(COLS[k].toLowerCase()); return idx[k] < 0; });
    if (missing.length) return { err: 'File không đúng mẫu: thiếu cột ' + missing.map(function (k) { return '"' + COLS[k] + '"'; }).join(', ') + '. Hãy tải mẫu Excel và điền lại.' };
    var RT = rev(TYPES); Object.keys(TYPES).forEach(function (k) { RT[k] = k; });
    for (var i = 1; i < table.length; i++) {
      var r = table[i] || [], v = {}; Object.keys(COLS).forEach(function (k) { v[k] = String(r[idx[k]] == null ? '' : r[idx[k]]).trim(); });
      if (!Object.keys(v).some(function (k) { return v[k]; })) continue;
      var f = { key: v.key, label: v.label, type: RT[v.type.toLowerCase()], hint: v.hint,
        opts: v.opts ? v.opts.split(/[;\n]/).map(function (x) { return x.trim(); }).filter(function (x, j, a) { return x && a.indexOf(x) === j; }) : [] };
      var e = [];
      if (!v.label) e.push('Thiếu tên hiển thị'); else if (byLabel(v.label) && (!get(v.key))) e.push('Trùng tên hiển thị');
      if (!v.key) e.push('Thiếu key'); else if (!/^[a-z][a-z0-9_]{1,39}$/.test(v.key)) e.push('Key sai định dạng');
      if (!v.type) e.push('Thiếu kiểu dữ liệu'); else if (!f.type) e.push('Kiểu dữ liệu không hợp lệ');
      if (f.type === 'enum' && !f.opts.length) e.push('Thiếu giá trị hợp lệ');
      if (!v.hint) e.push('Thiếu mô tả cho agent');
      var st = 'ok', msg = 'Sẵn sàng';
      if (v.key && get(v.key)) { st = 'dup'; msg = 'Trùng key · Bỏ qua'; }
      else if (v.key && seen[v.key]) { st = 'dup'; msg = 'Trùng key trong file (dòng ' + seen[v.key] + ') · Bỏ qua'; }
      else if (e.length) { st = 'err'; msg = e.join(' · '); }
      if (v.key && !seen[v.key]) seen[v.key] = i + 1;
      if (f.type !== 'enum') f.opts = [];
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

  /* every field applies to both KB and document; forms offer only active ones */
  function fieldsOf() { return S.fields.slice(); }
  function forKb() { return fieldsOf().filter(function (f) { return f.active; }); }
  function forDoc() { return fieldsOf().filter(function (f) { return f.active; }); }
  /* a document inherits the KB value of any catalog field (its own value wins) */
  function inherits(label) { return !!byLabel(label); }

  window.ECP_META = { TYPES: TYPES, NUMERIC: NUMERIC, canManage: canManage, all: all, get: get, byLabel: byLabel, kbs: kbs, inUse: inUse,
    add: add, update: update, remove: remove, checkRows: checkRows, importRows: importRows, imports: imports, fieldsOf: fieldsOf, forKb: forKb, forDoc: forDoc, inherits: inherits };
})();
