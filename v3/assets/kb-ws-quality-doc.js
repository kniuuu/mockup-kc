/* KB workspace · tab Quality · group "Trùng lặp và thay thế tài liệu" (document-level issues, separate from "Thực thể trùng").
   When a document is uploaded, ECP compares it with the KB's documents (title, code, metadata, content and section similarity,
   version and effective dates) and raises one of three issue types: Trùng lặp tài liệu, Nghi vấn thay thế tài liệu,
   Nội dung chồng lấn. Similarity is evidence only: ECP never marks A as replaced, deletes or overwrites a document by itself;
   the KB Owner (or System Admin) decides. Loaded before kb-ws-quality.js, which merges KBQ_DOC.issues into its list and hands
   the detail panel and actions of these issues to this file.
   Decisions persist in localStorage ecp-qdoc-v1 (reset with ?mock=reset); the Document tab reads them (KBQ_DOC.docState). */
(function () {
  var KEY = 'ecp-qdoc-v1';
  var TYPE = {
    dup: { l: 'Trùng lặp tài liệu', en: 'Duplicate Document' },
    replace: { l: 'Nghi vấn thay thế tài liệu', en: 'Potential Document Replacement' },
    overlap: { l: 'Nội dung chồng lấn', en: 'Overlapping Content' }
  };
  /* A = existing document of the KB (kb-ws.js DOCS), B = newly uploaded document (still processing / pending review).
     sec: section comparison, s = same | chg | add | del; a / b = text in A / B ([] marks the changed words). */
  var ISSUES = [
    { id: 'DOC-025', g: 'docdup', sev: 'high', st: 'open', t: 'Văn bản B có khả năng thay thế "Quy định cấp tín dụng đối với KHDN"',
      obj: { k: 'doc', type: 'replace', sim: 92, declared: true,
        a: { id: 'd1', name: 'Quy định cấp tín dụng đối với KHDN', code: 'DOC-01021', no: 'QĐ-TD-08/2025', ver: 'v2.3 · đang hiệu lực', st: 'Có hiệu lực', eff: 'Hiệu lực từ 01/07/2025', at: '2026-11-30T05:10' },
        b: { id: 'n1', name: 'Quy định cấp tín dụng đối với KHDN (sửa đổi 2026)', code: 'DOC-01135', no: 'QĐ-TD-08/2026', ver: 'v1.0 · bản mới tải lên', st: 'Đang xử lý', eff: 'Hiệu lực từ 01/01/2027', at: '2026-12-02T09:12' },
        signals: [['Tiêu đề', 'Trùng tên gốc, B thêm "(sửa đổi 2026)"'], ['Số hiệu', 'Cùng mã QĐ-TD-08, năm ban hành 2026 thay cho 2025'], ['Metadata', 'Cùng Phòng ban (Khối Tín dụng) và Lĩnh vực (Tín dụng doanh nghiệp)'], ['Hiệu lực', 'B hiệu lực từ 01/01/2027, sau A (01/07/2025)'], ['Nội dung', '14/19 điều giống hệt, 3 điều sửa, 1 điều mới, 1 phụ lục bị bỏ']],
        sec: [
          { n: 'Điều 1. Phạm vi áp dụng', s: 'same', a: 'Quy định này áp dụng cho hoạt động cấp tín dụng đối với khách hàng doanh nghiệp lớn và SME tại Ngân hàng.' },
          { n: 'Điều 2. Đối tượng khách hàng', s: 'same', a: 'Khách hàng doanh nghiệp được thành lập và hoạt động hợp pháp tại Việt Nam, có thời gian hoạt động tối thiểu 12 tháng.' },
          { n: 'Điều 8. Hạn mức tín dụng', s: 'chg', a: 'Mức hạn mức tín dụng tối đa cho doanh nghiệp SME không vượt quá [15%] vốn tự có của ngân hàng.', b: 'Mức hạn mức tín dụng tối đa cho doanh nghiệp SME không vượt quá [12%] vốn tự có của ngân hàng.' },
          { n: 'Điều 10. Thẩm quyền phê duyệt', s: 'chg', a: 'Khoản vay dưới [5 tỷ đồng] do Giám đốc khối Khách hàng doanh nghiệp phê duyệt.', b: 'Khoản vay dưới [10 tỷ đồng] do Giám đốc khối Khách hàng doanh nghiệp phê duyệt.' },
          { n: 'Điều 12. Tài sản bảo đảm', s: 'chg', a: 'Tỷ lệ cho vay tối đa [70%] giá trị tài sản bảo đảm là bất động sản.', b: 'Tỷ lệ cho vay tối đa [65%] giá trị tài sản bảo đảm là bất động sản[, định giá lại tối thiểu 12 tháng một lần].' },
          { n: 'Điều 15. Tín dụng xanh', s: 'add', b: 'Khoản vay cho dự án đáp ứng tiêu chí tín dụng xanh được ưu đãi lãi suất tối đa 0,5%/năm theo danh mục do Khối Tín dụng ban hành.' },
          { n: 'Phụ lục 02. DN mới thành lập', s: 'del', a: 'Doanh nghiệp hoạt động dưới 12 tháng được xem xét cấp tín dụng khi có bảo lãnh của công ty mẹ.' }
        ] },
      note: 'B cùng số hiệu, ngày hiệu lực mới hơn và sửa 3 điều về hạn mức, thẩm quyền và tài sản bảo đảm. Nếu B thay thế A, các câu trả lời đang trích Điều 8 của A (15% vốn tự có) sẽ lỗi thời.' },
    { id: 'DOC-026', g: 'docdup', sev: 'high', st: 'open', t: 'Bản cập nhật chưa khai báo của "Hướng dẫn thẩm định hồ sơ vay vốn lưu động"',
      obj: { k: 'doc', type: 'replace', sim: 84, declared: false,
        a: { id: 'd2', name: 'Hướng dẫn thẩm định hồ sơ vay vốn lưu động', code: 'DOC-01028', no: 'HD-TĐ-03', ver: 'v1.7 · đang hiệu lực', st: 'Có hiệu lực', eff: 'Không ghi ngày hiệu lực', at: '2026-11-29T16:20' },
        b: { id: 'n2', name: 'Thẩm định vay vốn lưu động SME - cập nhật T11', code: 'DOC-01142', no: 'Không có số hiệu', ver: 'v1.0 · bản mới tải lên', st: 'Chờ duyệt', eff: 'Không ghi ngày hiệu lực', at: '2026-12-01T15:40' },
        signals: [['Tiêu đề', 'Khác tên, B không khai báo là bản thay thế'], ['Số hiệu', 'B không có số hiệu'], ['Metadata', 'Cùng Phòng ban (Khối Tín dụng)'], ['Hiệu lực', 'Cả hai không ghi ngày hiệu lực, không đủ căn cứ để biết bản nào mới hơn'], ['Nội dung', '9/12 mục giống, 2 mục sửa, 1 mục mới']],
        sec: [
          { n: '1. Hồ sơ pháp lý', s: 'same', a: 'Giấy chứng nhận đăng ký doanh nghiệp, điều lệ và quyết định bổ nhiệm người đại diện theo pháp luật.' },
          { n: '3. Phân tích báo cáo tài chính', s: 'chg', a: 'Sử dụng báo cáo tài chính [2 năm] gần nhất đã được kiểm toán.', b: 'Sử dụng báo cáo tài chính [3 năm] gần nhất[, ưu tiên báo cáo đã được kiểm toán].' },
          { n: '5. Vòng quay vốn lưu động', s: 'chg', a: 'Nhu cầu vốn lưu động = Doanh thu kế hoạch / [Vòng quay vốn lưu động năm trước].', b: 'Nhu cầu vốn lưu động = Doanh thu kế hoạch / [Vòng quay vốn lưu động bình quân 2 năm].' },
          { n: '8. Kiểm tra dòng tiền qua MSB', s: 'add', b: 'Doanh nghiệp cam kết luân chuyển tối thiểu 30% doanh thu qua tài khoản tại MSB trong thời hạn vay.' }
        ] },
      note: 'B có nội dung gần giống A nhưng không khai báo là bản thay thế. Hãy đối chiếu các mục đã sửa trước khi quyết định.' },
    { id: 'DOC-027', g: 'docdup', sev: 'low', st: 'open', t: 'Báo cáo kiểm toán trích nguyên văn một phần "Quy trình giải ngân KHDN"',
      obj: { k: 'doc', type: 'overlap', sim: 31,
        a: { id: 'd14', name: 'Quy trình giải ngân KHDN', code: 'DOC-01112', no: 'QT-GN-02', ver: 'v1.5 · đang hiệu lực', st: 'Có hiệu lực', eff: 'Hiệu lực từ 15/03/2026', at: '2026-11-02T10:00' },
        b: { id: 'n3', name: 'Báo cáo kiểm toán nội bộ Q3/2026 - Hoạt động giải ngân', code: 'DOC-01149', no: 'BC-KTNB-2026-Q3', ver: 'v1.0 · bản mới tải lên', st: 'Đang xử lý', eff: 'Báo cáo, không có hiệu lực áp dụng', at: '2026-12-01T10:05' },
        signals: [['Tiêu đề', 'Khác loại văn bản (báo cáo kiểm toán và quy trình)'], ['Số hiệu', 'Khác số hiệu'], ['Nội dung', '4 đoạn trong B trích nguyên văn từ mục 2 và mục 4 của A; phần còn lại là phát hiện kiểm toán']],
        sec: [
          { n: '2. Điều kiện giải ngân', s: 'same', a: 'Giải ngân chỉ thực hiện khi hồ sơ tài sản bảo đảm đã hoàn tất đăng ký giao dịch bảo đảm.', where: 'B · Mục 3.1 (trích dẫn)' },
          { n: '4. Kiểm soát chứng từ', s: 'same', a: 'Chuyên viên kiểm soát đối chiếu hóa đơn, hợp đồng mua bán với mục đích vay trước khi duyệt giải ngân.', where: 'B · Mục 3.2 (trích dẫn)' }
        ] },
      note: 'Trùng một phần là bình thường với báo cáo có trích dẫn quy trình. Cả hai tài liệu có thể cùng giữ hiệu lực.' },
    { id: 'DOC-028', g: 'docdup', sev: 'mid', st: 'open', t: 'Tài liệu tải lên trùng hoàn toàn "Chính sách khách hàng doanh nghiệp lớn"',
      obj: { k: 'doc', type: 'dup', sim: 99,
        a: { id: 'd11', name: 'Chính sách khách hàng doanh nghiệp lớn', code: 'DOC-01091', no: 'CS-KHDN-01', ver: 'v2.1 · đang hiệu lực', st: 'Có hiệu lực', eff: 'Hiệu lực từ 01/09/2025', at: '2026-11-08T15:00' },
        b: { id: 'n4', name: 'Chinh_sach_KHDN_lon_final.pdf', code: 'DOC-01156', no: 'CS-KHDN-01', ver: 'v1.0 · bản mới tải lên', st: 'Chờ duyệt', eff: 'Hiệu lực từ 01/09/2025', at: '2026-12-02T08:30' },
        signals: [['Tiêu đề', 'Tên file khác, tiêu đề trong văn bản giống A'], ['Số hiệu', 'Cùng số hiệu CS-KHDN-01'], ['Metadata', 'Cùng ngày hiệu lực và phòng ban'], ['Nội dung', '99% giống, chỉ khác trang bìa (dấu "Bản lưu")']],
        sec: [
          { n: 'Điều 1. Tiêu chí KHDN lớn', s: 'same', a: 'Doanh nghiệp có doanh thu năm từ 1.000 tỷ đồng hoặc dư nợ tại MSB từ 300 tỷ đồng.' },
          { n: 'Trang bìa', s: 'chg', a: 'CHÍNH SÁCH KHÁCH HÀNG DOANH NGHIỆP LỚN', b: 'CHÍNH SÁCH KHÁCH HÀNG DOANH NGHIỆP LỚN [(Bản lưu)]' }
        ] },
      note: 'B là bản sao của A. Không có nội dung mới; nếu giữ cả hai, kết quả tìm kiếm sẽ hiện hai lần cùng một đoạn.' }
  ];

  /* ---------- persisted decisions ---------- */
  var DEC = {};
  try { if (new URLSearchParams(location.search).get('mock') === 'reset') localStorage.removeItem(KEY); DEC = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { DEC = {}; }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(DEC)); } catch (e) {} }
  ISSUES.forEach(function (x) { var d = DEC[x.id]; if (d) { x.st = 'done'; x.dec = d; } });

  var ACT = {
    compare: 'Đối chiếu tài liệu',
    replace: 'Xác nhận B thay thế A',
    keep: 'Giữ hai tài liệu độc lập',
    exclude: 'Loại B khỏi tri thức hiệu lực',
    dismiss: 'Bỏ qua cảnh báo'
  };
  var ACTS = { replace: ['replace', 'keep', 'dismiss'], overlap: ['keep', 'dismiss'], dup: ['exclude', 'dismiss'] };
  var RESULT = {
    replace: 'B thay thế A', keep: 'Giữ hai tài liệu độc lập', exclude: 'Loại B (bản trùng) khỏi tri thức hiệu lực', dismiss: 'Bỏ qua cảnh báo'
  };
  var SEC = { same: ['Giống', 'chip-neutral'], chg: ['Thay đổi', 'chip-warning'], add: ['Mới', 'chip-success'], del: ['Đã bỏ', 'chip-error'] };

  var W, esc;
  function fmt(iso) { return new Intl.DateTimeFormat(document.documentElement.lang || 'vi', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); }
  function mark(t, cls) { return esc(t || '').replace(/\[([^\]]*)\]/g, '<' + cls + '>$1</' + cls + '>'); }
  function canResolve() { var K = window.ECP_KB; return !K || K.can.edit(W.kb); }
  function me() { return document.documentElement.getAttribute('data-role') === 'admin' ? 'System Admin' : 'Nguyễn Lan'; }
  function counts(o) { var c = { same: 0, chg: 0, add: 0, del: 0 }; o.sec.forEach(function (s) { c[s.s]++; }); return c; }
  function docCell(d, nu) {
    /* B is still in processing (Construction), so it has no document page yet */
    if (nu) return '<span class="bold">' + esc(d.name) + '</span>';
    return '<a class="link" href="kb-document.html?kb=' + encodeURIComponent(W.kb.id) + '&amp;doc=' + d.id + '">' + esc(d.name) + '</a>';
  }

  function detail(x) {
    var o = x.obj, c = counts(o), dec = x.dec;
    var stB = dec && dec.a === 'exclude' ? 'Đã loại khỏi tri thức hiệu lực' : o.b.st;
    var stA = dec && dec.a === 'replace' ? 'Có hiệu lực · sẽ chuyển "Đã thay thế" khi B có hiệu lực' : o.a.st;
    var rows = [['Tên tài liệu', docCell(o.a), docCell(o.b, true)], ['Mã tài liệu', '<span class="mono">' + o.a.code + '</span>', '<span class="mono">' + o.b.code + '</span>'],
      ['Số hiệu', esc(o.a.no), esc(o.b.no)], ['Phiên bản', esc(o.a.ver), esc(o.b.ver)], ['Trạng thái', esc(stA), esc(stB)], ['Hiệu lực', esc(o.a.eff), esc(o.b.eff)], ['Cập nhật', fmt(o.a.at), fmt(o.b.at)]];
    var list = function (k) { return o.sec.filter(function (s) { return s.s === k; }).map(function (s) { return esc(s.n); }).join(' · '); };
    var acts = x.st === 'done' ? [] : ACTS[o.type];
    return '<section class="card ov-panel qa-det" aria-live="polite"><div class="ov-phead"><h2>Chi tiết vấn đề</h2></div><div class="qa-pad">' +
      '<div class="qa-dhead"><h3>' + esc(x.t) + '</h3><span class="qa-dchips">' + x.sevChip + '<span class="chip chip-neutral mono">' + x.id + '</span></span></div>' +
      '<p class="qa-meta muted text-sm">' + esc(x.gName) + ' › ' + TYPE[o.type].l + ' · ' + x.stChipHtml + '</p>' +
      '<h4>Tài liệu liên quan</h4><div class="table-scroll"><table class="table qd-docs"><caption class="sr-only">So sánh tài liệu A và B</caption><thead><tr><th scope="col"><span class="sr-only">Thông tin</span></th><th scope="col">A · Tài liệu hiện có</th><th scope="col">B · Tài liệu mới tải lên</th></tr></thead><tbody>' +
        rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<h4>So sánh nội dung</h4><div class="qd-sim"><span class="qd-simv tnum">' + o.sim + '%</span><span class="qd-bar" aria-hidden="true"><span style="width:' + o.sim + '%"></span></span><span class="muted text-sm">độ tương đồng nội dung</span></div>' +
      '<ul class="qd-secs">' +
        (c.same ? '<li><span class="chip chip-neutral">Giống</span>' + c.same + ' mục khớp' + (o.type === 'overlap' ? ': ' + list('same') : '') + '</li>' : '') +
        (c.chg ? '<li><span class="chip chip-warning">Thay đổi</span>' + list('chg') + '</li>' : '') +
        (c.add ? '<li><span class="chip chip-success">Mới</span>' + list('add') + '</li>' : '') +
        (c.del ? '<li><span class="chip chip-error">Đã bỏ</span>' + list('del') + '</li>' : '') + '</ul>' +
      '<h4>Căn cứ phát hiện</h4><dl class="qd-sig">' + o.signals.map(function (s) { return '<dt>' + s[0] + '</dt><dd>' + esc(s[1]) + '</dd>'; }).join('') + '</dl>' +
      '<p class="qd-hint text-sm">Độ tương đồng chỉ là căn cứ tham khảo. ECP không tự kết luận B thay thế A và không tự xóa hay ghi đè tài liệu nào.</p>' +
      '<h4>Bằng chứng</h4>' + evidence(o) +
      (x.note ? '<h4>Ghi chú</h4><p class="qa-note">' + esc(x.note) + '</p>' : '') +
      (dec ? outcome(x) : '') +
      (x.st !== 'done' && !canResolve() ? '<p class="qd-hint text-sm">Chỉ Owner của Knowledge Base hoặc System Admin được xử lý vấn đề này.</p>' : '') +
      '<div class="qa-acts"><button class="btn btn-secondary" type="button" data-qd-act="compare">' + ACT.compare + '</button>' +
        acts.map(function (a, i) { return '<button class="btn ' + (i === 0 ? 'btn-primary' : 'btn-secondary') + '" type="button" data-qd-act="' + a + '"' + (canResolve() ? '' : ' disabled') + '>' + ACT[a] + '</button>'; }).join('') + '</div>' +
      '</div></section>';
  }
  function evidence(o) {
    /* changed passages first: they carry the decision; overlap / exact duplicate show the matching passages */
    var ev = o.sec.filter(function (s) { return s.s === 'chg'; }).concat(o.sec.filter(function (s) { return s.s === 'same'; }));
    return ev.slice(0, 2).map(function (s) {
      return '<div class="qd-ev"><div class="qd-evh">' + esc(s.n) + ' <span class="chip ' + SEC[s.s][1] + '">' + SEC[s.s][0] + '</span></div><div class="qd-evp">' +
        '<div><span class="qd-tag">A</span><q>' + mark(s.a, 'del') + '</q></div>' +
        '<div><span class="qd-tag is-b">B</span><q>' + mark(s.s === 'same' ? s.a : s.b, 'ins') + '</q>' + (s.where ? '<span class="muted text-xs">' + esc(s.where) + '</span>' : '') + '</div></div></div>';
    }).join('');
  }
  function outcome(x) {
    var d = x.dec, o = x.obj, steps = '';
    if (d.a === 'replace') steps = '<ol class="qd-steps"><li class="is-done">Ghi nhận quan hệ thay thế ' + o.b.code + ' → ' + o.a.code + '</li><li class="is-now">B xử lý ở Construction và đi qua phê duyệt, Publish Version như tài liệu thường</li><li>Khi B có hiệu lực: A chuyển "Đã thay thế", không còn tham gia Search / Retrieval; vẫn xem được trong lịch sử</li><li>Graph hiệu lực cập nhật theo tập tài liệu có hiệu lực; giữ entity, quan hệ còn được tài liệu khác tham chiếu; không xóa graph lịch sử của A</li></ol>';
    if (d.a === 'exclude') steps = '<p class="text-sm">B không được index vào Search / Retrieval và Graph hiệu lực. B không bị xóa; Owner có thể khôi phục ở tab Document.</p>';
    if (d.a === 'keep') steps = '<p class="text-sm">A và B là hai tài liệu độc lập, cùng đóng góp vào Graph và Retrieval theo vòng đời và hiệu lực riêng.</p>';
    return '<h4>Kết quả xử lý</h4><div class="qd-out"><b>' + esc(RESULT[d.a]) + '</b>' + steps +
      '<p class="muted text-xs qd-log">Nhật ký: ' + x.id + ' · ' + o.a.code + ', ' + o.b.code + ' · ' + esc(RESULT[d.a]) + ' · ' + esc(d.by) + ' · ' + fmt(d.at) + (d.note ? ' · Ghi chú: ' + esc(d.note) : '') + '</p></div>';
  }

  /* ---------- side-by-side comparison ---------- */
  function compare(x, onAct) {
    var o = x.obj, f = 'all', d = document.createElement('dialog');
    d.className = 'q-dialog qd-cmp'; d.setAttribute('aria-labelledby', 'qd-ct'); d.setAttribute('data-i18n-skip', '');
    function body() {
      var list = o.sec.filter(function (s) { return f === 'all' || s.s === f; });
      return list.map(function (s) {
        var a = s.s === 'add' ? '<p class="muted qd-none">Không có trong A</p>' : '<p>' + mark(s.a, 'del') + '</p>';
        var b = s.s === 'del' ? '<p class="muted qd-none">Không có trong B</p>' : '<p>' + mark(s.s === 'same' ? s.a : s.b, 'ins') + '</p>';
        return '<div class="qd-row is-' + s.s + '"><div class="qd-rh"><b>' + esc(s.n) + '</b><span class="chip ' + SEC[s.s][1] + '">' + SEC[s.s][0] + '</span></div><div class="qd-cols"><div>' + a + '</div><div>' + b + '</div></div></div>';
      }).join('') || '<p class="muted">Không có mục nào ở bộ lọc này.</p>';
    }
    var c = counts(o), acts = x.st === 'done' || !canResolve() ? [] : ACTS[o.type];
    d.innerHTML = '<div class="qd-ch"><div><h2 id="qd-ct">Đối chiếu tài liệu · ' + x.id + '</h2><p class="muted text-sm">' + TYPE[o.type].l + ' · tương đồng ' + o.sim + '% · phần <del>gạch</del> chỉ có ở A, phần <ins>tô</ins> chỉ có ở B</p></div><button type="button" class="icon-btn" data-x aria-label="Đóng">✕</button></div>' +
      '<div class="qd-filt" role="group" aria-label="Lọc mục">' + [['all', 'Tất cả', o.sec.length], ['chg', 'Thay đổi', c.chg], ['add', 'Mới', c.add], ['del', 'Đã bỏ', c.del], ['same', 'Giống', c.same]].filter(function (k) { return k[0] === 'all' || k[2]; }).map(function (k) { return '<button type="button" class="qa-pill" data-f="' + k[0] + '" aria-pressed="' + (k[0] === f) + '">' + k[1] + ' <b class="tnum">' + k[2] + '</b></button>'; }).join('') + '</div>' +
      '<div class="qd-colh"><div><span class="qd-tag">A</span><b>' + esc(o.a.name) + '</b><span class="muted text-sm">' + o.a.code + ' · ' + esc(o.a.ver) + '</span></div><div><span class="qd-tag is-b">B</span><b>' + esc(o.b.name) + '</b><span class="muted text-sm">' + o.b.code + ' · ' + esc(o.b.ver) + '</span></div></div>' +
      '<div class="qd-cb" data-cb>' + body() + '</div>' +
      '<div class="qd-cf"><button type="button" class="btn btn-secondary" data-x>Đóng</button>' + acts.map(function (a, i) { return '<button type="button" class="btn ' + (i === 0 ? 'btn-primary' : 'btn-secondary') + '" data-qd-act="' + a + '">' + ACT[a] + '</button>'; }).join('') + '</div>';
    document.body.appendChild(d);
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-x')) d.close();
      else if (b.hasAttribute('data-f')) { f = b.getAttribute('data-f'); d.querySelectorAll('[data-f]').forEach(function (p) { p.setAttribute('aria-pressed', String(p === b)); }); d.querySelector('[data-cb]').innerHTML = body(); }
      else if (b.hasAttribute('data-qd-act')) { d.close(); onAct(b.getAttribute('data-qd-act')); }
    });
    d.showModal();
  }

  /* ---------- resolution (confirm, then record) ---------- */
  function resolve(x, a, done) {
    var o = x.obj, d = document.createElement('dialog');
    var TXT = {
      replace: '<p>Bạn xác nhận <b>' + esc(o.b.name) + '</b> (' + o.b.code + ') thay thế <b>' + esc(o.a.name) + '</b> (' + o.a.code + ').</p><ul class="qd-imp"><li>A không bị xóa: giữ nguyên các phiên bản và graph lịch sử để truy vết.</li><li>B đi tiếp quy trình xử lý ở Construction, phê duyệt và Publish Version như hiện tại.</li><li>Chỉ khi B có hiệu lực, A mới chuyển "Đã thay thế" và không còn tham gia Search / Retrieval.</li><li>Graph hiệu lực cập nhật theo tập tài liệu có hiệu lực; entity, quan hệ còn được tài liệu khác tham chiếu vẫn giữ.</li><li>Quan hệ thay thế B → A được ghi nhận. Không áp dụng cho tài liệu khác.</li></ul>',
      keep: '<p>A và B được giữ là hai tài liệu độc lập. Cả hai cùng đóng góp vào Knowledge Graph và Retrieval theo vòng đời, hiệu lực riêng.</p>',
      exclude: '<p><b>' + esc(o.b.name) + '</b> (' + o.b.code + ') sẽ không được index vào Search / Retrieval và Graph hiệu lực. Tài liệu không bị xóa và có thể khôi phục ở tab Document. A giữ nguyên.</p>',
      dismiss: '<p>Đóng cảnh báo vì độ tương đồng này không phải vấn đề. A và B giữ nguyên trạng thái hiện tại.</p>'
    };
    d.className = 'q-dialog qd-conf'; d.setAttribute('aria-labelledby', 'qd-rt'); d.setAttribute('data-i18n-skip', '');
    d.innerHTML = '<h2 id="qd-rt">' + ACT[a] + '?</h2><div class="qd-body">' + TXT[a] + '</div>' +
      '<label for="qd-note">Ghi chú <span class="muted">(' + (a === 'replace' ? 'bắt buộc' : 'tùy chọn') + ')</span></label><textarea id="qd-note" class="textarea" placeholder="' + (a === 'replace' ? 'VD: QĐ-TD-08/2026 thay thế QĐ-TD-08/2025 theo công văn 1520/TD' : 'Lý do') + '"></textarea><span class="field-err" data-e hidden>Nhập lý do xác nhận thay thế.</span>' +
      '<div class="qd-foot"><button type="button" class="btn btn-secondary" data-x>Hủy</button><button type="button" class="btn btn-primary" data-ok>' + ACT[a] + '</button></div>';
    document.body.appendChild(d);
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-x]')) return d.close();
      if (!e.target.closest('[data-ok]')) return;
      var note = d.querySelector('#qd-note').value.trim();
      if (a === 'replace' && !note) { d.querySelector('[data-e]').hidden = false; d.querySelector('#qd-note').focus(); return; }
      var rec = { a: a, by: me(), at: new Date().toISOString(), note: note };
      DEC[x.id] = rec; persist(); x.dec = rec; d.close(); done(RESULT[a]);
    });
    d.showModal(); d.querySelector('#qd-note').focus();
  }

  function act(x, a, done) {
    if (a === 'compare') return compare(x, function (b) { act(x, b, done); });
    if (!canResolve()) return;
    resolve(x, a, done);
  }
  /* Document tab: state of an existing document after a decision (A pending replacement) */
  function docState(docId) {
    for (var i = 0; i < ISSUES.length; i++) { var x = ISSUES[i]; if (x.dec && x.dec.a === 'replace' && x.obj.a.id === docId) return { by: x.obj.b.code, issue: x.id }; }
    return null;
  }

  window.KBQ_DOC = {
    issues: ISSUES, group: ['docdup', 'Trùng lặp và thay thế tài liệu'], TYPE: TYPE, docState: docState,
    init: function (w) { W = w; esc = w.esc; },
    detail: detail, act: act, typeLabel: function (x) { return TYPE[x.obj.type].l; }
  };
})();
