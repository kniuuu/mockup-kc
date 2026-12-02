/* Document Detail (kb-document.html?kb=<id>&doc=<id>&tab=<tab>) · core shared by the 5 tab modules.
   This file owns: state, version model, draft / publish, downstream jobs, header, tabs, publish footer, dialogs.
   Tab modules (kb-doc-preview.js, kb-doc-chunks.js, kb-doc-graph.js, kb-doc-meta.js, kb-doc-history.js) register with KD.pane(name, render).
   Version model, the same for every component:
     P = published (what search / ask use), D = saved draft, W = working copy (unsaved edits in the open tab).
   Parsed blocks, chunks, metadata AND the Knowledge Graph share ONE document draft → Publish Version creates vX.Y+1 and,
   when the graph changed, gN+1 with it (no separate graph publish). Graph layers: GP published, GD in the saved draft, GW working copy.
   While a draft exists, search, KB Graph and Explore keep using the published version.
   Restore (History): an old version is copied into the draft (whole version, or only its Graph) and takes effect on Publish Version.
   Publishing only queues the downstream jobs the change needs (planJobs). History records are append-only. */
(function () {
  var DATA = window.KD_DATA, ME = DATA.me;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  var lang = function () { return document.documentElement.lang || 'vi'; };
  var fmtDT = function (iso) { return new Intl.DateTimeFormat(lang(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); };
  var fmtD = function (v) { return v ? new Intl.DateTimeFormat(lang(), { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(v + 'T00:00')) : '—'; };
  var nowIso = function () { var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 19); };
  var norm = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase(); };
  function toast(m) { if (window.ECP_KB) ECP_KB.toast(m); }
  var ICO = {
    search: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    download: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>',
    close: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    chev: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'
  };

  /* ---------- text helpers ---------- */
  function blockText(b) { return b.type === 'table' ? b.caption + '\n' + b.rows.map(function (r) { return r.join(' | '); }).join('\n') : b.text; }
  function srcOf(ids, blocks) { return ids.map(function (id) { var b = byId(blocks, id); return b ? blockText(b) : ''; }).filter(function (t) { return t.trim(); }).join('\n\n'); }
  function tokens(t) { return Math.max(1, Math.round(t.split(/\s+/).filter(Boolean).length * 1.35)); }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function secOf(ids, blocks) {
    var bs = ids.map(function (id) { return byId(blocks, id); }).filter(Boolean);
    if (!bs.length) return 'Thủ công';
    var p = bs[0].page, q = bs[bs.length - 1].page, secs = [];
    bs.forEach(function (b) { if (secs.indexOf(b.sec) === -1 && !/^Chương|^Tiêu đề/.test(b.sec)) secs.push(b.sec); });
    return 'Trang ' + (p === q ? p : p + '–' + q) + (secs.length ? ' · ' + secs.join(', ') : '');
  }
  function hl(text, q) {
    if (!q) return esc(text);
    var n = norm(text), nq = norm(q), out = '', i = 0, j;
    while ((j = n.indexOf(nq, i)) !== -1) { out += esc(text.slice(i, j)) + '<mark class="kd-hit">' + esc(text.slice(j, j + q.length)) + '</mark>'; i = j + q.length; }
    return out + esc(text.slice(i));
  }
  /* word diff (LCS) → html with <del>/<ins> */
  function diffHtml(a, b) {
    var A = String(a || '').split(/(\s+)/), B = String(b || '').split(/(\s+)/), n = A.length, m = B.length;
    if (n * m > 250000) return '<del>' + esc(a) + '</del> <ins>' + esc(b) + '</ins>';
    var L = []; for (var i = 0; i <= n; i++) { L.push(new Array(m + 1).fill(0)); }
    for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var out = ''; i = 0; j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { out += esc(A[i]); i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) { out += '<del>' + esc(A[i]) + '</del>'; i++; }
      else { out += '<ins>' + esc(B[j]) + '</ins>'; j++; }
    }
    while (i < n) out += '<del>' + esc(A[i++]) + '</del>';
    while (j < m) out += '<ins>' + esc(B[j++]) + '</ins>';
    return out;
  }
  function renderBlockInner(b, q) {
    if (b.type === 'table') return '<div class="kd-cap">' + hl(b.caption, q) + '</div><table class="kd-tbl">' + b.rows.map(function (r, i) { return '<tr>' + r.map(function (c) { return (i ? '<td>' : '<th>') + hl(c, q) + (i ? '</td>' : '</th>'); }).join('') + '</tr>'; }).join('') + '</table>';
    return hl(b.text, q);
  }
  /* Structured layout (Chương → Điều → đoạn / bảng): each Điều and its paragraphs become one section card.
     blockFn(b) returns the html of one block. */
  function structured(blocks, blockFn) {
    var out = '', open = false;
    function close() { if (open) { out += '</div>'; open = false; } }
    blocks.forEach(function (b) {
      if (b.type === 'h1' || b.type === 'h2') { close(); out += blockFn(b); return; }
      if (b.type === 'h3') { close(); out += '<div class="kd-art">'; open = true; }
      out += blockFn(b);
    });
    close();
    return out;
  }

  /* ---------- state ---------- */
  function mkChunks(defs, blocks) {
    return defs.map(function (c, i) { var t = srcOf(c.blocks, blocks); return { id: c.id, idx: i + 1, blocks: c.blocks.slice(), text: t, src: t, emb: c.emb || 'done', err: c.err || '', override: false, manual: false, mark: '' }; });
  }
  var P0 = { blocks: clone(DATA.blocks).map(function (b) { var o = clone(b); delete o.orig; return o; }), meta: clone(DATA.meta) };
  P0.meta._docSchema = []; P0.meta._kbNew = [];
  P0.chunks = mkChunks(DATA.chunks, P0.blocks);
  var S = {
    P: P0, D: clone(P0), W: clone(P0),
    GP: clone(DATA.graph), GD: clone(DATA.graph), GW: clone(DATA.graph), gBase: 'g5',
    docVer: DATA.doc.ver, graphVer: 'g5', docVersions: clone(DATA.docVersions), graphVersions: clone(DATA.graphVersions),
    kbSchema: clone(DATA.kbSchema), history: clone(DATA.history), jobs: [], jobOpen: false, hid: 1013, jid: 4832, cid: 9,
    updated: DATA.doc.updated, updatedBy: DATA.doc.updatedBy, draftAt: null, draftBy: null, tab: 'preview'
  };
  /* snapshots of parsed content per published version (read-only views and version compare) */
  S.snap = {};
  S.snap[S.docVer] = clone(P0.blocks);
  DATA.docVersions.forEach(function (v) {
    if (!v.diff) return;
    S.snap[v.v] = clone(P0.blocks).map(function (b) { if (v.diff[b.id]) b.text = v.diff[b.id]; return b; });
  });
  /* the oldest version = the parser's own output; "đã chỉnh sửa" is measured against it */
  S.rawVer = DATA.docVersions[DATA.docVersions.length - 1].v;
  /* graph of each published graph version (mock: g4 / g3 rebuilt from g5 by undoing the logged changes; backend keeps real snapshots) */
  S.gsnap = { g5: clone(DATA.graph) };
  S.gsnap.g4 = clone(DATA.graph); S.gsnap.g4.nodes.forEach(function (n) { if (n.id === 'n8') n.props.nguong = '25%'; }); S.gsnap.g4.edges.forEach(function (e) { if (e.id === 'e7') e.props.nguong = '25%'; });
  S.gsnap.g3 = clone(S.gsnap.g4); S.gsnap.g3.nodes = S.gsnap.g3.nodes.filter(function (n) { return n.id !== 'n9'; }); S.gsnap.g3.edges = S.gsnap.g3.edges.filter(function (e) { return e.id !== 'e8'; });
  S.restore = null;   /* { scope: 'graph' | 'doc', doc: 'v2.2', graph: 'g4' } while the draft holds a restored version */
  S.raw = S.snap[S.rawVer];
  /* v3: Sources opens the original document only (view=source); Quality › Nội dung tài liệu & Chunks opens the processed
     content of the same document (view=quality: parsed content → chunks → extracted entities / relationships) */
  var VIEW = new URLSearchParams(location.search).get('view');
  var TABS = VIEW === 'source' ? [['preview', 'Tài liệu gốc'], ['metadata', 'Metadata'], ['history', 'Phiên bản & đồng bộ']]
    : VIEW === 'quality' ? [['preview', 'Nội dung đã parse'], ['chunks', 'Chunks'], ['graph', 'Entity & Relationship']]
    : [['preview', 'Preview'], ['chunks', 'Chunks'], ['graph', 'Knowledge Graph'], ['metadata', 'Metadata'], ['history', 'History']];
  document.documentElement.classList.add('kd-view-' + (VIEW || 'full'));
  var COMP = { preview: 'blocks', chunks: 'chunks', metadata: 'meta' };

  function nextVer(v, p) { var m = /^v(\d+)\.(\d+)$/.exec(v); return p === 'g' ? 'g' + (+v.slice(1) + 1) : 'v' + m[1] + '.' + (+m[2] + 1); }
  function unsaved(comp) { return comp === 'graph' ? !same(S.GW, S.GD) : !same(S.W[comp], S.D[comp]); }
  function anyUnsavedDoc() { return ['blocks', 'chunks', 'meta'].some(unsaved); }
  function hasDocDraft() { return !same(S.D, S.P) || hasGraphDraft(); }
  function anyUnsaved() { return anyUnsavedDoc() || unsaved('graph'); }
  /* graph changes of the draft: saved (GD) or including unsaved edits (GW) */
  function graphDiff(withUnsaved) { return KD.graphDiff ? KD.graphDiff(S.GP, withUnsaved && unsaved('graph') ? S.GW : S.GD) : []; }
  function hasGraphDraft() { return !same(S.GD, S.GP); }

  /* ---------- diffs ---------- */
  function diffBlocks(A, B) { return B.blocks.filter(function (b) { var a = byId(A.blocks, b.id); return !a || !same(a, b); }).map(function (b) { return b.id; }); }
  function diffChunks(A, B) {
    var r = { upd: [], cre: [], rem: [] };
    B.chunks.forEach(function (c) { var a = byId(A.chunks, c.id); if (!a) r.cre.push(c.id); else if (a.text !== c.text || !same(a.blocks, c.blocks)) r.upd.push(c.id); });
    A.chunks.forEach(function (c) { if (!byId(B.chunks, c.id)) r.rem.push(c.id); });
    var ids = function (X, Y) { return X.chunks.filter(function (c) { return byId(Y.chunks, c.id); }).map(function (c) { return c.id; }); };
    r.ord = !same(ids(A, B), ids(B, A));   /* chunks moved by drag & drop */
    return r;
  }
  var EXTRA_FIELDS = [{ k: 'tags', l: 'Tags', type: 'list', idx: true }];
  function fieldDef(k) { var f = null; DATA.metaGroups.forEach(function (g) { g.fields.forEach(function (x) { if (x.k === k) f = x; }); }); return f || byId2(EXTRA_FIELDS, k); }
  function customDef(k, meta) { return byId2(meta._docSchema, k) || byId2(meta._kbNew, k) || byId2(S.kbSchema, k); }
  function byId2(list, k) { for (var i = 0; i < list.length; i++) if (list[i].k === k) return list[i]; return null; }
  function diffMeta(A, B) {
    var out = [];
    Object.keys(B.meta).forEach(function (k) { if (k[0] !== '_' && k !== 'custom' && !same(A.meta[k], B.meta[k])) out.push(k); });
    var ka = Object.keys(A.meta.custom), kb = Object.keys(B.meta.custom);
    kb.concat(ka).forEach(function (k) { if (out.indexOf('custom.' + k) === -1 && !same(A.meta.custom[k], B.meta.custom[k])) out.push('custom.' + k); });
    return out;
  }
  function metaLabel(k, meta) { if (k.indexOf('custom.') === 0) { var d = customDef(k.slice(7), meta || S.W.meta); return (d ? d.l : k.slice(7)) + ' (tùy chỉnh)'; } var f = fieldDef(k); return f ? f.l : k; }
  function metaVal(v) { return Array.isArray(v) ? v.join(', ') : v === true ? 'Có' : v === false ? 'Không' : (v == null || v === '' ? '—' : String(v)); }
  function blockLabel(b) { return b.sec + ' · ' + ({ h1: 'tiêu đề', h2: 'tiêu đề chương', h3: 'tiêu đề điều', p: 'đoạn văn', table: 'bảng' }[b.type]) + ' (trang ' + b.page + ')'; }

  /* chunks whose source blocks changed since they were generated (need re-chunk) */
  function affected(L) { return L.chunks.filter(function (c) { return !c.manual && srcOf(c.blocks, L.blocks) !== c.src; }); }
  /* re-chunk the affected chunks of layer L in place; returns the plan */
  function rechunk(L, keepOverride) {
    var plan = [];
    affected(L).forEach(function (c) {
      var t = srcOf(c.blocks, L.blocks);
      if (!t.trim()) { plan.push({ id: c.id, act: 'remove', old: c.text, nw: '', ovr: c.override }); L.chunks = L.chunks.filter(function (x) { return x !== c; }); return; }
      if (c.override && keepOverride) { c.src = t; plan.push({ id: c.id, act: 'keep', old: c.text, nw: c.text, ovr: true }); return; }
      var parts = t.length > 560 ? splitText(t) : [t];
      plan.push({ id: c.id, act: 'update', old: c.text, nw: parts[0], ovr: c.override });
      c.text = parts[0]; c.src = t; c.emb = 'stale'; c.err = ''; c.override = false; c.mark = 'updated';
      if (parts[1]) {
        var id = 'CH-' + String(S.cid++).padStart(3, '0'), at = L.chunks.indexOf(c) + 1;
        L.chunks.splice(at, 0, { id: id, idx: 0, blocks: c.blocks.slice(), text: parts[1], src: t, emb: 'stale', err: '', override: false, manual: false, mark: 'created', part: 2 });
        c.part = 1;
        plan.push({ id: id, act: 'create', old: '', nw: parts[1] });
      }
    });
    L.chunks.forEach(function (c, i) { c.idx = i + 1; });
    return plan;
  }
  function splitText(t) {
    var mid = Math.floor(t.length / 2), cut = t.lastIndexOf('. ', mid + 120);
    if (cut < mid - 200) cut = t.indexOf(' ', mid);
    return [t.slice(0, cut + 1).trim(), t.slice(cut + 1).trim()];
  }

  /* ---------- history ---------- */
  function rec(o) {
    o.id = 'H-' + (S.hid++); o.at = o.at || nowIso(); o.by = o.by || ME;
    S.history.unshift(Object.freeze(o));
  }
  function recordDocSave(A, B, ver) {
    diffBlocks(A, B).forEach(function (id) {
      var a = byId(A.blocks, id), b = byId(B.blocks, id);
      rec({ comp: 'Parsed Content', act: 'Sửa', field: blockLabel(b), old: blockText(a), nw: blockText(b), sum: 'Sửa nội dung parse ' + b.sec, ver: ver + ' (nháp)', st: 'Draft' });
    });
    var dc = diffChunks(A, B);
    dc.upd.forEach(function (id) {
      var a = byId(A.chunks, id), b = byId(B.chunks, id);
      rec({ comp: 'Chunk', act: b.override && !a.override ? 'Manual override' : 'Sửa', field: id + ' · nội dung', old: a.text, nw: b.text, sum: b.override ? 'Manual override ' + id : 'Cập nhật ' + id + (b.mark === 'updated' ? ' (re-chunk)' : ''), ver: ver + ' (nháp)', st: 'Draft' });
    });
    dc.cre.forEach(function (id) { var b = byId(B.chunks, id); rec({ comp: 'Chunk', act: 'Thêm', field: id, old: '', nw: b.text, sum: 'Thêm ' + id + (b.manual ? ' (thủ công)' : ' (re-chunk)'), ver: ver + ' (nháp)', st: 'Draft' }); });
    if (dc.ord) rec({ comp: 'Chunk', act: 'Đổi thứ tự', field: 'Thứ tự chunk', old: A.chunks.map(function (c) { return c.id; }).join(', '), nw: B.chunks.map(function (c) { return c.id; }).join(', '), sum: 'Đổi thứ tự chunk', ver: ver + ' (nháp)', st: 'Draft' });
    dc.rem.forEach(function (id) { var a = byId(A.chunks, id); rec({ comp: 'Chunk', act: 'Xóa', field: id, old: a.text, nw: '', sum: 'Xóa ' + id, ver: ver + ' (nháp)', st: 'Draft' }); });
    diffMeta(A, B).forEach(function (k) {
      var c = k.indexOf('custom.') === 0, ov = c ? A.meta.custom[k.slice(7)] : A.meta[k], nv = c ? B.meta.custom[k.slice(7)] : B.meta[k];
      rec({ comp: 'Metadata', act: ov === undefined ? 'Thêm' : nv === undefined ? 'Xóa' : 'Sửa', field: metaLabel(k, B.meta), old: ov === undefined ? '' : metaVal(ov), nw: nv === undefined ? '' : metaVal(nv), sum: (ov === undefined ? 'Thêm trường ' : nv === undefined ? 'Gỡ trường ' : 'Sửa ') + metaLabel(k, B.meta), ver: ver + ' (nháp)', st: 'Draft' });
    });
    B.meta._kbNew.forEach(function (d) { if (!byId2(A.meta._kbNew, d.k)) rec({ comp: 'Metadata', act: 'Thêm', field: 'Schema KB · ' + d.l, old: '', nw: d.type + ' · phạm vi KB', sum: 'Đề xuất trường KB-wide "' + d.l + '" (đăng ký khi publish)', ver: ver + ' (nháp)', st: 'Draft' }); });
    B.meta._docSchema.forEach(function (d) { if (!byId2(A.meta._docSchema, d.k)) rec({ comp: 'Metadata', act: 'Thêm', field: 'Schema tài liệu · ' + d.l, old: '', nw: d.type + ' · chỉ tài liệu này', sum: 'Tạo trường riêng "' + d.l + '"', ver: ver + ' (nháp)', st: 'Draft' }); });
  }

  /* ---------- dialogs ---------- */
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
  function confirmDlg(title, html, okLabel, fn, danger) {
    return dlg({ title: title, html: html, actions: [{ l: 'Hủy', cls: 'btn-secondary' }, { l: okLabel, cls: danger ? 'btn-danger' : 'btn-primary', fn: fn }] });
  }

  /* ---------- downstream jobs ---------- */
  /* Only what the change needs: parse never re-runs (the original file is unchanged). */
  function planJobs(A, B, G) {
    var gd = G && KD.graphDiff ? KD.graphDiff(S.GP, G) : [];
    var blocksCh = diffBlocks(A, B), dc = diffChunks(A, B), pend = affected(B), metaCh = diffMeta(A, B);
    var embed = dc.upd.concat(dc.cre).concat(pend.map(function (c) { return c.id; })).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var idxMeta = metaCh.filter(function (k) { var f = fieldDef(k); return k.indexOf('custom.') === 0 || (f && f.idx); });
    var touched = embed.concat(dc.rem), ents = S.GP.nodes.filter(function (n) { return n.ev.some(function (e) { return touched.indexOf(e) !== -1; }); });
    var jobs = [], skip = [];
    skip.push({ n: 'Parse tài liệu gốc', why: 'bản gốc không đổi' });
    if (pend.length) jobs.push({ k: 'rechunk', n: 'Re-chunking', d: pend.length + ' chunk: ' + pend.map(function (c) { return c.id; }).join(', ') });
    else skip.push({ n: 'Re-chunking', why: blocksCh.length ? 'đã re-chunk trong bản nháp' : 'nội dung parse không đổi' });
    if (embed.length) jobs.push({ k: 'embed', n: 'Re-embedding', d: embed.length + ' chunk: ' + embed.join(', '), ids: embed });
    else skip.push({ n: 'Re-embedding', why: 'không có chunk đổi nội dung' });
    if (embed.length || dc.rem.length || dc.ord || idxMeta.length) jobs.push({ k: 'index', n: 'Re-indexing', d: [embed.length + dc.rem.length ? (embed.length + dc.rem.length) + ' chunk' : '', dc.ord ? 'thứ tự chunk' : '', idxMeta.length ? idxMeta.length + ' trường metadata được index' : ''].filter(Boolean).join(' · ') });
    else skip.push({ n: 'Re-indexing', why: 'chỉ đổi trường không được index' });
    if (ents.length) jobs.push({ k: 'kg', n: 'KG enrichment', d: ents.length + ' entity có evidence ở chunk đổi: ' + ents.map(function (n) { return n.name; }).join(', '), ents: ents.map(function (n) { return n.id; }) });
    else skip.push({ n: 'KG enrichment', why: 'không entity nào lấy evidence từ phần đổi' });
    if (gd.length) jobs.push({ k: 'gindex', n: 'Cập nhật Graph index', d: gd.length + ' entity / quan hệ đổi trong Knowledge Graph' }, { k: 'gsync', n: 'Cập nhật KB Graph', d: 'phần tri thức tài liệu này đóng góp' });
    return { jobs: jobs, skip: skip, blocks: blocksCh, chunks: dc, pend: pend, meta: metaCh, graph: gd };
  }
  function runJob(job) {
    S.jobs.unshift(job); S.jobOpen = false; renderJobs();
    var i = 0;
    function step() {
      if (i > 0) job.steps[i - 1].st = 'done';
      if (i >= job.steps.length) { job.st = 'done'; job.end = nowIso(); finishJob(job); renderJobs(); return; }
      job.steps[i].st = 'running'; job.st = 'running'; startStep(job, job.steps[i]); renderJobs(); i++;
      setTimeout(step, 1600);
    }
    setTimeout(step, 500);
  }
  function startStep(job, s) {
    if (s.k === 'rechunk' && job.target === 'doc') {
      var plan = rechunk(S.P, false); S.D = clone(S.P); S.W = syncW(S.W, S.D);
      s.d += ' → ' + plan.map(function (p) { return p.id + ' ' + { update: 'cập nhật', create: 'tạo mới', remove: 'xóa', keep: 'giữ' }[p.act]; }).join(', ');
      rec({ by: 'Hệ thống', comp: 'Chunk', act: 'Re-chunk', field: plan.map(function (p) { return p.id; }).join(', '), old: plan.map(function (p) { return p.old; }).join('\n\n'), nw: plan.map(function (p) { return p.nw; }).join('\n\n'), sum: 'Processing job ' + job.id + ' re-chunk ' + plan.length + ' chunk', ver: job.ver, st: 'Published' });
    }
    if (s.k === 'embed' && job.target === 'doc') [S.P, S.D, S.W].forEach(function (L) { L.chunks.forEach(function (c) { if (s.ids.indexOf(c.id) !== -1 || c.emb === 'stale') { var p = byId(S.P.chunks, c.id); if (L === S.P || (p && p.text === c.text)) c.emb = 'processing'; } }); });
    rerender();
  }
  function finishJob(job) {
    if (job.target === 'doc') {
      S.P.chunks.forEach(function (c) { if (c.emb === 'processing' || c.emb === 'stale') c.emb = 'done'; c.mark = ''; });
      [S.D, S.W].forEach(function (L) { L.chunks.forEach(function (c) { var p = byId(S.P.chunks, c.id); if (p && p.text === c.text && c.emb !== 'error') { c.emb = p.emb; c.mark = ''; } }); });
      var kg = job.steps.filter(function (s) { return s.k === 'kg'; })[0];
      if (kg) {
        var gv = nextVer(S.graphVer, 'g'), clean = !hasGraphDraft() && !unsaved('graph');
        S.GP.nodes.forEach(function (n) { if (kg.ents.indexOf(n.id) !== -1) n.verified = job.ver; });
        S.graphVersions.unshift({ v: gv, docV: job.ver, at: nowIso(), by: 'Hệ thống (KG enrichment)', note: 'Làm giàu lại ' + kg.ents.length + ' entity từ tài liệu ' + job.ver + ' (' + job.id + ')' });
        S.graphVer = gv;
        rec({ by: 'Hệ thống', comp: 'Entity', act: 'KG enrichment', field: kg.ents.length + ' entity', old: S.gBase, nw: gv, sum: 'Graph ' + gv + ' sinh từ tài liệu ' + job.ver, ver: gv + ' (từ ' + job.ver + ')', st: 'Published' });
        if (clean) { S.GD = clone(S.GP); S.GW = clone(S.GP); S.gBase = gv; }
        else [S.GD, S.GW].forEach(function (G) { G.nodes.forEach(function (n) { var p = byId(S.GP.nodes, n.id); if (p && p.verified) n.verified = p.verified; }); });
      }
    }
    rec({ by: 'Hệ thống', comp: 'Version', act: 'Processing job', field: job.id, old: '', nw: job.steps.map(function (s) { return s.n; }).join(', '), sum: job.id + ' hoàn tất cho ' + job.ver, ver: job.ver, st: 'Published' });
    toast(job.id + ' hoàn tất: ' + job.steps.map(function (s) { return s.n; }).join(', ') + '.');
    rerender();
  }
  function syncW(W, D) { return { blocks: unsavedOf(W, 'blocks') ? W.blocks : clone(D.blocks), chunks: clone(D.chunks), meta: unsavedOf(W, 'meta') ? W.meta : clone(D.meta) }; }
  function unsavedOf(W, comp) { return !same(W[comp], S.D[comp]); }

  /* ---------- save / discard / publish (document) ---------- */
  function saveDocDraft(silent) {
    if (!anyUnsavedDoc()) return;
    var v = nextVer(S.docVer);
    recordDocSave(S.D, S.W, v);
    S.D = clone(S.W); S.draftAt = nowIso(); S.draftBy = ME;
    if (!silent) toast('Đã lưu vào bản nháp ' + v + '. Phiên bản ' + S.docVer + ' đang dùng không thay đổi.');
    rerender();
  }
  /* footer "Lưu bản nháp": the open content / metadata edits and the unsaved graph edits go into the same draft */
  function saveAll(silent) {
    var g = unsaved('graph'), d = anyUnsavedDoc();
    if (d) saveDocDraft(true);
    if (g && KD.graph) KD.graph.save(true);
    if (!silent && (g || d)) toast('Đã lưu vào bản nháp ' + nextVer(S.docVer) + '. Phiên bản ' + S.docVer + ' · ' + S.graphVer + ' đang dùng không thay đổi.');
  }
  function discardUnsaved(comp) { if (comp === 'graph') S.GW = clone(S.GD); else S.W[comp] = clone(S.D[comp]); rerender(); }
  function discardAllUnsaved() {
    confirmDlg('Bỏ các thay đổi chưa lưu?', '<p>Các chỉnh sửa chưa lưu (nội dung, metadata và Knowledge Graph) sẽ bị bỏ. Bản nháp đã lưu (nếu có) giữ nguyên.</p>', 'Bỏ thay đổi', function () {
      ['blocks', 'chunks', 'meta'].forEach(function (c) { S.W[c] = clone(S.D[c]); }); S.GW = clone(S.GD); rerender(); toast('Đã bỏ các thay đổi chưa lưu.');
    }, true);
  }
  /* "Hủy bản nháp" (document level) drops the whole draft: content, chunks, metadata and Graph. Tell what is lost first. */
  function discardDocDraft() {
    var v = nextVer(S.docVer), pl = planJobs(S.P, anyUnsavedDoc() ? S.W : S.D, unsaved('graph') ? S.GW : S.GD);
    var parts = summaryText(pl).split(' · ').filter(function (x) { return x !== 'Không có thay đổi'; });
    confirmDlg('Hủy bản nháp ' + v + '?', '<p>Toàn bộ bản nháp ' + v + ' sẽ bị bỏ, tài liệu và Graph quay về <b>' + S.docVer + ' · ' + S.graphVer + '</b>. Các phần sẽ mất:</p>' +
      '<ul class="kd-lost">' + (parts.length ? parts.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') : '<li>Không có thay đổi nội dung</li>') + (S.restore ? '<li>' + esc(restoreText()) + '</li>' : '') + '</ul>' +
      '<p class="muted text-sm">Chỉ muốn bỏ phần Graph? Dùng "Bỏ thay đổi Graph" trong tab Knowledge Graph. Lịch sử các lần lưu nháp vẫn được giữ.</p>', 'Hủy bản nháp', function () {
      rec({ comp: 'Version', act: 'Hủy nháp', field: 'Bản nháp ' + v, old: summaryText(pl), nw: '', sum: 'Hủy bản nháp ' + v, ver: v + ' (nháp)', st: 'Draft' });
      S.D = clone(S.P); S.W = clone(S.P); S.GD = clone(S.GP); S.GW = clone(S.GP); S.gBase = S.graphVer; S.restore = null; S.draftAt = null; rerender(); toast('Đã hủy bản nháp ' + v + '.');
    }, true);
  }
  function summaryText(pl) {
    var p = [];
    if (pl.blocks.length) p.push('Nội dung parse: ' + pl.blocks.length + ' khối');
    var c = pl.chunks.upd.length + pl.chunks.cre.length + pl.chunks.rem.length; if (c) p.push('Chunk: ' + c); if (pl.chunks.ord) p.push('Đổi thứ tự chunk');
    if (pl.meta.length) p.push('Metadata: ' + pl.meta.length + ' trường');
    if (pl.graph && pl.graph.length) p.push('Knowledge Graph: ' + KD.graphSummary(pl.graph));
    return p.join(' · ') || 'Không có thay đổi';
  }
  function reviewHtml(A, B, G) {
    var pl = planJobs(A, B, G), h = '';
    if (pl.blocks.length) h += '<h3 class="kd-sub">Nội dung parse</h3>' + pl.blocks.map(function (id) { var a = byId(A.blocks, id), b = byId(B.blocks, id); return '<div class="kd-diff"><div class="kd-diff-h">' + esc(blockLabel(b)) + '</div><div class="kd-diff-b">' + diffHtml(blockText(a), blockText(b)) + '</div></div>'; }).join('');
    var dc = pl.chunks;
    if (dc.upd.length + dc.cre.length + dc.rem.length || dc.ord) h += '<h3 class="kd-sub">Chunks</h3>' + (dc.ord ? '<p class="kd-note">Thứ tự chunk đã thay đổi: ' + B.chunks.map(function (c) { return c.id; }).join(' → ') + '</p>' : '') +
      dc.upd.map(function (id) { var a = byId(A.chunks, id), b = byId(B.chunks, id); return '<div class="kd-diff"><div class="kd-diff-h">' + id + ' · cập nhật' + (b.override ? ' · manual override' : '') + '</div><div class="kd-diff-b">' + diffHtml(a.text, b.text) + '</div></div>'; }).join('') +
      dc.cre.map(function (id) { return '<div class="kd-diff"><div class="kd-diff-h">' + id + ' · tạo mới</div><div class="kd-diff-b"><ins>' + esc(byId(B.chunks, id).text) + '</ins></div></div>'; }).join('') +
      dc.rem.map(function (id) { return '<div class="kd-diff"><div class="kd-diff-h">' + id + ' · xóa</div><div class="kd-diff-b"><del>' + esc(byId(A.chunks, id).text) + '</del></div></div>'; }).join('');
    if (pl.pend.length) h += '<p class="kd-note is-warn">' + pl.pend.length + ' chunk (' + pl.pend.map(function (c) { return c.id; }).join(', ') + ') chưa re-chunk theo nội dung parse mới. Hệ thống sẽ re-chunk khi publish.</p>';
    if (pl.meta.length) h += '<h3 class="kd-sub">Metadata</h3><table class="table kd-mini"><thead><tr><th>Trường</th><th>Cũ</th><th>Mới</th></tr></thead><tbody>' + pl.meta.map(function (k) {
      var c = k.indexOf('custom.') === 0, a = c ? A.meta.custom[k.slice(7)] : A.meta[k], b = c ? B.meta.custom[k.slice(7)] : B.meta[k];
      return '<tr><td>' + esc(metaLabel(k, B.meta)) + '</td><td class="muted">' + esc(a === undefined ? '—' : metaVal(a)) + '</td><td><b>' + esc(b === undefined ? '(gỡ)' : metaVal(b)) + '</b></td></tr>';
    }).join('') + '</tbody></table>';
    if (pl.graph.length) h += '<h3 class="kd-sub">Knowledge Graph · ' + S.graphVer + ' → ' + nextVer(S.graphVer, 'g') + '</h3>' + KD.graphReview(pl.graph, G);
    if (B.meta._kbNew.length) h += '<p class="kd-note">Trường KB-wide mới sẽ được đăng ký vào Custom Metadata Schema của KB khi publish: ' + B.meta._kbNew.map(function (d) { return '<b>' + esc(d.l) + '</b>'; }).join(', ') + '.</p>';
    return { html: h || '<p class="muted">Không có thay đổi.</p>', plan: pl };
  }
  function reviewDoc() {
    var u = anyUnsaved(), r = reviewHtml(S.P, anyUnsavedDoc() ? S.W : S.D, unsaved('graph') ? S.GW : S.GD), v = nextVer(S.docVer);
    dlg({ title: 'Xem thay đổi · bản nháp ' + v + ' so với ' + S.docVer + ' · ' + S.graphVer + (u ? ' (gồm thay đổi chưa lưu)' : ''), size: 'lg',
      html: '<p class="kd-pub-sum">' + summaryText(r.plan) + '</p>' + (S.restore ? '<p class="kd-note">' + esc(restoreText()) + '</p>' : '') + r.html +
        '<p class="kd-note">Phiên bản <b>' + S.docVer + ' · ' + S.graphVer + '</b> vẫn được tìm kiếm, KB Graph và Explore sử dụng cho đến khi Publish ' + v + ' thành công.</p>',
      actions: [{ l: 'Đóng' }].concat(hasDocDraft() || u ? [{ l: 'Publish ' + v, cls: 'btn-primary', fn: function () { setTimeout(publishDoc, 30); } }] : []) });
  }
  function restoreText() { return S.restore ? (S.restore.scope === 'graph' ? 'Khôi phục Graph từ ' : 'Khôi phục phiên bản từ ') + S.restore.doc + ' · ' + S.restore.graph : ''; }
  /* checks before publish: permission, ontology, evidence links of the graph in the version being published.
     Mock: permission comes from the page role; backend re-checks all three. */
  function publishChecks() {
    var role = document.documentElement.getAttribute('data-role') || 'owner', can = role !== 'viewer', out = [];
    out.push({ k: 'perm', ok: can, t: can ? 'Quyền publish: bạn có quyền chỉnh sửa tài liệu này' : 'Bạn không có quyền publish tài liệu này', items: [] });
    var gd = KD.graphDiff ? KD.graphDiff(S.GP, S.GD) : [];
    var ont = gd.length ? KD.graphValidate(S.GD) : [];
    out.push({ k: 'ont', ok: !ont.length, t: ont.length ? ont.length + ' lỗi theo ontology ' + DATA.ontology.name + ' ' + DATA.ontology.ver : 'Ràng buộc ontology ' + DATA.ontology.name + ' ' + DATA.ontology.ver + ': hợp lệ', items: ont.map(function (m) { return { t: m }; }) });
    /* every added / edited instance must point at chunks that exist in the version being published */
    var ids = S.D.chunks.map(function (c) { return c.id; }), bad = [];
    gd.filter(function (x) { return x.act !== 'Xóa'; }).forEach(function (x) {
      var miss = (x.x.ev || []).filter(function (c) { return ids.indexOf(c) === -1; });
      if (miss.length) bad.push({ id: x.x.id, t: KD.graphLabel(S.GD, x.x, x.comp) + ': chunk nguồn ' + miss.join(', ') + ' không còn trong phiên bản ' + nextVer(S.docVer) + '. Chọn lại nguồn.' });
    });
    out.push({ k: 'ev', ok: !bad.length, t: bad.length ? bad.length + ' instance cần chọn lại nguồn' : 'Liên kết bằng chứng: mọi instance đổi đều trỏ tới chunk có trong ' + nextVer(S.docVer), items: bad });
    return out;
  }
  function publishDoc() {
    if (anyUnsaved()) {
      dlg({ title: 'Có thay đổi chưa lưu', html: '<p>Lưu các thay đổi đang mở (' + [anyUnsavedDoc() ? 'nội dung / metadata' : '', unsaved('graph') ? 'Knowledge Graph' : ''].filter(Boolean).join(', ') + ') vào bản nháp trước khi publish?</p>', actions: [{ l: 'Hủy', cls: 'btn-secondary' }, { l: 'Lưu nháp và tiếp tục', cls: 'btn-primary', fn: function () { saveAll(true); setTimeout(publishDoc, 50); } }] });
      return;
    }
    if (!hasDocDraft()) { toast('Chưa có bản nháp để publish.'); return; }
    var v = nextVer(S.docVer), r = reviewHtml(S.P, S.D, S.GD), pl = r.plan, checks = publishChecks(), blocked = checks.some(function (c) { return !c.ok; });
    var checksHtml = '<h3 class="kd-sub">Kiểm tra trước khi publish</h3><ul class="kd-checks">' + checks.map(function (c) {
      return '<li class="' + (c.ok ? 'is-ok' : 'is-err') + '"><span class="kd-jp-ico">' + (c.ok ? '✓' : '✕') + '</span><span><b>' + esc(c.t) + '</b>' + (c.items.length ? '<ul>' + c.items.map(function (it) { return '<li>' + esc(it.t) + (it.id ? ' <button type="button" class="kd-linkbtn" data-fix="' + it.id + '">Chọn lại nguồn</button>' : '') + '</li>'; }).join('') + '</ul>' : '') + '</span></li>';
    }).join('') + '</ul>' + (blocked ? '<p class="kd-note is-warn">Chưa publish được. Bản nháp ' + v + ' được giữ nguyên, sửa các mục trên rồi publish lại.</p>' : '');
    var jobsHtml = '<h3 class="kd-sub">Hệ thống sẽ xử lý sau khi publish</h3><ul class="kd-jobplan">' +
      pl.jobs.map(function (j) { return '<li class="on"><span class="kd-jp-ico">✓</span><b>' + j.n + '</b><span class="muted"> · ' + esc(j.d) + '</span></li>'; }).join('') +
      pl.skip.map(function (j) { return '<li class="off"><span class="kd-jp-ico">–</span>' + j.n + '<span class="muted"> · không chạy: ' + j.why + '</span></li>'; }).join('') + '</ul>' +
      (pl.jobs.length ? '<p class="kd-note">Hệ thống tạo Processing Job cho các bước được đánh dấu. Phiên bản ' + S.docVer + ' vẫn phục vụ tìm kiếm cho đến khi job hoàn tất.</p>' : '<p class="kd-note">Thay đổi không ảnh hưởng dữ liệu đã embedding, không tạo Processing Job.</p>');
    var gv = pl.graph.length ? nextVer(S.graphVer, 'g') : S.graphVer;
    dlg({ title: 'Publish phiên bản ' + v + (pl.graph.length ? ' · Graph ' + gv : '') + '?', size: 'lg', html: '<p class="kd-pub-sum">' + summaryText(pl) + '</p>' + (S.restore ? '<p class="kd-note">' + esc(restoreText()) + '</p>' : '') + checksHtml + jobsHtml +
        '<p class="kd-note">Sau khi publish, tài liệu ' + v + ' và Graph ' + gv + ' cùng có hiệu lực' + (pl.graph.length ? '; KB Graph cập nhật phần tri thức tài liệu này đóng góp' : '') + '.</p>' +
        '<details class="kd-details"><summary>Xem chi tiết thay đổi</summary>' + r.html + '</details>',
      mount: function (d) { d.addEventListener('click', function (e) { var b = e.target.closest('[data-fix]'); if (b) { d.close(); go('graph', function () { KD.graph.select(b.getAttribute('data-fix')); }); } }); },
      actions: [{ l: 'Hủy', cls: 'btn-secondary' }].concat(blocked ? [] : [{ l: 'Publish ' + v, cls: 'btn-primary', fn: function () { doPublish(v, pl); } }]) });
  }
  function doPublish(v, pl) {
    var prev = S.docVer;
    S.D.meta.version = v; S.W.meta.version = v;
    S.D.meta._kbNew.forEach(function (d) { d.scope = 'kb'; d.usedBy = 1; S.kbSchema.push(d); });
    S.D.meta._kbNew = []; S.W.meta._kbNew = [];
    S.P = clone(S.D);
    S.docVer = v; S.updated = nowIso(); S.updatedBy = ME; S.draftAt = null;
    S.snap[v] = clone(S.P.blocks);
    var comps = []; if (pl.blocks.length) comps.push('Parsed Content'); if (pl.chunks.upd.length + pl.chunks.cre.length + pl.chunks.rem.length || pl.chunks.ord) comps.push('Chunk'); if (pl.meta.length) comps.push('Metadata');
    var pg = S.graphVer, rs = restoreText();
    if (pl.graph.length) {   /* the graph of the draft goes live with the document version */
      var gv = nextVer(S.graphVer, 'g'), keepW = unsaved('graph');
      S.GP = clone(S.GD); if (!keepW) S.GW = clone(S.GD);
      S.gsnap[gv] = clone(S.GD);
      S.graphVersions.unshift({ v: gv, docV: v, at: S.updated, by: ME, note: rs || 'Sửa tay: ' + KD.graphSummary(pl.graph), changes: pl.graph.length });
      S.graphVer = gv; S.gBase = gv; comps.push('Knowledge Graph');
    }
    S.docVersions.unshift({ v: v, note: (rs ? rs + ' · ' : '') + summaryText(pl), at: S.updated, by: ME, comps: comps, jobs: pl.jobs.map(function (j) { return j.n + (j.d ? ' (' + j.d.split(':')[0] + ')' : ''); }), graph: S.graphVer, restore: S.restore });
    rec({ comp: 'Version', act: S.restore ? 'Publish · khôi phục' : 'Publish', field: 'Phiên bản tài liệu' + (pl.graph.length ? ' và Graph' : ''), old: prev + ' · ' + pg, nw: v + ' · ' + S.graphVer, sum: 'Publish ' + v + ' · ' + S.graphVer + ': ' + (rs ? rs + ' · ' : '') + (comps.join(', ') || 'metadata'), ver: v, st: 'Published', graph: pl.graph.length > 0 });
    S.restore = null;
    if (pl.jobs.length) {
      var job = { id: 'JOB-' + (S.jid++), target: 'doc', ver: v, st: 'queued', start: nowIso(), steps: pl.jobs.map(function (j) { return { k: j.k, n: j.n, d: j.d, ents: j.ents, ids: j.ids || [], st: 'queued' }; }) };
      rec({ by: 'Hệ thống', comp: 'Version', act: 'Tạo job', field: job.id, old: '', nw: job.steps.map(function (s) { return s.n; }).join(', '), sum: 'Tạo Processing Job ' + job.id + ' cho ' + v, ver: v, st: 'Published' });
      runJob(job);
      toast('Đã publish ' + v + (pl.graph.length ? ' · Graph ' + S.graphVer : '') + '. Đang xử lý ' + job.steps.length + ' bước.');
    } else toast('Đã publish ' + v + '. Không cần Processing Job.');
    rerender();
  }

  /* ---------- header, tabs, footer, job tracker ---------- */
  function renderHeader() {
    var m = S.P.meta, dv = nextVer(S.docVer), draft = hasDocDraft(), uns = anyUnsaved();
    $('[data-kd-name]').textContent = m.name;
    $('[data-kd-crumb]').textContent = m.name; document.title = m.name + ' · MSB Context Platform';
    /* the version in use, green while the document is effective (grey otherwise); opens Phiên bản & đồng bộ */
    var on = m.docStatus === 'Có hiệu lực', st = $('[data-kd-status]'); st.className = '';
    st.innerHTML = '<button type="button" class="chip ' + (on ? 'chip-success' : 'chip-neutral') + ' mono kd-verchip" data-kd-vchip data-ecp-tip title="' + esc(m.docStatus) + ' · phiên bản đang dùng. Bấm để xem Phiên bản & đồng bộ.">' + esc(S.docVer) + '</button>';
    $('[data-kd-meta]').innerHTML = '<span class="mono">' + DATA.doc.id + '</span><span>Nguồn: ' + esc(DATA.doc.source) + '</span><span>Cập nhật ' + fmtDT(S.updated) + ' bởi ' + esc(S.updatedBy) + '</span>';
    $('[data-kd-ver]').innerHTML =
      '<button type="button" class="kd-vseg is-pub" data-kd-versions title="Phiên bản đang được tìm kiếm, trợ lý, KB Graph và Explore sử dụng (Graph ' + S.graphVer + '). Bấm để xem lịch sử."><span class="kd-vdot"></span><b>' + S.docVer + '</b><span>Đang dùng' + (draft ? ' · Có bản nháp' : '') + '</span></button>' +
      (draft || uns
        ? '<span class="kd-varr" aria-hidden="true">→</span><span class="kd-vseg is-draft" title="' + (draft && S.draftAt ? 'Lưu lúc ' + fmtDT(S.draftAt) + ' bởi ' + esc(S.draftBy) : 'Chưa lưu vào bản nháp') + '. Chưa ảnh hưởng tìm kiếm."><span class="kd-vdot"></span><b>' + dv + '</b><span>' + (draft ? 'Bản nháp' : 'Chưa lưu') + '</span></span>'
        : '<span class="kd-vseg is-none">Không có bản nháp</span>');
    var pb = $('[data-kd-publish]'); pb.disabled = !(draft || uns); pb.textContent = draft || uns ? 'Publish ' + dv : 'Publish Version';
  }
  function renderTabs() {
    $('[data-kd-tabs]').innerHTML = TABS.map(function (t) {
      var c = COMP[t[0]] || (t[0] === 'graph' ? 'graph' : null), dot = '';
      if (c) {
        var u = unsaved(c), d = c === 'graph' ? hasGraphDraft() : !same(S.D[c], S.P[c]);
        if (u) dot = '<span class="kd-tdot is-unsaved" title="Có thay đổi chưa lưu"></span>';
        else if (d) dot = '<span class="kd-tdot is-draft" title="Có thay đổi trong bản nháp"></span>';
      }
      return '<button role="tab" type="button" data-tab="' + t[0] + '" aria-selected="' + (S.tab === t[0]) + '" tabindex="' + (S.tab === t[0] ? 0 : -1) + '">' + t[1] + dot + '</button>';
    }).join('');
  }
  function renderFooter() {
    var bar = $('[data-kd-pubbar]'), draft = hasDocDraft(), uns = anyUnsaved(), v = nextVer(S.docVer), on = draft || uns;
    bar.classList.toggle('is-on', on);
    bar.innerHTML = '<div class="kd-pb-txt">' + (on
        ? '<span class="kd-dot"></span><b>Bản nháp ' + v + '</b><span class="muted"> · ' + (draft && S.draftAt ? 'Cập nhật lúc ' + fmtDT(S.draftAt) + ' bởi ' + esc(S.draftBy) : 'Chưa lưu vào bản nháp') + '</span>' + (uns && draft ? '<span class="kd-uns"> · Có thay đổi chưa lưu</span>' : '')
        : '<b>Phiên bản ' + S.docVer + '</b><span class="muted"> · Đang sử dụng · Không có bản nháp</span>') + '</div>' +
      (uns ? '<button class="btn btn-ghost btn-sm" type="button" data-pb-undo>Bỏ thay đổi</button><button class="btn btn-secondary btn-sm" type="button" data-pb-save>Lưu bản nháp</button><span class="kd-tsep"></span>' : '') +
      '<button class="btn btn-secondary btn-sm" type="button" data-pb-review' + (on ? '' : ' disabled') + '>Xem thay đổi</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-pb-discard' + (draft ? '' : ' disabled') + '>Hủy bản nháp</button>' +
      '<button class="btn btn-primary btn-sm" type="button" data-pb-publish' + (on ? '' : ' disabled') + '>Publish ' + (on ? v : 'Version') + '</button>';
    var b;
    if ((b = bar.querySelector('[data-pb-undo]'))) b.addEventListener('click', discardAllUnsaved);
    if ((b = bar.querySelector('[data-pb-save]'))) b.addEventListener('click', function () { saveAll(); });
    bar.querySelector('[data-pb-review]').addEventListener('click', reviewDoc);
    bar.querySelector('[data-pb-discard]').addEventListener('click', discardDocDraft);
    bar.querySelector('[data-pb-publish]').addEventListener('click', publishDoc);
    placeFooter();
  }
  function placeFooter() { var r = $('#main').getBoundingClientRect(), bar = $('[data-kd-pubbar]'); bar.style.left = r.left + 'px'; bar.style.width = r.width + 'px'; }
  function renderJobs() {
    var box = $('[data-kd-jobs]'), j = S.jobs[0];
    if (!j || box.__closed === j.id) { box.hidden = true; return; }
    box.hidden = false;
    var st = { queued: ['chip-neutral', 'Chờ'], running: ['chip-info', 'Đang xử lý'], done: ['chip-success', 'Hoàn tất'] };
    var done = j.steps.filter(function (s) { return s.st === 'done'; }).length, pct = Math.round(done / j.steps.length * 100);
    box.innerHTML = '<div class="kd-job-head"><b>Xử lý sau publish</b><span class="muted text-sm">' + j.id + ' · ' + (j.target === 'graph' ? 'Graph ' : 'Tài liệu ') + j.ver + '</span><span class="chip ' + st[j.st][0] + '">' + st[j.st][1] + '</span>' +
      '<span class="kd-prog" role="progressbar" aria-label="Tiến độ" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%"></i></span><span class="muted text-sm tnum">' + done + '/' + j.steps.length + ' bước</span><span class="grow"></span>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-job-more aria-expanded="' + S.jobOpen + '">' + (S.jobOpen ? 'Thu gọn' : 'Chi tiết') + '</button><button class="icon-btn is-sm" type="button" data-job-x aria-label="Ẩn">' + ICO.close + '</button></div>' +
      (S.jobOpen ? '<ol class="kd-steps">' + j.steps.map(function (s) { return '<li class="is-' + s.st + '"><span class="kd-step-dot"></span><span><b>' + s.n + '</b> <span class="chip ' + st[s.st][0] + '">' + st[s.st][1] + '</span><span class="muted text-sm"> · ' + esc(s.d) + '</span></span></li>'; }).join('') + '</ol>' : '');
    box.querySelector('[data-job-more]').addEventListener('click', function () { S.jobOpen = !S.jobOpen; renderJobs(); });
    box.querySelector('[data-job-x]').addEventListener('click', function () { box.__closed = j.id; box.hidden = true; });
  }
  function snapDialog(v) {
    var bl = v === 'draft' ? S.D.blocks : S.snap[v], cur = S.P.blocks, ch = 0;
    var h = bl.map(function (b) { var c = byId(cur, b.id), d = c && !same(c, b); if (d) ch++; return '<div class="kd-pblk kd-' + b.type + (d ? ' is-mod' : '') + '">' + (d ? diffHtml(blockText(c), blockText(b)) : renderBlockInner(b, '')) + '</div>'; }).join('');
    var name = v === 'draft' ? 'Bản nháp ' + nextVer(S.docVer) : v;
    dlg({ title: 'Nội dung parse · ' + name + ' (chỉ đọc)', size: 'lg', html: '<p class="kd-note">' + (v === S.docVer ? 'Phiên bản đang sử dụng.' : ch + ' khối khác với phiên bản đang dùng ' + S.docVer + ' (gạch = có ở ' + S.docVer + ', tô xanh = có ở ' + name + '). Phiên bản đã publish không sửa trực tiếp được.') + '</p><div class="kd-snap">' + h + '</div>' });
  }

  /* ---------- tab switching (unsaved guard) ---------- */
  function tabComp(t) { return t === 'graph' ? 'graph' : COMP[t]; }
  function go(t, after) {
    var c = tabComp(S.tab);
    if (t !== S.tab && c && unsaved(c)) {
      dlg({ title: 'Thay đổi chưa lưu', html: '<p>Tab <b>' + TABS.filter(function (x) { return x[0] === S.tab; })[0][1] + '</b> có thay đổi chưa lưu vào bản nháp.</p>', actions: [
        { l: 'Ở lại', cls: 'btn-ghost' },
        { l: 'Bỏ thay đổi', cls: 'btn-secondary', fn: function () { discardUnsaved(c); switchTo(t, after); } },
        { l: 'Lưu nháp và chuyển', cls: 'btn-primary', fn: function () { if (c === 'graph') KD.graph.save(true); else saveDocDraft(true); switchTo(t, after); } }
      ] });
      return;
    }
    switchTo(t, after);
  }
  function switchTo(t, after) {
    S.tab = t;
    var u = new URL(location.href); u.searchParams.set('tab', t); history.replaceState(null, '', u);
    rerender(); if (after) { if (LOADED[t] === true) after(); else setTimeout(after, 320); }
  }
  var PANES = {}, LOADED = {};
  function rerender() {
    renderHeader(); renderTabs(); renderFooter();
    $$('[data-kd-pane]').forEach(function (p) { p.hidden = p.getAttribute('data-kd-pane') !== S.tab; });
    var t = S.tab, pane = $('[data-kd-pane="' + t + '"]');
    if (!PANES[t]) return;
    if (!LOADED[t]) {   /* first open of a tab: short loading state, as the real page would fetch the tab's data */
      LOADED[t] = 'loading';
      pane.innerHTML = '<div class="card kd-loading" role="status"><span class="kd-spin"></span>Đang tải dữ liệu…<div class="kd-skel"><i></i><i></i><i></i></div></div>';
      setTimeout(function () { LOADED[t] = true; if (S.tab === t) PANES[t](); }, 280);
      return;
    }
    if (LOADED[t] === true) PANES[t]();
  }
  function refreshChrome() { renderTabs(); renderHeader(); renderFooter(); }

  /* ---------- more menu ---------- */
  function moreMenu(btn) {
    var m = $('[data-kd-menu]');
    if (!m.hidden) { m.hidden = true; return; }
    var r = btn.getBoundingClientRect(); m.hidden = false; m.style.top = (r.bottom + scrollY + 4) + 'px'; m.style.left = (r.right + scrollX - m.offsetWidth) + 'px';
  }

  window.KD = {
    S: S, DATA: DATA, ME: ME, ICO: ICO, $: $, $$: $$, esc: esc, clone: clone, same: same, norm: norm, fmtDT: fmtDT, fmtD: fmtD, nowIso: nowIso, nextVer: nextVer, toast: toast,
    blockText: blockText, srcOf: srcOf, tokens: tokens, byId: byId, byId2: byId2, secOf: secOf, hl: hl, diffHtml: diffHtml, renderBlockInner: renderBlockInner, structured: structured,
    diffBlocks: diffBlocks, diffChunks: diffChunks, diffMeta: diffMeta, fieldDef: fieldDef, customDef: customDef, metaLabel: metaLabel, metaVal: metaVal, blockLabel: blockLabel,
    affected: affected, rechunk: rechunk, rec: rec, dlg: dlg, confirmDlg: confirmDlg, planJobs: planJobs, runJob: runJob, summaryText: summaryText, reviewDoc: reviewDoc, reviewHtml: reviewHtml,
    saveDocDraft: saveDocDraft, saveAll: saveAll, restoreText: restoreText, graphDiffDraft: graphDiff, anyUnsaved: anyUnsaved, discardUnsaved: discardUnsaved, publishDoc: publishDoc, unsaved: unsaved, anyUnsavedDoc: anyUnsavedDoc, hasDocDraft: hasDocDraft, hasGraphDraft: hasGraphDraft,
    rerender: rerender, refreshChrome: refreshChrome, renderTabs: renderTabs, renderHeader: renderHeader, renderFooter: renderFooter, snapDialog: snapDialog, go: go,
    pane: function (name, render) { PANES[name] = render; },
    graph: null
  };

  document.addEventListener('DOMContentLoaded', function () {
    var qs = new URLSearchParams(location.search), t = qs.get('tab'); if (t && TABS.some(function (x) { return x[0] === t; })) S.tab = t;
    var kb = qs.get('kb') && window.ECP_KB && ECP_KB.get(qs.get('kb'));
    if (kb) { DATA.doc.kb = kb.id; DATA.doc.kbName = kb.name; }
    var ck = $('[data-kd-crumb-kb]'); ck.textContent = DATA.doc.kbName; ck.href = 'kb-workspace.html?kb=' + DATA.doc.kb;
    $('[data-kd-tabs]').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b) go(b.getAttribute('data-tab')); });
    $('[data-kd-tabs]').addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var i = TABS.map(function (x) { return x[0]; }).indexOf(S.tab), n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length][0];
      go(n, function () { $('[data-tab="' + n + '"]').focus(); });
    });
    $('[data-kd-publish]').addEventListener('click', publishDoc);
    $('[data-kd-ver]').addEventListener('click', function (e) { if (e.target.closest('[data-kd-versions]')) go('history'); });
    $('[data-kd-more]').addEventListener('click', function (e) { e.stopPropagation(); moreMenu(e.currentTarget); });
    document.addEventListener('click', function (e) { if (!e.target.closest('[data-kd-menu]')) $('[data-kd-menu]').hidden = true; });
    $('[data-kd-menu]').addEventListener('click', function (e) {
      var a = e.target.closest('[data-mi]'); if (!a) return; $('[data-kd-menu]').hidden = true;
      var k = a.getAttribute('data-mi');
      if (k === 'download') toast('Đang tải bản gốc ' + DATA.doc.file + '.');
      if (k === 'copy') toast('Đã sao chép liên kết tài liệu.');
      if (k === 'full') confirmDlg('Xử lý lại toàn bộ tài liệu?', '<p>Chạy lại toàn bộ pipeline: parse, chunk, embedding, index và dựng lại graph. Các manual override và chỉnh sửa nội dung parse sẽ bị thay bằng kết quả parse mới.</p><p class="kd-note is-warn">Thao tác này thay toàn bộ dữ liệu đã embedding. Chỉ dùng khi bản gốc thay đổi; sửa nội dung thông thường nên publish phiên bản để hệ thống chỉ chạy bước cần thiết.</p>', 'Xử lý lại toàn bộ', function () { toast('Đã tạo job xử lý lại toàn bộ (mô phỏng).'); }, true);
    });
    window.addEventListener('beforeunload', function (e) { if (anyUnsaved()) { e.preventDefault(); e.returnValue = ''; } });
    window.addEventListener('resize', placeFooter);
    if (window.ResizeObserver) new ResizeObserver(placeFooter).observe($('#main'));
    rerender();
    if (/^graph-/.test(qs.get('mock') || '')) setTimeout(function () { mockState(qs.get('mock')); }, 700);
  });
  /* review states (mock only): ?mock=graph-edit | graph-review | graph-restore
     edit = one instance edited, not saved yet; review = a draft with only a Graph change, "Xem thay đổi" open;
     restore = that draft, History filtered on Graph, v2.2 selected and "Khôi phục Graph vào bản nháp" open */
  function mockState(m) {
    function edit() { var n = byId(S.GW.nodes, 'n8'); n.props.nguong = '18%'; }
    if (m === 'graph-edit') { if (S.tab !== 'graph') return; edit(); rerender(); KD.graph.select('n8'); return; }
    edit(); KD.graph.save(true);
    if (m === 'graph-review') return reviewDoc();
    if (m === 'graph-restore') go('history', function () { KD.histGraph(); var li = $('[data-hv="v2.2"]'); if (li) li.click(); KD.restoreDlg('v2.2', 'graph'); });
  }
})();
