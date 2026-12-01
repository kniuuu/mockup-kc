/* Document Detail · tab History.
   "Phiên bản": timeline of document versions (draft on top, then published, newest first) with a detail panel,
   read-only view of an old version and a parsed-content compare between two versions.
   "Nhật ký thay đổi": the immutable audit log (every change record) with filters and an old / new detail view.
   Filter "Graph" (also ?hf=graph, and "Xem lịch sử Graph" in the Knowledge Graph tab): versions whose Graph changed, with the
   entities / relationships added, edited or removed and their evidence.
   Restore, the same flow everywhere: pick an old version → see what changes → restore into the draft → Publish Version.
   "Khôi phục phiên bản vào bản nháp" = content, metadata and Graph of that version; "Khôi phục Graph vào bản nháp" = only its Graph,
   the draft's content and metadata stay. The version in use stays live until the restored draft is published. */
(function () {
  var KD = window.KD, S = KD.S, $ = KD.$, $$ = KD.$$, esc = KD.esc;
  var H = { mode: 'versions', sel: null, cmp: '', graph: new URLSearchParams(location.search).get('hf') === 'graph' }, HS = { comp: '', by: '', ver: '', act: '', from: '', to: '' }, hsDate = null;

  function versions() {
    var out = [];
    if (KD.hasDocDraft() || KD.anyUnsavedDoc()) {
      var pl = KD.planJobs(S.P, KD.anyUnsavedDoc() ? S.W : S.D);
      var pl = KD.planJobs(S.P, KD.anyUnsavedDoc() ? S.W : S.D, KD.unsaved('graph') ? S.GW : S.GD), gch = pl.graph.length > 0;
      out.push({ v: KD.nextVer(S.docVer), draft: true, st: 'Draft', at: S.draftAt, by: S.draftBy || KD.ME, note: (S.restore ? KD.restoreText() + ' · ' : '') + KD.summaryText(pl), comps: [], jobs: pl.jobs.map(function (j) { return j.n; }), snap: 'draft', graph: gch ? KD.nextVer(S.graphVer, 'g') : S.graphVer, gch: gch });
    }
    S.docVersions.forEach(function (v, i) {
      var older = S.docVersions[i + 1];
      out.push({ v: v.v, st: 'Published', cur: i === 0, at: v.at, by: v.by, note: v.note || v.comps.join(', '), comps: v.comps, jobs: v.jobs, graph: v.graph, prevGraph: older && older.graph, gch: !older || older.graph !== v.graph, snap: S.snap[v.v] ? v.v : null });
    });
    return H.graph ? out.filter(function (v) { return v.gch; }) : out;
  }
  function blocksOf(key) { return key === 'draft' ? (KD.anyUnsavedDoc() ? S.W.blocks : S.D.blocks) : S.snap[key]; }

  function render() {
    var pane = $('[data-kd-pane="history"]');
    if (!pane.__built) { build(pane); pane.__built = true; }
    $$('[data-hmode]', pane).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-hmode') === H.mode)); });
    $('[data-hgraph]', pane).setAttribute('aria-pressed', String(H.graph));
    $('[data-h-versions]', pane).hidden = H.mode !== 'versions'; $('[data-h-log]', pane).hidden = H.mode !== 'log';
    if (H.mode === 'versions') renderVersions(); else renderLog();
  }
  function build(pane) {
    pane.innerHTML = '<section class="card kd-panel kd-hist">' +
      '<div class="kd-phead"><b>Lịch sử phiên bản</b><button type="button" class="chip-filter" data-hgraph aria-pressed="false" title="Chỉ các phiên bản và bản ghi có thay đổi Knowledge Graph">Graph</button><span class="grow"></span><div class="segmented" role="group" aria-label="Chế độ xem"><button type="button" data-hmode="versions" aria-pressed="true">Phiên bản</button><button type="button" data-hmode="log" aria-pressed="false">Nhật ký thay đổi</button></div></div>' +
      '<div class="kd-hsplit" data-h-versions><ol class="kd-tl" data-h-tl></ol><div class="kd-hdet" data-h-det></div></div>' +
      '<div data-h-log hidden><div class="kd-ptool kd-hfil">' +
        '<select class="input input-sm" data-hf="comp" aria-label="Thành phần"></select><select class="input input-sm" data-hf="by" aria-label="Người sửa"></select><span data-h-date></span><select class="input input-sm" data-hf="ver" aria-label="Phiên bản"></select><select class="input input-sm" data-hf="act" aria-label="Hành động"></select>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-h-clear>Xóa lọc</button><span class="grow"></span><span class="muted text-sm" data-h-count></span></div>' +
        '<div class="kd-pbody kd-hlog"><table class="table kd-htable"><thead><tr><th>Thời gian</th><th>Người sửa</th><th>Thành phần</th><th>Hành động</th><th>Tóm tắt thay đổi</th><th>Phiên bản</th><th>Trạng thái</th></tr></thead><tbody data-h-rows></tbody></table></div>' +
        '<div class="kd-pfoot"><span class="muted text-sm">Bản ghi chỉ được ghi thêm, không sửa hay xóa được. Bấm một dòng để xem giá trị cũ và mới.</span></div></div></section>';
    $$('[data-hmode]', pane).forEach(function (b) { b.addEventListener('click', function () { H.mode = b.getAttribute('data-hmode'); render(); }); });
    $('[data-hgraph]', pane).addEventListener('click', function () { H.graph = !H.graph; H.sel = null; H.cmp = ''; render(); });
    $('[data-h-tl]', pane).addEventListener('click', function (e) { var li = e.target.closest('[data-hv]'); if (li) { H.sel = li.getAttribute('data-hv'); H.cmp = ''; renderVersions(); } });
    $('[data-h-tl]', pane).addEventListener('keydown', function (e) { var li = e.target.closest('[data-hv]'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); H.sel = li.getAttribute('data-hv'); H.cmp = ''; renderVersions(); } });
    $('[data-h-det]', pane).addEventListener('click', function (e) {
      var b;
      if ((b = e.target.closest('[data-h-snap]'))) return KD.snapDialog(b.getAttribute('data-h-snap'));
      if (e.target.closest('[data-h-review]')) return KD.reviewDoc();
      if ((b = e.target.closest('[data-h-restore]'))) return restoreDlg(b.getAttribute('data-h-restore'), b.getAttribute('data-scope'));
      if ((b = e.target.closest('[data-h-rec]'))) return detail(b.getAttribute('data-h-rec'));
      if (e.target.closest('[data-h-all]')) { HS = { comp: '', by: '', ver: H.sel, act: '', from: '', to: '' }; H.mode = 'log'; if (hsDate) hsDate.clear(); render(); }
    });
    $('[data-h-det]', pane).addEventListener('change', function (e) { if (e.target.matches('[data-h-cmp]')) { H.cmp = e.target.value; renderVersions(); } });
    hsDate = ECP_DateRange.mount($('[data-h-date]', pane), { now: new Date(), onChange: function (f, t) { HS.from = f; HS.to = t; renderLog(); } });
    $$('[data-hf]', pane).forEach(function (s) { s.addEventListener('change', function () { HS[s.getAttribute('data-hf')] = s.value; renderLog(); }); });
    $('[data-h-clear]', pane).addEventListener('click', function () { HS = { comp: '', by: '', ver: '', act: '', from: '', to: '' }; hsDate.clear(); renderLog(); });
    $('[data-h-rows]', pane).addEventListener('click', function (e) { var tr = e.target.closest('[data-h]'); if (tr) detail(tr.getAttribute('data-h')); });
    $('[data-h-rows]', pane).addEventListener('keydown', function (e) { var tr = e.target.closest('[data-h]'); if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); detail(tr.getAttribute('data-h')); } });
  }
  function renderVersions() {
    var vs = versions();
    if (!vs.length) { $('[data-h-tl]').innerHTML = ''; $('[data-h-det]').innerHTML = '<p class="muted">Chưa có phiên bản nào thay đổi Graph.</p>'; return; }
    if (!H.sel || !vs.some(function (v) { return v.v === H.sel; })) H.sel = vs[0].v;
    $('[data-h-tl]').innerHTML = vs.map(function (v) {
      return '<li class="kd-tli' + (v.v === H.sel ? ' is-sel' : '') + (v.draft ? ' is-draft' : v.cur ? ' is-cur' : '') + '" data-hv="' + v.v + '" tabindex="0" role="button" aria-pressed="' + (v.v === H.sel) + '">' +
        '<span class="kd-tl-dot"></span><div class="kd-tl-main"><div class="kd-tl-top"><b>' + v.v + '</b>' + (v.graph ? '<span class="muted text-sm">· ' + v.graph + '</span>' : '') + '<span class="chip ' + (v.draft ? 'chip-warning' : 'chip-success') + '">' + v.st + '</span>' + (v.cur ? '<span class="muted text-sm">Đang dùng</span>' : '') + '</div>' +
        '<div class="muted text-sm">' + (v.at ? KD.fmtDT(v.at) : 'Chưa lưu') + ' · ' + esc(v.by) + '</div></div><div class="kd-tl-note">' + esc(v.note) + '</div></li>';
    }).join('');
    var v = vs.filter(function (x) { return x.v === H.sel; })[0], recs = S.history.filter(function (h) { return h.ver.split(' ')[0] === v.v && (!H.graph || isGraphRec(h)); });
    var others = vs.filter(function (x) { return x.v !== v.v && x.snap; });
    var cmp = '';
    if (H.cmp) {
      var o = vs.filter(function (x) { return x.v === H.cmp; })[0], older = vs.indexOf(o) > vs.indexOf(v) ? o : v, newer = older === o ? v : o;
      var A = blocksOf(older.snap), B = blocksOf(newer.snap), ids = B.filter(function (b) { return !KD.same(KD.byId(A, b.id), b); }).map(function (b) { return b.id; });
      cmp = '<div class="kd-hcmp"><p class="muted text-sm">Nội dung parse từ <b>' + older.v + '</b> (gạch) → <b>' + newer.v + '</b> (tô xanh)</p>' + (ids.length ? ids.map(function (id) { var a = KD.byId(A, id), b = KD.byId(B, id); return '<div class="kd-diff"><div class="kd-diff-h">' + esc(KD.blockLabel(b)) + '</div><div class="kd-diff-b">' + KD.diffHtml(KD.blockText(a), KD.blockText(b)) + '</div></div>'; }).join('') : '<p class="kd-empty-inline">Nội dung parse giống nhau. Hai phiên bản khác ở chunk hoặc metadata.</p>') + '</div>';
    }
    $('[data-h-det]').innerHTML = '<div class="kd-hdet-head"><div><h3>' + (v.draft ? 'Bản nháp ' : 'Phiên bản ') + v.v + '</h3><div class="muted text-sm">' + (v.at ? KD.fmtDT(v.at) : 'Chưa lưu') + ' · ' + esc(v.by) + '</div></div><span class="chip ' + (v.draft ? 'chip-warning' : 'chip-success') + '">' + v.st + (v.cur ? ' · Đang dùng' : '') + '</span></div>' +
      '<p class="kd-hnote">' + esc(v.note) + '</p>' +
      '<dl class="kd-kv">' + (v.comps.length ? '<dt>Thành phần thay đổi</dt><dd>' + esc(v.comps.join(', ')) + '</dd>' : '') + (v.jobs && v.jobs.length ? '<dt>' + (v.draft ? 'Sẽ xử lý khi publish' : 'Đã xử lý') + '</dt><dd>' + esc(v.jobs.join(', ')) + '</dd>' : '') + (v.graph ? '<dt>Knowledge Graph</dt><dd>' + v.graph + '</dd>' : '') + '</dl>' +
      (v.draft ? '<p class="kd-note">Bản nháp chưa ảnh hưởng tìm kiếm. Phiên bản ' + S.docVer + ' vẫn đang được sử dụng.</p>' : '<p class="muted text-sm">Phiên bản đã publish chỉ xem được, không sửa trực tiếp. Muốn thay đổi, hãy chỉnh sửa để tạo bản nháp mới.</p>') +
      graphSection(v) +
      '<div class="kd-ck-acts">' + (v.snap && !H.graph ? '<button class="btn btn-secondary btn-sm" type="button" data-h-snap="' + v.snap + '">Xem nội dung (chỉ đọc)</button>' : '') + (v.draft ? '<button class="btn btn-secondary btn-sm" type="button" data-h-review>Xem thay đổi</button>' : '') +
        (!v.draft && !v.cur && S.gsnap[v.graph] ? (H.graph ? '<button class="btn btn-primary btn-sm" type="button" data-h-restore="' + v.v + '" data-scope="graph">Khôi phục Graph vào bản nháp</button>'
          : '<button class="btn btn-secondary btn-sm" type="button" data-h-restore="' + v.v + '" data-scope="doc">Khôi phục phiên bản vào bản nháp</button>') : '') +
        (v.snap && others.length && !H.graph ? '<label class="kd-hcmp-l"><span class="muted text-sm">So sánh với</span><select class="input input-sm" data-h-cmp><option value="">Chọn phiên bản…</option>' + others.map(function (o) { return '<option value="' + o.v + '"' + (H.cmp === o.v ? ' selected' : '') + '>' + o.v + ' · ' + o.st + '</option>'; }).join('') + '</select></label>' : '') + '</div>' + cmp +
      '<h4 class="kd-sub">Thay đổi trong phiên bản (' + recs.length + ')</h4>' + (recs.length ? '<ul class="kd-hrecs">' + recs.slice(0, 8).map(function (h) { return '<li><button type="button" class="kd-linkbtn" data-h-rec="' + h.id + '">' + esc(h.sum) + '</button><span class="muted text-sm">' + esc(h.comp) + ' · ' + esc(h.by) + ' · ' + KD.fmtDT(h.at) + '</span></li>'; }).join('') + '</ul>' + (recs.length > 8 ? '<button class="kd-linkbtn" type="button" data-h-all>Xem tất cả ' + recs.length + ' bản ghi</button>' : '<button class="kd-linkbtn" type="button" data-h-all>Mở trong nhật ký thay đổi</button>') : '<p class="muted text-sm">Chưa có bản ghi.</p>');
  }
  function renderLog() {
    var pane = $('[data-kd-pane="history"]');
    function opts(key, label, vals) { var s = $('[data-hf="' + key + '"]', pane); s.innerHTML = '<option value="">' + label + '</option>' + vals.map(function (v) { return '<option' + (v === HS[key] ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join(''); }
    var uniq = function (f) { var o = []; S.history.forEach(function (h) { var v = f(h); if (o.indexOf(v) === -1) o.push(v); }); return o; };
    opts('comp', 'Tất cả thành phần', ['Parsed Content', 'Chunk', 'Entity', 'Relationship', 'Metadata', 'Version']);
    opts('by', 'Tất cả người sửa', uniq(function (h) { return h.by; }));
    opts('ver', 'Tất cả phiên bản', uniq(function (h) { return h.ver.split(' ')[0]; }));
    opts('act', 'Tất cả hành động', uniq(function (h) { return h.act; }));
    var rows = S.history.filter(function (h) {
      return (!H.graph || isGraphRec(h)) && (!HS.comp || h.comp === HS.comp) && (!HS.by || h.by === HS.by) && (!HS.ver || h.ver.split(' ')[0] === HS.ver) && (!HS.act || h.act === HS.act) && ECP_DateRange.inRange(h.at, HS.from, HS.to);
    });
    $('[data-h-count]', pane).textContent = rows.length + ' / ' + S.history.length + ' bản ghi';
    $('[data-h-rows]', pane).innerHTML = rows.length ? rows.map(function (h) {
      return '<tr data-h="' + h.id + '" tabindex="0"><td class="nowrap tnum">' + KD.fmtDT(h.at) + '</td><td class="nowrap">' + esc(h.by) + '</td><td class="nowrap">' + esc(h.comp) + '</td><td class="nowrap">' + esc(h.act) + '</td><td>' + esc(h.sum) + '</td><td class="nowrap">' + esc(h.ver) + '</td><td><span class="chip ' + (h.st === 'Draft' ? 'chip-warning' : 'chip-success') + '">' + h.st + '</span></td></tr>';
    }).join('') : '<tr><td colspan="7"><div class="kd-empty"><b>Không có bản ghi khớp bộ lọc</b><span class="muted text-sm">Thử bỏ bớt điều kiện lọc.</span></div></td></tr>';
  }
  function detail(id) {
    var h = KD.byId(S.history, id);
    KD.dlg({ title: 'Chi tiết thay đổi · ' + h.id, size: 'lg', html:
      '<dl class="kd-kv kd-hkv"><dt>Đối tượng thay đổi</dt><dd>' + esc(h.field) + '</dd><dt>Thành phần</dt><dd>' + esc(h.comp) + ' · ' + esc(h.act) + '</dd><dt>Người sửa</dt><dd>' + esc(h.by) + '</dd><dt>Thời gian</dt><dd>' + KD.fmtDT(h.at) + '</dd><dt>Phiên bản</dt><dd>' + esc(h.ver) + '</dd><dt>Trạng thái</dt><dd><span class="chip ' + (h.st === 'Draft' ? 'chip-warning' : 'chip-success') + '">' + h.st + '</span></dd></dl>' +
      '<div class="kd-oldnew"><div><div class="kd-on-h">Giá trị cũ</div><div class="kd-on-b">' + (h.old ? esc(h.old) : '<span class="muted">(chưa có)</span>') + '</div></div><div><div class="kd-on-h">Giá trị mới</div><div class="kd-on-b">' + (h.nw ? esc(h.nw) : '<span class="muted">(đã xóa)</span>') + '</div></div></div>' +
      (h.old && h.nw ? '<div class="kd-diff"><div class="kd-diff-h">So sánh</div><div class="kd-diff-b">' + KD.diffHtml(h.old, h.nw) + '</div></div>' : '') +
      '<p class="muted text-sm">Bản ghi này không sửa hay xóa được.</p>' });
  }
  function isGraphRec(h) { return h.comp === 'Entity' || h.comp === 'Relationship' || !!h.graph || /^g\d/.test(h.ver); }
  /* the Graph part of a version: document + graph version, who / when, and the instances added / edited / removed with evidence */
  function graphSection(v) {
    if (!H.graph && !v.gch) return '';
    var gi = S.graphVersions.filter(function (g) { return g.v === v.graph; })[0], d;
    if (v.draft) d = KD.graphDiffDraft(true);
    else d = S.gsnap[v.prevGraph] && S.gsnap[v.graph] ? KD.graphDiff(S.gsnap[v.prevGraph], S.gsnap[v.graph]) : null;
    var head = '<h4 class="kd-sub">Knowledge Graph · ' + v.v + ' · ' + v.graph + '</h4><dl class="kd-kv"><dt>Phiên bản</dt><dd>Tài liệu ' + v.v + ' · Graph ' + v.graph + (v.prevGraph ? ' <span class="muted">(trước đó ' + v.prevGraph + ')</span>' : '') + '</dd>' +
      (gi ? '<dt>Người thực hiện</dt><dd>' + esc(gi.by) + ' · ' + KD.fmtDT(gi.at) + '</dd><dt>Ghi chú</dt><dd>' + esc(gi.note) + '</dd>' : v.draft ? '<dt>Trạng thái</dt><dd>Trong bản nháp, chưa có hiệu lực</dd>' : '') + '</dl>';
    if (!v.gch) return head + '<p class="muted text-sm">Phiên bản này không đổi Graph.</p>';
    if (!d) { var g = S.gsnap[v.graph]; return head + '<p class="muted text-sm">Dựng Graph lần đầu' + (g ? ': ' + g.nodes.length + ' entity, ' + g.edges.length + ' quan hệ' : '') + '.</p>'; }
    return head + (d.length ? KD.graphReview(d, v.draft ? (KD.unsaved('graph') ? S.GW : S.GD) : S.gsnap[v.graph]) : '<p class="muted text-sm">Không có thay đổi entity / quan hệ.</p>');
  }
  /* restore an old version into the draft: whole version (content, metadata, Graph) or only its Graph */
  function restoreDlg(ver, scope) {
    var v = versions().filter(function (x) { return x.v === ver; })[0] || S.docVersions.filter(function (x) { return x.v === ver; })[0], g = v.graph, target = KD.clone(S.gsnap[g]);
    var dv = KD.nextVer(S.docVer), hasDraft = KD.hasDocDraft() || KD.anyUnsaved(), gOnly = scope === 'graph';
    var cur = KD.graphDiffDraft(true), lost = gOnly ? cur : null, plNow = KD.planJobs(S.P, KD.anyUnsavedDoc() ? S.W : S.D, KD.unsaved('graph') ? S.GW : S.GD);
    var toGraph = KD.graphDiff(S.GP, target);
    var h = '<dl class="kd-kv"><dt>Phiên bản nguồn</dt><dd>Tài liệu <b>' + v.v + '</b> · Graph <b>' + g + '</b></dd><dt>Phạm vi khôi phục</dt><dd>' +
        (gOnly ? 'Chỉ Knowledge Graph. Nội dung và metadata của bản nháp giữ nguyên.' : 'Nội dung parse, chunk, metadata và Knowledge Graph của ' + v.v + '.') + '</dd><dt>Khôi phục vào</dt><dd>Bản nháp ' + dv + (hasDraft ? ' (đang có)' : ' (tạo mới từ ' + S.docVer + ' · ' + S.graphVer + ' đang dùng)') + '</dd></dl>';
    if (hasDraft) {
      h += '<div class="banner banner-warning kd-gban"><b>Phần sẽ bị thay thế trong bản nháp ' + dv + '</b>' +
        (gOnly ? (lost.length ? '<ul class="kd-lost">' + lost.map(function (x) { return '<li>' + (x.act === 'Xóa' ? 'Gỡ' : x.act) + ' ' + (x.comp === 'Entity' ? 'entity ' : 'quan hệ ') + esc(KD.graphLabel(KD.unsaved('graph') ? S.GW : S.GD, x.x, x.comp)) + '</li>'; }).join('') + '</ul>' : '<p>Bản nháp chưa có thay đổi Graph; Graph của bản nháp được thay bằng ' + g + '.</p>') +
          (!KD.same(S.D, S.P) || KD.anyUnsavedDoc() ? '<p>Giữ nguyên: thay đổi nội dung / metadata của bản nháp (' + esc(KD.summaryText({ blocks: plNow.blocks, chunks: plNow.chunks, meta: plNow.meta })) + ').</p>' : '')
          : '<p>' + esc(KD.summaryText(plNow)) + '</p>') + '</div>';
    }
    h += '<h3 class="kd-sub">Graph sau khi khôi phục so với ' + S.graphVer + ' đang dùng</h3>' + (toGraph.length ? KD.graphReview(toGraph, target) : '<p class="muted">Giống Graph đang dùng.</p>') +
      '<p class="kd-note">' + S.docVer + ' · ' + S.graphVer + ' vẫn có hiệu lực đến khi Publish ' + dv + ' thành công. Trước khi publish, hệ thống kiểm tra lại chunk nguồn và ràng buộc ontology. Publish tạo phiên bản mới ' + dv + '; các phiên bản cũ vẫn mở được.</p>';
    KD.dlg({ title: (gOnly ? 'Khôi phục Graph từ ' : 'Khôi phục phiên bản ') + v.v + ' · ' + g + ' vào bản nháp?', size: 'lg', html: h,
      actions: [{ l: 'Hủy' }, { l: gOnly ? 'Khôi phục Graph vào bản nháp' : 'Khôi phục vào bản nháp', cls: 'btn-primary', fn: function () {
        if (!gOnly) {
          S.D.blocks = KD.clone(S.snap[v.v] || S.P.blocks); KD.rechunk(S.D, false); S.W = KD.clone(S.D);   /* mock: metadata of old versions equals the current one */
        }
        S.GD = target; S.GW = KD.clone(target); S.gBase = S.graphVer;
        S.restore = { scope: gOnly ? 'graph' : 'doc', doc: v.v, graph: g };
        S.draftAt = KD.nowIso(); S.draftBy = KD.ME;
        KD.rec({ comp: 'Version', act: 'Khôi phục', field: gOnly ? 'Knowledge Graph' : 'Nội dung, metadata và Graph', old: S.docVer + ' · ' + S.graphVer, nw: v.v + ' · ' + g, sum: KD.restoreText() + ' vào bản nháp ' + dv + (gOnly ? ' (chỉ Graph)' : ''), ver: dv + ' (nháp)', st: 'Draft', graph: true });
        H.sel = dv; KD.rerender(); KD.toast(KD.restoreText() + ' vào bản nháp ' + dv + '. Bấm Publish ' + dv + ' để có hiệu lực.');
      } }] });
  }
  KD.histGraph = function () { H.graph = true; H.mode = 'versions'; H.sel = null; render(); };
  KD.restoreDlg = restoreDlg;
  KD.pane('history', render);
})();
