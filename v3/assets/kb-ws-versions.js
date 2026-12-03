/* KB workspace (v3) · tab Phiên bản: version history of the Knowledge Base (ECP_KB.versions), laid out like
   Document Detail › Phiên bản & đồng bộ: "Phiên bản" = timeline (newest first, the version in use marked) with a detail panel;
   "Nhật ký thay đổi" = the KB's append-only change log with filters. History always starts at v1.0; each Publish in
   Quality › Knowledge Correction makes vX.Y+1. Khôi phục makes a NEW version from an old one (history is never rewritten). */
(function () {
  var W, P = window.ECP_KB, pane, H = { mode: 'versions', sel: null }, LF = { k: '', by: '' };
  var KIND = { kb: 'Thông tin KB', meta: 'Metadata', people: 'Thành viên', publish: 'Phiên bản', status: 'Trạng thái' };
  function person(id) { var p = P.person(id); return p ? p.name : id; }
  function when(iso) { return new Intl.DateTimeFormat(document.documentElement.lang || 'vi', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); }
  function chg(c) {
    if (!c) return '';
    return [c.add ? '<span class="kv-add">+' + c.add + '</span>' : '', c.mod ? '<span class="kv-mod">~' + c.mod + '</span>' : '', c.del ? '<span class="kv-del">−' + c.del + '</span>' : ''].filter(Boolean).join(' ');
  }
  /* changes of a version: recorded at publish (items), otherwise a sample list matching its counts */
  var SAMPLE = [['Thêm', 'Entity', 'Điều 15 – Hạn mức cấp tín dụng SME'], ['Sửa', 'Relationship', 'Hồ sơ vay vốn —thuộc→ Quy trình thẩm định'], ['Thêm', 'Relationship', 'Hội đồng tín dụng —phê duyệt→ Khoản vay > 50 tỷ'],
    ['Xóa', 'Entity', 'Phụ lục 03 (bản cũ)'], ['Sửa', 'Entity', 'Tài sản bảo đảm: thêm thuộc tính Tỷ lệ cho vay'], ['Thêm', 'Entity', 'Biểu mẫu BM-12'], ['Sửa', 'Relationship', 'Quy định 1205 —thay thế→ Quy định 0917']];
  function items(v, i) {
    if (v.items) return v.items;
    if (!v.ch) return [];
    var n = v.ch.add + v.ch.mod + v.ch.del, out = [];
    for (var j = 0; j < Math.min(n, 5); j++) out.push(SAMPLE[(i + j) % SAMPLE.length]);
    return out.map(function (x) { return { act: x[0], comp: x[1], label: x[2] }; });
  }
  function render() {
    if (!pane.__built) build();
    Array.prototype.forEach.call(pane.querySelectorAll('[data-kv-mode]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-kv-mode') === H.mode)); });
    pane.querySelector('[data-kv-versions]').hidden = H.mode !== 'versions'; pane.querySelector('[data-kv-log]').hidden = H.mode !== 'log';
    if (H.mode === 'versions') versions(); else logView();
  }
  function build() {
    pane.__built = true;
    pane.innerHTML = '<section class="card kv-hist"><div class="kv-phead"><b>Lịch sử phiên bản</b><span class="muted text-sm">Mỗi lần Publish ở Quality › Knowledge Correction tạo một phiên bản mới. Phiên bản đang dùng là phiên bản Explorer, API và Evaluation sử dụng.</span><span class="grow"></span>' +
      '<div class="segmented" role="group" aria-label="Chế độ xem"><button type="button" data-kv-mode="versions" aria-pressed="true">Phiên bản</button><button type="button" data-kv-mode="log" aria-pressed="false">Nhật ký thay đổi</button></div></div>' +
      '<div class="kv-split" data-kv-versions><ol class="kv-tl" data-kv-tl></ol><div class="kv-det" data-kv-det></div></div>' +
      '<div data-kv-log hidden><div class="kv-ptool"><select class="input input-sm" data-kv-lf="k" aria-label="Loại thay đổi"></select><select class="input input-sm" data-kv-lf="by" aria-label="Người thực hiện"></select>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-kv-lclear>Xóa lọc</button><span class="grow"></span><span class="muted text-sm" data-kv-lcount></span></div>' +
        '<div class="table-scroll"><table class="table kv-ltable"><thead><tr><th scope="col">Thời gian</th><th scope="col">Người thực hiện</th><th scope="col">Loại</th><th scope="col">Thay đổi</th><th scope="col">Chi tiết</th></tr></thead><tbody data-kv-lrows></tbody></table></div>' +
        '<div class="kv-pfoot muted text-sm">Bản ghi chỉ được ghi thêm, không sửa hay xóa được.</div></div></section>';
    pane.addEventListener('click', function (e) {
      var b;
      if ((b = e.target.closest('[data-kv-mode]'))) { H.mode = b.getAttribute('data-kv-mode'); return render(); }
      if ((b = e.target.closest('[data-kv-v]'))) { H.sel = b.getAttribute('data-kv-v'); return versions(); }
      if ((b = e.target.closest('[data-kv-restore]'))) return restore(P.versions(W.kb.id).filter(function (v) { return v.v === b.getAttribute('data-kv-restore'); })[0]);
      if (e.target.closest('[data-kv-lclear]')) { LF = { k: '', by: '' }; return logView(); }
    });
    pane.addEventListener('keydown', function (e) { var li = e.target.closest('[data-kv-v]'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); H.sel = li.getAttribute('data-kv-v'); versions(); } });
    pane.addEventListener('change', function (e) { var s = e.target.closest('[data-kv-lf]'); if (s) { LF[s.getAttribute('data-kv-lf')] = s.value; logView(); } });
  }
  function versions() {
    var l = P.versions(W.kb.id), on = W.kb.active !== false;
    if (!H.sel || !l.some(function (v) { return v.v === H.sel; })) H.sel = l[0].v;
    pane.querySelector('[data-kv-tl]').innerHTML = l.map(function (v, i) {
      return '<li class="kv-tli' + (v.v === H.sel ? ' is-sel' : '') + (i ? '' : ' is-cur') + '" data-kv-v="' + W.esc(v.v) + '" tabindex="0" role="button" aria-pressed="' + (v.v === H.sel) + '"><span class="kv-dot"></span>' +
        '<div><div class="kv-tltop"><b class="mono">' + W.esc(v.v) + '</b><span class="muted text-sm">· ' + W.esc(v.g || '—') + '</span><span class="chip chip-success">Published</span>' + (i ? '' : '<span class="muted text-sm">Đang dùng</span>') + '</div>' +
        '<div class="muted text-sm">' + when(v.at) + ' · ' + W.esc(person(v.by)) + '</div></div><div class="kv-tlnote">' + W.esc(v.note || '') + '</div></li>';
    }).join('');
    var i = l.map(function (v) { return v.v; }).indexOf(H.sel), v = l[i], it = items(v, i), cur = i === 0;
    pane.querySelector('[data-kv-det]').innerHTML = '<div class="kv-dethead"><div><h3>Phiên bản ' + W.esc(v.v) + '</h3><div class="muted text-sm">' + when(v.at) + ' · ' + W.esc(person(v.by)) + '</div></div>' +
        '<span class="chip ' + (cur ? (on ? 'chip-success' : 'chip-neutral') : 'chip-success') + '">Published' + (cur ? ' · Đang dùng' : '') + '</span></div>' +
      '<p class="kv-note">' + W.esc(v.note || '') + '</p>' +
      '<dl class="kv-kv"><dt>Published Graph</dt><dd class="mono">' + W.esc(v.g || '—') + '</dd>' + (v.ch ? '<dt>Thay đổi so với bản trước</dt><dd class="tnum">' + chg(v.ch) + ' <span class="muted text-xs">(thêm · sửa · xóa)</span></dd>' : '') +
        (v.snap ? '<dt>Quy mô Graph</dt><dd>' + v.snap.nodes.length + ' entity · ' + v.snap.edges.length + ' relationship</dd>' : '') + (v.from ? '<dt>Khôi phục từ</dt><dd>' + W.esc(v.from) + '</dd>' : '') + '</dl>' +
      (cur ? '<p class="kv-info">Phiên bản này đang được Explorer, API và Evaluation sử dụng' + (on ? '' : ' (KB đang hết hiệu lực)') + '.</p>' : '<p class="muted text-sm">Phiên bản đã publish chỉ xem được. Khôi phục sẽ tạo một phiên bản mới từ phiên bản này; lịch sử giữ nguyên.</p>') +
      '<div class="kv-acts">' + (cur ? '<a class="btn btn-secondary btn-sm" href="kb-workspace.html?kb=' + encodeURIComponent(W.kb.id) + '&amp;tab=explorer">Mở Explorer</a>' : '<button type="button" class="btn btn-secondary btn-sm" data-kv-restore="' + W.esc(v.v) + '">Khôi phục phiên bản này</button>') + '</div>' +
      '<h4 class="kv-sub">Thay đổi trong phiên bản (' + it.length + ')</h4>' + (it.length ? '<ul class="kv-recs">' + it.map(function (x) {
        return '<li><span><span class="chip ' + (x.act === 'Thêm' ? 'chip-success' : x.act === 'Xóa' ? 'chip-error' : 'chip-info') + '">' + W.esc(x.act) + '</span> ' + W.esc(x.label) + '</span><span class="muted text-xs">' + W.esc(x.comp) + '</span></li>';
      }).join('') + '</ul>' : '<p class="muted text-sm">' + (v.from ? 'Khôi phục nguyên trạng từ ' + W.esc(v.from) + '.' : 'Phiên bản đầu tiên, dựng Graph từ tài liệu ban đầu.') + '</p>');
  }
  function logView() {
    var all = P.logOf(W.kb.id), uniq = function (f) { var o = []; all.forEach(function (x) { var v = f(x); if (o.indexOf(v) === -1) o.push(v); }); return o; };
    function opts(k, label, vals, lab) { var s = pane.querySelector('[data-kv-lf="' + k + '"]'); s.innerHTML = '<option value="">' + label + '</option>' + vals.map(function (v) { return '<option value="' + W.esc(v) + '"' + (v === LF[k] ? ' selected' : '') + '>' + W.esc(lab(v)) + '</option>'; }).join(''); }
    opts('k', 'Tất cả loại', uniq(function (x) { return x.k; }), function (k) { return KIND[k] || k; });
    opts('by', 'Tất cả người thực hiện', uniq(function (x) { return x.by; }), person);
    var rows = all.filter(function (x) { return (!LF.k || x.k === LF.k) && (!LF.by || x.by === LF.by); });
    pane.querySelector('[data-kv-lcount]').textContent = rows.length + ' / ' + all.length + ' bản ghi';
    pane.querySelector('[data-kv-lrows]').innerHTML = rows.map(function (x) {
      return '<tr><td class="nowrap tnum">' + when(x.at) + '</td><td class="nowrap">' + W.esc(person(x.by)) + '</td><td class="nowrap">' + W.esc(KIND[x.k] || x.k) + '</td><td>' + W.esc(x.t) + '</td><td class="muted text-sm">' + W.esc(x.d || '') + '</td></tr>';
    }).join('') || '<tr><td colspan="5" class="muted">Không có bản ghi khớp bộ lọc.</td></tr>';
  }
  function dlg(title, html, ok, fn) {
    var d = document.createElement('dialog'); d.className = 'q-dialog'; d.setAttribute('data-i18n-skip', '');
    d.innerHTML = '<h2>' + title + '</h2><div class="qd-body">' + html + '</div><div class="qd-foot"><button type="button" class="btn btn-secondary" data-x>Hủy</button><button type="button" class="btn btn-primary" data-ok>' + ok + '</button></div>';
    document.body.appendChild(d);
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) { if (e.target.closest('[data-x]')) d.close(); if (e.target.closest('[data-ok]')) { d.close(); fn(); } });
    d.showModal();
  }
  function restore(v) {
    var l = P.versions(W.kb.id), nv = P.bumpVer(l[0].v);
    dlg('Khôi phục ' + W.esc(v.v) + ' thành ' + nv + '?', '<p>Hệ thống tạo phiên bản mới <b>' + nv + '</b> từ ' + W.esc(v.v) + '. Lịch sử giữ nguyên; ' + W.esc(l[0].v) + ' vẫn khôi phục lại được.</p>' +
      (v.snap ? '<p>Graph của ' + W.esc(v.v) + ' (' + v.snap.nodes.length + ' entity · ' + v.snap.edges.length + ' relationship) trở thành Published Graph; Explorer, API và Evaluation dùng ngay.</p>' : '<p class="muted text-sm">Bản mẫu: phiên bản này không lưu graph nên graph hiện tại được giữ nguyên.</p>'), 'Khôi phục thành ' + nv, function () {
      var g = l[0].g;
      if (v.snap) {
        var key = 'ecp-kb-graph-' + W.kb.id, s = null; try { s = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
        g = 'g' + (+(String(l[0].g || 'g0').slice(1)) + 1);
        s = s || { graphVersions: [] }; s.GP = JSON.parse(JSON.stringify(v.snap)); s.GD = JSON.parse(JSON.stringify(v.snap)); s.graphVer = g; s.gBase = g;
        try { localStorage.setItem(key, JSON.stringify(s)); } catch (e) {}
      }
      P.addVersion(W.kb.id, { v: nv, g: g, note: 'Khôi phục phiên bản ' + v.v, from: v.v, ch: null, snap: v.snap || null });
      P.addLog(W.kb.id, { k: 'publish', t: 'Khôi phục phiên bản ' + v.v, d: 'Tạo phiên bản ' + nv + ' từ ' + v.v });
      W.kb.ver = nv; H.sel = nv; render(); if (W.header) W.header(); W.toast('Đã khôi phục ' + v.v + ' thành phiên bản ' + nv + '.');
    });
  }
  window.KBWS.versions = function (p) { W = window.KBWS; pane = p; render(); };
})();
