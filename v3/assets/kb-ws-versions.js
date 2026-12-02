/* KB workspace (v3) · tab Phiên bản: the version history of the Knowledge Base (ECP_KB.versions).
   Each Publish in Quality › Knowledge Correction makes a new version (vX.Y+1, with the published graph gN+1); the version
   in use is what Explorer, the APIs and Evaluation serve. Khôi phục makes a NEW version from an old one (history is never
   rewritten): its published graph comes back when the version kept one. */
(function () {
  var W, P = window.ECP_KB, pane;
  function person(id) { var p = P.person(id); return p ? p.name : id; }
  function when(iso) { return new Intl.DateTimeFormat(document.documentElement.lang || 'vi', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); }
  function chg(c) {
    if (!c) return '<span class="muted">—</span>';
    return [c.add ? '<span class="kv-add">+' + c.add + '</span>' : '', c.mod ? '<span class="kv-mod">~' + c.mod + '</span>' : '', c.del ? '<span class="kv-del">−' + c.del + '</span>' : ''].filter(Boolean).join(' ') || '<span class="muted">0</span>';
  }
  function render() {
    var l = P.versions(W.kb.id), on = W.kb.active !== false;
    pane.innerHTML = '<section class="card kv-card"><div class="kv-head"><div><h2>Lịch sử phiên bản</h2><p class="muted text-sm">Mỗi lần Publish ở Quality › Knowledge Correction tạo một phiên bản mới của KB. Phiên bản đang dùng là phiên bản Explorer, API và Evaluation sử dụng.</p></div><span class="grow"></span>' +
      '<span class="kv-cur">Phiên bản hiện tại <span class="chip mono ' + (on ? 'chip-success' : 'chip-neutral') + '">' + W.esc(W.kb.ver || l[0].v) + '</span> <span class="muted text-sm">· KB ' + (on ? 'đang hiệu lực' : 'hết hiệu lực') + '</span></span></div>' +
      '<div class="table-scroll"><table class="table kv-table"><caption class="sr-only">Lịch sử phiên bản của Knowledge Base</caption><thead><tr><th scope="col">Phiên bản</th><th scope="col">Graph</th><th scope="col">Nội dung</th><th scope="col">Thay đổi <span class="kf-info" data-ecp-tip tabindex="0" title="Số entity và relationship thêm (+), sửa (~), xóa (−) so với phiên bản trước.">ⓘ</span></th><th scope="col">Người publish</th><th scope="col">Thời điểm</th><th scope="col"><span class="sr-only">Hành động</span></th></tr></thead><tbody>' +
      l.map(function (v, i) {
        return '<tr' + (i ? '' : ' class="is-cur"') + '><td class="nowrap"><b class="mono">' + W.esc(v.v) + '</b>' + (i ? '' : ' <span class="chip chip-success">Đang dùng</span>') + '</td><td class="mono text-sm">' + W.esc(v.g || '—') + '</td>' +
          '<td>' + W.esc(v.note || '') + (v.from ? '<div class="muted text-xs">Khôi phục từ ' + W.esc(v.from) + '</div>' : '') + '</td><td class="nowrap tnum">' + chg(v.ch) + '</td><td class="nowrap">' + W.esc(person(v.by)) + '</td><td class="nowrap tnum muted">' + when(v.at) + '</td>' +
          '<td class="nowrap"><button type="button" class="btn btn-ghost btn-sm" data-kv-view="' + i + '">Xem</button>' + (i ? '<button type="button" class="btn btn-ghost btn-sm" data-kv-restore="' + i + '">Khôi phục</button>' : '<a class="btn btn-ghost btn-sm" href="kb-workspace.html?kb=' + encodeURIComponent(W.kb.id) + '&amp;tab=explorer">Mở Explorer</a>') + '</td></tr>';
      }).join('') + '</tbody></table></div></section>';
  }
  function dlg(title, html, ok, fn) {
    var d = document.createElement('dialog'); d.className = 'q-dialog'; d.setAttribute('data-i18n-skip', '');
    d.innerHTML = '<h2>' + title + '</h2><div class="qd-body">' + html + '</div><div class="qd-foot"><button type="button" class="btn btn-secondary" data-x>' + (ok ? 'Hủy' : 'Đóng') + '</button>' + (ok ? '<button type="button" class="btn btn-primary" data-ok>' + ok + '</button>' : '') + '</div>';
    document.body.appendChild(d);
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) { if (e.target.closest('[data-x]')) d.close(); if (e.target.closest('[data-ok]')) { d.close(); fn(); } });
    d.showModal();
  }
  function view(v, i) {
    dlg('Phiên bản ' + W.esc(v.v) + (i ? '' : ' · đang dùng'), '<dl class="qh-kv"><dt>Graph</dt><dd class="mono">' + W.esc(v.g || '—') + '</dd><dt>Nội dung</dt><dd>' + W.esc(v.note || '') + '</dd><dt>Thay đổi</dt><dd>' + chg(v.ch) + '</dd>' +
      (v.snap ? '<dt>Graph đã publish</dt><dd>' + v.snap.nodes.length + ' entity · ' + v.snap.edges.length + ' relationship</dd>' : '') + '<dt>Người publish</dt><dd>' + W.esc(person(v.by)) + '</dd><dt>Thời điểm</dt><dd>' + when(v.at) + '</dd></dl>');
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
      W.kb.ver = nv; render(); if (W.header) W.header(); W.toast('Đã khôi phục ' + v.v + ' thành phiên bản ' + nv + '.');
    });
  }
  window.KBWS.versions = function (p) {
    W = window.KBWS; pane = p; render();
    pane.addEventListener('click', function (e) {
      var b = e.target.closest('[data-kv-view],[data-kv-restore]'); if (!b) return;
      var l = P.versions(W.kb.id);
      if (b.hasAttribute('data-kv-view')) { var i = +b.getAttribute('data-kv-view'); return view(l[i], i); }
      restore(l[+b.getAttribute('data-kv-restore')]);
    });
  };
})();
