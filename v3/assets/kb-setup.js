/* KB workspace (v3) · Initial setup of a KB created here: guided, never forced.
   Three activities, each also configurable directly in the workspace, in any order:
   1. Ontology (tab Ontology: Triple builder, from scratch or copied from another KB) · 2. Metadata Definition (Settings ›
   Metadata Definition) · 3. Upload Documents (Sources, upload dialog with document metadata).
   Their status is derived from the actual configuration (not from wizard clicks), shown in the Setup Checklist on Overview.
   The optional wizard walks the same 3 steps (skip, go back, exit and resume any time). No Construction step: Construction
   runs only when the Owner starts it from its tab. Everything is saved on every change (localStorage ecp-v3-setup-<kb>). */
(function () {
  var KB = window.ECP_KB, W, S, KEY, dlg = null, solo = false, dirty = false, H = null, RR = function () {}, RS = function () {}, step = 1, sub = 'triples', editing = null, sel = {}, panel = null, srcSel = '', srcQ = '', timer = null, metaIds = [];
  /* property types of the ontology (user-facing labels as in Metadata Management) */
  var OTYPES = [['string', 'Văn bản'], ['number', 'Số'], ['date', 'Ngày'], ['boolean', 'Có / Không'], ['enum', 'Danh sách chọn']];
  var STEPS = [[1, 'Ontology', 'Entity Type, Relationship Type, Triple'], [2, 'Metadata Definition', 'Cấu trúc trường metadata dùng chung'], [3, 'Upload Documents', 'Tải tài liệu và gán metadata']];
  var STAT = { done: ['Hoàn tất', 'chip-success'], prog: ['Đang làm', 'chip-warning'], todo: ['Chưa bắt đầu', 'chip-neutral'] };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function P(n, t, req) { return { n: n, t: t || 'string', req: !!req }; }

  /* ---------- sample data ---------- */
  var EXAMPLE = {
    triples: [['Khách hàng', 'Sở hữu', 'Tài sản bảo đảm'], ['Khách hàng', 'Đăng ký', 'Khoản vay'], ['Khoản vay', 'Được bảo đảm bởi', 'Tài sản bảo đảm'], ['Khoản vay', 'Áp dụng', 'Lãi suất']],
    props: { 'Khách hàng': [P('Mã CIF', 'string', 1), P('Phân khúc', 'enum')], 'Khoản vay': [P('Số hợp đồng', 'string', 1), P('Số tiền vay (VND)', 'number', 1), P('Kỳ hạn (tháng)', 'number')],
      'Tài sản bảo đảm': [P('Loại tài sản', 'string', 1), P('Giá trị định giá (VND)', 'number')], 'Lãi suất': [P('Mức lãi suất (%/năm)', 'number', 1), P('Ngày hiệu lực', 'date')] },
    rprops: { 'Được bảo đảm bởi': [P('Tỷ lệ cho vay / giá trị TSBĐ (%)', 'number')], 'Áp dụng': [P('Ngày hiệu lực', 'date')] }
  };
  /* ontologies of the other KBs (sample data), offered by "Sao chép Ontology từ KB khác" */
  var SRC_ONT = {
    'credit-corp': { ver: 'v2', at: '12/11/2026', triples: [['Điều khoản', 'Thuộc', 'Văn bản'], ['Điều khoản', 'Áp dụng cho', 'Phân khúc KH'], ['Điều khoản', 'Giới hạn bởi', 'Chỉ tiêu tài chính'], ['Điều khoản', 'Phê duyệt bởi', 'Cấp phê duyệt'], ['Điều khoản', 'Cần có', 'Hồ sơ'], ['Văn bản', 'Thay thế', 'Văn bản']],
      props: { 'Văn bản': [P('Số hiệu', 'string', 1), P('Ngày hiệu lực', 'date', 1)], 'Điều khoản': [P('Số điều', 'string', 1), P('Tiêu đề', 'string')], 'Phân khúc KH': [P('Tên phân khúc', 'string', 1)], 'Chỉ tiêu tài chính': [P('Ngưỡng', 'number')], 'Cấp phê duyệt': [P('Cấp', 'enum', 1)], 'Hồ sơ': [P('Loại hồ sơ', 'string', 1)] },
      rprops: { 'Giới hạn bởi': [P('Giá trị giới hạn', 'string')], 'Phê duyệt bởi': [P('Điều kiện', 'string')] } },
    'unsecured-digital': { ver: 'v3', at: '20/11/2026', triples: [['Khách hàng', 'Đăng ký', 'Khoản vay số'], ['Khoản vay số', 'Dành cho', 'Phân khúc KH'], ['Khoản vay số', 'Phê duyệt bởi', 'Mô hình chấm điểm'], ['Khoản vay số', 'Áp dụng', 'Lãi suất']],
      props: { 'Khách hàng': [P('Mã CIF', 'string', 1), P('Thu nhập tháng (VND)', 'number')], 'Khoản vay số': [P('Hạn mức tối đa (VND)', 'number', 1), P('Kỳ hạn (tháng)', 'number')], 'Mô hình chấm điểm': [P('Phiên bản', 'string')], 'Lãi suất': [P('Mức lãi suất (%/năm)', 'number', 1)] },
      rprops: { 'Phê duyệt bởi': [P('Điểm tối thiểu', 'number')] } },
    'deposit-khcn': { ver: 'v1', at: '02/11/2026', triples: [['Sản phẩm tiền gửi', 'Áp dụng', 'Biểu lãi suất'], ['Sản phẩm tiền gửi', 'Dành cho', 'Phân khúc KH'], ['Biểu lãi suất', 'Theo', 'Kỳ hạn'], ['Sản phẩm tiền gửi', 'Có', 'Biểu phí']],
      props: { 'Sản phẩm tiền gửi': [P('Mã sản phẩm', 'string', 1), P('Số tiền gửi tối thiểu (VND)', 'number')], 'Biểu lãi suất': [P('Lãi suất (%/năm)', 'number', 1), P('Ngày hiệu lực', 'date', 1)], 'Kỳ hạn': [P('Số tháng', 'number', 1)], 'Biểu phí': [P('Mức phí (VND)', 'number')] },
      rprops: { 'Áp dụng': [P('Từ ngày', 'date')] } },
    card: { ver: 'v2', at: '28/10/2026', triples: [['Sản phẩm thẻ', 'Áp dụng', 'Biểu phí'], ['Sản phẩm thẻ', 'Có', 'Ưu đãi'], ['Sản phẩm thẻ', 'Yêu cầu', 'Điều kiện phát hành'], ['Sản phẩm thẻ', 'Dành cho', 'Phân khúc KH']],
      props: { 'Sản phẩm thẻ': [P('Hạng thẻ', 'enum', 1), P('Hạn mức tối đa (VND)', 'number')], 'Biểu phí': [P('Phí thường niên (VND)', 'number', 1)], 'Ưu đãi': [P('Tỷ lệ hoàn tiền (%)', 'number')], 'Điều kiện phát hành': [P('Thu nhập tối thiểu (VND)', 'number', 1)] }, rprops: {} },
    'kyc-aml': { ver: 'v4', at: '15/10/2026', triples: [['Khách hàng', 'Có', 'Hồ sơ KYC'], ['Giao dịch', 'Thực hiện bởi', 'Khách hàng'], ['Giao dịch', 'Kích hoạt', 'Cảnh báo AML'], ['Cảnh báo AML', 'Xử lý theo', 'Quy trình']],
      props: { 'Khách hàng': [P('Mã CIF', 'string', 1), P('Mức rủi ro', 'enum', 1)], 'Hồ sơ KYC': [P('Ngày cập nhật', 'date', 1)], 'Giao dịch': [P('Số tiền (VND)', 'number', 1), P('Kênh', 'string')], 'Cảnh báo AML': [P('Mức độ', 'enum', 1)] },
      rprops: { 'Kích hoạt': [P('Quy tắc', 'string', 1)] } }
  };
  var GENERIC = { ver: 'v1', at: '01/10/2026', triples: [['Văn bản', 'Có', 'Điều khoản'], ['Điều khoản', 'Áp dụng cho', 'Đối tượng'], ['Quy trình', 'Gồm', 'Bước thực hiện'], ['Quy trình', 'Căn cứ', 'Văn bản']],
    props: { 'Văn bản': [P('Số hiệu', 'string', 1), P('Ngày hiệu lực', 'date')], 'Quy trình': [P('Mã quy trình', 'string', 1)], 'Bước thực hiện': [P('Thứ tự', 'number', 1)] }, rprops: {} };
  var SAMPLE_FILES = [['QĐ-TD-08-2026 Quy định cho vay tiêu dùng có TSBĐ.pdf', 2.4], ['Hướng dẫn định giá tài sản bảo đảm là bất động sản.docx', 1.6], ['Biểu lãi suất cho vay KHCN tháng 12-2026.xlsx', 0.4],
    ['Quy trình giải ngân khoản vay mua nhà.pdf', 3.1], ['Mẫu hợp đồng thế chấp quyền sử dụng đất.docx', 0.9], ['Đào tạo - Sản phẩm vay mua nhà 2026.pptx', 5.8],
    ['Bộ hồ sơ scan khoản vay mẫu.pdf', 236], ['Bieu_mau_dinh_kem.zip', 3.2]];
  /* values the sample files get when "Dùng bộ tệp mẫu" fills them, by field key (two files leave Đơn vị ban hành to the user) */
  var SAMPLE_META = [{ loai_van_ban: 'Quy định', so_van_ban: '1205/2026/QĐ-TGĐ', don_vi_ban_hanh: 'Khối Ngân hàng bán lẻ', ngay_ban_hanh: '2026-07-15', ngay_hieu_luc: '2026-08-01', muc_do_bao_mat: 'Thường' },
    { loai_van_ban: 'Hướng dẫn', so_van_ban: '88/2026/HD-ĐG', don_vi_ban_hanh: 'Trung tâm Định giá', ngay_ban_hanh: '2026-06-02', ngay_hieu_luc: '2026-06-10', muc_do_bao_mat: 'Thường' },
    { loai_van_ban: 'Biểu mẫu', so_van_ban: 'BM-07', ngay_ban_hanh: '2026-05-20', ngay_hieu_luc: '2026-06-01', muc_do_bao_mat: 'Thường' },
    { loai_van_ban: 'Quy trình', so_van_ban: '342/2026/QT-VH', don_vi_ban_hanh: 'Khối Vận hành', ngay_ban_hanh: '2026-04-11', ngay_hieu_luc: '2026-05-01', muc_do_bao_mat: 'Hạn chế truy cập' },
    { loai_van_ban: 'Biểu mẫu', so_van_ban: 'BM-12', don_vi_ban_hanh: 'Khối Ngân hàng bán lẻ', ngay_ban_hanh: '2026-05-20', ngay_hieu_luc: '2026-06-01', muc_do_bao_mat: 'Thường' },
    { loai_van_ban: 'Tài liệu đào tạo', so_van_ban: 'ĐT-2026-03', don_vi_ban_hanh: 'Trung tâm Đào tạo', ngay_ban_hanh: '2026-03-01', ngay_hieu_luc: '2026-03-01', muc_do_bao_mat: 'Thường' }, {}, {}];

  /* ---------- state (kb-metadef.js keeps the store; documents: sub = uploaded, built = processed by Construction) ---------- */
  var MD = window.KBMD, MI = window.ECP_MI;
  function key(id) { return MD.key(id); }
  function read(id) { return MD.read(id); }
  function blank(kb) { return MD.blank(kb); }
  function load() { KEY = key(W.kb.id); S = read(W.kb.id) || blank(W.kb); S.docs.forEach(function (d) { if (d.st === 'up') d.st = 'done'; }); }
  function save() { dirty = true; MD.write(W.kb.id, S); if (W.resumeRuns) W.resumeRuns(); }   /* a job waiting for the ontology starts once it is valid */

  /* ---------- status of each activity, derived from the configuration itself ---------- */
  function full(t) { return t[0] && t[1] && t[2]; }
  function ontErr(o) {
    var part = o.triples.filter(function (t) { var f = t.filter(Boolean).length; return f && f < 3; });
    if (part.length) return 'Có ' + part.length + ' Triple chưa đủ Subject, Predicate và Object.';
    if (!o.triples.some(full)) return 'Cần ít nhất một Triple đầy đủ (Entity Type – Relationship Type – Entity Type).';
    return '';
  }
  function metaErr(meta) { return MD.metaErr(meta); }
  function subs(s) { return s.docs.filter(function (d) { return d.sub; }); }
  function staged(s) { return s.docs.filter(function (d) { return !d.sub; }); }
  function docsErr(s) {
    var st = staged(s).length;
    if (!subs(s).length) return st ? st + ' tài liệu đã chọn nhưng chưa tải lên.' : 'Chưa có tài liệu nào.';
    if (st) return st + ' tài liệu đã chọn nhưng chưa tải lên.';
    var bad = subs(s).filter(function (d) { return MD.missing(s.meta, d).length; });
    return bad.length ? bad.length + ' tài liệu thiếu metadata bắt buộc.' : '';
  }
  function errOf(s, k) { return k === 1 ? ontErr(s.ont) : k === 2 ? metaErr(s.meta) : docsErr(s); }
  function stat(s, k) {
    if (!s) return 'todo';
    if (!errOf(s, k)) return 'done';
    if (k === 1) return s.ont.mode || s.ont.ents.length || s.ont.triples.some(function (t) { return t.some(Boolean); }) ? 'prog' : 'todo';
    if (k === 2) return s.meta.length || s.visited[2] ? 'prog' : 'todo';
    return s.docs.length ? 'prog' : 'todo';
  }
  function doneN(s) { return [1, 2, 3].filter(function (k) { return stat(s, k) === 'done'; }).length; }
  function firstOpen(s) { for (var k = 1; k <= 3; k++) if (stat(s, k) !== 'done') return k; return 1; }
  /* ---------- ontology model: Entity / Relationship Types consolidated from the triples (+ standalone Entity Types) ---------- */
  function ent(o, n) { return o.ents.filter(function (e) { return e.n === n; })[0]; }
  function rel(o, n) { return o.rels.filter(function (e) { return e.n === n; })[0]; }
  function uses(o, n) { return o.triples.filter(function (t) { return t[0] === n || t[2] === n; }).length; }
  function sync(o) {
    o.triples.forEach(function (t) {
      [t[0], t[2]].forEach(function (n) { if (n && !ent(o, n)) o.ents.push({ n: n, props: [], solo: false }); });
      if (t[1] && !rel(o, t[1])) o.rels.push({ n: t[1], props: [] });
    });
    o.ents = o.ents.filter(function (e) { return e.solo || uses(o, e.n); });
    o.rels = o.rels.filter(function (r) { return o.triples.some(function (t) { return t[1] === r.n; }); });
  }
  function build(src) {
    var o = { mode: 'scratch', triples: clone(src.triples), ents: [], rels: [], from: null }; sync(o);
    o.ents.forEach(function (e) { e.props = clone((src.props || {})[e.n] || []); });
    o.rels.forEach(function (r) { r.props = clone((src.rprops || {})[r.n] || []); });
    return o;
  }
  function srcOnt(k) {
    var s = read(k.id); if (s && s.ont && s.ont.ents.length) return { ver: s.finished ? 'v1' : 'bản nháp', at: '', o: s.ont };
    if (k.created) return null;
    var f = SRC_ONT[k.id] || GENERIC; return { ver: f.ver, at: f.at, o: build(f) };
  }

  /* ---------- graph preview (SVG): circles = Entity Type, arrows = Relationship Type ---------- */
  function graph(o, w, h) {
    var n = o.ents.length; if (!n) return '<div class="sw-gempty muted text-sm">Đồ thị hiện khi có Entity Type.</div>';
    var cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2 - 46, pos = {};
    o.ents.forEach(function (e, i) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; pos[e.n] = n === 1 ? [cx, cy] : [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    var edges = o.triples.filter(function (t) { return t[0] && t[1] && t[2]; }).map(function (t) {
      var a = pos[t[0]], b = pos[t[2]]; if (!a || !b) return '';
      if (t[0] === t[2]) return '<path class="sw-ge" d="M' + (a[0] - 8) + ' ' + (a[1] - 16) + ' C' + (a[0] - 40) + ' ' + (a[1] - 70) + ' ' + (a[0] + 40) + ' ' + (a[1] - 70) + ' ' + (a[0] + 8) + ' ' + (a[1] - 16) + '" marker-end="url(#sw-ar)"/><text class="sw-gl" x="' + a[0] + '" y="' + (a[1] - 58) + '">' + esc(t[1]) + '</text>';
      var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L;
      return '<line class="sw-ge" x1="' + (a[0] + ux * 16) + '" y1="' + (a[1] + uy * 16) + '" x2="' + (b[0] - ux * 18) + '" y2="' + (b[1] - uy * 18) + '" marker-end="url(#sw-ar)"/><text class="sw-gl" x="' + ((a[0] + b[0]) / 2) + '" y="' + ((a[1] + b[1]) / 2 - 4) + '">' + esc(t[1]) + '</text>';
    }).join('');
    var nodes = o.ents.map(function (e, i) { var p = pos[e.n]; return '<g class="sw-gn' + (uses(o, e.n) ? '' : ' is-solo') + '"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="14" class="c' + (i % 6) + '"/><text x="' + p[0] + '" y="' + (p[1] + 30) + '">' + esc(e.n) + '</text></g>'; }).join('');
    return '<svg class="sw-graph" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Xem trước đồ thị ontology: ' + n + ' Entity Type, ' + o.rels.length + ' Relationship Type"><defs><marker id="sw-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" class="sw-gar"/></marker></defs>' + edges + nodes + '</svg>';
  }

  /* ---------- Step 1: Ontology ---------- */
  function sel1(o, kind, i, col, v) {
    var list = kind === 'ent' ? o.ents : o.rels, lab = kind === 'ent' ? 'Entity Type' : 'Relationship Type';
    if (editing && editing.i === i && editing.col === col) return '<span class="sw-newin"><input class="input input-sm" data-sw-newv placeholder="Tên ' + lab + ' mới" aria-label="Tên ' + lab + ' mới" maxlength="60"><button type="button" class="btn btn-primary btn-sm" data-sw-newok>Thêm</button><button type="button" class="icon-btn is-sm" data-sw-newx aria-label="Hủy">✕</button></span>';
    return '<select class="input input-sm' + (v ? '' : ' is-empty') + '" data-tri="' + i + '" data-col="' + col + '" aria-label="' + ['Subject', 'Predicate', 'Object'][col] + ' của triple ' + (i + 1) + '"><option value="">Chọn ' + lab + '…</option>' +
      list.map(function (e) { return '<option' + (e.n === v ? ' selected' : '') + '>' + esc(e.n) + '</option>'; }).join('') + '<option value="__new">＋ Tạo ' + lab + ' mới…</option></select>';
  }
  function triples(o) {
    var blankAll = o.triples.every(function (t) { return !t[0] && !t[1] && !t[2]; });
    return '<p class="muted text-sm sw-hint">Mỗi dòng là một Triple <b>Subject – Predicate – Object</b>: Entity Type nguồn, Relationship Type và Entity Type đích. Chọn loại có sẵn hoặc chọn "＋ Tạo … mới" ngay trong danh sách.</p>' +
      '<div class="table-scroll"><table class="table sw-tri"><thead><tr><th>#</th><th>Subject <span class="muted">· Entity Type nguồn</span></th><th>Predicate <span class="muted">· Relationship Type</span></th><th>Object <span class="muted">· Entity Type đích</span></th><th><span class="sr-only">Xóa</span></th></tr></thead><tbody>' +
      o.triples.map(function (t, i) { return '<tr><td class="muted tnum">' + (i + 1) + '</td><td>' + sel1(o, 'ent', i, 0, t[0]) + '</td><td>' + sel1(o, 'rel', i, 1, t[1]) + '</td><td>' + sel1(o, 'ent', i, 2, t[2]) + '</td><td><button type="button" class="icon-btn is-sm" data-sw-tdel="' + i + '" aria-label="Xóa triple ' + (i + 1) + '" title="Xóa triple">✕</button></td></tr>'; }).join('') +
      '</tbody></table></div><div class="sw-tbar"><button type="button" class="btn btn-secondary btn-sm" data-sw-tadd>+ Thêm Triple</button>' + (blankAll ? '<button type="button" class="btn btn-ghost btn-sm" data-sw-example>Điền ví dụ: tín dụng bán lẻ</button>' : '') +
      '<span class="grow"></span><span class="muted text-sm">Hợp nhất: <b>' + o.ents.length + '</b> Entity Type · <b>' + o.rels.length + '</b> Relationship Type</span></div>';
  }
  /* properties of one type, edited in place under it (a type and its properties go together) */
  function propRows(kind, x) {
    return '<table class="table sw-tbl sw-ptbl"><thead><tr><th>Thuộc tính</th><th>Kiểu dữ liệu</th><th>Bắt buộc</th><th><span class="sr-only">Xóa</span></th></tr></thead><tbody>' +
      (x.props.map(function (p, i) { return '<tr><td><input class="input input-sm" data-sw-pn="' + i + '" value="' + esc(p.n) + '" placeholder="Tên thuộc tính" aria-label="Tên thuộc tính của ' + esc(x.n) + '"></td><td><select class="input input-sm" data-sw-pt="' + i + '" aria-label="Kiểu dữ liệu">' + OTYPES.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === p.t ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></td><td><input type="checkbox" data-sw-pr="' + i + '"' + (p.req ? ' checked' : '') + ' aria-label="Bắt buộc"></td><td><button type="button" class="icon-btn is-sm" data-sw-pdel="' + i + '" aria-label="Xóa thuộc tính">✕</button></td></tr>'; }).join('') || '<tr><td colspan="4" class="muted text-sm">Chưa có thuộc tính.</td></tr>') +
      '</tbody></table><button type="button" class="kd-linkbtn sw-padd" data-sw-padd>+ Thêm thuộc tính</button>';
  }
  function entsTab(o) {
    return '<p class="muted text-sm sw-hint">Mỗi Entity Type cùng các thuộc tính của nó. Thêm Entity Type mới thì nhập luôn thuộc tính; xóa được khi không còn Triple dùng nó.</p>' +
      '<div class="sw-tcards">' + (o.ents.map(function (e) { var u = uses(o, e.n); return '<section class="sw-tcard" data-sw-own="ent" data-n="' + esc(e.n) + '"><div class="sw-tch"><b>' + esc(e.n) + '</b>' + (u ? '<span class="chip chip-info">' + u + ' Triple</span>' : '<span class="chip chip-neutral">Độc lập</span>') + '<span class="grow"></span>' + (u ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-sw-edel="' + esc(e.n) + '">Xóa</button>') + '</div>' + propRows('ent', e) + '</section>'; }).join('') || '<p class="muted">Chưa có Entity Type.</p>') + '</div>' +
      '<div class="sw-tbar sw-addtype"><input class="input input-sm" data-sw-solo placeholder="Tên Entity Type mới, VD: Đơn vị kinh doanh" aria-label="Tên Entity Type mới" maxlength="60"><button type="button" class="btn btn-secondary btn-sm" data-sw-soloadd>+ Thêm Entity Type</button></div>';
  }
  function relsTab(o) {
    var opt = function (v) { return '<option value="">' + v + '…</option>' + o.ents.map(function (e) { return '<option>' + esc(e.n) + '</option>'; }).join(''); };
    return '<p class="muted text-sm sw-hint">Mỗi Relationship Type cùng các cặp Subject → Object (Triple) và thuộc tính của nó.</p>' +
      '<div class="sw-tcards">' + (o.rels.map(function (r) { var ts = o.triples.filter(function (t) { return t[1] === r.n; }); return '<section class="sw-tcard" data-sw-own="rel" data-n="' + esc(r.n) + '"><div class="sw-tch"><b>' + esc(r.n) + '</b>' + ts.map(function (t) { return '<span class="sw-pair">' + esc(t[0] || '?') + ' → ' + esc(t[2] || '?') + '</span>'; }).join('') + '</div>' + propRows('rel', r) + '</section>'; }).join('') || '<p class="muted">Chưa có Relationship Type.</p>') + '</div>' +
      '<div class="sw-tbar sw-addtype"><select class="input input-sm" data-sw-rs aria-label="Subject">' + opt('Subject') + '</select><input class="input input-sm" data-sw-rn placeholder="Tên Relationship Type mới" aria-label="Tên Relationship Type mới" maxlength="60"><select class="input input-sm" data-sw-ro aria-label="Object">' + opt('Object') + '</select><button type="button" class="btn btn-secondary btn-sm" data-sw-reladd>+ Thêm Relationship Type</button></div>';
  }
  /* Đồ thị tab: the type graph, optionally only the types the instances of one document use (sample KBs have instance data) */
  var gDoc = '';
  function docTypes(d) {
    var K = window.ECP_V3KG; if (!K || !d || W.kb.created) return null;
    var g = K.published(W.kb.id).G, set = {};
    var cd = {}; K.CHUNKS.forEach(function (c) { cd[c.id] = c.doc; });
    g.nodes.forEach(function (n) { if ((n.ev || []).some(function (e) { return (cd[e] || e) === d; })) { var t = K.ONT.types[n.type]; set[t ? t.label : n.type] = 1; } });
    return set;
  }
  function graphTab(o, legend) {
    var K = window.ECP_V3KG, docs = K && !W.kb.created ? W.docs().filter(function (d) { return K.DOCN[d.id]; }) : [], set = docTypes(gDoc), go = o;
    if (set) { go = clone(o); go.ents = go.ents.filter(function (e) { return set[e.n]; }); go.triples = go.triples.filter(function (t) { return set[t[0]] && set[t[2]]; }); go.rels = go.rels.filter(function (r) { return go.triples.some(function (t) { return t[1] === r.n; }); }); }
    return '<div class="sw-gtool"><p class="muted text-sm sw-hint">Đồ thị theo type: mỗi nút là một Entity Type, mỗi mũi tên là một Relationship Type (theo Triple).</p><span class="grow"></span>' +
      (docs.length ? '<select class="input input-sm" data-sw-gdoc aria-label="Lọc theo tài liệu"><option value="">Tất cả tài liệu</option>' + docs.map(function (d) { return '<option value="' + d.id + '"' + (d.id === gDoc ? ' selected' : '') + '>' + esc(d.name) + '</option>'; }).join('') + '</select>' : '') + '</div>' +
      (set ? '<p class="muted text-xs">Các type có instance trích xuất từ tài liệu đã chọn: ' + go.ents.length + ' Entity Type · ' + go.rels.length + ' Relationship Type.</p>' : '') + graph(go, 960, 520) + legend;
  }
  function ontEditor(o) {
    var tabs = [['triples', 'Triple', o.triples.filter(function (t) { return t[0] && t[1] && t[2]; }).length], ['ents', 'Entity', o.ents.length], ['rels', 'Relationship', o.rels.length], ['graph', 'Đồ thị', '']];
    var legend = '<div class="sw-glegend muted text-xs"><span><i class="sw-dot"></i>Entity Type</span><span><i class="sw-dot is-solo"></i>Độc lập (chưa có quan hệ)</span><span>→ Relationship Type</span></div>';
    var body = sub === 'ents' ? entsTab(o) : sub === 'rels' ? relsTab(o) : sub === 'graph' ? graphTab(o, legend) : triples(o);
    return (o.from ? '<div class="banner banner-info sw-from"><span>Đã sao chép từ <b>' + esc(o.from.name) + '</b> (' + esc(o.from.ver) + ') lúc ' + esc(o.from.at) + '. Đây là bản độc lập của KB này: thay đổi ở KB nguồn không ảnh hưởng.</span></div>' : '') +
      '<div class="sw-ont' + (sub === 'graph' ? ' is-full' : '') + '"><div class="sw-ont-main"><nav class="qh-nav sw-tabs" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" data-sw-sub="' + t[0] + '" aria-selected="' + (t[0] === sub) + '">' + t[1] + (t[2] !== '' ? ' <span class="chip chip-neutral">' + t[2] + '</span>' : '') + '</button>'; }).join('') + '</nav><div class="sw-sub">' + body + '</div></div>' + (sub === 'graph' ? '' :
      '<aside class="card sw-gbox"><div class="sw-gh"><b>Xem trước đồ thị</b><span class="muted text-xs">' + o.ents.length + ' Entity Type · ' + o.rels.length + ' Relationship Type</span></div>' + graph(o, 340, 300) + legend + '</aside>') + '</div>';
  }
  function copyPane() {
    var others = KB.all().filter(function (k) { return k.id !== W.kb.id; });
    var list = others.filter(function (k) { return !srcQ || W.norm(k.name).indexOf(W.norm(srcQ)) !== -1; });
    var cur = others.filter(function (k) { return k.id === srcSel; })[0], so = cur && srcOnt(cur);
    return '<div class="sw-copy"><aside class="card sw-kbl"><input class="input input-sm" type="search" placeholder="Tìm Knowledge Base" aria-label="Tìm Knowledge Base nguồn" data-sw-kbq value="' + esc(srcQ) + '"><ul>' +
      (list.map(function (k) { var s = srcOnt(k); return '<li><button type="button" data-sw-src="' + esc(k.id) + '"' + (k.id === srcSel ? ' aria-current="true"' : '') + (s ? '' : ' disabled') + '><b>' + esc(k.name) + '</b><span class="muted text-xs">' + (s ? s.o.ents.length + ' Entity Type · ' + s.o.rels.length + ' Relationship Type' : 'Chưa có ontology') + '</span></button></li>'; }).join('') ||
        '<li class="muted text-sm sw-none">' + (others.length ? 'Không có KB khớp.' : 'Chưa có Knowledge Base khác trong hệ thống. Hãy tự xây dựng ontology.') + '</li>') + '</ul></aside>' +
      '<section class="card sw-prev">' + (so ? '<div class="sw-prevh"><div><h4>' + esc(cur.name) + '</h4><span class="muted text-sm">Ontology ' + esc(so.ver) + (so.at ? ' · cập nhật ' + esc(so.at) : '') + ' · ' + so.o.ents.length + ' Entity Type · ' + so.o.rels.length + ' Relationship Type</span></div><span class="grow"></span><button type="button" class="btn btn-primary btn-sm" data-sw-docopy>Sao chép ontology này</button></div>' +
        '<div class="sw-prevg"><div><h5>Entity Types &amp; Properties</h5><ul class="sw-plist">' + so.o.ents.map(function (e) { return '<li><b>' + esc(e.n) + '</b>' + (e.props.length ? '<span class="muted text-xs">' + e.props.map(function (p) { return esc(p.n) + ' (' + p.t + (p.req ? ', bắt buộc' : '') + ')'; }).join(' · ') + '</span>' : '') + '</li>'; }).join('') + '</ul>' +
        '<h5>Relationship Types</h5><ul class="sw-plist">' + so.o.triples.map(function (t) { var r = rel(so.o, t[1]); return '<li>' + esc(t[0]) + ' <b>—' + esc(t[1]) + '→</b> ' + esc(t[2]) + (r && r.props.length ? '<span class="muted text-xs">' + r.props.map(function (p) { return esc(p.n) + ' (' + p.t + ')'; }).join(' · ') + '</span>' : '') + '</li>'; }).join('') + '</ul></div>' +
        '<div>' + graph(so.o, 320, 280) + '</div></div><p class="muted text-xs">Bản sao là ontology độc lập của KB này: thay đổi sau đó ở KB nguồn không tự động áp dụng.</p>'
        : '<p class="muted sw-none">Chọn một Knowledge Base bên trái để xem Entity Type, Relationship Type và thuộc tính trước khi sao chép.</p>') + '</section></div>';
  }
  function step1(inTab) {
    var o = S.ont;
    return (inTab ? '' : '<div class="sw-intro"><h3>Thiết lập Ontology cho Knowledge Base</h3><p class="muted">Mỗi Knowledge Base có ontology riêng, do Owner tạo và quản lý. Không có thư viện preset dùng chung.</p></div>') +
      '<div class="sw-modes" role="radiogroup" aria-label="Cách khởi tạo ontology">' +
        '<button type="button" role="radio" class="sw-mode" data-sw-mode="scratch" aria-checked="' + (o.mode === 'scratch') + '"><span class="sw-radio" aria-hidden="true"></span><span class="sw-mico" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 8v8M8 12h8"/></svg></span><span class="grow"><b>Tự xây dựng Ontology</b><span class="muted text-sm">Bắt đầu từ mô hình trống. Tự định nghĩa Triple, Entity Type, Relationship Type và thuộc tính.</span></span><span class="chip chip-success">Đề xuất</span></button>' +
        '<button type="button" role="radio" class="sw-mode" data-sw-mode="copy" aria-checked="' + (o.mode === 'copy') + '"><span class="sw-radio" aria-hidden="true"></span><span class="sw-mico" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg></span><span class="grow"><b>Sao chép Ontology từ KB khác</b><span class="muted text-sm">Dùng ontology của một KB khác làm nền tảng, sau đó tùy chỉnh độc lập cho KB này.</span></span></button>' +
      '</div>' + (o.mode === 'scratch' ? ontEditor(o) : o.mode === 'copy' ? copyPane() : '');
  }

  /* ---------- Step 2: Metadata Definition (the same table as Quality › Metadata Definition and the Tạo KB popup) ---------- */
  function step2() {
    return '<div class="sw-intro"><h3>Định nghĩa metadata cho tài liệu</h3><p class="muted">Các trường dùng chung trong KB này: kiểu dữ liệu, bắt buộc hay tùy chọn. Khi tải tài liệu lên, mỗi tài liệu nhận giá trị cho các trường này.</p></div><div data-md-ed></div>';
  }

  /* ---------- Step 3 / upload dialog: Upload Documents ---------- */
  function kindOf(name) { var e = (name.split('.').pop() || '').toLowerCase(); return /^docx?$/.test(e) ? 'word' : /^pptx?$/.test(e) ? 'ppt' : /^(xlsx?|csv)$/.test(e) ? 'xls' : /^(png|jpe?g|tiff?)$/.test(e) ? 'img' : 'pdf'; }
  var KLAB = { pdf: 'PDF', word: 'DOC', ppt: 'PPT', img: 'IMG', xls: 'XLS' };
  function missing(d) { return MD.missing(S.meta, d); }
  function nowIso() { return new Date().toISOString().slice(0, 16); }
  var OK_EXT = /\.(pdf|docx?|pptx?|xlsx?|csv|png|jpe?g|tiff?)$/i;
  function fileErr(f) {
    if (!OK_EXT.test(f.name)) return 'Định dạng .' + (f.name.split('.').pop() || '').toLowerCase() + ' không được hỗ trợ. Chỉ nhận PDF, Word, PowerPoint, Excel, ảnh scan.';
    if (f.size > 200) return 'Tệp ' + Math.round(f.size) + ' MB vượt quá giới hạn 200 MB.';
    if (S.docs.some(function (d) { return d.name === f.name; })) return 'Trùng tên với một tài liệu đã có trong KB.';
    return '';
  }
  function addFiles(list) {
    list.forEach(function (f, i) {
      var id = 'u' + Date.now().toString(36) + i, meta = f.meta || {}, src = {}, er = fileErr(f);
      Object.keys(meta).forEach(function (k) { src[k] = 'user'; });
      S.docs.push({ id: id, name: f.name, kind: kindOf(f.name), size: f.size, st: er ? 'err' : 'up', err: er, pct: 0, meta: meta, src: src, ai: {}, sub: false, at: nowIso() });
    });
    S.visited[3] = true; save(); RR(); tick();
  }
  function tick() {
    clearTimeout(timer);
    var up = S.docs.filter(function (d) { return d.st === 'up'; }); if (!up.length) return;
    up.forEach(function (d) { d.pct = Math.min(100, d.pct + 20 + Math.random() * 25); if (d.pct >= 100) d.st = 'done'; });
    if (!up.some(function (d) { return d.st === 'up'; })) { save(); return RR(); }
    var b = H && H.querySelector('[data-sw-docs]'); if (b) { b.innerHTML = docRows(); bulk(); }
    timer = setTimeout(tick, 300);
  }
  function size(mb) { return mb >= 1 ? mb.toFixed(1) + ' MB' : Math.max(1, Math.round(mb * 1024)) + ' KB'; }
  /* the upload dialog lists the files chosen but not uploaded yet (or, from Sources › Sửa metadata, the documents asked for) */
  function shown() { return solo ? S.docs.filter(function (d) { return solo === 'meta' ? metaIds.indexOf(d.id) !== -1 : !d.sub; }) : S.docs; }
  function docRows() {
    return shown().map(function (d) {
      var miss = d.err ? [] : missing(d), bad = d.err || (d.bad && miss.length);
      return '<tr class="' + (sel[d.id] ? 'selected ' : '') + (bad ? 'is-bad' : '') + '"><td><input type="checkbox" data-sw-ck="' + d.id + '"' + (sel[d.id] ? ' checked' : '') + ' aria-label="Chọn ' + esc(d.name) + '"></td>' +
        '<td><span class="sw-dname"><span class="file-ico sm ft-' + d.kind + '">' + KLAB[d.kind] + '</span><b>' + esc(d.name) + '</b></span>' +
          (d.err ? '<span class="sw-derr" role="alert">' + esc(d.err) + '</span>' : d.bad && miss.length ? '<span class="sw-derr" role="alert">Chưa tải lên được: thiếu metadata bắt buộc.</span>' : '') + '</td><td class="tnum nowrap">' + size(d.size) + '</td>' +
        '<td class="sw-dmeta">' + (miss.length ? '<span class="chip chip-error" title="Thiếu: ' + esc(miss.map(function (m) { return m.n; }).join(', ')) + '">Thiếu ' + miss.length + ' trường bắt buộc</span><span class="muted text-xs sw-dmiss">' + esc(miss.map(function (m) { return m.n; }).join(', ')) + '</span>' : '') + '</td>' +
        '<td class="nowrap">' + (bad ? '<span class="chip chip-error">Lỗi</span>' : d.st === 'up' ? '<span class="sw-prog"><i style="width:' + Math.round(d.pct) + '%"></i></span><span class="muted text-xs tnum">' + Math.round(d.pct) + '%</span>' : d.sub ? '<span class="chip chip-success">Đã tải lên</span>' : '<span class="chip chip-neutral">Chờ tải lên</span>') + '</td>' +
        '<td class="nowrap">' + (d.err ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-sw-dmeta="' + d.id + '">Metadata</button>') + '<button type="button" class="btn btn-ghost btn-sm" data-sw-rm="' + d.id + '">Xóa</button></td></tr>';
    }).join('') || '<tr><td colspan="6" class="muted sw-none">' + (solo || !S.docs.length ? 'Chưa chọn tệp nào. Kéo thả tệp vào khung trên hoặc bấm "Chọn tệp".' : '') + '</td></tr>';
  }
  function panelHtml() {
    if (!panel) return '';
    var many = panel.ids.length > 1, d = many ? null : S.docs.filter(function (x) { return x.id === panel.ids[0]; })[0];
    if (!many && !d) { panel = null; return ''; }
    return '<aside class="card sw-panel" aria-label="Metadata tài liệu"><div class="sw-ph"><b>' + (many ? 'Gán metadata chung cho ' + panel.ids.length + ' tài liệu' : 'Metadata · ' + esc(d.name)) + '</b><button type="button" class="icon-btn is-sm" data-sw-pclose aria-label="Đóng">✕</button></div>' +
      (S.meta.length ? '<p class="muted text-xs">' + (many ? 'Chỉ trường có giá trị được áp dụng; trường để trống giữ nguyên giá trị hiện có của từng tài liệu.' : 'Trường bắt buộc (*) phải có giá trị; trường tùy chọn có thể để trống. Trường có giá trị của KB được kế thừa nếu tài liệu không nhập giá trị riêng.') + '</p>' +
        '<div class="sw-pgrid">' + S.meta.map(function (f, i) {
          return '<div class="field" data-pv="' + esc(f.key) + '"><label for="sw-pv' + i + '">' + esc(f.n) + (f.req ? ' <span class="kf-req">*</span>' : '') + ' <span class="muted text-xs">' + esc(MD.TYPES[f.t]) + '</span></label>' + MD.control(f, many ? '' : d.meta[f.key], 'sw-pv' + i) +
            (MD.blank_(f.kbv) ? '' : '<span class="field-hint">Kế thừa từ KB: ' + esc(MI.text(MD.cat(f), f.kbv)) + '</span>') + '</div>';
        }).join('') + '</div>' +
        '<div class="sw-pfoot"><button type="button" class="btn btn-secondary btn-sm" data-sw-pclose>Hủy</button><button type="button" class="btn btn-primary btn-sm" data-sw-papply>' + (many ? 'Áp dụng cho ' + panel.ids.length + ' tài liệu' : 'Lưu metadata') + '</button></div>'
        : '<p class="muted text-sm">KB chưa có trường metadata. Định nghĩa ở Quality › Metadata Definition (hoặc bước 2 của wizard).</p>') + '</aside>';
  }
  function applyPanel(root) {
    var many = panel.ids.length > 1, vals = {}, bad = false;
    Array.prototype.forEach.call(root.querySelectorAll('[data-pv]'), function (x) {
      var k = x.getAttribute('data-pv'), f = S.meta.filter(function (m) { return m.key === k; })[0], w = x.querySelector('[data-mi]'), v = w ? MI.read(w) : '';
      var e = MD.blank_(v) ? '' : MI.check(MD.cat(f), v); if (w) MI.showErr(w, e); if (e) bad = true; vals[k] = v;
    });
    if (bad) return false;
    S.docs.forEach(function (d) {
      if (panel.ids.indexOf(d.id) === -1) return;
      Object.keys(vals).forEach(function (k) {
        if (!MD.blank_(vals[k])) { d.meta[k] = vals[k]; d.src[k] = 'user'; if (d.ai) delete d.ai[k]; }   /* a value typed by a user always wins over AI */
        else if (!many) { delete d.meta[k]; delete d.src[k]; }
      });
      d.bad = d.bad && !!missing(d).length;
    });
    W.toast(many ? 'Đã gán metadata chung cho ' + panel.ids.length + ' tài liệu.' : 'Đã lưu metadata tài liệu.');
    return true;
  }
  function bulk() {
    var n = Object.keys(sel).filter(function (k) { return sel[k]; }).length, b = H && H.querySelector('[data-sw-bulk]'); if (!b) return;
    b.hidden = !n; b.querySelector('[data-sw-bn]').textContent = 'Đã chọn ' + n + ' tài liệu';
  }
  function step3() {
    var all = shown().length && shown().every(function (d) { return sel[d.id]; }), inh = S.meta.filter(function (f) { return !MD.blank_(f.kbv); }), st = staged(S).filter(function (d) { return d.st === 'done' && !d.err; }).length;
    return (solo === 'meta' ? '' : (solo ? '' : '<div class="sw-intro"><h3>Tải tài liệu lên</h3><p class="muted">Chọn một hoặc nhiều tệp, gán metadata chung hoặc cho từng tài liệu, rồi bấm Tải lên. Tải lên xong, hệ thống tự tạo job Construction để xử lý.</p></div>') +
      '<div class="sw-drop" data-sw-drop tabindex="0" role="button" aria-label="Kéo thả tệp vào đây hoặc chọn tệp"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg><b>Kéo thả tệp vào đây</b><span class="muted text-sm">PDF, Word, PowerPoint, Excel, ảnh scan · nhiều tệp cùng lúc · tối đa 200 MB mỗi tệp</span>' +
        '<span class="sw-dropbtns"><button type="button" class="btn btn-secondary btn-sm" data-sw-pick>Chọn tệp</button><button type="button" class="btn btn-ghost btn-sm" data-sw-samples>Dùng bộ tệp mẫu (8 tệp)</button></span><input type="file" multiple hidden data-sw-file accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.tif,.tiff"></div>' +
      '<p class="muted text-sm sw-inh">Tài liệu dùng ' + S.meta.length + ' trường metadata của KB (' + S.meta.filter(function (m) { return m.req; }).length + ' bắt buộc, chỉ trường bắt buộc phải có giá trị).' + (inh.length ? ' Kế thừa tự động từ KB: ' + inh.map(function (f) { return '<span class="chip chip-neutral">' + esc(f.n) + ' = ' + esc(MI.text(MD.cat(f), f.kbv)) + '</span>'; }).join(' ') : '') + '</p>') +
      '<div class="sw-bulk" data-sw-bulk hidden><b data-sw-bn></b><button type="button" class="btn btn-primary btn-sm" data-sw-bmeta>Gán metadata chung</button><button type="button" class="btn btn-ghost btn-sm" data-sw-bclear>Bỏ chọn</button></div>' +
      '<div class="sw-up">' + panelHtml() + '<div class="table-scroll"><table class="table sw-docs"><thead><tr><th><input type="checkbox" data-sw-ckall aria-label="Chọn tất cả"' + (all ? ' checked' : '') + '></th><th>Tên tài liệu</th><th>Dung lượng</th><th>Metadata</th><th>Trạng thái</th><th><span class="sr-only">Hành động</span></th></tr></thead><tbody data-sw-docs>' + docRows() + '</tbody></table></div></div>' +
      (!solo && st ? '<div class="sw-subbar"><span><b>' + st + ' tài liệu chờ tải lên.</b> <span class="muted">Tải lên sẽ tự tạo job Construction để xử lý.</span></span><button type="button" class="btn btn-primary btn-sm" data-sw-submit>Tải lên ' + st + ' tài liệu</button></div>' : '');
  }
  /* Tải lên: required metadata checked, then the documents are uploaded and a Construction job starts on its own */
  function submit() {
    if (S.docs.some(function (d) { return !d.sub && d.st === 'up'; })) return 'Đợi các tệp tải lên xong.';
    var list = S.docs.filter(function (d) { return !d.sub; });
    if (!list.length) return 'Chưa chọn tệp nào để tải lên.';
    list.forEach(function (d) { d.bad = !d.err && !!missing(d).length; });
    var ef = list.filter(function (d) { return d.err; }).length, bad = list.filter(function (d) { return d.bad; }).length, m = [];
    if (ef) m.push(ef + ' tệp lỗi: xóa tệp lỗi rồi tải lại tệp đúng.');
    if (bad) m.push(bad + ' tài liệu thiếu metadata bắt buộc: bấm "Metadata", hoặc chọn nhiều tài liệu rồi "Gán metadata chung". Trường tùy chọn có thể để trống.');
    if (m.length) { RR(); return 'Chưa tải lên được (dòng tô đỏ). ' + m.join(' '); }
    var at = nowIso(); list.forEach(function (d) { d.sub = true; d.at = at; d.built = false; }); save();
    var job = W.startRun ? W.startRun(list.map(function (d) { return d.name; }), list.map(function (d) { return d.id; })) : null;
    KB.addLog(W.kb.id, { k: 'doc', t: 'Tải lên ' + list.length + ' tài liệu', d: 'Kèm metadata tài liệu' + (job ? ' · tự tạo job Construction #' + job : '') });
    flash('Đã tải lên ' + list.length + ' tài liệu. Job Construction' + (job ? ' #' + job : '') + (ontErr(S.ont) ? ' chờ ontology hợp lệ: job tự chạy khi bạn hoàn tất Quality › Ontology.' : ' đang xử lý, theo dõi ở tab Construction.'));
    return '';
  }
  function flash(m) { try { sessionStorage.setItem('ecp-v3-flash', m); } catch (e) {} }
  /* ---------- dialog: the optional wizard (3 steps) or, with solo, the upload dialog of Sources ---------- */
  function stepper() {
    return '<ol class="sw-steps">' + STEPS.map(function (s) {
      var st = stat(S, s[0]), cur = s[0] === step;
      return '<li class="is-' + st + (cur ? ' is-cur' : '') + '"><button type="button" data-sw-go="' + s[0] + '"' + (cur ? ' aria-current="step"' : '') + '><span class="sw-num" aria-hidden="true">' + (st === 'done' && !cur ? '✓' : s[0]) + '</span><span class="sw-sl"><b>' + s[1] + '</b><span class="muted text-xs">' + STAT[st][0] + '</span></span></button></li>';
    }).join('') + '</ol>';
  }
  function focusNew(root) { var nv = root.querySelector('[data-sw-newv]'); if (nv) nv.focus(); }
  function render() {
    if (!dlg) return;
    var b = dlg.querySelector('[data-sw-body]'), top = b.scrollTop;
    if (solo) {
      b.innerHTML = step3(); b.scrollTop = top; bulk();
      var ok = dlg.querySelector('[data-sw-submit]'), n = staged(S).filter(function (d) { return !d.err; }).length;
      if (ok) { ok.textContent = n ? 'Tải lên ' + n + ' tài liệu' : 'Tải lên'; ok.disabled = !n; }
      return;
    }
    dlg.querySelector('[data-sw-stepper]').innerHTML = stepper();
    b.innerHTML = step === 1 ? step1() : step === 2 ? step2() : step3();
    b.scrollTop = top;
    dlg.querySelector('[data-sw-back]').hidden = step === 1;
    dlg.querySelector('[data-sw-skip]').hidden = step === 3;
    dlg.querySelector('[data-sw-next]').textContent = step === 3 ? 'Hoàn tất thiết lập' : 'Tiếp tục →';
    if (step === 3) bulk();
    if (step === 2) MD.editor(b.querySelector('[data-md-ed]'), S.meta, function () { S.visited[2] = true; save(); err(''); });   /* same inline table as the KB popup */
    focusNew(dlg);
  }
  function err(m) { var e = H && H.querySelector('[data-sw-err]'); if (!e) return; e.textContent = m || ''; e.hidden = !m; }
  function valid(k) {
    if (k === 1) {
      var o = S.ont; if (!o.mode && !o.ents.length) return 'Chọn cách khởi tạo ontology: tự xây dựng hoặc sao chép từ KB khác.';
      if (o.mode === 'copy' && !o.ents.length) return 'Chọn một Knowledge Base và bấm "Sao chép ontology này", hoặc chọn Tự xây dựng Ontology.';
      return ontErr(o);
    }
    if (k === 2) return S.meta.length ? metaErr(S.meta) : 'Thêm ít nhất một trường metadata, hoặc bấm "Dùng bộ trường gợi ý".';
    return staged(S).length ? submit() : subs(S).length ? docsErr(S) : 'Tải lên ít nhất một tài liệu.';
  }
  function go(k) { step = k; S.visited[k] = true; editing = null; panel = null; save(); err(''); render(); dlg.querySelector('[data-sw-body]').scrollTop = 0; }
  function next() {
    var e = valid(step); if (e) { if (step === 3) render(); err(e + (step < 3 ? ' Bạn cũng có thể "Bỏ qua bước này" và quay lại sau.' : '')); return; }
    if (step === 1) S.ont.triples = S.ont.triples.filter(function (t) { return t[0] || t[1] || t[2]; }).concat(S.ont.triples.some(function (t) { return t[0] || t[1] || t[2]; }) ? [] : [['', '', '']]);
    save();
    if (step < 3) return go(step + 1);
    /* the last step finishes only when all three activities are complete (some may have been skipped) */
    var left = STEPS.filter(function (x) { return stat(S, x[0]) !== 'done'; });
    if (left.length) { render(); return err('Chưa thể hoàn tất: ' + left.map(function (x) { return x[1]; }).join(', ') + ' chưa xong. Bấm vào bước đó trên thanh tiến trình để hoàn tất, hoặc "Lưu & thoát" để làm sau.'); }
    finish();
  }
  function skip() { W.toast('Đã bỏ qua ' + STEPS[step - 1][1] + '. Có thể quay lại bước này bất cứ lúc nào.'); go(step + 1); }
  function finish() {
    var o = S.ont; S.finished = true; S.finAt = nowIso(); save();
    KB.save(W.kb.id, { ontology: 'kb', meta: MD.pairs(S.meta) });
    KB.addLog(W.kb.id, { k: 'kb', t: 'Hoàn tất thiết lập ban đầu', d: 'Ontology ' + o.ents.length + ' Entity Type, ' + o.rels.length + ' Relationship Type · ' + S.meta.length + ' trường metadata · ' + subs(S).length + ' tài liệu' });
    try { sessionStorage.removeItem('ecp-v3-flash'); } catch (e) {}
    dlg.close();
    location.href = 'kb-workspace.html?kb=' + encodeURIComponent(W.kb.id) + '&tab=overview&setupdone=1';
  }
  function mkDlg(head, foot, cls) {
    if (dlg) dlg.remove();
    dlg = document.createElement('dialog'); H = dlg; RR = render; RS = function () {}; dirty = false;
    dlg.className = 'q-dialog sw-dlg' + (cls ? ' ' + cls : ''); dlg.setAttribute('aria-labelledby', 'sw-t'); dlg.setAttribute('data-i18n-skip', '');
    dlg.innerHTML = '<div class="sw-head"><div class="grow">' + head + '</div><button type="button" class="icon-btn" data-sw-exit aria-label="Lưu và đóng">✕</button></div>' +
      (solo ? '' : '<div data-sw-stepper></div>') + '<div class="sw-body" data-sw-body></div><div class="sw-foot"><p class="sw-err" role="alert" data-sw-err hidden></p><span class="grow"></span>' + foot + '</div>';
    document.body.appendChild(dlg);
    if (!solo) bindOnt(dlg, function () { err(''); render(); });
    bindEdit(dlg); bindNav();
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); exit(); });
    render(); dlg.showModal(); tick();
  }
  function open(k) {
    W = window.KBWS; load(); solo = false;
    step = k || firstOpen(S); S.visited[step] = true; save(); sel = {}; panel = null; editing = null;
    mkDlg('<h2 id="sw-t">Thiết lập ban đầu</h2><span class="muted text-sm">' + esc(W.kb.name) + ' · 3 bước, có thể bỏ qua và quay lại · tự động lưu</span>',
      '<button type="button" class="btn btn-ghost" data-sw-exit>Lưu &amp; thoát</button><button type="button" class="btn btn-secondary" data-sw-back>← Quay lại</button><button type="button" class="btn btn-secondary" data-sw-skip>Bỏ qua bước này</button><button type="button" class="btn btn-primary" data-sw-next></button>');
  }
  /* Tải tài liệu lên (Sources / header) for a KB created here: pick files, assign metadata, Tải lên → Construction job.
     ids: Sources › Sửa metadata of these documents (common metadata for several). */
  function upload(ids) {
    W = window.KBWS; load(); sel = {}; editing = null; step = 3;
    solo = ids && ids.length ? 'meta' : true; metaIds = ids || [];
    panel = solo === 'meta' ? { ids: ids } : null;
    if (solo === 'meta') return mkDlg('<h2 id="sw-t">' + (ids.length > 1 ? 'Sửa metadata cho ' + ids.length + ' tài liệu' : 'Sửa metadata tài liệu') + '</h2><span class="muted text-sm">' + esc(W.kb.name) + ' · giá trị bạn nhập luôn được ưu tiên hơn gợi ý của AI</span>',
      '<button type="button" class="btn btn-primary" data-sw-exit>Xong</button>', 'sw-solo');
    mkDlg('<h2 id="sw-t">Tải tài liệu lên</h2><span class="muted text-sm">' + esc(W.kb.name) + ' · gán metadata chung hoặc từng tài liệu; tải lên xong hệ thống tự chạy Construction</span>',
      '<button type="button" class="btn btn-secondary" data-sw-cancel>Hủy</button><button type="button" class="btn btn-primary" data-sw-submit>Tải lên</button>', 'sw-solo');
  }
  function close() { clearTimeout(timer); dlg.close(); dlg.remove(); dlg = null; H = null; }
  function exit() {
    save(); var was = solo, chg = dirty; close(); solo = false;
    if (was) { if (was === true && staged(S).length) W.toast('Đã giữ ' + staged(S).length + ' tệp đã chọn. Mở lại "Tải tài liệu lên" để tải lên.'); if (chg && was === 'meta') location.reload(); return; }
    W.toast('Đã lưu tiến độ thiết lập. Tiếp tục bất cứ lúc nào từ phần Thiết lập ban đầu ở Overview.');
    if (W.tab === 'overview' && W.refreshOverview) W.refreshOverview(); else if (chg) location.reload();
  }

  /* ontology editor events: shared by the wizard and Quality › Ontology (root = where the editor is) */
  function bindOnt(root, rerender) {
    function o() { return S.ont; }
    function commitNew() {
      var v = (root.querySelector('[data-sw-newv]') || {}).value; v = (v || '').trim(); if (!editing) return;
      if (v) { var t = o().triples[editing.i]; t[editing.col] = v; sync(o()); save(); }
      editing = null; rerender();
    }
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      var a = function (k) { return b.hasAttribute(k); }, O = o();
      if (a('data-sw-mode')) { O.mode = b.getAttribute('data-sw-mode'); if (O.mode === 'scratch') sub = 'triples'; save(); return rerender(); }
      if (a('data-sw-sub')) { sub = b.getAttribute('data-sw-sub'); editing = null; return rerender(); }
      if (a('data-sw-tadd')) { O.triples.push(['', '', '']); save(); return rerender(); }
      if (a('data-sw-tdel')) { O.triples.splice(+b.getAttribute('data-sw-tdel'), 1); if (!O.triples.length) O.triples.push(['', '', '']); sync(O); save(); return rerender(); }
      if (a('data-sw-example')) { var x = build(EXAMPLE); O.triples = x.triples; O.ents = x.ents; O.rels = x.rels; save(); return rerender(); }
      if (a('data-sw-newok')) return commitNew();
      if (a('data-sw-newx')) { editing = null; return rerender(); }
      if (a('data-sw-soloadd')) { var inp = root.querySelector('[data-sw-solo]'), n = inp.value.trim(); if (!n) return inp.focus(); if (ent(O, n)) { W.toast('Đã có Entity Type "' + n + '".'); return; } O.ents.push({ n: n, props: [P('', 'string')], solo: true }); save(); rerender(); return focusProp(root, 'ent', n); }
      if (a('data-sw-reladd')) {
        var rs = root.querySelector('[data-sw-rs]').value, rn = root.querySelector('[data-sw-rn]').value.trim(), ro = root.querySelector('[data-sw-ro]').value;
        if (!rs || !rn || !ro) { W.toast('Chọn Subject, nhập tên Relationship Type và chọn Object.'); return; }
        if (O.triples.some(function (t) { return t[0] === rs && t[1] === rn && t[2] === ro; })) { W.toast('Đã có Triple này.'); return; }
        var fresh = !rel(O, rn); O.triples = O.triples.filter(function (t) { return t[0] || t[1] || t[2]; }); O.triples.push([rs, rn, ro]); sync(O); if (fresh) rel(O, rn).props.push(P('', 'string'));
        save(); rerender(); return fresh ? focusProp(root, 'rel', rn) : undefined;
      }
      if (a('data-sw-edel')) { var en = b.getAttribute('data-sw-edel'); O.ents = O.ents.filter(function (x) { return x.n !== en; }); save(); return rerender(); }
      if (a('data-sw-padd')) { var ow = owner(b); if (ow) { ow.x.props.push(P('', 'string')); save(); rerender(); focusProp(root, ow.k, ow.x.n); } return; }
      if (a('data-sw-pdel')) { var ow2 = owner(b); if (ow2) { ow2.x.props.splice(+b.getAttribute('data-sw-pdel'), 1); save(); rerender(); } return; }
      if (a('data-sw-src')) { srcSel = b.getAttribute('data-sw-src'); return rerender(); }
      if (a('data-sw-docopy')) {
        var k2 = KB.get(srcSel), so = k2 && srcOnt(k2); if (!so) return;
        var c = clone(so.o); c.mode = 'scratch'; c.from = { id: k2.id, name: k2.name, ver: so.ver, at: new Intl.DateTimeFormat('vi', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date()) };
        S.ont = c; sub = 'triples'; save(); W.toast('Đã sao chép ontology từ "' + k2.name + '": ' + c.ents.length + ' Entity Type, ' + c.rels.length + ' Relationship Type.'); return rerender();
      }
    });
    root.addEventListener('change', function (e) {
      var t = e.target, O = o();
      if (t.hasAttribute('data-tri')) {
        var i = +t.getAttribute('data-tri'), col = +t.getAttribute('data-col');
        if (t.value === '__new') { editing = { i: i, col: col }; return rerender(); }
        O.triples[i][col] = t.value; sync(O); save(); return rerender();
      }
      if (t.hasAttribute('data-sw-gdoc')) { gDoc = t.value; return rerender(); }
      var ow = owner(t); if (!ow) return; var it = ow.x;
      if (t.hasAttribute('data-sw-pt')) { it.props[+t.getAttribute('data-sw-pt')].t = t.value; save(); }
      if (t.hasAttribute('data-sw-pr')) { it.props[+t.getAttribute('data-sw-pr')].req = t.checked; save(); }
    });
    root.addEventListener('input', function (e) {
      var t = e.target, ow = t.hasAttribute('data-sw-pn') && owner(t);
      if (ow) { ow.x.props[+t.getAttribute('data-sw-pn')].n = t.value; save(); }
      if (t.hasAttribute('data-sw-kbq')) { srcQ = t.value; var pos = t.selectionStart; rerender(); var q = root.querySelector('[data-sw-kbq]'); if (q) { q.focus(); q.setSelectionRange(pos, pos); } }
    });
    root.addEventListener('keydown', function (e) {
      if (e.target.hasAttribute('data-sw-newv')) { if (e.key === 'Enter') { e.preventDefault(); commitNew(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); editing = null; rerender(); } }
      if (e.target.hasAttribute('data-sw-solo') && e.key === 'Enter') { e.preventDefault(); root.querySelector('[data-sw-soloadd]').click(); }
    });
  }
  function owner(el) { var c = el.closest('[data-sw-own]'); if (!c) return null; var k = c.getAttribute('data-sw-own'), x = (k === 'ent' ? ent : rel)(S.ont, c.getAttribute('data-n')); return x ? { k: k, x: x } : null; }
  function focusProp(root, k, n) { var c = Array.prototype.filter.call(root.querySelectorAll('[data-sw-own="' + k + '"]'), function (x) { return x.getAttribute('data-n') === n; })[0]; if (!c) return; c.scrollIntoView({ block: 'nearest' }); var ins = c.querySelectorAll('[data-sw-pn]'); if (ins.length) ins[ins.length - 1].focus(); }

  function bindNav() {
    dlg.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var a = function (k) { return b.hasAttribute(k); };
      if (a('data-sw-exit')) return exit();
      if (a('data-sw-next')) return next();
      if (a('data-sw-back')) return go(step - 1);
      if (a('data-sw-skip')) return skip();
      if (a('data-sw-go')) return go(+b.getAttribute('data-sw-go'));
      if (a('data-sw-cancel')) { S.docs = S.docs.filter(function (d) { return d.sub; }); save(); close(); solo = false; return; }
      if (a('data-sw-submit')) {
        var e2 = submit(); if (e2) { render(); return err(e2); }
        if (solo) { close(); solo = false; location.reload(); return; }
        render(); W.toast('Đã tải lên. Job Construction đang xử lý tài liệu.');
      }
    });
  }
  /* Upload Documents events: shared by the wizard and the upload dialog */
  function bindEdit(root) {
    if (root.__swe) return; root.__swe = 1;
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      var a = function (k) { return b.hasAttribute(k); };
      if (a('data-sw-pick')) return root.querySelector('[data-sw-file]').click();
      if (a('data-sw-samples')) return addFiles(SAMPLE_FILES.map(function (f, i) { return { name: f[0], size: f[1], meta: clone(SAMPLE_META[i]) }; }));
      if (a('data-sw-rm')) { var id = b.getAttribute('data-sw-rm'); S.docs = S.docs.filter(function (d) { return d.id !== id; }); delete sel[id]; if (panel) panel.ids = panel.ids.filter(function (x) { return x !== id; }); if (panel && !panel.ids.length) panel = null; save(); W.toast('Đã xóa tài liệu.'); return RR(); }
      if (a('data-sw-dmeta')) { panel = { ids: [b.getAttribute('data-sw-dmeta')] }; return RR(); }
      if (a('data-sw-bmeta')) { panel = { ids: Object.keys(sel).filter(function (k) { return sel[k]; }) }; return RR(); }
      if (a('data-sw-bclear')) { sel = {}; return RR(); }
      if (a('data-sw-pclose')) { panel = null; return RR(); }
      if (a('data-sw-papply')) { if (!applyPanel(root)) return; panel = solo === 'meta' ? null : null; save(); err(''); return RR(); }
    });
    root.addEventListener('change', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-sw-file')) { var fl = Array.prototype.map.call(t.files, function (f) { return { name: f.name, size: f.size / 1048576, file: f }; }); t.value = ''; return addFiles(fl); }
      if (t.hasAttribute('data-sw-ck')) { sel[t.getAttribute('data-sw-ck')] = t.checked; t.closest('tr').classList.toggle('selected', t.checked); return bulk(); }
      if (t.hasAttribute('data-sw-ckall')) { shown().forEach(function (d) { sel[d.id] = t.checked; }); return RR(); }
    });
    /* drag and drop */
    root.addEventListener('dragover', function (e) { var z = e.target.closest && e.target.closest('[data-sw-drop]'); if (z) { e.preventDefault(); z.classList.add('is-over'); } });
    root.addEventListener('dragleave', function (e) { var z = e.target.closest && e.target.closest('[data-sw-drop]'); if (z) z.classList.remove('is-over'); });
    root.addEventListener('drop', function (e) {
      var z = e.target.closest && e.target.closest('[data-sw-drop]'); if (!z) return; e.preventDefault(); z.classList.remove('is-over');
      addFiles(Array.prototype.map.call(e.dataTransfer.files || [], function (f) { return { name: f.name, size: f.size / 1048576, file: f }; }));
    });
    root.addEventListener('keydown', function (e) { if (e.target.hasAttribute && e.target.hasAttribute('data-sw-drop') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); root.querySelector('[data-sw-file]').click(); } });
  }
  /* ---------- KB Overview: Thiết lập ban đầu (status from the configuration, any order; can be dismissed) ---------- */
  var DESC = { 1: 'Định nghĩa Entity Type, Relationship Type và Triple: Construction trích xuất tri thức theo ontology này.',
    2: 'Các trường metadata dùng chung cho tài liệu của KB: kiểu dữ liệu, bắt buộc hay tùy chọn.',
    3: 'Tải tài liệu nguồn và gán metadata. Tải lên xong hệ thống tự chạy Construction.' };
  function where(kb, k) { var q = 'kb-workspace.html?kb=' + encodeURIComponent(kb.id); return q + (k === 1 ? '&tab=quality&qv=ontology' : k === 2 ? '&tab=quality&qv=meta' : '&tab=sources'); }
  function checklist(kb) {
    if (!kb.created) return '';
    var s = read(kb.id) || blank(kb); if (s.dismissed) return '';
    var n = doneN(s), o = s.ont, sd = subs(s), miss = sd.filter(function (d) { return MD.missing(s.meta, d).length; }).length;
    var info = { 1: o.ents.length ? o.ents.length + ' Entity Type · ' + o.rels.length + ' Relationship Type · ' + o.triples.filter(full).length + ' Triple' + (o.from ? ' · sao chép từ ' + esc(o.from.name) : '') : 'Chưa có Entity Type',
      2: s.meta.length ? s.meta.length + ' trường · ' + s.meta.filter(function (m) { return m.req; }).length + ' bắt buộc' : 'Chưa có trường',
      3: sd.length ? sd.length + ' tài liệu' + (miss ? ' · ' + miss + ' thiếu metadata bắt buộc' : ' · đủ metadata bắt buộc') : 'Chưa có tài liệu' };
    var items = STEPS.map(function (x) {
      var st = stat(s, x[0]), e = st === 'prog' ? errOf(s, x[0]) : '';
      return '<li class="is-' + st + '"><span class="sw-num" aria-hidden="true">' + (st === 'done' ? '✓' : x[0]) + '</span><span class="grow sw-ci"><b>' + x[1] + '</b><span class="muted text-sm">' + DESC[x[0]] + '</span>' +
        '<span class="text-xs sw-cinfo">' + info[x[0]] + (e ? ' · <span class="sw-cwarn">' + esc(e) + '</span>' : '') + '</span></span><span class="chip ' + STAT[st][1] + '">' + STAT[st][0] + '</span>' +
        '<a class="btn ' + (st === 'done' ? 'btn-ghost' : 'btn-secondary') + ' btn-sm" href="' + where(kb, x[0]) + '">' + (st === 'done' ? 'Xem' : st === 'prog' ? 'Tiếp tục' : 'Thiết lập ngay') + '</a></li>';
    }).join('');
    if (n === 3) return '<details class="card sw-check is-done"' + (Q0.get('setupdone') ? ' open' : '') + '><summary><span class="chip chip-success">✓ 3/3</span><b>Thiết lập ban đầu đã hoàn tất</b><span class="muted text-sm">' + info[1] + ' · ' + info[2] + ' · ' + info[3] + '</span><span class="grow"></span><span class="link text-sm">Chi tiết</span></summary><ol class="sw-clist">' + items + '</ol></details>';
    var started = n || [1, 2, 3].some(function (k) { return stat(s, k) === 'prog'; });
    return '<section class="card sw-check"><div class="sw-chead"><div class="grow"><h2>Thiết lập ban đầu</h2><span class="muted text-sm">Hoàn tất 3 hoạt động để KB sẵn sàng. Làm theo thứ tự bất kỳ, trực tiếp ở từng tab hoặc theo wizard; tiến độ được lưu tự động.</span></div>' +
      '<div class="sw-cprog"><b class="tnum">' + n + '/3</b><span class="muted text-xs">hoàn tất</span></div><button type="button" class="btn btn-ghost" data-sw-dismiss title="Ẩn phần Thiết lập ban đầu. Vẫn cấu hình được ở Quality và Sources.">Tôi đã biết cách thiết lập</button><button type="button" class="btn btn-primary" data-sw-open="' + firstOpen(s) + '">' + (started ? 'Tiếp tục thiết lập' : 'Bắt đầu thiết lập') + '</button></div>' +
      '<div class="sw-cbar" role="progressbar" aria-valuemin="0" aria-valuemax="3" aria-valuenow="' + n + '" aria-label="Tiến độ thiết lập"><i style="width:' + (n / 3 * 100) + '%"></i></div><ol class="sw-clist">' + items + '</ol></section>';
  }
  function dismiss() {
    W = window.KBWS; load(); S.dismissed = true; save();
    KB.addLog(W.kb.id, { k: 'kb', t: 'Ẩn Thiết lập ban đầu', d: 'Owner tự cấu hình Ontology, Metadata Definition và tài liệu' });
    if (W.refreshOverview) W.refreshOverview();
    W.toast('Đã ẩn phần Thiết lập ban đầu. Ontology và Metadata Definition ở tab Quality, tài liệu ở Sources.');
  }
  function doneDialog() {
    var s = read(W.kb.id); if (!s) return;
    var d = document.createElement('dialog'); d.className = 'q-dialog sw-done'; d.setAttribute('data-i18n-skip', '');
    d.innerHTML = '<div class="sw-dico" aria-hidden="true">✓</div><h2>Đã hoàn tất thiết lập ban đầu</h2><p class="qd-body">' + esc(W.kb.name) + ' đã có đủ ontology, metadata definition và tài liệu nguồn.</p>' +
      '<ul class="sw-sum"><li><b>Ontology</b><span>' + s.ont.ents.length + ' Entity Type · ' + s.ont.rels.length + ' Relationship Type · ' + s.ont.triples.filter(full).length + ' Triple</span></li><li><b>Metadata Definition</b><span>' + s.meta.length + ' trường · ' + s.meta.filter(function (m) { return m.req; }).length + ' bắt buộc</span></li><li><b>Upload Documents</b><span>' + subs(s).length + ' tài liệu, đủ metadata bắt buộc</span></li></ul>' +
      '<p class="muted text-sm">Construction đang xử lý tài liệu vừa tải lên (theo dõi ở tab Construction); xong sẽ có gợi ý metadata từ AI để duyệt ở Sources. Ontology và Metadata Definition chỉnh tiếp ở tab Quality.</p><div class="qd-foot"><button type="button" class="btn btn-primary" data-x>Đóng</button></div>';
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); }); d.querySelector('[data-x]').addEventListener('click', function () { d.close(); }); d.showModal();
  }

  /* ---------- Quality › Ontology for a KB created here: its own ontology, edited directly ---------- */
  function ontologyTab(pane) {
    W = window.KBWS; load(); H = pane; solo = false;
    if (!W.kb.created && !S.ont.ents.length) { var so = srcOnt(W.kb); if (so) { S.ont = clone(so.o); S.ont.mode = 'scratch'; } }   /* sample KBs: their ontology, editable here */
    if (!S.ont.mode && S.ont.ents.length) S.ont.mode = 'scratch';
    function rr() {
      var st = stat(S, 1), e = st === 'prog' ? (valid(1) || ontErr(S.ont)) : '';
      pane.innerHTML = '<div class="sw-tabhead"><div class="grow"><h2>Ontology</h2><p class="muted text-sm">Ontology riêng của Knowledge Base, do Owner tạo và quản lý. Thay đổi được lưu tự động và áp dụng cho lần chạy Construction tiếp theo.</p></div>' +
        '<span class="chip ' + STAT[st][1] + '">' + STAT[st][0] + '</span>' + '</div>' + (e ? '<p class="sw-tabwarn text-sm" role="status">' + esc(e) + '</p>' : '') + '<div class="card sw-qont">' + step1(true) + '</div>';
      focusNew(pane);
    }
    RR = rr; RS = function () {};
    bindOnt(pane, rr); rr();
  }

  /* ---------- Quality › Metadata Definition ---------- */
  function metadataPanel(box) {
    W = window.KBWS; load(); H = box; solo = false;
    function rr() {
      box.innerHTML = '<div class="sw-tabhead"><div class="grow"><h2>Metadata Definition</h2><p class="muted text-sm">Các trường metadata dùng chung cho tài liệu của Knowledge Base, cùng bảng với popup Tạo / Chỉnh sửa KB. Thay đổi được lưu tự động.</p></div>' +
        '<button type="button" class="btn btn-primary btn-sm" data-md-add>+ Thêm trường</button></div><div class="card sw-qont sw-mcard" data-md-ed></div>';
      /* same inline table as the Tạo / Chỉnh sửa Knowledge Base popup; saved on each change */
      var ed = MD.editor(box.querySelector('[data-md-ed]'), S.meta, function (k) {
        save(); KB.save(W.kb.id, { meta: MD.pairs(S.meta) });
        if (k !== 'input') ed.validate();
      }, { headAdd: true });
      box.querySelector('[data-md-add]').addEventListener('click', function () { ed.add(); });
      ed.validate();
    }
    RR = rr; RS = function () {};
    rr();
  }

  /* ---------- Construction finished: documents built, AI suggests metadata for the empty fields ---------- */
  function finishRun(kbId, ids) {
    var s = read(kbId); if (!s) return 0;
    var docs = s.docs.filter(function (d) { return !ids || ids.indexOf(d.id) !== -1; });
    docs.forEach(function (d) { d.built = true; });
    var n = MD.suggest(s.meta, docs); MD.write(kbId, s); return n;
  }

  var Q0 = new URLSearchParams(location.search);   /* read before kb-ws.js tidies the URL */
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-sw-dismiss]')) { e.preventDefault(); return dismiss(); }
    var b = e.target.closest('[data-sw-open]'); if (!b || (dlg && dlg.contains(b))) return; e.preventDefault(); open(+b.getAttribute('data-sw-open'));
  });
  document.addEventListener('DOMContentLoaded', function () {
    if (!window.KBWS || !window.KBWS.kb) return;
    W = window.KBWS;
    var q = Q0;
    if (q.get('mock') === 'reset') try { localStorage.removeItem(key(W.kb.id)); } catch (e) {}
    if (q.get('setup') || q.get('setupdone')) try { history.replaceState(null, '', 'kb-workspace.html?kb=' + encodeURIComponent(W.kb.id) + '&tab=' + W.tab); } catch (e) {}
    if (q.get('setup') && W.kb.created) setTimeout(function () { open(+q.get('step') || 0); }, 50);
    if (q.get('setupdone')) setTimeout(doneDialog, 50);
    var f = null; try { f = sessionStorage.getItem('ecp-v3-flash'); sessionStorage.removeItem('ecp-v3-flash'); } catch (e) {}
    if (f) setTimeout(function () { W.toast(f); }, 60);
  });
  window.KBSetup = { open: open, upload: upload, checklist: checklist, metadataPanel: metadataPanel, ontologyTab: ontologyTab, state: read, finishRun: finishRun, ontReady: function (id) { var s = read(id); return !s || !ontErr(s.ont); }, kindOf: kindOf };
})();
