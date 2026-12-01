/* Document Detail (kb-document.html) · sample data for one document of KB "Quy trình tín dụng doanh nghiệp".
   Everything here is the PUBLISHED state; kb-doc.js copies it into draft / working layers. */
window.KD_DATA = (function () {
  var doc = {
    id: 'DOC-01021', file: 'Quy định cấp tín dụng đối với KHDN.pdf', kb: 'credit-corp', kbName: 'Quy trình tín dụng doanh nghiệp',
    source: 'ECM / SharePoint / TinDung', ver: 'v2.3', status: 'Có hiệu lực',
    updated: '2026-11-30T08:40:00', updatedBy: 'Nguyễn Lan', pages: 3
  };

  /* Parsed content blocks. `orig` = text in the original PDF, `text` = what OCR / parsing produced (published).
     b9 keeps two OCR errors ("tự cỏ", "Hội đổng") so the edit flow has something real to fix. */
  var blocks = [
    { id: 'b1', type: 'h1', page: 1, sec: 'Tiêu đề', text: 'Quy định cấp tín dụng đối với khách hàng doanh nghiệp' },
    { id: 'b2', type: 'h2', page: 1, sec: 'Chương I', text: 'Chương I. Quy định chung' },
    { id: 'b3', type: 'h3', page: 1, sec: 'Điều 1', text: 'Điều 1. Phạm vi áp dụng' },
    { id: 'b4', type: 'p', page: 1, sec: 'Điều 1', text: 'Quy định này áp dụng cho hoạt động cấp tín dụng đối với khách hàng doanh nghiệp lớn và doanh nghiệp vừa và nhỏ (SME) tại Ngân hàng, bao gồm cho vay, bảo lãnh và chiết khấu giấy tờ có giá.' },
    { id: 'b5', type: 'h3', page: 1, sec: 'Điều 2', text: 'Điều 2. Đối tượng khách hàng' },
    { id: 'b6', type: 'p', page: 1, sec: 'Điều 2', text: 'Khách hàng doanh nghiệp được thành lập và hoạt động hợp pháp tại Việt Nam, có thời gian hoạt động tối thiểu 12 tháng và không có nợ xấu tại các tổ chức tín dụng trong 24 tháng gần nhất.' },
    { id: 'b7', type: 'h2', page: 2, sec: 'Chương II', text: 'Chương II. Hạn mức tín dụng' },
    { id: 'b8', type: 'h3', page: 2, sec: 'Điều 8', text: 'Điều 8. Hạn mức tín dụng' },
    { id: 'b9', type: 'p', page: 2, sec: 'Điều 8', text: 'Mức hạn mức tín dụng tối đa cho doanh nghiệp SME không vượt quá 15% vốn tự cỏ của ngân hàng và phải được Hội đổng tín dụng phê duyệt đối với khoản vượt ngưỡng.',
      orig: 'Mức hạn mức tín dụng tối đa cho doanh nghiệp SME không vượt quá 15% vốn tự có của ngân hàng và phải được Hội đồng tín dụng phê duyệt đối với khoản vượt ngưỡng.' },
    { id: 'b10', type: 'p', page: 2, sec: 'Điều 8', text: 'Hạn mức được xác định trên cơ sở kết quả xếp hạng tín dụng nội bộ, phương án kinh doanh và tài sản bảo đảm của khách hàng.' },
    { id: 'b11', type: 'h3', page: 2, sec: 'Điều 9', text: 'Điều 9. Điều chỉnh hạn mức' },
    { id: 'b12', type: 'p', page: 2, sec: 'Điều 9', text: 'Việc điều chỉnh hạn mức trong kỳ được thực hiện khi khách hàng doanh nghiệp có biến động doanh thu trên 20% so với kỳ đánh giá gần nhất, kèm hồ sơ chứng minh.' },
    { id: 'b13', type: 'table', page: 3, sec: 'Bảng 1', caption: 'Bảng 1. Hạn mức tối đa theo phân khúc khách hàng',
      rows: [['Phân khúc', 'Doanh thu năm', 'Hạn mức tối đa', 'Cấp phê duyệt'],
             ['SME nhỏ', 'Dưới 50 tỷ đồng', '20 tỷ đồng', 'Giám đốc Chi nhánh'],
             ['SME vừa', '50 – 200 tỷ đồng', '80 tỷ đồng', 'Hội đồng tín dụng Vùng'],
             ['Doanh nghiệp lớn', 'Trên 200 tỷ đồng', 'Theo kết quả thẩm định', 'Hội đồng tín dụng Hội sở']] },
    { id: 'b14', type: 'h3', page: 3, sec: 'Điều 10', text: 'Điều 10. Hồ sơ đề nghị cấp tín dụng' },
    { id: 'b15', type: 'p', page: 3, sec: 'Điều 10', text: 'Hồ sơ gồm: giấy đề nghị cấp tín dụng, báo cáo tài chính 02 năm gần nhất đã được kiểm toán, phương án sử dụng vốn và hồ sơ tài sản bảo đảm (nếu có).' },
    { id: 'b16', type: 'h3', page: 3, sec: 'Điều 11', text: 'Điều 11. Hiệu lực thi hành' },
    { id: 'b17', type: 'p', page: 3, sec: 'Điều 11', text: 'Quy định có hiệu lực kể từ ngày 01/07/2026 và thay thế Quy định số 1520/2024/QĐ-TGĐ.' }
  ];

  /* Chunks of v2.3: each one is generated from a run of blocks (source traceability). */
  var chunks = [
    { id: 'CH-001', blocks: ['b1', 'b2', 'b3', 'b4'] },
    { id: 'CH-002', blocks: ['b5', 'b6'] },
    { id: 'CH-003', blocks: ['b7', 'b8', 'b9'] },
    { id: 'CH-004', blocks: ['b10'] },
    { id: 'CH-005', blocks: ['b11', 'b12'] },
    { id: 'CH-006', blocks: ['b13'] },
    { id: 'CH-007', blocks: ['b14', 'b15'], emb: 'error', err: 'Embedding service hết thời gian chờ (timeout 30s)' },
    { id: 'CH-008', blocks: ['b16', 'b17'] }
  ];

  /* Approved ontology the graph is validated against (read-only here). */
  var ontology = {
    name: 'Tín dụng doanh nghiệp', ver: 'v3', approved: '12/11/2026',
    types: {
      VanBan:      { label: 'Văn bản', color: 'var(--os-r6)', props: [{ k: 'so_hieu', l: 'Số hiệu', req: true }, { k: 'hieu_luc', l: 'Ngày hiệu lực' }] },
      DieuKhoan:   { label: 'Điều khoản', color: 'var(--os-r1)', props: [{ k: 'so_hieu', l: 'Số điều', req: true }, { k: 'tieu_de', l: 'Tiêu đề' }] },
      PhanKhuc:    { label: 'Phân khúc KH', color: 'var(--os-r2)', props: [{ k: 'ma', l: 'Mã phân khúc', req: true }, { k: 'doanh_thu', l: 'Doanh thu năm' }] },
      ChiTieu:     { label: 'Chỉ tiêu tài chính', color: 'var(--os-r4)', props: [{ k: 'nguong', l: 'Ngưỡng', req: true }, { k: 'don_vi', l: 'Đơn vị' }] },
      CapPheDuyet: { label: 'Cấp phê duyệt', color: 'var(--os-r3)', props: [{ k: 'cap', l: 'Cấp', req: true }] },
      HoSo:        { label: 'Hồ sơ', color: 'var(--os-r5)', props: [{ k: 'loai', l: 'Loại hồ sơ' }] }
    },
    rels: {
      THUOC:          { label: 'thuộc', from: ['DieuKhoan'], to: ['VanBan'], props: [] },
      AP_DUNG_CHO:    { label: 'áp dụng cho', from: ['DieuKhoan'], to: ['PhanKhuc'], props: [] },
      GIOI_HAN_BOI:   { label: 'giới hạn bởi', from: ['DieuKhoan'], to: ['ChiTieu'], props: [{ k: 'nguong', l: 'Ngưỡng', req: true }] },
      PHE_DUYET_BOI:  { label: 'phê duyệt bởi', from: ['DieuKhoan'], to: ['CapPheDuyet'], props: [{ k: 'dieu_kien', l: 'Điều kiện' }] },
      DUA_TREN:       { label: 'dựa trên', from: ['DieuKhoan'], to: ['ChiTieu'], props: [{ k: 'nguong', l: 'Ngưỡng' }] },
      CAN_CO:         { label: 'cần có', from: ['DieuKhoan'], to: ['HoSo'], props: [] },
      THAY_THE:       { label: 'thay thế', from: ['VanBan'], to: ['VanBan'], props: [] }
    }
  };

  /* Knowledge Graph g5 (generated from document v2.3). ev = evidence chunks; also = other documents of the KB that confirm the
     same instance (their contribution stays on the KB Graph when this document removes its own). */
  var docNames = { d3: 'Quy trình phê duyệt tín dụng cấp Hội đồng', d5: 'Biên bản họp HĐTD 09/2024 (scan)' };
  var graph = {
    nodes: [
      { id: 'n1', type: 'VanBan', name: 'QĐ cấp tín dụng KHDN', props: { so_hieu: '2210/2026/QĐ-TGĐ', hieu_luc: '01/07/2026' }, ev: ['CH-001', 'CH-008'], x: 420, y: 70 },
      { id: 'n2', type: 'DieuKhoan', name: 'Điều 8 – Hạn mức tín dụng', props: { so_hieu: 'Điều 8', tieu_de: 'Hạn mức tín dụng' }, ev: ['CH-003', 'CH-004'], x: 250, y: 220 },
      { id: 'n3', type: 'DieuKhoan', name: 'Điều 9 – Điều chỉnh hạn mức', props: { so_hieu: 'Điều 9', tieu_de: 'Điều chỉnh hạn mức' }, ev: ['CH-005'], x: 600, y: 220 },
      { id: 'n4', type: 'PhanKhuc', name: 'SME', props: { ma: 'SME', doanh_thu: 'Dưới 200 tỷ đồng' }, ev: ['CH-003', 'CH-006'], x: 80, y: 330 },
      { id: 'n5', type: 'PhanKhuc', name: 'Doanh nghiệp lớn', props: { ma: 'DNL', doanh_thu: 'Trên 200 tỷ đồng' }, ev: ['CH-006'], x: 130, y: 440 },
      { id: 'n6', type: 'ChiTieu', name: 'Vốn tự có', props: { nguong: '15%', don_vi: '% vốn tự có' }, ev: ['CH-003'], x: 290, y: 430 },
      { id: 'n7', type: 'CapPheDuyet', name: 'Hội đồng tín dụng', props: { cap: 'Hội sở / Vùng' }, ev: ['CH-003', 'CH-006'], also: ['d3'], x: 430, y: 360 },
      { id: 'n8', type: 'ChiTieu', name: 'Biến động doanh thu', props: { nguong: '20%', don_vi: '% so với kỳ trước' }, ev: ['CH-005'], x: 640, y: 400 },
      { id: 'n9', type: 'HoSo', name: 'Hồ sơ chứng minh doanh thu', props: { loai: 'Báo cáo tài chính' }, ev: ['CH-005'], x: 790, y: 310 },
      { id: 'n10', type: 'VanBan', name: 'QĐ 1520/2024/QĐ-TGĐ', props: { so_hieu: '1520/2024/QĐ-TGĐ' }, ev: ['CH-008'], x: 760, y: 90 }
    ],
    edges: [
      { id: 'e1', type: 'THUOC', from: 'n2', to: 'n1', props: {}, ev: ['CH-003'] },
      { id: 'e2', type: 'THUOC', from: 'n3', to: 'n1', props: {}, ev: ['CH-005'] },
      { id: 'e3', type: 'AP_DUNG_CHO', from: 'n2', to: 'n4', props: {}, ev: ['CH-003'] },
      { id: 'e4', type: 'AP_DUNG_CHO', from: 'n2', to: 'n5', props: {}, ev: ['CH-006'] },
      { id: 'e5', type: 'GIOI_HAN_BOI', from: 'n2', to: 'n6', props: { nguong: '15%' }, ev: ['CH-003'] },
      { id: 'e6', type: 'PHE_DUYET_BOI', from: 'n2', to: 'n7', props: { dieu_kien: 'Khoản vượt ngưỡng' }, ev: ['CH-003'], also: ['d3'] },
      { id: 'e7', type: 'DUA_TREN', from: 'n3', to: 'n8', props: { nguong: '20%' }, ev: ['CH-005'] },
      { id: 'e8', type: 'CAN_CO', from: 'n3', to: 'n9', props: {}, ev: ['CH-005'] },
      { id: 'e9', type: 'THAY_THE', from: 'n1', to: 'n10', props: {}, ev: ['CH-008'] }
    ]
  };

  /* Metadata: 4 groups. ro = read-only (system-owned). idx = indexed for search / access (changing it needs Re-indexing). */
  var metaGroups = [
    { id: 'general', title: 'Thông tin chung', fields: [
      { k: 'name', l: 'Tên tài liệu', idx: true },
      { k: 'docId', l: 'Document ID', ro: true },
      { k: 'docType', l: 'Loại tài liệu', type: 'select', opts: ['Quy định', 'Quy trình', 'Hướng dẫn', 'Biểu mẫu', 'Thông tư'], idx: true },
      { k: 'version', l: 'Version', ro: true },
      { k: 'docStatus', l: 'Trạng thái', type: 'select', opts: ['Có hiệu lực', 'Hết hiệu lực'], idx: true },
      { k: 'kb', l: 'Knowledge Base', ro: true },
      { k: 'source', l: 'Nguồn tài liệu', ro: true },
      { k: '_updated', l: 'Ngày cập nhật', ro: true, calc: true },
      { k: '_updatedBy', l: 'Người cập nhật', ro: true, calc: true }
    ] },
    { id: 'describe', title: 'Mô tả', side: true, fields: [
      { k: 'desc', l: 'Mô tả tài liệu', type: 'textarea', wide: true },
      { k: 'lang', l: 'Ngôn ngữ', type: 'select', opts: ['Tiếng Việt', 'Tiếng Anh', 'Song ngữ'], idx: true },
      { k: 'note', l: 'Thông tin bổ sung', type: 'textarea', wide: true }
    ] },
    { id: 'business', title: 'Bối cảnh nghiệp vụ', fields: [
      { k: 'domain', l: 'Lĩnh vực', type: 'select', opts: ['Tín dụng', 'Vận hành', 'Tuân thủ', 'Sản phẩm'], idx: true },
      { k: 'unit', l: 'Đơn vị nghiệp vụ', idx: true },
      { k: 'product', l: 'Sản phẩm / Dịch vụ', type: 'list', idx: true },
      { k: 'process', l: 'Quy trình nghiệp vụ', idx: true },
      { k: 'keywords', l: 'Từ khóa', type: 'list', idx: true }
    ] },
    { id: 'lifecycle', title: 'Vòng đời & Quản trị', fields: [
      { k: 'effective', l: 'Ngày hiệu lực', type: 'date' },
      { k: 'expiry', l: 'Ngày hết hiệu lực', type: 'date' },
      { k: 'owner', l: 'Owner' },
      { k: 'steward', l: 'Steward' },
      { k: 'approval', l: 'Phê duyệt', type: 'select', opts: ['Đã phê duyệt', 'Chờ phê duyệt', 'Từ chối'] }
    ] },
    { id: 'access', title: 'Kiểm soát truy cập', fields: [
      { k: 'scope', l: 'Phạm vi truy cập', type: 'select', opts: ['Toàn ngân hàng', 'Theo phòng ban', 'Theo vai trò'], idx: true },
      { k: 'roles', l: 'Vai trò được phép', type: 'list', idx: true },
      { k: 'depts', l: 'Phòng ban được phép', type: 'list', idx: true },
      { k: 'security', l: 'Mức bảo mật', type: 'select', opts: ['Public', 'Internal', 'Confidential', 'Restricted'], idx: true }
    ] }
  ];
  var meta = {
    docId: doc.id, name: 'Quy định cấp tín dụng đối với KHDN', kb: doc.kbName, docType: 'Quy định',
    lang: 'Tiếng Việt', note: '',
    desc: 'Quy định điều kiện, hạn mức, hồ sơ và thẩm quyền phê duyệt cấp tín dụng cho khách hàng doanh nghiệp lớn và SME.',
    source: doc.source,
    domain: 'Tín dụng', unit: 'Khối Khách hàng doanh nghiệp', product: ['Cho vay vốn lưu động', 'Bảo lãnh'], process: 'Thẩm định tín dụng',
    keywords: ['hạn mức', 'SME', 'vốn tự có'], tags: ['Quy định', 'Khối KHDN', 'Thẩm định tín dụng'],
    version: doc.ver, effective: '2026-07-01', expiry: '', docStatus: 'Có hiệu lực', owner: 'Nguyễn Lan', steward: 'Trần Hải', approval: 'Đã phê duyệt',
    scope: 'Theo phòng ban', roles: ['Chuyên viên tín dụng', 'Thẩm định viên', 'Quản lý rủi ro'], depts: ['Khối KHDN', 'Khối Quản trị rủi ro'], security: 'Internal',
    custom: { ma_sp_noi_bo: '00125', ngay_ra_soat: '2026-12-15', ty_le_tai_tro: '85.5', muc_uu_tien: 'Cao', kenh: 'App; Web', thoi_diem_ap_dung: '2026-12-01T09:00', so_ngay_xu_ly: '5' }
  };
  /* Custom metadata fields a document can carry: the Metadata Management fields (meta-catalog.js).
     A field set to Ngừng dùng (off) keeps the values already set but is not offered in "+ Thêm metadata". */
  /* a catalog field with the label of a built-in document field (e.g. Lĩnh vực) is that field, not a second one */
  var stdLabels = []; metaGroups.forEach(function (g) { g.fields.forEach(function (f) { stdLabels.push(f.l.toLowerCase()); }); });
  var kbSchema = window.ECP_META.fieldsOf('doc').filter(function (f) { return stdLabels.indexOf(f.label.toLowerCase()) < 0; })
    .map(function (f) { return { k: f.key, l: f.label, type: f.type, cat: f, opts: f.opts, desc: f.hint, scope: 'kb', usedBy: f.docs, off: !f.active }; });

  /* Version history (document + graph) and the parsed-content difference of older versions. */
  var docVersions = [
    { v: 'v2.3', note: 'Cập nhật ngưỡng điều chỉnh hạn mức theo bản gốc (Điều 9)', at: '2026-11-30T08:40:00', by: 'Nguyễn Lan', comps: ['Parsed Content', 'Chunk'], jobs: ['Re-chunking 1 chunk', 'Re-embedding 1 chunk', 'Re-indexing'], graph: 'g5' },
    { v: 'v2.2', note: 'Sửa ngày hiệu lực bị OCR sai (Điều 11), thêm tag Thẩm định tín dụng', at: '2026-10-15T09:20:00', by: 'Trần Hải', comps: ['Parsed Content', 'Metadata'], jobs: ['Re-chunking 1 chunk', 'Re-embedding 1 chunk', 'Re-indexing'], graph: 'g4',
      diff: { b12: 'Việc điều chỉnh hạn mức trong kỳ được thực hiện khi khách hàng doanh nghiệp có biến động doanh thu trên 25% so với kỳ đánh giá gần nhất.' } },
    { v: 'v2.1', note: 'Tải bản gốc mới, parse và chunk tự động lần đầu', at: '2026-08-02T14:05:00', by: 'Trần Hải', comps: ['Tài liệu gốc'], jobs: ['Toàn bộ pipeline (tải bản gốc mới)'], graph: 'g3',
      diff: { b12: 'Việc điều chỉnh hạn mức trong kỳ được thực hiện khi khách hàng doanh nghiệp có biến động doanh thu trên 25% so với kỳ đánh giá gần nhất.', b17: 'Quy định có hiệu lực kể từ ngày 01/09/2024.' } }
  ];
  var graphVersions = [
    { v: 'g5', docV: 'v2.3', at: '2026-11-30T08:52:00', by: 'Hệ thống (KG enrichment)', note: 'Sinh lại từ tài liệu v2.3: cập nhật ngưỡng Biến động doanh thu 25% → 20%' },
    { v: 'g4', docV: 'v2.2', at: '2026-10-16T10:00:00', by: 'Trần Minh Tuấn', note: 'Sửa tay: thêm entity "Hồ sơ chứng minh doanh thu" và quan hệ CAN_CO' },
    { v: 'g3', docV: 'v2.1', at: '2026-08-02T14:40:00', by: 'Hệ thống (Graph construction)', note: 'Dựng graph lần đầu từ tài liệu v2.1' }
  ];

  /* Immutable audit log (newest first). */
  var history = [
    { id: 'H-1012', at: '2026-11-30T08:52:00', by: 'Hệ thống', comp: 'Entity', act: 'Cập nhật', field: 'Biến động doanh thu · nguong', old: '25%', nw: '20%', sum: 'KG enrichment cập nhật ngưỡng theo Điều 9', ver: 'g5 (từ v2.3)', st: 'Published' },
    { id: 'H-1011', at: '2026-11-30T08:40:00', by: 'Nguyễn Lan', comp: 'Version', act: 'Publish', field: 'Phiên bản tài liệu', old: 'v2.2', nw: 'v2.3', sum: 'Publish v2.3: Parsed Content, Chunk', ver: 'v2.3', st: 'Published' },
    { id: 'H-1010', at: '2026-11-30T08:31:00', by: 'Nguyễn Lan', comp: 'Chunk', act: 'Manual override', field: 'CH-005 · nội dung', old: 'Điều 9. Điều chỉnh hạn mức\nViệc điều chỉnh hạn mức trong kỳ được thực hiện khi khách hàng doanh nghiệp có biến động doanh thu trên 25% so với kỳ đánh giá gần nhất.', nw: 'Điều 9. Điều chỉnh hạn mức\nViệc điều chỉnh hạn mức trong kỳ được thực hiện khi khách hàng doanh nghiệp có biến động doanh thu trên 20% so với kỳ đánh giá gần nhất, kèm hồ sơ chứng minh.', sum: 'Sửa ngưỡng biến động doanh thu trong chunk', ver: 'v2.3 (nháp)', st: 'Draft' },
    { id: 'H-1009', at: '2026-11-30T08:29:00', by: 'Nguyễn Lan', comp: 'Parsed Content', act: 'Sửa', field: 'Điều 9 · đoạn 1 (trang 2)', old: 'Việc điều chỉnh hạn mức trong kỳ được thực hiện khi khách hàng doanh nghiệp có biến động doanh thu trên 25% so với kỳ đánh giá gần nhất.', nw: 'Việc điều chỉnh hạn mức trong kỳ được thực hiện khi khách hàng doanh nghiệp có biến động doanh thu trên 20% so với kỳ đánh giá gần nhất, kèm hồ sơ chứng minh.', sum: 'Cập nhật ngưỡng 25% → 20% theo bản gốc', ver: 'v2.3 (nháp)', st: 'Draft' },
    { id: 'H-1008', at: '2026-10-16T10:00:00', by: 'Trần Minh Tuấn', comp: 'Relationship', act: 'Thêm', field: 'Điều 9 → Hồ sơ chứng minh doanh thu', old: '', nw: 'CAN_CO (cần có)', sum: 'Thêm quan hệ CAN_CO', ver: 'g4', st: 'Published' },
    { id: 'H-1007', at: '2026-10-16T09:58:00', by: 'Trần Minh Tuấn', comp: 'Entity', act: 'Thêm', field: 'Hồ sơ chứng minh doanh thu', old: '', nw: 'Hồ sơ · loai = Báo cáo tài chính', sum: 'Thêm entity Hồ sơ', ver: 'g4', st: 'Published' },
    { id: 'H-1006', at: '2026-10-15T09:20:00', by: 'Trần Hải', comp: 'Version', act: 'Publish', field: 'Phiên bản tài liệu', old: 'v2.1', nw: 'v2.2', sum: 'Publish v2.2: Parsed Content, Metadata', ver: 'v2.2', st: 'Published' },
    { id: 'H-1005', at: '2026-10-15T09:12:00', by: 'Trần Hải', comp: 'Metadata', act: 'Sửa', field: 'Tags', old: 'Quy định, Khối KHDN', nw: 'Quy định, Khối KHDN, Thẩm định tín dụng', sum: 'Thêm tag Thẩm định tín dụng', ver: 'v2.2 (nháp)', st: 'Draft' },
    { id: 'H-1004', at: '2026-10-15T09:05:00', by: 'Trần Hải', comp: 'Parsed Content', act: 'Sửa', field: 'Điều 11 · đoạn 1 (trang 3)', old: 'Quy định có hiệu lực kể từ ngày 01/09/2024.', nw: 'Quy định có hiệu lực kể từ ngày 01/07/2026 và thay thế Quy định số 1520/2024/QĐ-TGĐ.', sum: 'Bổ sung câu bị OCR bỏ sót', ver: 'v2.2 (nháp)', st: 'Draft' },
    { id: 'H-1003', at: '2026-08-02T14:05:00', by: 'Trần Hải', comp: 'Version', act: 'Publish', field: 'Phiên bản tài liệu', old: 'v2.0', nw: 'v2.1', sum: 'Tải bản gốc mới, chạy toàn bộ pipeline', ver: 'v2.1', st: 'Published' }
  ];

  return { doc: doc, docNames: docNames, blocks: blocks, chunks: chunks, ontology: ontology, graph: graph, metaGroups: metaGroups, meta: meta,
    kbSchema: kbSchema, docVersions: docVersions, graphVersions: graphVersions, history: history, me: 'Nguyễn Lan' };
})();
