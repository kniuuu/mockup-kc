/* v3 · the knowledge a KB serves to Explorer APIs and Evaluation (mock "backend").
   Chunks = the parsed sample document (kb-doc-data.js, d1) + short chunks of the other sample documents.
   Graph = the KB's PUBLISHED graph: what Quality › Publish Candidate Graph last wrote (localStorage ecp-kb-graph-<kb>),
   otherwise the fixture (kb-doc-data.js graph + the KB-level entities of kb-graph.js). Never the candidate. */
(function () {
  var D = window.KD_DATA;
  var DOCN = { d1: 'Quy định cấp tín dụng đối với KHDN', d2: 'Hướng dẫn thẩm định hồ sơ vay vốn lưu động', d3: 'Quy trình phê duyệt tín dụng cấp Hội đồng', d4: 'Đào tạo: Sản phẩm tín dụng SME 2024', d6: 'Mẫu tờ trình đề xuất hạn mức', d7: 'Thông tư 39/2016/TT-NHNN' };
  function blockText(id) { var b = D.blocks.filter(function (x) { return x.id === id; })[0]; if (!b) return ''; return b.type === 'table' ? b.caption + ': ' + b.rows.slice(1).map(function (r) { return r.join(' · '); }).join('; ') : b.text; }
  var CHUNKS = D.chunks.map(function (c) {
    var bl = c.blocks.map(function (b) { return D.blocks.filter(function (x) { return x.id === b; })[0]; });
    var head = bl.filter(function (b) { return b.type === 'h3' || b.type === 'h2'; }).map(function (b) { return b.text; }).pop() || bl[0].sec;
    return { id: c.id, doc: 'd1', heading: head, page: bl[0].page, text: c.blocks.map(blockText).join(' ') };
  }).concat([
    { id: 'd2-CH-004', doc: 'd2', heading: 'Điều 5. Hồ sơ vay vốn lưu động', page: 2, text: 'Hồ sơ vay vốn lưu động gồm báo cáo tài chính 2 năm gần nhất, kế hoạch kinh doanh và hồ sơ chứng minh doanh thu trong 6 tháng gần nhất.' },
    { id: 'd2-CH-007', doc: 'd2', heading: '5. Vòng quay vốn lưu động', page: 3, text: 'Nhu cầu vốn lưu động được xác định bằng doanh thu kế hoạch chia cho vòng quay vốn lưu động năm trước.' },
    { id: 'd3-CH-002', doc: 'd3', heading: 'Điều 12. Phê duyệt cấp Hội đồng', page: 1, text: 'Khoản cấp tín dụng trên 50 tỷ đồng do Hội đồng tín dụng Hội sở phê duyệt; khoản đến 50 tỷ đồng do Giám đốc Vùng phê duyệt.' },
    { id: 'd4-CH-011', doc: 'd4', heading: 'Sản phẩm tín dụng SME', page: 6, text: 'Khách hàng SME có doanh thu năm dưới 200 tỷ đồng được áp dụng hạn mức theo Bảng 1 của Quy định cấp tín dụng.' },
    { id: 'd7-CH-003', doc: 'd7', heading: 'Điều 7. Điều kiện vay vốn', page: 4, text: 'Tổ chức tín dụng xem xét cho vay khi khách hàng có phương án sử dụng vốn khả thi và khả năng tài chính để trả nợ.' }
  ]);
  /* the KB-level entities kb-graph.js adds to the sample document graph */
  var EXTRA_N = [
    { id: 'n11', type: 'DieuKhoan', name: 'Điều 5 – Hồ sơ vay vốn lưu động', props: { so_hieu: 'Điều 5', tieu_de: 'Hồ sơ vay vốn lưu động' }, ev: ['d2-CH-004'] },
    { id: 'n12', type: 'HoSo', name: 'Báo cáo tài chính 2 năm gần nhất', props: { loai: 'Báo cáo tài chính' }, ev: ['d2-CH-004'] },
    { id: 'n13', type: 'DieuKhoan', name: 'Điều 12 – Phê duyệt cấp Hội đồng', props: { so_hieu: 'Điều 12', tieu_de: 'Phê duyệt cấp Hội đồng' }, ev: ['d3-CH-002'] },
    { id: 'n14', type: 'CapPheDuyet', name: 'Giám đốc Vùng', props: { cap: 'Vùng' }, ev: ['d3-CH-002'] }];
  var EXTRA_E = [
    { id: 'e10', type: 'CAN_CO', from: 'n11', to: 'n12', props: {}, ev: ['d2-CH-004'] }, { id: 'e11', type: 'CAN_CO', from: 'n11', to: 'n9', props: {}, ev: ['d2-CH-004'] },
    { id: 'e12', type: 'PHE_DUYET_BOI', from: 'n13', to: 'n7', props: { dieu_kien: 'Trên 50 tỷ đồng' }, ev: ['d3-CH-002'] }, { id: 'e13', type: 'PHE_DUYET_BOI', from: 'n13', to: 'n14', props: { dieu_kien: 'Đến 50 tỷ đồng' }, ev: ['d3-CH-002'] },
    { id: 'e14', type: 'THUOC', from: 'n13', to: 'n1', props: {}, ev: ['d3-CH-002'] }, { id: 'e15', type: 'THUOC', from: 'n11', to: 'n10', props: {}, ev: ['d2-CH-004'] }];

  function published(kb) {
    var s = null; try { s = JSON.parse(localStorage.getItem('ecp-kb-graph-' + kb) || 'null'); } catch (e) {}
    if (s && s.GP) return { G: s.GP, ver: s.graphVer };
    var g = JSON.parse(JSON.stringify(D.graph));
    g.nodes.forEach(function (n) { delete n.x; delete n.y; delete n.also; }); g.edges.forEach(function (e) { delete e.also; });
    return { G: { nodes: g.nodes.concat(EXTRA_N), edges: g.edges.concat(EXTRA_E) }, ver: 'g9' };
  }
  function norm(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase(); }
  function toks(s) { return norm(s).split(/[^a-z0-9%]+/).filter(function (w) { return w.length > 1; }); }
  /* hybrid = 0.5 · BM25-like term overlap + 0.5 · "vector" similarity (mock: overlap of word bigrams), both 0..1 */
  function search(q, k) {
    var qt = toks(q), big = function (t) { var o = {}; for (var i = 0; i < t.length - 1; i++) o[t[i] + ' ' + t[i + 1]] = 1; return o; }, qb = big(qt);
    return CHUNKS.map(function (c) {
      var ct = toks(c.heading + ' ' + c.text), set = {}; ct.forEach(function (w) { set[w] = 1; });
      var hit = qt.filter(function (w) { return set[w]; }).length, bm = qt.length ? hit / qt.length : 0;
      var cb = big(ct), bh = Object.keys(qb).filter(function (x) { return cb[x]; }).length, vec = Math.min(1, 0.35 + (Object.keys(qb).length ? bh / Object.keys(qb).length : 0) * 0.65) * (hit ? 1 : 0.6);
      return { chunk: c, bm25: +bm.toFixed(3), vector: +vec.toFixed(3), score: +(0.5 * bm + 0.5 * vec).toFixed(3) };
    }).sort(function (a, b) { return b.score - a.score; }).slice(0, k || 5);
  }
  window.ECP_V3KG = { DOCN: DOCN, CHUNKS: CHUNKS, ONT: D.ontology, published: published, search: search, norm: norm,
    chunk: function (id) { return CHUNKS.filter(function (c) { return c.id === id; })[0]; } };
})();
