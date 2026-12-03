/* KB workspace (v3) · tab Explorer.
   ?ev=api (default) API Playground: the KB's APIs under plain-language names (Hỏi đáp có trích dẫn, Tìm đoạn văn liên quan,
     Tra cứu khái niệm, Khám phá liên kết, Giải thích quan hệ). One question or keyword runs the chosen API and shows a readable
     result with citations, the processing steps behind it and (collapsed) the technical request / response.
     Runs against the selected KB and its PUBLISHED graph (ECP_V3KG). No history.
   ?ev=graph Published Graph: kb-graph.html read-only (zoom, pan, search, filter, Lexical / Semantic layers); edits go to Quality.
   Agent Access lives in the Settings tab (kb-agents.js). */
(function () {
  var W, pane, sub, cur = 'generate', K = window.ECP_V3KG, P = window.ECP_KB;
  var SUB = [['api', 'API Playground'], ['graph', 'Published Graph']];
  var BASE = '/v1/knowledge-bases/{kb_id}';
  var API = {
    hybrid: { g: 'Retrieve', name: 'Hybrid Search', m: 'POST', path: BASE + '/retrieve/hybrid-search', desc: 'Tìm chunk liên quan bằng kết hợp BM25 (từ khóa) và vector (ngữ nghĩa). Trả về chunk, điểm và vị trí nguồn.',
      params: [['kb_id', 'path', 'string', true, 'Knowledge Base đang chọn']],
      body: { query: 'Hạn mức tín dụng tối đa cho doanh nghiệp SME là bao nhiêu?', top_k: 5, alpha: 0.5, filters: { effective_only: true } },
      bodyDoc: [['query', 'string', true, 'Câu truy vấn'], ['top_k', 'integer', false, 'Số chunk trả về (1–20, mặc định 5)'], ['alpha', 'number', false, 'Trọng số vector so với BM25 (0–1)'], ['filters', 'object', false, 'Lọc theo metadata; effective_only bỏ tài liệu hết hiệu lực / đã thay thế']] },
    generate: { g: 'Retrieve', name: 'Generate with Retrieval', m: 'POST', path: BASE + '/retrieve/generate', desc: 'Truy xuất chunk rồi sinh câu trả lời có trích dẫn (RAG). Chỉ dùng tài liệu đang có hiệu lực.',
      params: [['kb_id', 'path', 'string', true, 'Knowledge Base đang chọn']],
      body: { query: 'Khoản vay vượt hạn mức của SME cần cấp nào phê duyệt?', top_k: 4, with_citations: true },
      bodyDoc: [['query', 'string', true, 'Câu hỏi'], ['top_k', 'integer', false, 'Số chunk đưa vào ngữ cảnh'], ['with_citations', 'boolean', false, 'Trả về trích dẫn chunk nguồn']] },
    entity: { g: 'Graph', name: 'Get Entity', m: 'GET', path: BASE + '/graph/entities/{entity_id}', desc: 'Lấy một entity của Published Graph: loại, thuộc tính, quan hệ và bằng chứng nguồn.',
      params: [['kb_id', 'path', 'string', true, 'Knowledge Base đang chọn'], ['entity_id', 'path', 'string', true, 'VD: n2'], ['include_evidence', 'query', 'boolean', false, 'Kèm chunk nguồn (mặc định true)']],
      vals: { entity_id: 'n2', include_evidence: 'true' } },
    rel: { g: 'Graph', name: 'Get Relationship', m: 'GET', path: BASE + '/graph/relationships/{relationship_id}', desc: 'Lấy một relationship: entity nguồn, đích, loại quan hệ, thuộc tính và bằng chứng.',
      params: [['kb_id', 'path', 'string', true, 'Knowledge Base đang chọn'], ['relationship_id', 'path', 'string', true, 'VD: e5']],
      vals: { relationship_id: 'e5' } },
    explore: { g: 'Graph', name: 'Explore Relationship', m: 'POST', path: BASE + '/graph/explore', desc: 'Duyệt đồ thị từ một entity theo loại quan hệ và độ sâu; trả về các node, cạnh và đường đi.',
      params: [['kb_id', 'path', 'string', true, 'Knowledge Base đang chọn']],
      body: { start_entity_id: 'n2', relationship_types: [], direction: 'both', depth: 2, limit: 20 },
      bodyDoc: [['start_entity_id', 'string', true, 'Entity bắt đầu'], ['relationship_types', 'string[]', false, 'Lọc loại quan hệ, rỗng = tất cả'], ['direction', 'string', false, 'out | in | both'], ['depth', 'integer', false, '1–3'], ['limit', 'integer', false, 'Số node tối đa']] }
  };
  /* the catalog as users see it: a plain-language name per API, grouped by what it answers; the technical API stays visible */
  var ORDER = ['generate', 'hybrid', 'entity', 'explore', 'rel'];
  var FR = {
    generate: { g: 'Tìm kiếm & hỏi đáp', n: 'Hỏi đáp có trích dẫn', d: 'Đặt một câu hỏi. Hệ thống tìm đoạn văn liên quan, dùng Knowledge Graph làm ngữ cảnh rồi trả lời kèm nguồn trích dẫn.', ph: 'VD: Khoản vay trên 50 tỷ do cấp nào phê duyệt?' },
    hybrid: { g: 'Tìm kiếm & hỏi đáp', n: 'Tìm đoạn văn liên quan', d: 'Nhập câu hỏi hoặc từ khóa. Trả về các đoạn văn (chunk) khớp nhất trong tài liệu đang có hiệu lực, kèm vị trí nguồn.', ph: 'VD: hồ sơ vay vốn lưu động' },
    entity: { g: 'Tra cứu tri thức', n: 'Tra cứu khái niệm', d: 'Nhập tên một khái niệm (điều khoản, sản phẩm, cấp phê duyệt…). Trả về khái niệm khớp nhất trong Knowledge Graph: loại, thuộc tính, quan hệ và nguồn.', ph: 'VD: Hội đồng tín dụng' },
    explore: { g: 'Tra cứu tri thức', n: 'Khám phá liên kết', d: 'Nhập một khái niệm để xem các khái niệm liên quan tới nó trong 1–2 bước quan hệ.', ph: 'VD: Điều 12' },
    rel: { g: 'Tra cứu tri thức', n: 'Giải thích quan hệ', d: 'Nhập một khái niệm hoặc loại quan hệ (VD: phê duyệt). Trả về các quan hệ khớp, mỗi quan hệ kèm câu trong tài liệu làm bằng chứng.', ph: 'VD: phê duyệt' }
  };
  var SAMPLES = ['Hạn mức tín dụng tối đa cho SME là bao nhiêu?', 'Khoản vay trên 50 tỷ do cấp nào phê duyệt?', 'hồ sơ vay vốn lưu động', 'Hội đồng tín dụng'];
  var STATE = { q: '', k: 5, eff: true, res: {} };   /* one question shared by every API; last result per API */
  var STOP = ['la', 'gi', 'nao', 'bao', 'nhieu', 'cho', 'cua', 'do', 'cap', 'co', 'khong', 'va', 'voi', 'nhu', 'duoc', 'trong', 've', 'mot', 'cac', 'nhung'];
  function keys(q) { return K.norm(q).split(/[^a-z0-9%]+/).filter(function (w) { return w.length > 1 && STOP.indexOf(w) === -1; }); }
  function path(a, vals) { return a.path.replace('{kb_id}', W.kb.id).replace(/\{(\w+)\}/g, function (m, k) { return (vals || {})[k] || m; }); }
  function json(o) { return W.esc(JSON.stringify(o, null, 2)); }
  function nav() {
    return '<nav class="qh-nav" role="tablist" aria-label="Explorer">' + SUB.map(function (s) { return '<button type="button" role="tab" data-xv="' + s[0] + '" aria-selected="' + (s[0] === sub) + '">' + s[1] + '</button>'; }).join('') + '</nav>';
  }
  function docLink(id) { var d = W.docs().filter(function (x) { return x.id === id; })[0]; return d ? 'kb-document.html?kb=' + encodeURIComponent(W.kb.id) + '&amp;doc=' + id + '&amp;view=source' : ''; }
  /* best entities for a keyword: token overlap with the name (and type label), ties by fewer extra words */
  function match(q, g) {
    var kw = keys(q); if (!kw.length) return [];
    return g.nodes.map(function (n) {
      var t = K.ONT.types[n.type], nt = keys(n.name + ' ' + (t ? t.label : '')), hit = kw.filter(function (w) { return nt.indexOf(w) !== -1; }).length;
      return { n: n, hit: hit, s: hit ? Math.round((hit / kw.length) * 100 - nt.length) / 100 : 0 };
    }).filter(function (x) { return x.s > 0 && x.hit / kw.length >= (kw.length <= 3 ? 1 : 0.6); }).sort(function (a, b) { return b.s - a.s; });
  }

  /* ---------- API Playground ---------- */
  function playground(b) {
    var groups = {}; ORDER.forEach(function (k) { (groups[FR[k].g] = groups[FR[k].g] || []).push(k); });
    b.innerHTML = '<div class="xp"><aside class="card xp-cat"><div class="xp-ch"><b>Danh mục API</b><span class="muted text-xs">KB: ' + W.esc(W.kb.name) + '</span></div>' +
      Object.keys(groups).map(function (g) {
        return '<div class="xp-grp"><span class="xp-gl">' + g + '</span><ul>' + groups[g].map(function (k) { var a = API[k]; return '<li><button type="button" data-api="' + k + '"' + (k === cur ? ' aria-current="true"' : '') + '><span class="xp-fn"><b>' + FR[k].n + '</b><span class="muted text-xs"><span class="xp-m is-' + a.m.toLowerCase() + '">' + a.m + '</span> ' + a.name + '</span></span></button></li>'; }).join('') + '</ul></div>';
      }).join('') + '<p class="muted text-xs xp-cnote">Chạy trên Published Graph ' + K.published(W.kb.id).ver + ' và tài liệu đang có hiệu lực của KB. Không lưu lịch sử chạy.</p></aside><section class="card xp-main" data-xp-main></section></div>';
    main(b);
  }
  function main(b) {
    var a = API[cur], f = FR[cur], r = STATE.res[cur] && STATE.res[cur].q === STATE.q.trim() ? STATE.res[cur] : null, m = b.querySelector('[data-xp-main]'), retr = cur === 'generate' || cur === 'hybrid';
    m.innerHTML = '<div class="xp-head"><h2>' + f.n + '</h2><p class="muted">' + f.d + '</p></div>' +
      '<form class="xp-ask" data-xp-form><input class="input" data-xp-q value="' + W.esc(STATE.q) + '" placeholder="' + W.esc(f.ph) + '" aria-label="Câu hỏi hoặc từ khóa" autocomplete="off">' +
        '<button type="submit" class="btn btn-primary" data-xp-run><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>Chạy</button></form>' +
      '<div class="xp-opts"><span class="muted text-xs">Thử:</span>' + SAMPLES.map(function (q) { return '<button type="button" class="chip-filter" data-xp-sample="' + W.esc(q) + '">' + W.esc(q) + '</button>'; }).join('') +
        (retr ? '<span class="grow"></span><label class="text-sm">Số kết quả <select class="input input-sm" data-xp-k>' + [3, 5, 10].map(function (n) { return '<option' + (n === STATE.k ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>' : '') + '</div>' +
      '<div data-xp-out>' + (r ? out(r) : '<div class="xp-empty muted">Nhập câu hỏi hoặc từ khóa rồi bấm <b>Chạy</b>. Kết quả hiện ở đây cùng các bước hệ thống đã xử lý và nguồn trích dẫn.</div>') + '</div>' +
      '<details class="xp-tech"><summary>Chi tiết kỹ thuật · <span class="xp-m is-' + a.m.toLowerCase() + '">' + a.m + '</span> <code>' + W.esc(path(a, r && r.vals)) + '</code></summary>' +
        '<div class="xp-ep"><span class="muted text-sm">' + a.name + ': ' + W.esc(a.desc) + '</span><span class="grow"></span><button type="button" class="btn btn-ghost btn-sm" data-xp-curl>Sao chép cURL</button></div>' +
        '<div class="xp-cols"><div><h3 class="xp-h">Request</h3><pre class="xp-pre">' + (r ? json(r.req) : '<span class="muted">Chưa chạy.</span>') + '</pre></div>' +
        '<div><h3 class="xp-h">Response ' + (r ? '<span class="chip ' + (r.api.code < 300 ? 'chip-success' : 'chip-error') + ' mono">' + r.api.code + ' ' + r.api.text + '</span>' : '') + '</h3><pre class="xp-pre">' + (r ? json(r.api.body) : '<span class="muted">Chưa chạy.</span>') + '</pre></div></div></details>';
  }
  function out(r) {
    return '<div class="xp-out"><section class="xp-result"><h3 class="xp-h">Kết quả <span class="muted text-xs tnum">' + r.ms + ' ms</span></h3>' + r.html +
        (r.cites && r.cites.length ? '<h3 class="xp-h xp-ch2">Nguồn trích dẫn (' + r.cites.length + ')</h3><ol class="xp-cites">' + r.cites.map(function (c, i) {
          var href = docLink(c.doc);
          return '<li id="xp-c' + (i + 1) + '"><span class="xp-cn">' + (i + 1) + '</span><div><div>' + (href ? '<a href="' + href + '" target="_blank" rel="noopener">' + W.esc(K.DOCN[c.doc] || c.doc) + '</a>' : '<b>' + W.esc(K.DOCN[c.doc] || c.doc) + '</b>') + '</div><div class="muted text-xs">' + W.esc(c.heading || '') + (c.page ? ' · trang ' + c.page : '') + (c.id ? ' · <span class="mono">' + W.esc(c.id) + '</span>' : '') + '</div>' + (c.text ? '<blockquote class="xp-quote">' + W.esc(c.text) + '</blockquote>' : '') + '</div></li>';
        }).join('') + '</ol>' : '') + '</section>' +
      '<section class="xp-steps"><h3 class="xp-h">Các bước xử lý</h3><ol class="xp-tl">' + r.steps.map(function (s) {
        return '<li class="' + (s.warn ? 'is-warn' : '') + '"><span class="xp-dot"></span><div><div class="xp-stop"><b>' + W.esc(s.t) + '</b><span class="muted text-xs tnum">' + s.ms + ' ms</span></div><div class="text-sm">' + s.d + '</div></div></li>';
      }).join('') + '</ol></section></div>';
  }
  function cite(r, ch) { var i = r.cites.map(function (c) { return c.id; }).indexOf(ch.id); if (i === -1) { r.cites.push({ id: ch.id, doc: ch.doc, heading: ch.heading, page: ch.page, text: ch.text }); i = r.cites.length - 1; } return '<a class="xp-ref" href="#xp-c' + (i + 1) + '">[' + (i + 1) + ']</a>'; }
  function evChunks(x) { return (x.evc || x.ev || []).map(function (c) { return K.chunk(c); }).filter(Boolean); }
  function ms(a, b) { return a + Math.round(Math.random() * (b - a)); }
  /* runs one API on the question: the technical call (same mock server as before), then a readable result and the steps behind it */
  function exec(id, q) {
    var G = K.published(W.kb.id), g = G.G, kw = keys(q), r = { cites: [], steps: [], vals: {}, html: '' }, node = function (nid) { return g.nodes.filter(function (n) { return n.id === nid; })[0]; };
    var nm = function (n) { return '<b>' + W.esc(n.name) + '</b>'; }, tl = function (t) { return K.ONT.types[t] ? K.ONT.types[t].label : t; }, rl = function (t) { return K.ONT.rels[t] ? K.ONT.rels[t].label : t; };
    var docsOn = W.docs().filter(function (d) { return d.eff !== 'off'; }).length || Object.keys(K.DOCN).length;
    r.steps.push({ t: 'Phân tích đầu vào', ms: ms(8, 20), d: 'Chuẩn hóa tiếng Việt (bỏ dấu, tách từ), bỏ từ hỏi. Từ khóa: ' + (kw.length ? kw.map(function (w) { return '<code>' + W.esc(w) + '</code>'; }).join(' ') : '<i>không có</i>') + '.' });
    if (id === 'generate' || id === 'hybrid') {
      var body = id === 'generate' ? { query: q, top_k: STATE.k, with_citations: true } : { query: q, top_k: STATE.k, alpha: 0.5, filters: { effective_only: true } };
      r.req = body; r.api = call(id, { body: JSON.stringify(body), vals: {} });
      var hits = K.search(q, STATE.k).filter(function (h) { return h.score > 0.36; });
      r.steps.push({ t: 'Tìm theo từ khóa (BM25)', ms: ms(18, 40), d: 'Quét ' + K.CHUNKS.length + ' chunk của ' + docsOn + ' tài liệu đang có hiệu lực; ' + K.CHUNKS.filter(function (c) { var t = keys(c.heading + ' ' + c.text); return kw.some(function (w) { return t.indexOf(w) !== -1; }); }).length + ' chunk chứa ít nhất một từ khóa.' });
      r.steps.push({ t: 'Tìm theo ngữ nghĩa (vector)', ms: ms(30, 70), d: 'So khớp embedding câu hỏi với embedding chunk (cosine), lấy top ' + STATE.k + '.' });
      r.steps.push({ t: 'Kết hợp điểm và lọc', ms: ms(4, 12), warn: !hits.length, d: 'Điểm = 0,5 × BM25 + 0,5 × vector; bỏ tài liệu hết hiệu lực / đã bị thay thế. ' + (hits.length ? 'Giữ ' + hits.length + ' chunk, cao nhất ' + hits[0].score.toFixed(2) + '.' : 'Không chunk nào đạt ngưỡng 0,36.') });
      if (!hits.length) { r.html = '<p class="xp-none">Không tìm thấy nội dung khớp trong tài liệu của KB. Thử từ khóa khác hoặc một câu hỏi cụ thể hơn.</p>'; return r; }
      if (id === 'hybrid') {
        r.html = '<ol class="xp-hits">' + hits.map(function (h) { return '<li><div class="xp-hitt"><b>' + W.esc(h.chunk.heading) + '</b>' + cite(r, h.chunk) + '<span class="grow"></span><span class="chip chip-neutral tnum" title="BM25 ' + h.bm25 + ' · vector ' + h.vector + '">điểm ' + h.score.toFixed(2) + '</span></div><p>' + W.esc(h.chunk.text) + '</p></li>'; }).join('') + '</ol>';
        return r;
      }
      var ents = match(q, g).slice(0, 2), rels = [];
      ents.forEach(function (x) { g.edges.forEach(function (e) { if ((e.from === x.n.id || e.to === x.n.id) && rels.indexOf(e) === -1) rels.push(e); }); });
      r.steps.push({ t: 'Mở rộng ngữ cảnh bằng Knowledge Graph', ms: ms(12, 30), d: ents.length ? 'Khớp ' + ents.map(function (x) { return nm(x.n); }).join(', ') + '; thêm ' + rels.length + ' quan hệ (' + rels.slice(0, 3).map(function (e) { return W.esc(node(e.from).name + ' —' + rl(e.type) + '→ ' + node(e.to).name); }).join('; ') + (rels.length > 3 ? '…' : '') + ') vào ngữ cảnh.' : 'Không khớp entity nào; chỉ dùng chunk.' });
      var top = hits.slice(0, 3), seen = [], ans = top.map(function (h) {
        /* the sentence of the chunk that shares most keywords with the question */
        var ss = h.chunk.text.split(/(?:\.|;)\s+/).filter(function (x) { return x.split(' ').length > 4; }), sc = function (x) { var t = keys(x); return kw.filter(function (w) { return t.indexOf(w) !== -1; }).length; };
        var b = ss.sort(function (x, y) { return sc(y) - sc(x); })[0] || h.chunk.text; b = b.replace(/\.$/, '');
        if (seen.indexOf(b) !== -1 || (!sc(b) && seen.length)) return ''; seen.push(b); return W.esc(b) + ' ' + cite(r, h.chunk);
      }).filter(Boolean).join('. ') + '.';
      var used = rels.slice(0, 2).map(function (e) { var c = evChunks(e)[0]; return W.esc(node(e.from).name) + ' <i>' + W.esc(rl(e.type)) + '</i> ' + W.esc(node(e.to).name) + (e.props && e.props.dieu_kien ? ' (' + W.esc(e.props.dieu_kien) + ')' : '') + (c ? ' ' + cite(r, c) : ''); });
      r.steps.push({ t: 'Sinh câu trả lời', ms: ms(600, 1100), d: 'LLM trả lời chỉ dựa trên ' + top.length + ' chunk' + (used.length ? ' và ' + used.length + ' quan hệ' : '') + ' ở trên; không đủ căn cứ thì nói không biết. ' + (r.api.body.usage ? r.api.body.usage.input_tokens + ' token vào · ' + r.api.body.usage.output_tokens + ' token ra.' : '') });
      r.steps.push({ t: 'Gắn trích dẫn', ms: ms(5, 15), d: 'Mỗi ý trong câu trả lời gắn với chunk nguồn: ' + r.cites.length + ' trích dẫn tới ' + r.cites.map(function (c) { return c.doc; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).length + ' tài liệu.' });
      r.html = '<div class="xp-answer"><p>Theo tài liệu của KB: ' + ans + '</p>' + (used.length ? '<p class="text-sm"><span class="muted">Liên quan trong Knowledge Graph:</span> ' + used.join('; ') + '.</p>' : '') + '</div>';
      return r;
    }
    var cand = match(q, g), best = cand[0] && cand[0].n;
    r.steps.push({ t: 'Khớp khái niệm trong Knowledge Graph', ms: ms(10, 25), warn: !best, d: best ? 'So tên ' + g.nodes.length + ' entity của Published Graph ' + G.ver + '. Khớp nhất: ' + nm(best) + ' (' + W.esc(tl(best.type)) + ')' + (cand.length > 1 ? '; khác: ' + cand.slice(1, 4).map(function (x) { return W.esc(x.n.name); }).join(', ') : '') + '.' : 'Không entity nào khớp từ khóa.' });
    if (!best && id !== 'rel') {
      r.req = { keyword: q }; r.api = call('entity', { vals: { entity_id: '' } });
      r.html = '<p class="xp-none">Không tìm thấy khái niệm khớp "' + W.esc(q) + '" trong Knowledge Graph. Thử một trong các khái niệm: ' + g.nodes.slice(0, 6).map(function (n) { return '<button type="button" class="kd-linkbtn" data-xp-sample="' + W.esc(n.name) + '">' + W.esc(n.name) + '</button>'; }).join(', ') + '.</p>';
      return r;
    }
    if (id === 'entity') {
      r.vals = { entity_id: best.id, include_evidence: 'true' }; r.req = { path: path(API.entity, r.vals), query: { include_evidence: true } }; r.api = call('entity', { vals: r.vals });
      var rs = g.edges.filter(function (e) { return e.from === best.id || e.to === best.id; }), ev = evChunks(best);
      r.steps.push({ t: 'Lấy thuộc tính và quan hệ', ms: ms(8, 20), d: Object.keys(best.props || {}).length + ' thuộc tính, ' + rs.length + ' quan hệ (' + rs.filter(function (e) { return e.from === best.id; }).length + ' đi, ' + rs.filter(function (e) { return e.to === best.id; }).length + ' đến).' });
      r.steps.push({ t: 'Lấy bằng chứng nguồn', ms: ms(6, 16), d: ev.length + ' chunk nguồn mà entity được trích xuất từ đó.' });
      var cs = ev.map(function (c) { return cite(r, c); }).join(' ');
      r.html = '<div class="xp-ent"><div class="xp-enth"><span class="chip chip-info">' + W.esc(tl(best.type)) + '</span><b class="xp-entn">' + W.esc(best.name) + '</b>' + cs + '</div>' +
        (Object.keys(best.props || {}).length ? '<dl class="kv-kv">' + Object.keys(best.props).map(function (k) { return '<dt>' + W.esc(k) + '</dt><dd>' + W.esc(best.props[k]) + '</dd>'; }).join('') + '</dl>' : '') +
        (rs.length ? '<h4 class="xp-sub">Quan hệ (' + rs.length + ')</h4><ul class="xp-rels">' + rs.map(function (e) { var c = evChunks(e)[0]; return '<li>' + (e.from === best.id ? nm(best) + ' <span class="xp-rl">' + W.esc(rl(e.type)) + ' →</span> ' + W.esc(node(e.to).name) : W.esc(node(e.from).name) + ' <span class="xp-rl">' + W.esc(rl(e.type)) + ' →</span> ' + nm(best)) + (c ? ' ' + cite(r, c) : '') + '</li>'; }).join('') + '</ul>' : '') + '</div>';
      return r;
    }
    if (id === 'explore') {
      var b2 = { start_entity_id: best.id, relationship_types: [], direction: 'both', depth: 2, limit: 20 };
      r.req = b2; r.api = call('explore', { body: JSON.stringify(b2), vals: {} });
      var res = r.api.body, h1 = res.nodes.filter(function (n) { return n.hops === 1; }), h2 = res.nodes.filter(function (n) { return n.hops === 2; });
      r.steps.push({ t: 'Duyệt bước 1', ms: ms(8, 18), d: h1.length + ' khái niệm nối trực tiếp với ' + nm(best) + '.' });
      r.steps.push({ t: 'Duyệt bước 2', ms: ms(10, 24), d: h2.length + ' khái niệm cách 2 bước; tổng ' + res.edges.length + ' quan hệ, giới hạn 20 node.' });
      var line = function (n) { var e = res.edges.filter(function (x) { return (x.from === n.id || x.to === n.id) && (res.nodes.filter(function (y) { return y.id === (x.from === n.id ? x.to : x.from); })[0] || {}).hops === n.hops - 1; })[0], full = e && g.edges.filter(function (x) { return x.id === e.id; })[0], c = full && evChunks(full)[0];
        return '<li><span class="chip chip-neutral">' + W.esc(n.type_label) + '</span> <b>' + W.esc(n.name) + '</b>' + (e ? ' <span class="muted text-sm">qua "' + W.esc(rl(e.type)) + '"</span>' : '') + (c ? ' ' + cite(r, c) : '') + '</li>'; };
      r.html = '<div class="xp-ent"><div class="xp-enth"><span class="muted text-sm">Bắt đầu từ</span><b class="xp-entn">' + W.esc(best.name) + '</b></div><h4 class="xp-sub">Bước 1 (' + h1.length + ')</h4><ul class="xp-rels">' + h1.map(line).join('') + '</ul>' + (h2.length ? '<h4 class="xp-sub">Bước 2 (' + h2.length + ')</h4><ul class="xp-rels">' + h2.map(line).join('') + '</ul>' : '') + '</div>';
      return r;
    }
    /* rel: relationships whose type label or end entities match the keyword */
    var ids = cand.slice(0, 3).map(function (x) { return x.n.id; }), es = g.edges.filter(function (e) { var lt = keys(rl(e.type)); return ids.indexOf(e.from) !== -1 || ids.indexOf(e.to) !== -1 || kw.some(function (w) { return lt.indexOf(w) !== -1; }); }).slice(0, 8);
    r.steps.push({ t: 'Lọc quan hệ', ms: ms(6, 14), warn: !es.length, d: es.length + ' quan hệ có loại hoặc đầu mút khớp từ khóa.' });
    if (!es.length) { r.req = { keyword: q }; r.api = call('rel', { vals: { relationship_id: '' } }); r.html = '<p class="xp-none">Không có quan hệ khớp "' + W.esc(q) + '".</p>'; return r; }
    r.vals = { relationship_id: es[0].id }; r.req = { path: path(API.rel, r.vals) }; r.api = call('rel', { vals: r.vals });
    r.steps.push({ t: 'Lấy bằng chứng', ms: ms(6, 16), d: 'Mỗi quan hệ kèm chunk nguồn mà hệ thống đã trích xuất quan hệ đó.' });
    r.html = '<ul class="xp-rels xp-relx">' + es.map(function (e) { var c = evChunks(e)[0]; return '<li><div>' + W.esc(node(e.from).name) + ' <span class="xp-rl">' + W.esc(rl(e.type)) + ' →</span> ' + W.esc(node(e.to).name) + (c ? ' ' + cite(r, c) : '') + '</div>' + (e.props && Object.keys(e.props).length ? '<div class="muted text-xs">' + Object.keys(e.props).map(function (k) { return W.esc(k + ': ' + e.props[k]); }).join(' · ') + '</div>' : '') + '</li>'; }).join('') + '</ul>';
    return r;
  }
  function run(b) {
    var q = STATE.q.trim(), m = b.querySelector('[data-xp-main]');
    if (!q) { var i = m.querySelector('[data-xp-q]'); i.focus(); i.setAttribute('aria-invalid', 'true'); return; }
    if (P.isEmpty(W.kb)) { m.querySelector('[data-xp-out]').innerHTML = '<p class="xp-none">Knowledge Base chưa có tri thức đã publish. Tải tài liệu lên và Publish ở Quality › Knowledge Correction trước.</p>'; return; }
    var btn = m.querySelector('[data-xp-run]'); btn.disabled = true;
    m.querySelector('[data-xp-out]').innerHTML = '<div class="xp-empty muted">Đang xử lý…</div>';
    setTimeout(function () {
      var r = exec(cur, q); r.q = q; r.ms = r.steps.reduce(function (s, x) { return s + x.ms; }, 0); STATE.res[cur] = r; main(b);
    }, 350);
  }
  function err(code, text, msg, extra) { var b = { error: { code: text.toUpperCase().replace(/ /g, '_'), message: msg } }; if (extra) b.error.details = extra; return { code: code, text: text, body: b }; }

  /* mock server: the selected KB, its published graph, effective documents only */
  function call(id, s) {
    if (P.isEmpty(W.kb)) return err(409, 'Conflict', 'Knowledge Base chưa có tri thức đã publish. Tải tài liệu lên và Publish ở Quality › Knowledge Correction trước.');
    var body = null, G = K.published(W.kb.id), g = G.G;
    if (API[id].body) { try { body = JSON.parse(s.body); } catch (e) { return err(400, 'Bad Request', 'Request body không phải JSON hợp lệ: ' + e.message); } }
    var node = function (nid) { return g.nodes.filter(function (n) { return n.id === nid; })[0]; };
    var evid = function (x) { return (x.evc || x.ev || []).map(function (c) { var ch = K.chunk(c); return ch ? { chunk_id: c, document_id: ch.doc, document: K.DOCN[ch.doc], heading: ch.heading, page: ch.page } : { document_id: c, document: K.DOCN[c] || c }; }); };
    var ent = function (n) { return { id: n.id, type: n.type, type_label: K.ONT.types[n.type] ? K.ONT.types[n.type].label : n.type, name: n.name, properties: n.props, layer: 'SEMANTIC' }; };
    if (id === 'hybrid' || id === 'generate') {
      if (!body.query || typeof body.query !== 'string') return err(422, 'Unprocessable Entity', 'Thiếu trường bắt buộc "query".', [{ field: 'query', issue: 'required' }]);
      var k = body.top_k == null ? 5 : body.top_k;
      if (!(k >= 1 && k <= 20)) return err(422, 'Unprocessable Entity', '"top_k" phải trong khoảng 1–20.', [{ field: 'top_k', issue: 'out_of_range' }]);
      var hits = K.search(body.query, k);
      if (id === 'hybrid') return { code: 200, text: 'OK', body: { kb_id: W.kb.id, graph_version: G.ver, query: body.query, results: hits.map(function (h, i) { return { rank: i + 1, chunk_id: h.chunk.id, document_id: h.chunk.doc, document: K.DOCN[h.chunk.doc], heading: h.chunk.heading, page: h.chunk.page, score: h.score, bm25: h.bm25, vector: h.vector, text: h.chunk.text }; }) } };
      var top = hits.slice(0, 2), ans = top.map(function (h, i) { return h.chunk.text.split('. ')[0].replace(/\.$/, '') + ' [' + (i + 1) + ']'; }).join('. ') + '.';
      return { code: 200, text: 'OK', body: { kb_id: W.kb.id, query: body.query, answer: 'Theo ' + K.DOCN[top[0].chunk.doc] + ': ' + ans, citations: body.with_citations === false ? undefined : top.map(function (h, i) { return { ref: i + 1, chunk_id: h.chunk.id, document: K.DOCN[h.chunk.doc], heading: h.chunk.heading, page: h.chunk.page }; }), retrieved: hits.map(function (h) { return h.chunk.id; }), usage: { input_tokens: 1180 + hits.length * 96, output_tokens: 74 } } };
    }
    if (id === 'entity') {
      var n = node((s.vals.entity_id || '').trim()); if (!s.vals.entity_id) return err(422, 'Unprocessable Entity', 'Thiếu path parameter "entity_id".');
      if (!n) return err(404, 'Not Found', 'Không có entity "' + s.vals.entity_id + '" trong Published Graph ' + G.ver + '.');
      var rels = g.edges.filter(function (e) { return e.from === n.id || e.to === n.id; });
      var o = ent(n); o.relationships = rels.map(function (e) { return { id: e.id, type: e.type, direction: e.from === n.id ? 'out' : 'in', other: node(e.from === n.id ? e.to : e.from).name }; });
      if (s.vals.include_evidence !== 'false') o.evidence = evid(n);
      o.graph_version = G.ver; return { code: 200, text: 'OK', body: o };
    }
    if (id === 'rel') {
      var e = g.edges.filter(function (x) { return x.id === (s.vals.relationship_id || '').trim(); })[0];
      if (!e) return err(404, 'Not Found', 'Không có relationship "' + (s.vals.relationship_id || '') + '" trong Published Graph ' + G.ver + '.');
      return { code: 200, text: 'OK', body: { id: e.id, type: e.type, label: K.ONT.rels[e.type] ? K.ONT.rels[e.type].label : e.type, source: ent(node(e.from)), target: ent(node(e.to)), properties: e.props, evidence: evid(e), graph_version: G.ver } };
    }
    if (id === 'explore') {
      var start = node(body.start_entity_id || ''); if (!start) return err(404, 'Not Found', 'Không có entity bắt đầu "' + (body.start_entity_id || '') + '".');
      var depth = Math.max(1, Math.min(3, body.depth || 2)), types = body.relationship_types || [], dir = body.direction || 'both', seen = {}, front = [start.id], E = [];
      seen[start.id] = 0;
      for (var d = 1; d <= depth; d++) {
        var nx = [];
        g.edges.forEach(function (x) {
          if (types.length && types.indexOf(x.type) === -1) return;
          front.forEach(function (f) {
            var to = (dir !== 'in' && x.from === f) ? x.to : (dir !== 'out' && x.to === f) ? x.from : null;
            if (!to) return; if (E.indexOf(x) === -1) E.push(x); if (seen[to] === undefined) { seen[to] = d; nx.push(to); }
          });
        });
        front = nx;
      }
      var ids = Object.keys(seen).slice(0, body.limit || 20);
      return { code: 200, text: 'OK', body: { start: ent(start), depth: depth, nodes: ids.map(function (i) { var o = ent(node(i)); o.hops = seen[i]; return o; }), edges: E.filter(function (x) { return ids.indexOf(x.from) !== -1 && ids.indexOf(x.to) !== -1; }).map(function (x) { return { id: x.id, type: x.type, from: x.from, to: x.to }; }), graph_version: G.ver } };
    }
  }
  function body() {
    var b = pane.querySelector('[data-xv-body]'), q = encodeURIComponent(W.kb.id);
    b.className = 'qh-body is-' + sub;
    if (sub === 'graph') {
      if (P.isEmpty(W.kb)) { b.innerHTML = '<section class="card empty"><h2 class="empty-title">Chưa có Published Graph</h2><p class="empty-body">Graph được publish từ Quality › Knowledge Correction sau khi tài liệu đã xử lý.</p></section>'; return; }
      b.innerHTML = '<iframe class="ws-frame qh-frame" title="Published Graph" src="kb-graph.html?embed=1&kb=' + q + (W.qs.get('sel') ? '&sel=' + encodeURIComponent(W.qs.get('sel')) : '') + '"></iframe>';
      return;
    }
    playground(b);
  }
  function render() { pane.innerHTML = nav() + '<div data-xv-body></div>'; body(); }

  window.KBWS.explorer = function (p) {
    W = window.KBWS; pane = p;
    sub = W.qs.get('ev') || 'api';
    if (!SUB.some(function (s) { return s[0] === sub; })) sub = 'api';
    if (W.qs.get('api') && API[W.qs.get('api')]) cur = W.qs.get('api');
    pane.classList.add('qh-pane');
    render();
    pane.addEventListener('click', function (e) {
      var b = e.target.closest('[data-xv]');
      if (b) { sub = b.getAttribute('data-xv'); try { history.replaceState(null, '', 'kb-workspace.html?kb=' + encodeURIComponent(W.kb.id) + '&tab=explorer&ev=' + sub); } catch (x) {} render(); return; }
      var body = pane.querySelector('[data-xv-body]');
      if ((b = e.target.closest('[data-api]'))) { cur = b.getAttribute('data-api'); pane.querySelectorAll('[data-api]').forEach(function (x) { x.toggleAttribute('aria-current', x === b); }); main(body); return; }
      if ((b = e.target.closest('[data-xp-sample]'))) { STATE.q = b.getAttribute('data-xp-sample'); main(body); return run(body); }
      if (e.target.closest('[data-xp-curl]')) {
        var a = API[cur], r = STATE.res[cur], c = 'curl -X ' + a.m + ' "https://ecp.msb.local' + path(a, r && r.vals) + '" -H "Authorization: Bearer $ECP_TOKEN"' + (a.body ? " -H 'Content-Type: application/json' -d '" + JSON.stringify(r ? r.req : a.body) + "'" : '');
        try { navigator.clipboard.writeText(c).catch(function () {}); } catch (x) {}
        W.toast('Đã sao chép lệnh cURL.');
      }
    });
    pane.addEventListener('submit', function (e) { if (e.target.closest('[data-xp-form]')) { e.preventDefault(); run(pane.querySelector('[data-xv-body]')); } });
    pane.addEventListener('input', function (e) { if (e.target.hasAttribute('data-xp-q')) { STATE.q = e.target.value; e.target.removeAttribute('aria-invalid'); } });
    pane.addEventListener('change', function (e) { if (e.target.hasAttribute('data-xp-k')) STATE.k = +e.target.value; });
  };
})();
