/* Evaluation Lab P1 · demo data (fixtures). Replaced by the Evaluation API when the backend exists.
   DOCS     documents of each KB with their current version and chunks (loc = điều khoản / trang). access: false = the
            signed-in user may not open it (it is not offered as a source and its citations show no content).
   QUESTIONS stable question ids, each with its revisions (r). A revision holds the question, the expected answer and the
            expected source; src.chunk = null means the whole document is expected. Sources keep a snapshot (loc, ver).
   SETS     question sets; each saved version pins { scope, topK, items: [[qid, r], ...] }.
   RUNS     runs: the set version, the config used, and per question the revision run, the answer, its citations and the
            top-K retrieval, all as snapshots (document version + chunk text at run time). grade.a = the user's answer grade. */
(function () {
  var KB = 'unsecured-digital';
  var DOCS = {
    dq1: { kb: KB, name: 'Quy định cấp tín dụng kênh số', ver: 'v2.4', access: true, chunks: [
      { id: 'CH-001', loc: 'Điều 1 · Trang 1', text: 'Đối tượng áp dụng: khách hàng cá nhân (KHCN) có tài khoản thanh toán tại MSB và đã xác thực eKYC.' },
      { id: 'CH-002', loc: 'Điều 2 · Trang 2', text: 'Khoản vay qua ứng dụng MSB mBank được giải ngân tự động vào tài khoản thanh toán của khách hàng.' },
      { id: 'CH-003', loc: 'Điều 3 · Trang 4', text: 'Mục đích vay: phục vụ nhu cầu tiêu dùng cá nhân và gia đình, không dùng cho mục đích kinh doanh.' },
      { id: 'CH-005', loc: 'Điều 4 · Trang 6', text: 'Khoản vay qua kênh số không yêu cầu tài sản bảo đảm. Khách hàng được xét duyệt dựa trên điểm tín dụng và lịch sử giao dịch tại MSB.' },
      { id: 'CH-006', loc: 'Điều 5 · Trang 7', text: 'Thời hạn cho vay tối đa 36 tháng, trả góp hàng tháng theo dư nợ giảm dần.' },
      { id: 'CH-007', loc: 'Điều 6 · Trang 8', text: 'Khoản vay trên 100 triệu đồng do Giám đốc Trung tâm phê duyệt theo Quyết định 1520/2024/QĐ-TGĐ.' },
      { id: 'CH-009', loc: 'Điều 7 · Trang 9', text: 'Hạn mức cho vay tối đa 500 triệu đồng/khách hàng; khách hàng mới tối đa 300 triệu đồng.' },
      { id: 'CH-010', loc: 'Điều 8 · Trang 11', text: 'Hồ sơ vay gồm CCCD gắn chip, xác thực eKYC trên ứng dụng và hợp đồng điện tử ký bằng Smart OTP. Không yêu cầu chứng minh thu nhập với khoản vay đến 100 triệu đồng.' }] },
    dq2: { kb: KB, name: 'Biểu lãi suất vay tiêu dùng kênh số', ver: 'v1.3', access: true, chunks: [
      { id: 'CH-101', loc: 'Bảng 1 · Trang 2', text: 'Lãi suất cho vay áp dụng: 1,8%/tháng, tính trên dư nợ giảm dần.' },
      { id: 'CH-102', loc: 'Mục 3 · Trang 3', text: 'Phí trả nợ trước hạn bằng 2% số tiền trả trước, miễn phí sau 12 tháng.' }] },
    dq3: { kb: KB, name: 'Hướng dẫn hồ sơ vay trên MSB mBank', ver: 'v1.0', access: true, chunks: [
      { id: 'CH-201', loc: 'Mục 2 · Trang 3', text: 'Khách hàng chuẩn bị CCCD gắn chip và điện thoại có NFC để xác thực eKYC.' },
      { id: 'CH-202', loc: 'Mục 4 · Trang 5', text: 'Hợp đồng tín dụng được ký điện tử bằng Smart OTP; bản PDF gửi về email của khách hàng.' }] },
    dq4: { kb: KB, name: 'Quyết định 1520/2024/QĐ-TGĐ (sửa đổi)', ver: 'v1.1', access: false, chunks: [
      { id: 'CH-301', loc: 'Điều 1 · Trang 1', text: 'Sửa đổi thẩm quyền phê duyệt khoản vay kênh số.' }] },
    dc1: { kb: 'card', name: 'Biểu phí thẻ tín dụng MSB 2026', ver: 'v3.0', access: true, chunks: [
      { id: 'CH-011', loc: 'Mục 1 · Trang 1', text: 'Phí thường niên thẻ Visa Platinum: 1.200.000 đồng/năm, miễn năm đầu.' },
      { id: 'CH-012', loc: 'Mục 2 · Trang 2', text: 'Phí rút tiền mặt: 4% số tiền rút, tối thiểu 100.000 đồng.' }] },
    dc2: { kb: 'card', name: 'Quy trình phát hành thẻ tín dụng', ver: 'v1.2', access: true, chunks: [
      { id: 'CH-021', loc: 'Bước 2 · Trang 3', text: 'Thu nhập bình quân từ 20 triệu đồng/tháng với hạng Platinum.' }] },
    df1: { kb: 'faq-digital', name: 'FAQ MSB mBank', ver: 'v12', access: true, chunks: [
      { id: 'CH-031', loc: 'Câu 4 · Trang 2', text: 'Hạn mức chuyển tiền qua Smart OTP tối đa 500 triệu đồng/ngày.' },
      { id: 'CH-032', loc: 'Câu 9 · Trang 4', text: 'Khách hàng có thể khóa thẻ tạm thời ngay trên ứng dụng tại mục Thẻ.' }] }
  };
  /* source snapshot of a chunk (or of a whole document when chunk is null) at the document's version */
  function S(doc, chunk, over) {
    var d = DOCS[doc], c = chunk ? d.chunks.filter(function (x) { return x.id === chunk; })[0] : null, o = { doc: doc, ver: d.ver, chunk: chunk || null, loc: c ? c.loc : '', text: c ? c.text : '' };
    for (var k in over || {}) o[k] = over[k];
    return o;
  }
  /* v2.3 of dq1: the limit was in Điều 6 · Trang 8 (moved to Điều 7 in v2.4) */
  var OLD6 = { ver: 'v2.3', loc: 'Điều 6 · Trang 8', text: 'Hạn mức cho vay tối đa 500 triệu đồng/khách hàng theo Quyết định 1520/2024/QĐ-TGĐ.' };

  var QUESTIONS = {
    'Q-001': [{ r: 1, q: 'Khoản vay số có cần tài sản bảo đảm không?', a: 'Không yêu cầu tài sản bảo đảm', src: S('dq1', 'CH-005', { ver: 'v2.3' }), origin: 'manual', at: '2026-11-28T09:12', by: 'Nguyễn Lan' }],
    'Q-002': [
      { r: 1, q: 'Hạn mức tối đa là bao nhiêu?', a: '500 triệu đồng', src: S('dq1', 'CH-007', OLD6), origin: 'ai', at: '2026-11-28T09:20', by: 'Nguyễn Lan' },
      { r: 2, q: 'Hạn mức tối đa là bao nhiêu?', a: '500 triệu đồng', src: S('dq1', 'CH-009'), origin: 'ai', at: '2026-11-30T15:48', by: 'Nguyễn Lan', note: 'Đổi nguồn kỳ vọng sang Điều 7 theo tài liệu v2.4' }],
    'Q-003': [{ r: 1, q: 'Cần chuẩn bị hồ sơ gì?', a: '', src: null, origin: 'ai', at: '2026-11-30T15:50', by: 'Nguyễn Lan' }],
    'Q-101': [{ r: 1, q: 'Phí thường niên thẻ Visa Platinum là bao nhiêu?', a: '1.200.000 đồng/năm, miễn năm đầu', src: S('dc1', 'CH-011'), origin: 'manual', at: '2026-11-20T10:00', by: 'Trần Hà' }],
    'Q-102': [{ r: 1, q: 'Rút tiền mặt bằng thẻ tín dụng mất phí bao nhiêu?', a: '4%, tối thiểu 100.000 đồng', src: S('dc1', null), origin: 'ai', at: '2026-11-20T10:05', by: 'Trần Hà' }],
    'Q-201': [{ r: 1, q: 'Hạn mức chuyển tiền Smart OTP mỗi ngày?', a: '500 triệu đồng/ngày', src: S('df1', 'CH-031'), origin: 'manual', at: '2026-11-25T08:30', by: 'Nguyễn Lan' }]
  };

  var SETS = [
    { id: 'ES-01', name: 'Quy định tín dụng kênh số', kb: KB, versions: [
      { v: 2, at: '2026-11-30T15:52', by: 'Nguyễn Lan', scope: 'all', topK: 5, items: [['Q-001', 1], ['Q-002', 2], ['Q-003', 1]], note: 'Sửa nguồn kỳ vọng Q-002, thêm Q-003' },
      { v: 1, at: '2026-11-28T09:25', by: 'Nguyễn Lan', scope: 'all', topK: 5, items: [['Q-001', 1], ['Q-002', 1]], note: 'Tạo bộ' }] },
    { id: 'ES-02', name: 'Biểu phí thẻ tín dụng', kb: 'card', versions: [
      { v: 1, at: '2026-11-20T10:10', by: 'Trần Hà', scope: ['dc1'], topK: 3, items: [['Q-101', 1], ['Q-102', 1]], note: 'Tạo bộ' }] },
    { id: 'ES-03', name: 'FAQ chuyển tiền và Smart OTP', kb: 'faq-digital', versions: [
      { v: 1, at: '2026-11-25T08:40', by: 'Nguyễn Lan', scope: 'all', topK: 5, items: [['Q-201', 1]], note: 'Tạo bộ' }] }
  ];

  var C5 = S('dq1', 'CH-005'), C5o = S('dq1', 'CH-005', { ver: 'v2.3' });
  var RUNS = [
    /* Case 2: the same Điều 4 is retrieved but the answer says the opposite (single-question rerun from RUN-017) */
    { id: 'RUN-018', set: 'ES-01', v: 2, at: '2026-11-30T16:41', by: 'Nguyễn Lan', scope: 'all', topK: 5, of: 'RUN-017', only: 'Q-001', results: [
      { qid: 'Q-001', r: 1, st: 'done', ans: 'Có yêu cầu tài sản bảo đảm đối với khoản vay qua kênh số [1].', cites: [C5],
        ret: [C5, S('dq1', 'CH-007'), S('dq1', 'CH-010'), S('dq3', 'CH-201'), S('dq1', 'CH-001')],
        grade: { a: 'fail', note: 'Câu trả lời ngược nghĩa với đoạn trích dẫn: Điều 4 ghi không yêu cầu tài sản bảo đảm.', by: 'Nguyễn Lan', at: '2026-11-30T16:45' } }] },
    { id: 'RUN-017', set: 'ES-01', v: 2, at: '2026-11-30T16:24', by: 'Nguyễn Lan', scope: 'all', topK: 5, results: [
      /* Case 1 */
      { qid: 'Q-001', r: 1, st: 'done', ans: 'Khoản vay qua kênh số không yêu cầu tài sản bảo đảm [1].', cites: [C5],
        ret: [C5, S('dq1', 'CH-001'), S('dq1', 'CH-010'), S('dq1', 'CH-002'), S('dq3', 'CH-201')],
        grade: { a: 'pass', by: 'Nguyễn Lan', at: '2026-11-30T16:30' } },
      { qid: 'Q-002', r: 2, st: 'done', ans: 'Hạn mức cho vay tối đa là 500 triệu đồng/khách hàng; khách hàng mới tối đa 300 triệu đồng [1].', cites: [S('dq1', 'CH-009')],
        ret: [S('dq1', 'CH-009'), S('dq1', 'CH-007'), S('dq2', 'CH-101'), S('dq1', 'CH-006'), S('dq1', 'CH-005')],
        grade: { a: 'pass', by: 'Nguyễn Lan', at: '2026-11-30T16:31' } },
      { qid: 'Q-003', r: 1, st: 'done', ans: 'Khách hàng cần CCCD gắn chip, xác thực eKYC trên ứng dụng [1][2] và ký hợp đồng điện tử bằng Smart OTP [1].', cites: [S('dq1', 'CH-010'), S('dq3', 'CH-201')],
        ret: [S('dq1', 'CH-010'), S('dq3', 'CH-201'), S('dq3', 'CH-202'), S('dq1', 'CH-001'), S('dq1', 'CH-002')], grade: { a: null } }] },
    { id: 'RUN-016', set: 'ES-01', v: 1, at: '2026-11-30T14:09', by: 'Nguyễn Lan', scope: 'all', topK: 5, results: [
      /* Case 3: Điều 4 is missing from the top 5 */
      { qid: 'Q-001', r: 1, st: 'done', ans: 'Các đoạn truy xuất được không nêu điều kiện tài sản bảo đảm của khoản vay số. Hạn mức cho vay tối đa là 500 triệu đồng/khách hàng [1].', cites: [S('dq1', 'CH-007', OLD6)],
        ret: [S('dq1', 'CH-007', OLD6), S('dq1', 'CH-002', { ver: 'v2.3' }), S('dq1', 'CH-001', { ver: 'v2.3' }), S('dq2', 'CH-101'), S('dq1', 'CH-006', { ver: 'v2.3' })], grade: { a: null } },
      { qid: 'Q-002', r: 1, st: 'done', ans: 'Hạn mức cho vay tối đa là 500 triệu đồng/khách hàng [1].', cites: [S('dq1', 'CH-007', OLD6)],
        ret: [S('dq1', 'CH-007', OLD6), S('dq2', 'CH-101'), S('dq1', 'CH-006', { ver: 'v2.3' }), C5o, S('dq1', 'CH-001', { ver: 'v2.3' })],
        grade: { a: 'pass', by: 'Nguyễn Lan', at: '2026-11-30T14:20' } }] },
    { id: 'RUN-015', set: 'ES-01', v: 1, at: '2026-11-30T10:27', by: 'Nguyễn Lan', scope: 'all', topK: 5, results: [
      { qid: 'Q-001', r: 1, st: 'done', ans: 'Khoản vay qua kênh số không yêu cầu tài sản bảo đảm [1].', cites: [C5o],
        ret: [C5o, S('dq1', 'CH-001', { ver: 'v2.3' }), S('dq1', 'CH-002', { ver: 'v2.3' }), S('dq1', 'CH-010', { ver: 'v2.3' }), S('dq3', 'CH-201')],
        grade: { a: 'pass', by: 'Nguyễn Lan', at: '2026-11-30T10:40' } },
      { qid: 'Q-002', r: 1, st: 'error', err: 'Luồng Ask/Agent không phản hồi sau 30 giây (API timeout).', cites: [], ret: [], grade: { a: null } }] },
    { id: 'RUN-009', set: 'ES-02', v: 1, at: '2026-11-21T09:00', by: 'Trần Hà', scope: ['dc1'], topK: 3, results: [
      { qid: 'Q-101', r: 1, st: 'done', ans: 'Phí thường niên thẻ Visa Platinum là 1.200.000 đồng/năm và được miễn năm đầu [1].', cites: [S('dc1', 'CH-011')],
        ret: [S('dc1', 'CH-011'), S('dc1', 'CH-012')], grade: { a: 'pass', by: 'Trần Hà', at: '2026-11-21T09:05' } },
      { qid: 'Q-102', r: 1, st: 'done', ans: 'Phí rút tiền mặt là 4% số tiền rút, tối thiểu 100.000 đồng [1].', cites: [S('dc1', 'CH-012')],
        ret: [S('dc1', 'CH-012'), S('dc1', 'CH-011')], grade: { a: 'pass', by: 'Trần Hà', at: '2026-11-21T09:06' } }] }
  ];

  /* AI suggestions per document (mock of the "Gợi ý từ tài liệu" model): question, expected answer, source chunk */
  var SUGGEST = {
    dq1: [['Thời hạn cho vay tối đa của khoản vay số là bao lâu?', '36 tháng', 'CH-006'], ['Ai phê duyệt khoản vay trên 100 triệu đồng?', 'Giám đốc Trung tâm', 'CH-007'],
      ['Khoản vay số được giải ngân vào đâu?', 'Tài khoản thanh toán của khách hàng tại MSB', 'CH-002'], ['Khoản vay số dùng cho mục đích gì?', 'Tiêu dùng cá nhân và gia đình, không dùng cho kinh doanh', 'CH-003']],
    dq2: [['Lãi suất vay tiêu dùng kênh số là bao nhiêu?', '1,8%/tháng trên dư nợ giảm dần', 'CH-101'], ['Trả nợ trước hạn mất phí bao nhiêu?', '2% số tiền trả trước, miễn phí sau 12 tháng', 'CH-102']],
    dq3: [['Cần thiết bị gì để xác thực eKYC?', 'Điện thoại có NFC và CCCD gắn chip', 'CH-201'], ['Hợp đồng tín dụng được ký thế nào?', 'Ký điện tử bằng Smart OTP', 'CH-202']],
    dc1: [['Phí thường niên thẻ Platinum có được miễn không?', 'Miễn năm đầu', 'CH-011']],
    dc2: [['Thu nhập tối thiểu để mở thẻ Platinum?', '20 triệu đồng/tháng', 'CH-021']],
    df1: [['Làm sao khóa thẻ tạm thời?', 'Trên ứng dụng, mục Thẻ', 'CH-032']]
  };

  window.EVAL_DATA = { DOCS: DOCS, QUESTIONS: QUESTIONS, SETS: SETS, RUNS: RUNS, SUGGEST: SUGGEST, snap: S };
})();
