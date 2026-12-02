/* KB workspace (v3) · tab Explorer.
   ?ev=api (default) API Playground: a catalog of the KB's APIs (Retrieve, Graph), each with method, endpoint, parameters,
     a JSON body editor, Run and the response / error. Runs against the selected KB and its PUBLISHED graph (ECP_V3KG). No history.
   ?ev=graph Published Graph: kb-graph.html read-only (zoom, pan, search, filter, Lexical / Semantic layers); edits go to Quality.
   ?ev=agents Agent Access: the AI Agents allowed to call Retrieve on this KB (kb-agents.js). */
(function () {
  var W, pane, sub, cur = 'hybrid', K = window.ECP_V3KG, P = window.ECP_KB;
  var SUB = [['api', 'API Playground'], ['graph', 'Published Graph'], ['agents', 'Agent Access']];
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
  var STATE = {};   /* per API: body text, param values, last response */

  function st(id) { var a = API[id]; return STATE[id] || (STATE[id] = { body: a.body ? JSON.stringify(a.body, null, 2) : '', vals: JSON.parse(JSON.stringify(a.vals || {})), res: null }); }
  function path(a, s) { return a.path.replace('{kb_id}', W.kb.id).replace(/\{(\w+)\}/g, function (m, k) { return s.vals[k] || m; }); }
  function json(o) { return W.esc(JSON.stringify(o, null, 2)); }
  function nav() {
    return '<nav class="qh-nav" role="tablist" aria-label="Explorer">' + SUB.map(function (s) { return '<button type="button" role="tab" data-xv="' + s[0] + '" aria-selected="' + (s[0] === sub) + '">' + s[1] + '</button>'; }).join('') + '</nav>';
  }

  /* ---------- API Playground ---------- */
  function playground(b) {
    var groups = {}; Object.keys(API).forEach(function (k) { (groups[API[k].g] = groups[API[k].g] || []).push(k); });
    b.innerHTML = '<div class="xp"><aside class="card xp-cat"><div class="xp-ch"><b>API catalog</b><span class="muted text-xs">KB: ' + W.esc(W.kb.name) + '</span></div>' +
      Object.keys(groups).map(function (g) {
        return '<div class="xp-grp"><span class="xp-gl">' + g + '</span><ul>' + groups[g].map(function (k) { var a = API[k]; return '<li><button type="button" data-api="' + k + '"' + (k === cur ? ' aria-current="true"' : '') + '><span class="xp-m is-' + a.m.toLowerCase() + '">' + a.m + '</span>' + a.name + '</button></li>'; }).join('') + '</ul></div>';
      }).join('') + '<p class="muted text-xs xp-cnote">Gọi trên Published Graph ' + K.published(W.kb.id).ver + ' và tài liệu đang có hiệu lực. Không lưu lịch sử chạy.</p></aside><section class="card xp-main" data-xp-main></section></div>';
    main(b);
  }
  function main(b) {
    var a = API[cur], s = st(cur), m = b.querySelector('[data-xp-main]');
    m.innerHTML = '<div class="xp-head"><div><h2>' + a.name + '</h2><p class="muted">' + a.desc + '</p></div></div>' +
      '<div class="xp-ep"><span class="xp-m is-' + a.m.toLowerCase() + '">' + a.m + '</span><code data-xp-url>' + W.esc(path(a, s)) + '</code><button type="button" class="btn btn-ghost btn-sm" data-xp-curl>Sao chép cURL</button><button type="button" class="btn btn-primary" data-xp-run><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>Run</button></div>' +
      '<div class="xp-cols"><div><h3 class="xp-h">Parameters</h3><table class="table xp-params"><thead><tr><th>Tên</th><th>Vị trí</th><th>Kiểu</th><th>Giá trị</th></tr></thead><tbody>' +
        a.params.map(function (p) { return '<tr><td><span class="mono">' + p[0] + '</span>' + (p[3] ? ' <span class="xp-req" title="Bắt buộc">*</span>' : '') + '<div class="muted text-xs">' + W.esc(p[4]) + '</div></td><td>' + p[1] + '</td><td class="mono text-sm">' + p[2] + '</td><td>' + (p[0] === 'kb_id' ? '<span class="mono text-sm">' + W.esc(W.kb.id) + '</span>' : '<input class="input input-sm mono" data-xp-p="' + p[0] + '" value="' + W.esc(s.vals[p[0]] || '') + '" aria-label="' + p[0] + '">') + '</td></tr>'; }).join('') + '</tbody></table>' +
        (a.body ? '<h3 class="xp-h">Request body <span class="muted text-xs">application/json</span><button type="button" class="kd-linkbtn" data-xp-reset>Khôi phục mẫu</button></h3><textarea class="textarea mono xp-body" data-xp-body spellcheck="false" aria-label="Request body">' + W.esc(s.body) + '</textarea>' +
          '<details class="xp-bdoc"><summary>Mô tả trường</summary><table class="table kd-mini"><tbody>' + a.bodyDoc.map(function (r) { return '<tr><td class="mono">' + r[0] + (r[2] ? ' *' : '') + '</td><td class="mono text-sm">' + r[1] + '</td><td class="text-sm">' + W.esc(r[3]) + '</td></tr>'; }).join('') + '</tbody></table></details>' : '') +
      '</div><div><h3 class="xp-h">Response <span data-xp-st></span></h3><pre class="xp-res" data-xp-res>' + (s.res ? json(s.res.body) : '<span class="muted">Bấm Run để gọi API.</span>') + '</pre></div></div>';
    if (s.res) status(m, s.res);
  }
  function status(m, r) { m.querySelector('[data-xp-st]').innerHTML = '<span class="chip ' + (r.code < 300 ? 'chip-success' : 'chip-error') + ' mono">' + r.code + ' ' + r.text + '</span> <span class="muted text-xs tnum">' + r.ms + ' ms</span>'; }
  function err(code, text, msg, extra) { var b = { error: { code: text.toUpperCase().replace(/ /g, '_'), message: msg } }; if (extra) b.error.details = extra; return { code: code, text: text, body: b }; }

  /* mock server: the selected KB, its published graph, effective documents only */
  function call(id, s) {
    if (P.isEmpty(W.kb)) return err(409, 'Conflict', 'Knowledge Base chưa có tri thức đã publish. Tải tài liệu lên và Publish Candidate Graph ở Quality trước.');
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
  function run(b) {
    var s = st(cur), m = b.querySelector('[data-xp-main]'), btn = m.querySelector('[data-xp-run]'), t0 = performance.now();
    btn.disabled = true; m.querySelector('[data-xp-res]').innerHTML = '<span class="muted">Đang gọi…</span>';
    setTimeout(function () {
      var r = call(cur, s); r.ms = Math.round(performance.now() - t0 + 40 + Math.random() * 90); s.res = r; btn.disabled = false;
      m.querySelector('[data-xp-res]').innerHTML = json(r.body); status(m, r);
    }, 350);
  }

  function body() {
    var b = pane.querySelector('[data-xv-body]'), q = encodeURIComponent(W.kb.id);
    b.className = 'qh-body is-' + sub;
    if (sub === 'graph') {
      if (P.isEmpty(W.kb)) { b.innerHTML = '<section class="card empty"><h2 class="empty-title">Chưa có Published Graph</h2><p class="empty-body">Graph được publish từ Quality › Candidate Graph sau khi tài liệu đã xử lý.</p></section>'; return; }
      b.innerHTML = '<iframe class="ws-frame qh-frame" title="Published Graph" src="kb-graph.html?embed=1&kb=' + q + (W.qs.get('sel') ? '&sel=' + encodeURIComponent(W.qs.get('sel')) : '') + '"></iframe>';
      return;
    }
    if (sub === 'agents') { b.innerHTML = '<div class="xp-agents"></div>'; W.agentAccess(b.firstChild); return; }
    playground(b);
  }
  function render() { pane.innerHTML = nav() + '<div data-xv-body></div>'; body(); }

  window.KBWS.explorer = function (p) {
    W = window.KBWS; pane = p;
    var o = W.qs.get('tab');
    sub = W.qs.get('ev') || (o === 'ontology' ? 'graph' : o === 'settings' ? 'agents' : 'api');
    if (!SUB.some(function (s) { return s[0] === sub; })) sub = 'api';
    if (W.qs.get('api') && API[W.qs.get('api')]) cur = W.qs.get('api');
    pane.classList.add('qh-pane');
    render();
    pane.addEventListener('click', function (e) {
      var b = e.target.closest('[data-xv]');
      if (b) { sub = b.getAttribute('data-xv'); try { history.replaceState(null, '', 'kb-workspace.html?kb=' + encodeURIComponent(W.kb.id) + '&tab=explorer&ev=' + sub); } catch (x) {} render(); return; }
      var body = pane.querySelector('[data-xv-body]');
      if ((b = e.target.closest('[data-api]'))) { cur = b.getAttribute('data-api'); pane.querySelectorAll('[data-api]').forEach(function (x) { x.toggleAttribute('aria-current', x === b); }); main(body); return; }
      if (e.target.closest('[data-xp-run]')) return run(body);
      if (e.target.closest('[data-xp-reset]')) { st(cur).body = JSON.stringify(API[cur].body, null, 2); main(body); return; }
      if (e.target.closest('[data-xp-curl]')) {
        var a = API[cur], s = st(cur), c = 'curl -X ' + a.m + ' "https://ecp.msb.local' + path(a, s) + (s.vals.include_evidence ? '?include_evidence=' + s.vals.include_evidence : '') + '" -H "Authorization: Bearer $ECP_TOKEN"' + (a.body ? " -H 'Content-Type: application/json' -d '" + s.body.replace(/\s+/g, ' ') + "'" : '');
        try { navigator.clipboard.writeText(c).catch(function () {}); } catch (x) {}
        W.toast('Đã sao chép lệnh cURL.');
      }
    });
    pane.addEventListener('input', function (e) {
      var s = st(cur), t = e.target;
      if (t.hasAttribute('data-xp-body')) s.body = t.value;
      if (t.hasAttribute('data-xp-p')) { s.vals[t.getAttribute('data-xp-p')] = t.value; var u = pane.querySelector('[data-xp-url]'); if (u) u.textContent = path(API[cur], s); }
    });
  };
})();
