/* KB workspace (v3) · Initial setup of a KB created here: guided, never forced.
   Three activities, each also configurable directly in the workspace, in any order:
   1. Ontology (tab Ontology: Triple builder, from scratch or copied from another KB) · 2. Metadata Definition (Settings ›
   Metadata Definition) · 3. Upload Documents (Sources, upload dialog with document metadata).
   Their status is derived from the actual configuration (not from wizard clicks), shown in the Setup Checklist on Overview.
   The optional wizard walks the same 3 steps (skip, go back, exit and resume any time). No Construction step: Construction
   runs only when the Owner starts it from its tab. Everything is saved on every change (localStorage ecp-v3-setup-<kb>). */
(function () {
  var KB = window.ECP_KB, W, S, KEY, dlg = null, solo = false, dirty = false, H = null, RR = function () {}, RS = function () {}, step = 1, sub = 'triples', propSel = { ent: '', rel: '' }, editing = null, files = {}, sel = {}, panel = null, srcSel = '', srcQ = '', timer = null;
  var TYPES = [['string', 'String'], ['number', 'Number'], ['date', 'Date'], ['boolean', 'Boolean'], ['enum', 'Enum']];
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
  var META0 = [{ n: 'Loại văn bản', t: 'enum', req: true, vals: ['Quy định', 'Hướng dẫn', 'Quy trình', 'Biểu mẫu', 'Tài liệu đào tạo'] }, { n: 'Đơn vị ban hành', t: 'string', req: true, vals: [] },
    { n: 'Ngày hiệu lực', t: 'date', req: false, vals: [] }, { n: 'Mức độ bảo mật', t: 'enum', req: true, vals: ['Công khai', 'Nội bộ', 'Mật'] }];
  var SAMPLE_FILES = [['QĐ-TD-08-2026 Quy định cho vay tiêu dùng có TSBĐ.pdf', 2.4], ['Hướng dẫn định giá tài sản bảo đảm là bất động sản.docx', 1.6], ['Biểu lãi suất cho vay KHCN tháng 12-2026.xlsx', 0.4],
    ['Quy trình giải ngân khoản vay mua nhà.pdf', 3.1], ['Mẫu hợp đồng thế chấp quyền sử dụng đất.docx', 0.9], ['Đào tạo - Sản phẩm vay mua nhà 2026.pptx', 5.8]];
  /* metadata the sample files get when "Dùng bộ tệp mẫu" fills them (Đơn vị ban hành left to the user on two files) */
  var SAMPLE_META = [{ 'Loại văn bản': 'Quy định', 'Đơn vị ban hành': 'Khối Ngân hàng bán lẻ', 'Ngày hiệu lực': '2026-08-01', 'Mức độ bảo mật': 'Nội bộ' },
    { 'Loại văn bản': 'Hướng dẫn', 'Đơn vị ban hành': 'Trung tâm Định giá', 'Mức độ bảo mật': 'Nội bộ' }, { 'Loại văn bản': 'Biểu mẫu', 'Ngày hiệu lực': '2026-12-01', 'Mức độ bảo mật': 'Công khai' },
    { 'Loại văn bản': 'Quy trình', 'Đơn vị ban hành': 'Khối Vận hành', 'Mức độ bảo mật': 'Nội bộ' }, { 'Loại văn bản': 'Biểu mẫu', 'Mức độ bảo mật': 'Nội bộ' }, { 'Loại văn bản': 'Tài liệu đào tạo', 'Đơn vị ban hành': 'Trung tâm Đào tạo', 'Mức độ bảo mật': 'Nội bộ' }];

  /* ---------- state ---------- */
  function key(id) { return 'ecp-v3-setup-' + id; }
  function read(id) { try { return JSON.parse(localStorage.getItem(key(id)) || 'null'); } catch (e) { return null; } }
  /* a new KB starts with nothing; the sample KBs (not created here) already have the suggested metadata fields */
  function blank(kb) { return { ont: { mode: '', triples: [['', '', '']], ents: [], rels: [], from: null }, meta: kb && !kb.created ? clone(META0) : [], docs: [], visited: {}, finished: false }; }
  function load() { KEY = key(W.kb.id); S = read(W.kb.id) || blank(W.kb); S.docs.forEach(function (d) { if (d.st === 'up') d.st = 'done'; }); }
  function save() { dirty = true; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------- status of each activity, derived from the configuration itself ---------- */
  function full(t) { return t[0] && t[1] && t[2]; }
  function ontErr(o) {
    var part = o.triples.filter(function (t) { var f = t.filter(Boolean).length; return f && f < 3; });
    if (part.length) return 'Có ' + part.length + ' Triple chưa đủ Subject, Predicate và Object.';
    if (!o.triples.some(full)) return 'Cần ít nhất một Triple đầy đủ (Entity Type – Relationship Type – Entity Type).';
    var bp = o.ents.concat(o.rels).filter(function (x) { return x.props.some(function (p) { return !p.n.trim(); }); });
    if (bp.length) return 'Thuộc tính chưa có tên ở: ' + bp.map(function (x) { return x.n; }).join(', ') + '.';
    return '';
  }
  function metaErr(meta) {
    if (!meta.length) return 'Chưa có trường metadata nào.';
    var seen = {};
    for (var i = 0; i < meta.length; i++) {
      var m = meta[i], n = m.n.trim().toLowerCase();
      if (!n) return 'Dòng ' + (i + 1) + ' chưa có tên trường.';
      if (seen[n]) return 'Trường "' + m.n + '" bị trùng.'; seen[n] = 1;
      if (m.t === 'enum' && !m.vals.length) return 'Trường Enum "' + m.n + '" cần ít nhất một giá trị cho phép.';
    }
    return '';
  }
  function missingIn(meta, d) { return meta.filter(function (m) { return m.req && !String(d.meta[m.n] == null ? '' : d.meta[m.n]).trim(); }); }
  function docsErr(s) {
    if (!s.docs.length) return 'Chưa có tài liệu nào.';
    if (s.docs.some(function (d) { return d.st === 'up'; })) return 'Đợi các tệp tải lên xong.';
    var bad = s.docs.filter(function (d) { return missingIn(s.meta, d).length; });
    if (bad.length) return bad.length + ' tài liệu thiếu metadata bắt buộc.';
    return '';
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
  function entsTab(o) {
    return '<p class="muted text-sm sw-hint">Entity Type được hợp nhất từ các Triple. Có thể thêm Entity Type độc lập chưa dùng trong quan hệ nào; xóa được khi không còn Triple dùng nó.</p>' +
      '<table class="table sw-tbl"><thead><tr><th>Entity Type</th><th>Nguồn</th><th>Dùng trong Triple</th><th>Thuộc tính</th><th><span class="sr-only">Hành động</span></th></tr></thead><tbody>' +
      (o.ents.map(function (e) { var u = uses(o, e.n); return '<tr><td><b>' + esc(e.n) + '</b></td><td>' + (u ? '<span class="chip chip-info">Từ Triple</span>' : '<span class="chip chip-neutral">Độc lập</span>') + '</td><td class="tnum">' + u + '</td><td><button type="button" class="kd-linkbtn" data-sw-props="ent" data-n="' + esc(e.n) + '">' + e.props.length + ' thuộc tính</button></td><td class="nowrap">' + (u ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-sw-edel="' + esc(e.n) + '">Xóa</button>') + '</td></tr>'; }).join('') || '<tr><td colspan="5" class="muted">Chưa có Entity Type.</td></tr>') +
      '</tbody></table><div class="sw-tbar"><input class="input input-sm" data-sw-solo placeholder="VD: Đơn vị kinh doanh" aria-label="Tên Entity Type độc lập" maxlength="60"><button type="button" class="btn btn-secondary btn-sm" data-sw-soloadd>+ Thêm Entity Type độc lập</button></div>';
  }
  function relsTab(o) {
    return '<p class="muted text-sm sw-hint">Relationship Type được định nghĩa qua Triple. Thêm hoặc bỏ cặp Subject → Object ở tab Triple.</p>' +
      '<table class="table sw-tbl"><thead><tr><th>Relationship Type</th><th>Subject → Object</th><th>Số Triple</th><th>Thuộc tính</th></tr></thead><tbody>' +
      (o.rels.map(function (r) { var ts = o.triples.filter(function (t) { return t[1] === r.n; }); return '<tr><td><b>' + esc(r.n) + '</b></td><td>' + ts.map(function (t) { return '<span class="sw-pair">' + esc(t[0] || '?') + ' → ' + esc(t[2] || '?') + '</span>'; }).join('') + '</td><td class="tnum">' + ts.length + '</td><td><button type="button" class="kd-linkbtn" data-sw-props="rel" data-n="' + esc(r.n) + '">' + r.props.length + ' thuộc tính</button></td></tr>'; }).join('') || '<tr><td colspan="4" class="muted">Chưa có Relationship Type. Thêm Triple để tạo.</td></tr>') + '</tbody></table>';
  }
  function propsTab(o, kind) {
    var list = kind === 'ent' ? o.ents : o.rels, cur = list.filter(function (x) { return x.n === propSel[kind]; })[0] || list[0];
    if (!cur) return '<p class="muted sw-hint">Chưa có ' + (kind === 'ent' ? 'Entity Type' : 'Relationship Type') + '.</p>';
    propSel[kind] = cur.n;
    return '<div class="sw-pills" role="tablist">' + list.map(function (x) { return '<button type="button" role="tab" aria-selected="' + (x === cur) + '" data-sw-psel="' + kind + '" data-n="' + esc(x.n) + '">' + esc(x.n) + ' <span class="muted">' + x.props.length + '</span></button>'; }).join('') + '</div>' +
      '<table class="table sw-tbl"><thead><tr><th>Thuộc tính của <b>' + esc(cur.n) + '</b></th><th>Kiểu dữ liệu</th><th>Bắt buộc</th><th><span class="sr-only">Xóa</span></th></tr></thead><tbody>' +
      (cur.props.map(function (p, i) { return '<tr><td><input class="input input-sm" data-sw-pn="' + i + '" value="' + esc(p.n) + '" placeholder="Tên thuộc tính" aria-label="Tên thuộc tính"></td><td><select class="input input-sm" data-sw-pt="' + i + '" aria-label="Kiểu dữ liệu">' + TYPES.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === p.t ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></td><td><input type="checkbox" data-sw-pr="' + i + '"' + (p.req ? ' checked' : '') + ' aria-label="Bắt buộc"></td><td><button type="button" class="icon-btn is-sm" data-sw-pdel="' + i + '" aria-label="Xóa thuộc tính">✕</button></td></tr>'; }).join('') || '<tr><td colspan="4" class="muted">Chưa có thuộc tính.</td></tr>') +
      '</tbody></table><div class="sw-tbar"><button type="button" class="btn btn-secondary btn-sm" data-sw-padd="' + kind + '">+ Thêm thuộc tính</button></div>';
  }
  function ontEditor(o) {
    var tabs = [['triples', 'Triple', o.triples.filter(function (t) { return t[0] && t[1] && t[2]; }).length], ['ents', 'Entity Types', o.ents.length], ['rels', 'Relationship Types', o.rels.length], ['eprops', 'Entity Properties', ''], ['rprops', 'Relationship Properties', '']];
    var body = sub === 'ents' ? entsTab(o) : sub === 'rels' ? relsTab(o) : sub === 'eprops' ? propsTab(o, 'ent') : sub === 'rprops' ? propsTab(o, 'rel') : triples(o);
    return (o.from ? '<div class="banner banner-info sw-from"><span>Đã sao chép từ <b>' + esc(o.from.name) + '</b> (' + esc(o.from.ver) + ') lúc ' + esc(o.from.at) + '. Đây là bản độc lập của KB này: thay đổi ở KB nguồn không ảnh hưởng.</span></div>' : '') +
      '<div class="sw-ont"><div class="sw-ont-main"><nav class="qh-nav sw-tabs" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" data-sw-sub="' + t[0] + '" aria-selected="' + (t[0] === sub) + '">' + t[1] + (t[2] !== '' ? ' <span class="chip chip-neutral">' + t[2] + '</span>' : '') + '</button>'; }).join('') + '</nav><div class="sw-sub">' + body + '</div></div>' +
      '<aside class="card sw-gbox"><div class="sw-gh"><b>Xem trước đồ thị</b><span class="muted text-xs">' + o.ents.length + ' Entity Type · ' + o.rels.length + ' Relationship Type</span></div>' + graph(o, 340, 300) +
      '<div class="sw-glegend muted text-xs"><span><i class="sw-dot"></i>Entity Type</span><span><i class="sw-dot is-solo"></i>Độc lập (chưa có quan hệ)</span><span>→ Relationship Type</span></div></aside></div>';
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

  /* ---------- Step 2: Metadata Definition ---------- */
  function step2() {
    return '<div class="sw-intro"><h3>Định nghĩa metadata cho tài liệu</h3><p class="muted">Các trường dùng chung trong KB này. Khi tải tài liệu lên, mỗi tài liệu nhận giá trị cho các trường này.</p></div>' + metaCmp() + metaTable();
  }
  function metaCmp(inTab) {
    var kbm = W.kb.meta || [];
    return '<div class="sw-cmp"><div><b>Metadata Definition</b> ' + (inTab ? '<span class="chip chip-info">màn này</span>' : '<span class="chip chip-info">bước này</span>') + '<p class="muted text-sm">Cấu trúc trường: tên, kiểu dữ liệu, bắt buộc, giá trị cho phép. Dùng chung trong KB khi gán metadata cho tài liệu.</p></div>' +
      '<div><b>Metadata Value</b><p class="muted text-sm">Giá trị cụ thể của KB hoặc của từng tài liệu. ' + (kbm.length ? 'Giá trị của KB này (nhập lúc tạo KB): ' + kbm.map(function (r) { return '<span class="chip chip-neutral">' + esc(r[0]) + ' = ' + esc(String(r[1])) + '</span>'; }).join(' ') : 'KB này chưa có giá trị metadata (nhập ở popup Tạo KB).') + '</p></div></div>';
  }
  function metaTable() {
    return '<div class="table-scroll"><table class="table sw-meta"><thead><tr><th>Tên trường</th><th>Kiểu dữ liệu</th><th>Bắt buộc</th><th>Giá trị cho phép</th><th><span class="sr-only">Hành động</span></th></tr></thead><tbody>' +
      (S.meta.map(function (m, i) {
        return '<tr data-mi="' + i + '"><td><input class="input input-sm" data-mn="' + i + '" value="' + esc(m.n) + '" placeholder="VD: Đơn vị ban hành" aria-label="Tên trường" maxlength="60"></td>' +
          '<td><select class="input input-sm" data-mt="' + i + '" aria-label="Kiểu dữ liệu">' + TYPES.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === m.t ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></td>' +
          '<td><label class="sw-req"><input type="checkbox" data-mr="' + i + '"' + (m.req ? ' checked' : '') + '> ' + (m.req ? 'Bắt buộc' : 'Tùy chọn') + '</label></td>' +
          '<td>' + (m.t === 'enum' ? '<input class="input input-sm" data-mv="' + i + '" value="' + esc(m.vals.join(', ')) + '" placeholder="Giá trị, cách nhau bởi dấu phẩy" aria-label="Giá trị cho phép">' : '<span class="muted text-sm">Không áp dụng (chỉ cho Enum)</span>') + '</td>' +
          '<td><button type="button" class="btn btn-ghost btn-sm" data-mdel="' + i + '">Xóa</button></td></tr>';
      }).join('') || '<tr><td colspan="5" class="sw-none"><b>Chưa có trường metadata.</b> <span class="muted">Thêm từng trường, hoặc bắt đầu từ bộ trường gợi ý (Loại văn bản, Đơn vị ban hành, Ngày hiệu lực, Mức độ bảo mật) rồi chỉnh lại.</span></td></tr>') +
      '</tbody></table></div><div class="sw-tbar"><button type="button" class="btn btn-secondary btn-sm" data-madd>+ Thêm trường</button>' + (S.meta.length ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-msuggest>Dùng bộ trường gợi ý</button>') + '<span class="grow"></span><span class="muted text-sm">' + S.meta.length + ' trường · ' + S.meta.filter(function (m) { return m.req; }).length + ' bắt buộc</span></div>';
  }

  /* ---------- Step 3: Upload Documents ---------- */
  function kindOf(name) { var e = (name.split('.').pop() || '').toLowerCase(); return /^docx?$/.test(e) ? 'word' : /^pptx?$/.test(e) ? 'ppt' : /^(xlsx?|csv)$/.test(e) ? 'xls' : /^(png|jpe?g|tiff?)$/.test(e) ? 'img' : 'pdf'; }
  var KLAB = { pdf: 'PDF', word: 'DOC', ppt: 'PPT', img: 'IMG', xls: 'XLS' };
  function inherit() { var m = {}; (W.kb.meta || []).forEach(function (r) { if (S.meta.some(function (d) { return d.n.toLowerCase() === String(r[0]).toLowerCase(); })) m[S.meta.filter(function (d) { return d.n.toLowerCase() === String(r[0]).toLowerCase(); })[0].n] = String(r[1]); }); return m; }
  function missing(d) { return missingIn(S.meta, d); }
  function addFiles(list) {
    var inh = inherit();
    list.forEach(function (f, i) {
      var id = 'u' + Date.now().toString(36) + i, meta = Object.assign({}, inh, f.meta || {});
      S.docs.push({ id: id, name: f.name, kind: kindOf(f.name), size: f.size, st: 'up', pct: 0, meta: meta, at: new Date().toISOString().slice(0, 16) });
      if (f.file) files[id] = f.file;
    });
    S.visited[3] = true; save(); RR(); tick();
  }
  function tick() {
    clearTimeout(timer);
    var up = S.docs.filter(function (d) { return d.st === 'up'; }); if (!up.length) return;
    up.forEach(function (d) { d.pct = Math.min(100, d.pct + 20 + Math.random() * 25); if (d.pct >= 100) d.st = 'done'; });
    if (!up.some(function (d) { return d.st === 'up'; })) save();
    var b = H && H.querySelector('[data-sw-docs]'); if (b) { b.innerHTML = docRows(); bulk(); }
    timer = setTimeout(tick, 300);
  }
  function size(mb) { return mb >= 1 ? mb.toFixed(1) + ' MB' : Math.max(1, Math.round(mb * 1024)) + ' KB'; }
  function docRows() {
    return S.docs.map(function (d) {
      var miss = missing(d), set = S.meta.filter(function (m) { return String(d.meta[m.n] || '').trim(); });
      return '<tr class="' + (sel[d.id] ? 'selected ' : '') + (d.bad && miss.length ? 'is-bad' : '') + '"><td><input type="checkbox" data-sw-ck="' + d.id + '"' + (sel[d.id] ? ' checked' : '') + ' aria-label="Chọn ' + esc(d.name) + '"></td>' +
        '<td><span class="sw-dname"><span class="file-ico sm ft-' + d.kind + '">' + KLAB[d.kind] + '</span><b>' + esc(d.name) + '</b></span></td><td>' + (d.name.split('.').pop() || '').toUpperCase() + '</td><td class="tnum nowrap">' + size(d.size) + '</td>' +
        '<td class="sw-dmeta">' + set.slice(0, 3).map(function (m) { return '<span class="chip chip-neutral">' + esc(m.n) + ': ' + esc(fmtV(m, d.meta[m.n])) + '</span>'; }).join('') + (set.length > 3 ? '<span class="chip chip-neutral">+' + (set.length - 3) + '</span>' : '') +
          (miss.length ? '<span class="chip chip-error" title="' + esc(miss.map(function (m) { return m.n; }).join(', ')) + '">Thiếu ' + miss.length + ' trường bắt buộc</span>' : S.meta.length ? '<span class="chip chip-success">Đủ metadata bắt buộc</span>' : '') + '</td>' +
        '<td class="nowrap">' + (d.st === 'up' ? '<span class="sw-prog"><i style="width:' + Math.round(d.pct) + '%"></i></span><span class="muted text-xs tnum">' + Math.round(d.pct) + '%</span>' : '<span class="chip chip-success">Đã tải lên</span>') + '</td>' +
        '<td class="nowrap"><button type="button" class="btn btn-ghost btn-sm" data-sw-dmeta="' + d.id + '">Metadata</button><button type="button" class="btn btn-ghost btn-sm" data-sw-view="' + d.id + '">Xem</button><button type="button" class="btn btn-ghost btn-sm" data-sw-rm="' + d.id + '">Xóa</button></td></tr>';
    }).join('') || '<tr><td colspan="7" class="muted sw-none">Chưa có tài liệu. Kéo thả tệp vào khung trên hoặc bấm "Chọn tệp".</td></tr>';
  }
  function fmtV(m, v) { if (m.t === 'date' && v) { var p = String(v).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : v; } return v; }
  function ctl(m, v, id) {
    v = v == null ? '' : v;
    if (m.t === 'enum' || m.t === 'boolean') return '<select class="input input-sm" id="' + id + '" data-pv="' + esc(m.n) + '"><option value="">' + (panel && panel.ids.length > 1 ? '(giữ nguyên)' : 'Chọn…') + '</option>' + (m.t === 'boolean' ? ['Có', 'Không'] : m.vals).map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>';
    return '<input class="input input-sm" id="' + id + '" data-pv="' + esc(m.n) + '" type="' + (m.t === 'number' ? 'number' : m.t === 'date' ? 'date' : 'text') + '" value="' + esc(v) + '"' + (panel && panel.ids.length > 1 ? ' placeholder="(giữ nguyên)"' : '') + '>';
  }
  function panelHtml() {
    if (!panel) return '';
    var many = panel.ids.length > 1, d = many ? null : S.docs.filter(function (x) { return x.id === panel.ids[0]; })[0];
    if (!many && !d) { panel = null; return ''; }
    return '<aside class="card sw-panel" aria-label="Metadata tài liệu"><div class="sw-ph"><b>' + (many ? 'Gán metadata chung cho ' + panel.ids.length + ' tài liệu' : 'Metadata · ' + esc(d.name)) + '</b><button type="button" class="icon-btn is-sm" data-sw-pclose aria-label="Đóng">✕</button></div>' +
      (S.meta.length ? '<p class="muted text-xs">' + (many ? 'Chỉ trường có giá trị được áp dụng; trường để trống giữ nguyên giá trị hiện có của từng tài liệu.' : 'Trường theo Metadata Definition của KB (bước 2). Trường trùng tên với metadata của KB được điền sẵn giá trị kế thừa.') + '</p>' +
        '<div class="sw-pgrid">' + S.meta.map(function (m, i) { return '<div class="field"><label for="sw-pv' + i + '">' + esc(m.n) + (m.req ? ' <span class="kf-req">*</span>' : '') + ' <span class="muted text-xs">' + m.t + '</span></label>' + ctl(m, many ? '' : d.meta[m.n], 'sw-pv' + i) + '</div>'; }).join('') + '</div>' +
        '<div class="sw-pfoot"><button type="button" class="btn btn-secondary btn-sm" data-sw-pclose>Hủy</button><button type="button" class="btn btn-primary btn-sm" data-sw-papply>' + (many ? 'Áp dụng cho ' + panel.ids.length + ' tài liệu' : 'Lưu metadata') + '</button></div>'
        : '<p class="muted text-sm">KB chưa có trường metadata. Định nghĩa ở Settings › Metadata Definition (hoặc bước 2 của wizard).</p>') + '</aside>';
  }
  function bulk() {
    var n = Object.keys(sel).filter(function (k) { return sel[k]; }).length, b = H && H.querySelector('[data-sw-bulk]'); if (!b) return;
    b.hidden = !n; b.querySelector('[data-sw-bn]').textContent = 'Đã chọn ' + n + ' tài liệu';
  }
  function step3() {
    var inh = inherit(), all = S.docs.length && S.docs.every(function (d) { return sel[d.id]; });
    return '<div class="sw-intro"><h3>Tải tài liệu lên</h3><p class="muted">Tải một hoặc nhiều tệp và gán metadata cho từng tài liệu. Tài liệu chưa được xử lý: Construction chạy riêng ở tab Construction khi bạn sẵn sàng.</p></div>' +
      '<div class="sw-drop" data-sw-drop tabindex="0" role="button" aria-label="Kéo thả tệp vào đây hoặc chọn tệp"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg><b>Kéo thả tệp vào đây</b><span class="muted text-sm">PDF, Word, PowerPoint, Excel, ảnh scan · nhiều tệp cùng lúc · tối đa 200 MB mỗi tệp</span>' +
        '<span class="sw-dropbtns"><button type="button" class="btn btn-secondary btn-sm" data-sw-pick>Chọn tệp</button><button type="button" class="btn btn-ghost btn-sm" data-sw-samples>Dùng bộ tệp mẫu (6 tệp)</button></span><input type="file" multiple hidden data-sw-file accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.tif,.tiff"></div>' +
      '<p class="muted text-sm sw-inh">Tài liệu dùng ' + S.meta.length + ' trường metadata của KB (' + S.meta.filter(function (m) { return m.req; }).length + ' bắt buộc).' + (Object.keys(inh).length ? ' Kế thừa từ metadata của KB: ' + Object.keys(inh).map(function (k) { return '<span class="chip chip-neutral">' + esc(k) + ' = ' + esc(inh[k]) + '</span>'; }).join(' ') : '') + '</p>' +
      '<div class="sw-bulk" data-sw-bulk hidden><b data-sw-bn></b><button type="button" class="btn btn-primary btn-sm" data-sw-bmeta>Gán metadata chung</button><button type="button" class="btn btn-ghost btn-sm" data-sw-bclear>Bỏ chọn</button></div>' +
      '<div class="sw-up">' + panelHtml() + '<div class="table-scroll"><table class="table sw-docs"><thead><tr><th><input type="checkbox" data-sw-ckall aria-label="Chọn tất cả"' + (all ? ' checked' : '') + '></th><th>Tên tài liệu</th><th>Định dạng</th><th>Dung lượng</th><th>Metadata</th><th>Trạng thái</th><th><span class="sr-only">Hành động</span></th></tr></thead><tbody data-sw-docs>' + docRows() + '</tbody></table></div></div>';
  }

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
    if (solo) { b.innerHTML = step3(); b.scrollTop = top; bulk(); return; }
    dlg.querySelector('[data-sw-stepper]').innerHTML = stepper();
    b.innerHTML = step === 1 ? step1() : step === 2 ? step2() : step3();
    b.scrollTop = top;
    dlg.querySelector('[data-sw-back]').hidden = step === 1;
    dlg.querySelector('[data-sw-skip]').hidden = step === 3;
    dlg.querySelector('[data-sw-next]').textContent = step === 3 ? 'Hoàn tất thiết lập' : 'Tiếp tục →';
    if (step === 3) bulk();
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
    S.docs.forEach(function (d) { d.bad = !!missing(d).length; });
    var e = S.docs.length ? docsErr(S) : 'Tải lên ít nhất một tài liệu.';
    return e && S.docs.some(function (d) { return d.bad; }) ? e + ' Dòng tô đỏ: bấm "Metadata", hoặc chọn nhiều tài liệu rồi "Gán metadata chung".' : e;
  }
  function go(k) { step = k; S.visited[k] = true; editing = null; panel = null; save(); err(''); render(); dlg.querySelector('[data-sw-body]').scrollTop = 0; }
  function next() {
    var e = valid(step); if (e) { if (step === 3) render(); err(e + (step < 3 ? ' Bạn cũng có thể "Bỏ qua bước này" và quay lại sau.' : '')); return; }
    if (step === 1) S.ont.triples = S.ont.triples.filter(function (t) { return t[0] || t[1] || t[2]; }).concat(S.ont.triples.some(function (t) { return t[0] || t[1] || t[2]; }) ? [] : [['', '', '']]);
    save();
    if (step < 3) return go(step + 1);
    /* the last step finishes only when all three activities are complete (some may have been skipped) */
    var left = STEPS.filter(function (x) { return stat(S, x[0]) !== 'done'; });
    if (left.length) return err('Chưa thể hoàn tất: ' + left.map(function (x) { return x[1]; }).join(', ') + ' chưa xong. Bấm vào bước đó trên thanh tiến trình để hoàn tất, hoặc "Lưu & thoát" để làm sau.');
    finish();
  }
  function skip() { W.toast('Đã bỏ qua ' + STEPS[step - 1][1] + '. Có thể quay lại bước này bất cứ lúc nào.'); go(step + 1); }
  function finish() {
    var o = S.ont; S.finished = true; S.finAt = new Date().toISOString().slice(0, 16); save();
    KB.save(W.kb.id, { ontology: 'kb' });
    KB.addLog(W.kb.id, { k: 'kb', t: 'Hoàn tất thiết lập ban đầu', d: 'Ontology ' + o.ents.length + ' Entity Type, ' + o.rels.length + ' Relationship Type · ' + S.meta.length + ' trường metadata · ' + S.docs.length + ' tài liệu tải lên (chưa chạy Construction)' });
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
  /* Sources › Tải tài liệu lên for a KB created here: the same upload + metadata screen, without the wizard.
     ids: open with the metadata panel of these documents (Sources › Sửa metadata). */
  function upload(ids) {
    W = window.KBWS; load(); solo = true; step = 3; sel = {}; editing = null;
    panel = ids && ids.length ? { ids: ids } : null;
    mkDlg('<h2 id="sw-t">' + (panel ? 'Metadata tài liệu' : 'Tải tài liệu lên') + '</h2><span class="muted text-sm">' + esc(W.kb.name) + ' · tài liệu và metadata được lưu ngay; Construction chạy riêng ở tab Construction</span>',
      '<button type="button" class="btn btn-primary" data-sw-exit>Xong</button>', 'sw-solo');
  }
  function exit() {
    save(); clearTimeout(timer); var was = solo, chg = dirty;
    dlg.close(); dlg.remove(); dlg = null; H = null; solo = false;
    if (was) { if (chg) location.reload(); return; }
    W.toast('Đã lưu tiến độ thiết lập. Tiếp tục bất cứ lúc nào từ Setup Checklist ở Overview.');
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
      if (a('data-sw-soloadd')) { var inp = root.querySelector('[data-sw-solo]'), n = inp.value.trim(); if (!n) return inp.focus(); if (ent(O, n)) { W.toast('Đã có Entity Type "' + n + '".'); return; } O.ents.push({ n: n, props: [], solo: true }); save(); return rerender(); }
      if (a('data-sw-edel')) { var en = b.getAttribute('data-sw-edel'); O.ents = O.ents.filter(function (x) { return x.n !== en; }); save(); return rerender(); }
      if (a('data-sw-props')) { var k = b.getAttribute('data-sw-props'); propSel[k] = b.getAttribute('data-n'); sub = k === 'ent' ? 'eprops' : 'rprops'; return rerender(); }
      if (a('data-sw-psel')) { propSel[b.getAttribute('data-sw-psel')] = b.getAttribute('data-n'); return rerender(); }
      if (a('data-sw-padd')) { var kk = b.getAttribute('data-sw-padd'), it = (kk === 'ent' ? ent : rel)(O, propSel[kk]); if (it) { it.props.push(P('', 'string')); save(); rerender(); var ins = root.querySelectorAll('[data-sw-pn]'); if (ins.length) ins[ins.length - 1].focus(); } return; }
      if (a('data-sw-pdel')) { var it2 = curProp(O); if (it2) { it2.props.splice(+b.getAttribute('data-sw-pdel'), 1); save(); rerender(); } return; }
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
      var it = curProp(O); if (!it) return;
      if (t.hasAttribute('data-sw-pt')) { it.props[+t.getAttribute('data-sw-pt')].t = t.value; save(); }
      if (t.hasAttribute('data-sw-pr')) { it.props[+t.getAttribute('data-sw-pr')].req = t.checked; save(); }
      if (t.hasAttribute('data-sw-pn')) rerender();
    });
    root.addEventListener('input', function (e) {
      var t = e.target, it = curProp(o());
      if (t.hasAttribute('data-sw-pn') && it) { it.props[+t.getAttribute('data-sw-pn')].n = t.value; save(); }
      if (t.hasAttribute('data-sw-kbq')) { srcQ = t.value; var pos = t.selectionStart; rerender(); var q = root.querySelector('[data-sw-kbq]'); if (q) { q.focus(); q.setSelectionRange(pos, pos); } }
    });
    root.addEventListener('keydown', function (e) {
      if (e.target.hasAttribute('data-sw-newv')) { if (e.key === 'Enter') { e.preventDefault(); commitNew(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); editing = null; rerender(); } }
      if (e.target.hasAttribute('data-sw-solo') && e.key === 'Enter') { e.preventDefault(); root.querySelector('[data-sw-soloadd]').click(); }
    });
  }
  function curProp(O) { return sub === 'eprops' ? ent(O, propSel.ent) : sub === 'rprops' ? rel(O, propSel.rel) : null; }

  function bindNav() {
    dlg.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var a = function (k) { return b.hasAttribute(k); };
      if (a('data-sw-exit')) return exit();
      if (a('data-sw-next')) return next();
      if (a('data-sw-back')) return go(step - 1);
      if (a('data-sw-skip')) return skip();
      if (a('data-sw-go')) return go(+b.getAttribute('data-sw-go'));
    });
  }
  /* Metadata Definition + Upload Documents events: shared by the wizard, the upload dialog and Settings › Metadata Definition */
  function bindEdit(root) {
    if (root.__swe) return; root.__swe = 1;
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      var a = function (k) { return b.hasAttribute(k); };
      if (a('data-madd')) { S.meta.push({ n: '', t: 'string', req: false, vals: [] }); S.visited[2] = true; save(); RR(); var ins = root.querySelectorAll('[data-mn]'); ins[ins.length - 1].focus(); return; }
      if (a('data-msuggest')) { S.meta = clone(META0); S.visited[2] = true; save(); err(''); W.toast('Đã thêm ' + META0.length + ' trường gợi ý. Có thể sửa, xóa hoặc thêm trường.'); return RR(); }
      if (a('data-mdel')) { S.meta.splice(+b.getAttribute('data-mdel'), 1); save(); return RR(); }
      if (a('data-sw-pick')) return root.querySelector('[data-sw-file]').click();
      if (a('data-sw-samples')) return addFiles(SAMPLE_FILES.map(function (f, i) { return { name: f[0], size: f[1], meta: clone(SAMPLE_META[i]) }; }));
      if (a('data-sw-rm')) { var id = b.getAttribute('data-sw-rm'); S.docs = S.docs.filter(function (d) { return d.id !== id; }); delete sel[id]; if (panel) panel.ids = panel.ids.filter(function (x) { return x !== id; }); if (panel && !panel.ids.length) panel = null; save(); return RR(); }
      if (a('data-sw-dmeta')) { panel = { ids: [b.getAttribute('data-sw-dmeta')] }; return RR(); }
      if (a('data-sw-bmeta')) { panel = { ids: Object.keys(sel).filter(function (k) { return sel[k]; }) }; return RR(); }
      if (a('data-sw-bclear')) { sel = {}; return RR(); }
      if (a('data-sw-pclose')) { panel = null; return RR(); }
      if (a('data-sw-papply')) {
        var vals = {}; Array.prototype.forEach.call(root.querySelectorAll('[data-pv]'), function (x) { vals[x.getAttribute('data-pv')] = x.value.trim(); });
        var many = panel.ids.length > 1;
        S.docs.forEach(function (d) { if (panel.ids.indexOf(d.id) === -1) return; Object.keys(vals).forEach(function (k) { if (!many || vals[k]) d.meta[k] = vals[k]; }); d.bad = d.bad && !!missing(d).length; });
        W.toast(many ? 'Đã gán metadata chung cho ' + panel.ids.length + ' tài liệu.' : 'Đã lưu metadata tài liệu.');
        panel = null; save(); err(''); return RR();
      }
      if (a('data-sw-view')) return view(b.getAttribute('data-sw-view'));
    });
    root.addEventListener('change', function (e) {
      var t = e.target; err('');
      if (t.hasAttribute('data-mt')) { var m = S.meta[+t.getAttribute('data-mt')]; m.t = t.value; save(); return RR(); }
      if (t.hasAttribute('data-mr')) { S.meta[+t.getAttribute('data-mr')].req = t.checked; save(); return RR(); }
      if (t.hasAttribute('data-sw-file')) { var fl = Array.prototype.map.call(t.files, function (f) { return { name: f.name, size: f.size / 1048576, file: f }; }); t.value = ''; return addFiles(fl); }
      if (t.hasAttribute('data-sw-ck')) { sel[t.getAttribute('data-sw-ck')] = t.checked; t.closest('tr').classList.toggle('selected', t.checked); return bulk(); }
      if (t.hasAttribute('data-sw-ckall')) { S.docs.forEach(function (d) { sel[d.id] = t.checked; }); return RR(); }
    });
    root.addEventListener('input', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-mn')) { S.meta[+t.getAttribute('data-mn')].n = t.value; S.visited[2] = true; save(); RS(); }
      if (t.hasAttribute('data-mv')) { S.meta[+t.getAttribute('data-mv')].vals = t.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean); save(); RS(); }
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
  function view(id) {
    var d = S.docs.filter(function (x) { return x.id === id; })[0]; if (!d) return;
    if (files[id]) { try { window.open(URL.createObjectURL(files[id]), '_blank', 'noopener'); return; } catch (e) {} }
    var v = document.createElement('dialog'); v.className = 'q-dialog'; v.setAttribute('data-i18n-skip', '');
    v.innerHTML = '<h2>' + esc(d.name) + '</h2><p class="qd-body">' + (d.name.split('.').pop() || '').toUpperCase() + ' · ' + size(d.size) + ' · tải lên ' + esc(d.at.replace('T', ' ')) + '. Bản mẫu: tệp mẫu không có nội dung để xem trước; tệp thật bạn chọn sẽ mở ở tab mới.</p>' +
      '<dl class="qh-kv">' + S.meta.map(function (m) { return '<dt>' + esc(m.n) + '</dt><dd>' + (d.meta[m.n] ? esc(fmtV(m, d.meta[m.n])) : '<span class="muted">—</span>') + '</dd>'; }).join('') + '</dl><div class="qd-foot"><button type="button" class="btn btn-primary" data-x>Đóng</button></div>';
    (dlg || document.body).appendChild(v); v.addEventListener('close', function () { v.remove(); }); v.querySelector('[data-x]').addEventListener('click', function () { v.close(); }); v.showModal();
  }

  /* ---------- KB Overview: Setup Checklist (status from the configuration, any order) ---------- */
  var DESC = { 1: 'Định nghĩa Entity Type, Relationship Type và Triple: Construction trích xuất tri thức theo ontology này.',
    2: 'Các trường metadata dùng chung cho tài liệu của KB: kiểu dữ liệu, bắt buộc hay tùy chọn, giá trị cho phép.',
    3: 'Tải tài liệu nguồn và gán metadata. Tài liệu chưa được xử lý cho đến khi bạn chạy Construction.' };
  function where(kb, k) { var q = 'kb-workspace.html?kb=' + encodeURIComponent(kb.id); return q + (k === 1 ? '&tab=ontology' : k === 2 ? '&tab=settings&s=meta' : '&tab=sources'); }
  function checklist(kb) {
    if (!kb.created) return '';
    var s = read(kb.id) || blank(kb), n = doneN(s), o = s.ont, miss = s.docs.filter(function (d) { return missingIn(s.meta, d).length; }).length;
    var info = { 1: o.ents.length ? o.ents.length + ' Entity Type · ' + o.rels.length + ' Relationship Type · ' + o.triples.filter(full).length + ' Triple' + (o.from ? ' · sao chép từ ' + esc(o.from.name) : '') : 'Chưa có Entity Type',
      2: s.meta.length ? s.meta.length + ' trường · ' + s.meta.filter(function (m) { return m.req; }).length + ' bắt buộc' : 'Chưa có trường',
      3: s.docs.length ? s.docs.length + ' tài liệu' + (miss ? ' · ' + miss + ' thiếu metadata bắt buộc' : ' · đủ metadata bắt buộc') : 'Chưa có tài liệu' };
    var items = STEPS.map(function (x) {
      var st = stat(s, x[0]), e = st === 'prog' ? errOf(s, x[0]) : '';
      return '<li class="is-' + st + '"><span class="sw-num" aria-hidden="true">' + (st === 'done' ? '✓' : x[0]) + '</span><span class="grow sw-ci"><b>' + x[1] + '</b><span class="muted text-sm">' + DESC[x[0]] + '</span>' +
        '<span class="text-xs sw-cinfo">' + info[x[0]] + (e ? ' · <span class="sw-cwarn">' + esc(e) + '</span>' : '') + '</span></span><span class="chip ' + STAT[st][1] + '">' + STAT[st][0] + '</span>' +
        '<a class="btn ' + (st === 'done' ? 'btn-ghost' : 'btn-secondary') + ' btn-sm" href="' + where(kb, x[0]) + '">' + (st === 'done' ? 'Xem' : st === 'prog' ? 'Tiếp tục' : 'Thiết lập ngay') + '</a></li>';
    }).join('');
    if (n === 3) return '<details class="card sw-check is-done"' + (Q0.get('setupdone') ? ' open' : '') + '><summary><span class="chip chip-success">✓ 3/3</span><b>Thiết lập ban đầu đã hoàn tất</b><span class="muted text-sm">' + info[1] + ' · ' + info[2] + ' · ' + info[3] + '</span><span class="grow"></span><span class="link text-sm">Chi tiết</span></summary><ol class="sw-clist">' + items + '</ol></details>';
    var started = n || [1, 2, 3].some(function (k) { return stat(s, k) === 'prog'; });
    return '<section class="card sw-check"><div class="sw-chead"><div class="grow"><h2>Thiết lập ban đầu</h2><span class="muted text-sm">Hoàn tất 3 hoạt động để KB sẵn sàng cho Construction. Làm theo thứ tự bất kỳ, trực tiếp ở từng tab hoặc theo wizard; tiến độ được lưu tự động.</span></div>' +
      '<div class="sw-cprog"><b class="tnum">' + n + '/3</b><span class="muted text-xs">hoàn tất</span></div><button type="button" class="btn btn-primary" data-sw-open="' + firstOpen(s) + '">' + (started ? 'Tiếp tục thiết lập' : 'Bắt đầu thiết lập') + '</button></div>' +
      '<div class="sw-cbar" role="progressbar" aria-valuemin="0" aria-valuemax="3" aria-valuenow="' + n + '" aria-label="Tiến độ thiết lập"><i style="width:' + (n / 3 * 100) + '%"></i></div><ol class="sw-clist">' + items + '</ol></section>';
  }
  function doneDialog() {
    var s = read(W.kb.id); if (!s) return;
    var d = document.createElement('dialog'); d.className = 'q-dialog sw-done'; d.setAttribute('data-i18n-skip', '');
    d.innerHTML = '<div class="sw-dico" aria-hidden="true">✓</div><h2>Đã hoàn tất thiết lập ban đầu</h2><p class="qd-body">' + esc(W.kb.name) + ' đã có đủ ontology, metadata definition và tài liệu nguồn.</p>' +
      '<ul class="sw-sum"><li><b>Ontology</b><span>' + s.ont.ents.length + ' Entity Type · ' + s.ont.rels.length + ' Relationship Type · ' + s.ont.triples.filter(full).length + ' Triple</span></li><li><b>Metadata Definition</b><span>' + s.meta.length + ' trường · ' + s.meta.filter(function (m) { return m.req; }).length + ' bắt buộc</span></li><li><b>Upload Documents</b><span>' + s.docs.length + ' tài liệu, đủ metadata bắt buộc</span></li></ul>' +
      '<p class="muted text-sm">Construction chưa chạy. Khi sẵn sàng, mở tab Construction để xử lý tài liệu. Có thể chỉnh tiếp bất cứ lúc nào: Ontology ở tab Ontology, Metadata Definition ở Settings, tài liệu ở Sources.</p><div class="qd-foot"><button type="button" class="btn btn-primary" data-x>Đóng</button></div>';
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); }); d.querySelector('[data-x]').addEventListener('click', function () { d.close(); }); d.showModal();
  }

  /* ---------- tab Ontology: the KB's own ontology, edited directly (sample KBs: Ontology Studio) ---------- */
  var ONT_Q = { 'tin-dung-dn': 'tddn', 'the-tin-dung': 'the' };
  function ontologyTab(pane) {
    W = window.KBWS;
    if (!W.kb.created) {
      var q = ONT_Q[W.kb.ontology];
      pane.classList.add('ws-framepane', 'qh-pane'); document.getElementById('main').classList.add('ws-fill');
      pane.innerHTML = '<div class="qh-body is-ontology"><div class="qh-note"><b>Ontology của KB:</b> ' + esc(KB.ontName(W.kb.ontology)) + '. Bảng là cách chính để xem và quản lý Entity Type, Relationship Type, thuộc tính và ràng buộc; nút đồ thị ở góc phải mở chế độ studio.</div>' +
        '<iframe class="ws-frame qh-frame" title="Ontology" src="config-ontology.html?embed=1' + (q ? '&kb=' + q : '') + '"></iframe></div>';
      return;
    }
    load(); H = pane; solo = false;
    if (!S.ont.mode && S.ont.ents.length) S.ont.mode = 'scratch';
    function rr() {
      var st = stat(S, 1), e = st === 'prog' ? (valid(1) || ontErr(S.ont)) : '';
      pane.innerHTML = '<div class="sw-tabhead"><div class="grow"><h2>Ontology</h2><p class="muted text-sm">Ontology riêng của Knowledge Base, do Owner tạo và quản lý. Thay đổi được lưu tự động và áp dụng cho lần chạy Construction tiếp theo.</p></div>' +
        '<span class="chip ' + STAT[st][1] + '">' + STAT[st][0] + '</span></div>' + (e ? '<p class="sw-tabwarn text-sm" role="status">' + esc(e) + '</p>' : '') + '<div class="card sw-qont">' + step1(true) + '</div>';
      focusNew(pane);
    }
    RR = rr; RS = function () {};
    bindOnt(pane, rr); rr();
  }

  /* ---------- Settings › Metadata Definition ---------- */
  function metadataPanel(box) {
    W = window.KBWS; load(); H = box; solo = false;
    function badge() {
      var st = W.kb.created ? stat(S, 2) : metaErr(S.meta) ? 'prog' : 'done', e = S.meta.length ? metaErr(S.meta) : '';
      return '<span class="chip ' + STAT[st][1] + '">' + STAT[st][0] + '</span>' + (e ? ' <span class="sw-tabwarn text-sm">' + esc(e) + '</span>' : '');
    }
    function rr() {
      box.innerHTML = '<div class="kset-head"><div><h2 class="kset-t">Metadata Definition</h2><p class="muted">Cấu trúc trường metadata dùng chung cho tài liệu của Knowledge Base. Thay đổi được lưu tự động.</p><p class="sw-mstat" data-sw-mstat>' + badge() + '</p></div></div>' +
        metaCmp(true) + '<section class="card kset-card sw-mcard">' + metaTable() + '</section>';
    }
    RR = rr; RS = function () { var b = box.querySelector('[data-sw-mstat]'); if (b) b.innerHTML = badge(); };
    bindEdit(box); rr();
  }

  /* ---------- for Sources and Construction ---------- */
  function docInfo(kbId) {
    var s = read(kbId); if (!s) return null;
    return { ontOk: !ontErr(s.ont), ontErr: ontErr(s.ont), docs: s.docs, fresh: s.docs.filter(function (d) { return !d.built; }), miss: s.docs.filter(function (d) { return missingIn(s.meta, d).length; }).length,
      missing: function (id) { var d = s.docs.filter(function (x) { return x.id === id; })[0]; return d ? missingIn(s.meta, d).length : 0; } };
  }
  function markBuilt(kbId) { var s = read(kbId); if (!s) return; s.docs.forEach(function (d) { d.built = true; }); try { localStorage.setItem(key(kbId), JSON.stringify(s)); } catch (e) {} }

  var Q0 = new URLSearchParams(location.search);   /* read before kb-ws.js tidies the URL */
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-sw-open]'); if (!b || (dlg && dlg.contains(b))) return; e.preventDefault(); open(+b.getAttribute('data-sw-open')); });
  document.addEventListener('DOMContentLoaded', function () {
    if (!window.KBWS || !window.KBWS.kb) return;
    W = window.KBWS;
    var q = Q0;
    if (q.get('mock') === 'reset') try { localStorage.removeItem(key(W.kb.id)); } catch (e) {}
    if (q.get('setup') || q.get('setupdone')) try { history.replaceState(null, '', 'kb-workspace.html?kb=' + encodeURIComponent(W.kb.id) + '&tab=' + W.tab); } catch (e) {}
    if (q.get('setup') && W.kb.created) setTimeout(function () { open(+q.get('step') || 0); }, 50);
    if (q.get('setupdone')) setTimeout(doneDialog, 50);
  });
  if (window.KBWS) window.KBWS.ontology = ontologyTab;
  window.KBSetup = { open: open, upload: upload, checklist: checklist, metadataPanel: metadataPanel, state: read, docInfo: docInfo, markBuilt: markBuilt, kindOf: kindOf };
})();
