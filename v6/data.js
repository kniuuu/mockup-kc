/* Sample data for the ECP v4 prototype. Business data (KB names, documents, content) stays in Vietnamese; system labels are English. */
(function () {
  var NOW = new Date('2026-12-03T18:30:00+07:00');
  var USERS = {
    nl: { uid: 'U-024518', name: 'Nguyễn Lan', email: 'lan.nguyen@msb.com.vn', dept: 'Khối Tín dụng', c: '' },
    tm: { uid: 'U-018233', name: 'Trần Minh', email: 'minh.tran@msb.com.vn', dept: 'Khối Nhân sự', c: 'c2' },
    lh: { uid: 'U-020417', name: 'Lê Hoa', email: 'hoa.le@msb.com.vn', dept: 'Pháp chế & Tuân thủ', c: 'c3' },
    pm: { uid: 'U-031102', name: 'Phạm Mai', email: 'mai.pham@msb.com.vn', dept: 'Khối Bán lẻ', c: 'c4' },
    hn: { uid: 'U-027560', name: 'Hoài Nam', email: 'nam.hoai@msb.com.vn', dept: 'Ngân hàng số', c: 'c2' },
    vd: { uid: 'U-015884', name: 'Vũ Dũng', email: 'dung.vu@msb.com.vn', dept: 'Vận hành', c: 'c3' },
    bt: { uid: 'U-029341', name: 'Bùi Thảo', email: 'thao.bui@msb.com.vn', dept: 'Khối Tín dụng', c: 'c4' },
    qa: { uid: 'U-F00412', name: 'Quách An', email: 'an.quach@fecredit.com.vn', dept: 'FE Credit', c: 'c3', ws: 'fe' },
    dk: { uid: 'U-S00157', name: 'Đỗ Khánh', email: 'khanh.do@msbs.com.vn', dept: 'MSB Securities', c: 'c4', ws: 'msbs' },
    sys: { name: 'System', email: '', dept: '', c: '' }
  };
  /* every user belongs to one workspace; people can only be granted access inside the KB owner's workspace */
  var WS = { hq: 'MSB Hội sở', fe: 'FE Credit', msbs: 'MSB Securities' };
  Object.keys(USERS).forEach(function (id) { USERS[id].ws = USERS[id].ws || 'hq'; });
  function ago(min) { return new Date(NOW.getTime() - min * 60000).toISOString(); }

  var KBS = [
    { id: 'credit', general: 'restricted', name: 'Quy trình tín dụng doanh nghiệp', desc: 'Bộ quy trình, quy định và hướng dẫn thẩm định cấp tín dụng cho khách hàng doanh nghiệp lớn và SME.', tags: ['Tín dụng', 'KHDN', 'SME'], icon: 'db', tone: 't1', status: 'Active', ver: 'v2.3', owner: 'nl', role: 'Owner', updated: ago(5), created: '2026-08-15T10:24:00+07:00', accessed: ago(12), docs: 24, chunks: 2840, ents: 853, rels: 492, lang: 'Vietnamese', source: 'ECM · /Tín dụng/KHDN' },
    { id: 'digital', general: 'workspace', genPerm: 'edit', name: 'Tín dụng không TSBĐ kênh số', desc: 'Quy định gói giải pháp tín dụng không tài sản bảo đảm trên kênh số cho KHCN và các quyết định sửa đổi, bổ sung.', tags: ['Tín dụng', 'Kênh số'], icon: 'phone', tone: 't2', status: 'Active', ver: 'v1.1', owner: 'nl', role: 'Owner', updated: ago(190), created: '2026-09-02T09:10:00+07:00', accessed: ago(65), docs: 9, chunks: 612, ents: 214, rels: 131, lang: 'Vietnamese', source: 'ECM · /Tín dụng/Kênh số' },
    { id: 'kyc', general: 'restricted', name: 'Chính sách KYC/AML', desc: 'Quy định nhận biết khách hàng, phòng chống rửa tiền và tài trợ khủng bố áp dụng toàn hệ thống.', tags: ['Tuân thủ', 'AML'], icon: 'shield', tone: 't3', status: 'Active', ver: 'v5.1', owner: 'lh', role: 'Collaborator', updated: ago(1440), created: '2026-03-11T14:00:00+07:00', accessed: ago(1500), docs: 31, chunks: 3920, ents: 1204, rels: 760, lang: 'Vietnamese', source: 'ECM · /Tuân thủ/KYC-AML' },
    { id: 'deposit', general: 'workspace', genPerm: 'view', name: 'Sản phẩm tiền gửi KHCN', desc: 'Biểu lãi suất, cẩm nang sản phẩm tiết kiệm, biểu phí và quy định mở tài khoản thanh toán cho khách hàng cá nhân.', tags: ['Bán lẻ', 'Tiền gửi'], icon: 'wallet', tone: 't4', status: 'Active', ver: 'v1.2', owner: 'pm', role: 'Collaborator', updated: ago(2880), created: '2026-06-20T08:30:00+07:00', accessed: ago(2950), docs: 14, chunks: 1130, ents: 402, rels: 233, lang: 'Vietnamese', source: 'S3 · ecp-landing/nhbl/tien-gui' },
    { id: 'card', general: 'restricted', name: 'Sản phẩm thẻ tín dụng', desc: 'Thông tin sản phẩm, biểu phí, ưu đãi và quy trình phát hành thẻ tín dụng cá nhân.', tags: ['Thẻ', 'Bán lẻ'], icon: 'card', tone: 't2', status: 'Active', ver: 'v0.9', owner: 'pm', role: 'Collaborator', updated: ago(4320), created: ago(21600), accessed: ago(4400), docs: 6, chunks: 288, ents: 0, rels: 0, lang: 'Vietnamese', source: 'Upload' },
    { id: 'core', general: 'workspace', genPerm: 'edit', name: 'Hướng dẫn Core Banking', desc: 'Tài liệu vận hành hệ thống Core Banking T24: giao dịch, tham số sản phẩm và xử lý sự cố.', tags: ['Vận hành', 'T24'], icon: 'server', tone: 't3', status: 'Active', ver: 'v4.2', owner: 'vd', role: 'Collaborator', updated: ago(8640), created: '2025-11-05T10:00:00+07:00', accessed: ago(10000), docs: 52, chunks: 6105, ents: 1880, rels: 1312, lang: 'Vietnamese', source: 'Confluence · OPS' },
    { id: 'faq', general: 'workspace', genPerm: 'edit', name: 'FAQ Ngân hàng số', desc: 'Câu hỏi thường gặp về MSB mBank, eKYC, chuyển tiền và bảo mật tài khoản trực tuyến.', tags: ['FAQ', 'Kênh số'], icon: 'help', tone: 't4', status: 'Inactive', ver: 'v2.0', owner: 'hn', role: 'Collaborator', updated: ago(30240), created: '2025-09-14T10:00:00+07:00', accessed: ago(40000), docs: 4, chunks: 410, ents: 96, rels: 58, lang: 'Vietnamese', source: 'Upload' },
    { id: 'hr', general: 'workspace', genPerm: 'view', name: 'Quy định nhân sự', desc: 'Nội quy lao động, chính sách lương thưởng, nghỉ phép và đào tạo dành cho cán bộ nhân viên.', tags: ['Nhân sự'], icon: 'users', tone: 't1', status: 'Active', ver: 'v1.4', owner: 'tm', role: 'Workspace', updated: ago(11520), created: '2026-01-08T10:00:00+07:00', accessed: ago(20000), docs: 18, chunks: 1460, ents: 380, rels: 244, lang: 'Vietnamese', source: 'ECM · /Nhân sự' }
  ];

  /* ---------- documents ---------- */
  var DOCS = {
    credit: [
      { id: 'd1', name: 'Quy định cấp tín dụng đối với KHDN', type: 'PDF', pages: 48, src: 'ECM', status: 'Published', ver: 'v3', updated: ago(5), by: 'nl', chunks: 412, size: '2.4 MB' },
      { id: 'd2', name: 'Hướng dẫn thẩm định hồ sơ vay vốn lưu động', type: 'DOCX', pages: 22, src: 'ECM', status: 'Published', ver: 'v2', updated: ago(1440), by: 'bt', chunks: 186, size: '640 KB' },
      { id: 'd3', name: 'Quy trình phê duyệt tín dụng cấp Hội đồng', type: 'PDF', pages: 16, src: 'ECM', status: 'Draft', ver: 'v3', updated: ago(130), by: 'nl', chunks: 142, size: '1.1 MB', draft: true },
      { id: 'd4', name: 'Đào tạo: Sản phẩm tín dụng SME 2024', type: 'PPTX', pages: 34, src: 'Upload', status: 'Published', ver: 'v1', updated: ago(7200), by: 'bt', chunks: 98, size: '5.8 MB' },
      { id: 'd5', name: 'Biểu mẫu đánh giá xếp hạng tín dụng nội bộ', type: 'XLSX', pages: 6, src: 'ECM', status: 'Processing', ver: 'v1', updated: ago(8), by: 'sys', chunks: 0, size: '310 KB' },
      { id: 'd6', name: 'Mẫu tờ trình đề xuất hạn mức', type: 'DOCX', pages: 8, src: 'ECM', status: 'Published', ver: 'v2', updated: ago(10080), by: 'nl', chunks: 44, size: '220 KB' },
      { id: 'd7', name: 'Thông tư 39/2016/TT-NHNN', type: 'PDF', pages: 30, src: 'Legal portal', status: 'Published', ver: 'v1', updated: ago(43200), by: 'lh', chunks: 265, size: '890 KB' },
      { id: 'd8', name: 'Quyết định sửa đổi hạn mức SME 2026', type: 'PDF', pages: 4, src: 'Upload', status: 'Failed', ver: 'v1', updated: ago(95), by: 'nl', chunks: 0, size: '1.9 MB', err: 'Scanned PDF without a text layer. Run OCR and reprocess.' }
    ]
  };
  var MORE = ['Quy định tài sản bảo đảm', 'Hướng dẫn phân loại nợ và trích lập dự phòng', 'Quy trình giải ngân khoản vay KHDN', 'Chính sách khách hàng FDI', 'Hướng dẫn thẩm định phương án kinh doanh', 'Quy định bảo lãnh ngân hàng', 'Quy trình tái thẩm định định kỳ', 'Hướng dẫn chấm điểm xếp hạng tín dụng', 'Quy định cho vay hợp vốn', 'Danh mục ngành hạn chế cấp tín dụng', 'Quy trình xử lý nợ quá hạn', 'Hướng dẫn tài trợ thương mại', 'Biểu phí dịch vụ tín dụng KHDN', 'Quy định giới hạn tín dụng theo nhóm khách hàng liên quan', 'Mẫu hợp đồng tín dụng hạn mức', 'Câu hỏi thường gặp về thẩm định SME'];
  MORE.forEach(function (n, i) { DOCS.credit.push({ id: 'd' + (9 + i), name: n, type: ['PDF', 'DOCX', 'PDF', 'PDF'][i % 4], pages: 6 + (i * 7) % 40, src: i % 3 ? 'ECM' : 'Upload', status: 'Published', ver: 'v' + (1 + i % 3), updated: ago(2000 + i * 1700), by: ['nl', 'bt', 'lh'][i % 3], chunks: 40 + (i * 37) % 200, size: (200 + i * 130) + ' KB' }); });
  function genDocs(kb, names) { DOCS[kb] = names.map(function (n, i) { return { id: 'd' + (i + 1), name: n, type: i % 2 ? 'DOCX' : 'PDF', pages: 5 + i * 3, src: 'ECM', status: 'Published', ver: 'v1', updated: ago(3000 + i * 900), by: 'sys', chunks: 50 + i * 12, size: (300 + i * 90) + ' KB' }; }); }
  genDocs('digital', ['Quy định Gói giải pháp tín dụng không TSBĐ trên kênh số', 'Quyết định sửa đổi bổ sung lần 1', 'Quyết định sửa đổi bổ sung lần 2', 'Hướng dẫn chấm điểm tự động', 'Biểu lãi suất vay tiêu dùng online', 'Quy trình giải ngân tự động', 'Câu hỏi thường gặp vay online', 'Điều khoản sử dụng dịch vụ', 'Chính sách xử lý nợ kênh số']);
  genDocs('kyc', ['Quy định nhận biết khách hàng', 'Quy trình báo cáo giao dịch đáng ngờ', 'Danh sách đen và danh sách cảnh báo', 'Hướng dẫn đánh giá rủi ro khách hàng', 'Luật Phòng, chống rửa tiền 2022', 'Thông tư 09/2023/TT-NHNN']);
  genDocs('deposit', ['Biểu lãi suất tiết kiệm', 'Cẩm nang sản phẩm tiết kiệm', 'Biểu phí tài khoản thanh toán', 'Quy định mở tài khoản']);
  genDocs('card', ['Thể lệ ưu đãi thẻ 2026', 'Biểu phí thẻ tín dụng', 'Quy trình phát hành thẻ']);
  genDocs('core', ['Hướng dẫn giao dịch tiền gửi T24', 'Tham số sản phẩm vay', 'Xử lý sự cố cuối ngày']);
  genDocs('faq', ['FAQ mBank', 'FAQ eKYC']);
  genDocs('hr', ['Nội quy lao động', 'Chính sách lương thưởng', 'Quy định nghỉ phép']);
  /* pad every KB to its document count so list, KPIs and status counts agree */
  KBS.forEach(function (k) { var ds = DOCS[k.id], n = ds.length; for (var i = n; i < k.docs; i++) ds.push({ id: 'd' + (i + 1), name: 'Công văn hướng dẫn số ' + (180 + i * 7) + '/2026/' + k.id.toUpperCase(), type: i % 3 ? 'PDF' : 'DOCX', pages: 3 + i % 9, src: ds[0].src, status: 'Published', ver: 'v1', updated: ago(5000 + i * 1300), by: 'sys', chunks: 24 + i % 30, size: (150 + i * 11) + ' KB' }); });
  function setSt(kb, id, st, extra) { var d = DOCS[kb].filter(function (x) { return x.id === id; })[0]; d.status = st; d.chunks = 0; d.updated = ago(st === 'Failed' ? 2900 : 20); for (var k in extra || {}) d[k] = extra[k]; }
  setSt('credit', 'd14', 'Queued'); setSt('credit', 'd20', 'Processing');
  setSt('kyc', 'd7', 'Processing'); setSt('kyc', 'd8', 'Processing'); setSt('kyc', 'd9', 'Queued'); setSt('kyc', 'd10', 'Queued'); setSt('kyc', 'd11', 'Queued');
  setSt('card', 'd3', 'Failed', { err: 'File is password-protected. Upload an unlocked copy.', updated: ago(7100) });
  setSt('core', 'd2', 'Failed', { err: 'Extraction timed out after 15 minutes. Retry or split the document.' });
  DOCS.credit.filter(function (d) { return d.id === 'd8'; })[0].updated = ago(95);
  /* validity (Hiệu lực / Hết hiệu lực): whether the document is still used in the KB; separate from publish and processing status */
  Object.keys(DOCS).forEach(function (kb) { DOCS[kb].forEach(function (d) { d.active = true; }); });
  [['credit', 'd4'], ['credit', 'd12'], ['kyc', 'd3'], ['digital', 'd2']].forEach(function (x) { var d = DOCS[x[0]].filter(function (y) { return y.id === x[1]; })[0]; if (d) d.active = false; });
  /* links between documents (same as the cross-document links of the lexical graph): links = outgoing, inl = incoming */
  [['d8', 'amends', 'd1', 'Điều 8'], ['d1', 'based_on', 'd7', '']].forEach(function (x) { var c = DOCS.credit, f = c.filter(function (d) { return d.id === x[0]; })[0], o = c.filter(function (d) { return d.id === x[2]; })[0]; (f.links = f.links || []).push({ t: x[1], to: o.id, art: x[3] }); (o.inl = o.inl || []).push({ t: x[1], from: f.id, art: x[3] }); });

  /* ---------- sample document content (d1) as chunks ---------- */
  var CHUNKS = [
    { id: 'CH-001', h: 'Chương I. Quy định chung', p: 1, tok: 186, t: 'Quy định này quy định về việc cấp tín dụng đối với khách hàng doanh nghiệp tại MSB, bao gồm cho vay, bảo lãnh, chiết khấu và các hình thức cấp tín dụng khác theo quy định của pháp luật.' },
    { id: 'CH-002', h: 'Điều 3. Đối tượng áp dụng', p: 2, tok: 142, t: 'Quy định áp dụng đối với khách hàng doanh nghiệp lớn và khách hàng doanh nghiệp vừa và nhỏ (SME). SME là doanh nghiệp có doanh thu năm dưới 200 tỷ đồng.' },
    { id: 'CH-003', h: 'Điều 8. Hạn mức tín dụng', p: 6, tok: 228, t: 'Hạn mức tín dụng tối đa cho một khách hàng SME không vượt quá 15% vốn tự có của ngân hàng. Khoản cấp tín dụng vượt hạn mức phải được Hội đồng tín dụng phê duyệt.' },
    { id: 'CH-004', h: 'Điều 9. Điều kiện cấp tín dụng', p: 7, tok: 201, t: 'Khách hàng có năng lực pháp luật, có phương án sử dụng vốn khả thi và khả năng tài chính để trả nợ. Báo cáo tài chính 2 năm gần nhất phải được kiểm toán đối với khách hàng doanh nghiệp lớn.' },
    { id: 'CH-005', h: 'Điều 10. Chỉ tiêu tài chính', p: 8, tok: 175, t: 'Hệ số nợ trên vốn chủ sở hữu không vượt quá 3 lần. Vòng quay vốn lưu động được dùng để xác định nhu cầu vốn lưu động của khách hàng.' },
    { id: 'CH-006', h: 'Điều 11. Phân cấp phê duyệt', p: 9, tok: 196, t: 'Khoản cấp tín dụng đến 50 tỷ đồng do Giám đốc Vùng phê duyệt. Với SME vừa có doanh thu từ 50 đến 200 tỷ đồng, khoản vượt hạn mức do Hội đồng tín dụng Vùng phê duyệt.' },
    { id: 'CH-007', h: 'Điều 12. Phê duyệt cấp Hội đồng', p: 10, tok: 164, t: 'Khoản cấp tín dụng trên 50 tỷ đồng do Hội đồng tín dụng Hội sở phê duyệt. Hội đồng họp tối thiểu hai lần mỗi tháng.' },
    { id: 'CH-008', h: 'Điều 25. Hiệu lực thi hành', p: 46, tok: 98, t: 'Quy định có hiệu lực từ ngày 01/07/2026 và thay thế Quy định số 1520/2024/QĐ-TGĐ. Căn cứ Thông tư 39/2016/TT-NHNN.' }
  ];

  /* ---------- knowledge graph (instances) ---------- */
  var TYPES = {
    doc: { label: 'Văn bản', k: 'k5' }, clause: { label: 'Điều khoản', k: 'k1' }, seg: { label: 'Phân khúc KH', k: 'k2' },
    appr: { label: 'Cấp phê duyệt', k: 'k3' }, file: { label: 'Hồ sơ', k: 'k4' }, metric: { label: 'Chỉ tiêu tài chính', k: 'k6' }
  };
  var NODES = [
    { id: 'n1', n: 'Quy định cấp tín dụng KHDN', type: 'doc', doc: 'd1', ch: 'CH-001', x: 120, y: 90 },
    { id: 'n2', n: 'Điều 8 – Hạn mức tín dụng', type: 'clause', doc: 'd1', ch: 'CH-003', x: 330, y: 170 },
    { id: 'n3', n: 'Điều 12 – Phê duyệt cấp Hội đồng', type: 'clause', doc: 'd3', ch: 'CH-007', x: 330, y: 330 },
    { id: 'n4', n: 'Hội đồng tín dụng Hội sở', type: 'appr', doc: 'd3', ch: 'CH-007', x: 560, y: 360 },
    { id: 'n5', n: 'Giám đốc Vùng', type: 'appr', doc: 'd1', ch: 'CH-006', x: 600, y: 240 },
    { id: 'n6', n: 'SME', type: 'seg', doc: 'd1', ch: 'CH-002', x: 560, y: 110 },
    { id: 'n7', n: 'Khách hàng doanh nghiệp lớn', type: 'seg', doc: 'd1', ch: 'CH-002', x: 140, y: 250 },
    { id: 'n8', n: 'Hồ sơ vay vốn lưu động', type: 'file', doc: 'd2', ch: 'CH-004', x: 790, y: 90 },
    { id: 'n9', n: 'Báo cáo tài chính 2 năm', type: 'file', doc: 'd2', ch: 'CH-004', x: 800, y: 230 },
    { id: 'n10', n: 'Vốn tự có', type: 'metric', doc: 'd1', ch: 'CH-003', x: 450, y: 40 },
    { id: 'n11', n: 'Thông tư 39/2016/TT-NHNN', type: 'doc', doc: 'd7', ch: 'CH-008', x: 130, y: 400 },
    { id: 'n12', n: 'Vòng quay vốn lưu động', type: 'metric', doc: 'd2', ch: 'CH-005', x: 790, y: 370 }
  ];
  var EDGES = [
    { id: 'e1', s: 'n2', r: 'Thuộc', o: 'n1', doc: 'd1', ch: 'CH-003', conf: 0.97 },
    { id: 'e2', s: 'n2', r: 'Áp dụng cho', o: 'n6', doc: 'd1', ch: 'CH-003', conf: 0.94 },
    { id: 'e3', s: 'n2', r: 'Giới hạn bởi', o: 'n10', doc: 'd1', ch: 'CH-003', conf: 0.91 },
    { id: 'e4', s: 'n3', r: 'Phê duyệt bởi', o: 'n4', doc: 'd3', ch: 'CH-007', conf: 0.96 },
    { id: 'e5', s: 'n2', r: 'Phê duyệt bởi', o: 'n5', doc: 'd1', ch: 'CH-006', conf: 0.72 },
    { id: 'e6', s: 'n6', r: 'Cần có', o: 'n8', doc: 'd2', ch: 'CH-004', conf: 0.88 },
    { id: 'e7', s: 'n7', r: 'Cần có', o: 'n9', doc: 'd1', ch: 'CH-004', conf: 0.9 },
    { id: 'e8', s: 'n1', r: 'Căn cứ', o: 'n11', doc: 'd1', ch: 'CH-008', conf: 0.99 },
    { id: 'e9', s: 'n3', r: 'Thuộc', o: 'n1', doc: 'd3', ch: 'CH-007', conf: 0.93 },
    { id: 'e10', s: 'n8', r: 'Giới hạn bởi', o: 'n12', doc: 'd2', ch: 'CH-005', conf: 0.67 },
    { id: 'e11', s: 'n7', r: 'Thuộc', o: 'n1', doc: 'd1', ch: 'CH-002', conf: 0.86 }
  ];

  /* ---------- ontology (types) ---------- */
  var ONT = {
    ents: [
      { n: 'Văn bản', d: 'Văn bản pháp lý hoặc nội bộ', props: [['Số hiệu', 'Text'], ['Ngày hiệu lực', 'Date'], ['Cơ quan ban hành', 'Text']] },
      { n: 'Điều khoản', d: 'Một điều, khoản trong văn bản', props: [['Số điều', 'Number'], ['Tiêu đề', 'Text']] },
      { n: 'Phân khúc KH', d: 'Nhóm khách hàng theo quy mô', props: [['Ngưỡng doanh thu', 'Number']] },
      { n: 'Cấp phê duyệt', d: 'Cá nhân hoặc hội đồng có thẩm quyền', props: [['Hạn mức phê duyệt', 'Number'], ['Cấp', 'Enum']] },
      { n: 'Hồ sơ', d: 'Tài liệu khách hàng phải cung cấp', props: [['Bắt buộc', 'Boolean']] },
      { n: 'Chỉ tiêu tài chính', d: 'Chỉ số đánh giá năng lực tài chính', props: [['Đơn vị', 'Text'], ['Ngưỡng', 'Number']] }
    ],
    rels: [
      { n: 'Thuộc', d: 'Phần tử nằm trong văn bản', props: [] },
      { n: 'Áp dụng cho', d: 'Điều khoản áp dụng cho phân khúc', props: [['Từ ngày', 'Date']] },
      { n: 'Phê duyệt bởi', d: 'Thẩm quyền phê duyệt', props: [['Hạn mức tối đa', 'Number']] },
      { n: 'Giới hạn bởi', d: 'Ràng buộc bởi chỉ tiêu', props: [['Tỷ lệ', 'Number']] },
      { n: 'Cần có', d: 'Hồ sơ bắt buộc', props: [] },
      { n: 'Căn cứ', d: 'Văn bản làm căn cứ pháp lý', props: [] }
    ],
    triples: [['Điều khoản', 'Thuộc', 'Văn bản'], ['Điều khoản', 'Áp dụng cho', 'Phân khúc KH'], ['Điều khoản', 'Phê duyệt bởi', 'Cấp phê duyệt'], ['Điều khoản', 'Giới hạn bởi', 'Chỉ tiêu tài chính'], ['Phân khúc KH', 'Cần có', 'Hồ sơ'], ['Văn bản', 'Căn cứ', 'Văn bản'], ['Hồ sơ', 'Giới hạn bởi', 'Chỉ tiêu tài chính']]
  };

  /* ---------- metadata definition ---------- */
  var META = [
    { n: 'Document title', k: 'title', t: 'Text', req: true, sys: true, d: 'Full title as printed on the document.' },
    { n: 'Document number', k: 'doc_number', t: 'Text', req: true, sys: true, d: 'Official reference number, e.g. 1520/2024/QĐ-TGĐ.' },
    { n: 'Document type', k: 'doc_type', t: 'Enum', req: true, sys: true, d: 'Regulation, Guideline, Circular, Form, Training.', opts: ['Quy định', 'Hướng dẫn', 'Thông tư', 'Biểu mẫu', 'Đào tạo'] },
    { n: 'Issuing unit', k: 'issuer', t: 'Text', req: true, sys: true, d: 'Department or authority that issued the document.' },
    { n: 'Effective date', k: 'effective_date', t: 'Date', req: true, sys: true, d: 'Date the document takes effect.' },
    { n: 'Confidentiality', k: 'confidentiality', t: 'Enum', req: true, sys: true, d: 'Public, Internal, Confidential, Restricted.', opts: ['Công khai', 'Nội bộ', 'Mật', 'Tuyệt mật'] },
    { n: 'Expiry date', k: 'expiry_date', t: 'Date', req: false, d: 'Date the document stops applying, if known.' },
    { n: 'Customer segment', k: 'segment', t: 'Enum', req: false, d: 'Segments the document applies to.', opts: ['KHDN lớn', 'SME', 'FDI'] },
    { n: 'Replaces', k: 'replaces', t: 'Text', req: false, d: 'Number of the document this one replaces.' },
    { n: 'Keywords', k: 'keywords', t: 'List', req: false, d: 'Free keywords used to improve search.' }
  ];
  var DOCMETA = { title: 'Quy định cấp tín dụng đối với khách hàng doanh nghiệp', doc_number: '2045/2026/QĐ-TGĐ', doc_type: 'Quy định', issuer: 'Khối Tín dụng', effective_date: '2026-07-01', confidentiality: 'Nội bộ', expiry_date: '', segment: 'KHDN lớn, SME', replaces: '1520/2024/QĐ-TGĐ', keywords: 'hạn mức, phê duyệt, SME' };

  /* ---------- AI issues ---------- */
  var ISSUES = [
    { id: 'ISS-104', sev: 'high', type: 'Contradiction', t: 'Conflicting credit limit for SME customers', doc: 'd1', ch: 'CH-003', d: 'Điều 8 sets the SME limit at 15% of equity, while the 2026 amendment (d8) sets it at 12%. Both documents are marked as effective.', fix: 'Mark d1 Điều 8 as superseded once d8 is processed, or set an expiry date on the old clause.' },
    { id: 'ISS-103', sev: 'high', type: 'Contradiction', t: 'Two approval levels for loans between 50 and 200 billion VND', doc: 'd1', ch: 'CH-006', d: 'Điều 11 assigns approval to the Regional Credit Council, while Điều 12 in d3 assigns loans above 50 billion VND to the Head Office Credit Council.', fix: 'Clarify which clause takes priority and correct the relationship "Phê duyệt bởi".' },
    { id: 'ISS-101', sev: 'high', type: 'Outdated', t: 'Document references a replaced regulation', doc: 'd2', ch: 'CH-004', d: 'The guideline still cites Quy định 1520/2024/QĐ-TGĐ, which was replaced on 01/07/2026.', fix: 'Update the reference or attach the new regulation number in metadata "Replaces".' },
    { id: 'ISS-099', sev: 'high', type: 'Low-confidence extraction', t: 'Relationship extracted with 67% confidence', doc: 'd2', ch: 'CH-005', d: '"Hồ sơ vay vốn lưu động — Giới hạn bởi → Vòng quay vốn lưu động" was extracted with low confidence.', fix: 'Review the triple in Knowledge Correction and confirm or delete it.' },
    { id: 'ISS-098', sev: 'high', type: 'Processing failed', t: 'Scanned document has no text layer', doc: 'd8', ch: '', d: 'The amendment could not be parsed, so its content is missing from search and the graph.', fix: 'Run OCR and reprocess the document in Construction.' },
    { id: 'ISS-096', sev: 'medium', type: 'Missing metadata', t: 'Effective date is empty', doc: 'd4', ch: '', d: 'Required field "Effective date" has no value.', fix: 'Fill in the field in Document Detail › Metadata.' },
    { id: 'ISS-095', sev: 'medium', type: 'Duplicate', t: 'Two chunks with near-identical content', doc: 'd6', ch: '', d: 'Chunks CH-012 and CH-019 are 96% similar.', fix: 'Merge the chunks or exclude one from search.' },
    { id: 'ISS-094', sev: 'medium', type: 'Broken reference', t: 'Reference to a document not in this KB', doc: 'd1', ch: 'CH-008', d: 'Thông tư 22/2019/TT-NHNN is cited but not available in the KB.', fix: 'Upload the circular or remove the reference.' },
    { id: 'ISS-092', sev: 'medium', type: 'Missing metadata', t: 'Confidentiality not set', doc: 'd7', ch: '', d: 'Required field "Confidentiality" has no value.', fix: 'Fill in the field in Document Detail › Metadata.' },
    { id: 'ISS-090', sev: 'medium', type: 'Ontology mismatch', t: 'Entity without a matching type', doc: 'd4', ch: '', d: '"Gói tín dụng SME xanh" was extracted without an Entity Type.', fix: 'Assign a type or add a new Entity Type in Ontology.' },
    { id: 'ISS-088', sev: 'low', type: 'Formatting', t: 'Table split across two chunks', doc: 'd1', ch: 'CH-005', d: 'A financial ratio table is split between two chunks, which can reduce answer quality.', fix: 'Adjust chunking so the table stays in one chunk.' },
    { id: 'ISS-087', sev: 'low', type: 'Missing metadata', t: 'No keywords', doc: 'd6', ch: '', d: 'Optional field "Keywords" is empty.', fix: 'Add keywords to improve search.' },
    { id: 'ISS-085', sev: 'low', type: 'Duplicate', t: 'Same document uploaded twice', doc: 'd4', ch: '', d: 'A copy of the training deck was uploaded on 12/11/2026.', fix: 'Remove the duplicate from Sources.' }
  ];

  /* ---------- construction jobs ---------- */
  var JOBS = [
    { id: 'JOB-1288', name: 'Incremental sync · ECM /Tín dụng/KHDN', trig: 'Scheduled', by: 'sys', start: ago(14), prog: 64, docs: [['Biểu mẫu đánh giá xếp hạng tín dụng nội bộ', 'Extracting'], ['Quy định tài sản bảo đảm', 'Done'], ['Quy trình giải ngân khoản vay KHDN', 'Done'], ['Hướng dẫn tài trợ thương mại', 'Chunking'], ['Quy định bảo lãnh ngân hàng', 'Queued']] },
    { id: 'JOB-1289', name: 'Re-extract knowledge · 2 documents', trig: 'Manual', by: 'nl', start: ago(4), prog: 0, docs: [['Quy trình phê duyệt tín dụng cấp Hội đồng', 'Queued'], ['Quy định cấp tín dụng đối với KHDN', 'Queued']] }
  ];
  var HIST = [
    { id: 'JOB-1287', name: 'Upload · 1 document', st: 'Failed', n: 1, ok: 0, start: ago(95), dur: '0m 42s', by: 'nl', note: 'Quyết định sửa đổi hạn mức SME 2026: scanned PDF without a text layer.' },
    { id: 'JOB-1286', kb: 'credit', name: 'Index · 3 documents', kind: 'index', wait: 'lex', st: 'Completed', n: 3, ok: 3, start: ago(120), dur: '3m 12s', by: 'nl', docs: [['Hướng dẫn phân loại nợ và trích lập dự phòng', 'Done'], ['Chính sách khách hàng FDI', 'Done'], ['Danh mục ngành hạn chế cấp tín dụng', 'Done']] },
    { id: 'JOB-1285', kb: 'credit', name: 'Index · 2 documents', kind: 'index', wait: 'lex', st: 'Completed', n: 2, ok: 2, start: ago(180), dur: '2m 05s', by: 'bt', docs: [['Quy định tài sản bảo đảm', 'Done'], ['Quy định cho vay hợp vốn', 'Done']] },
    { id: 'JOB-1284', name: 'Incremental sync · ECM /Tín dụng/KHDN', st: 'Completed', n: 6, ok: 6, start: ago(1450), dur: '4m 10s', by: 'sys' },
    { id: 'JOB-1279', name: 'Re-extract knowledge · ontology v3', st: 'Completed', n: 24, ok: 24, start: ago(2900), dur: '18m 05s', by: 'nl' },
    { id: 'JOB-1271', name: 'Incremental sync · ECM /Tín dụng/KHDN', st: 'Partial', n: 8, ok: 7, start: ago(4350), dur: '6m 31s', by: 'sys', note: '1 document timed out during extraction and was retried in JOB-1272.' },
    { id: 'JOB-1265', name: 'Upload · 3 documents', st: 'Completed', n: 3, ok: 3, start: ago(7300), dur: '2m 02s', by: 'bt' },
    { id: 'JOB-1258', name: 'Full rebuild', st: 'Completed', n: 22, ok: 22, start: ago(14400), dur: '41m 47s', by: 'nl' },
    { id: 'JOB-1250', name: 'Incremental sync · ECM /Tín dụng/KHDN', st: 'Cancelled', n: 5, ok: 2, start: ago(20200), dur: '1m 15s', by: 'nl' }
  ];

  /* ---------- versions ---------- */
  var VERS = [
    { v: 'v2.3', at: ago(4380), by: 'nl', st: 'Current', note: 'Thêm Quy trình phê duyệt cấp Hội đồng, hiệu chỉnh 6 quan hệ phê duyệt.', chg: [['Add', 'Quy trình phê duyệt tín dụng cấp Hội đồng', 'Document'], ['Add', 'Điều 15 – Hạn mức cấp tín dụng SME', 'Entity'], ['Edit', 'Hồ sơ vay vốn — thuộc → Quy trình thẩm định', 'Relationship'], ['Add', 'Hội đồng tín dụng — phê duyệt → Khoản vay > 50 tỷ', 'Relationship'], ['Delete', 'Phụ lục 03 (bản cũ)', 'Entity'], ['Edit', 'Tài sản bảo đảm: thêm thuộc tính Tỷ lệ cho vay', 'Entity']], ch: { docs: '+1 / ~2', ents: '+18', rels: '+11 / −3' } },
    { v: 'v2.2', at: ago(39600), by: 'nl', st: 'Archived', note: 'Cập nhật hướng dẫn thẩm định vốn lưu động.', chg: [['Edit', 'Hướng dẫn thẩm định hồ sơ vay vốn lưu động', 'Document'], ['Add', 'Vòng quay vốn lưu động', 'Entity'], ['Add', 'Vốn lưu động — tính theo → Vòng quay vốn', 'Relationship']], ch: { docs: '~1', ents: '+6', rels: '+4' } },
    { v: 'v2.1', at: ago(68400), by: 'bt', st: 'Archived', note: 'Hiệu chỉnh hạn mức SME theo AI Issues.', chg: [['Edit', 'Hạn mức tín dụng SME: 15% → 12% vốn tự có', 'Entity'], ['Delete', 'SME — áp dụng → Hạn mức cũ', 'Relationship'], ['Add', 'Điều 8 — quy định → Hạn mức SME', 'Relationship']], ch: { docs: '~1', ents: '+2 / −1', rels: '+3 / −2' } },
    { v: 'v2.0', at: ago(98000), by: 'nl', st: 'Archived', note: 'Bổ sung ontology Tín dụng doanh nghiệp v2.', chg: [['Add', 'Ontology Tín dụng doanh nghiệp v2', 'Ontology'], ['Add', '4 tài liệu sửa đổi', 'Document'], ['Edit', 'Quan hệ thay thế giữa các văn bản', 'Relationship']], ch: { docs: '+4', ents: '+212', rels: '+140' } },
    { v: 'v1.1', at: ago(126000), by: 'nl', st: 'Archived', note: 'Thêm Thông tư 39/2016/TT-NHNN.', chg: [['Add', 'Thông tư 39/2016/TT-NHNN', 'Document'], ['Add', 'Thông tư 39 — quy định → Cho vay', 'Relationship']], ch: { docs: '+1', ents: '+41', rels: '+22' } },
    { v: 'v1.0', at: ago(155000), by: 'nl', st: 'Archived', note: 'Phiên bản đầu tiên.', chg: [['Add', '15 tài liệu ban đầu', 'Document'], ['Add', '574 entities và 312 relationships', 'Graph']], ch: { docs: '+15', ents: '+574', rels: '+312' } }
  ];
  /* what each published version of the credit KB changed, with before / after values: Versions › Compare shows these diffs */
  var QD = 'Quy định cấp tín dụng đối với KHDN', HD = 'Hướng dẫn thẩm định hồ sơ vay vốn lưu động', QT = 'Quy trình phê duyệt tín dụng cấp Hội đồng', TT = 'Thông tư 39/2016/TT-NHNN';
  var VDET = {
    'v2.3': [
      { act: 'Added', obj: 'Document', target: QT, diff: { kind: 'new', doc: { name: QT, type: 'PDF', size: '1,1 MB', pages: 18 }, meta: [['Số hiệu', 'QT-TD-021'], ['Loại văn bản', 'Quy trình'], ['Ngày hiệu lực', '01/12/2026'], ['Cơ quan ban hành', 'Khối Tín dụng']],
        preview: [['Điều 1. Phạm vi', 'Quy trình áp dụng cho các khoản cấp tín dụng doanh nghiệp vượt thẩm quyền Giám đốc Vùng.'], ['Điều 4. Hội đồng tín dụng', 'Hội đồng tín dụng phê duyệt khoản vay trên 50 tỷ đồng; họp hằng tuần, tối thiểu 3/5 thành viên.']] } },
      { act: 'Added', obj: 'Entity', target: 'Điều 15 – Hạn mức cấp tín dụng SME', diff: { kind: 'fields', rows: [['Name', '', 'Điều 15 – Hạn mức cấp tín dụng SME'], ['Entity type', '', 'Điều khoản'], ['Nội dung', '', 'Hạn mức cấp tín dụng cho một khách hàng SME tối đa 12% vốn tự có của MSB.'], ['Source document', '', QD]] } },
      { act: 'Edited', obj: 'Relationship', title: 'Hồ sơ vay vốn', target: 'Hồ sơ vay vốn — thuộc → Quy trình thẩm định', diff: { kind: 'fields', rows: [['Source entity', 'Hồ sơ vay vốn', 'Hồ sơ vay vốn'], ['Relationship type', 'liên quan', 'thuộc'], ['Target entity', 'Quy trình thẩm định', 'Quy trình thẩm định'], ['Source document', HD, HD]] } },
      { act: 'Added', obj: 'Relationship', title: 'Hội đồng tín dụng', target: 'Hội đồng tín dụng — phê duyệt → Khoản vay > 50 tỷ', diff: { kind: 'fields', rows: [['Source entity', '', 'Hội đồng tín dụng'], ['Relationship type', '', 'phê duyệt'], ['Target entity', '', 'Khoản vay > 50 tỷ'], ['Source document', '', QT]] } },
      { act: 'Deleted', obj: 'Entity', target: 'Phụ lục 03 (bản cũ)', diff: { kind: 'fields', rows: [['Name', 'Phụ lục 03 (bản cũ)', ''], ['Entity type', 'Phụ lục', ''], ['Source document', QD, '']] } },
      { act: 'Edited', obj: 'Entity', target: 'Tài sản bảo đảm', diff: { kind: 'fields', rows: [['Name', 'Tài sản bảo đảm', 'Tài sản bảo đảm'], ['Entity type', 'Khái niệm', 'Khái niệm'], ['Tỷ lệ cho vay', '', 'Tối đa 70% giá trị tài sản bảo đảm'], ['Source document', QD, QD]] } }
    ],
    'v2.2': [
      { act: 'Updated', obj: 'Document', target: HD, diff: { kind: 'text', secs: [
        ['Mục 2. Hồ sơ đề nghị vay vốn', 'Khách hàng nộp báo cáo tài chính 2 năm gần nhất và kế hoạch sử dụng vốn.', 'Khách hàng nộp báo cáo tài chính 2 năm gần nhất và kế hoạch sử dụng vốn.'],
        ['Mục 3. Xác định nhu cầu vốn lưu động', 'Nhu cầu vốn lưu động bằng doanh thu kế hoạch chia số vòng quay vốn lưu động của năm trước.', 'Nhu cầu vốn lưu động bằng chi phí hoạt động kế hoạch chia số vòng quay vốn lưu động bình quân 2 năm gần nhất, trừ vốn tự có tham gia.'],
        ['Mục 5. Thời hạn cho vay', 'Thời hạn mỗi khoản giải ngân tối đa 6 tháng.', 'Thời hạn mỗi khoản giải ngân tối đa 9 tháng, không vượt chu kỳ kinh doanh.']] } },
      { act: 'Added', obj: 'Entity', target: 'Vòng quay vốn lưu động', diff: { kind: 'fields', rows: [['Name', '', 'Vòng quay vốn lưu động'], ['Entity type', '', 'Chỉ tiêu tài chính'], ['Công thức', '', 'Doanh thu thuần / Vốn lưu động bình quân'], ['Source document', '', HD]] } },
      { act: 'Added', obj: 'Relationship', title: 'Vốn lưu động', target: 'Vốn lưu động — tính theo → Vòng quay vốn', diff: { kind: 'fields', rows: [['Source entity', '', 'Vốn lưu động'], ['Relationship type', '', 'tính theo'], ['Target entity', '', 'Vòng quay vốn'], ['Source document', '', HD]] } }
    ],
    'v2.1': [
      { act: 'Edited', obj: 'Entity', target: 'Hạn mức tín dụng SME', diff: { kind: 'fields', rows: [['Name', 'Hạn mức tín dụng SME', 'Hạn mức tín dụng SME'], ['Entity type', 'Hạn mức', 'Hạn mức'], ['Giá trị', '15% vốn tự có', '12% vốn tự có'], ['Căn cứ', '', 'Điều 8, ' + QD], ['Source document', QD, QD]] } },
      { act: 'Deleted', obj: 'Relationship', title: 'SME', target: 'SME — áp dụng → Hạn mức cũ', diff: { kind: 'fields', rows: [['Source entity', 'SME', ''], ['Relationship type', 'áp dụng', ''], ['Target entity', 'Hạn mức cũ', '']] } },
      { act: 'Added', obj: 'Relationship', title: 'Điều 8', target: 'Điều 8 — quy định → Hạn mức SME', diff: { kind: 'fields', rows: [['Source entity', '', 'Điều 8'], ['Relationship type', '', 'quy định'], ['Target entity', '', 'Hạn mức tín dụng SME'], ['Source document', '', QD]] } }
    ],
    'v2.0': [
      { act: 'Added', obj: 'Ontology', target: 'Ontology Tín dụng doanh nghiệp v2', diff: { kind: 'fields', rows: [['Entity types', '', 'Khoản vay, Hạn mức, Cấp phê duyệt, Chỉ tiêu tài chính, Tài sản bảo đảm'], ['Relationship types', '', 'phê duyệt, áp dụng cho, quy định, thay thế, căn cứ']] } },
      { act: 'Added', obj: 'Document', target: 'Biểu mẫu đánh giá xếp hạng tín dụng nội bộ' },
      { act: 'Added', obj: 'Document', target: 'Mẫu tờ trình đề xuất hạn mức' },
      { act: 'Added', obj: 'Document', target: 'Đào tạo: Sản phẩm tín dụng SME 2024' },
      { act: 'Edited', obj: 'Relationship', title: 'Thông tư 39', target: TT + ' — căn cứ → ' + QD, diff: { kind: 'fields', rows: [['Source entity', TT, TT], ['Relationship type', 'liên quan', 'căn cứ'], ['Target entity', QD, QD], ['Source document', QD, QD]] } }
    ],
    'v1.1': [
      { act: 'Added', obj: 'Document', target: TT, diff: { kind: 'new', doc: { name: TT, type: 'PDF', size: '2,4 MB', pages: 36 }, meta: [['Số hiệu', '39/2016/TT-NHNN'], ['Loại văn bản', 'Thông tư'], ['Ngày hiệu lực', '15/03/2017'], ['Cơ quan ban hành', 'Ngân hàng Nhà nước Việt Nam']],
        preview: [['Điều 1. Phạm vi điều chỉnh', 'Thông tư này quy định về hoạt động cho vay của tổ chức tín dụng đối với khách hàng.'], ['Điều 7. Điều kiện vay vốn', 'Khách hàng có năng lực pháp luật dân sự, nhu cầu vay vốn hợp pháp, phương án sử dụng vốn khả thi.']] } },
      { act: 'Added', obj: 'Relationship', title: 'Thông tư 39', target: 'Thông tư 39 — quy định → Cho vay', diff: { kind: 'fields', rows: [['Source entity', '', 'Thông tư 39'], ['Relationship type', '', 'quy định'], ['Target entity', '', 'Cho vay'], ['Source document', '', TT]] } }
    ]
  };
  var CLOG = [
    { at: ago(60), by: 'nl', act: 'Edited', obj: 'Chunk', title: 'CH-006 · Điều 11. Phân cấp phê duyệt', target: 'Quy định cấp tín dụng đối với KHDN · CH-006', v: 'Unpublished', desc: 'Bổ sung cấp phê duyệt cho khoản vay trên 50 tỷ đồng.',
      diff: { kind: 'text', secs: [['CH-006 · Điều 11. Phân cấp phê duyệt', 'Khoản cấp tín dụng đến 50 tỷ đồng do Giám đốc Vùng phê duyệt. Với SME vừa có doanh thu từ 50 đến 200 tỷ đồng, khoản vượt hạn mức do Hội đồng tín dụng Vùng phê duyệt.', 'Khoản cấp tín dụng đến 50 tỷ đồng do Giám đốc Vùng phê duyệt; khoản trên 50 tỷ đồng trình Hội đồng tín dụng cấp cao. Với SME vừa có doanh thu từ 50 đến 200 tỷ đồng, khoản vượt hạn mức do Hội đồng tín dụng Vùng phê duyệt.']] } },
    { at: ago(120), by: 'nl', act: 'Added', obj: 'Entity', target: 'Hội đồng tín dụng cấp cao', v: 'Unpublished', desc: 'Thêm cấp phê duyệt mới cho khoản vay trên 50 tỷ đồng.',
      diff: { kind: 'fields', rows: [['Name', '', 'Hội đồng tín dụng cấp cao'], ['Entity type', '', 'Cấp phê duyệt'], ['Source document', '', 'Quy định cấp tín dụng đối với KHDN'], ['Thẩm quyền', '', 'Trên 50 tỷ đồng'], ['Thành viên', '', 'Tổng Giám đốc, Giám đốc Khối Tín dụng, Giám đốc Khối Rủi ro'], ['Tần suất họp', '', 'Hằng tuần']] } },
    { at: ago(125), by: 'bt', act: 'Edited', obj: 'Entity', target: 'Giám đốc Vùng', v: 'Unpublished', desc: 'Nâng thẩm quyền phê duyệt lên 50 tỷ đồng.',
      diff: { kind: 'fields', rows: [['Name', 'Giám đốc Vùng', 'Giám đốc Vùng'], ['Entity type', 'Cấp phê duyệt', 'Cấp phê duyệt'], ['Thẩm quyền', 'Đến 30 tỷ đồng', 'Đến 50 tỷ đồng'], ['Phạm vi', '', 'KHDN và SME'], ['Ủy quyền lại', 'Được ủy quyền cho Phó Giám đốc Vùng', ''], ['Source document', 'Quy định cấp tín dụng đối với KHDN', 'Quy định cấp tín dụng đối với KHDN']] } },
    { at: ago(128), by: 'bt', act: 'Deleted', obj: 'Entity', target: 'Phòng thẩm định Chi nhánh', v: 'Unpublished', desc: 'Loại bỏ khỏi danh sách phê duyệt.',
      diff: { kind: 'fields', rows: [['Name', 'Phòng thẩm định Chi nhánh', ''], ['Entity type', 'Cấp phê duyệt', ''], ['Thẩm quyền', 'Đến 5 tỷ đồng', ''], ['Source document', 'Quy định cấp tín dụng đối với KHDN', '']] } },
    { at: ago(130), by: 'nl', act: 'Edited', obj: 'Relationship', title: 'Điều 12', target: 'Điều 12 — Phê duyệt bởi → Hội đồng tín dụng cấp cao', v: 'Unpublished', desc: 'Thay đổi đơn vị phê duyệt cho Điều 12.',
      diff: { kind: 'fields', rows: [['Source entity', 'Điều 12', 'Điều 12'], ['Relationship type', 'Phê duyệt bởi', 'Phê duyệt bởi'], ['Target entity', 'Hội đồng tín dụng', 'Hội đồng tín dụng cấp cao'], ['Ngưỡng phê duyệt', 'Trên 50 tỷ đồng', 'Trên 50 tỷ đồng']] } },
    { at: ago(95), by: 'nl', act: 'Uploaded', obj: 'Document', target: 'Quyết định sửa đổi hạn mức SME 2026', v: 'Unpublished', desc: 'Tài liệu mới được tải lên KB.' },
    /* digital KB: one unpublished change of each kind, to show every diff layout */
    { at: ago(40), by: 'nl', kb: 'digital', act: 'Edited', obj: 'Entity', target: 'Gói vay tiêu dùng không TSBĐ', v: 'Unpublished', desc: 'Nâng hạn mức và thời hạn vay theo quyết định sửa đổi lần 2.',
      diff: { kind: 'fields', rows: [['Name', 'Gói vay tiêu dùng không TSBĐ', 'Gói vay tiêu dùng không TSBĐ'], ['Entity type', 'Sản phẩm', 'Sản phẩm'], ['Hạn mức tối đa', '300 triệu đồng', '500 triệu đồng'], ['Thời hạn vay tối đa', '36 tháng', '60 tháng'], ['Lãi suất tham chiếu', '14%/năm', ''], ['Kênh phân phối', '', 'MSB mBank, Website'], ['Đối tượng', 'KHCN có thu nhập ổn định', 'KHCN có thu nhập ổn định']] } },
    { at: ago(70), by: 'nl', kb: 'digital', act: 'Updated', obj: 'Document', target: 'Quy định Gói giải pháp tín dụng không TSBĐ trên kênh số', v: 'Unpublished', desc: 'Sửa Điều 5 và Điều 7 theo quyết định sửa đổi lần 2.',
      diff: { kind: 'text', secs: [['Điều 3. Đối tượng áp dụng', 'Khách hàng cá nhân là công dân Việt Nam, từ 20 đến 60 tuổi, có tài khoản thanh toán tại MSB và thu nhập ổn định.', 'Khách hàng cá nhân là công dân Việt Nam, từ 20 đến 60 tuổi, có tài khoản thanh toán tại MSB và thu nhập ổn định.'],
        ['Điều 5. Hạn mức cho vay', 'Hạn mức cho vay tối đa 300 triệu đồng/khách hàng và không vượt quá 10 lần thu nhập hằng tháng.', 'Hạn mức cho vay tối đa 500 triệu đồng/khách hàng và không vượt quá 12 lần thu nhập hằng tháng sau thuế.'],
        ['Điều 7. Thời hạn cho vay', 'Thời hạn cho vay tối đa 36 tháng, trả góp hằng tháng.', 'Thời hạn cho vay tối đa 60 tháng, trả góp hằng tháng hoặc trả gốc cuối kỳ với khoản vay dưới 12 tháng.'],
        ['Điều 9. Hồ sơ vay vốn', 'Khách hàng hoàn thiện hồ sơ trực tuyến trên MSB mBank, không cần nộp bản giấy.', 'Khách hàng hoàn thiện hồ sơ trực tuyến trên MSB mBank, không cần nộp bản giấy.']] } },
    { at: ago(85), by: 'bt', kb: 'digital', act: 'Edited', obj: 'Metadata', target: 'Quyết định sửa đổi bổ sung lần 2', v: 'Unpublished', desc: 'Cập nhật ngày hiệu lực và tag.',
      diff: { kind: 'fields', rows: [['Số hiệu', '2210/2026/QĐ-TGĐ', '2210/2026/QĐ-TGĐ'], ['Ngày hiệu lực', '01/12/2026', '15/12/2026'], ['Ngày hết hiệu lực', '31/12/2027', ''], ['Cơ quan ban hành', 'Khối Ngân hàng số', 'Khối Ngân hàng số'], ['Tags', 'Tín dụng, Kênh số', 'Tín dụng, Kênh số, Sửa đổi']] } },
    { at: ago(110), by: 'nl', kb: 'digital', act: 'Deleted', obj: 'Relationship', title: 'Gói vay tiêu dùng không TSBĐ', target: 'Gói vay tiêu dùng không TSBĐ — Áp dụng cho → Khách hàng vãng lai', v: 'Unpublished', desc: 'Bỏ đối tượng không còn áp dụng theo lần sửa đổi 2.' },
    { at: ago(150), by: 'nl', kb: 'digital', act: 'Uploaded', obj: 'Document', target: 'Hướng dẫn thẩm định khoản vay trên mBank', v: 'Unpublished', desc: 'Bổ sung hướng dẫn thẩm định tự động.',
      diff: { kind: 'new', doc: { name: 'Hướng dẫn thẩm định khoản vay trên mBank', type: 'PDF', size: '860 KB', pages: 12, src: 'Upload', updated: ago(150), by: 'nl', status: 'Published', chunks: 18 }, meta: [['Số hiệu', 'HD-NHS-014'], ['Loại văn bản', 'Hướng dẫn'], ['Ngày hiệu lực', '10/12/2026'], ['Cơ quan ban hành', 'Khối Ngân hàng số']],
        preview: [['Mục 1. Phạm vi', 'Hướng dẫn này áp dụng cho các khoản vay tiêu dùng không tài sản bảo đảm được đăng ký và giải ngân trên MSB mBank.'], ['Mục 2. Thẩm định tự động', 'Hệ thống chấm điểm tín dụng tự động dựa trên lịch sử giao dịch 12 tháng, dữ liệu CIC và thu nhập được xác thực. Hồ sơ dưới ngưỡng điểm chuyển sang thẩm định thủ công.']] } },
    { at: ago(4380), by: 'nl', act: 'Published', obj: 'Version', target: 'v2.3', v: 'v2.3' },
    { at: ago(4400), by: 'nl', act: 'Added', obj: 'Document', target: 'Quy trình phê duyệt tín dụng cấp Hội đồng', v: 'v2.3' },
    { at: ago(4420), by: 'lh', act: 'Deleted', obj: 'Relationship', target: 'SME — Phê duyệt bởi → Giám đốc Chi nhánh', v: 'v2.3' },
    { at: ago(4500), by: 'nl', act: 'Edited', obj: 'Entity', target: 'Hội đồng tín dụng Hội sở', v: 'v2.3' },
    { at: ago(5200), by: 'bt', act: 'Edited', obj: 'Metadata', target: 'Hướng dẫn thẩm định hồ sơ vay vốn lưu động · Effective date', v: 'v2.3' },
    { at: ago(39600), by: 'nl', act: 'Published', obj: 'Version', target: 'v2.2', v: 'v2.2' },
    { at: ago(39700), by: 'bt', act: 'Updated', obj: 'Document', target: 'Hướng dẫn thẩm định hồ sơ vay vốn lưu động', v: 'v2.2' },
    { at: ago(68400), by: 'bt', act: 'Published', obj: 'Version', target: 'v2.1', v: 'v2.1' },
    { at: ago(68500), by: 'bt', act: 'Resolved', obj: 'AI Issue', target: 'ISS-061 · SME limit inconsistency', v: 'v2.1' },
    { at: ago(98000), by: 'nl', act: 'Published', obj: 'Version', target: 'v2.0', v: 'v2.0' },
    { at: ago(98100), by: 'nl', act: 'Edited', obj: 'Ontology', target: 'Added Entity Type "Chỉ tiêu tài chính"', v: 'v2.0' }
  ];

  /* ---------- people access ---------- */
  /* Agent IDs registered with the platform (used to validate a grant); anything else is rejected */
  var AGENT_REG = { 'AGT-SVC-101': 'Credit Copilot', 'AGT-SVC-102': 'Contact Center Chatbot', 'AGT-SVC-103': 'AML Screening Agent', 'AGT-SVC-104': 'Branch Assistant', 'AGT-SVC-105': 'HR Helpdesk Bot' };
  /* one grant gives one person (Collaborator, full access) or one agent (retrieve only) access to one or more KBs;
     each item is a KB with docs = null for the whole KB (optionally except some documents), or a list of document ids.
     A KB's general access is 'workspace' (everyone in the owner's workspace) or 'restricted'; a document of a workspace KB can be restricted (doc.restrict).
     Agent grants carry aid (Agent ID), name, idt ('bound' with uid, or 'anon').
     A person's item carries perm 'edit' (default) or 'view'; agents can only retrieve content */
  var GRANTS = [
    { id: 1, kind: 'user', who: 'bt', items: [{ kb: 'credit', docs: null, except: ['d6'] }, { kb: 'digital', docs: null }], by: 'nl', at: ago(43000) },
    { id: 2, kind: 'user', who: 'lh', items: [{ kb: 'credit', docs: null, perm: 'view' }], by: 'nl', at: ago(30000) },
    { id: 3, kind: 'user', who: 'pm', items: [{ kb: 'credit', docs: ['d1', 'd7'], perm: 'view' }, { kb: 'digital', docs: ['d1'], perm: 'view' }], by: 'nl', at: ago(9000) },
    { id: 4, kind: 'user', who: 'hn', items: [{ kb: 'credit', docs: ['d4'] }], by: 'bt', at: ago(4400) },
    { id: 5, kind: 'agent', aid: 'AGT-SVC-101', name: 'Credit Copilot', idt: 'bound', uid: 'U-024518', items: [{ kb: 'credit', docs: null }, { kb: 'digital', docs: null }], by: 'nl', at: ago(20000) },
    { id: 6, kind: 'agent', aid: 'AGT-SVC-102', name: 'Contact Center Chatbot', idt: 'anon', items: [{ kb: 'credit', docs: ['d1', 'd2', 'd6'] }, { kb: 'digital', docs: null }], by: 'nl', at: ago(7000) },
    { id: 9, kind: 'user', who: 'nl', items: [{ kb: 'kyc', docs: null }], by: 'lh', at: ago(4600) },
    { id: 10, kind: 'agent', aid: 'AGT-SVC-103', name: 'AML Screening Agent', idt: 'anon', items: [{ kb: 'kyc', docs: null }], by: 'lh', at: ago(50000) },
    { id: 11, kind: 'user', who: 'nl', items: [{ kb: 'deposit', docs: null }, { kb: 'card', docs: null }], by: 'pm', at: ago(2900) },
    { id: 13, kind: 'user', who: 'nl', items: [{ kb: 'core', docs: null }], by: 'vd', at: ago(40000) },
    { id: 14, kind: 'user', who: 'nl', items: [{ kb: 'faq', docs: null }], by: 'hn', at: ago(80000) }
  ];

  /* ---------- evaluation ---------- */
  var APIS = {
    generate: { g: 'Search & Q&A', n: 'Q&A with Citations', path: 'POST /v1/kb/{kb}/answer', d: 'Ask a question. The system retrieves relevant passages, adds Knowledge Graph context and answers with cited sources.', ph: 'Khoản vay trên 50 tỷ do cấp nào phê duyệt?' },
    hybrid: { g: 'Search & Q&A', n: 'Retrieve Relevant Chunks', path: 'POST /v1/kb/{kb}/search', d: 'Enter a question or keywords. Returns the best matching passages from published documents with their location.', ph: 'hồ sơ vay vốn lưu động' },
    entity: { g: 'Knowledge Retrieval', n: 'Concept Lookup', path: 'GET /v1/kb/{kb}/entities', d: 'Enter a concept name. Returns the matching entity with its type, properties, relationships and sources.', ph: 'Hội đồng tín dụng' },
    explore: { g: 'Knowledge Retrieval', n: 'Relationship Discovery', path: 'POST /v1/kb/{kb}/graph/explore', d: 'Enter a concept to see related concepts within one or two hops.', ph: 'Điều 8' },
    rel: { g: 'Knowledge Retrieval', n: 'Relationship Explanation', path: 'POST /v1/kb/{kb}/relationships/explain', d: 'Enter a concept or relationship type. Returns matching relationships, each with the sentence that supports it.', ph: 'phê duyệt' }
  };
  var CRIT = [
    { id: 'precision', g: 'Retrieval', n: 'Relevant passages', d: 'Retrieved passages are on topic, with few irrelevant ones.', m: 'Context precision' },
    { id: 'recall', g: 'Retrieval', n: 'Complete passages', d: 'All passages needed for the answer are retrieved.', m: 'Context recall' },
    { id: 'mrr', g: 'Retrieval', n: 'Right passage first', d: 'The correct passage appears near the top.', m: 'MRR' },
    { id: 'faith', g: 'Answer', n: 'Grounded in sources', d: 'Every statement in the answer is supported by a source.', m: 'Faithfulness' },
    { id: 'relev', g: 'Answer', n: 'Answers the question', d: 'The answer matches the expected answer.', m: 'Answer relevance' },
    { id: 'ccov', g: 'Citations', n: 'Has citations', d: 'Each statement carries a citation.', m: 'Citation coverage' },
    { id: 'cprec', g: 'Citations', n: 'Correct citations', d: 'Citations point to the passage that contains the evidence.', m: 'Citation precision' },
    { id: 'ent', g: 'Knowledge Graph', n: 'Correct concept', d: 'The returned concept matches the expected one.', m: 'Entity accuracy' },
    { id: 'relr', g: 'Knowledge Graph', n: 'Related links found', d: 'Expected related concepts and relationships are returned.', m: 'Relation recall' }
  ];
  var QS = [
    { id: 'Q-01', api: 'hybrid', q: 'Hồ sơ vay vốn lưu động gồm những gì?', exp: 'Báo cáo tài chính 2 năm, kế hoạch kinh doanh, hồ sơ chứng minh doanh thu 6 tháng.', src: 'd2 · CH-004', m: { precision: 0.83, recall: 1, mrr: 1 } },
    { id: 'Q-02', api: 'hybrid', q: 'Chỉ tiêu nợ trên vốn chủ sở hữu tối đa', exp: 'Không vượt quá 3 lần.', src: 'd1 · CH-005', m: { precision: 0.5, recall: 1, mrr: 0.5 } },
    { id: 'Q-03', api: 'generate', q: 'Khoản vay vượt hạn mức của SME do ai phê duyệt?', exp: 'Hội đồng tín dụng; SME vừa do Hội đồng tín dụng Vùng.', src: 'd1 · CH-003, CH-006', m: { recall: 1, faith: 0.92, relev: 0.88, ccov: 1, cprec: 1 } },
    { id: 'Q-04', api: 'generate', q: 'Quy định cấp tín dụng KHDN có hiệu lực từ khi nào?', exp: 'Từ 01/07/2026, thay thế Quy định 1520/2024/QĐ-TGĐ.', src: 'd1 · CH-008', m: { recall: 1, faith: 1, relev: 0.95, ccov: 1, cprec: 1 } },
    { id: 'Q-05', api: 'generate', q: 'Hạn mức tín dụng tối đa cho SME là bao nhiêu?', exp: '15% vốn tự có (12% sau sửa đổi 2026 khi có hiệu lực).', src: 'd1 · CH-003', m: { recall: 0.5, faith: 0.9, relev: 0.62, ccov: 1, cprec: 0.5 } },
    { id: 'Q-06', api: 'entity', q: 'Hội đồng tín dụng Hội sở', exp: 'Cấp phê duyệt · phê duyệt khoản trên 50 tỷ đồng.', src: 'd3 · CH-007', m: { ent: 1 } },
    { id: 'Q-07', api: 'entity', q: 'Vốn tự có', exp: 'Chỉ tiêu tài chính.', src: 'd1 · CH-003', m: { ent: 1 } },
    { id: 'Q-08', api: 'rel', q: 'Ai phê duyệt Điều 8?', exp: 'Giám đốc Vùng (đến 50 tỷ), Hội đồng tín dụng (vượt hạn mức).', src: 'd1 · CH-006', m: { ent: 1, relr: 0.5 } },
    { id: 'Q-09', api: 'explore', q: 'Điều 8 – Hạn mức tín dụng', exp: 'SME, Vốn tự có, Giám đốc Vùng, Quy định cấp tín dụng KHDN.', src: 'd1', m: { relr: 1 } },
    { id: 'Q-10', api: 'explore', q: 'SME', exp: 'Điều 8, Hồ sơ vay vốn lưu động.', src: 'd1, d2', m: { relr: 0.67 } }
  ];
  var GOLDEN = [
    { id: 'G-01', q: 'Khoản vay trên 50 tỷ do cấp nào phê duyệt?', a: 'Hội đồng tín dụng Hội sở.', src: 'd3 · Điều 12', api: 'generate', tag: 'Approval', upd: ago(4300) },
    { id: 'G-02', q: 'SME được định nghĩa thế nào?', a: 'Doanh nghiệp có doanh thu năm dưới 200 tỷ đồng.', src: 'd1 · Điều 3', api: 'generate', tag: 'Definition', upd: ago(9000) },
    { id: 'G-03', q: 'Hạn mức tín dụng tối đa cho một khách hàng SME?', a: '15% vốn tự có của ngân hàng.', src: 'd1 · Điều 8', api: 'generate', tag: 'Limit', upd: ago(9000) },
    { id: 'G-04', q: 'Hồ sơ vay vốn lưu động gồm những gì?', a: 'Báo cáo tài chính 2 năm gần nhất, kế hoạch kinh doanh, hồ sơ chứng minh doanh thu 6 tháng.', src: 'd2 · Điều 5', api: 'generate', tag: 'Documents', upd: ago(12000) },
    { id: 'G-05', q: 'Hệ số nợ trên vốn chủ sở hữu tối đa?', a: 'Không vượt quá 3 lần.', src: 'd1 · Điều 10', api: 'generate', tag: 'Limit', upd: ago(12000) },
    { id: 'G-06', q: 'Quy định cấp tín dụng KHDN thay thế văn bản nào?', a: 'Quy định số 1520/2024/QĐ-TGĐ.', src: 'd1 · Điều 25', api: 'generate', tag: 'Validity', upd: ago(15000) }
  ];

  /* ---------- Level 1: activity, notifications ---------- */
  var ACT = [
    { at: ago(5), kb: 'credit', by: 'nl', type: 'Edit', t: 'Updated metadata of "Quy định cấp tín dụng đối với KHDN"' },
    { at: ago(95), kb: 'credit', by: 'nl', type: 'Upload', t: 'Uploaded "Quyết định sửa đổi hạn mức SME 2026"' },
    { at: ago(130), kb: 'credit', by: 'nl', type: 'Correction', t: 'Edited relationship "Điều 12 — Phê duyệt bởi → Hội đồng tín dụng Hội sở"' },
    { at: ago(190), kb: 'digital', by: 'nl', type: 'Publish', t: 'Published version v1.1' },
    { at: ago(260), kb: 'digital', by: 'nl', type: 'Evaluation', t: 'Ran evaluation "Core set" · 8/10 passed' },
    { at: ago(1440), kb: 'kyc', by: 'nl', type: 'Correction', t: 'Resolved AI Issue ISS-212 · duplicate watchlist entry' },
    { at: ago(1500), kb: 'kyc', by: 'nl', type: 'Edit', t: 'Added metadata field "Risk level"' },
    { at: ago(2950), kb: 'deposit', by: 'nl', type: 'View', t: 'Ran Q&A "Lãi suất tiết kiệm 12 tháng"' },
    { at: ago(4380), kb: 'credit', by: 'nl', type: 'Publish', t: 'Published version v2.3' },
    { at: ago(4400), kb: 'credit', by: 'nl', type: 'Upload', t: 'Uploaded "Quy trình phê duyệt tín dụng cấp Hội đồng"' },
    { at: ago(4600), kb: 'card', by: 'nl', type: 'Access', t: 'Granted Credit Copilot access to the whole KB' },
    { at: ago(5800), kb: 'digital', by: 'nl', type: 'Upload', t: 'Uploaded 2 documents' },
    { at: ago(7300), kb: 'credit', by: 'nl', type: 'Evaluation', t: 'Created dataset "Credit regulations · core set"' },
    { at: ago(9900), kb: 'kyc', by: 'nl', type: 'Correction', t: 'Edited 4 triples in "Quy trình báo cáo giao dịch đáng ngờ"' },
    { at: ago(14400), kb: 'credit', by: 'nl', type: 'Processing', t: 'Started full rebuild (22 documents)' },
    { at: ago(20000), kb: 'hr', by: 'nl', type: 'View', t: 'Opened "Quy định nghỉ phép"' }
  ];
  var NOTI = [
    { id: 1, at: ago(14), type: 'processing', ic: 'info', unread: true, kb: 'credit', t: 'Sync started for "Quy trình tín dụng doanh nghiệp"', d: '5 documents are being processed.', go: 'construction' },
    { id: 2, at: ago(95), type: 'processing', ic: 'err', unread: true, kb: 'credit', t: 'Processing failed: "Quyết định sửa đổi hạn mức SME 2026"', d: 'Scanned PDF without a text layer.', go: 'construction' },
    { id: 3, at: ago(150), type: 'approval', ic: 'acc', unread: true, kb: 'kyc', t: 'Lê Hoa asked you to review 3 corrections', d: 'Chính sách KYC/AML · Knowledge Correction', go: 'correction' },
    { id: 4, at: ago(190), type: 'publish', ic: 'ok', unread: false, kb: 'digital', t: 'Version v1.1 published', d: 'Tín dụng không TSBĐ kênh số', go: 'versions' },
    { id: 5, at: ago(1440), type: 'processing', ic: 'ok', unread: true, kb: 'credit', t: 'Sync completed: 6 documents processed', d: 'Quy trình tín dụng doanh nghiệp', go: 'construction' },
    { id: 6, at: ago(2900), type: 'share', ic: 'info', unread: false, kb: 'card', t: 'Phạm Mai shared "Sản phẩm thẻ tín dụng" with you', d: 'You are a Collaborator with full access', go: 'overview' },
    { id: 7, at: ago(4380), type: 'publish', ic: 'ok', unread: false, kb: 'credit', t: 'Version v2.3 published', d: 'Quy trình tín dụng doanh nghiệp', go: 'versions' },
    { id: 8, at: ago(4600), type: 'permission', ic: 'info', unread: false, kb: 'kyc', t: 'Lê Hoa gave AML Screening Agent access', d: 'Chính sách KYC/AML · whole Knowledge Base', go: 'access' },
    { id: 9, at: ago(7000), type: 'approval', ic: 'ok', unread: false, kb: 'digital', t: 'Your publish request was approved', d: 'Tín dụng không TSBĐ kênh số v1.1 · by Trần Minh', go: 'versions' },
    { id: 10, at: ago(15000), type: 'share', ic: 'info', unread: false, kb: 'hr', t: 'Trần Minh shared "Quy định nhân sự" with you', d: 'You are a Collaborator with full access', go: 'overview' }
  ];

  /* ---------- platform overview fixtures ---------- */
  /* open AI Issues per KB as [high, medium, low]; credit is computed from ISSUES */
  var ISSUE_KB = { kyc: [2, 4, 3], digital: [0, 3, 1], core: [1, 2, 3], deposit: [0, 1, 1] };
  /* latest evaluation per KB (credit comes from its own Criteria & Results) */
  var EVAL_KB = { digital: { pass: 8, total: 10, run: 'RUN-6', at: ago(260) } };
  /* documents processed per day, newest first (day 0 = today), 90 days; drives the KPI period changes */
  var SERIES = [];
  for (var di = 0; di < 90; di++) { var p = [1, 3, 0, 1, 0, 0, 2, 1, 0, 2, 0, 0, 0, 1][di % 14] + (di % 23 === 4 ? 6 : 0); SERIES.push({ day: di, p: di === 0 ? 2 : di === 1 ? 6 : p }); }
  /* processing SLA (minutes) configured per KB; KBs without an entry have no SLA */
  var SLA = { credit: { wait: 30, run: 45 }, kyc: { wait: 60, run: 120 } };
  /* jobs not finished yet: minutes since queued, and since started (null = still waiting) */
  var INFLIGHT = [
    { kb: 'credit', id: 'JOB-1288', name: 'Incremental sync · ECM /Tín dụng/KHDN', queued: 16, started: 14 },
    { kb: 'credit', id: 'JOB-1289', name: 'Re-extract knowledge · 2 documents', queued: 5, started: null },
    { kb: 'credit', id: 'JOB-1290', name: 'Upload · 1 document', queued: 52, started: null },
    { kb: 'kyc', id: 'JOB-0417', name: 'Re-extract knowledge · 2 documents', queued: 158, started: 150 },
    { kb: 'kyc', id: 'JOB-0418', name: 'Upload · 3 documents', queued: 40, started: null },
    { kb: 'core', id: 'JOB-0733', name: 'Incremental sync · ECM /Core', queued: 300, started: 290 }
  ];
  /* platform activity; the Overview shows the latest 5 of the dashboard types */
  var FEED = [
    { at: ago(95), kb: 'credit', type: 'Job failed', pill: ['err', 'Failed'], t: 'Upload job failed: “Quyết định sửa đổi hạn mức SME 2026”', go: 'construction' },
    { at: ago(96), kb: 'credit', type: 'Document uploaded', pill: ['info', 'Uploaded'], t: 'Nguyễn Lan uploaded 1 document', go: 'sources' },
    { at: ago(150), kb: 'credit', type: 'Issue detected', pill: ['warn', 'Attention'], t: '4 quality issues detected, 1 high severity', go: 'issues' },
    { at: ago(260), kb: 'digital', type: 'Evaluation completed', pill: ['ok', 'Completed'], t: 'Evaluation RUN-6 completed: 8 of 10 passed', go: 'results' },
    { at: ago(300), kb: 'kyc', type: 'KB updated', t: 'Lê Hoa added metadata field “Risk level”', go: 'metadata' },
    { at: ago(610), kb: 'kyc', type: 'Construction completed', pill: ['ok', 'Completed'], t: 'Construction completed: 18 entities, 11 relationships added', go: 'construction' },
    { at: ago(1450), kb: 'credit', type: 'Job completed', pill: ['ok', 'Success'], t: 'Sync job completed: 6 documents processed', go: 'construction' },
    { at: ago(1500), kb: 'kyc', type: 'Issue resolved', pill: ['ok', 'Resolved'], t: 'Nguyễn Lan resolved ISS-212 (duplicate watchlist entry)', go: 'issues' },
    { at: ago(2900), kb: 'core', type: 'Job failed', pill: ['err', 'Failed'], t: 'Sync job failed: “Tham số sản phẩm vay” timed out', go: 'construction' },
    { at: ago(21600), kb: 'card', type: 'KB created', t: 'Phạm Mai created Knowledge Base “Sản phẩm thẻ tín dụng”', go: 'overview' }
  ];

  DOCS.digital[0].restrict = true;
  /* Knowledge Base metadata definition (same format as document fields). sys = common field every KB must fill; it cannot be deleted. */
  var KBFIELDS = [
    { n: 'Business unit', k: 'business_unit', t: 'Text', req: true, sys: true, d: 'Unit that owns and maintains this knowledge.' },
    { n: 'Data classification', k: 'data_class', t: 'Enum', req: true, sys: true, d: 'Sensitivity of the knowledge in this KB.', opts: ['Public', 'Internal', 'Confidential', 'Restricted'] },
    { n: 'Review cycle', k: 'review_cycle', t: 'Enum', req: true, sys: true, d: 'How often the owner reviews the content.', opts: ['3 months', '6 months', '12 months'] },
    { n: 'Approval authority', k: 'approval_authority', t: 'Text', req: false, d: 'Body that approves changes to the source documents.' },
    { n: 'Regulatory reference', k: 'reg_ref', t: 'Text', req: false, d: 'Law or circular the knowledge is based on.' },
    { n: 'Channel', k: 'channel', t: 'List', req: false, d: 'Channels the knowledge applies to, separated by commas.' },
    { n: 'Product line', k: 'product_line', t: 'Text', req: false, d: 'Product line the knowledge covers.' },
    { n: 'System', k: 'system', t: 'Text', req: false, d: 'Core system the knowledge describes.' },
    { n: 'Support team', k: 'support_team', t: 'Text', req: false, d: 'Team to contact about this knowledge.' },
    { n: 'Applies to', k: 'applies_to', t: 'Text', req: false, d: 'Staff groups the knowledge applies to.' },
    { n: 'Launch date', k: 'launch_date', t: 'Date', req: false, d: 'Date the product or process goes live.' },
    { n: 'Contact point', k: 'contact_point', t: 'Text', req: false, d: 'Person to ask about this knowledge.' }
  ];
  /* KB-level information: knowledge domain and metadata values ([field key, value]) */
  var KBINFO = {
    credit: ['Tín dụng doanh nghiệp', [['business_unit', 'Khối Tín dụng'], ['approval_authority', 'Hội đồng tín dụng Hội sở'], ['reg_ref', 'Thông tư 39/2016/TT-NHNN'], ['review_cycle', '6 months'], ['data_class', 'Internal'], ['contact_point', '']]],
    digital: ['Tín dụng bán lẻ', [['business_unit', 'Ngân hàng số'], ['channel', 'mBank, Website'], ['data_class', 'Internal'], ['review_cycle', '6 months']]],
    kyc: ['Tuân thủ', [['business_unit', 'Pháp chế & Tuân thủ'], ['reg_ref', 'Luật Phòng, chống rửa tiền 2022'], ['review_cycle', '12 months'], ['data_class', 'Confidential']]],
    deposit: ['Bán lẻ', [['product_line', 'Tiền gửi KHCN'], ['data_class', 'Internal']]],
    card: ['Bán lẻ', [['product_line', 'Thẻ tín dụng'], ['launch_date', '']]],
    core: ['Vận hành', [['system', 'Temenos T24'], ['support_team', 'IT Operations']]],
    faq: ['Ngân hàng số', []],
    hr: ['Nhân sự', [['applies_to', 'All staff'], ['data_class', 'Internal']]]
  };
  /* Knowledge domain = KB configuration mode (dropdown); Enterprise Knowledge Graph is the default */
  var KB_DOMAINS = ['Enterprise Knowledge Graph'];
  KBS.forEach(function (k, i) { var x = KBINFO[k.id] || ['', []]; k.domain = KB_DOMAINS[0]; k.cat = x[0] || 'Khác'; k.kmeta = x[1]; k.code = 'KB_' + String(1234 + i).padStart(6, '0'); });
  /* Knowledge quality bands (pass rate %, configured): >= good is Good, >= fair is Needs improvement, below is Poor */
  var QUALITY = { good: 80, fair: 60 };
  /* ---------- knowledge graph layers ----------
     Lexical layer: built by the system from document structure (Document, Section, Chunk) and cross-document links.
     Semantic layer: built from the ontology (ONT) by the semantic graph pipeline. */
  var ATTR = {
    n1: { 'Số hiệu': '2045/2026/QĐ-TGĐ', 'Ngày hiệu lực': '2026-07-01', 'Cơ quan ban hành': 'Khối Tín dụng' }, n2: { 'Số điều': '8', 'Tiêu đề': 'Hạn mức tín dụng' }, n3: { 'Số điều': '12', 'Tiêu đề': 'Phê duyệt cấp Hội đồng' },
    n4: { 'Hạn mức phê duyệt': '', 'Cấp': 'Hội sở' }, n5: { 'Hạn mức phê duyệt': '50 tỷ đồng', 'Cấp': 'Vùng' }, n6: { 'Ngưỡng doanh thu': '200 tỷ đồng' }, n7: { 'Ngưỡng doanh thu': '' },
    n8: { 'Bắt buộc': 'Có' }, n9: { 'Bắt buộc': 'Có' }, n10: { 'Đơn vị': '%', 'Ngưỡng': '15' }, n11: { 'Số hiệu': '39/2016/TT-NHNN', 'Ngày hiệu lực': '2017-03-15', 'Cơ quan ban hành': 'NHNN' }, n12: { 'Đơn vị': 'vòng', 'Ngưỡng': '' }
  };
  NODES.forEach(function (n) { n.a = ATTR[n.id] || {}; });
  ONT.ents.forEach(function (t) { t.active = true; t.pii = false; t.parents = []; });
  ONT.rels.forEach(function (t) { t.active = true; });
  ONT.ents.push({ n: 'Người phê duyệt', d: 'Cá nhân giữ thẩm quyền phê duyệt', props: [['Họ tên', 'Text'], ['Chức danh', 'Text']], active: true, pii: true, parents: ['Cấp phê duyệt'] });
  var LONT = {
    ents: [
      { n: 'Document', d: 'A document in the Knowledge Base, or one it refers to.', sys: true, active: true, pii: false, parents: [], props: [['doc_id', 'Text'], ['doc_no', 'Text'], ['title', 'Text'], ['type', 'Enum'], ['effective_date', 'Date'], ['expiry_date', 'Date'], ['version', 'Text'], ['status', 'Enum']] },
      { n: 'Section', d: 'A structural part of a document: Phần, Chương, Mục, Điều, Khoản or Điểm.', sys: true, active: true, pii: false, parents: [], props: [['level', 'Enum'], ['number', 'Text'], ['title', 'Text'], ['path', 'Text']] },
      { n: 'Chunk', d: 'A passage used by search and the APIs.', sys: true, active: true, pii: false, parents: [], props: [['chunk_id', 'Text'], ['text', 'Text'], ['embedding', 'Vector'], ['order', 'Number'], ['page', 'Number'], ['token_count', 'Number'], ['version', 'Text'], ['is_edited', 'Boolean'], ['edited_by', 'Text'], ['edited_at', 'Date']] }
    ],
    rels: [
      { n: 'has_section', d: 'A document or section contains a section.', sys: true, active: true, props: [['order', 'Number']] },
      { n: 'has_chunk', d: 'A section contains a chunk.', sys: true, active: true, props: [] },
      { n: 'next_chunk', d: 'Reading order between chunks.', sys: true, active: true, props: [] },
      { n: 'replaces', d: 'The document replaces an older one (cross-document).', sys: true, active: true, props: [['effective_from', 'Date']] },
      { n: 'amends', d: 'The document amends parts of another (cross-document).', sys: true, active: true, props: [['articles', 'List']] },
      { n: 'based_on', d: 'The document is issued on the basis of another (cross-document).', sys: true, active: true, props: [] },
      { n: 'supplements', d: 'The document adds detail to another (cross-document).', sys: true, active: true, props: [] }
    ],
    triples: [['Document', 'has_section', 'Section'], ['Section', 'has_section', 'Section'], ['Section', 'has_chunk', 'Chunk'], ['Chunk', 'next_chunk', 'Chunk'], ['Document', 'replaces', 'Document'], ['Document', 'amends', 'Document'], ['Document', 'based_on', 'Document'], ['Document', 'supplements', 'Document']]
  };
  var LNODES = [
    { id: 'L1', n: 'Quy định cấp tín dụng KHDN', type: 'Document', doc: 'd1', ch: '', x: 300, y: 260, a: { doc_id: 'DOC-01021', doc_no: '2045/2026/QĐ-TGĐ', title: 'Quy định cấp tín dụng đối với KHDN', type: 'Quy định', effective_date: '2026-07-01', expiry_date: '', version: 'v3', status: 'Hiệu lực' } },
    { id: 'L3', n: 'Quy định 1520/2024/QĐ-TGĐ', type: 'Document', doc: 'd1', ch: 'CH-008', x: 80, y: 170, a: { doc_id: '', doc_no: '1520/2024/QĐ-TGĐ', title: 'Quy định cấp tín dụng KHDN (2024)', type: 'Quy định', effective_date: '2024-05-01', expiry_date: '2026-07-01', version: '', status: 'Hết hiệu lực' } },
    { id: 'L4', n: 'Thông tư 39/2016/TT-NHNN', type: 'Document', doc: 'd7', ch: 'CH-008', x: 80, y: 280, a: { doc_id: 'DOC-01027', doc_no: '39/2016/TT-NHNN', title: 'Thông tư 39/2016/TT-NHNN', type: 'Thông tư', effective_date: '2017-03-15', expiry_date: '', version: 'v1', status: 'Hiệu lực' } },
    { id: 'L5', n: 'Quyết định sửa đổi hạn mức SME 2026', type: 'Document', doc: 'd8', ch: '', x: 80, y: 390, a: { doc_id: 'DOC-01028', doc_no: '', title: 'Quyết định sửa đổi hạn mức SME 2026', type: 'Quyết định', effective_date: '', expiry_date: '', version: 'v1', status: 'Hiệu lực' } },
    { id: 'L6', n: 'Quy trình phê duyệt tín dụng cấp Hội đồng', type: 'Document', doc: 'd3', ch: '', x: 80, y: 500, a: { doc_id: 'DOC-01023', doc_no: '88/2026/QT-TGĐ', title: 'Quy trình phê duyệt tín dụng cấp Hội đồng', type: 'Quy trình', effective_date: '2026-08-01', expiry_date: '', version: 'v4', status: 'Hiệu lực' } }
  ];
  var LEDGES = [
    { id: 'l2', s: 'L1', r: 'replaces', o: 'L3', doc: 'd1', ch: 'CH-008' }, { id: 'l3', s: 'L1', r: 'based_on', o: 'L4', doc: 'd1', ch: 'CH-008' },
    { id: 'l4', s: 'L5', r: 'amends', o: 'L1', doc: 'd8', ch: '' }, { id: 'l5', s: 'L6', r: 'supplements', o: 'L1', doc: 'd3', ch: '' }
  ];
  CHUNKS.forEach(function (c, i) {
    var m = /^(Chương|Điều) ([\dIVX]+)\. (.*)$/.exec(c.h) || ['', 'Điều', String(i), c.h], y = 40 + i * 64;
    LNODES.push({ id: 'S' + (i + 1), n: m[1] + ' ' + m[2], type: 'Section', doc: 'd1', ch: c.id, x: 530, y: y, a: { level: m[1], number: m[2], title: m[3], path: (i === 1 ? 'Chương I / ' : '') + m[1] + ' ' + m[2] } });
    LNODES.push({ id: 'C' + (i + 1), n: c.id, type: 'Chunk', doc: 'd1', ch: c.id, x: 760, y: y, a: { chunk_id: c.id, text: c.t.slice(0, 60) + '…', embedding: '[1024 floats]', order: String(i + 1), page: String(c.p), token_count: String(c.tok), version: 'v3', is_edited: i === 2 ? 'true' : 'false', edited_by: i === 2 ? 'Nguyễn Lan' : '', edited_at: i === 2 ? '2026-11-28' : '' } });
    LEDGES.push({ id: 'ls' + (i + 1), s: i === 1 ? 'S1' : 'L1', r: 'has_section', o: 'S' + (i + 1), doc: 'd1', ch: c.id });
    LEDGES.push({ id: 'lc' + (i + 1), s: 'S' + (i + 1), r: 'has_chunk', o: 'C' + (i + 1), doc: 'd1', ch: c.id });
    if (i) LEDGES.push({ id: 'ln' + i, s: 'C' + i, r: 'next_chunk', o: 'C' + (i + 1), doc: 'd1', ch: c.id });
  });
  /* chunk change history (audit) per document: who changed which chunk, when, and the text before and after */
  var CAUD = { d1: [
    { at: ago(60), by: 'nl', act: 'Edited', id: 'CH-006', det: 'Content', before: 'Khoản cấp tín dụng đến 50 tỷ đồng do Giám đốc Vùng phê duyệt. Với SME vừa có doanh thu từ 50 đến 200 tỷ đồng, khoản vượt hạn mức do Hội đồng tín dụng Vùng phê duyệt.', after: 'Khoản cấp tín dụng đến 50 tỷ đồng do Giám đốc Vùng phê duyệt; khoản trên 50 tỷ đồng trình Hội đồng tín dụng cấp cao. Với SME vừa có doanh thu từ 50 đến 200 tỷ đồng, khoản vượt hạn mức do Hội đồng tín dụng Vùng phê duyệt.' },
    { at: ago(7200), by: 'nl', act: 'Edited', id: 'CH-003', det: 'Content', before: 'Hạn mức tín dụng tối đa cho một khách hàng SME không vượt quá 15% vốn tự có.', after: 'Hạn mức tín dụng tối đa cho một khách hàng SME không vượt quá 15% vốn tự có của ngân hàng.' },
    { at: ago(7300), by: 'bt', act: 'Added', id: 'CH-008', det: 'New chunk', before: '', after: 'Điều 15. Hiệu lực thi hành' },
    { at: ago(9900), by: 'nl', act: 'Reordered', id: 'CH-006', det: 'Moved after CH-005', before: '', after: '' },
    { at: ago(15000), by: 'bt', act: 'Deleted', id: 'CH-009', det: 'Duplicate of CH-004', before: 'Hồ sơ vay vốn lưu động gồm báo cáo tài chính…', after: '' }
  ] };
  var LTYPES = { Document: { label: 'Document', k: 'k5' }, Section: { label: 'Section', k: 'k2' }, Chunk: { label: 'Chunk', k: 'k4' } };
  /* graph state per layer: published | edited (unsaved changes) | running (job) | review (job done, waiting for confirm) */
  /* sample: two index runs finished and 5 documents wait for the lexical graph review (one of them is being processed again in JOB-1288) */
  var KG = { lex: { st: 'review', chg: [], ont: [], docs: ['Hướng dẫn phân loại nợ và trích lập dự phòng', 'Chính sách khách hàng FDI', 'Danh mục ngành hạn chế cấp tín dụng', 'Quy định tài sản bảo đảm', 'Quy định cho vay hợp vốn'] }, sem: { st: 'published', chg: [], ont: [] } };
  /* job kinds: ingest = validate › processing › chunking (then the user reviews chunks); index = indexing ∥ lexical graph;
     semantic = semantic graph from the ontology; graph = re-run after instance edits */
  JOBS[0].kind = 'ingest'; JOBS[1].kind = 'semantic'; JOBS[1].layer = 'sem';
  HIST.forEach(function (j) { if (j.kind) return; j.kind = /extract/i.test(j.name) ? 'semantic' : /rebuild/i.test(j.name) ? 'index' : 'ingest'; if (j.kind === 'semantic') j.layer = 'sem'; });
  HIST.splice(1, 0, { id: 'JOB-1285', name: 'Indexing & lexical graph · 6 documents', kind: 'index', layer: 'lex', st: 'Completed', n: 6, ok: 6, start: ago(1400), dur: '3m 12s', by: 'nl' });
  DOCS.credit.forEach(function (d) { if (['d21', 'd22', 'd23', 'd24'].indexOf(d.id) !== -1) d.status = 'Review'; });

  /* ---------- evaluation metrics per API: a run passes when every required metric meets its threshold ---------- */
  var METRICS = {
    generate: [
      { id: 'faith', n: 'Faithfulness', d: 'Every statement in the answer is supported by a retrieved passage.', op: '>=', th: 0.85, req: true },
      { id: 'relev', n: 'Answer relevance', d: 'The answer addresses the question and matches the expected answer.', op: '>=', th: 0.75, req: true },
      { id: 'cprec', n: 'Citation precision', d: 'Citations point to the passage that holds the evidence.', op: '>=', th: 0.8, req: true },
      { id: 'ccov', n: 'Citation coverage', d: 'Each statement carries a citation.', op: '>=', th: 0.9, req: false },
      { id: 'recall', n: 'Context recall', d: 'All passages needed for the answer were retrieved.', op: '>=', th: 0.7, req: false },
      { id: 'lat', n: 'Latency (p95)', d: 'Time to the full answer.', op: '<=', th: 4, unit: 's', req: false }
    ],
    hybrid: [
      { id: 'precision', n: 'Context precision', d: 'Retrieved passages are on topic, with few irrelevant ones.', op: '>=', th: 0.7, req: true },
      { id: 'recall', n: 'Context recall', d: 'All expected passages are in the top K.', op: '>=', th: 0.8, req: true },
      { id: 'mrr', n: 'MRR', d: 'The first correct passage is ranked near the top.', op: '>=', th: 0.6, req: false },
      { id: 'lat', n: 'Latency (p95)', d: 'Time to return the passages.', op: '<=', th: 1.5, unit: 's', req: false }
    ],
    entity: [
      { id: 'ent', n: 'Entity accuracy', d: 'The returned concept is the expected entity.', op: '>=', th: 0.95, req: true },
      { id: 'attr', n: 'Attribute completeness', d: 'Attributes defined by the Entity Type have values.', op: '>=', th: 0.8, req: false },
      { id: 'lat', n: 'Latency (p95)', d: 'Time to return the entity.', op: '<=', th: 0.8, unit: 's', req: false }
    ],
    explore: [
      { id: 'relr', n: 'Relation recall', d: 'Expected related concepts are returned.', op: '>=', th: 0.7, req: true },
      { id: 'relp', n: 'Relation precision', d: 'Returned relationships are correct.', op: '>=', th: 0.8, req: true },
      { id: 'hop', n: 'Hop correctness', d: 'Paths respect the requested number of hops.', op: '>=', th: 0.9, req: false }
    ],
    rel: [
      { id: 'relp', n: 'Relation precision', d: 'Returned relationships are correct.', op: '>=', th: 0.8, req: true },
      { id: 'efaith', n: 'Evidence faithfulness', d: 'The supporting sentence really states the relationship.', op: '>=', th: 0.85, req: true },
      { id: 'relr', n: 'Relation recall', d: 'Expected relationships are returned.', op: '>=', th: 0.6, req: false }
    ]
  };
  var APIPASS = { generate: 80, hybrid: 80, entity: 90, explore: 70, rel: 75 };
  var MX = { 'Q-01': { lat: 0.9 }, 'Q-02': { lat: 1.8 }, 'Q-03': { lat: 3.1 }, 'Q-04': { lat: 2.6 }, 'Q-05': { lat: 4.6 }, 'Q-06': { attr: 0.5, lat: 0.4 }, 'Q-07': { attr: 1, lat: 0.3 }, 'Q-08': { relp: 1, efaith: 0.9 }, 'Q-09': { relp: 0.9, hop: 1 }, 'Q-10': { relp: 0.75, hop: 1 } };
  QS.forEach(function (q) { Object.assign(q.m, MX[q.id] || {}); });
  window.ECP = { KB_DOMAINS: KB_DOMAINS, KBFIELDS: KBFIELDS, QUALITY: QUALITY, ISSUE_KB: ISSUE_KB, EVAL_KB: EVAL_KB, SERIES: SERIES, SLA: SLA, INFLIGHT: INFLIGHT, FEED: FEED, NOW: NOW, USERS: USERS, ME: 'nl', KBS: KBS, DOCS: DOCS, CHUNKS: CHUNKS, TYPES: TYPES, NODES: NODES, EDGES: EDGES, ONT: ONT, LONT: LONT, LNODES: LNODES, LEDGES: LEDGES, CAUD: CAUD, LTYPES: LTYPES, KG: KG, METRICS: METRICS, APIPASS: APIPASS, META: META, DOCMETA: DOCMETA, ISSUES: ISSUES, JOBS: JOBS, HIST: HIST, VERS: VERS, VDET: VDET, CLOG: CLOG, WS: WS, AGENT_REG: AGENT_REG, GRANTS: GRANTS, APIS: APIS, CRIT: CRIT, QS: QS, GOLDEN: GOLDEN, ACT: ACT, NOTI: NOTI, ago: ago };
})();
