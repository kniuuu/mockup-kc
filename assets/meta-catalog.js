/* Metadata Management catalog (config-metadata.html). The one list of metadata keys a KB or a document can carry.
   KB form (kb-form.js › Metadata của KB) and Document Detail › Metadata (kb-doc-meta.js) pick their keys from here; agents use
   the key, its type and its "agent hint" to filter / rank retrieval.
   Field: { key, label, type, opts, scope, use, hint, active, docs, by, at }
     key    snake_case, unique, fixed after create (^[a-z][a-z0-9_]{1,39}$)
     type   Text | Number | Date | Boolean | Dropdown (fixed once the key is in use)
     scope  both | kb | doc       use  filter (lọc) | boost (tăng điểm) | display (chỉ hiển thị)
     active false = Ngừng dùng: hidden from pickers, existing values are kept
     docs   documents using the key (mock count); KB use is counted from ECP_KB (by label)
   Mock: changes are kept in this browser (localStorage ecp-meta-catalog); ?mock=reset clears them. */
(function () {
  var KEY = 'ecp-meta-catalog';
  var SEED = [
    { key: 'phong_ban', label: 'Phòng ban', type: 'Dropdown', opts: ['Khối Khách hàng cá nhân', 'Khối Khách hàng doanh nghiệp', 'Khối Tín dụng', 'Khối Quản trị rủi ro', 'Khối Vận hành', 'Khối Nhân sự'],
      scope: 'both', use: 'filter', hint: 'Đơn vị ban hành hoặc sở hữu nội dung. Lọc theo phòng ban của người hỏi khi câu hỏi nói về quy định nội bộ của một khối.', docs: 412, by: 'Nguyễn Lan', at: '2026-09-02T10:15' },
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
    { key: 'vung_ap_dung', label: 'Vùng áp dụng', type: 'Dropdown', opts: ['Toàn quốc', 'Miền Bắc', 'Miền Trung', 'Miền Nam'], scope: 'both', use: 'filter', hint: 'Phạm vi địa lý của quy định.', docs: 0, active: false, by: 'Trần Minh Tuấn', at: '2026-07-14T08:45' }
  ];
  var TYPES = { Text: 'Văn bản', Number: 'Số', Date: 'Ngày', Boolean: 'Có / Không', Dropdown: 'Danh sách chọn' };
  var SCOPES = { both: 'KB và tài liệu', kb: 'Chỉ KB', doc: 'Chỉ tài liệu' };
  var USES = { filter: 'Lọc', boost: 'Tăng điểm', display: 'Chỉ hiển thị' };
  var list;
  try { if (new URLSearchParams(location.search).get('mock') === 'reset') localStorage.removeItem(KEY); list = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (!Array.isArray(list)) list = JSON.parse(JSON.stringify(SEED));
  list.forEach(function (f) { if (f.active === undefined) f.active = true; });
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }
  function all() { return list.slice(); }
  function get(key) { return list.filter(function (f) { return f.key === key; })[0] || null; }
  function byLabel(l) { l = (l || '').trim().toLowerCase(); return list.filter(function (f) { return f.label.toLowerCase() === l; })[0] || null; }
  /* KBs whose metadata uses the key (matched by label, as KB metadata is kept as [label, value]) */
  function kbs(f) { var P = window.ECP_KB; return P ? P.all().filter(function (k) { return (k.meta || []).some(function (r) { return r[0].toLowerCase() === f.label.toLowerCase(); }); }) : []; }
  function inUse(f) { return f.docs > 0 || kbs(f).length > 0; }
  function check(f, old) {
    if (!old && !/^[a-z][a-z0-9_]{1,39}$/.test(f.key)) return { field: 'key', err: 'Key gồm chữ thường không dấu, số và dấu gạch dưới, bắt đầu bằng chữ, 2–40 ký tự.' };
    if (!old && get(f.key)) return { field: 'key', err: 'Đã có key "' + f.key + '".' };
    if (!f.label) return { field: 'label', err: 'Nhập tên hiển thị.' };
    if (list.some(function (x) { return x !== old && x.label.toLowerCase() === f.label.toLowerCase(); })) return { field: 'label', err: 'Đã có trường tên "' + f.label + '".' };
    if (f.type === 'Dropdown' && !(f.opts || []).length) return { field: 'opts', err: 'Danh sách chọn cần ít nhất 1 giá trị.' };
    if (!f.hint) return { field: 'hint', err: 'Mô tả cho agent biết trường này dùng để làm gì khi tìm kiếm.' };
    return null;
  }
  function add(f) { var c = check(f); if (c) return c; f.active = true; f.docs = 0; list.push(f); return persist() ? { ok: f } : { err: 'Không lưu được. Hãy thử lại.' }; }
  function update(key, patch) {
    var f = get(key), c = check(Object.assign({}, f, patch), f); if (c) return c;
    Object.assign(f, patch); return persist() ? { ok: f } : { err: 'Không lưu được. Hãy thử lại.' };
  }
  function remove(key) { var f = get(key); if (!f || inUse(f)) return false; list.splice(list.indexOf(f), 1); return persist(); }
  /* keys a picker may offer (active only) */
  function forKb() { return list.filter(function (f) { return f.active && f.scope !== 'doc'; }); }
  function forDoc() { return list.filter(function (f) { return f.active && f.scope !== 'kb'; }); }
  window.ECP_META = { TYPES: TYPES, SCOPES: SCOPES, USES: USES, all: all, get: get, byLabel: byLabel, kbs: kbs, inUse: inUse, add: add, update: update, remove: remove, forKb: forKb, forDoc: forDoc };
})();
