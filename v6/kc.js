/* Level 2 · Quality › Knowledge Correction: Instance (triples + graph preview) and Ontology (types + graph preview), per graph layer.
   Lexical layer = document structure built by the system; Semantic layer = built from the ontology.
   Edits are saved, re-run as a job, then confirmed to publish a new version (D.KG holds the state per layer). */
(function () {
  var D = window.ECP, U = window.UI, I = U.I, esc = U.esc, L = window.L2U;
  var LAYERS = { lex: 'Lexical', sem: 'Semantic' };
  /* Lexical layer is built by the system and read-only; only cross-document links between documents can be edited */
  var XDOC = { replaces: 1, amends: 1, based_on: 1, supplements: 1 };
  function canE(l, ed, e) { return ed && (l !== 'lex' || !!(e && XDOC[e.r])); }
  var ODT = ['Text', 'Number', 'Date', 'Boolean', 'Enum', 'List', 'Vector'];
  var KS = ['k1', 'k2', 'k3', 'k4', 'k6', 'k5'];
  var KC = { layer: 'lex', q: '', doc: '', sel: null, oq: '', osec: 'ent', osel: null };
  window.KCMODE = 'inst';
  window.KCDOC = function (id, layer) { window.KCMODE = 'inst'; KC.layer = layer || 'sem'; KC.doc = id; KC.sel = null; KC.q = ''; };
  window.KCNODE = function (id) { window.KCMODE = 'inst'; KC.layer = 'sem'; KC.doc = ''; KC.q = ''; KC.sel = { t: 'n', id: id }; };

  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd'); }
  function opts(list, cur) { return list.map(function (x) { var v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); }
  function G(l) { return l === 'lex' ? { nodes: D.LNODES, edges: D.LEDGES, ont: D.LONT } : { nodes: D.NODES, edges: D.EDGES, ont: D.ONT }; }
  /* type of a node: lexical nodes store the type name, semantic nodes a key of D.TYPES */
  function tn(l, n) { return l === 'lex' ? n.type : (D.TYPES[n.type] || { label: n.type }).label; }
  function tk(l, name) {
    if (l === 'lex') return (D.LTYPES[name] || { k: 'k5' }).k;
    for (var key in D.TYPES) if (D.TYPES[key].label === name) return D.TYPES[key].k;
    return 'k5';
  }
  function tkey(name) { for (var key in D.TYPES) if (D.TYPES[key].label === name) return key; var nk = 't' + Object.keys(D.TYPES).length; D.TYPES[nk] = { label: name, k: KS[Object.keys(D.TYPES).length % KS.length] }; return nk; }
  function byId(l, id) { return G(l).nodes.filter(function (n) { return n.id === id; })[0]; }
  function ent(l, name) { return G(l).ont.ents.filter(function (t) { return t.n === name; })[0]; }
  function rel(l, name) { return G(l).ont.rels.filter(function (t) { return t.n === name; })[0]; }
  /* attributes of a type, own and inherited */
  function attrs(l, name, seen) {
    var t = ent(l, name); if (!t) return [];
    seen = seen || {}; if (seen[name]) return []; seen[name] = 1;
    var out = []; (t.parents || []).forEach(function (p) { attrs(l, p, seen).forEach(function (a) { out.push([a[0], a[1], a[2] || p]); }); });
    return out.concat(t.props.map(function (a) { return [a[0], a[1], '']; }));
  }
  function missing(l, n) { return attrs(l, tn(l, n)).filter(function (a) { return !(n.a && n.a[a[0]]); }).map(function (a) { return a[0]; }); }
  function allowed(l, s, r, o) { return G(l).ont.triples.some(function (t) { return t[0] === tn(l, s) && t[1] === r && t[2] === tn(l, o); }); }

  /* ----- AI Issues: empty attributes of semantic instances ----- */
  window.KCISSUES = function () {
    for (var i = D.ISSUES.length - 1; i >= 0; i--) if (D.ISSUES[i].auto) D.ISSUES.splice(i, 1);
    D.NODES.forEach(function (n) {
      var m = missing('sem', n); if (!m.length) return;
      D.ISSUES.push({ id: 'ISS-A' + n.id.replace(/\D/g, ''), auto: true, node: n.id, sev: 'medium', type: 'Missing attribute', t: 'Empty attribute' + (m.length > 1 ? 's' : '') + ' on "' + n.n + '"', doc: n.doc, ch: n.ch, d: 'Entity Type "' + tn('sem', n) + '" defines ' + m.join(', ') + ', but ' + (m.length > 1 ? 'they have' : 'it has') + ' no value on this instance.', fix: 'Fill the value in Knowledge Correction › Instance, or add it to the source document and re-run the semantic graph.' });
    });
  };
  /* the semantic graph job fills attributes newly defined in the ontology (sample: about half get a value) */
  var SAMPLE = { Text: 'Theo văn bản gốc', Number: '1', Date: '2026-07-01', Boolean: 'Có', Enum: 'Mặc định', List: 'A, B', Vector: '[1024 floats]' };
  window.KCFILL = function () {
    D.NODES.forEach(function (n, i) { n.a = n.a || {}; attrs('sem', tn('sem', n)).forEach(function (a, j) { if (!(a[0] in n.a)) n.a[a[0]] = (i + j) % 2 ? SAMPLE[a[1]] || 'x' : ''; }); });
    window.KCISSUES();
  };
  /* the index job builds the lexical graph of a newly confirmed document: Document > Sections > Chunks, plus a cross-document link */
  window.KCLEX = function (d) {
    if (D.LNODES.some(function (n) { return n.doc === d.id && n.type === 'Document' && n.ch === ''; })) return;
    var y0 = Math.max.apply(null, D.LNODES.map(function (n) { return n.y; })) + 80, id = 'X' + d.id, nc = Math.min(3, d.chunks || 3);
    D.LNODES.push({ id: id, n: d.name, type: 'Document', doc: d.id, ch: '', x: 300, y: y0 + 40, a: { doc_id: 'DOC-' + String(1000 + parseInt(d.id.slice(1), 10)).padStart(5, '0'), doc_no: '', title: d.name, type: d.type === 'PDF' ? 'Quy định' : d.type, effective_date: '', expiry_date: '', version: d.ver.replace(' draft', ''), status: 'Hiệu lực' } });
    D.LEDGES.push({ id: 'x' + d.id + 'b', s: id, r: 'based_on', o: 'L1', doc: d.id, ch: '' });
    for (var i = 0; i < nc; i++) {
      D.LNODES.push({ id: id + 'S' + i, n: 'Điều ' + (i + 1), type: 'Section', doc: d.id, ch: 'CH-00' + (i + 1), x: 530, y: y0 + i * 64, a: { level: 'Điều', number: String(i + 1), title: '', path: 'Điều ' + (i + 1) } });
      D.LNODES.push({ id: id + 'C' + i, n: d.id.toUpperCase() + '-CH-00' + (i + 1), type: 'Chunk', doc: d.id, ch: 'CH-00' + (i + 1), x: 760, y: y0 + i * 64, a: { chunk_id: 'CH-00' + (i + 1), text: '…', embedding: '[1024 floats]', order: String(i + 1), page: String(i + 1), token_count: '312', version: d.ver.replace(' draft', ''), is_edited: 'false', edited_by: '', edited_at: '' } });
      D.LEDGES.push({ id: 'x' + d.id + 's' + i, s: id, r: 'has_section', o: id + 'S' + i, doc: d.id, ch: 'CH-00' + (i + 1) }, { id: 'x' + d.id + 'c' + i, s: id + 'S' + i, r: 'has_chunk', o: id + 'C' + i, doc: d.id, ch: 'CH-00' + (i + 1) });
      if (i) D.LEDGES.push({ id: 'x' + d.id + 'n' + i, s: id + 'C' + (i - 1), r: 'next_chunk', o: id + 'C' + i, doc: d.id, ch: 'CH-00' + (i + 1) });
    }
  };
  /* sample: build the lexical graph of the documents waiting for review (data.js), keeping the graph before the jobs for Cancel result */
  (function () {
    var K = D.KG.lex; if (K.st !== 'review' || !K.docs) return;
    K.snap = { nodes: JSON.parse(JSON.stringify(D.LNODES)), edges: JSON.parse(JSON.stringify(D.LEDGES)) };
    K.docs.forEach(function (n) { (D.DOCS.credit || []).forEach(function (d) { if (d.name === n) window.KCLEX(d); }); });
    if (D.LNODES.some(function (x) { return x.id === 'Xd18'; }) && D.LNODES.some(function (x) { return x.id === 'Xd12'; })) D.LEDGES.push({ id: 'xd18f', s: 'Xd18', r: 'based_on', o: 'Xd12', doc: 'd18', ch: '' });
  })();
  window.KCISSUES();

  /* ----- changes, save & re-run, confirm ----- */
  function snap(l) { var K = D.KG[l], g = G(l); if (!K.snap) K.snap = { nodes: JSON.parse(JSON.stringify(g.nodes)), edges: JSON.parse(JSON.stringify(g.edges)) }; }
  function track(k, l, act, obj, target, rows) {
    var K = D.KG[l]; K.chg.unshift({ act: act, obj: obj, target: target, at: D.NOW.toISOString() }); if (K.st === 'review' || K.st === 'published') K.st = 'edited';
    D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, layer: l, act: act, obj: obj, target: target, v: 'Unpublished', diff: rows ? { kind: 'fields', rows: rows.filter(function (r) { return r[1] || r[2]; }) } : null });
    window.KCISSUES(); APP.refreshChrome();
  }
  /* before / after rows of an entity or a relationship, for the diff shown when publishing */
  function attrRows(b, a) { var ks = {}; [b, a].forEach(function (z) { if (z) Object.keys(z.a || {}).forEach(function (x) { ks[x] = 1; }); }); return Object.keys(ks).map(function (x) { return [x, (b && b.a && b.a[x]) || '', (a && a.a && a.a[x]) || '']; }); }
  function entRows(l, b, a) { var v = function (z, f) { return z ? f(z) : ''; }; return [['Name', v(b, function (z) { return z.n; }), v(a, function (z) { return z.n; })], ['Entity type', v(b, function (z) { return tn(l, z); }), v(a, function (z) { return tn(l, z); })], ['Source document', v(b, function (z) { return L.docName(z.doc); }), v(a, function (z) { return L.docName(z.doc); })]].concat(attrRows(b, a)); }
  function relRows(l, b, a) { var v = function (z, f) { return z ? f(z) : ''; }, nm = function (id) { var n = byId(l, id); return n ? n.n : id; }; return [['Source entity', v(b, function (z) { return nm(z.s); }), v(a, function (z) { return nm(z.s); })], ['Relationship type', v(b, function (z) { return z.r; }), v(a, function (z) { return z.r; })], ['Target entity', v(b, function (z) { return nm(z.o); }), v(a, function (z) { return nm(z.o); })]].concat(attrRows(b, a), [['Source document', v(b, function (z) { return L.docName(z.doc); }), v(a, function (z) { return L.docName(z.doc); })], ['Evidence chunk', v(b, function (z) { return z.ch || ''; }), v(a, function (z) { return z.ch || ''; })]]); }
  function ontTrack(k, l, act, target) {
    D.KG[l].ont.unshift({ act: act, obj: 'Ontology', target: target, at: D.NOW.toISOString() });
    D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, layer: l, act: act, obj: 'Ontology', target: target, v: 'Unpublished' });
    window.KCISSUES(); APP.refreshChrome();
  }
  var CH = { Added: 'ok', Edited: 'info', Deleted: 'err' };
  function changeList(list) { return list.length ? '<div class="list" style="border:1px solid var(--line);border-radius:10px">' + list.map(function (c) { return '<div class="li" style="padding:9px 12px"><span class="pill ' + (CH[c.act] || '') + '">' + c.act + '</span><span class="sm grow">' + c.obj + ' · ' + esc(c.target) + '</span><span class="xs faint">' + window.UPF(c.at) + '</span></div>'; }).join('') + '</div>' : '<p class="muted sm">No individual edits.</p>'; }
  function changesDlg(l) {
    var K = D.KG[l], extra = '';
    if (K.docs && K.docs.length) extra = '<p class="sm" style="margin-bottom:10px">Built from ' + K.docs.length + ' document' + (K.docs.length > 1 ? 's' : '') + ': ' + K.docs.map(esc).join(', ') + '.</p>';
    if (K.applied && K.applied.length) extra += '<h3 class="sub" style="margin:0 0 6px">Ontology changes applied</h3>' + changeList(K.applied) + '<div style="height:14px"></div>';
    U.modal({ title: LAYERS[l] + ' graph changes', sub: K.st === 'review' ? 'Waiting for your confirmation' : 'Not saved yet', body: extra + '<h3 class="sub" style="margin:0 0 6px">Instance edits (' + K.chg.length + ')</h3>' + changeList(K.chg) });
  }
  function banner(k, l, ed) {
    var K = D.KG[l], n = K.chg.length, job = K.job && D.JOBS.filter(function (j) { return j.id === K.job; })[0];
    if (K.st === 'running' && !job) K.st = 'review';
    if (K.st === 'running') return '<div class="kc-st run"><span class="ico-sq info">' + I('refresh') + '</span><div class="grow sm"><b>Re-running the ' + LAYERS[l].toLowerCase() + ' graph</b> · ' + esc(job.name) + ' · ' + job.prog + '%<div class="xs muted">Editing is paused until the job finishes. You will then confirm the result.</div></div><a class="btn btn-sm" href="#kb-' + k.id + '-job-' + job.id.replace('JOB-', '') + '">Open job</a></div>';
    if (K.st === 'review' && l === 'lex' && K.docs && K.docs.length > 1) return revBanner(k, l, ed);
    if (K.st === 'review') return '<div class="kc-st rev"><span class="ico-sq acc">' + I('check') + '</span><div class="grow sm"><b>' + LAYERS[l] + ' graph is ready for review.</b> Check the triples and graph, then approve it.<div class="xs muted">Once approved, the graph is used by Explorer and the other screens. Publish the Knowledge Base to release it as ' + bumpV(k.ver) + '.</div></div><button type="button" class="btn btn-g btn-sm" data-kcchg>View changes</button>' + (ed ? '<button type="button" class="btn btn-sm" data-kccancel>Cancel</button><button type="button" class="btn btn-p btn-sm" data-kcpub>' + I('check') + 'Approve</button>' : '') + '</div>';
    if (n) return '<div class="kc-st edit"><span class="ico-sq warn">' + I('edit') + '</span><div class="grow sm"><b>' + n + ' change' + (n > 1 ? 's' : '') + ' saved as draft</b><div class="xs muted">Save &amp; re-run runs the graph pipeline (validate against the ontology, resolve entities, update the graph) so you can review the result. No new version is created.</div></div><button type="button" class="btn btn-g btn-sm" data-kcchg>View changes</button>' + (ed ? '<button type="button" class="btn btn-sm" data-kcdis>Discard</button><button type="button" class="btn btn-p btn-sm" data-kcsave>' + I('play') + 'Save &amp; re-run</button>' : '') + '</div>';
    var g = G(l), up = D.CLOG.filter(function (c) { return c.v === 'Unpublished' && (c.kb || 'credit') === k.id && c.layer === l; }).length;
    return '<div class="kc-st"><span class="ico-sq ok">' + I('check') + '</span><div class="grow sm"><b>' + (up ? 'Approved graph' : 'Published graph · ' + k.ver) + '</b> · ' + g.nodes.length + ' entities · ' + g.edges.length + ' relationships' + (up ? '<div class="xs muted">' + up + ' approved change' + (up > 1 ? 's' : '') + ' not published yet. Publish the Knowledge Base to create ' + bumpV(k.ver) + '.</div>' : '') + '</div></div>';
  }
  /* ----- graph review by document (Lexical): approve or cancel the result of the documents you pick; a document with a running job is locked ----- */
  var XLINK = { replaces: 1, amends: 1, based_on: 1, supplements: 1 };
  function pendDocs(k, l) { var all = D.DOCS[k.id] || []; return (D.KG[l].docs || []).map(function (n) { return all.filter(function (d) { return d.name === n; })[0] || { id: '', name: n, type: 'PDF', pages: 0 }; }); }
  function busyJob(d) { return D.JOBS.filter(function (j) { return (j.docs || []).some(function (x) { return x[0] === d.name; }); })[0]; }
  function fromJob(d) { return D.HIST.filter(function (h) { return h.wait === 'lex' && (h.docs || []).some(function (x) { return x[0] === d.name; }); })[0]; }
  function lexStats(d) {
    var r = { s: 0, c: 0, x: [] };
    D.LNODES.forEach(function (n) { if (n.doc === d.id) { if (n.type === 'Section') r.s++; else if (n.type === 'Chunk') r.c++; } });
    D.LEDGES.forEach(function (e) { if (e.doc === d.id && XLINK[e.r]) r.x.push(e); });
    return r;
  }
  function revBanner(k, l, ed) {
    var K = D.KG[l], ds = pendDocs(k, l), one = KC.doc && ds.filter(function (d) { return d.id === KC.doc; })[0];
    var acts = '<button type="button" class="btn btn-g btn-sm" data-kcchg>View changes</button>';
    if (one) {
      var lock = busyJob(one);
      return '<div class="kc-st rev"><span class="ico-sq acc">' + I('check') + '</span><div class="grow sm"><b>' + esc(one.name) + '</b> · <span>Lexical graph is waiting for review.</span><div class="xs muted"><span>Also waiting:</span> <b>' + (ds.length - 1) + '</b> <span>' + (ds.length - 1 > 1 ? 'other documents' : 'other document') + '</span> · <span>Approving does not create a version. Publish the Knowledge Base to release ' + bumpV(k.ver) + '.</span></div></div>' + acts +
        (ed ? '<button type="button" class="btn btn-sm" data-kcbulk="approve">' + I('layers') + 'Approve several</button>' + (lock ? '<span class="xs muted">Locked: processing in ' + esc(lock.id) + '</span>' : '<button type="button" class="btn btn-sm" data-kcone="cancel">Cancel result</button><button type="button" class="btn btn-p btn-sm" data-kcone="approve">' + I('check') + 'Approve this document</button>') : '') + '</div>';
    }
    return '<div class="kc-st rev"><span class="ico-sq acc">' + I('check') + '</span><div class="grow sm"><b>Lexical graph ready for review</b> · <b>' + ds.length + '</b> <span>documents waiting</span><div class="xs muted">Pick the documents to approve. Filter by document to check its triples first. Approving does not create a version. Publish the Knowledge Base to release ' + bumpV(k.ver) + '.</div></div>' + acts +
      (ed ? '<button type="button" class="btn btn-sm" data-kcbulk="cancel">Cancel result</button><button type="button" class="btn btn-p btn-sm" data-kcbulk="approve">' + I('check') + 'Approve…</button>' : '') + '</div>';
  }
  /* close the review for the given documents; the layer leaves Waiting for review when none is left */
  function doneDocs(k, l, ds, ok) {
    var K = D.KG[l], g = G(l), ids = {}, names = {};
    ds.forEach(function (d) { ids[d.id] = 1; names[d.name] = 1; });
    ds.forEach(function (d) {
      if (ok) { D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, layer: l, act: 'Approved', obj: 'Graph', target: LAYERS[l] + ' graph of ' + d.name, v: 'Unpublished' }); if (d.cstage === 'ready' && window.CCDONE) window.CCDONE(d); }
    });
    if (!ok) {
      /* the cancelled documents go back to the graph they had before the job (none for a first upload) */
      var keep = function (x) { return !ids[x.doc]; }, back = function (x) { return ids[x.doc]; };
      var nn = g.nodes.filter(keep).concat(K.snap ? K.snap.nodes.filter(back) : []), ee = g.edges.filter(keep).concat(K.snap ? K.snap.edges.filter(back) : []);
      g.nodes.splice.apply(g.nodes, [0, g.nodes.length].concat(nn)); g.edges.splice.apply(g.edges, [0, g.edges.length].concat(ee));
      var lid = {}; g.nodes.forEach(function (n) { lid[n.id] = 1; });
      for (var i = g.edges.length - 1; i >= 0; i--) if (!lid[g.edges[i].s] || !lid[g.edges[i].o]) g.edges.splice(i, 1);
      KC.sel = null; if (ids[KC.doc]) KC.doc = '';
      /* a cancelled graph review cancels the document in its latest index job (it leaves Sources unless an earlier version exists) */
      var drop = L.dropRun || function (d) { d.cstage = ''; var v = parseInt(String(d.ver).replace(/\D/g, ''), 10) || 1; if (v > 1) { d.ver = 'v' + (v - 1); d.status = 'Published'; } else { d.status = 'Cancelled'; d.chunks = 0; } };
      ds.forEach(function (d) {
        if (!d.id) return;
        var j = D.HIST.filter(function (h) { return h.kind === 'index' && (h.docs || []).some(function (x) { return x[0] === d.name; }); })[0];
        drop(d, j ? j.id : '');
      });
    }
    K.docs = (K.docs || []).filter(function (n) { return !names[n]; });
    if (!K.docs.length) { K.st = 'published'; K.chg = []; K.snap = null; K.docs = null; K.applied = null; }
    window.KCISSUES(); APP.refreshChrome();
    U.toast((ok ? LAYERS[l] + ' graph approved' : 'Result cancelled') + ' · ' + ds.length + ' document' + (ds.length > 1 ? 's' : ''));
    APP.rerender();
  }
  function bulkDlg(k, l, mode) {
    var ds = pendDocs(k, l), on = {}, ok = ds.filter(function (d) { return !busyJob(d); });
    ok.forEach(function (d) { on[d.name] = 1; });
    function n() { return Object.keys(on).length; }
    function nameOf(id) { var x = D.LNODES.filter(function (m) { return m.id === id; })[0]; return x ? (x.type === 'Document' ? x.n : L.docName(x.doc)) : id; }
    function waitsFor(e) { var o = D.LNODES.filter(function (m) { return m.id === e.o; })[0]; if (!o) return null; var t = ds.filter(function (d) { return d.id === o.doc; })[0]; return t && !on[t.name] ? t : null; }
    function rows() {
      var all = ok.length && ok.every(function (d) { return on[d.name]; });
      return '<label class="row cc-brow cc-bhead"><input type="checkbox" data-kball' + (all ? ' checked' : '') + (ok.length ? '' : ' disabled') + '><b class="sm grow">Select all</b><span class="xs faint">' + n() + ' / ' + ds.length + ' selected</span></label>' +
        ds.map(function (d) {
          var b = busyJob(d), j = fromJob(d), st = lexStats(d), dep = on[d.name] && mode === 'approve' ? st.x.map(waitsFor).filter(Boolean) : [];
          var meta = b ? '<span>Locked: processing again in</span> ' + esc(b.id) + '<span>. Wait for the job to finish.</span>' : (j ? 'Job #' + j.id.replace('JOB-', '') + ' · ' : '') + st.s + ' sections · ' + st.c + ' chunks' + (st.x.length ? ' · ' + st.x.length + ' ' + (st.x.length > 1 ? 'cross-document links' : 'cross-document link') : '');
          return '<label class="row cc-brow' + (b ? ' is-off' : '') + '" style="align-items:flex-start"><input type="checkbox" style="margin-top:3px" data-kbd="' + esc(d.name) + '"' + (on[d.name] ? ' checked' : '') + (b ? ' disabled' : '') + '><span class="ftype">' + I('file') + '<b>' + esc(d.type) + '</b></span><span class="grow" style="min-width:0"><span class="trunc sm" style="display:block">' + esc(d.name) + '</span><span class="xs faint">' + meta + '</span>' +
            dep.map(function (t) { return '<span class="xs" style="display:block;color:var(--warn)">' + I('alert') + ' <span>The link to</span> <b>' + esc(t.name) + '</b> <span>is approved only when that document is approved too.</span></span>'; }).join('') +
            '</span><button type="button" class="btn btn-g btn-sm" data-kbview="' + esc(d.id) + '">View triples</button></label>';
        }).join('');
    }
    var A = mode === 'approve';
    U.modal({ title: A ? 'Approve lexical graph' : 'Cancel result', sub: A ? 'Approved documents leave Waiting for review. The others stay in the queue. No new version is created: publish the Knowledge Base to release ' + bumpV(k.ver) + '.' : 'The selected documents go back to the graph they had before the job. The others stay in the queue.', body: '<div class="cc-blist" data-kbl>' + rows() + '</div>',
      buttons: [{ label: 'Close' }, { label: A ? 'Approve' : 'Cancel result', cls: A ? 'btn-p' : 'btn-dp', fn: function () {
        var sel = ds.filter(function (d) { return on[d.name]; });
        if (!sel.length) { U.toast('Select at least one document'); return false; }
        doneDocs(k, l, sel, A);
      } }],
      mount: function (sc, close) {
        var go = sc.querySelector('.modal-f [data-mb="1"]');
        function re() { sc.querySelector('[data-kbl]').innerHTML = rows(); go.textContent = (A ? 'Approve ' : 'Cancel result for ') + n() + ' document' + (n() > 1 ? 's' : ''); go.disabled = !n(); }
        re();
        sc.addEventListener('change', function (e) {
          var t = e.target;
          if (t.matches('[data-kball]')) { ok.forEach(function (d) { if (t.checked) on[d.name] = 1; else delete on[d.name]; }); re(); }
          else if (t.matches('[data-kbd]')) { var id = t.getAttribute('data-kbd'); if (t.checked) on[id] = 1; else delete on[id]; re(); }
        });
        sc.addEventListener('click', function (e) { var b = e.target.closest('[data-kbview]'); if (!b) return; e.preventDefault(); KC.doc = b.getAttribute('data-kbview'); KC.sel = null; KC.q = ''; window.KCMODE = 'inst'; close(); APP.rerender(); });
      } });
  }
  function bumpV(v) { var m = /v(\d+)(?:\.(\d+))?/.exec(v || 'v0'); return 'v' + m[1] + '.' + ((+m[2] || 0) + 1); }

  /* ----- graph preview: fit the given nodes in a box ----- */
  function preview(nodes, edges, sel, opt) {
    if (!nodes.length) return { html: '<div class="empty sm"><b>Nothing to show</b><span>No entities match the filters.</span></div>', mount: function () {} };
    var xs = nodes.map(function (n) { return n.x; }), ys = nodes.map(function (n) { return n.y; });
    var x0 = Math.min.apply(null, xs) - 140, y0 = Math.min.apply(null, ys) - 30, w = Math.max(420, Math.max.apply(null, xs) - x0 + 140), h = Math.max(300, Math.max.apply(null, ys) - y0 + 50);
    var ns = nodes.map(function (n) { return { id: n.id, n: n.n, k: n.k, x: n.x - x0, y: n.y - y0, r: n.r }; });
    return U.graph({ nodes: ns, edges: edges, w: w, h: h, sel: sel, onSelect: opt.onSelect });
  }
  function legend(items) { return '<div class="kc-leg">' + items.map(function (x) { return '<span><span class="tdot ' + x[1] + '"></span>' + esc(x[0]) + (x[2] != null ? ' <span class="faint">' + x[2] + '</span>' : '') + '</span>'; }).join('') + '</div>'; }

  /* =================== page =================== */
  function correction(r) {
    var k = r.kb;
    var h = L.head('Knowledge Correction', '') +
      '<div class="kc-lay"><div class="seg" role="group" aria-label="Correction area"><button type="button" data-km="inst">Instance (Entity &amp; Relationship)</button><button type="button" data-km="ont">Ontology (Type)</button></div></div><div data-kcban></div><div data-kbody></div>';
    return { html: h, mount: function (root) {
      var body = root.querySelector('[data-kbody]');
      function draw() {
        var ed = L.canEdit(k) && D.KG[KC.layer].st !== 'running', m = window.KCMODE;
        root.querySelectorAll('[data-km]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-km') === m); });
        root.querySelector('[data-kcban]').innerHTML = banner(k, KC.layer, L.canEdit(k)) + (m === 'ont' ? ontBanner(k, KC.layer, L.canEdit(k)) : '');
        if (m === 'inst') inst(body, k, ed, draw); else ont(body, k, ed, draw);
      }
      draw();
      root.addEventListener('change', function (e) { if (e.target.id === 'kc-l') { KC.layer = e.target.value; KC.sel = null; KC.osel = null; KC.doc = ''; draw(); } });
      APP.every(function () { if (root.isConnected && D.KG[KC.layer].st === 'running') draw(); }, 1500);
      root.addEventListener('click', function (e) {
        var b, l = KC.layer, K = D.KG[l];
        if ((b = e.target.closest('[data-km]'))) { window.KCMODE = b.getAttribute('data-km'); draw(); return; }
        if (e.target.closest('[data-kcchg]')) return changesDlg(l);
        if (e.target.closest('[data-kcdis]')) {
          U.confirm({ title: 'Discard ' + K.chg.length + ' changes?', text: 'The ' + LAYERS[l].toLowerCase() + ' graph goes back to the published version.', ok: 'Discard', danger: true, fn: function () {
            var g = G(l); if (K.snap) { g.nodes.splice.apply(g.nodes, [0, g.nodes.length].concat(K.snap.nodes)); g.edges.splice.apply(g.edges, [0, g.edges.length].concat(K.snap.edges)); }
            for (var i = D.CLOG.length - 1; i >= 0; i--) if (D.CLOG[i].layer === l && D.CLOG[i].v === 'Unpublished' && D.CLOG[i].obj !== 'Ontology') D.CLOG.splice(i, 1);
            K.chg = []; K.snap = null; K.st = 'published'; KC.sel = null; window.KCISSUES(); APP.refreshChrome(); U.toast('Changes discarded'); draw(); } });
          return;
        }
        if (e.target.closest('[data-kccancel]')) {
          U.confirm({ title: 'Cancel this result?', text: 'The result of the job is dropped. The graph stays at ' + k.ver + '.', ok: 'Cancel result', danger: true, fn: function () {
            var g = G(l); if (K.snap) { g.nodes.splice.apply(g.nodes, [0, g.nodes.length].concat(K.snap.nodes)); g.edges.splice.apply(g.edges, [0, g.edges.length].concat(K.snap.edges)); }
            if (K.applied && K.applied.length) K.ont = K.applied.concat(K.ont);
            for (var i = D.CLOG.length - 1; i >= 0; i--) if (D.CLOG[i].layer === l && D.CLOG[i].v === 'Unpublished' && D.CLOG[i].obj !== 'Ontology') D.CLOG.splice(i, 1);
            K.chg = []; K.snap = null; K.docs = null; K.applied = null; K.st = 'published'; KC.sel = null; window.KCISSUES(); APP.refreshChrome(); U.toast('Result cancelled'); draw(); } });
          return;
        }
        if (e.target.closest('[data-kcsave]')) {
          var docs = {}; G(l).edges.forEach(function (x) { docs[x.doc] = 1; });
          var names = Object.keys(docs).slice(0, 4).map(function (d) { return L.docName(d); });
          var j = L.startJob(k, LAYERS[l] + ' graph update · ' + K.chg.length + ' change' + (K.chg.length > 1 ? 's' : ''), names, 'Manual', 'graph', { layer: l });
          K.st = 'running'; K.job = j.id; U.toast('Saved. Re-running the ' + LAYERS[l].toLowerCase() + ' graph (' + j.id + ')'); draw(); return;
        }
        if ((b = e.target.closest('[data-kcbulk]'))) return bulkDlg(k, l, b.getAttribute('data-kcbulk'));
        if ((b = e.target.closest('[data-kcone]'))) {
          var d1 = pendDocs(k, l).filter(function (d) { return d.id === KC.doc; })[0], ap = b.getAttribute('data-kcone') === 'approve';
          if (!d1) return;
          U.confirm({ title: ap ? 'Approve the lexical graph of this document?' : 'Cancel the result of this document?', text: ap ? esc(d1.name) + ' leaves Waiting for review. The other documents stay in the queue.' : esc(d1.name) + ' goes back to the graph it had before the job. The other documents stay in the queue.', ok: ap ? 'Approve' : 'Cancel result', danger: !ap, fn: function () { doneDocs(k, l, [d1], ap); } });
          return;
        }
        if (e.target.closest('[data-kcpub]')) {
          var nd = (K.docs || []).length;
          U.confirm({ title: 'Approve the ' + LAYERS[l].toLowerCase() + ' graph?', text: 'Explorer and the other screens use the approved graph. No new version is created: publish the Knowledge Base to release ' + bumpV(k.ver) + '.', ok: 'Approve', fn: function () {
            (K.docs || []).forEach(function (n) {
              D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, layer: l, act: 'Approved', obj: 'Graph', target: LAYERS[l] + ' graph of ' + n, v: 'Unpublished' });
              (D.DOCS[k.id] || []).forEach(function (d) { if (d.name === n && d.cstage === 'ready' && window.CCDONE) window.CCDONE(d); });
            });
            K.st = 'published'; K.chg = []; K.snap = null; K.docs = null; K.applied = null; APP.refreshChrome(); U.toast(LAYERS[l] + ' graph approved' + (nd ? ' · ' + nd + ' document' + (nd > 1 ? 's' : '') : '')); APP.rerender(); } });
          return;
        }
        if (e.target.closest('[data-kcapply]')) {
          var ds = (D.DOCS[k.id] || []).filter(function (d) { return d.chunks; }).slice(0, 6).map(function (d) { return d.name; });
          var j2 = L.startJob(k, 'Apply ontology · ' + LAYERS[l].toLowerCase() + ' graph · ' + ds.length + ' documents', ds, 'Manual', l === 'sem' ? 'semantic' : 'index', { layer: l });
          K.applied = K.ont; K.ont = []; K.st = 'running'; K.job = j2.id; U.toast('Applying the ontology (' + j2.id + ')'); draw();
        }
      });
    } };
  }
  function ontBanner(k, l, ed) {
    var K = D.KG[l]; if (!K.ont.length) return '';
    return '<div class="kc-st edit"><span class="ico-sq warn">' + I('branch') + '</span><div class="grow sm"><b>' + K.ont.length + ' ontology change' + (K.ont.length > 1 ? 's' : '') + ' not applied.</b><div class="xs muted">Apply to run the ' + (l === 'sem' ? 'semantic' : 'lexical') + ' graph pipeline. New instances and attribute values appear in Instance for review before they are published.</div></div>' + (ed && K.st !== 'running' ? '<button type="button" class="btn btn-p btn-sm" data-kcapply>' + I('play') + 'Apply ontology</button>' : '') + '</div>';
  }

  /* graph layer filter, first on the toolbar row of both tabs */
  function laySel() { return '<select class="sel" id="kc-l" aria-label="Graph layer">' + ['lex', 'sem'].map(function (l) { var K = D.KG[l], p = K.st === 'review' || K.chg.length || K.ont.length; return '<option value="' + l + '"' + (KC.layer === l ? ' selected' : '') + '>' + LAYERS[l] + ' layer' + (p ? ' · changes pending' : '') + '</option>'; }).join('') + '</select>'; }
  /* =================== Instance =================== */
  function inst(body, k, ed, redraw) {
    var l = KC.layer, g = G(l), q = norm(KC.q);
    var docsUsed = {}; g.edges.forEach(function (e) { docsUsed[e.doc] = 1; }); if (KC.doc) docsUsed[KC.doc] = 1;
    var es = g.edges.filter(function (e) { var s = byId(l, e.s), o = byId(l, e.o); return s && o && (!q || norm(s.n + ' ' + e.r + ' ' + o.n).indexOf(q) !== -1) && (!KC.doc || e.doc === KC.doc); });
    var sel = KC.sel, selN = sel && sel.t === 'n' ? sel.id : null;
    var tb = '<div class="toolbar">' + laySel() + '<label class="search"><span class="sr">Search triples</span>' + I('search') + '<input class="inp" id="kc-q" placeholder="Search entities or relationships" value="' + esc(KC.q) + '"></label><select class="sel" id="kc-d" aria-label="Document"><option value="">All documents</option>' + opts(Object.keys(docsUsed).map(function (d) { return [d, L.docName(d)]; }), KC.doc) + '</select><span class="grow"></span>' +
      (ed && l !== 'lex' ? '<button type="button" class="btn" data-kcaddn>' + I('plus') + 'Add entity</button><button type="button" class="btn" data-kcadde>' + I('plus') + 'Add triple</button>' : l === 'lex' ? '<span class="pill" title="Only cross-document links (replaces, amends, based_on, supplements) can be edited">' + I('lock') + 'View only · cross-document links editable</span>' : '') + '</div>';
    var rows = es.map(function (e) {
      var s = byId(l, e.s), o = byId(l, e.o), on = sel && sel.t === 'e' && sel.id === e.id, rel2 = selN && (e.s === selN || e.o === selN);
      var bad = !allowed(l, s, e.r, o);
      return '<tr class="click' + (on ? ' is-sel' : rel2 ? ' is-rel' : '') + '" data-ke="' + e.id + '"><td><div class="ttl"><span class="tdot ' + tk(l, tn(l, s)) + '"></span>' + esc(s.n) + '</div><div class="xs faint">' + esc(tn(l, s)) + '</div></td><td><span class="pill acc">' + esc(e.r) + '</span>' + (bad ? '<div class="xs" style="color:var(--warn);margin-top:2px" title="Not defined in the ontology">Not in ontology</div>' : '') + '</td><td><div class="ttl"><span class="tdot ' + tk(l, tn(l, o)) + '"></span>' + esc(o.n) + '</div><div class="xs faint">' + esc(tn(l, o)) + '</div></td>' +
        '<td class="sm"><div class="trunc" style="max-width:180px">' + esc(L.docName(e.doc)) + '</div><div class="xs faint mono">' + (e.ch || '—') + '</div></td><td class="act">' + (canE(l, ed, e) ? '<button type="button" class="btn btn-g btn-i btn-sm" data-kee="' + e.id + '" aria-label="Edit triple" title="Edit">' + I('edit') + '</button>' : '') + (ed && l !== 'lex' ? '<button type="button" class="btn btn-g btn-i btn-sm" data-ked="' + e.id + '" aria-label="Delete triple" title="Delete">' + I('trash') + '</button>' : '') + '</td></tr>';
    }).join('');
    var ids = {}; es.forEach(function (e) { ids[e.s] = ids[e.o] = 1; });
    var gn = g.nodes.filter(function (n) { return ids[n.id] || (!q && !KC.doc); }), present = {};
    gn.forEach(function (n) { present[tn(l, n)] = (present[tn(l, n)] || 0) + 1; });
    var STRUCT = { has_section: 1, has_chunk: 1, next_chunk: 1 };
    var pn = gn.map(function (n) { return { id: n.id, n: n.n, k: tk(l, tn(l, n)) + (missing(l, n).length && l === 'sem' ? ' is-warn' : ''), x: n.x, y: n.y, r: l === 'lex' && n.type === 'Chunk' ? 7 : 10 }; }),
      pe = es.map(function (e) { return { id: e.id, s: e.s, o: e.o, r: STRUCT[e.r] && !(sel && sel.id === e.id) ? '' : e.r }; });
    var pv = preview(pn, pe, sel, { onSelect: function (t, id) { KC.sel = { t: t, id: id }; redraw(); } });
    var leg = legend(Object.keys(present).map(function (t) { return [t, tk(l, t), present[t]]; }));
    /* expanded graph: same selection as the card; on the semantic layer a click opens the matching edit drawer */
    function bigFill() {
      if (!KBIG || !KBIG.el.isConnected) { KBIG = null; return; }
      var bp = preview(pn, pe, sel, { onSelect: function (t, id) {
        KC.sel = { t: t, id: id }; redraw();
        if (l !== 'sem' || !ed) return;
        if (t === 'n') return entityDlg(k, l, id, redraw);
        var e0 = G(l).edges.filter(function (x) { return x.id === id; })[0]; if (e0 && canE(l, ed, e0)) relDlg(k, l, { id: id }, redraw);
      } });
      var m = KBIG.el.querySelector('.modal-b');
      KBIG.el.querySelector('.modal-h p').textContent = gn.length + ' entities · ' + es.length + ' relationships' + (l === 'sem' && ed ? ' · Click a node or relationship to edit it' : '');
      m.innerHTML = '<div class="kc-big pgx"><div class="pgx-main"><div>' + bp.html + leg + '</div><div class="pgx-det">' + detail(k, l, ed) + '</div></div></div>'; bp.mount(m);
      m.onclick = function (e) {
        var b;
        if ((b = e.target.closest('[data-kee]'))) return relDlg(k, l, { id: b.getAttribute('data-kee'), xdoc: l === 'lex' }, redraw);
        if ((b = e.target.closest('[data-kar]'))) return relDlg(k, l, { subject: b.getAttribute('data-kar') }, redraw);
        if ((b = e.target.closest('[data-ken]'))) return entityDlg(k, l, b.getAttribute('data-ken'), redraw);
        if ((b = e.target.closest('[data-kgo]'))) { KC.sel = { t: 'n', id: b.getAttribute('data-kgo') }; redraw(); return; }
        if (e.target.closest('[data-kdx]')) { KC.sel = null; redraw(); }
      };
    }
    body.innerHTML = tb + '<div class="kc-split"><section class="panel kc-tp"><div class="cc-ph"><b class="grow">Triples <span class="cnt-chip">' + es.length + '</span></b></div><div class="kc-tbl">' +
      (KC.doc && !es.length && !q ? '<div class="empty"><b>No ' + LAYERS[l].toLowerCase() + ' graph for this document yet</b><span class="sm">' + esc(L.docName(KC.doc)) + ' has not been through this pipeline, or nothing was found.</span><button type="button" class="btn btn-sm" data-kcall>Show all documents</button></div>'
        : '<table class="tbl"><thead><tr><th>Subject</th><th>Relationship</th><th>Object</th><th>Source</th><th><span class="sr">Actions</span></th></tr></thead><tbody>' + (rows || '<tr><td colspan="5"><div class="empty sm">No triples match.</div></td></tr>') + '</tbody></table>') + '</div></section>' +
      '<aside class="panel kc-gp"><div class="cc-ph"><b class="grow">Graph preview</b><span class="xs faint">' + gn.length + ' entities · ' + es.length + ' relationships</span><button type="button" class="btn btn-g btn-i btn-sm" data-kexp aria-label="Expand graph" title="Expand">' + I('ext') + '</button></div><div class="kc-gb">' + pv.html + leg + '</div><div class="kc-det">' + detail(k, l, ed) + '</div></aside></div>';
    pv.mount(body);
    var qi = body.querySelector('#kc-q'); qi.addEventListener('input', function (e) { KC.q = e.target.value; redraw(); var n = document.getElementById('kc-q'); n.focus(); n.setSelectionRange(KC.q.length, KC.q.length); });
    body.querySelector('#kc-d').onchange = function (e) { KC.doc = e.target.value; KC.sel = null; redraw(); };
    body.onclick = function (e) {
      var b;
      if (e.target.closest('[data-kcall]')) { KC.doc = ''; redraw(); return; }
      if (e.target.closest('[data-kcadde]')) return relDlg(k, l, { mode: 'triple' }, redraw);
      if (e.target.closest('[data-kcaddn]')) return entityDlg(k, l, null, redraw);
      if ((b = e.target.closest('[data-kee]'))) return relDlg(k, l, { id: b.getAttribute('data-kee'), xdoc: l === 'lex' }, redraw);
      if ((b = e.target.closest('[data-kar]'))) return relDlg(k, l, { subject: b.getAttribute('data-kar') }, redraw);
      if ((b = e.target.closest('[data-ken]'))) return entityDlg(k, l, b.getAttribute('data-ken'), redraw);
      if ((b = e.target.closest('[data-ked]'))) return delTriple(k, l, b.getAttribute('data-ked'), redraw);
      if ((b = e.target.closest('[data-kgo]'))) { KC.sel = { t: 'n', id: b.getAttribute('data-kgo') }; redraw(); return; }
      if (e.target.closest('[data-kdx]')) { KC.sel = null; redraw(); return; }
      if (e.target.closest('[data-kexp]')) { KBIG = U.modal({ wide: true, title: 'Graph preview · ' + LAYERS[l] + ' layer', sub: ' ', body: '' }); bigFill(); return; }
      if ((b = e.target.closest('[data-ke]'))) { var id = b.getAttribute('data-ke'); KC.sel = KC.sel && KC.sel.id === id ? null : { t: 'e', id: id }; redraw(); }
    };
    if (KBIG) bigFill();
    var cur = body.querySelector('tr.is-sel'); if (cur) { var box = body.querySelector('.kc-tbl'); if (cur.offsetTop < box.scrollTop + 40 || cur.offsetTop > box.scrollTop + box.clientHeight - 40) box.scrollTop = cur.offsetTop - 80; }
  }
  var KBIG = null;
  function detail(k, l, ed) {
    var sel = KC.sel; if (!sel) return '<div class="empty sm" style="padding:18px"><span>Select a triple or a node to see its details.</span></div>';
    if (sel.t === 'n') {
      var n = byId(l, sel.id); if (!n) return '';
      var at = attrs(l, tn(l, n)), es = G(l).edges.filter(function (e) { return e.s === n.id || e.o === n.id; });
      return '<div class="kc-dh"><span class="tdot ' + tk(l, tn(l, n)) + '"></span><div class="grow" style="min-width:0"><div class="xs faint">' + esc(tn(l, n)) + ' · entity</div><b>' + esc(n.n) + '</b></div>' + (ed && l !== 'lex' ? '<button type="button" class="btn btn-sm" data-kar="' + n.id + '" title="Add a relationship from this entity">' + I('plus') + 'Relationship</button><button type="button" class="btn btn-sm" data-ken="' + n.id + '">' + I('edit') + 'Edit</button>' : '') + '<button type="button" class="btn btn-g btn-i btn-sm" data-kdx aria-label="Clear selection">' + I('x') + '</button></div>' +
        '<dl class="kc-attrs">' + (at.length ? at.map(function (a) { var v = n.a && n.a[a[0]]; return '<dt>' + esc(a[0]) + (a[2] ? ' <span class="faint">· from ' + esc(a[2]) + '</span>' : '') + '</dt><dd>' + (v ? esc(v) : '<span class="kc-miss">Empty</span>') + '</dd>'; }).join('') : '<dt>Attributes</dt><dd class="faint">None defined for this type</dd>') + '<dt>Source</dt><dd><a class="lnk" href="#kb-' + k.id + '-doc-' + n.doc + '">' + esc(L.docName(n.doc)) + '</a>' + (n.ch ? ' · <span class="mono">' + n.ch + '</span>' : '') + '</dd></dl>' +
        '<div class="xs faint" style="margin-top:8px">' + es.length + ' relationship' + (es.length === 1 ? '' : 's') + '</div>';
    }
    var e = G(l).edges.filter(function (x) { return x.id === sel.id; })[0]; if (!e) return '';
    var s = byId(l, e.s), o = byId(l, e.o), c = D.CHUNKS.filter(function (x) { return x.id === e.ch; })[0], rt = rel(l, e.r);
    return '<div class="kc-dh"><span class="pill acc">' + esc(e.r) + '</span><div class="grow" style="min-width:0"><div class="xs faint">Relationship</div><b class="sm"><button type="button" class="lnk" data-kgo="' + s.id + '">' + esc(s.n) + '</button> → <button type="button" class="lnk" data-kgo="' + o.id + '">' + esc(o.n) + '</button></b></div>' + (canE(l, ed, e) ? '<button type="button" class="btn btn-sm" data-kee="' + e.id + '">' + I('edit') + 'Edit</button>' : '') + '<button type="button" class="btn btn-g btn-i btn-sm" data-kdx aria-label="Clear selection">' + I('x') + '</button></div>' +
      '<dl class="kc-attrs">' + (rt && rt.props.length ? rt.props.map(function (p) { var v = e.a && e.a[p[0]]; return '<dt>' + esc(p[0]) + '</dt><dd>' + (v ? esc(v) : '<span class="faint">Not set</span>') + '</dd>'; }).join('') : '') + '<dt>Source</dt><dd><a class="lnk" href="#kb-' + k.id + '-doc-' + e.doc + '">' + esc(L.docName(e.doc)) + '</a>' + (e.ch ? ' · <span class="mono">' + e.ch + '</span>' : '') + '</dd></dl>' +
      (c ? '<blockquote class="kc-ev sm">' + esc(c.t) + '</blockquote>' : '');
  }
  function delTriple(k, l, id, redraw) {
    var g = G(l), e = g.edges.filter(function (x) { return x.id === id; })[0], label = byId(l, e.s).n + ' — ' + e.r + ' → ' + byId(l, e.o).n;
    U.confirm({ title: 'Delete relationship?', text: esc(label) + ' is removed when you save, re-run and confirm.', ok: 'Delete', danger: true, fn: function () { snap(l); var rows = relRows(l, e, null); g.edges.splice(g.edges.indexOf(e), 1); KC.sel = null; track(k, l, 'Deleted', 'Relationship', label, rows); U.toast('Relationship deleted'); redraw(); } });
  }
  /* ----- entity / relationship / triple drawers: same fields and rules as before, laid out per data type ----- */
  /* Enum choices: values already used in the layer plus the known levels of the lexical model */
  var ENUMS = { 'lex|Section|level': ['Phần', 'Chương', 'Mục', 'Điều', 'Khoản', 'Điểm'], 'lex|Document|status': ['Hiệu lực', 'Hết hiệu lực'] };
  /* lexical system types: group their attributes the way the model describes them */
  var GROUPS = {
    'lex|Document': [['Identification', ['doc_id', 'doc_no', 'title', 'type']], ['Validity', ['effective_date', 'expiry_date', 'version', 'status']]],
    'lex|Chunk': [['Content', ['chunk_id', 'text', 'order', 'page', 'token_count', 'embedding']], ['Edit history', ['version', 'is_edited', 'edited_by', 'edited_at']]],
    'lex|Section': [['Position', ['level', 'number', 'title', 'path']]]
  };
  var WIDE = { title: 1, text: 1, path: 1, 'Tiêu đề': 1, 'Cơ quan ban hành': 1 };
  function enumOpts(l, type, name) {
    var o = {}; (ENUMS[l + '|' + type + '|' + name] || []).forEach(function (v) { o[v] = 1; });
    G(l).nodes.forEach(function (n) { if (tn(l, n) === type && n.a && n.a[name]) o[n.a[name]] = 1; });
    return Object.keys(o);
  }
  /* one control per data type; a value that does not fit the type stays in a text box so nothing is lost */
  function ctl(l, type, a, v, key) {
    var dt = a[1], at = ' data-' + key + '="' + esc(a[0]) + '" id="f-' + key + '-' + esc(a[0]).replace(/\W/g, '_') + '"'; v = v || '';
    if (dt === 'Vector') return '<input class="inp"' + at + ' value="' + esc(v) + '" disabled placeholder="Computed by the pipeline">';
    if (dt === 'Date' && (!v || /^\d{4}-\d\d-\d\d$/.test(v))) return '<input class="inp" type="date"' + at + ' value="' + esc(v) + '">';
    if (dt === 'Number' && (!v || !isNaN(+v))) return '<input class="inp" type="number"' + at + ' value="' + esc(v) + '">';
    if (dt === 'Enum' || dt === 'Boolean') {
      var xs = dt === 'Boolean' ? (l === 'lex' ? ['true', 'false'] : ['Có', 'Không']) : enumOpts(l, type, a[0]);
      if (v && xs.indexOf(v) < 0) xs = xs.concat([v]);
      return '<select class="sel"' + at + '><option value="">Select…</option>' + xs.map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>';
    }
    if (a[0] === 'text') return '<textarea class="ta" rows="3"' + at + '>' + esc(v) + '</textarea>';
    return '<input class="inp"' + at + ' value="' + esc(v) + '">';
  }
  function fld(label, o) {
    o = o || {};
    return '<div class="kcf-f' + (o.wide ? ' wide' : '') + '"' + (o.key ? ' data-f="' + o.key + '"' : '') + '><div class="kcf-l"><label' + (o.for ? ' for="' + o.for + '"' : '') + '>' + esc(label) + (o.req ? '<span class="kcf-req" aria-label="required">*</span>' : '') + '</label>' + (o.dt ? '<span class="kcf-dt">' + esc(o.dt) + '</span>' : '') + '</div>' + o.ctl + (o.hint ? '<span class="kcf-h">' + o.hint + '</span>' : '') + '<span class="ferr"></span></div>';
  }
  function grp(title, inner, note) { return '<section class="kcf-g"><h3 class="kcf-gt">' + title + (note ? '<span class="kcf-gn">' + note + '</span>' : '') + '</h3><div class="kcf-grid">' + inner + '</div></section>'; }
  function ferr(sc, key, msg) {
    var f = sc.querySelector('[data-f="' + key + '"]'); if (!f) return;
    f.classList.toggle('is-err', !!msg); f.querySelector('.ferr').textContent = msg || '';
    if (msg) { var c = f.querySelector('input:not([type=hidden]), select, textarea'); if (c) c.focus(); }
  }
  function docOpts(k, cur) { return opts((D.DOCS[k.id] || []).slice(0, 10).map(function (d) { return [d.id, d.name]; }), cur); }
  function attrGroups(l, type, vals) {
    var at = attrs(l, type); if (!at.length) return grp('Attributes', '<p class="sm faint wide">The Entity Type "' + esc(type) + '" defines no attributes.</p>');
    var row = function (x) { return fld(x[0], { dt: x[1], wide: WIDE[x[0]], for: 'f-ea-' + esc(x[0]).replace(/\W/g, '_'), ctl: ctl(l, type, x, (vals || {})[x[0]], 'ea') }); };
    var gs = GROUPS[l + '|' + type], note = 'Empty values are flagged for review';
    if (gs) return gs.map(function (g) { return grp(g[0], at.filter(function (x) { return g[1].indexOf(x[0]) !== -1; }).map(row).join('')); }).join('');
    var own = at.filter(function (x) { return !x[2]; }), from = {};
    at.filter(function (x) { return x[2]; }).forEach(function (x) { (from[x[2]] = from[x[2]] || []).push(x); });
    return (own.length ? grp('Attributes · ' + esc(type), own.map(row).join(''), note) : '') + Object.keys(from).map(function (p) { return grp('Inherited from ' + esc(p), from[p].map(row).join('')); }).join('');
  }
  /* entity: Name, Entity type, the attributes the type defines, Source document */
  function entityDlg(k, l, id, redraw, onSaved) {
    var g = G(l), n = id ? byId(l, id) : null, types = g.ont.ents.filter(function (t) { return t.active !== false; }).map(function (t) { return t.n; });
    var t0 = n ? tn(l, n) : types[0];
    U.modal({ drawer: true, title: (n ? 'Edit Entity' : 'Add Entity') + ' – ' + LAYERS[l] + ' Layer', sub: onSaved ? 'You return to the triple with this entity selected.' : 'Stays in the candidate graph until you confirm and publish.', body:
      '<div class="kcf">' + grp('Entity', fld('Name', { req: true, wide: true, key: 'n', for: 'en-n', ctl: '<input class="inp" id="en-n" value="' + esc(n ? n.n : '') + '" placeholder="e.g. Hội đồng tín dụng Vùng">' }) +
        fld('Entity type', { req: true, key: 't', for: 'en-t', ctl: '<select class="sel" id="en-t">' + opts(types, t0) + '</select>', hint: l === 'lex' ? 'Lexical types only' : 'Semantic types from the ontology' }) +
        fld('Source document', { key: 'd', for: 'en-d', ctl: '<select class="sel" id="en-d">' + docOpts(k, n ? n.doc : 'd1') + '</select>' })) +
      '<div data-ena>' + attrGroups(l, t0, n && n.a) + '</div></div>',
      buttons: [{ label: 'Cancel' }, { label: n ? 'Save' : 'Add entity', cls: 'btn-p', fn: function (sc) {
        var nm = sc.querySelector('#en-n').value.trim(); ferr(sc, 'n', nm ? '' : 'Name is required.'); if (!nm) return false;
        var a = {}; sc.querySelectorAll('[data-ea]').forEach(function (x) { if (!x.disabled || x.value) a[x.getAttribute('data-ea')] = x.value.trim(); });
        var ty = sc.querySelector('#en-t').value, b0 = n ? JSON.parse(JSON.stringify(n)) : null; snap(l);
        var x = n || { id: (l === 'lex' ? 'LX' : 'n') + Date.now() % 100000, ch: '', x: Math.max.apply(null, g.nodes.map(function (z) { return z.x; })) + 140, y: 60 + (g.nodes.length % 7) * 60 };
        x.n = nm; x.type = l === 'lex' ? ty : tkey(ty); x.a = a; x.doc = sc.querySelector('#en-d').value; if (!n) g.nodes.push(x);
        track(k, l, n ? 'Edited' : 'Added', 'Entity', x.n, entRows(l, b0, x)); U.toast(n ? 'Entity updated' : 'Entity added');
        if (onSaved) { redraw(); onSaved(x); } else { KC.sel = { t: 'n', id: x.id }; redraw(); }
      } }],
      mount: function (sc) {
        sc.querySelector('.drawer').classList.add('kc-dr');
        sc.querySelector('#en-t').onchange = function (ev) { var cur = {}; sc.querySelectorAll('[data-ea]').forEach(function (x) { if (x.value) cur[x.getAttribute('data-ea')] = x.value; }); sc.querySelector('[data-ena]').innerHTML = attrGroups(l, ev.target.value, cur); };
        sc.querySelector('#en-n').addEventListener('input', function () { ferr(sc, 'n', ''); });
      } });
  }
  /* entity picker: search by name inside the layer, with a shortcut to add a new entity */
  function picker(key, l, val, ed) {
    var n = val && byId(l, val);
    return '<div class="kc-pk" data-pk="' + key + '"><div class="kc-pkf"><label class="search grow"><span class="sr">Search entity</span>' + I('search') + '<input class="inp" data-pkq="' + key + '" autocomplete="off" role="combobox" aria-expanded="false" placeholder="Search ' + LAYERS[l].toLowerCase() + ' entities by name" value="' + esc(n ? n.n : '') + '"></label><input type="hidden" id="' + key + '" value="' + (n ? n.id : '') + '">' +
      (ed !== false ? '<button type="button" class="btn btn-sm" data-pknew="' + key + '" title="Add a new entity and select it">' + I('plus') + 'New</button>' : '') + '</div><div class="kc-pl" role="listbox" hidden></div><span class="kc-pkt xs faint">' + (n ? esc(tn(l, n)) : '') + '</span></div>';
  }
  /* relationship / triple: Subject, Relationship type, Object, properties of the type, Source document, Evidence chunk.
     mode 'triple' = Add Triple (any subject); otherwise Add/Edit Relationship (subject given when adding from an entity) */
  function relDlg(k, l, o, redraw) {
    var g = G(l), e = o.id ? g.edges.filter(function (x) { return x.id === o.id; })[0] : null, triple = o.mode === 'triple' && !e;
    var rels = g.ont.rels.filter(function (r) { return r.active !== false && (!o.xdoc || XDOC[r.n]); }).map(function (r) { return r.n; });
    var s0 = e ? e.s : o.subject || '', o0 = e ? e.o : '', fixed = (!e && !!o.subject) || !!o.xdoc;
    function relOpts(sid, cur) {
      var s = byId(l, sid), ok = s ? g.ont.triples.filter(function (t) { return t[0] === tn(l, s); }).map(function (t) { return t[1]; }) : [];
      var a = rels.filter(function (r) { return ok.indexOf(r) !== -1; }), b = rels.filter(function (r) { return ok.indexOf(r) === -1; });
      var op = function (r) { return '<option' + (r === cur ? ' selected' : '') + '>' + esc(r) + '</option>'; };
      if (o.xdoc) return '<option value="">Select…</option>' + rels.map(op).join('');
      return '<option value="">Select…</option>' + (s && a.length ? '<optgroup label="Defined for ' + esc(tn(l, s)) + '">' + a.map(op).join('') + '</optgroup><optgroup label="Other ' + LAYERS[l].toLowerCase() + ' types">' + b.map(op).join('') + '</optgroup>' : rels.map(op).join(''));
    }
    function props(r, vals) {
      var rt = rel(l, r);
      return rt && rt.props.length ? grp('Properties · ' + esc(r), rt.props.map(function (p) { return fld(p[0], { dt: p[1], for: 'f-rp-' + esc(p[0]).replace(/\W/g, '_'), ctl: ctl(l, '', p, (vals || {})[p[0]], 'rp') }); }).join('')) : '';
    }
    var sub = fixed ? '<div class="kc-fix"><span class="tdot ' + tk(l, tn(l, byId(l, s0))) + '"></span><b>' + esc(byId(l, s0).n) + '</b><span class="xs faint">' + esc(tn(l, byId(l, s0))) + '</span></div><input type="hidden" id="tr-s" value="' + s0 + '">' : picker('tr-s', l, s0);
    var title = o.xdoc ? 'Edit cross-document link – Lexical Layer' : (triple ? 'Add Triple' : e ? 'Edit Relationship' : 'Add Relationship') + ' – ' + LAYERS[l] + ' Layer';
    var objCtl = o.xdoc ? '<select class="sel" id="tr-o">' + g.nodes.filter(function (n) { return n.type === 'Document' && n.id !== s0; }).map(function (n) { return '<option value="' + n.id + '"' + (n.id === o0 ? ' selected' : '') + '>' + esc(n.n) + '</option>'; }).join('') + '</select>' : picker('tr-o', l, o0);
    var sc0 = U.modal({ drawer: true, title: title, sub: 'Stays in the candidate graph until you confirm and publish.', body:
      '<div class="kcf">' + grp(triple ? 'Triple' : 'Relationship',
        fld('Subject', { req: true, wide: true, key: 's', ctl: sub }) +
        fld('Relationship', { req: true, wide: true, key: 'r', for: 'tr-r', ctl: '<select class="sel" id="tr-r">' + relOpts(s0, e ? e.r : '') + '</select>', hint: o.xdoc ? 'Cross-document links only: replaces, amends, based_on, supplements' : l === 'lex' ? 'Lexical relationship types only' : 'Semantic relationship types from the ontology' }) +
        fld('Object', { req: true, wide: true, key: 'o', ctl: objCtl, hint: o.xdoc ? 'Documents only' : '' }) +
        '<div class="kc-warn wide" data-trw hidden></div>') +
      '<div data-trp>' + props(e ? e.r : '', e && e.a) + '</div>' +
      grp('Source / Evidence', fld('Source document', { key: 'd', for: 'tr-d', ctl: '<select class="sel" id="tr-d">' + docOpts(k, e ? e.doc : (byId(l, s0) || {}).doc || 'd1') + '</select>' }) +
        fld('Evidence chunk', { key: 'c', for: 'tr-c', ctl: '<select class="sel" id="tr-c"><option value="">None</option>' + opts(D.CHUNKS.map(function (c) { return [c.id, c.id + ' · ' + c.h]; }), e ? e.ch : '') + '</select>' }) +
        '<blockquote class="kc-ev sm wide" data-trev hidden></blockquote>') + '</div>',
      buttons: [{ label: 'Cancel' }, { label: e ? 'Save' : triple ? 'Add triple' : 'Add relationship', cls: 'btn-p', fn: function (sc) {
        var s = sc.querySelector('#tr-s').value, ob = sc.querySelector('#tr-o').value, r = sc.querySelector('#tr-r').value, bad = false;
        ferr(sc, 's', s ? '' : 'Choose the subject entity.'); ferr(sc, 'r', r ? '' : 'Choose a relationship type.');
        ferr(sc, 'o', !ob ? 'Choose the object entity.' : ob === s && r !== 'next_chunk' ? 'Subject and object must be different.' : '');
        if (!s || !r || !ob || (ob === s && r !== 'next_chunk')) bad = true;
        if (bad) { var f = sc.querySelector('.kcf-f.is-err'); if (f) f.scrollIntoView({ block: 'nearest' }); return false; }
        var a = {}; sc.querySelectorAll('[data-rp]').forEach(function (x) { if (x.value.trim()) a[x.getAttribute('data-rp')] = x.value.trim(); });
        var b0 = e ? JSON.parse(JSON.stringify(e)) : null; snap(l);
        var x = e || { id: l + 'e' + Date.now() % 100000 }; x.s = s; x.o = ob; x.r = r; x.a = a; x.doc = sc.querySelector('#tr-d').value; x.ch = sc.querySelector('#tr-c').value; if (!e) g.edges.push(x);
        KC.sel = { t: 'e', id: x.id }; track(k, l, e ? 'Edited' : 'Added', 'Relationship', byId(l, s).n + ' — ' + r + ' → ' + byId(l, ob).n, relRows(l, b0, x)); U.toast(e ? 'Relationship updated' : triple ? 'Triple added' : 'Relationship added'); redraw();
      } }],
      mount: function (sc) {
        sc.querySelector('.drawer').classList.add('kc-dr');
        function check() {
          var s = byId(l, sc.querySelector('#tr-s').value), ob = byId(l, sc.querySelector('#tr-o').value), r = sc.querySelector('#tr-r').value, w = sc.querySelector('[data-trw]');
          var ok = !s || !ob || !r || allowed(l, s, r, ob); w.hidden = ok; w.innerHTML = ok ? '' : I('alert') + '<span>' + esc(tn(l, s)) + ' → ' + esc(r) + ' → ' + esc(tn(l, ob)) + ' is not defined in the ' + LAYERS[l].toLowerCase() + ' ontology. It will fail validation when you re-run, unless you add it in Ontology.</span>';
          var c = D.CHUNKS.filter(function (x) { return x.id === sc.querySelector('#tr-c').value; })[0], ev = sc.querySelector('[data-trev]'); ev.hidden = !c; ev.textContent = c ? c.t : '';
        }
        function pick(key, n) {
          var box = sc.querySelector('[data-pk="' + key + '"]'); if (!box) return;
          box.querySelector('#' + key).value = n ? n.id : ''; box.querySelector('[data-pkq]').value = n ? n.n : ''; box.querySelector('.kc-pkt').textContent = n ? tn(l, n) : '';
          box.querySelector('.kc-pl').hidden = true; ferr(sc, key === 'tr-s' ? 's' : 'o', '');
          if (key === 'tr-s') { var rs = sc.querySelector('#tr-r'), cur = rs.value; rs.innerHTML = relOpts(n ? n.id : '', cur); }
          check();
        }
        /* preferred object types for the chosen relationship come first in the list */
        function want(key) { if (key !== 'tr-o') return null; var s = byId(l, sc.querySelector('#tr-s').value), r = sc.querySelector('#tr-r').value; return s && r ? g.ont.triples.filter(function (t) { return t[0] === tn(l, s) && t[1] === r; }).map(function (t) { return t[2]; }) : null; }
        function list(key) {
          var box = sc.querySelector('[data-pk="' + key + '"]'), q = norm(box.querySelector('[data-pkq]').value.trim()), w = want(key), cur = box.querySelector('#' + key).value;
          if (cur && byId(l, cur) && byId(l, cur).n === box.querySelector('[data-pkq]').value) q = '';
          var ns = g.nodes.filter(function (n) { return !q || norm(n.n).indexOf(q) !== -1; });
          if (w && w.length) ns.sort(function (a, b) { return (w.indexOf(tn(l, b)) !== -1) - (w.indexOf(tn(l, a)) !== -1); });
          var pl = box.querySelector('.kc-pl');
          pl.innerHTML = ns.slice(0, 40).map(function (n) { var fit = !w || !w.length || w.indexOf(tn(l, n)) !== -1; return '<button type="button" role="option" class="kc-pi' + (fit ? '' : ' is-off') + (n.id === cur ? ' is-cur' : '') + '" data-pki="' + n.id + '"><span class="tdot ' + tk(l, tn(l, n)) + '"></span><span class="grow">' + esc(n.n) + '</span><span class="xs faint">' + esc(tn(l, n)) + '</span></button>'; }).join('') || '<div class="xs faint" style="padding:8px 10px">No entity matches. Use New to add one.</div>';
          pl.hidden = false; box.querySelector('[data-pkq]').setAttribute('aria-expanded', 'true');
        }
        sc.addEventListener('focusin', function (ev) { var q = ev.target.closest('[data-pkq]'); if (q) list(q.getAttribute('data-pkq')); });
        sc.addEventListener('input', function (ev) { var q = ev.target.closest('[data-pkq]'); if (q) { q.parentNode.parentNode.querySelector('input[type=hidden]').value = ''; list(q.getAttribute('data-pkq')); } });
        sc.addEventListener('keydown', function (ev) { var q = ev.target.closest('[data-pkq]'); if (!q) return; var key = q.getAttribute('data-pkq'), box = sc.querySelector('[data-pk="' + key + '"]'); if (ev.key === 'Enter') { ev.preventDefault(); var f = box.querySelector('[data-pki]'); if (f) pick(key, byId(l, f.getAttribute('data-pki'))); } if (ev.key === 'Escape' && !box.querySelector('.kc-pl').hidden) { ev.stopPropagation(); box.querySelector('.kc-pl').hidden = true; } });
        sc.addEventListener('mousedown', function (ev) { var b = ev.target.closest('[data-pki]'); if (b) { ev.preventDefault(); pick(b.closest('[data-pk]').getAttribute('data-pk'), byId(l, b.getAttribute('data-pki'))); } });
        sc.addEventListener('focusout', function (ev) { var box = ev.target.closest && ev.target.closest('[data-pk]'); if (box) setTimeout(function () { if (!box.contains(document.activeElement)) { box.querySelector('.kc-pl').hidden = true; var id = box.querySelector('input[type=hidden]').value, n = id && byId(l, id); box.querySelector('[data-pkq]').value = n ? n.n : ''; } }, 120); });
        sc.addEventListener('click', function (ev) { var b = ev.target.closest('[data-pknew]'); if (b) { var key = b.getAttribute('data-pknew'); entityDlg(k, l, null, redraw, function (x) { pick(key, x); }); } });
        sc.addEventListener('change', function (ev) { if (ev.target.id === 'tr-r') { ferr(sc, 'r', ''); var cur = {}; sc.querySelectorAll('[data-rp]').forEach(function (x) { if (x.value) cur[x.getAttribute('data-rp')] = x.value; }); sc.querySelector('[data-trp]').innerHTML = props(ev.target.value, cur); } check(); });
        check();
      } });
    return sc0;
  }

  /* =================== Ontology =================== */
  /* Ontology: two sections (Entity Types, Triple), a compact table and a Detail Inspector beside it; add/edit in drawers */
  function ont(body, k, ed, redraw) {
    var l = KC.layer, O = G(l).ont, q = norm(KC.oq.trim()), sys = l === 'lex', sec = KC.osec, S = KC.osel;
    ed = ed && !sys; /* Lexical types and triples are defined by the system and cannot be edited */
    var cnt = function (t) { return G(l).edges.filter(function (e) { var s = byId(l, e.s), o = byId(l, e.o); return s && o && e.r === t[1] && tn(l, s) === t[0] && tn(l, o) === t[2]; }).length; };
    var ninst = function (name) { return G(l).nodes.filter(function (n) { return tn(l, n) === name; }).length; };
    var ents = O.ents.filter(function (t) { return !q || norm(t.n).indexOf(q) !== -1; });
    var trs = O.triples.map(function (t, i) { return { t: t, i: i }; }).filter(function (x) { return !q || norm(x.t.join(' ')).indexOf(q) !== -1; });
    if (S && S.t === 'ent' && !ent(l, S.id)) S = KC.osel = null;
    if (S && S.t === 'tri' && !O.triples[S.i]) S = KC.osel = null;
    var tb = '<div class="toolbar">' + laySel() + '<div class="seg" role="group" aria-label="Ontology section"><button type="button" data-kos="ent" aria-pressed="' + (sec === 'ent') + '">Entity Types <span class="cnt-chip">' + O.ents.length + '</span></button><button type="button" data-kos="tri" aria-pressed="' + (sec === 'tri') + '">Triple <span class="cnt-chip">' + O.triples.length + '</span></button></div>' +
      '<label class="search"><span class="sr">Search by type name</span>' + I('search') + '<input class="inp" id="ko-q" placeholder="Search ' + (sec === 'ent' ? 'entity types' : 'triples') + ' by type name" value="' + esc(KC.oq) + '"></label><span class="grow"></span>' +
      (ed ? (sec === 'ent' ? '<button type="button" class="btn btn-p" data-koaddn>' + I('plus') + 'Add Entity Type</button>' : '<button type="button" class="btn btn-p" data-koadde>' + I('plus') + 'Add Triple</button>') : sys ? '<span class="pill">' + I('lock') + 'System-defined · read-only</span>' : '') + '</div>';
    var act = function (edAttr, delAttr, label, canDel) { return '<td class="act">' + (ed ? '<button type="button" class="btn btn-g btn-i btn-sm" ' + edAttr + ' aria-label="Edit ' + esc(label) + '" title="Edit">' + I('edit') + '</button>' + (canDel ? '<button type="button" class="btn btn-g btn-i btn-sm" ' + delAttr + ' aria-label="Delete ' + esc(label) + '" title="Delete">' + I('trash') + '</button>' : '') : '') + '</td>'; };
    var table;
    if (sec === 'ent') {
      table = '<div class="cc-ph"><b class="grow">Entity Types <span class="cnt-chip">' + (q ? ents.length + ' / ' + O.ents.length : O.ents.length) + '</span></b></div><div class="kc-tbl"><table class="tbl kc-otbl"><thead><tr><th>Name</th><th>Description</th><th><span class="sr">Actions</span></th></tr></thead><tbody>' + (ents.map(function (t) {
        return '<tr class="click' + (S && S.t === 'ent' && S.id === t.n ? ' is-sel' : '') + (t.active === false ? ' is-off' : '') + '" data-kot="' + esc(t.n) + '"><td class="nm"><span class="tdot ' + tk(l, t.n) + '"></span>' + esc(t.n) + '</td><td class="sm muted">' + (t.d ? esc(t.d) : '<span class="faint">—</span>') + '</td>' + act('data-koen="' + esc(t.n) + '"', 'data-kodn="' + esc(t.n) + '"', t.n, !t.sys) + '</tr>';
      }).join('') || '<tr><td colspan="3"><div class="empty sm"><b>No entity types match "' + esc(KC.oq) + '"</b></div></td></tr>') + '</tbody></table></div>';
    } else {
      table = '<div class="cc-ph"><b class="grow">Triple <span class="cnt-chip">' + (q ? trs.length + ' / ' + O.triples.length : O.triples.length) + '</span></b></div><div class="kc-tbl"><table class="tbl kc-otbl"><thead><tr><th>Name</th><th>Description</th><th><span class="sr">Actions</span></th></tr></thead><tbody>' + (trs.map(function (x) {
        var t = x.t, rt = rel(l, t[1]) || {};
        return '<tr class="click' + (S && S.t === 'tri' && S.i === x.i ? ' is-sel' : '') + (rt.active === false ? ' is-off' : '') + '" data-kor="' + x.i + '"><td class="nm"><div class="kc-tn"><span class="tdot ' + tk(l, t[0]) + '"></span>' + esc(t[0]) + '<span class="pill acc">' + esc(t[1]) + '</span><span class="tdot ' + tk(l, t[2]) + '"></span>' + esc(t[2]) + '</div></td><td class="sm muted">' + (rt.d ? esc(rt.d) : '<span class="faint">—</span>') + '</td>' + act('data-koe="' + x.i + '"', 'data-kod="' + x.i + '"', t.join(' → '), !sys) + '</tr>';
      }).join('') || '<tr><td colspan="3"><div class="empty sm"><b>No triples match "' + esc(KC.oq) + '"</b></div></td></tr>') + '</tbody></table></div>';
    }
    /* type graph: entity types as nodes, triples and inheritance as edges */
    var tnodes = U.ring(O.ents.map(function (t) { return { id: 'T:' + t.n, n: t.n, k: tk(l, t.n) + (t.active === false ? ' is-ctx' : '') + (t.pii ? ' is-warn' : ''), r: 12 }; }), 760, 420);
    var tedges = O.triples.map(function (t, i) { return { id: 'r' + i, s: 'T:' + t[0], o: 'T:' + t[2], r: t[1] }; }).filter(function (e) { return e.s !== e.o; });
    O.ents.forEach(function (t) { (t.parents || []).forEach(function (p) { tedges.push({ id: 'inh:' + t.n, s: 'T:' + t.n, o: 'T:' + p, r: 'inherits', cls: 'is-inh' }); }); });
    var gsel = S ? (S.t === 'tri' ? { t: 'e', id: 'r' + S.i } : { t: 'n', id: 'T:' + S.id }) : null;
    var pv = U.graph({ nodes: tnodes, edges: tedges, w: 760, h: 420, sel: gsel, onSelect: function (t, id) { if (t === 'n') { KC.osec = 'ent'; KC.osel = { t: 'ent', id: id.slice(2) }; } else if (/^r\d+$/.test(id)) { KC.osec = 'tri'; KC.osel = { t: 'tri', i: +id.slice(1) }; } redraw(); } });
    body.innerHTML = tb + '<div class="kc-split"><section class="panel kc-tp">' + table + '</section>' +
      '<aside class="panel kc-gp"><div class="cc-ph"><b class="grow">' + (S ? 'Detail inspector' : 'Ontology preview') + '</b><span class="xs faint">' + O.ents.length + ' entity types · ' + O.triples.length + ' triples</span><button type="button" class="btn btn-g btn-i btn-sm" data-koexp aria-label="Expand graph" title="Expand">' + I('ext') + '</button></div>' +
      (S ? '<div class="kc-det kc-insp">' + inspector(k, l, ed, S, cnt, ninst) + '</div>' : '') +
      '<div class="kc-gb' + (S ? ' is-sub' : '') + '">' + (S ? '<div class="xs faint" style="margin-bottom:6px">Ontology preview</div>' : '') + pv.html + '<div class="kc-leg"><span><i class="lg-line"></i>Triple</span><span><i class="lg-line dash"></i>Inherits from</span><span><span class="tdot k5" style="opacity:.45"></span>Inactive</span></div></div>' +
      (!S ? '<div class="empty sm" style="padding:0 14px 14px"><span>Select ' + (sec === 'ent' ? 'an entity type' : 'a triple') + ' to see its complete details.</span></div>' : '') +
      (sys ? '<p class="xs faint" style="padding:0 14px 14px">' + I('lock') + ' Lexical entity types and triples are defined by the system and cannot be edited.</p>' : '') + '</aside></div>';
    pv.mount(body);
    var qi = body.querySelector('#ko-q'); qi.addEventListener('input', function (e) { KC.oq = e.target.value; redraw(); var n = document.getElementById('ko-q'); n.focus(); n.setSelectionRange(KC.oq.length, KC.oq.length); });
    function delEnt(nm) {
      var t = ent(l, nm);
      U.confirm({ title: 'Delete ' + esc(t.n) + '?', text: 'The type and the triples that use it are removed from the ontology.', ok: 'Delete', danger: true, fn: function () { O.ents.splice(O.ents.indexOf(t), 1); O.triples = O.triples.filter(function (x) { return x[0] !== t.n && x[2] !== t.n; }); O.ents.forEach(function (x) { x.parents = (x.parents || []).filter(function (p) { return p !== t.n; }); }); KC.osel = null; ontTrack(k, l, 'Deleted', 'Entity type ' + t.n); U.toast('Entity type deleted'); redraw(); } });
    }
    function delTri(i) {
      var t = O.triples[i];
      U.confirm({ title: 'Delete triple?', text: '"' + esc(t.join(' → ')) + '" is removed from the ontology. Instances that use it fail validation when the ontology is applied.', ok: 'Delete', danger: true, fn: function () { O.triples.splice(i, 1); if (!O.triples.some(function (x) { return x[1] === t[1]; })) O.rels = O.rels.filter(function (r) { return r.n !== t[1]; }); KC.osel = null; ontTrack(k, l, 'Deleted', 'Triple ' + t.join(' → ')); U.toast('Triple deleted'); redraw(); } });
    }
    body.onclick = function (e) {
      var b;
      if (e.target.closest('[data-koexp]')) { var og = body.querySelector('.kc-gb [data-graph]').cloneNode(true); U.modal({ wide: true, title: 'Ontology preview · ' + LAYERS[l] + ' layer', sub: O.ents.length + ' entity types · ' + O.triples.length + ' triples', body: '<div class="kc-big"></div>' }); var hb = document.querySelector('.modal .kc-big'); if (hb) { U.gzReset(og); hb.appendChild(og); } return; }
      if ((b = e.target.closest('[data-kos]'))) { KC.osec = b.getAttribute('data-kos'); KC.osel = null; redraw(); return; }
      if (e.target.closest('[data-koaddn]')) return entTypeDlg(k, l, null, redraw);
      if (e.target.closest('[data-koadde]')) return relTypeDlg(k, l, null, redraw);
      if ((b = e.target.closest('[data-koen]'))) return entTypeDlg(k, l, b.getAttribute('data-koen'), redraw);
      if ((b = e.target.closest('[data-kodn]'))) return delEnt(b.getAttribute('data-kodn'));
      if ((b = e.target.closest('[data-koe]'))) return relTypeDlg(k, l, +b.getAttribute('data-koe'), redraw);
      if ((b = e.target.closest('[data-kod]'))) return delTri(+b.getAttribute('data-kod'));
      if ((b = e.target.closest('[data-kogo]'))) { KC.osec = 'ent'; KC.osel = { t: 'ent', id: b.getAttribute('data-kogo') }; redraw(); return; }
      if ((b = e.target.closest('[data-kogt]'))) { KC.osec = 'tri'; KC.osel = { t: 'tri', i: +b.getAttribute('data-kogt') }; redraw(); return; }
      if (e.target.closest('[data-kodx]')) { KC.osel = null; redraw(); return; }
      if ((b = e.target.closest('[data-kot]'))) { KC.osel = { t: 'ent', id: b.getAttribute('data-kot') }; redraw(); return; }
      if ((b = e.target.closest('[data-kor]'))) { KC.osel = { t: 'tri', i: +b.getAttribute('data-kor') }; redraw(); }
    };
  }
  /* Detail inspector: every stored field of the selected type */
  function inspector(k, l, ed, S, cnt, ninst) {
    var O = G(l).ont, sec = function (t, inner) { return '<section class="kc-is"><h3 class="kcf-gt">' + t + '</h3>' + inner + '</section>'; };
    var close = '<button type="button" class="btn btn-g btn-i btn-sm" data-kodx aria-label="Clear selection">' + I('x') + '</button>';
    var ptable = function (list, from) { return list.length ? '<table class="tbl kc-ptbl"><thead><tr><th>Name</th><th>Data type</th>' + (from ? '<th>From</th>' : '') + '</tr></thead><tbody>' + list.map(function (a) { return '<tr><td>' + esc(a[0]) + '</td><td class="sm muted">' + esc(a[1]) + '</td>' + (from ? '<td class="sm muted">' + (a[2] ? esc(a[2]) : 'This type') + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table>' : '<p class="sm faint">None defined</p>'; };
    if (S.t === 'ent') {
      var t = ent(l, S.id), at = attrs(l, t.n), kids = O.ents.filter(function (x) { return (x.parents || []).indexOf(t.n) !== -1; }).map(function (x) { return x.n; });
      var used = O.triples.map(function (x, i) { return { x: x, i: i }; }).filter(function (y) { return y.x[0] === t.n || y.x[2] === t.n; });
      return '<div class="kc-dh"><span class="tdot ' + tk(l, t.n) + '"></span><div class="grow" style="min-width:0"><div class="xs faint">Entity Type · ' + LAYERS[l] + ' layer' + (t.sys ? ' · system type' : '') + '</div><b>' + esc(t.n) + '</b></div>' + (ed ? '<button type="button" class="btn btn-sm" data-koen="' + esc(t.n) + '">' + I('edit') + 'Edit</button>' : '') + close + '</div>' +
        sec('Overview', '<dl class="kc-attrs"><dt>Description</dt><dd>' + (t.d ? esc(t.d) : '<span class="faint">—</span>') + '</dd><dt>Status</dt><dd>' + U.st(t.active === false ? 'Inactive' : 'Active') + '</dd><dt>PII</dt><dd>' + (t.pii ? '<span class="pill warn kc-pii">PII</span> Values masked for roles without PII access' : 'No') + '</dd><dt>Instances</dt><dd>' + ninst(t.n) + '</dd></dl>') +
        sec('Inheritance', '<dl class="kc-attrs"><dt>Inherits from</dt><dd>' + ((t.parents || []).length ? t.parents.map(function (p) { return '<button type="button" class="lnk" data-kogo="' + esc(p) + '">' + esc(p) + '</button>'; }).join(', ') : '<span class="faint">—</span>') + '</dd><dt>Inherited by</dt><dd>' + (kids.length ? kids.map(function (p) { return '<button type="button" class="lnk" data-kogo="' + esc(p) + '">' + esc(p) + '</button>'; }).join(', ') : '<span class="faint">—</span>') + '</dd></dl>') +
        sec('Attributes · ' + at.length, ptable(at, true) + '<p class="xs faint" style="margin-top:6px">Empty values on instances are flagged for review.</p>') +
        sec('Used in triples · ' + used.length, used.length ? '<div class="kc-ul">' + used.map(function (y) { return '<button type="button" class="kc-tn lnk-row" data-kogt="' + y.i + '">' + esc(y.x[0]) + '<span class="pill acc">' + esc(y.x[1]) + '</span>' + esc(y.x[2]) + '</button>'; }).join('') + '</div>' : '<p class="sm faint">Not used in any triple</p>');
    }
    var tr = O.triples[S.i], rt = rel(l, tr[1]) || { n: tr[1], d: '', props: [], active: true }, same = O.triples.map(function (x, i) { return { x: x, i: i }; }).filter(function (y) { return y.x[1] === tr[1] && y.i !== S.i; });
    return '<div class="kc-dh"><span class="pill acc">' + esc(tr[1]) + '</span><div class="grow" style="min-width:0"><div class="xs faint">Triple · ' + LAYERS[l] + ' layer' + (rt.sys ? ' · system type' : '') + '</div><b class="sm">' + esc(tr.join(' → ')) + '</b></div>' + (ed ? '<button type="button" class="btn btn-sm" data-koe="' + S.i + '">' + I('edit') + 'Edit</button>' : '') + close + '</div>' +
      sec('Overview', '<dl class="kc-attrs"><dt>Relationship</dt><dd>' + esc(rt.n) + '</dd><dt>Description</dt><dd>' + (rt.d ? esc(rt.d) : '<span class="faint">—</span>') + '</dd><dt>Status</dt><dd>' + U.st(rt.active === false ? 'Inactive' : 'Active') + '</dd><dt>Instances</dt><dd>' + cnt(tr) + '</dd></dl>') +
      sec('Constraints', '<dl class="kc-attrs"><dt>Source entity type</dt><dd><button type="button" class="lnk" data-kogo="' + esc(tr[0]) + '"><span class="tdot ' + tk(l, tr[0]) + '"></span>' + esc(tr[0]) + '</button></dd><dt>Target entity type</dt><dd><button type="button" class="lnk" data-kogo="' + esc(tr[2]) + '"><span class="tdot ' + tk(l, tr[2]) + '"></span>' + esc(tr[2]) + '</button></dd></dl>') +
      sec('Relationship properties · ' + rt.props.length, ptable(rt.props) + '<p class="xs faint" style="margin-top:6px">Empty values on instances are flagged for review.</p>') +
      (same.length ? sec('Same relationship in other triples', '<div class="kc-ul">' + same.map(function (y) { return '<button type="button" class="kc-tn lnk-row" data-kogt="' + y.i + '">' + esc(y.x[0]) + '<span class="pill acc">' + esc(y.x[1]) + '</span>' + esc(y.x[2]) + '</button>'; }).join('') + '</div>') : '');
  }
  function propRows(list) { return (list.length ? list : [['', 'Text']]).map(function (p) { return '<div class="kc-arow" data-arow><input class="inp inp-sm grow" placeholder="Name" value="' + esc(p[0]) + '" aria-label="Attribute name"><select class="sel sel-sm" aria-label="Data type">' + opts(ODT, p[1]) + '</select><button type="button" class="btn btn-g btn-i btn-sm" data-arm aria-label="Remove">' + I('x') + '</button></div>'; }).join(''); }
  function readRows(sc) { return [].slice.call(sc.querySelectorAll('[data-arow]')).map(function (r) { return [r.querySelector('input').value.trim(), r.querySelector('select').value]; }).filter(function (p) { return p[0]; }); }
  function rowEvents(sc) {
    sc.addEventListener('click', function (e) {
      if (e.target.closest('[data-aadd]')) { var box = e.target.closest('.fld').querySelector('[data-arows]'); box.insertAdjacentHTML('beforeend', propRows([['', 'Text']])); var ins = box.querySelectorAll('input'); ins[ins.length - 1].focus(); }
      var b = e.target.closest('[data-arm]'); if (b) b.closest('[data-arow]').remove();
      var s = e.target.closest('.switch'); if (s) s.setAttribute('aria-checked', s.getAttribute('aria-checked') !== 'true');
      var c = e.target.closest('[data-par]'); if (c) c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true');
    });
  }
  function sw(id, on, label, hint) { return '<div class="kcf-sw wide"><div class="grow"><label for="' + id + '" style="font-weight:500">' + label + '</label><div class="xs faint">' + hint + '</div></div><button type="button" class="switch" role="switch" id="' + id + '" aria-checked="' + !!on + '" aria-label="' + label + '"></button></div>'; }
  function rowsFld(label, hint, list, addLabel) { return '<div class="fld wide"><span class="kcf-h" style="margin-bottom:6px">' + hint + '</span><div class="kc-ahead"><span>Name</span><span>Data type</span></div><div data-arows class="kc-arows">' + propRows(list) + '</div><button type="button" class="btn btn-sm" data-aadd style="align-self:flex-start">' + I('plus') + addLabel + '</button></div>'; }
  function entTypeDlg(k, l, name, redraw) {
    var O = G(l).ont, t = name ? ent(l, name) : null, sys = t && t.sys;
    var inh = t ? attrs(l, t.n).filter(function (a) { return a[2]; }) : [];
    U.modal({ drawer: true, title: (t ? 'Edit Entity Type' : 'Add Entity Type') + ' – ' + LAYERS[l] + ' Layer', sub: (sys ? 'System type: name is fixed. ' : '') + 'Apply the ontology to update instances.', body:
      '<div class="kcf">' + grp('Entity Type', fld('Name', { req: true, wide: true, key: 'n', for: 'et-n', ctl: '<input class="inp" id="et-n" value="' + esc(t ? t.n : '') + '" placeholder="e.g. Tài sản bảo đảm"' + (sys ? ' disabled' : '') + '>' }) +
        fld('Description', { wide: true, for: 'et-d', ctl: '<textarea class="ta" id="et-d" rows="2">' + esc(t ? t.d : '') + '</textarea>' })) +
      grp('Status', sw('et-a', t ? t.active !== false : true, 'Active', 'Inactive types are kept but not extracted or used in validation') + sw('et-p', t && t.pii, 'PII', 'Values are personal data: masked in Explorer and the APIs for roles without PII access')) +
      grp('Inheritance', '<div class="fld wide"><span class="kcf-h" style="margin-bottom:6px">Choose existing Entity Types. Their attributes are inherited.</span><div class="kc-par">' + (O.ents.filter(function (x) { return !t || x.n !== t.n; }).map(function (x) { return '<button type="button" class="gchip" data-par="' + esc(x.n) + '" aria-pressed="' + !!(t && t.parents && t.parents.indexOf(x.n) !== -1) + '"><span class="tdot ' + tk(l, x.n) + '"></span>' + esc(x.n) + '</button>'; }).join('') || '<span class="sm faint">No other types yet</span>') + '</div>' +
        (inh.length ? '<div class="kc-inh" style="margin-top:10px">' + inh.map(function (a) { return '<span class="tag">' + esc(a[0]) + ' · ' + a[1] + ' <span class="faint">from ' + esc(a[2]) + '</span></span>'; }).join('') + '</div>' : '') + '</div>') +
      grp('Attributes', rowsFld('Attributes', 'Every instance of this type gets a value for each attribute when the pipeline runs. Empty values are flagged for review.', t ? t.props : [], 'Add attribute')) + '</div>',
      buttons: [{ label: 'Cancel' }].concat(t && !sys ? [{ label: 'Delete type', cls: 'btn-g btn-d', fn: function () { setTimeout(function () { U.confirm({ title: 'Delete ' + esc(t.n) + '?', text: 'The type and the triples that use it are removed from the ontology.', ok: 'Delete', danger: true, fn: function () { O.ents.splice(O.ents.indexOf(t), 1); O.triples = O.triples.filter(function (x) { return x[0] !== t.n && x[2] !== t.n; }); O.ents.forEach(function (x) { x.parents = (x.parents || []).filter(function (p) { return p !== t.n; }); }); KC.osel = null; ontTrack(k, l, 'Deleted', 'Entity type ' + t.n); U.toast('Entity type deleted'); redraw(); } }); }); } }] : []).concat([{ label: t ? 'Save' : 'Add Entity Type', cls: 'btn-p', fn: function (sc) {
        var nm = sc.querySelector('#et-n').value.trim();
        if (!nm) { ferr(sc, 'n', 'Name is required.'); return false; }
        if (!t && ent(l, nm)) { ferr(sc, 'n', 'An Entity Type named "' + nm + '" already exists.'); return false; }
        var x = t || { props: [] }, old = x.n;
        x.n = nm; x.d = sc.querySelector('#et-d').value.trim(); x.active = sc.querySelector('#et-a').getAttribute('aria-checked') === 'true'; x.pii = sc.querySelector('#et-p').getAttribute('aria-checked') === 'true';
        x.parents = [].slice.call(sc.querySelectorAll('[data-par][aria-pressed="true"]')).map(function (b) { return b.getAttribute('data-par'); }); x.props = readRows(sc);
        if (!t) { O.ents.push(x); if (l === 'sem') tkey(nm); }
        else if (old !== nm) { O.triples.forEach(function (tr) { if (tr[0] === old) tr[0] = nm; if (tr[2] === old) tr[2] = nm; }); O.ents.forEach(function (y) { y.parents = (y.parents || []).map(function (p) { return p === old ? nm : p; }); }); for (var key in D.TYPES) if (D.TYPES[key].label === old) D.TYPES[key].label = nm; }
        KC.osec = 'ent'; KC.osel = { t: 'ent', id: nm }; ontTrack(k, l, t ? 'Edited' : 'Added', 'Entity type ' + nm); U.toast((t ? 'Saved' : 'Entity Type added') + '. Apply the ontology to update instances.'); redraw();
      } }]), mount: function (sc) { sc.querySelector('.drawer').classList.add('kc-dr'); rowEvents(sc); sc.querySelector('#et-n').addEventListener('input', function () { ferr(sc, 'n', ''); }); } });
  }
  function relTypeDlg(k, l, i, redraw) {
    var O = G(l).ont, tr = i != null ? O.triples[i] : null, rt = tr ? rel(l, tr[1]) || { n: tr[1], d: '', props: [], active: true } : null, en = O.ents.map(function (x) { return x.n; }), sys = rt && rt.sys;
    /* source / target: one or more entity types; each pair becomes its own triple */
    function multi(key, cur) { return '<div class="kc-par" role="group" data-rtm="' + key + '">' + en.map(function (x) { return '<button type="button" class="gchip" data-rtc="' + esc(x) + '" aria-pressed="' + (cur.indexOf(x) !== -1) + '"' + (sys ? ' disabled' : '') + '><span class="tdot ' + tk(l, x) + '"></span>' + esc(x) + '</button>'; }).join('') + '</div>'; }
    function picked(sc, key) { return [].slice.call(sc.querySelectorAll('[data-rtm="' + key + '"] [aria-pressed="true"]')).map(function (b) { return b.getAttribute('data-rtc'); }); }
    U.modal({ drawer: true, title: (tr ? 'Edit Triple' : 'Add Triple') + ' – ' + LAYERS[l] + ' Layer', sub: (sys ? 'System type: relationship and entity types are fixed. ' : '') + 'Apply the ontology to update instances.', body:
      '<div class="kcf">' + grp('Triple', fld('Relationship', { req: true, wide: true, key: 'n', for: 'rt-n', ctl: '<input class="inp" id="rt-n" value="' + esc(rt ? rt.n : '') + '" placeholder="e.g. Bảo đảm bởi"' + (sys ? ' disabled' : '') + '>', hint: 'The relationship name used by instances of this triple' }) +
        fld('Source entity type', { req: true, wide: true, key: 's', ctl: multi('s', tr ? [tr[0]] : []), hint: 'Choose one or more' }) +
        fld('Target entity type', { req: true, wide: true, key: 'o', ctl: multi('o', tr ? [tr[2]] : []), hint: 'Choose one or more. A triple is created for each source and target pair.' }) +
        '<div class="kcf-h wide" data-rtsum></div>' +
        fld('Description', { wide: true, for: 'rt-d', ctl: '<textarea class="ta" id="rt-d" rows="2">' + esc(rt ? rt.d : '') + '</textarea>' })) +
      grp('Status', sw('rt-a', rt ? rt.active !== false : true, 'Active', 'Inactive relationships are not extracted')) +
      grp('Relationship properties', rowsFld('Relationship properties', 'Every relationship of this triple gets a value for each property when the pipeline runs. Empty values are flagged for review.', rt ? rt.props : [], 'Add property')) + '</div>',
      buttons: [{ label: 'Cancel' }, { label: tr ? 'Save' : 'Add Triple', cls: 'btn-p', fn: function (sc) {
        var nm = sc.querySelector('#rt-n').value.trim(), ss = picked(sc, 's'), os = picked(sc, 'o');
        ferr(sc, 'n', nm ? '' : 'Relationship is required.'); ferr(sc, 's', ss.length ? '' : 'Choose at least one source entity type.'); ferr(sc, 'o', os.length ? '' : 'Choose at least one target entity type.');
        if (!nm || !ss.length || !os.length) return false;
        var x = rel(l, nm) || (rt && rel(l, rt.n)) || null;
        if (!x) { x = { n: nm, props: [] }; O.rels.push(x); }
        if (rt && x.n !== nm) { var old = x.n; O.triples.forEach(function (t2) { if (t2[1] === old) t2[1] = nm; }); G(l).edges.forEach(function (e) { if (e.r === old) e.r = nm; }); }
        x.n = nm; x.d = sc.querySelector('#rt-d').value.trim(); x.active = sc.querySelector('#rt-a').getAttribute('aria-checked') === 'true'; x.props = readRows(sc);
        /* the edited triple takes the first pair; every other new pair is added once */
        var pairs = []; ss.forEach(function (s) { os.forEach(function (o) { pairs.push([s, nm, o]); }); });
        var key = function (t2) { return t2.join('|'); }, at = -1, added = 0;
        pairs.forEach(function (pr, n) {
          if (tr && n === 0) { tr[0] = pr[0]; tr[1] = pr[1]; tr[2] = pr[2]; at = i; return; }
          var ix = O.triples.map(key).indexOf(key(pr)); if (ix < 0) { O.triples.push(pr); ix = O.triples.length - 1; added++; ontTrack(k, l, 'Added', 'Triple ' + pr.join(' → ')); }
          if (at < 0) at = ix;
        });
        if (tr) ontTrack(k, l, 'Edited', 'Triple ' + tr.join(' → '));
        KC.osec = 'tri'; KC.osel = { t: 'tri', i: at };
        U.toast((tr ? 'Saved' + (added ? ', ' + added + ' triple' + (added > 1 ? 's' : '') + ' added' : '') : added ? added + ' triple' + (added > 1 ? 's' : '') + ' added' : 'Triple already exists') + '. Apply the ontology to update instances.'); redraw();
      } }], mount: function (sc) {
        sc.querySelector('.drawer').classList.add('kc-dr'); rowEvents(sc); sc.querySelector('#rt-n').addEventListener('input', function () { ferr(sc, 'n', ''); sum(); });
        function sum() { var ss = picked(sc, 's'), os = picked(sc, 'o'), n = ss.length * os.length, nm = sc.querySelector('#rt-n').value.trim() || 'relationship'; sc.querySelector('[data-rtsum]').textContent = n ? (n === 1 ? 'Defines 1 triple: ' + ss[0] + ' → ' + nm + ' → ' + os[0] : 'Defines ' + n + ' triples: ' + ss.length + ' source × ' + os.length + ' target types') : ''; }
        sc.addEventListener('click', function (e) { var c = e.target.closest('[data-rtc]'); if (c) { c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true'); ferr(sc, c.closest('[data-rtm]').getAttribute('data-rtm'), ''); sum(); } });
        sum();
      } });
  }

  window.L2P.correction = correction;
})();
