/* KB workspace › Graph (kb-graph.html?kb=<id>&embed=1): the Knowledge Graph of the whole KB as instances
   (entities + relationships between them), edited with the same graph UI as Document Detail › Knowledge Graph (kb-doc-graph.js).
   This file is the small KD core that kb-doc-graph.js needs, at KB level: the KB's ontology preset (read-only, ECP_KB.ontologyOf),
   its published graph (read-only here: instances are added / edited / removed in Document Detail › Knowledge Graph and go live with
   that document's Publish Version) and the evidence = source documents of the KB, filtered by the user's access (ACCESS).
   Backend: the KB graph = union of the published contributions of each document; access is checked per document.
   Mock: the graph of a KB is a fixture below; publish / draft are kept in this browser (localStorage ecp-kb-graph-<kb>). */
(function () {
  var P = window.ECP_KB, D0 = window.KD_DATA;
  var qs = new URLSearchParams(location.search), kb = P.get(qs.get('kb') || 'credit-corp') || P.get('credit-corp');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  var norm = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase(); };
  var lang = function () { return document.documentElement.lang || 'vi'; };
  var nowIso = function () { var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 19); };
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function hl(text, q) {
    if (!q) return esc(text);
    var n = norm(text), nq = norm(q), out = '', i = 0, j;
    while ((j = n.indexOf(nq, i)) !== -1) { out += esc(text.slice(i, j)) + '<mark class="kd-hit">' + esc(text.slice(j, j + q.length)) + '</mark>'; i = j + q.length; }
    return out + esc(text.slice(i));
  }
  var ICO = {
    search: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    close: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    chev: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'
  };

  /* ---------- ontology presets (types + relationships only; instances are data of each KB) ---------- */
  var C = function (i) { return 'var(--os-r' + i + ')'; };
  var ONTS = {
    'tin-dung-dn': D0.ontology,
    'the-tin-dung': { types: {
        SanPhamThe: { label: 'Sản phẩm thẻ', color: C(1), props: [{ k: 'ma', l: 'Mã sản phẩm', req: true }, { k: 'hang', l: 'Hạng thẻ' }] },
        BieuPhi: { label: 'Biểu phí', color: C(4), props: [{ k: 'muc', l: 'Mức phí', req: true }, { k: 'ky', l: 'Kỳ thu' }] },
        UuDai: { label: 'Ưu đãi', color: C(2), props: [{ k: 'ty_le', l: 'Tỷ lệ / giá trị' }] },
        DieuKien: { label: 'Điều kiện phát hành', color: C(3), props: [{ k: 'noi_dung', l: 'Nội dung', req: true }] },
        PhanKhuc: { label: 'Phân khúc KH', color: C(5), props: [{ k: 'ma', l: 'Mã phân khúc', req: true }] },
        VanBan: { label: 'Văn bản', color: C(6), props: [{ k: 'so_hieu', l: 'Số hiệu', req: true }] } },
      rels: {
        CO_PHI: { label: 'có phí', from: ['SanPhamThe'], to: ['BieuPhi'], props: [] },
        CO_UU_DAI: { label: 'có ưu đãi', from: ['SanPhamThe'], to: ['UuDai'], props: [{ k: 'den_ngay', l: 'Đến ngày' }] },
        YEU_CAU: { label: 'yêu cầu', from: ['SanPhamThe'], to: ['DieuKien'], props: [] },
        DANH_CHO: { label: 'dành cho', from: ['SanPhamThe'], to: ['PhanKhuc'], props: [] },
        QUY_DINH_BOI: { label: 'quy định bởi', from: ['SanPhamThe', 'BieuPhi'], to: ['VanBan'], props: [] } } },
    global: { types: {
        VanBan: { label: 'Văn bản', color: C(6), props: [{ k: 'so_hieu', l: 'Số hiệu', req: true }, { k: 'hieu_luc', l: 'Ngày hiệu lực' }] },
        DieuKhoan: { label: 'Điều khoản', color: C(1), props: [{ k: 'so_hieu', l: 'Số điều', req: true }, { k: 'tieu_de', l: 'Tiêu đề' }] },
        SanPham: { label: 'Sản phẩm', color: C(2), props: [{ k: 'ma', l: 'Mã sản phẩm' }] },
        QuyTrinh: { label: 'Quy trình', color: C(4), props: [{ k: 'ma', l: 'Mã quy trình' }] },
        DonVi: { label: 'Đơn vị', color: C(3), props: [{ k: 'khoi', l: 'Khối' }] } },
      rels: {
        THUOC: { label: 'thuộc', from: ['DieuKhoan'], to: ['VanBan'], props: [] },
        AP_DUNG_CHO: { label: 'áp dụng cho', from: ['DieuKhoan', 'QuyTrinh'], to: ['SanPham'], props: [] },
        CAN_CU: { label: 'căn cứ', from: ['QuyTrinh'], to: ['VanBan', 'DieuKhoan'], props: [] },
        PHU_TRACH: { label: 'phụ trách', from: ['DonVi'], to: ['QuyTrinh', 'SanPham'], props: [] } } }
  };
  var pre = P.ONT_PRESETS.filter(function (x) { return x.id === kb.ontology; })[0] || P.ONT_PRESETS[0];
  var ONT = clone(ONTS[pre.id] || ONTS.global);
  ONT.name = pre.name; ONT.ver = 'v' + pre.version; ONT.approved = pre.approved;

  /* ---------- the KB's instance graph (fixture); ev = ids of the KB's source documents ---------- */
  var DOCS = { d1: 'Quy định cấp tín dụng đối với KHDN', d2: 'Hướng dẫn thẩm định hồ sơ vay vốn lưu động', d3: 'Quy trình phê duyệt tín dụng cấp Hội đồng', d4: 'Đào tạo: Sản phẩm tín dụng SME 2024',
    d5: 'Biên bản họp HĐTD 09/2024 (scan)', d6: 'Mẫu tờ trình đề xuất hạn mức', d7: 'Thông tư 39/2016/TT-NHNN', d8: 'Phụ lục 02: DN mới thành lập' };
  /* documents the signed-in user may NOT open (mock): their contribution is counted but not listed */
  var ACCESS = { d5: false };
  var CH = { 'CH-001': 'd1', 'CH-003': 'd1', 'CH-004': 'd1', 'CH-005': 'd1', 'CH-006': 'd4', 'CH-008': 'd7' };
  function N(id, type, name, props, ev, x, y) { return { id: id, type: type, name: name, props: props, ev: ev, x: x, y: y }; }
  function E(id, type, from, to, props, ev) { return { id: id, type: type, from: from, to: to, props: props || {}, ev: ev }; }
  function fixture() {
    if (P.isEmpty(kb)) return { nodes: [], edges: [] };
    if (pre.id === 'tin-dung-dn') {
      var g = clone(D0.graph), ev = function (x) { x.evc = x.ev.slice(); x.ev = x.ev.map(function (c) { return CH[c] || 'd1'; }).concat(x.also || []).filter(function (v, i, a) { return a.indexOf(v) === i; }); delete x.also; };
      g.nodes.forEach(ev); g.edges.forEach(ev);
      g.nodes.push(N('n11', 'DieuKhoan', 'Điều 5 – Hồ sơ vay vốn lưu động', { so_hieu: 'Điều 5', tieu_de: 'Hồ sơ vay vốn lưu động' }, ['d2'], 980, 220),
        N('n12', 'HoSo', 'Báo cáo tài chính 2 năm gần nhất', { loai: 'Báo cáo tài chính' }, ['d2', 'd6'], 1000, 380),
        N('n13', 'DieuKhoan', 'Điều 12 – Phê duyệt cấp Hội đồng', { so_hieu: 'Điều 12', tieu_de: 'Phê duyệt cấp Hội đồng' }, ['d3', 'd5'], 560, 520),
        N('n14', 'CapPheDuyet', 'Giám đốc Vùng', { cap: 'Vùng' }, ['d3'], 330, 560));
      g.edges.push(E('e10', 'CAN_CO', 'n11', 'n12', {}, ['d2']), E('e11', 'CAN_CO', 'n11', 'n9', {}, ['d2']), E('e12', 'PHE_DUYET_BOI', 'n13', 'n7', { dieu_kien: 'Trên 50 tỷ đồng' }, ['d3']),
        E('e13', 'PHE_DUYET_BOI', 'n13', 'n14', { dieu_kien: 'Đến 50 tỷ đồng' }, ['d3']), E('e14', 'THUOC', 'n13', 'n1', {}, ['d3']), E('e15', 'THUOC', 'n11', 'n10', {}, ['d2']));
      return g;
    }
    if (pre.id === 'the-tin-dung') return {
      nodes: [N('n1', 'SanPhamThe', 'MSB Visa Platinum', { ma: 'VISA-PLT', hang: 'Platinum' }, ['d1'], 420, 230), N('n2', 'SanPhamThe', 'MSB Mastercard mDigi', { ma: 'MC-MDIGI', hang: 'Classic' }, ['d4'], 760, 250),
        N('n3', 'BieuPhi', 'Phí thường niên Platinum', { muc: '1.200.000 đ', ky: 'Năm' }, ['d6'], 240, 90), N('n4', 'BieuPhi', 'Phí rút tiền mặt', { muc: '4% (tối thiểu 100.000 đ)' }, ['d6'], 600, 70),
        N('n5', 'UuDai', 'Hoàn tiền 10% ăn uống', { ty_le: '10%' }, ['d4'], 960, 140), N('n6', 'DieuKien', 'Thu nhập từ 20 triệu/tháng', { noi_dung: 'Thu nhập bình quân ≥ 20 triệu đồng/tháng' }, ['d2'], 200, 380),
        N('n7', 'PhanKhuc', 'Khách hàng Affluent', { ma: 'AFF' }, ['d1'], 480, 430), N('n8', 'VanBan', 'QĐ phát hành thẻ tín dụng 2026', { so_hieu: '0810/2026/QĐ-TGĐ' }, ['d7'], 820, 440)],
      edges: [E('e1', 'CO_PHI', 'n1', 'n3', {}, ['d6']), E('e2', 'CO_PHI', 'n1', 'n4', {}, ['d6']), E('e3', 'CO_PHI', 'n2', 'n4', {}, ['d6']), E('e4', 'CO_UU_DAI', 'n2', 'n5', { den_ngay: '31/12/2026' }, ['d4']),
        E('e5', 'YEU_CAU', 'n1', 'n6', {}, ['d2']), E('e6', 'DANH_CHO', 'n1', 'n7', {}, ['d1']), E('e7', 'QUY_DINH_BOI', 'n1', 'n8', {}, ['d7']), E('e8', 'QUY_DINH_BOI', 'n2', 'n8', {}, ['d7'])] };
    var nm = kb.name;
    return {
      nodes: [N('n1', 'VanBan', 'Quy định ' + nm, { so_hieu: '1105/2026/QĐ-TGĐ', hieu_luc: '01/07/2026' }, ['d1'], 430, 70), N('n2', 'DieuKhoan', 'Điều 4 – Phạm vi áp dụng', { so_hieu: 'Điều 4', tieu_de: 'Phạm vi áp dụng' }, ['d1'], 240, 220),
        N('n3', 'DieuKhoan', 'Điều 7 – Điều kiện thực hiện', { so_hieu: 'Điều 7', tieu_de: 'Điều kiện thực hiện' }, ['d1', 'd2'], 620, 220), N('n4', 'SanPham', nm, { ma: kb.id.toUpperCase().slice(0, 10) }, ['d4'], 430, 380),
        N('n5', 'QuyTrinh', 'Quy trình xử lý yêu cầu', { ma: 'QT-' + kb.id.slice(0, 4).toUpperCase() + '-01' }, ['d3'], 800, 380), N('n6', 'DonVi', 'Khối Bán lẻ', { khoi: 'Bán lẻ' }, ['d3'], 980, 230)],
      edges: [E('e1', 'THUOC', 'n2', 'n1', {}, ['d1']), E('e2', 'THUOC', 'n3', 'n1', {}, ['d1']), E('e3', 'AP_DUNG_CHO', 'n2', 'n4', {}, ['d1']), E('e4', 'AP_DUNG_CHO', 'n5', 'n4', {}, ['d3']),
        E('e5', 'CAN_CU', 'n5', 'n3', {}, ['d3']), E('e6', 'PHU_TRACH', 'n6', 'n5', {}, ['d3'])] };
  }

  /* ---------- state (published / saved draft kept per KB in this browser) ---------- */
  var KEY = 'ecp-kb-graph-' + kb.id, saved = null;
  try { if (qs.get('mock') === 'reset') localStorage.removeItem(KEY); saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  var G0 = fixture(), first = P.isEmpty(kb) ? 'g0' : 'g9';
  var S = saved || {
    GP: G0, GD: clone(G0), graphVer: first, gBase: first,
    graphVersions: [{ v: first, docV: P.isEmpty(kb) ? 'KB mới tạo' : 'Graph construction · ' + Object.keys(DOCS).length + ' tài liệu', at: P.isEmpty(kb) ? (kb.created.at || nowIso()) : '2026-11-30T08:52:00', by: P.isEmpty(kb) ? 'Hệ thống' : 'Hệ thống (Graph construction)', note: P.isEmpty(kb) ? 'Graph trống: chưa có tài liệu nào được xử lý' : 'Dựng graph từ tài liệu đã xử lý của KB' }]
  };
  /* Published (Explorer) shows what is live; Candidate (Quality) shows the saved candidate */
  S.GW = clone(qs.get('mode') === 'candidate' ? S.GD : S.GP); S.history = []; S.jobs = []; S.jid = 4840; S.tab = 'graph'; S.docVer = '';
  S.P = { chunks: [] }; S.D = S.P;
  function persist() { try { localStorage.setItem(KEY, JSON.stringify({ GP: S.GP, GD: S.GD, graphVer: S.graphVer, gBase: S.gBase, graphVersions: S.graphVersions })); } catch (e) {} }

  /* ---------- dialogs, jobs, history (same contract as kb-doc.js) ---------- */
  function dlg(o) {
    var d = document.createElement('dialog');
    d.className = 'q-dialog kd-dlg' + (o.size ? ' is-' + o.size : '');
    d.innerHTML = '<h2>' + esc(o.title) + '</h2><div class="kd-dlg-body">' + (o.html || '') + '</div><div class="qd-foot"></div>';
    var foot = d.querySelector('.qd-foot');
    (o.actions || [{ l: 'Đóng', cls: 'btn-secondary' }]).forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (a.cls || 'btn-secondary'); b.textContent = a.l;
      if (a.id) b.setAttribute('data-act', a.id);
      b.addEventListener('click', function () { if (a.fn && a.fn(d) === false) return; d.close(); });
      foot.appendChild(b);
    });
    d.addEventListener('close', function () { d.remove(); if (o.onClose) o.onClose(); });
    document.body.appendChild(d); d.showModal();
    if (o.mount) o.mount(d);
    return d;
  }
  function confirmDlg(title, html, okLabel, fn, danger) { return dlg({ title: title, html: html, actions: [{ l: 'Hủy', cls: 'btn-secondary' }, { l: okLabel, cls: danger ? 'btn-danger' : 'btn-primary', fn: fn }] }); }
  function toast(m) { P.toast(m); }
  function rec(o) { o.at = o.at || nowIso(); o.by = o.by || KD.ME; S.history.unshift(o); }
  /* publish → Graph index + entity search sync (mock: a toast per step) */
  function runJob(job) {
    var i = 0;
    (function step() {
      if (i >= job.steps.length) return toast('Graph ' + job.ver + ' đã sẵn sàng cho Ask / Search.');
      setTimeout(function () { i++; step(); }, 1200);
    })();
  }
  var PANE = null;
  /* parsed structure of a document: the sample document (d1) has its real blocks and chunks; the others a short generated one */
  var EXP = {}, STRUCT = {};
  /* a document shows its structure (Văn bản → Section → Heading → Paragraph → Chunk → Point) when opened, or when it is the
     one document the Published Graph is filtered to */
  function open(d) { return EXP[d] !== undefined ? EXP[d] : KD.kcDoc === d && MODE !== 'candidate'; }
  function structure(d) {
    if (STRUCT[d]) return STRUCT[d];
    if (d === 'd1') {
      var bl = D0.blocks;
      return (STRUCT[d] = { blocks: bl, chunks: D0.chunks.map(function (c) { return { id: c.id, blocks: c.blocks, emb: c.emb, err: c.err, text: c.blocks.map(function (b) { var x = byId(bl, b); return x.type === 'table' ? x.caption : x.text; }).join(' ') }; }) });
    }
    var nm = DOCS[d], B = [
      { id: 'b1', type: 'h1', page: 1, text: nm }, { id: 'b2', type: 'h2', page: 1, text: 'Chương I. Quy định chung' },
      { id: 'b3', type: 'h3', page: 1, text: 'Điều 1. Phạm vi và đối tượng' }, { id: 'b4', type: 'p', page: 1, text: 'Văn bản này quy định ' + nm.toLowerCase() + ' áp dụng trong toàn hệ thống MSB.' },
      { id: 'b5', type: 'h3', page: 1, text: 'Điều 2. Giải thích từ ngữ' }, { id: 'b6', type: 'p', page: 1, text: 'Các thuật ngữ trong văn bản được hiểu theo quy định nội bộ hiện hành.' },
      { id: 'b7', type: 'h2', page: 2, text: 'Chương II. Nội dung chính' }, { id: 'b8', type: 'h3', page: 2, text: 'Điều 5. Quy định cụ thể' },
      { id: 'b9', type: 'p', page: 2, text: 'Đơn vị nghiệp vụ thực hiện theo các bước và ngưỡng nêu tại văn bản.' }, { id: 'b10', type: 'p', page: 2, text: 'Trường hợp vượt ngưỡng phải trình cấp có thẩm quyền phê duyệt.' }];
    return (STRUCT[d] = { blocks: B, chunks: [{ id: 'CH-001', blocks: ['b1', 'b2', 'b3', 'b4'], text: B[3].text }, { id: 'CH-002', blocks: ['b5', 'b6'], text: B[5].text }, { id: 'CH-003', blocks: ['b7', 'b8', 'b9', 'b10'], text: B[8].text + ' ' + B[9].text }] });
  }
  function rerender() { persist(); if (PANE) PANE(); empty(); }
  /* a graph with no entity yet (new KB): say why, and how to start */
  function empty() {
    var c = $('[data-g-canvas]'); if (!c) return;
    var box = $('.kbg-empty', c);
    if (!box) { box = document.createElement('div'); box.className = 'kbg-empty'; box.innerHTML = '<b>Chưa có entity nào</b><span class="muted text-sm">Graph được dựng khi tài liệu của KB xử lý xong. Bạn cũng có thể thêm tay bằng nút + Entity.</span>'; c.appendChild(box); }
    box.hidden = S.GW.nodes.length > 0;
  }

  var Q = encodeURIComponent(kb.id), MODE = qs.get('mode') === 'candidate' ? 'candidate' : 'published';
  /* opened from Evaluation › View Visualization: the question that sent the user here */
  var EVQ = qs.get('evq') ? { id: qs.get('evq'), q: qs.get('evt') || '', st: qs.get('evs') || '' } : null;
  var KD = window.KD = {
    scope: 'kb', mode: MODE, evq: EVQ, kbId: kb.id, DOCS: P.isEmpty(kb) ? {} : DOCS,   /* Knowledge Correction (kb-kc.js): scope filter by document */
    ontHref: 'kb-workspace.html?kb=' + Q + '&tab=quality&qv=ontology',
    qualityHref: function (sel) { return 'kb-workspace.html?kb=' + Q + '&tab=quality&qv=graph' + (sel ? '&sel=' + encodeURIComponent(sel) : ''); }, S: S, DATA: { ontology: ONT }, ME: (P.person(P.me() || 'nl') || { name: 'Nguyễn Lan' }).name, ICO: ICO,
    $: $, $$: $$, esc: esc, clone: clone, same: same, norm: norm, hl: hl, byId: byId, nowIso: nowIso, toast: toast, rec: rec, dlg: dlg, confirmDlg: confirmDlg, runJob: runJob,
    fmtDT: function (iso) { return new Intl.DateTimeFormat(lang(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); },
    nextVer: function (v) { return 'g' + (+v.slice(1) + 1); },
    unsaved: function () { return !same(S.GW, S.GD); }, hasGraphDraft: function () { return !same(S.GD, S.GP); },
    refreshChrome: empty, rerender: rerender,
    pane: function (name, fn) { PANE = fn; },
    /* Lexical layer at KB level: the source documents. A document opens into its structure (Section → Heading → Paragraph →
       Chunk → Point) from its panel; then its entities link to their chunks, else to the document (MENTIONED_IN). */
    lexical: function (G) {
      var used = {}, nodes = [], edges = [];
      G.nodes.forEach(function (n) { (n.ev || []).forEach(function (d) { if (DOCS[d]) used[d] = 1; }); });
      Object.keys(DOCS).filter(function (d) { return used[d] && (!KD.kcDoc || d === KD.kcDoc); }).forEach(function (d) {
        var p = 'L:' + d + ':', info = { name: DOCS[d], sub: d.toUpperCase(), href: 'kb-workspace.html?kb=' + encodeURIComponent(kb.id) + '&tab=quality&qv=content&doc=' + d };
        var t = open(d) ? KD.lexTree(p, info, structure(d).blocks, structure(d).chunks) : { nodes: [{ id: p + 'doc', kind: 'doc', name: info.name, sub: info.sub, href: info.href }], edges: [] };
        nodes = nodes.concat(t.nodes); edges = edges.concat(t.edges);
        G.nodes.forEach(function (n, i) {
          if ((n.ev || []).indexOf(d) === -1) return;
          if (!open(d)) return edges.push({ from: n.id, to: p + 'doc', type: 'MENTIONED_IN' });
          var cs = structure(d).chunks, hit = (n.evc || []).filter(function (c) { return cs.some(function (x) { return x.id === c; }); });
          (hit.length ? hit : [cs[i % cs.length].id]).forEach(function (c) { edges.push({ from: n.id, to: p + c, type: 'FROM_CHUNK' }); });
        });
      });
      return { nodes: nodes, edges: edges };
    },
    lexOpen: function (id) { return open(id.split(':')[1]); },
    lexToggle: function (id) { var d = id.split(':')[1]; EXP[d] = !open(d); },
    /* evidence at KB level = the source documents; a link opens that document's own graph */
    evHtml: function (ev) {
      return ev && ev.length ? ev.map(function (d) { return '<a class="link text-sm" target="_top" href="kb-workspace.html?kb=' + encodeURIComponent(kb.id) + '&amp;tab=quality&amp;qv=content&amp;doc=' + d + '">' + esc(DOCS[d] || d) + '</a>'; }).join('<br>') : '<span class="muted">Thêm thủ công, chưa có tài liệu nguồn</span>';
    },
    /* panel of a selected instance: its source documents the user may see, each with "Xem nguồn" and "Mở tài liệu để hiệu chỉnh" */
    srcHtml: function (x) {
      var ev = x.ev || [], ok = ev.filter(function (d) { return ACCESS[d] !== false && DOCS[d]; }), no = ev.length - ok.length, q = encodeURIComponent(kb.id);
      return '<h3 class="kd-sub">Tài liệu nguồn (' + ev.length + ')</h3>' + (ok.length ? '<ul class="kd-srcs">' + ok.map(function (d) {
        return '<li><span class="kd-layer is-lex">LEXICAL</span><b>' + esc(DOCS[d]) + '</b><span class="muted text-xs mono">' + d.toUpperCase() + '</span><div class="kd-ck-acts"><a class="btn btn-ghost btn-sm" target="_blank" href="kb-document.html?kb=' + q + '&amp;doc=' + d + '&amp;view=source">Tài liệu gốc</a>' +
          '<a class="btn btn-secondary btn-sm" target="_top" href="kb-workspace.html?kb=' + q + '&amp;tab=quality&amp;qv=content&amp;doc=' + d + '&amp;dt=chunks">Xem chunk bằng chứng</a></div></li>';
      }).join('') + '</ul>' : '<p class="muted text-sm">Chưa có tài liệu nguồn.</p>') +
        (no ? '<p class="muted text-sm">' + no + ' tài liệu nguồn khác bạn không có quyền xem.</p>' : '') +
        (ok.length > 1 ? '<p class="kd-note">' + ok.length + ' tài liệu có hiệu lực cùng xác nhận. Khi một tài liệu bị thay thế, entity / quan hệ này vẫn giữ vì còn tài liệu khác hỗ trợ.</p>' : '');
    },
    evPick: function () {
      return P.isEmpty(kb) ? '' : '<div class="field"><span class="field-label">Tài liệu nguồn <span class="muted">(tùy chọn)</span></span><div class="kd-evpick">' + Object.keys(DOCS).map(function (d) { return '<label class="check"><input type="checkbox" value="' + d + '"> <span class="text-sm">' + esc(DOCS[d]) + '</span></label>'; }).join('') + '</div></div>';
    }
  };
  document.addEventListener('DOMContentLoaded', function () {
    if (PANE) PANE();
    empty();
  });
})();
