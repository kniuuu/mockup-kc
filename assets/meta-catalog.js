/* Metadata Management (config-metadata.html): the shared catalog of metadata fields and the schemas that group them per object type.
   - Field: { key, label, type, opts, scope, use, hint, active, docs, by, at, log }. One field (e.g. Phòng ban) can sit in several schemas
     and keeps one key, type and value list everywhere.
       key    snake_case, unique, fixed after create (^[a-z][a-z0-9_]{1,39}$)
       type   Text | Number | Date | Boolean | Dropdown (fixed once the field is in use)
       scope  both | kb | doc: which object types the field may be added to
       use    filter (lọc) | boost (tăng điểm) | display (chỉ hiển thị): how agents use it in retrieval
       active false = Ngừng dùng: not offered in forms, values already set are kept
       docs   documents with a value (mock count); KB use is counted from ECP_KB (KB metadata is kept as [label, value])
   - Schema: { id, name, target, def, fields: [key], log }. target = object type (TARGETS; P1: kb, doc; later e.g. role).
     P1: each object type uses its default schema (def). The KB form offers the fields of the KB schema, the document Metadata tab
     those of the document schema. A document inherits a KB value only for a field in both schemas; its own value wins.
   Mock: changes are kept in this browser (localStorage ecp-meta-catalog); ?mock=reset clears them. */
(function () {
  var KEY = 'ecp-meta-catalog-v2';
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
  /* object types a schema can describe; P1 has KB and document (add e.g. { role: 'Role' } later) */
  var TARGETS = { kb: 'Knowledge Base', doc: 'Tài liệu' };
  function seedSchemas() {
    var on = FIELDS.filter(function (f) { return f.active !== false; });
    var keys = function (t) { return on.filter(function (f) { return f.scope === 'both' || f.scope === t; }).map(function (f) { return f.key; }); };
    return [
      { id: 'kb-default', name: 'Metadata KB mặc định', target: 'kb', def: true, fields: keys('kb'),
        log: [L('2026-10-05T16:40', 'Trần Minh Tuấn', 'Thêm trường Kênh'), L('2026-10-01T09:10', 'Nguyễn Lan', 'Thêm trường Đối tượng khách hàng'), L('2026-09-10T14:10', 'Trần Hải', 'Thêm trường Nghiệp vụ, Sản phẩm'),
          L('2026-09-02T10:30', 'Nguyễn Lan', 'Tạo schema với trường Phòng ban, Lĩnh vực')] },
      { id: 'doc-default', name: 'Metadata tài liệu mặc định', target: 'doc', def: true, fields: keys('doc'),
        log: [L('2026-10-28T10:05', 'Trần Minh Tuấn', 'Gỡ trường Vùng áp dụng'), L('2026-10-20T11:05', 'Nguyễn Lan', 'Thêm trường Mức độ ưu tiên'), L('2026-10-05T16:40', 'Trần Minh Tuấn', 'Thêm trường Kênh'),
          L('2026-08-02T14:15', 'Trần Hải', 'Tạo schema với trường Mã sản phẩm nội bộ, Ngày rà soát định kỳ')] }
    ];
  }
  var TYPES = { Text: 'Văn bản', Number: 'Số', Date: 'Ngày', Boolean: 'Có / Không', Dropdown: 'Danh sách chọn' };
  var SCOPES = { both: 'KB và tài liệu', kb: 'Chỉ KB', doc: 'Chỉ tài liệu' };
  var USES = { filter: 'Lọc', boost: 'Tăng điểm', display: 'Chỉ hiển thị' };
  var ME = 'Nguyễn Lan';

  var S;
  try { if (new URLSearchParams(location.search).get('mock') === 'reset') localStorage.removeItem(KEY); S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (!S || !Array.isArray(S.fields)) S = { fields: JSON.parse(JSON.stringify(FIELDS)), schemas: seedSchemas() };
  S.fields.forEach(function (f) { if (f.active === undefined) f.active = true; if (!f.log) f.log = [L(f.at, f.by, 'Tạo trường')]; });
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; } }
  function now() { var d = new Date(), p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function log(o, t) { o.log = o.log || []; o.log.unshift(L(now(), ME, t)); }

  /* ---------- fields ---------- */
  function all() { return S.fields.slice(); }
  function get(key) { return S.fields.filter(function (f) { return f.key === key; })[0] || null; }
  function byLabel(l) { l = (l || '').trim().toLowerCase(); return S.fields.filter(function (f) { return f.label.toLowerCase() === l; })[0] || null; }
  function kbs(f) { var P = window.ECP_KB; return P ? P.all().filter(function (k) { return (k.meta || []).some(function (r) { return r[0].toLowerCase() === f.label.toLowerCase(); }); }) : []; }
  function schemasOf(f) { return S.schemas.filter(function (s) { return s.fields.indexOf(f.key) >= 0; }); }
  function inUse(f) { return f.docs > 0 || kbs(f).length > 0 || schemasOf(f).length > 0; }
  function check(f, old) {
    if (!old && !/^[a-z][a-z0-9_]{1,39}$/.test(f.key)) return { field: 'key', err: 'Key gồm chữ thường không dấu, số và dấu gạch dưới, bắt đầu bằng chữ, 2–40 ký tự.' };
    if (!old && get(f.key)) return { field: 'key', err: 'Đã có key "' + f.key + '".' };
    if (!f.label) return { field: 'label', err: 'Nhập tên hiển thị.' };
    if (S.fields.some(function (x) { return x !== old && x.label.toLowerCase() === f.label.toLowerCase(); })) return { field: 'label', err: 'Đã có trường tên "' + f.label + '".' };
    if (f.type === 'Dropdown' && !(f.opts || []).length) return { field: 'opts', err: 'Danh sách chọn cần ít nhất 1 giá trị.' };
    if (!f.hint) return { field: 'hint', err: 'Mô tả cho agent biết trường này dùng để làm gì khi tìm kiếm.' };
    return null;
  }
  /* a new field joins the default schema of each object type its scope allows */
  function add(f) {
    var c = check(f); if (c) return c;
    f.active = true; f.docs = 0; f.by = ME; f.at = now(); f.log = [L(f.at, ME, 'Tạo trường')]; S.fields.push(f);
    var to = S.schemas.filter(function (s) { return s.def && (f.scope === 'both' || f.scope === s.target); });
    to.forEach(function (s) { s.fields.push(f.key); log(s, 'Thêm trường ' + f.label); });
    return persist() ? { ok: f, schemas: to } : { err: 'Không lưu được. Hãy thử lại.' };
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

  /* ---------- schemas ---------- */
  function schemas() { return S.schemas.slice(); }
  function schema(id) { return S.schemas.filter(function (s) { return s.id === id; })[0] || null; }
  function defSchema(target) { return S.schemas.filter(function (s) { return s.def && s.target === target; })[0]; }
  /* fields a schema of `target` may hold, not in it yet (active, scope allows the type) */
  function candidates(s) { return S.fields.filter(function (f) { return f.active && s.fields.indexOf(f.key) < 0 && (f.scope === 'both' || f.scope === s.target); }); }
  function addFields(id, keys) {
    var s = schema(id); keys.forEach(function (k) { if (s.fields.indexOf(k) < 0) s.fields.push(k); });
    log(s, 'Thêm trường ' + keys.map(function (k) { return get(k).label; }).join(', ')); return persist();
  }
  function removeField(id, key) { var s = schema(id); s.fields = s.fields.filter(function (k) { return k !== key; }); log(s, 'Gỡ trường ' + get(key).label); return persist(); }
  function createSchema(o) {
    if (!o.name) return { field: 'name', err: 'Nhập tên schema.' };
    if (S.schemas.some(function (s) { return s.name.toLowerCase() === o.name.toLowerCase(); })) return { field: 'name', err: 'Đã có schema tên "' + o.name + '".' };
    var s = { id: 's-' + Date.now(), name: o.name, target: o.target, def: false, fields: o.fields.slice(), log: [] };
    log(s, 'Tạo schema' + (s.fields.length ? ' với trường ' + s.fields.map(function (k) { return get(k).label; }).join(', ') : ''));
    S.schemas.push(s); return persist() ? { ok: s } : { err: 'Không lưu được. Hãy thử lại.' };
  }
  /* fields of the default schema of an object type; forms offer only active ones */
  function fieldsOf(target) { return defSchema(target).fields.map(get).filter(Boolean); }
  function forKb() { return fieldsOf('kb').filter(function (f) { return f.active; }); }
  function forDoc() { return fieldsOf('doc').filter(function (f) { return f.active; }); }
  /* a document inherits the KB value of a field only when the field is in both default schemas */
  function inherits(label) { var f = byLabel(label); return !!f && defSchema('kb').fields.indexOf(f.key) >= 0 && defSchema('doc').fields.indexOf(f.key) >= 0; }

  window.ECP_META = { TYPES: TYPES, SCOPES: SCOPES, USES: USES, TARGETS: TARGETS, all: all, get: get, byLabel: byLabel, kbs: kbs, schemasOf: schemasOf, inUse: inUse,
    add: add, update: update, remove: remove, schemas: schemas, schema: schema, defSchema: defSchema, candidates: candidates, addFields: addFields, removeField: removeField,
    createSchema: createSchema, fieldsOf: fieldsOf, forKb: forKb, forDoc: forDoc, inherits: inherits };
})();
