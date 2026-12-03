/* Document Detail · tab Knowledge Graph.
   Left: graph (or table) view with zoom / pan / fit, entity & relationship details in a floating panel.
   Right: entities grouped by entity type, searchable; clicking one highlights and centers its node.
   Document level: add / edit / remove ("Gỡ khỏi tài liệu này") the entity and relationship instances of this document.
   GP published gN, GD = the Graph part of the document draft, GW working copy. "Lưu bản nháp Graph" saves into the document
   draft (vX.Y+1); the graph goes live only with the document's "Publish Version" (gN+1 with it). "Bỏ thay đổi Graph" drops only
   the Graph part of the draft. Every change is validated against the approved ontology (DATA.ontology), read-only here.
   Also the KB-level graph (kb-graph.html, KB workspace › Graph): KD.scope === 'kb', READ-ONLY: the published knowledge of every
   document of the KB; an instance lists its source documents (the ones the user may see) with "Xem nguồn" / "Mở tài liệu để hiệu chỉnh".
   Graph layers: Semantic (entities + relationships, editable) and Lexical (read-only: the text the entities come from).
   Lexical = the structure of the text: Document → Section → Heading / Title → Paragraph → Chunk → Point (the chunk's vector),
   with entity → chunk (FROM_CHUNK). At KB level KD.lexical gives one such tree per expanded document (collapsed: the document
   only, entity → document MENTIONED_IN). Lexical nodes can be moved and inspected, not edited. */
(function () {
  var KD = window.KD, S = KD.S, DATA = KD.DATA, ONT = DATA.ontology, $ = KD.$, $$ = KD.$$, esc = KD.esc, KBS = KD.scope === 'kb';
  /* v3: at KB level the graph is either the editable Candidate Graph (Quality) or the read-only Published Graph (Explorer) */
  var CAND = KBS && KD.mode === 'candidate', RO = KBS && !CAND;
  var DEL = CAND ? 'Xóa khỏi Candidate Graph' : 'Gỡ khỏi tài liệu này', WHEN = CAND ? 'Có hiệu lực khi Publish Candidate Graph.' : 'Có hiệu lực khi Publish Version của tài liệu.';
  var VIEW = { k: 1, tx: 0, ty: 0, fitted: false, mode: CAND ? 'table' : 'graph' }, SEL = null, EDIT = false, Q = '', R = 24, OPEN = {};
  var drag = null, END = null, ETYPE = null, CON = null, LINK = false;   /* LINK: "Kéo nối quan hệ" mode, drag from any entity */   /* CON: a new relationship being dragged from a selected entity */
  var LAYER = { sem: true, lex: KBS }, LEXPOS = {};   /* graph layers shown; positions of moved lexical nodes */
  var LREL = { HAS_SECTION: 'có section', HAS_HEADING: 'có heading', HAS_PARAGRAPH: 'có paragraph', IN_CHUNK: 'nằm trong chunk', HAS_POINT: 'có point', FROM_CHUNK: 'trích từ chunk', MENTIONED_IN: 'xuất hiện trong' };   /* END: an end of the selected relationship being dragged to another entity */

  function T(t) { return ONT.types[t]; }
  function REL(t) { return ONT.rels[t]; }
  function node(G, id) { return KD.byId(G.nodes, id); }
  function edge(G, id) { return KD.byId(G.edges, id); }
  function nid(prefix, list) { var n = 1; list.forEach(function (x) { var m = +String(x.id).slice(1); if (m >= n) n = m + 1; }); return prefix + n; }
  function propRows(defs, vals) {
    return defs.length ? defs.map(function (p) { var v = vals[p.k]; return '<dt>' + esc(p.l) + (p.req ? ' <span class="kd-req" title="Bắt buộc theo ontology">*</span>' : '') + '</dt><dd>' + (v ? esc(v) : '<span class="muted">—</span>') + '</dd>'; }).join('') : '';
  }
  function evLinks(ev) {
    if (KD.evHtml) return KD.evHtml(ev);
    return ev && ev.length ? '<ul class="kd-evlist">' + ev.map(function (c) {
      var ch = KD.byId(S.D.chunks, c);
      return '<li><button type="button" class="kd-linkbtn mono" data-ev="' + c + '" title="Mở chunk nguồn">' + c + '</button> ' + (ch ? '<span class="muted text-sm">“' + esc(ch.text.slice(0, 90)) + (ch.text.length > 90 ? '…' : '') + '”</span>' : '<span class="jstep-note-err text-sm">Chunk không còn trong bản nháp: chọn lại nguồn</span>') + '</li>';
    }).join('') + '</ul>' : '<span class="muted">Thêm thủ công, chưa có nguồn</span>';
  }
  /* KB level: the knowledge also comes from other documents (fixture field "also") */
  function alsoNote(x) {
    if (KBS || !x.also || !x.also.length) return '';
    return '<p class="kd-note">Cũng được xác nhận bởi: ' + x.also.map(function (d) { return '<b>' + esc((DATA.docNames || {})[d] || d) + '</b>'; }).join(', ') + '. Gỡ khỏi tài liệu này chỉ bỏ phần đóng góp của tài liệu này; KB Graph vẫn giữ phần của tài liệu kia.</p>';
  }

  /* ---------- lexical layer (read-only): the structure of the text ---------- */
  var LK = ['doc', 'section', 'heading', 'para', 'chunk', 'point'];
  var LKN = { doc: 'Văn bản', section: 'Section', heading: 'Heading / Title', para: 'Paragraph', chunk: 'Chunk', point: 'Point' };
  var LW = { doc: 190, section: 116, heading: 108, para: 96, chunk: 90, point: 78 };
  /* lexical icons (shape + icon + label, never colour alone): document, section §, heading H, paragraph ¶, chunk, point */
  var LIC = { doc: '▤', section: '§', heading: 'H', para: '¶', chunk: '▦', point: '•' };
  var HIER = { HAS_SECTION: 1, HAS_HEADING: 1, HAS_PARAGRAPH: 1, IN_CHUNK: 1, HAS_POINT: 1 };
  /* the tree of one document from its parsed blocks (h1 title, h2 section, h3 heading, p / table paragraph) and its chunks;
     p = id prefix, always starting with "L:" (one per document at KB level) */
  function lexTree(p, doc, blocks, chunks) {
    var root = p + 'doc', nodes = [{ id: root, kind: 'doc', name: doc.name, sub: doc.sub, href: doc.href }], edges = [], sec = null, head = null, np = 0, pid = {};
    blocks.forEach(function (b) {
      var txt = b.type === 'table' ? b.caption : b.text;
      if (b.type === 'h1') { nodes.push({ id: p + b.id, kind: 'heading', name: 'Title', sub: txt, page: b.page }); edges.push({ from: root, to: p + b.id, type: 'HAS_HEADING' }); return; }
      if (b.type === 'h2') { sec = p + b.id; head = null; nodes.push({ id: sec, kind: 'section', name: txt.split('.')[0], sub: txt, page: b.page }); edges.push({ from: root, to: sec, type: 'HAS_SECTION' }); return; }
      if (b.type === 'h3') { head = p + b.id; nodes.push({ id: head, kind: 'heading', name: txt.split('.')[0], sub: txt, page: b.page }); edges.push({ from: sec || root, to: head, type: 'HAS_HEADING' }); return; }
      var id = p + b.id; np++; pid[b.id] = id;
      nodes.push({ id: id, kind: 'para', name: b.type === 'table' ? txt.split('.')[0] : '¶ ' + np, sub: txt, page: b.page });
      edges.push({ from: head || sec || root, to: id, type: 'HAS_PARAGRAPH' });
    });
    chunks.forEach(function (c) {
      var cid = p + c.id;
      nodes.push({ id: cid, kind: 'chunk', name: c.id, sub: c.text, err: c.emb === 'error' ? c.err || 'Embedding lỗi' : '', chunk: p === 'L:' ? c.id : null });
      c.blocks.forEach(function (b) { if (pid[b]) edges.push({ from: pid[b], to: cid, type: 'IN_CHUNK' }); });
      if (c.emb !== 'error') { nodes.push({ id: p + 'pt-' + c.id, kind: 'point', name: 'pt-' + c.id.slice(3), sub: 'Vector 1024 chiều · bge-m3 · ' + c.id }); edges.push({ from: cid, to: p + 'pt-' + c.id, type: 'HAS_POINT' }); }
    });
    return { nodes: nodes, edges: edges };
  }
  KD.lexTree = lexTree;
  /* document level: this document's tree; entities link to the chunks they were extracted from */
  function lexDoc(G) {
    var L = lexTree('L:', { name: DATA.doc.file.replace(/\.[a-z]+$/i, ''), sub: DATA.doc.id + ' · ' + S.docVer }, S.P.blocks, S.P.chunks);
    G.nodes.forEach(function (n) { (n.ev || []).forEach(function (c) { if (KD.byId(L.nodes, 'L:' + c)) L.edges.push({ from: n.id, to: 'L:' + c, type: 'FROM_CHUNK' }); }); });
    return L;
  }
  function isLex(L, id) { return !!KD.byId(L.nodes, id); }
  /* tree layout in a band under the entities: one row per level; paragraphs (or a collapsed document) are the leaves,
     a parent sits over its children, a chunk over its paragraphs, a point under its chunk. A node the user moved keeps its place. */
  function lex() {
    if (!LAYER.lex) return { nodes: [], edges: [] };
    var L = (KD.lexical || lexDoc)(S.GW), X = {}, cur = 0, kind = {};
    L.nodes.forEach(function (n) { kind[n.id] = n.kind; });
    var kids = function (id) { return L.edges.filter(function (e) { return e.from === id && (e.type === 'HAS_SECTION' || e.type === 'HAS_HEADING' || e.type === 'HAS_PARAGRAPH'); }).map(function (e) { return e.to; }); };
    function place(id) {
      var ch = kids(id);
      if (!ch.length) { X[id] = cur + LW[kind[id]] / 2; cur += LW[kind[id]] + 14; return X[id]; }
      var xs = ch.map(place); return (X[id] = (xs[0] + xs[xs.length - 1]) / 2);
    }
    L.nodes.filter(function (n) { return n.kind === 'doc'; }).forEach(function (d) { place(d.id); cur += 30; });
    L.nodes.filter(function (n) { return n.kind === 'chunk'; }).forEach(function (c) {
      var ps = L.edges.filter(function (e) { return e.to === c.id && e.type === 'IN_CHUNK'; }).map(function (e) { return X[e.from]; });
      X[c.id] = ps.length ? (Math.min.apply(0, ps) + Math.max.apply(0, ps)) / 2 : cur;
    });
    L.edges.forEach(function (e) { if (e.type === 'HAS_POINT') X[e.to] = X[e.from]; });
    var xs = S.GW.nodes.map(function (n) { return n.x; }), ys = S.GW.nodes.map(function (n) { return n.y; }), vals = L.nodes.map(function (n) { return X[n.id]; });
    var mid = xs.length ? (Math.min.apply(0, xs) + Math.max.apply(0, xs)) / 2 : 400, off = vals.length ? mid - (Math.min.apply(0, vals) + Math.max.apply(0, vals)) / 2 : 0;
    var y0 = (ys.length && LAYER.sem ? Math.max.apply(0, ys) : -40) + 140;
    L.nodes.forEach(function (n) { var p = LEXPOS[n.id]; n.x = p ? p.x : X[n.id] + off; n.y = p ? p.y : y0 + LK.indexOf(n.kind) * 86; });
    return L;
  }
  function lnode(L, id) { return KD.byId(L.nodes, id) || node(S.GW, id); }
  /* what a selected node is tied to: its ancestors and descendants in the tree, the chunks below them, the entities from those chunks */
  function lexRel(L, id) {
    if (!id) return null;
    var set = {}, ent = !isLex(L, id), down = [id], up = [id];
    set[id] = 1;
    if (ent) L.edges.forEach(function (e) { if (e.from === id) { set[e.to] = 1; up.push(e.to); } });
    while (down.length) { var a = down.pop(); L.edges.forEach(function (e) { if (e.from === a && HIER[e.type] && !set[e.to]) { set[e.to] = 1; down.push(e.to); } }); }
    while (up.length) { var b = up.pop(); L.edges.forEach(function (e) { if (e.to === b && HIER[e.type] && !set[e.from]) { set[e.from] = 1; up.push(e.from); } }); }
    if (!ent) L.edges.forEach(function (e) { if (!HIER[e.type] && set[e.to]) set[e.from] = 1; });
    return set;
  }

  /* ---------- diff / validation ---------- */
  function strip(x) { var o = KD.clone(x); delete o.x; delete o.y; return o; }
  function status(kind, id) {
    var p = kind === 'n' ? node(S.GP, id) : edge(S.GP, id), w = kind === 'n' ? node(S.GW, id) : edge(S.GW, id);
    if (!p) return 'new'; if (!KD.same(strip(p), strip(w))) return 'mod'; return '';
  }
  var NST = { new: ['chip-success', 'Mới'], mod: ['chip-warning', 'Đã sửa'], ver: ['chip-info', 'Đã xác minh'], pub: ['chip-neutral', 'Đã publish'] };
  function nstatus(n) { var s = status('n', n.id); return s || (n.verified ? 'ver' : 'pub'); }
  function diffGraph(A, B) {
    var out = [];
    [['nodes', 'Entity'], ['edges', 'Relationship']].forEach(function (k) {
      B[k[0]].forEach(function (b) { var a = KD.byId(A[k[0]], b.id); if (!a) out.push({ comp: k[1], act: 'Thêm', x: b }); else if (!KD.same(strip(a), strip(b))) out.push({ comp: k[1], act: 'Sửa', x: b, a: a }); });
      A[k[0]].forEach(function (a) { if (!KD.byId(B[k[0]], a.id)) out.push({ comp: k[1], act: 'Xóa', x: a, a: a }); });
    });
    return out;
  }
  function label(G, x, comp) {
    if (comp === 'Entity') return x.name + ' (' + T(x.type).label + ')';
    var f = node(G, x.from) || node(S.GP, x.from), t = node(G, x.to) || node(S.GP, x.to);
    return (f ? f.name : x.from) + ' —' + REL(x.type).label + '→ ' + (t ? t.name : x.to);
  }
  function propsText(x) { return Object.keys(x.props).filter(function (k) { return x.props[k]; }).map(function (k) { return k + ': ' + x.props[k]; }).join('\n') + (x.name ? '\nname: ' + x.name : ''); }
  function summary(d) {
    var c = { Thêm: 0, Sửa: 0, Xóa: 0 }; d.forEach(function (x) { c[x.act]++; });
    return d.length ? [c.Thêm ? c.Thêm + ' thêm' : '', c.Sửa ? c.Sửa + ' sửa' : '', c.Xóa ? c.Xóa + ' xóa' : ''].filter(Boolean).join(' · ') : 'Không có thay đổi';
  }
  /* returns an error string, or '' when the relationship fits the ontology */
  function relError(type, from, to) {
    var r = REL(type), f = node(S.GW, from), t = node(S.GW, to);
    if (!r || !f || !t) return 'Chọn đủ entity nguồn, quan hệ và entity đích.';
    if (from === to) return 'Entity không thể nối với chính nó.';
    var bad = [];
    if (r.from.indexOf(f.type) === -1) bad.push('nguồn phải là ' + r.from.map(function (x) { return T(x).label; }).join(' / ') + ', "' + f.name + '" là ' + T(f.type).label);
    if (r.to.indexOf(t.type) === -1) bad.push('đích phải là ' + r.to.map(function (x) { return T(x).label; }).join(' / ') + ', "' + t.name + '" là ' + T(t.type).label);
    return bad.length ? 'Ontology ' + ONT.ver + ' không cho phép: quan hệ "' + r.label + '" có ' + bad.join('; ') + '.' : '';
  }
  function validate(G) {
    var errs = [];
    G.nodes.forEach(function (n) { T(n.type).props.forEach(function (p) { if (p.req && !n.props[p.k]) errs.push('Entity "' + n.name + '" thiếu thuộc tính bắt buộc ' + p.l); }); });
    G.edges.forEach(function (e) { var m = relError(e.type, e.from, e.to); if (m) errs.push(m); REL(e.type).props.forEach(function (p) { if (p.req && !e.props[p.k]) errs.push('Quan hệ ' + e.id + ' thiếu ' + p.l); }); });
    return errs;
  }

  /* ---------- save / discard (the Graph part of the document draft) ---------- */
  function save(silent) {
    var d = diffGraph(S.GD, S.GW); if (!d.length) return;
    var gv = KD.nextVer(S.graphVer, 'g'), dv = KD.nextVer(S.docVer);
    d.forEach(function (x) {
      KD.rec({ comp: x.comp, act: x.act, field: label(S.GW, x.x, x.comp), old: x.a ? propsText(x.a) : '', nw: x.act === 'Xóa' ? '' : propsText(x.x), sum: (x.act === 'Xóa' ? 'Gỡ khỏi tài liệu' : x.act) + ' ' + (x.comp === 'Entity' ? 'entity ' : 'quan hệ ') + label(S.GW, x.x, x.comp), ver: dv + ' · ' + gv + ' (nháp)', st: 'Draft', graph: true });
    });
    S.GD = KD.clone(S.GW); S.draftAt = KD.nowIso(); S.draftBy = KD.ME;
    if (!silent) KD.toast('Đã lưu vào bản nháp ' + dv + ' (Graph ' + gv + '). ' + S.docVer + ' · ' + S.graphVer + ' vẫn đang được sử dụng.');
    KD.rerender();
  }
  /* "Bỏ thay đổi Graph": only the Graph part of the draft goes back to the published graph; content / metadata edits stay */
  function discardGraph() {
    var d = diffGraph(S.GP, S.GW), dv = KD.nextVer(S.docVer), other = !KD.same(S.D, S.P) || KD.anyUnsavedDoc();
    KD.confirmDlg('Bỏ thay đổi Graph?', '<p>Graph trong bản nháp ' + dv + ' quay về <b>' + S.graphVer + '</b> đang dùng. Các thay đổi sẽ mất (' + summary(d) + '):</p><ul class="kd-lost">' +
      d.map(function (x) { return '<li>' + (x.act === 'Xóa' ? 'Gỡ' : x.act) + ' ' + (x.comp === 'Entity' ? 'entity ' : 'quan hệ ') + esc(label(S.GW, x.x, x.comp)) + '</li>'; }).join('') + '</ul>' +
      (S.restore && S.restore.scope === 'graph' ? '<p>Graph khôi phục từ ' + S.restore.doc + ' · ' + S.restore.graph + ' cũng bị bỏ.</p>' : '') +
      '<p class="muted text-sm">' + (other ? 'Thay đổi nội dung và metadata trong bản nháp ' + dv + ' được giữ nguyên.' : 'Bản nháp chỉ có thay đổi Graph nên sẽ không còn bản nháp.') + ' Muốn bỏ cả bản nháp, dùng "Hủy bản nháp" ở thanh dưới.</p>', 'Bỏ thay đổi Graph', function () {
      if (KD.hasGraphDraft()) KD.rec({ comp: 'Version', act: 'Bỏ thay đổi Graph', field: 'Graph trong bản nháp ' + dv, old: summary(diffGraph(S.GP, S.GD)), nw: '', sum: 'Bỏ thay đổi Graph trong bản nháp ' + dv, ver: dv + ' (nháp)', st: 'Draft', graph: true });
      S.GD = KD.clone(S.GP); S.GW = KD.clone(S.GP); S.gBase = S.graphVer; if (S.restore && S.restore.scope === 'graph') S.restore = null;
      SEL = null; EDIT = false; ETYPE = null; KD.rerender(); KD.toast('Đã bỏ thay đổi Graph. Graph quay về ' + S.graphVer + '.');
    }, true);
  }
  /* Xem thay đổi: one row per added / edited / removed instance, before → after, with its evidence */
  function reviewTable(d, G) {
    G = G || S.GD;
    return '<table class="table kd-mini kd-gdiff"><thead><tr><th>Đối tượng</th><th>Thay đổi</th><th>Trước</th><th>Sau</th><th>Bằng chứng</th></tr></thead><tbody>' + d.map(function (x) {
      var act = x.act === 'Xóa' ? 'Gỡ khỏi tài liệu' : x.act;
      return '<tr><td>' + esc(label(x.act === 'Xóa' ? S.GP : G, x.x, x.comp)) + '<div class="muted text-xs">' + (x.comp === 'Entity' ? 'Entity' : 'Relationship') + '</div></td><td><span class="chip ' + (x.act === 'Thêm' ? 'chip-success' : x.act === 'Sửa' ? 'chip-warning' : 'chip-error') + '">' + act + '</span></td>' +
        '<td class="text-sm kd-pre">' + (x.a ? esc(propsText(x.a)) : '<span class="muted">—</span>') + '</td><td class="text-sm kd-pre">' + (x.act === 'Xóa' ? '<span class="muted">(gỡ)</span>' : esc(propsText(x.x))) + '</td>' +
        '<td class="mono text-sm">' + ((x.x.ev || []).join(', ') || '<span class="muted">—</span>') + '</td></tr>';
    }).join('') + '</tbody></table>';
  }

  /* ---------- render ---------- */
  function render() {
    var pane = $('[data-kd-pane="graph"]');
    if (!pane.__built) { build(pane); pane.__built = true; }
    if (SEL && !(SEL.k === 'l' ? KD.byId(lex().nodes, SEL.id) : SEL.k === 'n' ? node(S.GW, SEL.id) : edge(S.GW, SEL.id))) { SEL = null; EDIT = false; ETYPE = null; }
    bar(); view(); inspector(); entities(); versions();
    if (!VIEW.fitted) { VIEW.fitted = true; fit(); if (PRESEL) { var id = PRESEL; PRESEL = null; select(id); } }
  }
  function build(pane) {
    pane.innerHTML =
      '<div class="kd-gbar card" data-g-bar></div>' +
      '<div class="kd-split kd-split-g">' +
      '<section class="card kd-panel"><div class="kd-phead"><b>Biểu đồ tri thức</b><span class="muted text-sm" data-g-count></span><span class="grow"></span>' +
        (KBS && RO && KD.DOCS && Object.keys(KD.DOCS).length ? '<select class="input input-sm kd-gdoc" data-g-doc aria-label="Lọc theo tài liệu"><option value="">Tất cả tài liệu</option>' + Object.keys(KD.DOCS).map(function (d) { return '<option value="' + d + '">' + esc(KD.DOCS[d]) + '</option>'; }).join('') + '</select>' : '') +
        '<div class="kd-glayers" role="group" aria-label="Graph layer"><span class="muted text-sm">Layer</span><button type="button" class="chip-filter" data-glayer="sem" aria-pressed="true" title="Entity và quan hệ (chỉnh sửa được)">Semantic</button><button type="button" class="chip-filter" data-glayer="lex" title="' + (KBS ? 'Tài liệu nguồn của entity, mở ra Heading / Paragraph / Chunk' : 'Tài liệu, chunk và chunk nguồn của entity') + ' (chỉ xem)" aria-pressed="' + LAYER.lex + '">Lexical</button></div>' +
        (CAND ? '<div class="segmented kd-gmode" role="group" aria-label="Chế độ xem"><button type="button" data-gmode="table" aria-pressed="true">Bảng triple</button><button type="button" data-gmode="graph" aria-pressed="false">Đồ thị</button></div>'
          : '<div class="segmented kd-gmode" role="group" aria-label="Chế độ xem"><button type="button" data-gmode="graph" aria-pressed="true">Dạng đồ thị</button><button type="button" data-gmode="table" aria-pressed="false">Dạng bảng</button></div>') +
        (RO ? '' : '<button class="btn btn-secondary btn-sm" type="button" data-g-addn>+ Entity</button><button class="btn btn-secondary btn-sm" type="button" data-g-adde>+ Quan hệ</button><button class="btn btn-secondary btn-sm" type="button" data-g-link aria-pressed="false" title="Bật rồi kéo từ một entity sang entity khác để tạo quan hệ mới">⤳ Kéo nối quan hệ</button>') + '</div>' +
        '<div class="kd-gwrap">' +
          '<div class="kd-gcanvas" data-g-canvas><svg data-g-svg role="img" aria-label="Knowledge Graph của ' + (KBS ? 'Knowledge Base' : 'tài liệu') + '"><defs><marker id="kd-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--muted)"/></marker><marker id="kd-arr-s" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--text)"/></marker></defs><g data-g-root></g></svg>' +
            '<div class="kd-gzoom"><button class="icon-btn is-sm" type="button" data-gz="1.2" aria-label="Phóng to">+</button><span class="tnum text-sm" data-gzv></span><button class="icon-btn is-sm" type="button" data-gz="0.83" aria-label="Thu nhỏ">−</button><button class="icon-btn is-sm" type="button" data-gfit aria-label="Vừa màn hình" title="Vừa màn hình">⤢</button></div>' +
            '<div class="kd-glegend" data-g-legend></div></div>' +
          '<div class="kd-gtable" data-g-table hidden></div>' +
          '<aside class="card kd-ginsp" data-g-insp hidden></aside></div>' +
        '<div class="kd-pfoot"><span class="muted text-sm">Kéo nền để di chuyển, cuộn để phóng to, kéo entity để sắp xếp.' + (RO ? ' Published Graph chỉ xem: hiệu chỉnh ở Quality › Knowledge Correction.' : CAND ? ' Bạn đang sửa Candidate Graph; Published Graph không đổi đến khi Publish.' : '') + '</span><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-g-ont>Xem ontology</button></div></section>' +
      '<section class="card kd-panel kd-epanel"><div class="kd-phead"><b>Danh sách thực thể</b><span class="muted text-sm" data-g-ecount></span><span class="grow"></span><button type="button" class="icon-btn is-sm" data-g-ecol aria-expanded="true" aria-label="Thu gọn danh sách thực thể" title="Thu gọn / mở rộng">' + KD.ICO.chev + '</button></div>' +
        '<div class="kd-ptool"><span class="kd-sbox">' + KD.ICO.search + '<input class="input input-sm" type="search" placeholder="Tìm kiếm thực thể…" data-g-q aria-label="Tìm thực thể"></span></div>' +
        '<div class="kd-pbody kd-elist" data-g-list></div></section></div>' +
      (KBS ? '' : '<details class="card kd-gvers" data-g-vers></details>');   /* KB level: versions live in the KB's Phiên bản tab */
    var svg = $('[data-g-svg]', pane);
    $('[data-g-q]', pane).addEventListener('input', function (e) { Q = e.target.value.trim(); draw(); entities(); });
    $('[data-g-ecol]', pane).addEventListener('click', function (e) {
      var sp = $('.kd-split-g', pane), col = !sp.classList.contains('is-ecol'), b = e.currentTarget;
      sp.classList.toggle('is-ecol', col); b.setAttribute('aria-expanded', String(!col)); b.setAttribute('aria-label', col ? 'Mở rộng danh sách thực thể' : 'Thu gọn danh sách thực thể');
      if (VIEW.mode === 'graph') setTimeout(fit, 0);
    });
    if (!RO) {
      $('[data-g-addn]', pane).addEventListener('click', addNode);
      $('[data-g-adde]', pane).addEventListener('click', function () { addEdge(SEL && SEL.k === 'n' ? SEL.id : ''); });
      $('[data-g-link]', pane).addEventListener('click', function (e) {
        LINK = !LINK; e.currentTarget.setAttribute('aria-pressed', String(LINK)); $('[data-g-canvas]', pane).classList.toggle('is-link', LINK);
        if (LINK) { if (!LAYER.sem) $('[data-glayer="sem"]', pane).click(); if (VIEW.mode !== 'graph') { VIEW.mode = 'graph'; view(); fit(); } KD.toast('Kéo từ một entity sang entity khác để tạo quan hệ. Bấm lại nút để tắt.'); }
      });
    }
    $('[data-g-ont]', pane).addEventListener('click', ontologyDlg);
    var gd = $('[data-g-doc]', pane);   /* Published Graph: one document's entities, and its structure in the Lexical layer */
    if (gd) gd.addEventListener('change', function () { KD.kcDoc = gd.value; SEL = null; inspector(); entities(); fit(); tableView(); });
    $$('[data-glayer]', pane).forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-glayer'), other = k === 'sem' ? 'lex' : 'sem';
        LAYER[k] = !LAYER[k]; if (!LAYER[k] && !LAYER[other]) LAYER[other] = true;   /* at least one layer stays on */
        $$('[data-glayer]', pane).forEach(function (x) { x.setAttribute('aria-pressed', String(LAYER[x.getAttribute('data-glayer')])); });
        if (SEL && ((SEL.k === 'l' && !LAYER.lex) || (SEL.k !== 'l' && !LAYER.sem))) { SEL = null; EDIT = false; ETYPE = null; inspector(); }
        fit(); tableView();
      });
    });
    $$('[data-gmode]', pane).forEach(function (b) { b.addEventListener('click', function () { VIEW.mode = b.getAttribute('data-gmode'); view(); if (VIEW.mode === 'graph') { fit(); } }); });
    $$('[data-gz]', pane).forEach(function (b) { b.addEventListener('click', function () { var r = svg.getBoundingClientRect(); zoomAt(+b.getAttribute('data-gz'), r.width / 2, r.height / 2); }); });
    $('[data-gfit]', pane).addEventListener('click', fit);
    svg.addEventListener('wheel', function (e) { e.preventDefault(); var r = svg.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.1 : 0.9, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    svg.addEventListener('pointerdown', function (e) {
      var gc = e.target.closest('[data-gc]');
      if (gc) { e.stopPropagation(); CON = { from: SEL.id, x: 0, y: 0 }; END = CON; movEnd(e); END = null; drag = { c: true }; svg.setPointerCapture(e.pointerId); draw(); return; }
      var hd = e.target.closest('[data-gh]');
      if (hd) { e.stopPropagation(); END = { e: SEL.id, end: hd.getAttribute('data-gh'), x: 0, y: 0 }; drag = { x: e.clientX, y: e.clientY, h: true }; movEnd(e); svg.setPointerCapture(e.pointerId); return; }
      var n = e.target.closest('[data-gn]'), ed = e.target.closest('[data-ge]'), ln = e.target.closest('[data-gl]');
      if (LINK && n) { CON = { from: n.getAttribute('data-gn'), x: 0, y: 0 }; END = CON; movEnd(e); END = null; drag = { c: true }; svg.setPointerCapture(e.pointerId); draw(); return; }
      drag = { x: e.clientX, y: e.clientY, tx: VIEW.tx, ty: VIEW.ty, moved: false, n: n && n.getAttribute('data-gn'), e: ed && ed.getAttribute('data-ge'), l: ln && ln.getAttribute('data-gl') };
      if (drag.n) { var nd = node(S.GW, drag.n); drag.nx = nd.x; drag.ny = nd.y; }
      if (drag.l) { var lx = KD.byId(lex().nodes, drag.l); drag.nx = lx.x; drag.ny = lx.y; }
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', function (e) {
      if (!drag) return;
      if (drag.c) { END = CON; movEnd(e); END = null; draw(); return; }
      if (drag.h) { movEnd(e); draw(); return; }
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      if (!drag.moved) return;
      /* node positions are layout, not content: kept in sync across GP/GD/GW so dragging never creates a draft */
      if (drag.l) LEXPOS[drag.l] = { x: drag.nx + dx / VIEW.k, y: drag.ny + dy / VIEW.k };
      else if (drag.n) { [S.GW, S.GD, S.GP].forEach(function (G) { var nd = node(G, drag.n); if (nd) { nd.x = drag.nx + dx / VIEW.k; nd.y = drag.ny + dy / VIEW.k; } }); }
      else { VIEW.tx = drag.tx + dx; VIEW.ty = drag.ty + dy; }
      draw();
    });
    svg.addEventListener('pointerup', function () {
      if (!drag) return;
      var d = drag; drag = null;
      if (d.c) { var c = CON, tg = S.GW.nodes.filter(function (n) { return Math.hypot(n.x - c.x, n.y - c.y) <= R + 8; })[0]; CON = null; draw(); if (tg && tg.id !== c.from) addEdge(c.from, tg.id); return; }
      if (d.h) return dropEnd();
      if (d.moved) return;
      pick(d.l ? { k: 'l', id: d.l } : d.n ? { k: 'n', id: d.n } : d.e ? { k: 'e', id: d.e } : null);
    });
    svg.addEventListener('keydown', function (e) { var l = e.target.closest('[data-gl]'); if (l && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return pick({ k: 'l', id: l.getAttribute('data-gl') }); } var n = e.target.closest('[data-gn]'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick({ k: 'n', id: n.getAttribute('data-gn') }); } });
    $('[data-g-table]', pane).addEventListener('click', function (e) { var r = e.target.closest('[data-pick]'); if (r) { var id = r.getAttribute('data-pick'); pick({ k: id.indexOf('L:') === 0 ? 'l' : id[0] === 'n' ? 'n' : 'e', id: id }); } });
    $('[data-g-list]', pane).addEventListener('click', function (e) {
      var g = e.target.closest('[data-gtype]'); if (g) { var k = g.getAttribute('data-gtype'); OPEN[k] = OPEN[k] === false; entities(); return; }
      var it = e.target.closest('[data-gitem]'); if (it) { pick({ k: 'n', id: it.getAttribute('data-gitem') }); center(it.getAttribute('data-gitem')); }
    });
  }
  function pick(sel) {
    if (EDIT && !(sel && SEL && sel.id === SEL.id)) { KD.toast('Đang sửa: bấm Cập nhật hoặc Hủy trước.'); return; }
    SEL = sel; EDIT = false; ETYPE = null; draw(); inspector(); entities(); tableView();
  }
  function center(id) {
    if (VIEW.mode !== 'graph') return;
    var n = node(S.GW, id), r = $('[data-g-svg]').getBoundingClientRect(); if (!n || !r.width) return;
    VIEW.tx = r.width * 0.4 - n.x * VIEW.k; VIEW.ty = r.height / 2 - n.y * VIEW.k; draw();
  }
  function view() {
    $$('[data-gmode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-gmode') === VIEW.mode)); });
    $('[data-g-canvas]').hidden = VIEW.mode !== 'graph'; $('[data-g-table]').hidden = VIEW.mode !== 'table';
    if (VIEW.mode === 'graph') draw(); else tableView();
  }
  function zoomAt(f, cx, cy) { var k = Math.max(0.4, Math.min(2.5, VIEW.k * f)); VIEW.tx = cx - (cx - VIEW.tx) * k / VIEW.k; VIEW.ty = cy - (cy - VIEW.ty) * k / VIEW.k; VIEW.k = k; draw(); }
  function fit() {
    var svg = $('[data-g-svg]'); if (!svg) return; var r = svg.getBoundingClientRect(); if (!r.width) return;
    var all = (LAYER.sem ? S.GW.nodes : []).concat(lex().nodes), xs = all.map(function (n) { return n.x; }), ys = all.map(function (n) { return n.y; });
    if (!xs.length) { VIEW.k = 1; VIEW.tx = 0; VIEW.ty = 0; draw(); return; }
    var x0 = Math.min.apply(0, xs) - 90, x1 = Math.max.apply(0, xs) + 90, y0 = Math.min.apply(0, ys) - 50, y1 = Math.max.apply(0, ys) + 50;
    draw(); var lg = $('[data-g-legend]'), hh = r.height - (lg && lg.offsetHeight ? lg.offsetHeight + 20 : 64);   /* the legend sits over the bottom of the canvas */
    VIEW.k = Math.max(0.4, Math.min(1.3, Math.min(r.width / (x1 - x0), hh / (y1 - y0))));
    VIEW.tx = (r.width - (x1 - x0) * VIEW.k) / 2 - x0 * VIEW.k; VIEW.ty = (hh - (y1 - y0) * VIEW.k) / 2 - y0 * VIEW.k;
    draw();
  }
  function hit(n) { var q = KD.norm(Q); if (KD.kcDoc && (n.ev || []).indexOf(KD.kcDoc) === -1) return false; return !q || KD.norm(n.name).indexOf(q) !== -1 || KD.norm(T(n.type).label).indexOf(q) !== -1; }
  function movEnd(e) { var r = $('[data-g-svg]').getBoundingClientRect(); END.x = (e.clientX - r.left - VIEW.tx) / VIEW.k; END.y = (e.clientY - r.top - VIEW.ty) / VIEW.k; }
  /* drop a dragged relationship end on an entity: reconnect if the ontology allows it */
  function dropEnd() {
    var d = END; END = null;
    var e = edge(S.GW, d.e), tgt = S.GW.nodes.filter(function (n) { return Math.hypot(n.x - d.x, n.y - d.y) <= R + 8; })[0];
    if (!e || !tgt || tgt.id === e[d.end]) { draw(); return; }
    var from = d.end === 'from' ? tgt.id : e.from, to = d.end === 'to' ? tgt.id : e.to, m = relError(e.type, from, to);
    if (!m && S.GW.edges.some(function (x) { return x !== e && x.type === e.type && x.from === from && x.to === to; })) m = 'Quan hệ này đã có trong graph.';
    if (m) { draw(); return KD.toast(m); }
    e.from = from; e.to = to; changed();
    KD.toast('Đã nối lại ' + (d.end === 'from' ? 'nguồn' : 'đích') + ' của quan hệ "' + REL(e.type).label + '" tới ' + tgt.name + ' (chưa lưu).');
  }
  function draw() {
    var root = $('[data-g-root]'); if (!root) return;
    root.setAttribute('transform', 'translate(' + VIEW.tx + ' ' + VIEW.ty + ') scale(' + VIEW.k + ')');
    $('[data-gzv]').textContent = Math.round(VIEW.k * 100) + '%';
    var G = S.GW, selN = SEL && SEL.k === 'n' ? SEL.id : null, selE = SEL && SEL.k === 'e' ? SEL.id : null, selL = SEL && SEL.k === 'l' ? SEL.id : null, L = lex();
    /* lexical: tree links solid and light, entity → chunk / document links dashed; all under the entities */
    var rel = lexRel(L, selL || (LAYER.lex ? selN : null));
    var lh = L.edges.map(function (e) {
      var a = lnode(L, e.from), b = lnode(L, e.to); if (!a || !b) return '';
      var ent = !isLex(L, e.from); if (ent && !LAYER.sem) return '';
      var on = rel && rel[e.from] && rel[e.to], x1, y1, x2, y2;
      if (HIER[e.type]) { x1 = a.x; y1 = a.y + 14; x2 = b.x; y2 = b.y - 14; }
      else { var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy) || 1; x1 = a.x + dx / len * R; y1 = a.y + dy / len * R; x2 = b.x - dx / len * 16; y2 = b.y - dy / len * 16; }
      return '<g class="kd-gle' + (HIER[e.type] ? ' is-tree' : '') + (on ? ' is-on' : '') + (rel && !on ? ' is-dim' : '') + '"><line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"' + (HIER[e.type] ? '' : ' marker-end="url(#kd-arr)"') + '><title>' + esc(LREL[e.type] || e.type) + '</title></line>' +
        (on && !HIER[e.type] && selL ? '<text class="kd-ge-t" x="' + (a.x + b.x) / 2 + '" y="' + ((a.y + b.y) / 2 - 4) + '">' + esc(LREL[e.type] || e.type) + '</text>' : '') + '</g>';
    }).join('');
    var lnodes = L.nodes.map(function (n) {
      var w = LW[n.kind], max = Math.floor((w - 16) / 6.6), nm = n.name.length > max ? n.name.slice(0, max - 1) + '…' : n.name;
      return '<g class="kd-gl is-' + n.kind + (n.err ? ' is-err' : '') + (selL === n.id ? ' is-sel' : '') + (rel && !rel[n.id] ? ' is-dim' : '') + '" data-gl="' + esc(n.id) + '" transform="translate(' + n.x + ' ' + n.y + ')" tabindex="0" role="button" aria-label="' + esc('Lexical, ' + LKN[n.kind] + ' ' + n.name) + '"><title>' + esc('LEXICAL · ' + LKN[n.kind] + ': ' + (n.sub || n.name)) + '</title>' +
        '<rect x="' + (-w / 2) + '" y="-14" width="' + w + '" height="28" rx="3"/><text class="kd-gl-ic" x="' + (-w / 2 + 9) + '" y="4">' + LIC[n.kind] + '</text><text x="7" y="4">' + esc(nm) + '</text></g>';
    }).join('');
    var h = !LAYER.sem ? '' : G.edges.map(function (e) {
      var a = node(G, e.from), b = node(G, e.to); if (!a || !b) return '';
      if (END && END.e === e.id) { if (END.end === 'from') a = { x: END.x, y: END.y }; else b = { x: END.x, y: END.y }; }
      var dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L;
      var x1 = a.x + ux * R, y1 = a.y + uy * R, x2 = b.x - ux * (R + 3), y2 = b.y - uy * (R + 3), st = status('e', e.id), on = selE === e.id || (selN && (e.from === selN || e.to === selN));
      var dim = ((Q || KD.kcDoc) && !(hit(a) || hit(b))) || (selN && !on);
      /* the relationship name is only drawn for the selected entity / edge, to keep the graph readable */
      return '<g class="kd-ge' + (on ? ' is-on' : '') + (st ? ' is-' + st : '') + (dim ? ' is-dim' : '') + '" data-ge="' + e.id + '"><line class="kd-ge-hit" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"><title>' + esc(REL(e.type).label) + '</title></line><line class="kd-ge-l" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" marker-end="url(#' + (on ? 'kd-arr-s' : 'kd-arr') + ')"/>' +
        (on || st ? '<text class="kd-ge-t" x="' + (a.x + b.x) / 2 + '" y="' + ((a.y + b.y) / 2 - 4) + '">' + esc(REL(e.type).label) + '</text>' : '') +
        /* selected relationship: drag either end onto another entity to reconnect it */
        (selE === e.id && !RO ? '<circle class="kd-gh" data-gh="from" cx="' + x1 + '" cy="' + y1 + '" r="6"><title>Kéo để đổi entity nguồn</title></circle><circle class="kd-gh" data-gh="to" cx="' + x2 + '" cy="' + y2 + '" r="6"><title>Kéo để đổi entity đích</title></circle>' : '') + '</g>';
    }).join('') + (!LAYER.sem ? '' : G.nodes.map(function (n) {
      var st = status('n', n.id), t = T(n.type), nm = n.name.length > 26 ? n.name.slice(0, 25) + '…' : n.name;
      var rel = selN && (selN === n.id || G.edges.some(function (e) { return (e.from === selN && e.to === n.id) || (e.to === selN && e.from === n.id); }));
      return '<g class="kd-gn' + (selN === n.id ? ' is-sel' : '') + (st ? ' is-' + st : '') + (((Q || KD.kcDoc) && !hit(n)) || (selN && !rel) ? ' is-dim' : '') + (Q && hit(n) ? ' is-hit' : '') + '" data-gn="' + n.id + '" transform="translate(' + n.x + ' ' + n.y + ')" tabindex="0" role="button" aria-label="' + esc(n.name + ', ' + t.label) + '">' +
        '<title>' + esc('SEMANTIC · ' + t.label + ': ' + n.name) + '</title><circle class="kd-gn-ring" r="' + (R + 5) + '"/><circle class="kd-gn-c" r="' + R + '" style="fill:' + t.color + '"/><text class="kd-gn-i" y="4">' + esc(t.label.split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase()) + '</text>' +
        '<text class="kd-gn-t" y="' + (R + 16) + '">' + esc(nm) + '</text>' + (st ? '<text class="kd-gn-b" x="' + (R - 2) + '" y="' + (-R + 4) + '">' + (st === 'new' ? 'Mới' : 'Đã sửa') + '</text>' : '') + '</g>';
    }).join(''));
    /* drag from an entity (the + handle of the selected one, or any entity in "Kéo nối quan hệ" mode) onto another one:
       a new relationship between the two, its details filled in the dialog that opens on drop */
    var con = '';
    if (!RO && LAYER.sem) {
      var cn = CON && node(G, CON.from), tgt = CON && G.nodes.filter(function (x) { return x.id !== CON.from && Math.hypot(x.x - CON.x, x.y - CON.y) <= R + 8; })[0];
      if (cn) con += '<line class="kd-gcon" x1="' + cn.x + '" y1="' + cn.y + '" x2="' + CON.x + '" y2="' + CON.y + '" marker-end="url(#kd-arr)"/>' + (tgt ? '<circle class="kd-gcon-t" cx="' + tgt.x + '" cy="' + tgt.y + '" r="' + (R + 8) + '"/>' : '');
      var sn = selN && !LINK && !CON && node(G, selN);
      if (sn) con += '<g class="kd-gc" data-gc transform="translate(' + (sn.x + R + 4) + ' ' + (sn.y - R - 4) + ')"><title>Kéo tới entity khác để tạo quan hệ</title><circle r="9"/><text y="4">+</text></g>';
    }
    root.innerHTML = lh + h + lnodes + con;
    var kc = {}; L.nodes.forEach(function (n) { kc[n.kind] = (kc[n.kind] || 0) + 1; });
    var nd = kc.doc || 0, nc = (kc.chunk || 0) ? ' · ' + kc.chunk + ' chunk · ' + (kc.point || 0) + ' point' : '';
    $('[data-g-count]').textContent = (LAYER.sem ? G.nodes.length + ' entity · ' + G.edges.length + ' quan hệ' : '') + (LAYER.lex ? (LAYER.sem ? ' · ' : '') + nd + ' tài liệu' + nc : '');
    var used = {}; if (LAYER.sem) G.nodes.forEach(function (n) { used[n.type] = 1; });
    $('[data-g-legend]').innerHTML = '<span class="kd-lg-layer"><svg viewBox="0 0 22 14" aria-hidden="true"><rect x="1" y="1" width="20" height="12" rx="2" class="kd-lg-lex"/></svg><b>LEXICAL</b> cấu trúc văn bản: Document, Heading, Paragraph, Chunk, Point' + (LAYER.lex ? '' : ' <span class="muted">(đang ẩn)</span>') + '</span>' +
      '<span class="kd-lg-layer"><svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="6" class="kd-lg-sem"/></svg><b>SEMANTIC</b> tri thức trích xuất: Entity, Relationship' + (LAYER.sem ? '' : ' <span class="muted">(đang ẩn)</span>') + '</span><span class="kd-lg-br"></span>' + Object.keys(used).map(function (k) { return '<span><i style="background:' + T(k).color + '"></i>' + esc(T(k).label) + '</span>'; }).join('') +
      (LAYER.lex ? LK.filter(function (k) { return kc[k]; }).map(function (k) { return '<span><i class="kd-lsw is-' + k + '"></i>' + LKN[k] + '</span>'; }).join('') + (LAYER.sem ? '<span><i class="kd-lsw is-link"></i>Entity ↔ văn bản</span>' : '') : '');
  }
  function tableView() {
    if (VIEW.mode !== 'table') return;
    if (CAND && KD.kc) return KD.kc.table($('[data-g-table]'));
    var G = S.GW, sel = SEL && SEL.id, L = lex();
    var lexT = !LAYER.lex ? '' : '<h3 class="kd-sub">Lexical (' + L.edges.length + ' liên kết)</h3><table class="table kd-mini kd-click"><thead><tr><th>Nguồn</th><th>Liên kết</th><th>Đích</th></tr></thead><tbody>' +
      L.edges.map(function (e) { var a = lnode(L, e.from), b = lnode(L, e.to), lid = KD.byId(L.nodes, e.from) ? e.from : e.to; return '<tr data-pick="' + esc(lid) + '"><td>' + esc(a ? a.name : e.from) + '</td><td>' + esc(LREL[e.type] || e.type) + '</td><td>' + esc(b ? b.name : e.to) + '</td></tr>'; }).join('') + '</tbody></table>';
    $('[data-g-table]').innerHTML = (LAYER.sem ? '' : lexT) + (!LAYER.sem ? '' : '<h3 class="kd-sub">Entity (' + G.nodes.length + ')</h3><table class="table kd-mini kd-click"><thead><tr><th>Tên</th><th>Loại</th><th>Nguồn</th><th>Trạng thái</th></tr></thead><tbody>' +
      G.nodes.filter(hit).map(function (n) { var s = nstatus(n); return '<tr data-pick="' + n.id + '"' + (sel === n.id ? ' class="is-sel"' : '') + '><td><b>' + esc(n.name) + '</b></td><td><i class="kd-sw" style="background:' + T(n.type).color + '"></i>' + esc(T(n.type).label) + '</td><td class="mono text-sm">' + (n.ev.join(', ') || '—') + '</td><td><span class="chip ' + NST[s][0] + '">' + NST[s][1] + '</span></td></tr>'; }).join('') + '</tbody></table>' +
      '<h3 class="kd-sub">Quan hệ (' + G.edges.length + ')</h3><table class="table kd-mini kd-click"><thead><tr><th>Nguồn</th><th>Quan hệ</th><th>Đích</th><th>Trạng thái</th></tr></thead><tbody>' +
      G.edges.map(function (e) { var s = status('e', e.id) || 'pub'; return '<tr data-pick="' + e.id + '"' + (sel === e.id ? ' class="is-sel"' : '') + '><td>' + esc(node(G, e.from).name) + '</td><td>' + esc(REL(e.type).label) + '</td><td>' + esc(node(G, e.to).name) + '</td><td><span class="chip ' + NST[s][0] + '">' + NST[s][1] + '</span></td></tr>'; }).join('') + '</tbody></table>' + lexT);
  }
  function entities() {
    var G = S.GW, groups = {}, sel = SEL && SEL.k === 'n' ? SEL.id : null, shown = 0;
    G.nodes.forEach(function (n) { if (hit(n)) (groups[n.type] = groups[n.type] || []).push(n); });
    $('[data-g-ecount]').textContent = (KD.kcDoc ? G.nodes.filter(hit).length + ' / ' : '') + G.nodes.length + ' thực thể';
    var h = Object.keys(ONT.types).filter(function (k) { return groups[k]; }).map(function (k) {
      var open = OPEN[k] !== false || !!Q; shown += groups[k].length;
      return '<div class="kd-egrp"><button type="button" class="kd-egrp-h" data-gtype="' + k + '" aria-expanded="' + open + '"><span class="kd-chev' + (open ? ' is-open' : '') + '">' + KD.ICO.chev + '</span><i class="kd-sw" style="background:' + T(k).color + '"></i><b>' + esc(T(k).label) + '</b><span class="muted">(' + groups[k].length + ')</span></button>' +
        (open ? '<ul>' + groups[k].map(function (n) { var s = nstatus(n); return '<li><button type="button" class="kd-eitem' + (sel === n.id ? ' is-sel' : '') + '" data-gitem="' + n.id + '"><span class="grow">' + KD.hl(n.name, Q) + '</span><span class="kd-est is-' + s + '">' + NST[s][1] + '</span></button></li>'; }).join('') + '</ul>' : '') + '</div>';
    }).join('');
    $('[data-g-list]').innerHTML = shown ? h : (Q ? '<div class="kd-empty"><b>Không tìm thấy thực thể</b><span class="muted text-sm">Không có thực thể nào khớp "' + esc(Q) + '".</span></div>' : '<div class="kd-empty"><b>Chưa có thực thể</b><span class="muted text-sm">Thêm entity bằng nút + Entity.</span></div>');
  }
  /* ---------- v3 Candidate Graph (KB level): save as candidate, discard, publish ---------- */
  function candSave(silent) {
    var d = diffGraph(S.GD, S.GW); if (!d.length) return;
    S.GD = KD.clone(S.GW); KD.rerender();
    if (!silent) KD.toast('Đã lưu Candidate Graph (' + summary(diffGraph(S.GP, S.GD)) + '). Published Graph ' + S.graphVer + ' chưa đổi.');
  }
  function candDiscard() {
    var d = diffGraph(S.GP, S.GW);
    KD.confirmDlg('Bỏ thay đổi trên Candidate Graph?', '<p>Candidate Graph quay về Published Graph <b>' + S.graphVer + '</b>. Các thay đổi sẽ mất (' + summary(d) + ').</p>', 'Bỏ thay đổi', function () {
      S.GD = KD.clone(S.GP); S.GW = KD.clone(S.GP); SEL = null; EDIT = false; KD.rerender(); KD.toast('Đã bỏ thay đổi. Candidate Graph trùng Published Graph ' + S.graphVer + '.');
    }, true);
  }
  function candPublish() {
    if (KD.unsaved()) candSave(true);
    var d = diffGraph(S.GP, S.GD), errs = validate(S.GD), nv = KD.nextVer(S.graphVer);
    if (!d.length) return KD.toast('Candidate Graph không khác Published Graph.');
    KD.dlg({ title: 'Publish Candidate Graph thành ' + nv + '?', size: 'lg', html: '<p>' + summary(d) + '. Sau khi publish, Explorer, API Retrieve / Graph và Evaluation dùng ' + nv + '; ' + S.graphVer + ' được giữ trong lịch sử phiên bản.</p>' +
      (errs.length ? '<div class="kd-note is-err"><b>Chưa publish được:</b> ' + errs.map(esc).join('; ') + '</div>' : '') + reviewTable(d) +
      '<div class="field"><label for="cp-note">Ghi chú phiên bản</label><input id="cp-note" class="input" placeholder="VD: Sửa hạn mức SME theo QĐ-TD-08/2026"></div>',
      actions: [{ l: 'Hủy' }, { l: 'Publish ' + nv, cls: 'btn-primary', fn: function (dl) {
        if (errs.length) return false;
        var note = dl.querySelector('#cp-note').value.trim() || summary(d);
        S.GP = KD.clone(S.GD); S.graphVer = nv; S.gBase = nv;
        S.graphVersions.unshift({ v: nv, docV: 'Candidate Graph · ' + summary(d), at: KD.nowIso(), by: KD.ME, note: note });
        if (KD.onPublish) KD.onPublish(nv, note, d);   /* v3: a new version of the KB (Phiên bản tab) */
        SEL = null; KD.rerender(); KD.toast('Đã publish ' + nv + '. Explorer và API dùng graph mới; đang cập nhật index graph.');
      } }] });
  }
  function bar() {
    var b = $('[data-g-bar]'), cur = S.graphVersions[0];
    if (RO) {   /* Explorer › Published Graph: read only, edits go through the Candidate Graph in Quality */
      b.innerHTML = '<div class="kd-gstat"><span class="kd-verlbl">Published Graph</span><span><b>' + S.graphVer + '</b> <span class="chip chip-success">Published</span> <span class="muted text-sm">' + esc(cur.docV) + '</span></span></div>' +
        '<div class="kd-gstat"><span class="kd-verlbl">Ontology</span><span><b>' + esc(ONT.name) + ' ' + ONT.ver + '</b></span></div>' +
        '<span class="grow"></span><span class="chip chip-neutral">Read only</span><a class="btn btn-secondary btn-sm" target="_top" data-g-toq href="' + KD.qualityHref(SEL && SEL.k !== 'l' ? SEL.id : '') + '">Hiệu chỉnh ở Quality</a>' +
        '<div class="banner banner-info kd-gban"><b>Published Graph – Read only.</b> Muốn sửa dữ liệu tri thức, vào Quality › Knowledge Correction: thay đổi chỉ lên Published Graph sau khi Publish ở đó (nâng phiên bản KB).</div>';
      return;
    }
    if (CAND) {   /* Quality › Candidate Graph: edit, save as candidate, publish */
      var cu = KD.unsaved(), cd = KD.hasGraphDraft(), cdiff = diffGraph(S.GP, S.GW), nv = KD.nextVer(S.graphVer);
      b.innerHTML = '<div class="kd-gstat"><span class="kd-verlbl">Published Graph</span><span><b>' + S.graphVer + '</b> <span class="chip chip-success">Published</span> <span class="muted text-sm">Explorer và API đang dùng</span></span></div>' +
        '<div class="kd-gstat is-draft"><span class="kd-verlbl">Candidate Graph</span><span><b>' + nv + '</b> <span class="chip ' + (cu ? 'chip-error' : cd ? 'chip-warning' : 'chip-neutral') + '" data-g-state>' + (cu ? 'Có thay đổi chưa lưu' : cd ? 'Đã lưu, chờ publish' : 'Trùng Published') + '</span> <span class="muted text-sm">' + summary(cdiff) + '</span></span></div>' +
        '<div class="kd-gstat"><span class="kd-verlbl">Ontology</span><span><b>' + esc(ONT.name) + ' ' + ONT.ver + '</b></span></div>' +
        '<span class="grow"></span>' +
        (cu || cd ? '<button class="btn btn-ghost btn-sm" type="button" data-c-discard>Bỏ thay đổi</button>' : '') +
        '<button class="btn btn-secondary btn-sm" type="button" data-c-save' + (cu ? '' : ' disabled') + '>Lưu Candidate</button>' +
        '<button class="btn btn-primary btn-sm" type="button" data-c-pub' + (cu || cd ? '' : ' disabled') + '>Publish Candidate Graph</button>' +
        (KD.evq ? '<div class="banner banner-warning kd-gban">Mở từ Evaluation · <b>' + esc(KD.evq.id) + '</b> (' + esc(KD.evq.st) + '): “' + esc(KD.evq.q) + '”. Entity chính và các node liên quan đang được làm nổi bật; bật Lexical để xem chunk làm bằng chứng.</div>' : '') +
        '<div class="banner banner-info kd-gban"><span>Bạn đang sửa <b>Candidate Graph</b>. Published Graph ' + S.graphVer + ' giữ nguyên cho Explorer và API đến khi bấm Publish Candidate Graph.</span></div>';
      var y;
      if ((y = b.querySelector('[data-c-discard]'))) y.addEventListener('click', candDiscard);
      b.querySelector('[data-c-save]').addEventListener('click', function () { candSave(); });
      b.querySelector('[data-c-pub]').addEventListener('click', candPublish);
      return;
    }
    var un = KD.unsaved('graph'), dr = KD.hasGraphDraft(), gv = KD.nextVer(S.graphVer, 'g'), dv = KD.nextVer(S.docVer);
    var d = diffGraph(S.GP, S.GW), stale = S.gBase !== S.graphVer && (dr || un);
    b.innerHTML = '<div class="kd-gstat"><span class="kd-verlbl">Graph đang dùng</span><span><b>' + S.graphVer + '</b> <span class="chip chip-success">Published</span> <span class="muted text-sm">từ tài liệu ' + esc(cur.docV) + '</span></span></div>' +
      '<div class="kd-gstat' + (dr || un ? ' is-draft' : '') + '"><span class="kd-verlbl">Bản nháp Graph</span>' + (dr || un ? '<span><b>' + gv + '</b> <span class="chip chip-warning" data-g-state>' + (un ? 'Chưa lưu' : 'Đã lưu bản nháp') + '</span> <span class="muted text-sm">' + summary(d) + ' · trong bản nháp ' + dv + '</span></span>' : '<span class="muted">Không có</span>') + '</div>' +
      '<div class="kd-gstat"><span class="kd-verlbl">Ontology</span><span><b>' + esc(ONT.name) + ' ' + ONT.ver + '</b> <span class="muted text-sm">chỉ đọc</span></span></div>' +
      '<span class="grow"></span>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-g-hist>Xem lịch sử Graph</button>' +
      (dr || un ? '<button class="btn btn-ghost btn-sm" type="button" data-g-discard>Bỏ thay đổi Graph</button>' : '') +
      '<button class="btn btn-secondary btn-sm" type="button" data-g-save' + (un ? '' : ' disabled') + '>Lưu bản nháp Graph</button>' +
      (S.restore && S.restore.scope === 'graph' && dr ? '<div class="banner banner-info kd-gban">Graph trong bản nháp được khôi phục từ <b>' + S.restore.doc + ' · ' + S.restore.graph + '</b>. Nội dung và metadata của bản nháp giữ nguyên.</div>' : '') +
      (dr || un ? '<div class="banner banner-info kd-gban">' + (un ? 'Bấm "Lưu bản nháp Graph" để đưa thay đổi vào bản nháp ' + dv + '. ' : '') + 'Thay đổi Graph có hiệu lực khi bấm <b>Publish ' + dv + '</b> ở thanh dưới. KB Graph và Explore vẫn dùng ' + S.docVer + ' · ' + S.graphVer + '.</div>' : '') +
      (stale ? '<div class="banner banner-warning kd-gban">Bản nháp dựa trên ' + S.gBase + ', nhưng KG enrichment đã tạo ' + S.graphVer + '. Kiểm tra lại trước khi publish để không ghi đè thay đổi mới.</div>' : '');
    var x;
    if ((x = b.querySelector('[data-g-discard]'))) x.addEventListener('click', discardGraph);
    b.querySelector('[data-g-save]').addEventListener('click', function () { save(); });
    b.querySelector('[data-g-hist]').addEventListener('click', function () { KD.go('history', function () { if (KD.histGraph) KD.histGraph(); }); });
  }
  function inspector() {
    var box = $('[data-g-insp]');
    box.hidden = !SEL;
    if (!SEL) return;
    box.innerHTML = SEL.k === 'l' ? lexInsp(SEL.id) : SEL.k === 'n' ? nodeInsp(node(S.GW, SEL.id)) : edgeInsp(edge(S.GW, SEL.id));
    bindInsp(box);
  }
  /* lexical node: read-only; which entities come from it, and a way to its text */
  function lexInsp(id) {
    var L = lex(), n = KD.byId(L.nodes, id), set = lexRel(L, id), down = {}, q = [id];
    while (q.length) { var a = q.pop(); L.edges.forEach(function (e) { if (e.from === a && HIER[e.type] && !down[e.to]) { down[e.to] = 1; q.push(e.to); } }); }
    var cnt = LK.filter(function (k) { return k !== n.kind; }).map(function (k) { var c = L.nodes.filter(function (x) { return down[x.id] && x.kind === k; }).length; return c ? c + ' ' + LKN[k].toLowerCase() : ''; }).filter(Boolean).join(' · ');
    var ents = S.GW.nodes.filter(function (x) { return set[x.id]; });
    var parent = L.edges.filter(function (e) { return e.to === id && HIER[e.type]; }).map(function (e) { return KD.byId(L.nodes, e.from); })[0];
    var open = KD.lexOpen && n.kind === 'doc' ? KD.lexOpen(id) : null;
    var head = '<div class="kd-ihead"><i class="kd-lsw is-' + n.kind + '"></i><div class="grow"><b>' + esc(n.name) + '</b><div class="muted text-sm">' + LKN[n.kind] + ' · Lexical layer · chỉ xem</div></div><button class="icon-btn is-sm" type="button" data-gi-x aria-label="Đóng">' + KD.ICO.close + '</button></div>';
    return head + '<div class="kd-ibody"><dl class="kd-kv">' + (n.sub ? '<dt>' + (n.kind === 'doc' ? 'Mã / phiên bản' : n.kind === 'point' ? 'Vector' : 'Nội dung') + '</dt><dd class="text-sm">' + esc(n.sub.length > 220 ? n.sub.slice(0, 219) + '…' : n.sub) + '</dd>' : '') +
      (n.page ? '<dt>Trang</dt><dd>' + n.page + '</dd>' : '') + (parent ? '<dt>Thuộc</dt><dd><button type="button" class="kd-linkbtn" data-glsel="' + esc(parent.id) + '">' + esc(LKN[parent.kind] + ' · ' + parent.name) + '</button></dd>' : '') +
      (cnt ? '<dt>Bên dưới</dt><dd class="text-sm">' + cnt + '</dd>' : '') + (n.err ? '<dt>Point</dt><dd class="jstep-note-err text-sm">Chưa có point: ' + esc(n.err) + '</dd>' : '') + '</dl>' +
      '<h3 class="kd-sub">Entity liên quan (' + ents.length + ')</h3><ul class="kd-glist">' + (ents.length ? ents.map(function (x) { return '<li><button type="button" class="kd-linkbtn" data-gsel="' + x.id + '">' + esc(x.name) + '</button> <span class="muted text-sm">' + esc(T(x.type).label) + '</span></li>'; }).join('') : '<li class="muted text-sm">Không có entity nào.</li>') + '</ul>' +
      '<div class="kd-ck-acts">' + (open !== null ? '<button class="btn btn-secondary btn-sm" type="button" data-lex-exp="' + esc(id) + '">' + (open ? 'Thu gọn cấu trúc' : 'Xem cấu trúc văn bản') + '</button>' : '') +
      (n.href ? '<a class="btn btn-ghost btn-sm" target="_top" href="' + esc(n.href) + '">Mở graph của tài liệu</a>' : n.chunk ? '<button class="btn btn-secondary btn-sm" type="button" data-ev="' + esc(n.chunk) + '">Mở chunk</button>' : '') + '</div></div>';
  }
  function nodeInsp(n) {
    var t = T(n.type), s = nstatus(n), rels = S.GW.edges.filter(function (e) { return e.from === n.id || e.to === n.id; });
    var head = '<div class="kd-ihead"><i class="kd-sw" style="background:' + t.color + '"></i><div class="grow"><span class="kd-layer is-sem">SEMANTIC</span><b>' + esc(n.name) + '</b><div class="muted text-sm">Entity · ' + esc(t.label) + ' · <span class="kd-est is-' + s + '">' + NST[s][1] + '</span></div></div><button class="icon-btn is-sm" type="button" data-gi-x aria-label="Đóng">' + KD.ICO.close + '</button></div>';
    if (EDIT) return head + '<div class="kd-ibody"><div class="field"><label for="gi-name">Tên entity</label><input id="gi-name" class="input input-sm" value="' + esc(n.name) + '"></div>' +
      t.props.map(function (p) { return '<div class="field"><label for="gi-' + p.k + '">' + esc(p.l) + (p.req ? ' *' : '') + '</label><input id="gi-' + p.k + '" class="input input-sm" data-gp="' + p.k + '" value="' + esc(n.props[p.k] || '') + '"></div>'; }).join('') +
      evEdit(n.ev) + '<p class="muted text-sm">Loại entity không đổi được. Chỉ nhập được thuộc tính có trong ontology ' + ONT.ver + '.</p><p class="field-err" data-gi-err hidden></p>' +
      '<div class="kd-ck-acts"><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-gi-cancel>Hủy</button><button class="btn btn-primary btn-sm" type="button" data-gi-ok>Cập nhật</button></div></div>';
    return head + '<div class="kd-ibody"><dl class="kd-kv">' + propRows(t.props, n.props) + (KBS ? '' : '<dt>Bằng chứng nguồn</dt><dd>' + evLinks(n.ev) + '</dd>') + (n.verified ? '<dt>Xác minh</dt><dd>Theo tài liệu ' + n.verified + '</dd>' : '') + '</dl>' +
      (KBS ? KD.srcHtml(n) : alsoNote(n)) +
      '<h3 class="kd-sub">Quan hệ (' + rels.length + ')</h3><ul class="kd-glist">' + (rels.length ? rels.map(function (e) { var out = e.from === n.id, o = node(S.GW, out ? e.to : e.from); return '<li><button type="button" class="kd-linkbtn" data-gsel="' + e.id + '">' + (out ? '→ ' : '← ') + esc(REL(e.type).label) + ' · ' + esc(o.name) + '</button></li>'; }).join('') : '<li class="muted">Chưa có quan hệ</li>') + '</ul>' +
      (RO ? '' : '<div class="kd-ck-acts"><button class="btn btn-secondary btn-sm" type="button" data-gi-edit>Sửa</button><button class="btn btn-secondary btn-sm" type="button" data-gi-rel>+ Quan hệ</button><span class="grow"></span><button class="btn btn-ghost btn-sm kd-danger" type="button" data-gi-del>' + DEL + '</button></div>') + '</div>';
  }
  function edgeInsp(e) {
    var r = REL(EDIT && ETYPE || e.type), st = status('e', e.id) || 'pub', f = node(S.GW, e.from), t = node(S.GW, e.to);
    var head = '<div class="kd-ihead"><div class="grow"><span class="kd-layer is-sem">SEMANTIC</span><b>Quan hệ: ' + esc(r.label) + '</b><div class="muted text-sm"><span class="mono">' + e.type + '</span> · <span class="kd-est is-' + st + '">' + NST[st][1] + '</span></div></div><button class="icon-btn is-sm" type="button" data-gi-x aria-label="Đóng">' + KD.ICO.close + '</button></div>';
    var ends = '<dt>Nguồn</dt><dd><button type="button" class="kd-linkbtn" data-gsel="' + f.id + '">' + esc(f.name) + '</button></dd><dt>Đích</dt><dd><button type="button" class="kd-linkbtn" data-gsel="' + t.id + '">' + esc(t.name) + '</button></dd>';
    var opt = function (sel) { return S.GW.nodes.map(function (n) { return '<option value="' + n.id + '"' + (n.id === sel ? ' selected' : '') + '>' + esc(n.name) + '</option>'; }).join(''); };
    if (EDIT) return head + '<div class="kd-ibody">' +
      '<div class="field"><label for="ge-f">Entity nguồn</label><select id="ge-f" class="input input-sm" data-ge-f>' + opt(e.from) + '</select></div>' +
      '<div class="field"><label for="ge-r">Loại quan hệ</label><select id="ge-r" class="input input-sm" data-ge-r>' + Object.keys(ONT.rels).map(function (k) { return '<option value="' + k + '"' + (k === (ETYPE || e.type) ? ' selected' : '') + '>' + esc(REL(k).label) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="ge-t">Entity đích</label><select id="ge-t" class="input input-sm" data-ge-t>' + opt(e.to) + '</select></div>' +
      r.props.map(function (p) { return '<div class="field"><label for="gi-' + p.k + '">' + esc(p.l) + (p.req ? ' *' : '') + '</label><input id="gi-' + p.k + '" class="input input-sm" data-gp="' + p.k + '" value="' + esc(e.props[p.k] || '') + '"></div>'; }).join('') +
      evEdit(e.ev) + '<p class="field-err" data-gi-err hidden></p><div class="kd-ck-acts"><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-gi-cancel>Hủy</button><button class="btn btn-primary btn-sm" type="button" data-gi-ok>Cập nhật</button></div></div>';
    return head + '<div class="kd-ibody"><dl class="kd-kv">' + ends + propRows(r.props, e.props) + (KBS ? '' : '<dt>Bằng chứng nguồn</dt><dd>' + evLinks(e.ev) + '</dd>') + '</dl>' +
      '<p class="muted text-sm">Theo ontology: ' + r.from.map(function (x) { return T(x).label; }).join(' / ') + ' → ' + r.to.map(function (x) { return T(x).label; }).join(' / ') + '</p>' +
      (KBS ? KD.srcHtml(e) : alsoNote(e)) + (RO ? '' : '<p class="muted text-sm">Kéo chấm tròn ở hai đầu đường nối sang entity khác để đổi nguồn / đích.</p>' +
      '<div class="kd-ck-acts"><button class="btn btn-secondary btn-sm" type="button" data-gi-edit>Sửa quan hệ</button><span class="grow"></span><button class="btn btn-ghost btn-sm kd-danger" type="button" data-gi-del>' + DEL + '</button></div>') + '</div>';
  }
  function changed() { KD.refreshChrome(); bar(); draw(); tableView(); inspector(); entities(); }
  function bindInsp(box) {
    box.onchange = function (e) {   /* changing the relationship type swaps in that type's properties */
      if (!e.target.matches('[data-ge-r]')) return;
      var f = $('[data-ge-f]', box).value, t = $('[data-ge-t]', box).value;
      ETYPE = e.target.value; inspector(); $('[data-ge-f]', box).value = f; $('[data-ge-t]', box).value = t;
    };
    box.onclick = function (e) {
      var b;
      if ((b = e.target.closest('[data-lex-exp]'))) { KD.lexToggle(b.getAttribute('data-lex-exp')); fit(); tableView(); inspector(); return; }
      if ((b = e.target.closest('[data-glsel]'))) { SEL = { k: 'l', id: b.getAttribute('data-glsel') }; draw(); inspector(); return; }
      if ((b = e.target.closest('[data-ev]'))) return KD.goChunk(b.getAttribute('data-ev'));
      if ((b = e.target.closest('[data-gsel]'))) { var id = b.getAttribute('data-gsel'); SEL = { k: id[0] === 'n' ? 'n' : 'e', id: id }; EDIT = false; ETYPE = null; draw(); inspector(); entities(); tableView(); return; }
      if (e.target.closest('[data-gi-x]')) { SEL = null; EDIT = false; ETYPE = null; draw(); inspector(); entities(); tableView(); return; }
      if (e.target.closest('[data-gi-edit]')) { EDIT = true; ETYPE = null; inspector(); var f = $('input', box); if (f) f.focus(); return; }
      if (e.target.closest('[data-gi-cancel]')) { EDIT = false; ETYPE = null; inspector(); return; }
      if (e.target.closest('[data-gi-rel]')) return addEdge(SEL.id);
      if (e.target.closest('[data-gi-ok]')) {
        var x = SEL.k === 'n' ? node(S.GW, SEL.id) : edge(S.GW, SEL.id), defs = SEL.k === 'n' ? T(x.type).props : REL(x.type).props, props = {}, err = '';
        $$('[data-gp]', box).forEach(function (i) { var v = i.value.trim(); if (v) props[i.getAttribute('data-gp')] = v; });
        defs.forEach(function (p) { if (p.req && !props[p.k]) err = err || 'Thiếu "' + p.l + '" (bắt buộc theo ontology ' + ONT.ver + ').'; });
        var nm = $('#gi-name', box); if (nm && !nm.value.trim()) err = 'Tên entity không được để trống.';
        var gf = $('[data-ge-f]', box), gr = $('[data-ge-r]', box), gt = $('[data-ge-t]', box);
        if (gf) {
          err = relError(gr.value, gf.value, gt.value) || (S.GW.edges.some(function (o) { return o !== x && o.type === gr.value && o.from === gf.value && o.to === gt.value; }) ? 'Quan hệ này đã có trong graph.' : '');
          if (!err) {
            props = {};
            $$('[data-gp]', box).forEach(function (i) { var k = i.getAttribute('data-gp'); if (i.value.trim() && REL(gr.value).props.some(function (p) { return p.k === k; })) props[k] = i.value.trim(); });
            REL(gr.value).props.forEach(function (p) { if (p.req && !props[p.k]) err = err || 'Thiếu "' + p.l + '" (bắt buộc theo ontology ' + ONT.ver + ').'; });
          }
        }
        if (err) { var el = $('[data-gi-err]', box); el.textContent = err; el.hidden = false; return; }
        var evb = $$('[data-gev]', box);
        if (evb.length) x.ev = evb.filter(function (i) { return i.checked; }).map(function (i) { return i.value; });
        x.props = props; if (nm) x.name = nm.value.trim();
        if (gf) { x.from = gf.value; x.type = gr.value; x.to = gt.value; }
        EDIT = false; ETYPE = null; changed(); KD.toast('Đã cập nhật ' + (SEL.k === 'n' ? 'entity' : 'quan hệ') + ' (chưa lưu).');
        return;
      }
      if (e.target.closest('[data-gi-del]')) {
        if (SEL.k === 'n') {
          var n = node(S.GW, SEL.id), rels = S.GW.edges.filter(function (r) { return r.from === n.id || r.to === n.id; });
          KD.confirmDlg(CAND ? 'Xóa "' + n.name + '" khỏi Candidate Graph?' : 'Gỡ "' + n.name + '" khỏi tài liệu này?', '<p>' + (CAND ? 'Entity được xóa khỏi Candidate Graph.' : 'Entity được gỡ khỏi Graph của tài liệu này trong bản nháp.') + (rels.length ? ' <b>' + rels.length + ' quan hệ</b> nối với entity này cũng được gỡ:</p><ul>' + rels.map(function (r) { return '<li>' + esc(label(S.GW, r, 'Relationship')) + '</li>'; }).join('') + '</ul>' : '</p>') + alsoNote(n) + '<p class="muted text-sm">' + WHEN + '</p>', DEL, function () {
            S.GW.nodes = S.GW.nodes.filter(function (x) { return x !== n; }); S.GW.edges = S.GW.edges.filter(function (r) { return rels.indexOf(r) === -1; }); SEL = null; changed();
          }, true);
        } else {
          var ed = edge(S.GW, SEL.id);
          KD.confirmDlg(CAND ? 'Xóa quan hệ khỏi Candidate Graph?' : 'Gỡ quan hệ khỏi tài liệu này?', '<p>' + esc(label(S.GW, ed, 'Relationship')) + '</p>' + alsoNote(ed) + '<p class="muted text-sm">' + WHEN + '</p>', DEL, function () { S.GW.edges = S.GW.edges.filter(function (x) { return x !== ed; }); SEL = null; changed(); }, true);
        }
      }
    };
  }
  function versions() {
    var box = $('[data-g-vers]'); if (!box) return;
    var open = box.open;
    box.innerHTML = '<summary><b>Lịch sử phiên bản Graph</b><span class="muted text-sm"> · ' + S.graphVersions.length + (KBS ? ' phiên bản graph của Knowledge Base' : ' phiên bản, mỗi phiên bản gắn với phiên bản tài liệu sinh ra nó') + '</span></summary>' +
      '<table class="table kd-mini"><thead><tr><th>Graph</th><th>' + (KBS ? 'Nguồn' : 'Tài liệu') + '</th><th>Thời gian</th><th>Người / hệ thống</th><th>Ghi chú</th></tr></thead><tbody>' +
      S.graphVersions.map(function (g, i) { return '<tr><td><b>' + g.v + '</b>' + (i === 0 ? ' <span class="chip chip-success">Đang dùng</span>' : '') + '</td><td>' + g.docV + '</td><td class="nowrap tnum">' + KD.fmtDT(g.at) + '</td><td>' + esc(g.by) + '</td><td class="text-sm">' + esc(g.note) + '</td></tr>'; }).join('') + '</tbody></table>';
    if (!KBS) box.insertAdjacentHTML('beforeend', '<p class="kd-pfoot"><button class="kd-linkbtn" type="button" data-g-hist2>Xem lịch sử Graph và khôi phục</button></p>');
    else box.insertAdjacentHTML('beforeend', '<p class="kd-pfoot muted text-sm">Khôi phục phần tri thức của một tài liệu qua History của tài liệu nguồn.</p>');
    var h2 = box.querySelector('[data-g-hist2]'); if (h2) h2.addEventListener('click', function () { KD.go('history', function () { if (KD.histGraph) KD.histGraph(); }); });
    box.open = open;
  }

  /* edit form: re-pick the evidence chunks (chunks of the draft) */
  function evEdit(ev) {
    if (KBS) return '';
    var miss = (ev || []).filter(function (c) { return !KD.byId(S.D.chunks, c); });
    return '<div class="field"><span class="field-label">Bằng chứng nguồn (chunk)</span><div class="kd-evpick">' + S.D.chunks.map(function (c) { return '<label class="check"><input type="checkbox" data-gev value="' + c.id + '"' + ((ev || []).indexOf(c.id) !== -1 ? ' checked' : '') + '> <span class="mono">' + c.id + '</span> <span class="muted text-sm">' + esc(c.text.slice(0, 48)) + '…</span></label>'; }).join('') + '</div>' +
      (miss.length ? '<span class="field-err">' + miss.join(', ') + ' không còn trong bản nháp. Chọn chunk thay thế.</span>' : '') + '</div>';
  }
  /* ---------- dialogs ---------- */
  function chunkPick() {
    if (KD.evPick) return KD.evPick();
    return '<div class="field"><span class="field-label">Nguồn trích xuất (chunk)</span><div class="kd-evpick">' + S.P.chunks.map(function (c) { return '<label class="check"><input type="checkbox" value="' + c.id + '"> <span class="mono">' + c.id + '</span> <span class="muted text-sm">' + esc(c.text.slice(0, 48)) + '…</span></label>'; }).join('') + '</div></div>';
  }
  function addNode() {
    var types = Object.keys(ONT.types);
    KD.dlg({ title: 'Thêm entity', size: 'md', html: '<div class="field"><label for="an-t">Loại entity (theo ontology ' + ONT.ver + ')</label><select id="an-t" class="input">' + types.map(function (k) { return '<option value="' + k + '">' + esc(T(k).label) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="an-n">Tên entity</label><input id="an-n" class="input" placeholder="VD: Doanh nghiệp siêu nhỏ"></div><div data-an-props></div>' + chunkPick() + '<p class="field-err" data-err hidden></p>',
      mount: function (d) {
        function props() { var t = T($('#an-t', d).value); $('[data-an-props]', d).innerHTML = t.props.map(function (p) { return '<div class="field"><label for="an-' + p.k + '">' + esc(p.l) + (p.req ? ' *' : '') + '</label><input id="an-' + p.k + '" class="input" data-ap="' + p.k + '"></div>'; }).join(''); }
        $('#an-t', d).addEventListener('change', props); props();
      },
      actions: [{ l: 'Hủy' }, { l: 'Thêm vào bản nháp', cls: 'btn-primary', fn: function (d) {
        var type = $('#an-t', d).value, name = $('#an-n', d).value.trim(), props = {}, err = $('[data-err]', d);
        function fail(m) { err.textContent = m; err.hidden = false; return false; }
        $$('[data-ap]', d).forEach(function (i) { if (i.value.trim()) props[i.getAttribute('data-ap')] = i.value.trim(); });
        if (!name) return fail('Nhập tên entity.');
        var miss = T(type).props.filter(function (p) { return p.req && !props[p.k]; });
        if (miss.length) return fail('Thiếu thuộc tính bắt buộc theo ontology: ' + miss.map(function (p) { return p.l; }).join(', ') + '.');
        if (S.GW.nodes.some(function (n) { return n.type === type && n.name.toLowerCase() === name.toLowerCase(); })) return fail('Đã có ' + T(type).label + ' "' + name + '" trong graph.');
        var svg = $('[data-g-svg]').getBoundingClientRect(), id = nid('n', S.GW.nodes.concat(S.GP.nodes));
        var w = svg.width || 700, h = svg.height || 480;
        var n = { id: id, type: type, name: name, props: props, ev: $$('.kd-evpick input:checked', d).map(function (i) { return i.value; }), x: Math.round((w / 2 - VIEW.tx) / VIEW.k + (Math.random() * 80 - 40)), y: Math.round((h / 2 - VIEW.ty) / VIEW.k + (Math.random() * 60 - 30)) };
        S.GW.nodes.push(n); SEL = { k: 'n', id: id }; EDIT = false; ETYPE = null; OPEN[type] = true; changed();
        KD.toast('Đã thêm entity "' + name + '" (chưa lưu).');
      } }] });
  }
  function addEdge(from, to) {
    var nodes = S.GW.nodes, opt = function (sel) { return nodes.map(function (n) { return '<option value="' + n.id + '"' + (n.id === sel ? ' selected' : '') + '>' + esc(n.name) + ' · ' + esc(T(n.type).label) + '</option>'; }).join(''); };
    KD.dlg({ title: from && to ? 'Tạo quan hệ: ' + node(S.GW, from).name + ' → ' + node(S.GW, to).name : 'Thêm quan hệ', size: 'md', html: '<div class="field"><label for="ae-f">Entity nguồn</label><select id="ae-f" class="input">' + opt(from) + '</select></div>' +
      '<div class="field"><label for="ae-r">Quan hệ (ontology ' + ONT.ver + ')</label><select id="ae-r" class="input">' + Object.keys(ONT.rels).map(function (k) { var r = REL(k); return '<option value="' + k + '">' + esc(r.label) + ' · ' + r.from.map(function (x) { return T(x).label; }).join('/') + ' → ' + r.to.map(function (x) { return T(x).label; }).join('/') + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="ae-t">Entity đích</label><select id="ae-t" class="input">' + opt('') + '</select></div><div data-ae-props></div>' + chunkPick() +
      '<div class="kd-note" data-ae-check></div>',
      mount: function (d) {
        var f = $('#ae-f', d), r = $('#ae-r', d), t = $('#ae-t', d);
        function pickRel() { var ft = node(S.GW, f.value).type, k = Object.keys(ONT.rels).filter(function (k) { return REL(k).from.indexOf(ft) !== -1; })[0]; if (k) r.value = k; pickTo(); }
        function pickTo() { var ok = nodes.filter(function (n) { return REL(r.value).to.indexOf(n.type) !== -1 && n.id !== f.value; })[0]; if (ok) t.value = ok.id; check(); }
        function check() {
          var m = relError(r.value, f.value, t.value), dup = S.GW.edges.some(function (e) { return e.type === r.value && e.from === f.value && e.to === t.value; });
          if (!m && dup) m = 'Quan hệ này đã có trong graph.';
          var c = $('[data-ae-check]', d); c.className = 'kd-note' + (m ? ' is-err' : ''); c.textContent = m || '✓ Hợp lệ theo ontology ' + ONT.ver + '.';
          $('[data-ae-props]', d).innerHTML = REL(r.value).props.map(function (p) { return '<div class="field"><label for="ae-' + p.k + '">' + esc(p.l) + (p.req ? ' *' : '') + '</label><input id="ae-' + p.k + '" class="input" data-ep="' + p.k + '"></div>'; }).join('');
          d.querySelector('[data-act="ok"]').disabled = !!m;
        }
        f.addEventListener('change', pickRel); r.addEventListener('change', check); t.addEventListener('change', check);
        if (from && to) {   /* dropped on an entity: the first relationship type the ontology allows between the two */
          var ft = node(S.GW, from).type, tt = node(S.GW, to).type, k = Object.keys(ONT.rels).filter(function (k) { return REL(k).from.indexOf(ft) !== -1 && REL(k).to.indexOf(tt) !== -1; })[0];
          if (k) r.value = k; t.value = to; check();
        } else if (from) pickRel(); else check();
      },
      actions: [{ l: 'Hủy' }, { l: 'Thêm vào bản nháp', id: 'ok', cls: 'btn-primary', fn: function (d) {
        var type = $('#ae-r', d).value, props = {};
        $$('[data-ep]', d).forEach(function (i) { if (i.value.trim()) props[i.getAttribute('data-ep')] = i.value.trim(); });
        var miss = REL(type).props.filter(function (p) { return p.req && !props[p.k]; });
        if (miss.length) { var c = $('[data-ae-check]', d); c.className = 'kd-note is-err'; c.textContent = 'Thiếu thuộc tính bắt buộc: ' + miss.map(function (p) { return p.l; }).join(', ') + '.'; return false; }
        var id = nid('e', S.GW.edges.concat(S.GP.edges));
        S.GW.edges.push({ id: id, type: type, from: $('#ae-f', d).value, to: $('#ae-t', d).value, props: props, ev: $$('.kd-evpick input:checked', d).map(function (i) { return i.value; }) });
        SEL = { k: 'e', id: id }; EDIT = false; ETYPE = null; changed(); KD.toast('Đã thêm quan hệ (chưa lưu).');
      } }] });
  }
  function ontologyDlg() {
    KD.dlg({ title: 'Ontology ' + ONT.name + ' ' + ONT.ver, size: 'lg', html: '<p class="kd-note">Ontology đã được phê duyệt ngày ' + ONT.approved + ' và chỉ đọc ở đây. Mọi entity và quan hệ của graph phải khớp ontology này. ' + 'Entity Type, Relationship Type và ràng buộc được chỉnh ở <a class="link" href="' + (KD.ontHref || 'config-ontology.html') + '" target="_top">Quality › Ontology</a>.' + '</p>' +
      '<h3 class="kd-sub">Loại entity</h3><table class="table kd-mini"><thead><tr><th>Loại</th><th>Mã</th><th>Thuộc tính (* bắt buộc)</th></tr></thead><tbody>' +
      Object.keys(ONT.types).map(function (k) { var t = T(k); return '<tr><td><i class="kd-sw" style="background:' + t.color + '"></i>' + esc(t.label) + '</td><td class="mono">' + k + '</td><td>' + t.props.map(function (p) { return esc(p.l) + (p.req ? '*' : ''); }).join(', ') + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<h3 class="kd-sub">Loại quan hệ</h3><table class="table kd-mini"><thead><tr><th>Quan hệ</th><th>Mã</th><th>Nguồn → Đích</th><th>Thuộc tính</th></tr></thead><tbody>' +
      Object.keys(ONT.rels).map(function (k) { var r = REL(k); return '<tr><td>' + esc(r.label) + '</td><td class="mono">' + k + '</td><td>' + r.from.map(function (x) { return T(x).label; }).join(' / ') + ' → ' + r.to.map(function (x) { return T(x).label; }).join(' / ') + '</td><td>' + (r.props.map(function (p) { return esc(p.l) + (p.req ? '*' : ''); }).join(', ') || '—') + '</td></tr>'; }).join('') + '</tbody></table>' });
  }

  function select(id) {
    if (!node(S.GW, id) && !edge(S.GW, id)) return;
    SEL = { k: id[0] === 'n' ? 'n' : 'e', id: id }; EDIT = false; ETYPE = null;
    draw(); inspector(); entities(); tableView(); if (SEL.k === 'n') center(id);
  }
  var PRESEL = new URLSearchParams(location.search).get('sel');
  KD.graph = { render: render, save: save, select: select };
  /* used by the Knowledge Correction triple table (kb-kc.js) */
  KD.G = { node: node, edge: edge, T: T, REL: REL, relError: relError, changed: changed, nid: nid, status: status, pick: function (id) { pick(id ? { k: id[0] === 'n' ? 'n' : 'e', id: id } : null); }, addEdge: addEdge, addNode: addNode, diff: diffGraph, summary: summary, draw: draw, view: function (m) { VIEW.mode = m; view(); if (m === 'graph') fit(); }, entities: entities };
  KD.graphDiff = diffGraph; KD.graphSummary = summary; KD.graphValidate = validate; KD.graphReview = reviewTable;
  KD.graphLabel = function (G, x, comp) { return label(G, x, comp); };
  KD.pane('graph', render);
  window.addEventListener('resize', function () { if (S.tab === 'graph') draw(); });
})();
