/* Document Detail (kb-document.html?kb=<id>&doc=<id>&tab=<tab>)
   5 tabs: Preview · Chunks · Knowledge Graph · Metadata · History.
   Version model, the same for every component:
     P = published (what search / ask use), D = saved draft, W = working copy (unsaved edits in the open tab).
   Document components (parsed blocks, chunks, metadata) share ONE document draft → Publish creates vX.Y+1.
   The graph has its own draft → Publish Graph Version creates gN+1, linked to the document version it is based on.
   Publishing only queues the downstream jobs the change needs (see planJobs). History records are append-only. */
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

  /* ---------- state ---------- */
  function mkChunks(defs, blocks) {
    return defs.map(function (c, i) { var t = srcOf(c.blocks, blocks); return { id: c.id, idx: i + 1, blocks: c.blocks.slice(), text: t, src: t, emb: 'done', override: false, manual: false, mark: '' }; });
  }
  var P0 = { blocks: clone(DATA.blocks).map(function (b) { var o = clone(b); delete o.orig; return o; }), meta: clone(DATA.meta) };
  P0.meta._docSchema = []; P0.meta._kbNew = [];
  P0.chunks = mkChunks(DATA.chunks, P0.blocks);
  var S = {
    P: P0, D: clone(P0), W: clone(P0),
    GP: clone(DATA.graph), GD: clone(DATA.graph), GW: clone(DATA.graph), gBase: 'g5',
    docVer: DATA.doc.ver, graphVer: 'g5', docVersions: clone(DATA.docVersions), graphVersions: clone(DATA.graphVersions),
    kbSchema: clone(DATA.kbSchema), history: clone(DATA.history), jobs: [], hid: 1013, jid: 4832, cid: 9,
    updated: DATA.doc.updated, updatedBy: DATA.doc.updatedBy, tab: 'preview'
  };
  /* snapshots of parsed content per published version (for "xem phiên bản cũ") */
  S.snap = {};
  S.snap[S.docVer] = clone(P0.blocks);
  DATA.docVersions.forEach(function (v) {
    if (!v.diff) return;
    S.snap[v.v] = clone(P0.blocks).map(function (b) { if (v.diff[b.id]) b.text = v.diff[b.id]; return b; });
  });
  var TABS = [['preview', 'Preview'], ['chunks', 'Chunks'], ['graph', 'Knowledge Graph'], ['metadata', 'Metadata'], ['history', 'History']];
  var COMP = { preview: 'blocks', chunks: 'chunks', metadata: 'meta' };

  function nextVer(v, p) { var m = /^v(\d+)\.(\d+)$/.exec(v); return p === 'g' ? 'g' + (+v.slice(1) + 1) : 'v' + m[1] + '.' + (+m[2] + 1); }
  function unsaved(comp) { return comp === 'graph' ? !same(S.GW, S.GD) : !same(S.W[comp], S.D[comp]); }
  function anyUnsavedDoc() { return ['blocks', 'chunks', 'meta'].some(unsaved); }
  function hasDocDraft() { return !same(S.D, S.P); }
  function hasGraphDraft() { return !same(S.GD, S.GP); }

  /* ---------- diffs ---------- */
  function diffBlocks(A, B) { return B.blocks.filter(function (b) { var a = byId(A.blocks, b.id); return !a || !same(a, b); }).map(function (b) { return b.id; }); }
  function diffChunks(A, B) {
    var r = { upd: [], cre: [], rem: [] };
    B.chunks.forEach(function (c) { var a = byId(A.chunks, c.id); if (!a) r.cre.push(c.id); else if (a.text !== c.text || !same(a.blocks, c.blocks)) r.upd.push(c.id); });
    A.chunks.forEach(function (c) { if (!byId(B.chunks, c.id)) r.rem.push(c.id); });
    return r;
  }
  function fieldDef(k) { var f = null; DATA.metaGroups.forEach(function (g) { g.fields.forEach(function (x) { if (x.k === k) f = x; }); }); return f; }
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
      c.text = parts[0]; c.src = t; c.emb = 'stale'; c.override = false; c.mark = 'updated';
      if (parts[1]) {
        var id = 'CH-' + String(S.cid++).padStart(3, '0'), at = L.chunks.indexOf(c) + 1;
        var n = { id: id, idx: 0, blocks: c.blocks.slice(), text: parts[1], src: t, emb: 'stale', override: false, manual: false, mark: 'created', part: 2 };
        c.part = 1; L.chunks.splice(at, 0, n);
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
  /* rechunk() on a split chunk sees src as the full text: treat part chunks as unaffected when their source is unchanged */
  function chunkSrcOk(c, blocks) { return srcOf(c.blocks, blocks) === c.src; }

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
  function planJobs(A, B) {
    var blocksCh = diffBlocks(A, B), dc = diffChunks(A, B), pend = affected(B), metaCh = diffMeta(A, B);
    var embed = dc.upd.concat(dc.cre).concat(pend.map(function (c) { return c.id; })).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var idxMeta = metaCh.filter(function (k) { var f = fieldDef(k); return k.indexOf('custom.') === 0 || (f && f.idx); });
    var touched = embed.concat(dc.rem), ents = S.GP.nodes.filter(function (n) { return n.ev.some(function (e) { return touched.indexOf(e) !== -1; }); });
    var jobs = [], skip = [];
    skip.push({ n: 'Parse tài liệu gốc', why: 'bản gốc không đổi' });
    if (pend.length) jobs.push({ k: 'rechunk', n: 'Re-chunking', d: pend.length + ' chunk: ' + pend.map(function (c) { return c.id; }).join(', ') });
    else skip.push({ n: 'Re-chunking', why: blocksCh.length ? 'đã re-chunk trong bản nháp' : 'Parsed Content không đổi' });
    if (embed.length) jobs.push({ k: 'embed', n: 'Re-embedding', d: embed.length + ' chunk: ' + embed.join(', '), ids: embed });
    else skip.push({ n: 'Re-embedding', why: 'không có chunk đổi nội dung' });
    if (embed.length || dc.rem.length || idxMeta.length) jobs.push({ k: 'index', n: 'Re-indexing', d: [embed.length + dc.rem.length ? (embed.length + dc.rem.length) + ' chunk' : '', idxMeta.length ? idxMeta.length + ' trường metadata được index' : ''].filter(Boolean).join(' · ') });
    else skip.push({ n: 'Re-indexing', why: 'chỉ đổi trường không được index' });
    if (ents.length) jobs.push({ k: 'kg', n: 'KG enrichment', d: ents.length + ' entity có evidence ở chunk đổi: ' + ents.map(function (n) { return n.name; }).join(', '), ents: ents.map(function (n) { return n.id; }) });
    else skip.push({ n: 'KG enrichment', why: 'không entity nào lấy evidence từ phần đổi' });
    return { jobs: jobs, skip: skip, blocks: blocksCh, chunks: dc, pend: pend, meta: metaCh };
  }
  function runJob(job) {
    S.jobs.unshift(job); renderJobs();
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
    if (s.k === 'embed' && job.target === 'doc') S.P.chunks.forEach(function (c) { if (c.emb === 'stale') c.emb = 'processing'; });
    rerender();
  }
  function finishJob(job) {
    if (job.target === 'doc') {
      [S.P, S.D, S.W].forEach(function (L) { L.chunks.forEach(function (c) { if (c.emb === 'processing' || (c.emb === 'stale' && byId(S.P.chunks, c.id) && byId(S.P.chunks, c.id).emb !== 'stale')) c.emb = 'done'; c.mark = c.mark && L === S.P ? '' : c.mark; }); });
      S.P.chunks.forEach(function (c) { c.emb = 'done'; c.mark = ''; });
      S.D.chunks.forEach(function (c) { var p = byId(S.P.chunks, c.id); if (p && p.text === c.text) { c.emb = 'done'; c.mark = ''; } });
      S.W.chunks.forEach(function (c) { var p = byId(S.P.chunks, c.id); if (p && p.text === c.text) { c.emb = 'done'; c.mark = ''; } });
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
    S.D = clone(S.W);
    if (!silent) toast('Đã lưu bản nháp ' + v + '. Phiên bản ' + S.docVer + ' đang publish không thay đổi.');
    rerender();
  }
  function discardUnsaved(comp) { if (comp === 'graph') S.GW = clone(S.GD); else S.W[comp] = clone(S.D[comp]); rerender(); }
  function discardDocDraft() {
    var v = nextVer(S.docVer);
    confirmDlg('Hủy bản nháp ' + v + '?', '<p>Mọi thay đổi chưa publish của Parsed Content, Chunk và Metadata sẽ bị bỏ, tài liệu quay về phiên bản <b>' + S.docVer + '</b>. Lịch sử các lần lưu nháp vẫn được giữ.</p>', 'Hủy bản nháp', function () {
      rec({ comp: 'Version', act: 'Hủy nháp', field: 'Bản nháp ' + v, old: summaryText(planJobs(S.P, S.W)), nw: '', sum: 'Hủy bản nháp ' + v, ver: v + ' (nháp)', st: 'Draft' });
      S.D = clone(S.P); S.W = clone(S.P); rerender(); toast('Đã hủy bản nháp ' + v + '.');
    }, true);
  }
  function summaryText(pl) {
    var p = [];
    if (pl.blocks.length) p.push('Parsed Content: ' + pl.blocks.length + ' khối');
    var c = pl.chunks.upd.length + pl.chunks.cre.length + pl.chunks.rem.length; if (c) p.push('Chunk: ' + c);
    if (pl.meta.length) p.push('Metadata: ' + pl.meta.length + ' trường');
    return p.join(' · ') || 'Không có thay đổi';
  }
  function reviewHtml(A, B) {
    var pl = planJobs(A, B), h = '';
    if (pl.blocks.length) h += '<h3 class="kd-sub">Parsed Content</h3>' + pl.blocks.map(function (id) { var a = byId(A.blocks, id), b = byId(B.blocks, id); return '<div class="kd-diff"><div class="kd-diff-h">' + esc(blockLabel(b)) + '</div><div class="kd-diff-b">' + diffHtml(blockText(a), blockText(b)) + '</div></div>'; }).join('');
    var dc = pl.chunks;
    if (dc.upd.length + dc.cre.length + dc.rem.length) h += '<h3 class="kd-sub">Chunks</h3>' +
      dc.upd.map(function (id) { var a = byId(A.chunks, id), b = byId(B.chunks, id); return '<div class="kd-diff"><div class="kd-diff-h">' + id + ' · cập nhật' + (b.override ? ' · manual override' : '') + '</div><div class="kd-diff-b">' + diffHtml(a.text, b.text) + '</div></div>'; }).join('') +
      dc.cre.map(function (id) { return '<div class="kd-diff"><div class="kd-diff-h">' + id + ' · tạo mới</div><div class="kd-diff-b"><ins>' + esc(byId(B.chunks, id).text) + '</ins></div></div>'; }).join('') +
      dc.rem.map(function (id) { return '<div class="kd-diff"><div class="kd-diff-h">' + id + ' · xóa</div><div class="kd-diff-b"><del>' + esc(byId(A.chunks, id).text) + '</del></div></div>'; }).join('');
    if (pl.pend.length) h += '<p class="kd-note is-warn">' + pl.pend.length + ' chunk (' + pl.pend.map(function (c) { return c.id; }).join(', ') + ') chưa re-chunk theo Parsed Content mới. Processing Job sẽ re-chunk khi publish.</p>';
    if (pl.meta.length) h += '<h3 class="kd-sub">Metadata</h3><table class="table table-dense kd-mini"><thead><tr><th>Trường</th><th>Cũ</th><th>Mới</th></tr></thead><tbody>' + pl.meta.map(function (k) {
      var c = k.indexOf('custom.') === 0, a = c ? A.meta.custom[k.slice(7)] : A.meta[k], b = c ? B.meta.custom[k.slice(7)] : B.meta[k];
      return '<tr><td>' + esc(metaLabel(k, B.meta)) + '</td><td class="muted">' + esc(a === undefined ? '—' : metaVal(a)) + '</td><td><b>' + esc(b === undefined ? '(gỡ)' : metaVal(b)) + '</b></td></tr>';
    }).join('') + '</tbody></table>';
    if (B.meta._kbNew.length) h += '<p class="kd-note">Trường KB-wide mới sẽ được đăng ký vào Custom Metadata Schema của KB khi publish: ' + B.meta._kbNew.map(function (d) { return '<b>' + esc(d.l) + '</b>'; }).join(', ') + '.</p>';
    return { html: h || '<p class="muted">Không có thay đổi.</p>', plan: pl };
  }
  function reviewDoc() {
    var r = reviewHtml(S.P, anyUnsavedDoc() ? S.W : S.D);
    dlg({ title: 'Thay đổi so với ' + S.docVer + (anyUnsavedDoc() ? ' (gồm thay đổi chưa lưu)' : ''), html: r.html, size: 'lg' });
  }
  function publishDoc() {
    if (anyUnsavedDoc()) {
      dlg({ title: 'Có thay đổi chưa lưu', html: '<p>Lưu các thay đổi đang mở vào bản nháp trước khi publish?</p>', actions: [{ l: 'Hủy', cls: 'btn-secondary' }, { l: 'Lưu nháp và tiếp tục', cls: 'btn-primary', fn: function () { saveDocDraft(true); setTimeout(publishDoc, 50); } }] });
      return;
    }
    if (!hasDocDraft()) { toast('Chưa có bản nháp để publish.'); return; }
    var v = nextVer(S.docVer), r = reviewHtml(S.P, S.D), pl = r.plan;
    var jobsHtml = '<h3 class="kd-sub">Xử lý sau khi publish</h3><ul class="kd-jobplan">' +
      pl.jobs.map(function (j) { return '<li class="on"><span class="kd-jp-ico">✓</span><b>' + j.n + '</b><span class="muted"> · ' + esc(j.d) + '</span></li>'; }).join('') +
      pl.skip.map(function (j) { return '<li class="off"><span class="kd-jp-ico">–</span>' + j.n + '<span class="muted"> · không chạy: ' + j.why + '</span></li>'; }).join('') + '</ul>' +
      (pl.jobs.length ? '<p class="kd-note">Hệ thống tạo Processing Job cho các bước được đánh dấu. Bản ' + S.docVer + ' vẫn phục vụ tìm kiếm cho đến khi job hoàn tất.</p>' : '<p class="kd-note">Thay đổi không ảnh hưởng dữ liệu downstream, không tạo Processing Job.</p>');
    dlg({ title: 'Publish phiên bản ' + v + '?', size: 'lg', html: '<p class="kd-pub-sum">' + summaryText(pl) + '</p>' + jobsHtml + '<details class="kd-details"><summary>Xem chi tiết thay đổi</summary>' + r.html + '</details>',
      actions: [{ l: 'Hủy', cls: 'btn-secondary' }, { l: 'Publish ' + v, cls: 'btn-primary', fn: function () { doPublish(v, pl); } }] });
  }
  function doPublish(v, pl) {
    var prev = S.docVer;
    S.D.meta.version = v; S.W.meta.version = v;
    S.D.meta._kbNew.forEach(function (d) { d.scope = 'kb'; d.usedBy = 1; S.kbSchema.push(d); });
    S.D.meta._kbNew = []; S.W.meta._kbNew = [];
    S.P = clone(S.D);
    S.docVer = v; S.updated = nowIso(); S.updatedBy = ME;
    S.snap[v] = clone(S.P.blocks);
    var comps = []; if (pl.blocks.length) comps.push('Parsed Content'); if (pl.chunks.upd.length + pl.chunks.cre.length + pl.chunks.rem.length) comps.push('Chunk'); if (pl.meta.length) comps.push('Metadata');
    S.docVersions.unshift({ v: v, at: S.updated, by: ME, comps: comps, jobs: pl.jobs.map(function (j) { return j.n + (j.d ? ' (' + j.d.split(':')[0] + ')' : ''); }), graph: S.graphVer });
    rec({ comp: 'Version', act: 'Publish', field: 'Phiên bản tài liệu', old: prev, nw: v, sum: 'Publish ' + v + ': ' + (comps.join(', ') || 'metadata'), ver: v, st: 'Published' });
    if (pl.jobs.length) {
      var job = { id: 'JOB-' + (S.jid++), target: 'doc', ver: v, st: 'queued', start: nowIso(), steps: pl.jobs.map(function (j) { return { k: j.k, n: j.n, d: j.d, ents: j.ents, st: 'queued' }; }) };
      rec({ by: 'Hệ thống', comp: 'Version', act: 'Tạo job', field: job.id, old: '', nw: job.steps.map(function (s) { return s.n; }).join(', '), sum: 'Tạo Processing Job ' + job.id + ' cho ' + v, ver: v, st: 'Published' });
      runJob(job);
      toast('Đã publish ' + v + ' và tạo ' + job.id + '.');
    } else toast('Đã publish ' + v + '. Không cần Processing Job.');
    rerender();
  }

  /* ---------- header, tabs, bars ---------- */
  function renderHeader() {
    var m = S.P.meta, dv = nextVer(S.docVer), draft = hasDocDraft(), uns = anyUnsavedDoc();
    $('[data-kd-name]').textContent = m.name;
    $('[data-kd-crumb]').textContent = m.name; document.title = m.name + ' · MSB Context Platform';
    var st = $('[data-kd-status]'); st.textContent = m.docStatus; st.className = 'chip ' + (m.docStatus === 'Có hiệu lực' ? 'chip-success' : 'chip-neutral');
    $('[data-kd-meta]').innerHTML = '<span class="mono">' + DATA.doc.id + '</span><span>KB: <a class="link" href="kb-workspace.html?kb=' + DATA.doc.kb + '&amp;tab=sources">' + esc(DATA.doc.kbName) + '</a></span><span>Phiên bản: ' + S.docVer + '</span><span>Nguồn: ' + esc(DATA.doc.source) + '</span><span>Cập nhật: ' + fmtDT(S.updated) + ' bởi ' + esc(S.updatedBy) + '</span>';
    $('[data-kd-ver]').innerHTML =
      '<button type="button" class="kd-verbox" data-kd-versions title="Xem lịch sử phiên bản"><span class="kd-verlbl">Phiên bản hiện tại</span><span class="kd-vercur"><b>' + S.docVer + '</b><span class="chip chip-success">Đã publish</span></span><span class="kd-verg">Graph ' + S.graphVer + '</span></button>' +
      '<div class="kd-verbox' + (draft || uns ? ' is-draft' : '') + '"><span class="kd-verlbl">Bản nháp</span><span class="kd-vercur">' + (draft || uns ? '<span class="kd-dot"></span><b>' + dv + '</b><span class="chip chip-warning">' + (draft ? 'Draft' : 'Chưa lưu') + '</span>' : '<span class="muted">Không có</span>') + '</span></div>' +
      '<button class="btn btn-primary" type="button" data-kd-publish' + (draft || uns ? '' : ' disabled') + '>Publish Version</button>';
    $('[data-kd-publish]').addEventListener('click', publishDoc);
    $('[data-kd-versions]').addEventListener('click', versionsDialog);
  }
  function renderTabs() {
    $('[data-kd-tabs]').innerHTML = TABS.map(function (t) {
      var c = COMP[t[0]] || (t[0] === 'graph' ? 'graph' : null), dot = '';
      if (c) {
        var u = unsaved(c), d = c === 'graph' ? hasGraphDraft() : !same(S.D[c], S.P[c]);
        if (u) dot = '<span class="kd-tdot is-unsaved" title="Có thay đổi chưa lưu"></span>';
        else if (d) dot = '<span class="kd-tdot is-draft" title="Có thay đổi trong bản nháp"></span>';
      }
      return '<button role="tab" type="button" data-tab="' + t[0] + '" aria-selected="' + (S.tab === t[0]) + '">' + t[1] + dot + '</button>';
    }).join('');
  }
  function renderPubBar() {
    var bar = $('[data-kd-pubbar]'), show = S.tab !== 'graph' && (hasDocDraft() || anyUnsavedDoc());
    bar.hidden = !show; if (!show) return;
    var uns = anyUnsavedDoc(), pl = planJobs(S.P, uns ? S.W : S.D), v = nextVer(S.docVer);
    bar.innerHTML = '<div class="kd-pb-txt"><b>Bản nháp ' + v + '</b> · ' + summaryText(pl) + (uns ? ' · <span class="kd-uns">có thay đổi chưa lưu</span>' : '') +
      '<div class="muted text-sm">' + (pl.jobs.length ? 'Publish sẽ tạo Processing Job: ' + pl.jobs.map(function (j) { return j.n; }).join(', ') : 'Publish không cần Processing Job') + '</div></div>' +
      '<button class="btn btn-secondary btn-sm" type="button" data-pb-review>Xem thay đổi</button>' +
      (uns ? '<button class="btn btn-secondary btn-sm" type="button" data-pb-save>Lưu bản nháp</button>' : '') +
      '<button class="btn btn-ghost btn-sm" type="button" data-pb-discard' + (hasDocDraft() ? '' : ' hidden') + '>Hủy bản nháp</button>' +
      '<button class="btn btn-primary btn-sm" type="button" data-pb-publish>Publish ' + v + '</button>';
    bar.querySelector('[data-pb-review]').addEventListener('click', reviewDoc);
    var sv = bar.querySelector('[data-pb-save]'); if (sv) sv.addEventListener('click', function () { saveDocDraft(); });
    bar.querySelector('[data-pb-discard]').addEventListener('click', discardDocDraft);
    bar.querySelector('[data-pb-publish]').addEventListener('click', publishDoc);
  }
  function renderJobs() {
    var box = $('[data-kd-jobs]'), j = S.jobs[0];
    if (!j) { box.hidden = true; return; }
    box.hidden = false;
    var st = { queued: ['chip-neutral', 'Chờ'], running: ['chip-info', 'Đang chạy'], done: ['chip-success', 'Hoàn tất'] };
    box.innerHTML = '<div class="kd-job-head"><b>Processing Job ' + j.id + '</b><span class="muted">' + (j.target === 'graph' ? 'Graph ' : 'Tài liệu ') + j.ver + '</span><span class="chip ' + st[j.st][0] + '">' + st[j.st][1] + '</span><span class="grow"></span>' +
      (S.jobs.length > 1 ? '<span class="muted text-sm">' + (S.jobs.length - 1) + ' job trước đó trong tab History</span>' : '') + '<button class="icon-btn is-sm" type="button" data-job-x aria-label="Ẩn">×</button></div>' +
      '<ol class="kd-steps">' + j.steps.map(function (s) { return '<li class="is-' + s.st + '"><span class="kd-step-dot"></span><span><b>' + s.n + '</b> <span class="chip ' + st[s.st][0] + '">' + st[s.st][1] + '</span><span class="muted text-sm"> · ' + esc(s.d) + '</span></span></li>'; }).join('') + '</ol>';
    box.querySelector('[data-job-x]').addEventListener('click', function () { box.hidden = true; });
  }
  function versionsDialog() {
    var h = '<h3 class="kd-sub">Phiên bản tài liệu</h3><table class="table table-dense kd-mini"><thead><tr><th>Phiên bản</th><th>Thời gian</th><th>Người publish</th><th>Thành phần thay đổi</th><th>Xử lý downstream</th><th>Graph</th><th></th></tr></thead><tbody>' +
      S.docVersions.map(function (v, i) { return '<tr><td><b>' + v.v + '</b>' + (i === 0 ? ' <span class="chip chip-success">Hiện tại</span>' : '') + '</td><td class="nowrap">' + fmtDT(v.at) + '</td><td>' + esc(v.by) + '</td><td>' + esc(v.comps.join(', ')) + '</td><td class="text-sm">' + esc(v.jobs.join(', ') || '—') + '</td><td>' + v.graph + '</td><td>' + (S.snap[v.v] ? '<button class="btn btn-sm btn-ghost" type="button" data-snap="' + v.v + '">Xem</button>' : '') + '</td></tr>'; }).join('') +
      '</tbody></table><h3 class="kd-sub">Phiên bản Knowledge Graph</h3><table class="table table-dense kd-mini"><thead><tr><th>Graph</th><th>Sinh từ tài liệu</th><th>Thời gian</th><th>Người / hệ thống</th><th>Ghi chú</th></tr></thead><tbody>' +
      S.graphVersions.map(function (g, i) { return '<tr><td><b>' + g.v + '</b>' + (i === 0 ? ' <span class="chip chip-success">Hiện tại</span>' : '') + '</td><td>' + g.docV + '</td><td class="nowrap">' + fmtDT(g.at) + '</td><td>' + esc(g.by) + '</td><td class="text-sm">' + esc(g.note) + '</td></tr>'; }).join('') + '</tbody></table>';
    dlg({ title: 'Lịch sử phiên bản', html: h, size: 'xl', mount: function (d) {
      $$('[data-snap]', d).forEach(function (b) { b.addEventListener('click', function () { snapDialog(b.getAttribute('data-snap')); }); });
    } });
  }
  function snapDialog(v) {
    var bl = S.snap[v], cur = S.P.blocks, ch = 0;
    var h = bl.map(function (b) { var c = byId(cur, b.id), d = c && !same(c, b); if (d) ch++; return '<div class="kd-pblk kd-' + b.type + (d ? ' is-mod' : '') + '">' + (d ? diffHtml(blockText(b), blockText(c)) : renderBlockInner(b, '')) + '</div>'; }).join('');
    dlg({ title: 'Nội dung đã parse · ' + v + ' (chỉ đọc)', size: 'lg', html: '<p class="kd-note">' + (v === S.docVer ? 'Phiên bản hiện tại.' : ch + ' khối khác với bản hiện tại ' + S.docVer + ' (gạch = có ở ' + v + ', tô xanh = có ở ' + S.docVer + ').') + '</p><div class="kd-snap">' + h + '</div>' });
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
    rerender(); if (after) after();
  }
  function rerender() {
    renderHeader(); renderTabs(); renderPubBar();
    $$('[data-kd-pane]').forEach(function (p) { p.hidden = p.getAttribute('data-kd-pane') !== S.tab; });
    var r = PANES[S.tab]; if (r) r();
  }

  /* ======================= Tab 1 · Preview ======================= */
  var PV = { oq: '', oi: 0, pq: '', pi: 0, page: 1, zoom: 100, sel: null };
  function renderBlockInner(b, q) {
    if (b.type === 'table') return '<div class="kd-cap">' + hl(b.caption, q) + '</div><table class="kd-tbl">' + b.rows.map(function (r, i) { return '<tr>' + r.map(function (c) { return (i ? '<td>' : '<th>') + hl(c, q) + (i ? '</td>' : '</th>'); }).join('') + '</tr>'; }).join('') + '</table>';
    return hl(b.text, q);
  }
  function renderPreview() {
    var pane = $('[data-kd-pane="preview"]');
    if (!pane.firstChild) {
      pane.innerHTML =
        '<div class="kd-split">' +
        '<section class="card kd-panel"><div class="kd-ptool"><span class="file-ico sm ft-pdf">PDF</span><b>Tài liệu gốc</b><span class="chip chip-neutral">Chỉ đọc</span><span class="grow"></span>' +
          '<span class="kd-find"><input class="input input-sm" type="search" placeholder="Tìm trong bản gốc…" data-o-q aria-label="Tìm trong tài liệu gốc"><span class="kd-cnt" data-o-cnt></span><button class="icon-btn is-sm" type="button" data-o-prev aria-label="Kết quả trước">‹</button><button class="icon-btn is-sm" type="button" data-o-next aria-label="Kết quả sau">›</button></span></div>' +
          '<div class="kd-ptool kd-ptool-2"><button class="icon-btn is-sm" type="button" data-pg-prev aria-label="Trang trước">‹</button><span data-pg>Trang 1 / 3</span><button class="icon-btn is-sm" type="button" data-pg-next aria-label="Trang sau">›</button><span class="grow"></span>' +
          '<button class="icon-btn is-sm" type="button" data-zoom="-10" aria-label="Thu nhỏ">−</button><span class="tnum" data-zoomv>100%</span><button class="icon-btn is-sm" type="button" data-zoom="10" aria-label="Phóng to">+</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-o-dl>Tải bản gốc</button></div>' +
          '<div class="kd-pbody kd-orig" data-orig></div></section>' +
        '<section class="card kd-panel"><div class="kd-ptool"><b>Nội dung đã parse</b><span data-p-mod></span><span class="grow"></span>' +
          '<span class="kd-find"><input class="input input-sm" type="search" placeholder="Tìm trong nội dung parse…" data-p-q aria-label="Tìm trong nội dung parse"><span class="kd-cnt" data-p-cnt></span><button class="icon-btn is-sm" type="button" data-p-prev aria-label="Kết quả trước">‹</button><button class="icon-btn is-sm" type="button" data-p-next aria-label="Kết quả sau">›</button></span></div>' +
          '<div class="kd-ptool kd-ptool-2"><span class="muted text-sm">Bấm vào một đoạn để sửa và xem vị trí tương ứng ở bản gốc.</span><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-p-cmp>Xem so sánh</button></div>' +
          '<div class="kd-pbody kd-parsed" data-parsed></div>' +
          '<div class="kd-ref" data-p-ref></div>' +
          '<div class="kd-pfoot"><span class="muted text-sm" data-p-state></span><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-p-discard>Hủy thay đổi</button><button class="btn btn-secondary btn-sm" type="button" data-p-save>Lưu bản nháp</button></div></section>' +
        '</div>';
      bindPreview(pane);
    }
    renderOrig(); renderParsed();
  }
  function renderOrig() {
    var box = $('[data-orig]'), pages = {}, q = PV.oq;
    DATA.blocks.forEach(function (b) { (pages[b.page] = pages[b.page] || []).push(b); });
    box.style.setProperty('--z', PV.zoom / 100);
    box.innerHTML = Object.keys(pages).map(function (p) {
      return '<div class="kd-page" data-page="' + p + '">' + pages[p].map(function (b) {
        var o = clone(b); if (b.orig) o.text = b.orig;
        return '<div class="kd-oblk kd-' + b.type + (PV.sel === b.id ? ' is-sel' : '') + '" data-ob="' + b.id + '">' + renderBlockInner(o, q) + '</div>';
      }).join('') + '<div class="kd-pgno">Trang ' + p + ' / ' + DATA.doc.pages + '</div></div>';
    }).join('');
    var hits = $$('.kd-hit', box); $('[data-o-cnt]').textContent = q ? (hits.length ? (Math.min(PV.oi, hits.length - 1) + 1) + '/' + hits.length : '0 kết quả') : '';
    if (q && hits.length) { var h = hits[Math.min(PV.oi, hits.length - 1)]; h.classList.add('is-cur'); scrollIn(box, h); }
    $('[data-pg]').textContent = 'Trang ' + PV.page + ' / ' + DATA.doc.pages;
    $('[data-zoomv]').textContent = PV.zoom + '%';
  }
  function scrollIn(box, el) { var r = el.getBoundingClientRect(), b = box.getBoundingClientRect(); box.scrollTop += r.top - b.top - box.clientHeight / 3; }
  function renderParsed() {
    var box = $('[data-parsed]'), q = PV.pq;
    box.innerHTML = S.W.blocks.map(function (b) {
      var p = byId(S.P.blocks, b.id), mod = !same(p, b), dr = !same(byId(S.D.blocks, b.id), b);
      var ed = b.type === 'table' ? '' : ' contenteditable="true" spellcheck="false"';
      var inner = b.type === 'table'
        ? '<div class="kd-cap" contenteditable="true" data-cap>' + hl(b.caption, q) + '</div><table class="kd-tbl">' + b.rows.map(function (r, i) { return '<tr>' + r.map(function (c, j) { return '<td contenteditable="true" data-cell="' + i + ',' + j + '"' + (i ? '' : ' class="is-th"') + '>' + hl(c, q) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'
        : hl(b.text, q);
      return '<div class="kd-pblk kd-' + b.type + (mod ? ' is-mod' : '') + (PV.sel === b.id ? ' is-sel' : '') + '" data-pb="' + b.id + '"><div class="kd-pblk-in"' + ed + '>' + inner + '</div>' +
        (mod ? '<span class="kd-modtag">' + (dr ? 'Chưa lưu' : 'Đã sửa · nháp') + '</span>' : '') + '</div>';
    }).join('');
    var hits = $$('.kd-hit', box); $('[data-p-cnt]').textContent = q ? (hits.length ? (Math.min(PV.pi, hits.length - 1) + 1) + '/' + hits.length : '0 kết quả') : '';
    if (q && hits.length) { var h = hits[Math.min(PV.pi, hits.length - 1)]; h.classList.add('is-cur'); scrollIn(box, h); }
    previewStatus();
  }
  function previewStatus() {
    var n = diffBlocks(S.P, S.W).length, u = unsaved('blocks');
    $('[data-p-mod]').innerHTML = n ? '<span class="chip chip-warning">Có chỉnh sửa · ' + n + ' khối</span>' : '';
    $('[data-p-state]').textContent = u ? 'Có thay đổi chưa lưu' : (n ? 'Đã lưu vào bản nháp ' + nextVer(S.docVer) : 'Khớp với phiên bản ' + S.docVer);
    $('[data-p-save]').disabled = !u; $('[data-p-discard]').disabled = !u;
    $$('[data-pb]').forEach(function (el) {
      var id = el.getAttribute('data-pb'), b = byId(S.W.blocks, id), mod = !same(byId(S.P.blocks, id), b), dr = !same(byId(S.D.blocks, id), b);
      el.classList.toggle('is-mod', mod);
      var t = el.querySelector('.kd-modtag');
      if (mod && !t) { t = document.createElement('span'); t.className = 'kd-modtag'; el.appendChild(t); }
      if (t) { if (!mod) t.remove(); else t.textContent = dr ? 'Chưa lưu' : 'Đã sửa · nháp'; }
    });
    var ref = $('[data-p-ref]'), sb = PV.sel && byId(S.W.blocks, PV.sel);
    ref.innerHTML = sb ? 'Nguồn: <b>Trang ' + sb.page + ' · ' + esc(sb.sec) + '</b> · ' + ({ h1: 'Tiêu đề', h2: 'Tiêu đề chương', h3: 'Tiêu đề điều', p: 'Đoạn văn', table: 'Bảng' }[sb.type]) +
      ' · thuộc ' + S.W.chunks.filter(function (c) { return c.blocks.indexOf(sb.id) !== -1; }).map(function (c) { return c.id; }).join(', ') : '';
    ref.hidden = !sb;
    renderTabs(); renderHeader(); renderPubBar();
  }
  function bindPreview(pane) {
    var oq = $('[data-o-q]', pane), pq = $('[data-p-q]', pane);
    oq.addEventListener('input', function () { PV.oq = oq.value.trim(); PV.oi = 0; renderOrig(); });
    pq.addEventListener('input', function () { PV.pq = pq.value.trim(); PV.pi = 0; renderParsed(); });
    function nav(which, d) { var box = which === 'o' ? $('[data-orig]') : $('[data-parsed]'), n = $$('.kd-hit', box).length; if (!n) return; if (which === 'o') { PV.oi = (PV.oi + d + n) % n; renderOrig(); } else { PV.pi = (PV.pi + d + n) % n; renderParsed(); } }
    $('[data-o-prev]', pane).addEventListener('click', function () { nav('o', -1); });
    $('[data-o-next]', pane).addEventListener('click', function () { nav('o', 1); });
    $('[data-p-prev]', pane).addEventListener('click', function () { nav('p', -1); });
    $('[data-p-next]', pane).addEventListener('click', function () { nav('p', 1); });
    [oq, pq].forEach(function (i) { i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); nav(i === oq ? 'o' : 'p', e.shiftKey ? -1 : 1); } }); });
    function toPage(p) { PV.page = Math.max(1, Math.min(DATA.doc.pages, p)); var box = $('[data-orig]'), pg = $('[data-page="' + PV.page + '"]', box); box.scrollTop = pg.offsetTop - box.offsetTop - 8; $('[data-pg]').textContent = 'Trang ' + PV.page + ' / ' + DATA.doc.pages; }
    $('[data-pg-prev]', pane).addEventListener('click', function () { toPage(PV.page - 1); });
    $('[data-pg-next]', pane).addEventListener('click', function () { toPage(PV.page + 1); });
    $('[data-orig]', pane).addEventListener('scroll', function () {
      var box = this, top = box.scrollTop + box.offsetTop + 40, cur = 1;
      $$('.kd-page', box).forEach(function (p) { if (p.offsetTop <= top) cur = +p.getAttribute('data-page'); });
      if (cur !== PV.page) { PV.page = cur; $('[data-pg]').textContent = 'Trang ' + cur + ' / ' + DATA.doc.pages; }
    });
    $$('[data-zoom]', pane).forEach(function (b) { b.addEventListener('click', function () { PV.zoom = Math.max(60, Math.min(160, PV.zoom + +b.getAttribute('data-zoom'))); $('[data-orig]').style.setProperty('--z', PV.zoom / 100); $('[data-zoomv]').textContent = PV.zoom + '%'; }); });
    $('[data-o-dl]', pane).addEventListener('click', function () { toast('Đang tải bản gốc ' + DATA.doc.file + '.'); });
    $('[data-p-cmp]', pane).addEventListener('click', function () {
      var ids = diffBlocks(S.P, S.W);
      dlg({ title: 'So sánh với phiên bản ' + S.docVer, size: 'lg', html: ids.length ? ids.map(function (id) { var a = byId(S.P.blocks, id), b = byId(S.W.blocks, id); return '<div class="kd-diff"><div class="kd-diff-h">' + esc(blockLabel(b)) + '</div><div class="kd-diff-b">' + diffHtml(blockText(a), blockText(b)) + '</div></div>'; }).join('') : '<p class="muted">Nội dung parse chưa có thay đổi so với ' + S.docVer + '.</p>' });
    });
    $('[data-p-save]', pane).addEventListener('click', function () { saveDocDraft(); });
    $('[data-p-discard]', pane).addEventListener('click', function () { confirmDlg('Hủy thay đổi chưa lưu?', '<p>Các chỉnh sửa Parsed Content chưa lưu sẽ bị bỏ. Bản nháp đã lưu (nếu có) giữ nguyên.</p>', 'Hủy thay đổi', function () { discardUnsaved('blocks'); }, true); });
    var parsed = $('[data-parsed]', pane);
    parsed.addEventListener('focusin', function (e) { var el = e.target.closest('[data-pb]'); if (el) selectBlock(el.getAttribute('data-pb')); });
    parsed.addEventListener('click', function (e) { var el = e.target.closest('[data-pb]'); if (el) selectBlock(el.getAttribute('data-pb')); });
    parsed.addEventListener('input', function (e) {
      var el = e.target.closest('[data-pb]'); if (!el) return;
      var b = byId(S.W.blocks, el.getAttribute('data-pb'));
      if (b.type === 'table') {
        var cell = e.target.closest('[data-cell]');
        if (cell) { var ij = cell.getAttribute('data-cell').split(','); b.rows[+ij[0]][+ij[1]] = cell.innerText.trim(); }
        else if (e.target.closest('[data-cap]')) b.caption = e.target.closest('[data-cap]').innerText.trim();
      } else b.text = el.querySelector('.kd-pblk-in').innerText.replace(/\n+/g, ' ').trim();
      previewStatus();
    });
  }
  function selectBlock(id) {
    if (PV.sel === id) return;
    PV.sel = id;
    $$('[data-pb]').forEach(function (e) { e.classList.toggle('is-sel', e.getAttribute('data-pb') === id); });
    $$('[data-ob]').forEach(function (e) { e.classList.toggle('is-sel', e.getAttribute('data-ob') === id); });
    var o = $('[data-ob="' + id + '"]'); if (o) { scrollIn($('[data-orig]'), o); PV.page = byId(DATA.blocks, id).page; $('[data-pg]').textContent = 'Trang ' + PV.page + ' / ' + DATA.doc.pages; }
    previewStatus();
  }

  /* ======================= Tab 2 · Chunks ======================= */
  var CK = { sel: null, q: '', f: '', edit: false };
  var EMB = { done: ['chip-success', 'Đã embed'], stale: ['chip-warning', 'Cần embed lại'], processing: ['chip-info', 'Đang embed'] };
  function renderChunks() {
    var pane = $('[data-kd-pane="chunks"]');
    if (!pane.firstChild) {
      pane.innerHTML = '<div class="kd-split kd-split-ck">' +
        '<section class="card kd-panel"><div class="kd-ptool"><b>Nội dung đã parse</b><span class="muted text-sm">phần tô màu thuộc chunk đang chọn</span></div><div class="kd-pbody kd-parsed is-ro" data-ck-parsed></div></section>' +
        '<section class="card kd-panel"><div class="kd-ptool"><b>Chunks</b><span class="muted text-sm" data-ck-count></span><span class="grow"></span>' +
          '<input class="input input-sm kd-ck-q" type="search" placeholder="Tìm theo ID hoặc nội dung…" data-ck-q aria-label="Tìm chunk">' +
          '<select class="input input-sm kd-ck-f" data-ck-f aria-label="Lọc chunk"><option value="">Tất cả</option><option value="done">Đã embed</option><option value="stale">Cần embed lại</option><option value="override">Manual override</option><option value="affected">Bị ảnh hưởng</option><option value="changed">Đổi trong bản nháp</option></select>' +
          '<button class="btn btn-secondary btn-sm" type="button" data-ck-add>+ Thêm chunk</button></div>' +
          '<div data-ck-banner></div><div class="kd-pbody kd-cklist" data-ck-list></div>' +
          '<div class="kd-pfoot"><span class="muted text-sm" data-ck-state></span><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-ck-discard>Hủy thay đổi</button><button class="btn btn-secondary btn-sm" type="button" data-ck-save>Lưu bản nháp</button></div></section></div>';
      bindChunks(pane);
    }
    var aff = affected(S.W), affIds = aff.map(function (c) { return c.id; });
    // banner: Flow B
    var ban = $('[data-ck-banner]');
    if (aff.length) {
      var ovr = aff.filter(function (c) { return c.override; });
      ban.innerHTML = '<div class="banner banner-warning kd-ckban"><div><b>Parsed Content đã thay đổi ở ' + diffBlocks(S.P, S.W).length + ' khối → ' + aff.length + ' chunk cần tạo lại: ' + affIds.join(', ') + '.</b>' +
        (ovr.length ? '<div class="text-sm">' + ovr.map(function (c) { return c.id; }).join(', ') + ' đang có manual override, re-chunk có thể ghi đè.</div>' : '') + '</div><button class="btn btn-sm btn-primary" type="button" data-ck-plan>Xem trước re-chunk</button></div>';
      $('[data-ck-plan]', ban).addEventListener('click', rechunkDialog);
    } else ban.innerHTML = '';
    // left: parsed
    var sel = CK.sel && byId(S.W.chunks, CK.sel);
    $('[data-ck-parsed]').innerHTML = S.W.blocks.map(function (b) {
      var on = sel && sel.blocks.indexOf(b.id) !== -1, mod = !same(byId(S.P.blocks, b.id), b);
      return '<div class="kd-pblk kd-' + b.type + (on ? ' is-sel' : '') + (mod ? ' is-mod' : '') + '" data-ckb="' + b.id + '"><div class="kd-pblk-in">' + renderBlockInner(b, '') + '</div>' + (mod ? '<span class="kd-modtag">Đã sửa</span>' : '') + '</div>';
    }).join('');
    var first = sel && $('[data-ckb="' + sel.blocks[0] + '"]'); if (first) scrollIn($('[data-ck-parsed]'), first);
    // right: list
    var dcP = diffChunks(S.P, S.W), q = norm(CK.q);
    var list = S.W.chunks.filter(function (c) {
      if (q && norm(c.id + ' ' + c.text).indexOf(q) === -1) return false;
      if (CK.f === 'override') return c.override;
      if (CK.f === 'affected') return affIds.indexOf(c.id) !== -1;
      if (CK.f === 'changed') return dcP.upd.indexOf(c.id) !== -1 || dcP.cre.indexOf(c.id) !== -1;
      return !CK.f || c.emb === CK.f;
    });
    $('[data-ck-count]').textContent = S.W.chunks.length + ' chunk' + (dcP.rem.length ? ' · ' + dcP.rem.length + ' sẽ xóa' : '');
    $('[data-ck-list]').innerHTML = (list.length ? list.map(function (c) {
      var on = c.id === CK.sel, isAff = affIds.indexOf(c.id) !== -1, ch = dcP.upd.indexOf(c.id) !== -1, cr = dcP.cre.indexOf(c.id) !== -1;
      var badges = '<span class="chip ' + EMB[c.emb][0] + '">' + EMB[c.emb][1] + '</span>' + (c.override ? '<span class="chip chip-local">Manual override</span>' : '') + (c.manual ? '<span class="chip chip-neutral">Thêm thủ công</span>' : '') +
        (isAff ? '<span class="chip chip-warning">Cần tạo lại</span>' : '') + (cr ? '<span class="chip chip-info">Mới · nháp</span>' : ch ? '<span class="chip chip-info">Đã đổi · nháp</span>' : '');
      var h = '<div class="kd-ck' + (on ? ' is-sel' : '') + (isAff ? ' is-aff' : '') + '" data-ck="' + c.id + '"><button type="button" class="kd-ck-head" data-ck-open="' + c.id + '"><span class="mono"><b>' + c.id + '</b></span><span class="muted">#' + c.idx + '</span><span class="muted">' + tokens(c.text) + ' token</span><span class="muted">' + esc(secOf(c.blocks, S.W.blocks)) + '</span><span class="grow"></span>' + badges + '</button>';
      if (!on) return h + '<div class="kd-ck-prev">' + hl(c.text.slice(0, 180), CK.q) + (c.text.length > 180 ? '…' : '') + '</div></div>';
      if (CK.edit) return h + '<div class="kd-ck-body"><label class="text-sm muted" for="ck-ed">Nội dung chunk (lưu dưới dạng Manual Override, không tự sửa Parsed Content)</label><textarea id="ck-ed" class="textarea input kd-ck-ta" data-ck-ta>' + esc(c.text) + '</textarea><div class="kd-ck-acts"><span class="muted text-sm" data-ck-tok>' + tokens(c.text) + ' token</span><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-ck-cancel>Hủy</button><button class="btn btn-primary btn-sm" type="button" data-ck-ovr>Lưu Manual Override</button></div></div></div>';
      var canApply = c.override && !c.manual && c.blocks.length;
      return h + '<div class="kd-ck-body"><dl class="kd-kv"><dt>Chunk ID</dt><dd class="mono">' + c.id + '</dd><dt>Thứ tự</dt><dd>' + c.idx + '</dd><dt>Token</dt><dd>' + tokens(c.text) + '</dd><dt>Trang / Mục</dt><dd>' + esc(secOf(c.blocks, S.W.blocks)) + '</dd><dt>Khối nguồn</dt><dd class="text-sm">' + (c.blocks.length ? c.blocks.map(function (id) { var b = byId(S.W.blocks, id); return b ? esc(b.sec + ' (' + b.type + ')') : id; }).join(', ') : '—') + '</dd><dt>Embedding</dt><dd><span class="chip ' + EMB[c.emb][0] + '">' + EMB[c.emb][1] + '</span></dd></dl>' +
        '<div class="kd-ck-full">' + hl(c.text, CK.q) + '</div>' +
        (c.override ? '<p class="kd-note">Chunk đang dùng Manual Override; Parsed Content chưa đổi theo. ' + (canApply ? 'Bấm "Áp dụng sửa vào Parsed Content" nếu đây là lỗi parse.' : '') + '</p>' : '') +
        '<div class="kd-ck-acts"><button class="btn btn-secondary btn-sm" type="button" data-ck-edit>Sửa nội dung</button>' + (canApply ? '<button class="btn btn-secondary btn-sm" type="button" data-ck-apply>Áp dụng sửa vào Parsed Content</button>' : '') + '<span class="grow"></span><button class="btn btn-danger-outline btn-sm" type="button" data-ck-del>Xóa chunk</button></div></div></div>';
    }).join('') : '<p class="muted kd-empty">Không có chunk khớp bộ lọc.</p>');
    var u = unsaved('chunks');
    $('[data-ck-state]').textContent = u ? 'Có thay đổi chưa lưu' : (!same(S.D.chunks, S.P.chunks) ? 'Đã lưu vào bản nháp ' + nextVer(S.docVer) : 'Khớp với phiên bản ' + S.docVer);
    $('[data-ck-save]').disabled = !u; $('[data-ck-discard]').disabled = !u;
    var ta = $('[data-ck-ta]'); if (ta) { ta.focus(); ta.addEventListener('input', function () { $('[data-ck-tok]').textContent = tokens(ta.value) + ' token'; }); }
  }
  function bindChunks(pane) {
    $('[data-ck-q]', pane).addEventListener('input', function (e) { CK.q = e.target.value.trim(); renderChunks(); });
    $('[data-ck-f]', pane).addEventListener('change', function (e) { CK.f = e.target.value; renderChunks(); });
    $('[data-ck-add]', pane).addEventListener('click', addChunkDialog);
    $('[data-ck-save]', pane).addEventListener('click', function () { saveDocDraft(); });
    $('[data-ck-discard]', pane).addEventListener('click', function () { confirmDlg('Hủy thay đổi chunk chưa lưu?', '<p>Các thay đổi chunk chưa lưu sẽ bị bỏ.</p>', 'Hủy thay đổi', function () { CK.edit = false; discardUnsaved('chunks'); }, true); });
    $('[data-ck-list]', pane).addEventListener('click', function (e) {
      var o = e.target.closest('[data-ck-open]');
      if (o) { var id = o.getAttribute('data-ck-open'); if (CK.edit && CK.sel !== id) return toast('Đang sửa ' + CK.sel + ': lưu hoặc hủy trước.'); CK.sel = CK.sel === id && !CK.edit ? null : id; renderChunks(); return; }
      var c = byId(S.W.chunks, CK.sel); if (!c) return;
      if (e.target.closest('[data-ck-edit]')) { CK.edit = true; renderChunks(); }
      else if (e.target.closest('[data-ck-cancel]')) { CK.edit = false; renderChunks(); }
      else if (e.target.closest('[data-ck-ovr]')) {
        var v = $('[data-ck-ta]').value.trim();
        if (!v) return toast('Nội dung chunk không được để trống. Dùng "Xóa chunk" nếu muốn bỏ chunk.');
        if (v !== c.text) { c.text = v; c.override = !c.manual; c.emb = 'stale'; }
        CK.edit = false; renderChunks(); renderTabs(); renderHeader(); renderPubBar();
        toast(c.manual ? 'Đã cập nhật ' + c.id + ' (chưa lưu).' : 'Đã ghi Manual Override cho ' + c.id + ' (chưa lưu). Parsed Content không bị đổi.');
      }
      else if (e.target.closest('[data-ck-apply]')) applyCorrection(c);
      else if (e.target.closest('[data-ck-del]')) confirmDlg('Xóa ' + c.id + '?', '<p>Chunk sẽ bị gỡ khỏi bản nháp. Khi publish, chunk bị xóa khỏi chỉ mục tìm kiếm' + (S.GP.edges.concat(S.GP.nodes).some(function (x) { return x.ev.indexOf(c.id) !== -1; }) ? ' và các entity / quan hệ dùng chunk này làm evidence sẽ được kiểm tra lại (KG enrichment)' : '') + '.</p>', 'Xóa chunk', function () {
        S.W.chunks = S.W.chunks.filter(function (x) { return x !== c; }); S.W.chunks.forEach(function (x, i) { x.idx = i + 1; }); CK.sel = null; rerender();
      }, true);
    });
  }
  function addChunkDialog() {
    var opts = S.W.blocks.map(function (b) { return '<option value="' + b.id + '">' + esc(b.sec + ' · ' + (b.type === 'table' ? b.caption : b.text).slice(0, 60)) + '</option>'; }).join('');
    dlg({ title: 'Thêm chunk', size: 'md', html: '<div class="field"><label for="nc-t">Nội dung</label><textarea id="nc-t" class="textarea input" rows="5"></textarea></div><div class="field"><label for="nc-b">Gắn với khối nguồn (truy vết)</label><select id="nc-b" class="input"><option value="">Không gắn (chunk bổ sung thủ công)</option>' + opts + '</select><span class="field-hint">Chunk thủ công không bị re-chunk ghi đè.</span></div><div class="field"><label for="nc-p">Vị trí</label><select id="nc-p" class="input">' + S.W.chunks.map(function (c) { return '<option value="' + c.idx + '">Sau ' + c.id + '</option>'; }).join('') + '</select></div><span class="field-err" data-err hidden>Nhập nội dung chunk.</span>',
      actions: [{ l: 'Hủy' }, { l: 'Thêm vào bản nháp', cls: 'btn-primary', fn: function (d) {
        var t = $('#nc-t', d).value.trim(); if (!t) { $('[data-err]', d).hidden = false; return false; }
        var b = $('#nc-b', d).value, at = +$('#nc-p', d).value, id = 'CH-' + String(S.cid++).padStart(3, '0');
        S.W.chunks.splice(at, 0, { id: id, idx: 0, blocks: b ? [b] : [], text: t, src: t, emb: 'stale', override: false, manual: true, mark: 'created' });
        S.W.chunks.forEach(function (x, i) { x.idx = i + 1; }); CK.sel = id; rerender(); toast('Đã thêm ' + id + ' (chưa lưu).');
      } }] });
  }
  function rechunkDialog() {
    var tmp = clone(S.W), plan = rechunk(tmp, false), ovr = plan.filter(function (p) { return p.ovr; });
    var act = { update: ['chip-info', 'Cập nhật'], create: ['chip-success', 'Tạo mới'], remove: ['chip-error', 'Xóa'], keep: ['chip-neutral', 'Giữ'] };
    dlg({ title: 'Xem trước re-chunk', size: 'lg', html: '<p>Chỉ re-chunk các chunk lấy nội dung từ khối Parsed Content đã sửa; các chunk khác giữ nguyên, không cần embed lại.</p>' +
      plan.map(function (p) { return '<div class="kd-diff"><div class="kd-diff-h"><span class="chip ' + act[p.act][0] + '">' + act[p.act][1] + '</span> <b class="mono">' + p.id + '</b>' + (p.ovr ? ' <span class="chip chip-local">Manual override sẽ bị ghi đè</span>' : '') + '</div><div class="kd-diff-b">' + (p.act === 'create' ? '<ins>' + esc(p.nw) + '</ins>' : p.act === 'remove' ? '<del>' + esc(p.old) + '</del>' : diffHtml(p.old, p.nw)) + '</div></div>'; }).join('') +
      (ovr.length ? '<label class="check kd-keep"><input type="checkbox" data-keep> Giữ manual override của ' + ovr.map(function (p) { return p.id; }).join(', ') + ' (chỉ cập nhật liên kết nguồn)</label>' : ''),
      actions: [{ l: 'Đóng' }, { l: 'Re-chunk vào bản nháp', cls: 'btn-primary', fn: function (d) {
        var keep = $('[data-keep]', d) && $('[data-keep]', d).checked, pl = rechunk(S.W, keep);
        CK.f = 'changed'; $('[data-ck-f]').value = 'changed'; rerender();
        toast('Đã re-chunk ' + pl.length + ' chunk trong bản nháp (chưa lưu). Các chunk này cần embed lại khi publish.');
      } }] });
  }
  /* Flow C: push a manual chunk correction back into Parsed Content (chunk text is split per source block by blank lines) */
  function applyCorrection(c) {
    var parts = c.text.split(/\n\n/), blocks = c.blocks.map(function (id) { return byId(S.W.blocks, id); }).filter(function (b) { return blockText(b).trim(); });
    if (parts.length !== blocks.length) return dlg({ title: 'Không áp dụng tự động được', html: '<p>Chunk ' + c.id + ' có ' + parts.length + ' đoạn nhưng lấy từ ' + blocks.length + ' khối Parsed Content, hệ thống không xác định được vị trí cần sửa. Hãy sửa trực tiếp ở tab Preview.</p>' });
    var changes = [];
    blocks.forEach(function (b, i) {
      if (blockText(b) === parts[i]) return;
      var nb = clone(b);
      if (b.type === 'table') { var ls = parts[i].split('\n'); nb.caption = ls[0]; nb.rows = ls.slice(1).map(function (l) { return l.split(' | '); }); } else nb.text = parts[i].replace(/\n/g, ' ');
      changes.push({ b: b, nb: nb });
    });
    if (!changes.length) return toast('Nội dung chunk đã khớp Parsed Content.');
    confirmDlg('Áp dụng sửa vào Parsed Content?', '<p>Sửa ' + changes.length + ' khối Parsed Content theo nội dung ' + c.id + ':</p>' + changes.map(function (x) { return '<div class="kd-diff"><div class="kd-diff-h">' + esc(blockLabel(x.b)) + '</div><div class="kd-diff-b">' + diffHtml(blockText(x.b), blockText(x.nb)) + '</div></div>'; }).join('') + '<p class="kd-note">Các chunk khác dùng chung khối này sẽ được đánh dấu cần re-chunk.</p>', 'Áp dụng', function () {
      changes.forEach(function (x) { var i = S.W.blocks.indexOf(x.b); S.W.blocks[i] = x.nb; });
      c.src = srcOf(c.blocks, S.W.blocks); c.override = false;
      rec({ comp: 'Parsed Content', act: 'Áp dụng sửa', field: c.id + ' → ' + changes.map(function (x) { return x.b.sec; }).join(', '), old: changes.map(function (x) { return blockText(x.b); }).join('\n\n'), nw: changes.map(function (x) { return blockText(x.nb); }).join('\n\n'), sum: 'Áp dụng sửa từ ' + c.id + ' vào Parsed Content (chưa lưu nháp)', ver: nextVer(S.docVer) + ' (nháp)', st: 'Draft' });
      rerender(); toast('Đã sửa Parsed Content theo ' + c.id + ' (chưa lưu).');
    });
  }

  /* ======================= Tab 4 · Metadata ======================= */
  var MD = { edit: null };
  var CT = { Text: 'Văn bản', Number: 'Số', Date: 'Ngày', Boolean: 'Có / Không', Dropdown: 'Danh sách chọn' };
  function fmtMeta(f, v) {
    if (f.type === 'date') return fmtD(v);
    if (f.type === 'list') return (v || []).length ? v.map(function (x) { return '<span class="chip chip-neutral">' + esc(x) + '</span>'; }).join(' ') : '—';
    return esc(v === '' || v == null ? '—' : v);
  }
  function fmtCustom(d, v) { if (v === undefined || v === '') return '<span class="muted">—</span>'; if (d.type === 'Date') return fmtD(v); if (d.type === 'Boolean') return v ? 'Có' : 'Không'; return esc(v); }
  function renderMetadata() {
    var pane = $('[data-kd-pane="metadata"]'), W = S.W.meta, P = S.P.meta;
    var html = '<div class="kd-mdgrid">' + DATA.metaGroups.map(function (g) {
      var ch = g.fields.filter(function (f) { return !same(W[f.k], P[f.k]); }).length, ed = MD.edit === g.id;
      return '<section class="card kd-mdcard"><div class="kd-mdhead"><b>' + g.title + '</b>' + (ch ? '<span class="chip chip-warning">' + ch + ' thay đổi</span>' : '') + '<span class="grow"></span>' +
        (ed ? '<button class="btn btn-ghost btn-sm" type="button" data-md-cancel>Hủy</button><button class="btn btn-primary btn-sm" type="button" data-md-done>Xong</button>' : '<button class="btn btn-ghost btn-sm" type="button" data-md-edit="' + g.id + '">Sửa</button>') + '</div>' +
        '<dl class="kd-kv kd-mdkv">' + g.fields.map(function (f) {
          var mod = !same(W[f.k], P[f.k]), v = W[f.k], id = 'md-' + f.k, input;
          if (!ed || f.ro) return '<dt>' + f.l + '</dt><dd class="' + (f.wide ? 'is-wide ' : '') + (mod ? 'is-mod' : '') + '">' + fmtMeta(f, v) + (mod ? ' <span class="kd-modtag-s" title="Cũ: ' + esc(metaVal(P[f.k])) + '">đã sửa</span>' : '') + (f.ro && ed ? ' <span class="muted text-sm">(hệ thống)</span>' : '') + '</dd>';
          if (f.type === 'select') input = '<select id="' + id + '" class="input input-sm" data-mf="' + f.k + '">' + f.opts.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>';
          else if (f.type === 'textarea') input = '<textarea id="' + id + '" class="textarea input" rows="2" data-mf="' + f.k + '">' + esc(v) + '</textarea>';
          else if (f.type === 'date') input = '<input id="' + id + '" type="date" class="input input-sm" data-mf="' + f.k + '" value="' + esc(v) + '">';
          else if (f.type === 'list') input = '<input id="' + id + '" class="input input-sm" data-mf="' + f.k + '" data-list value="' + esc((v || []).join(', ')) + '" placeholder="Cách nhau bởi dấu phẩy">';
          else input = '<input id="' + id + '" class="input input-sm" data-mf="' + f.k + '" value="' + esc(v) + '">';
          return '<dt><label for="' + id + '">' + f.l + '</label></dt><dd class="' + (f.wide ? 'is-wide' : '') + '">' + input + '</dd>';
        }).join('') + '</dl>' + (ed ? '<p class="field-err" data-md-err hidden></p>' : '') + '</section>';
    }).join('') + '</div>';
    // custom fields
    var defs = S.kbSchema.filter(function (d) { return W.custom[d.k] !== undefined; }).concat(W._kbNew, W._docSchema);
    html += '<section class="card kd-mdcard kd-mdcustom"><div class="kd-mdhead"><b>Trường tùy chỉnh</b><span class="muted text-sm">Mọi trường đều phải có schema: riêng tài liệu này hoặc Custom Metadata Schema của KB.</span><span class="grow"></span><button class="btn btn-secondary btn-sm" type="button" data-md-add>+ Thêm trường</button></div>' +
      (defs.length ? '<table class="table table-dense kd-mini"><thead><tr><th>Trường</th><th>Kiểu</th><th>Phạm vi</th><th>Giá trị</th><th></th></tr></thead><tbody>' + defs.map(function (d) {
        var isNew = byId2(W._kbNew, d.k), isDoc = byId2(W._docSchema, d.k), mod = !same(W.custom[d.k], P.custom[d.k]);
        return '<tr' + (mod ? ' class="is-mod"' : '') + '><td><b>' + esc(d.l) + '</b>' + (d.desc ? '<div class="muted text-sm">' + esc(d.desc) + '</div>' : '') + '</td><td>' + CT[d.type] + '</td><td>' + (isDoc ? '<span class="chip chip-neutral">Chỉ tài liệu này</span>' : '<span class="chip chip-info">KB-wide</span>' + (isNew ? ' <span class="chip chip-warning">Đăng ký khi publish</span>' : ' <span class="muted text-sm">' + (d.usedBy || 1) + ' tài liệu dùng</span>')) + '</td>' +
          '<td>' + customInput(d, W.custom[d.k]) + (mod ? ' <span class="kd-modtag-s">đã sửa</span>' : '') + '</td><td class="right"><button class="btn btn-ghost btn-sm" type="button" data-md-del="' + d.k + '">' + (isDoc || isNew ? 'Xóa trường' : 'Gỡ khỏi tài liệu') + '</button></td></tr>';
      }).join('') + '</tbody></table>' : '<p class="muted">Chưa có trường tùy chỉnh.</p>') +
      '<p class="muted text-sm">Schema KB hiện có ' + S.kbSchema.length + ' trường. Sẽ được quản lý tập trung ở module Metadata Management (sắp có).</p></section>';
    html += '<div class="kd-pfoot kd-mdfoot"><span class="muted text-sm" data-md-state></span><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-md-discard>Hủy thay đổi</button><button class="btn btn-secondary btn-sm" type="button" data-md-save>Lưu bản nháp</button></div>';
    pane.innerHTML = html;
    var u = unsaved('meta');
    $('[data-md-state]', pane).textContent = u ? 'Có thay đổi chưa lưu' : (!same(S.D.meta, S.P.meta) ? 'Đã lưu vào bản nháp ' + nextVer(S.docVer) : 'Khớp với phiên bản ' + S.docVer);
    $('[data-md-save]', pane).disabled = !u || !!MD.edit; $('[data-md-discard]', pane).disabled = !u;
    bindMetadata(pane);
  }
  function customInput(d, v) {
    var a = ' class="input input-sm kd-cin" data-cv="' + d.k + '"';
    if (d.type === 'Date') return '<input type="date"' + a + ' value="' + esc(v || '') + '">';
    if (d.type === 'Number') return '<input type="number"' + a + ' value="' + esc(v == null ? '' : v) + '">';
    if (d.type === 'Boolean') return '<label class="check"><input type="checkbox" data-cv="' + d.k + '"' + (v ? ' checked' : '') + '> Có</label>';
    if (d.type === 'Dropdown') return '<select' + a + '><option value="">—</option>' + d.opts.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
    return '<input' + a + ' value="' + esc(v || '') + '">';
  }
  function bindMetadata(pane) {
    $$('[data-md-edit]', pane).forEach(function (b) { b.addEventListener('click', function () { if (MD.edit) return toast('Hoàn tất nhóm đang sửa trước.'); MD.edit = b.getAttribute('data-md-edit'); renderMetadata(); var f = $('[data-mf]', pane); if (f) f.focus(); }); });
    var c = $('[data-md-cancel]', pane); if (c) c.addEventListener('click', function () { MD.edit = null; renderMetadata(); });
    var d = $('[data-md-done]', pane); if (d) d.addEventListener('click', function () {
      var vals = {}, err = '';
      $$('[data-mf]', pane).forEach(function (i) { var k = i.getAttribute('data-mf'); vals[k] = i.hasAttribute('data-list') ? i.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean) : i.value.trim(); });
      if (vals.name !== undefined && !vals.name) err = 'Tên tài liệu không được để trống.';
      if (vals.effective && vals.expiry && vals.expiry < vals.effective) err = 'Ngày hết hiệu lực phải sau ngày hiệu lực.';
      if (err) { var e = $('[data-md-err]', pane); e.textContent = err; e.hidden = false; return; }
      for (var k in vals) S.W.meta[k] = vals[k];
      MD.edit = null; rerender();
    });
    $$('[data-cv]', pane).forEach(function (i) { i.addEventListener('change', function () {
      var k = i.getAttribute('data-cv'), d = customDef(k, S.W.meta), v = i.type === 'checkbox' ? i.checked : i.value;
      if (d.type === 'Number' && v !== '' && isNaN(+v)) { toast('Giá trị phải là số.'); return; }
      S.W.meta.custom[k] = d.type === 'Number' && v !== '' ? +v : v; renderTabs(); renderHeader(); renderPubBar(); renderMetadata();
    }); });
    $$('[data-md-del]', pane).forEach(function (b) { b.addEventListener('click', function () {
      var k = b.getAttribute('data-md-del'), d = customDef(k, S.W.meta), own = byId2(S.W.meta._docSchema, k) || byId2(S.W.meta._kbNew, k);
      confirmDlg(own ? 'Xóa trường "' + d.l + '"?' : 'Gỡ "' + d.l + '" khỏi tài liệu?', own ? '<p>Trường và giá trị sẽ bị xóa khỏi bản nháp.</p>' : '<p>Chỉ gỡ giá trị khỏi tài liệu này. Trường vẫn nằm trong schema KB cho các tài liệu khác.</p>', own ? 'Xóa trường' : 'Gỡ', function () {
        delete S.W.meta.custom[k];
        S.W.meta._docSchema = S.W.meta._docSchema.filter(function (x) { return x.k !== k; });
        S.W.meta._kbNew = S.W.meta._kbNew.filter(function (x) { return x.k !== k; });
        rerender();
      }, true);
    }); });
    $('[data-md-add]', pane).addEventListener('click', addFieldDialog);
    $('[data-md-save]', pane).addEventListener('click', function () { saveDocDraft(); });
    $('[data-md-discard]', pane).addEventListener('click', function () { confirmDlg('Hủy thay đổi metadata chưa lưu?', '<p>Các thay đổi metadata chưa lưu sẽ bị bỏ.</p>', 'Hủy thay đổi', function () { MD.edit = null; discardUnsaved('meta'); }, true); });
  }
  function slug(s) { return norm(s).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }
  function addFieldDialog() {
    var W = S.W.meta, reuse = S.kbSchema.filter(function (d) { return W.custom[d.k] === undefined; });
    var html = '<div class="segmented kd-seg" role="group"><button type="button" aria-pressed="true" data-mode="new">Tạo trường mới</button><button type="button" aria-pressed="false" data-mode="reuse"' + (reuse.length ? '' : ' disabled') + '>Dùng trường có sẵn của KB (' + reuse.length + ')</button></div>' +
      '<div data-m="reuse" hidden><div class="field"><label for="af-r">Trường trong schema KB</label><select id="af-r" class="input">' + reuse.map(function (d) { return '<option value="' + d.k + '">' + esc(d.l) + ' · ' + CT[d.type] + '</option>'; }).join('') + '</select></div></div>' +
      '<div data-m="new"><div class="field"><label for="af-n">Tên trường</label><input id="af-n" class="input" placeholder="VD: Mã quy trình nội bộ"></div>' +
      '<div class="field"><label for="af-t">Kiểu dữ liệu</label><select id="af-t" class="input">' + Object.keys(CT).map(function (k) { return '<option value="' + k + '">' + CT[k] + ' (' + k + ')</option>'; }).join('') + '</select></div>' +
      '<div class="field" data-opts hidden><label for="af-o">Các lựa chọn</label><input id="af-o" class="input" placeholder="Cách nhau bởi dấu phẩy"></div>' +
      '<div class="field"><label for="af-d">Mô tả</label><input id="af-d" class="input"></div>' +
      '<fieldset class="field kd-scope"><legend class="field-label">Phạm vi</legend><label class="check"><input type="radio" name="af-s" value="doc" checked> Chỉ tài liệu này <span class="muted text-sm">· không dùng được ở tài liệu khác</span></label><label class="check"><input type="radio" name="af-s" value="kb"> Toàn KB <span class="muted text-sm">· đăng ký vào Custom Metadata Schema của KB khi publish, tài liệu khác dùng lại được</span></label></fieldset></div>' +
      '<div class="field"><label>Giá trị cho tài liệu này</label><div data-val></div></div><p class="field-err" data-err hidden></p>';
    dlg({ title: 'Thêm trường metadata', size: 'md', html: html, mount: function (d) {
      var mode = 'new';
      function valInput() {
        var t = mode === 'reuse' ? customDef($('#af-r', d).value, W).type : $('#af-t', d).value;
        var opts = mode === 'reuse' ? (customDef($('#af-r', d).value, W).opts || []) : $('#af-o', d).value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
        $('[data-opts]', d).hidden = mode === 'reuse' || t !== 'Dropdown';
        $('[data-val]', d).innerHTML = customInput({ k: '__new', type: t, opts: opts }, t === 'Boolean' ? false : '').replace('kd-cin', 'kd-cin is-full');
      }
      $$('[data-mode]', d).forEach(function (b) { b.addEventListener('click', function () { mode = b.getAttribute('data-mode'); $$('[data-mode]', d).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); $('[data-m="new"]', d).hidden = mode !== 'new'; $('[data-m="reuse"]', d).hidden = mode !== 'reuse'; valInput(); }); });
      ['#af-t', '#af-r', '#af-o'].forEach(function (s) { var e = $(s, d); if (e) e.addEventListener('change', valInput); });
      valInput(); d.__mode = function () { return mode; };
    }, actions: [{ l: 'Hủy' }, { l: 'Thêm vào bản nháp', cls: 'btn-primary', fn: function (d) {
      var err = $('[data-err]', d), mode = d.__mode(), vi = $('[data-cv="__new"]', d), v = vi.type === 'checkbox' ? vi.checked : vi.value.trim();
      function fail(m) { err.textContent = m; err.hidden = false; return false; }
      if (mode === 'reuse') {
        var k = $('#af-r', d).value, def = customDef(k, W);
        if (def.type === 'Number' && v !== '' && isNaN(+v)) return fail('Giá trị phải là số.');
        W.custom[k] = def.type === 'Number' && v !== '' ? +v : v; rerender(); toast('Đã thêm "' + def.l + '" từ schema KB (chưa lưu).'); return;
      }
      var name = $('#af-n', d).value.trim(), type = $('#af-t', d).value, key = slug(name), scope = $('input[name="af-s"]:checked', d).value;
      if (!name) return fail('Nhập tên trường.');
      if (!key) return fail('Tên trường không hợp lệ.');
      if (customDef(key, W) || fieldDef(key)) return fail('Đã có trường "' + name + '" trong schema. Dùng trường có sẵn thay vì tạo mới.');
      var opts = $('#af-o', d).value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      if (type === 'Dropdown' && opts.length < 2) return fail('Danh sách chọn cần ít nhất 2 lựa chọn.');
      if (type === 'Number' && v !== '' && isNaN(+v)) return fail('Giá trị phải là số.');
      var nd = { k: key, l: name, type: type, desc: $('#af-d', d).value.trim(), scope: scope }; if (type === 'Dropdown') nd.opts = opts;
      (scope === 'kb' ? W._kbNew : W._docSchema).push(nd);
      W.custom[key] = type === 'Number' && v !== '' ? +v : v;
      rerender(); toast('Đã thêm trường "' + name + '" (' + (scope === 'kb' ? 'KB-wide, đăng ký khi publish' : 'chỉ tài liệu này') + ', chưa lưu).');
    } }] });
  }

  /* ======================= Tab 5 · History ======================= */
  var HS = { comp: '', by: '', ver: '', act: '', from: '', to: '' }, hsDate = null;
  function renderHistory() {
    var pane = $('[data-kd-pane="history"]');
    if (!pane.firstChild) {
      pane.innerHTML = '<section class="card kd-panel kd-hist"><div class="kd-ptool kd-hfil">' +
        '<select class="input input-sm" data-hf="comp" aria-label="Thành phần"></select><select class="input input-sm" data-hf="by" aria-label="Người sửa"></select><span data-h-date></span><select class="input input-sm" data-hf="ver" aria-label="Phiên bản"></select><select class="input input-sm" data-hf="act" aria-label="Hành động"></select>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-h-clear>Xóa lọc</button><span class="grow"></span><span class="muted text-sm" data-h-count></span></div>' +
        '<div class="kd-pbody"><table class="table kd-htable"><thead><tr><th>Thời gian</th><th>Người sửa</th><th>Thành phần</th><th>Hành động</th><th>Tóm tắt thay đổi</th><th>Phiên bản</th><th>Trạng thái</th></tr></thead><tbody data-h-rows></tbody></table></div>' +
        '<div class="kd-pfoot"><span class="muted text-sm">Lịch sử chỉ được ghi thêm, không sửa hay xóa được. Bấm một dòng để xem chi tiết.</span></div></section>';
      hsDate = ECP_DateRange.mount($('[data-h-date]', pane), { now: new Date(), onChange: function (f, t) { HS.from = f; HS.to = t; renderHistory(); } });
      $$('[data-hf]', pane).forEach(function (s) { s.addEventListener('change', function () { HS[s.getAttribute('data-hf')] = s.value; renderHistory(); }); });
      $('[data-h-clear]', pane).addEventListener('click', function () { HS = { comp: '', by: '', ver: '', act: '', from: '', to: '' }; hsDate.clear(); renderHistory(); });
      $('[data-h-rows]', pane).addEventListener('click', function (e) { var tr = e.target.closest('[data-h]'); if (tr) histDetail(tr.getAttribute('data-h')); });
      $('[data-h-rows]', pane).addEventListener('keydown', function (e) { var tr = e.target.closest('[data-h]'); if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); histDetail(tr.getAttribute('data-h')); } });
    }
    function opts(key, label, vals) { var s = $('[data-hf="' + key + '"]', pane); s.innerHTML = '<option value="">' + label + '</option>' + vals.map(function (v) { return '<option' + (v === HS[key] ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join(''); }
    var uniq = function (f) { var o = []; S.history.forEach(function (h) { var v = f(h); if (o.indexOf(v) === -1) o.push(v); }); return o; };
    opts('comp', 'Tất cả thành phần', ['Parsed Content', 'Chunk', 'Entity', 'Relationship', 'Metadata', 'Version']);
    opts('by', 'Tất cả người sửa', uniq(function (h) { return h.by; }));
    opts('ver', 'Tất cả phiên bản', uniq(function (h) { return h.ver.split(' ')[0]; }));
    opts('act', 'Tất cả hành động', uniq(function (h) { return h.act; }));
    var rows = S.history.filter(function (h) {
      return (!HS.comp || h.comp === HS.comp) && (!HS.by || h.by === HS.by) && (!HS.ver || h.ver.split(' ')[0] === HS.ver) && (!HS.act || h.act === HS.act) && ECP_DateRange.inRange(h.at, HS.from, HS.to);
    });
    $('[data-h-count]', pane).textContent = rows.length + ' / ' + S.history.length + ' bản ghi';
    $('[data-h-rows]', pane).innerHTML = rows.length ? rows.map(function (h) {
      return '<tr data-h="' + h.id + '" tabindex="0"><td class="nowrap tnum">' + fmtDT(h.at) + '</td><td class="nowrap">' + esc(h.by) + '</td><td class="nowrap">' + esc(h.comp) + '</td><td class="nowrap">' + esc(h.act) + '</td><td>' + esc(h.sum) + '</td><td class="nowrap">' + esc(h.ver) + '</td><td><span class="chip ' + (h.st === 'Draft' ? 'chip-warning' : 'chip-success') + '">' + h.st + '</span></td></tr>';
    }).join('') : '<tr><td colspan="7" class="muted">Không có bản ghi khớp bộ lọc.</td></tr>';
  }
  function histDetail(id) {
    var h = byId(S.history, id);
    dlg({ title: 'Chi tiết thay đổi · ' + h.id, size: 'lg', html:
      '<dl class="kd-kv kd-hkv"><dt>Trường thay đổi</dt><dd>' + esc(h.field) + '</dd><dt>Thành phần</dt><dd>' + esc(h.comp) + ' · ' + esc(h.act) + '</dd><dt>Người sửa</dt><dd>' + esc(h.by) + '</dd><dt>Thời gian</dt><dd>' + fmtDT(h.at) + '</dd><dt>Phiên bản liên quan</dt><dd>' + esc(h.ver) + '</dd><dt>Trạng thái</dt><dd><span class="chip ' + (h.st === 'Draft' ? 'chip-warning' : 'chip-success') + '">' + h.st + '</span></dd></dl>' +
      '<div class="kd-oldnew"><div><div class="kd-on-h">Giá trị cũ</div><div class="kd-on-b">' + (h.old ? esc(h.old) : '<span class="muted">(chưa có)</span>') + '</div></div><div><div class="kd-on-h">Giá trị mới</div><div class="kd-on-b">' + (h.nw ? esc(h.nw) : '<span class="muted">(đã xóa)</span>') + '</div></div></div>' +
      (h.old && h.nw ? '<div class="kd-diff"><div class="kd-diff-h">So sánh</div><div class="kd-diff-b">' + diffHtml(h.old, h.nw) + '</div></div>' : '') +
      '<p class="muted text-sm">Bản ghi này không sửa hay xóa được.</p>' });
  }

  /* ---------- more menu ---------- */
  function moreMenu(btn) {
    var m = $('[data-kd-menu]');
    if (!m.hidden) { m.hidden = true; return; }
    var r = btn.getBoundingClientRect(); m.hidden = false; m.style.top = (r.bottom + scrollY + 4) + 'px'; m.style.left = (r.right + scrollX - m.offsetWidth) + 'px';
  }

  var PANES = { preview: renderPreview, chunks: renderChunks, metadata: renderMetadata, history: renderHistory, graph: function () { KD.graph.render(); } };
  window.KD = { S: S, DATA: DATA, $: $, $$: $$, esc: esc, clone: clone, same: same, fmtDT: fmtDT, nowIso: nowIso, nextVer: nextVer, rec: rec, dlg: dlg, confirmDlg: confirmDlg, toast: toast,
    rerender: rerender, renderTabs: renderTabs, renderHeader: renderHeader, runJob: runJob, unsaved: unsaved, hasGraphDraft: hasGraphDraft, diffHtml: diffHtml, byId: byId,
    goChunk: function (id) { go('chunks', function () { CK.sel = id; CK.f = ''; CK.q = ''; var f = $('[data-ck-f]'); if (f) f.value = ''; renderChunks(); }); }, graph: null };

  document.addEventListener('DOMContentLoaded', function () {
    var t = new URLSearchParams(location.search).get('tab'); if (t && PANES[t]) S.tab = t;
    var kbp = new URLSearchParams(location.search).get('kb'), kb = kbp && window.ECP_KB && ECP_KB.get(kbp);
    if (kb) { DATA.doc.kb = kb.id; DATA.doc.kbName = kb.name; }
    var ck = $('[data-kd-crumb-kb]'); ck.textContent = DATA.doc.kbName; ck.href = 'kb-workspace.html?kb=' + DATA.doc.kb;
    $('[data-kd-tabs]').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b) go(b.getAttribute('data-tab')); });
    $('[data-kd-tabs]').addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var i = TABS.map(function (x) { return x[0]; }).indexOf(S.tab), n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length][0];
      go(n, function () { $('[data-tab="' + n + '"]').focus(); });
    });
    $('[data-kd-editmeta]').addEventListener('click', function () { go('metadata', function () { if (!MD.edit) { MD.edit = 'general'; renderMetadata(); } }); });
    $('[data-kd-more]').addEventListener('click', function (e) { e.stopPropagation(); moreMenu(e.currentTarget); });
    document.addEventListener('click', function (e) { if (!e.target.closest('[data-kd-menu]')) $('[data-kd-menu]').hidden = true; });
    $('[data-kd-menu]').addEventListener('click', function (e) {
      var a = e.target.closest('[data-mi]'); if (!a) return; $('[data-kd-menu]').hidden = true;
      var k = a.getAttribute('data-mi');
      if (k === 'versions') versionsDialog();
      if (k === 'download') toast('Đang tải bản gốc ' + DATA.doc.file + '.');
      if (k === 'copy') toast('Đã sao chép liên kết tài liệu.');
      if (k === 'full') confirmDlg('Xử lý lại toàn bộ tài liệu?', '<p>Chạy lại toàn bộ pipeline: parse, chunk, embedding, index và dựng lại graph. Các manual override và chỉnh sửa Parsed Content sẽ bị thay bằng kết quả parse mới.</p><p class="kd-note is-warn">Chỉ dùng khi bản gốc thay đổi. Sửa nội dung thông thường nên publish phiên bản để hệ thống chỉ chạy bước cần thiết.</p>', 'Xử lý lại toàn bộ', function () { toast('Đã tạo job xử lý lại toàn bộ (mô phỏng).'); }, true);
    });
    window.addEventListener('beforeunload', function (e) { if (anyUnsavedDoc() || unsaved('graph')) { e.preventDefault(); e.returnValue = ''; } });
    rerender();
  });
})();
