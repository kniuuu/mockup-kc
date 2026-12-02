/* KB workspace (v3) · tab Quality: the single place to inspect, correct and govern processed knowledge.
   Secondary tabs (?qv=): Candidate Graph (kb-graph.html in candidate mode: edit entities / relationships, save, publish),
   Ontology (a KB created here: its own ontology, Triple builder, kb-setup.js; sample KBs: Ontology Studio embedded),
   Metadata Definition (kb-metadef.js), Nội dung tài liệu & Chunks
   (per document: parsed content → chunks → extracted entities / relationships, kb-document.html?view=quality) and
   AI Issues (kb-ws-quality.js, incl. Trùng lặp và thay thế tài liệu). The published graph is never edited here directly. */
(function () {
  var W, pane, sub, P = window.ECP_KB;
  var ONT_Q = { 'tin-dung-dn': 'tddn', 'the-tin-dung': 'the' };
  var SUB = [
    ['graph', 'Candidate Graph', '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="9" cy="18" r="2.5"/><path d="M8.2 7.2 15.6 7.6M7 8.3l1.6 7.4M16.6 10l-5.8 6.4"/>'],
    ['ontology', 'Ontology', '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v5M12 12l-6 5M12 12l6 5"/>'],
    ['meta', 'Metadata Definition', '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>'],
    ['content', 'Nội dung tài liệu & Chunks', '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 12h6M10 16h6"/>'],
    ['issues', 'AI Issues', '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>']
  ];
  /* stage tabs of one document: original → parsed content → chunks → extracted entities / relationships */
  var STAGE = [['source', 'Tài liệu gốc', 'Sources · chỉ xem'], ['preview', 'Nội dung đã parse', 'Heading, đoạn văn, bảng'], ['chunks', 'Chunks', 'Ranh giới chunk, vị trí nguồn'], ['graph', 'Entity & Relationship', 'Trích xuất từ từng chunk']];
  var doc, stage;

  function qp(k) { return W.qs.get(k); }
  function setUrl(extra) {
    var u = 'kb-workspace.html?kb=' + encodeURIComponent(W.kb.id) + '&tab=quality&qv=' + sub + (extra || '');
    try { history.replaceState(null, '', u); } catch (e) {}
  }
  function nav() {
    var open = W.docs().length ? '' : '';
    return '<nav class="qh-nav" role="tablist" aria-label="Quality workspace">' + SUB.map(function (s) {
      return '<button type="button" role="tab" data-qv="' + s[0] + '" aria-selected="' + (s[0] === sub) + '"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + s[2] + '</svg>' + s[1] + (s[0] === 'issues' ? ' <span class="chip chip-error qh-n" data-qh-n></span>' : '') + '</button>';
    }).join('') + open + '</nav>';
  }
  function emptyKb() {
    return '<section class="card empty"><h2 class="empty-title">Chưa có tri thức để kiểm tra</h2><p class="empty-body">Candidate Graph, nội dung đã parse, chunk và AI Issues xuất hiện sau khi tài liệu tải lên đi qua Construction. Ontology có thể chuẩn bị trước.</p>' +
      '<div class="empty-actions"><button class="btn btn-primary" type="button" data-upload-q>Tải tài liệu lên</button><button class="btn btn-secondary" type="button" data-qv="ontology">Mở Ontology</button></div></section>';
  }
  function frame(src, title) { return '<iframe class="ws-frame qh-frame" title="' + title + '" src="' + src + '"></iframe>'; }

  function body() {
    var b = pane.querySelector('[data-qh-body]'), q = encodeURIComponent(W.kb.id), empty = P.isEmpty(W.kb);
    b.className = 'qh-body is-' + sub;
    if (sub === 'ontology') {
      if (W.kb.created && window.KBSetup) { b.innerHTML = '<div data-sw-qont></div>'; KBSetup.ontologyTab(b.firstChild); return; }
      var o = ONT_Q[W.kb.ontology];
      b.innerHTML = '<div class="qh-note"><b>Ontology của KB:</b> ' + W.esc(P.ontName(W.kb.ontology)) + '. Bảng là cách chính để xem và quản lý Entity Type, Relationship Type, thuộc tính và ràng buộc; nút đồ thị ở góc phải mở chế độ studio.</div>' +
        frame('config-ontology.html?embed=1' + (o ? '&kb=' + o : ''), 'Ontology');
      return;
    }
    if (sub === 'meta') { b.innerHTML = '<div data-sw-qont></div>'; KBSetup.metadataPanel(b.firstChild); return; }
    if (empty) { b.innerHTML = emptyKb(); return; }
    if (sub === 'graph') {
      var x = '';
      ['sel', 'evq', 'evt', 'evs'].forEach(function (k) { if (qp(k)) x += '&' + k + '=' + encodeURIComponent(qp(k)); });
      b.innerHTML = frame('kb-graph.html?embed=1&mode=candidate&kb=' + q + x, 'Candidate Graph');
      return;
    }
    if (sub === 'content') return content(b);
    b.innerHTML = '<div data-qh-issues></div>';
    W.qualityIssues(b.querySelector('[data-qh-issues]'));
  }

  /* ---------- Nội dung tài liệu & Chunks ---------- */
  function content(b) {
    var docs = W.docs(), q = encodeURIComponent(W.kb.id);
    if (!doc || !docs.some(function (d) { return d.id === doc; })) doc = docs[0].id;
    var d = docs.filter(function (x) { return x.id === doc; })[0];
    b.innerHTML = '<div class="qh-content"><aside class="card qh-docs"><div class="qh-dhead"><b>Tài liệu (' + docs.length + ')</b><input class="input input-sm" type="search" placeholder="Tìm tài liệu" aria-label="Tìm tài liệu" data-qh-dq></div><ul data-qh-dl></ul></aside>' +
      '<section class="qh-dmain"><div class="qh-stages" role="tablist" aria-label="Từ tài liệu gốc tới tri thức">' + STAGE.map(function (s, i) {
        return (i ? '<span class="qh-arr" aria-hidden="true">→</span>' : '') + '<button type="button" role="tab" data-stage="' + s[0] + '" aria-selected="' + (s[0] === stage) + '"><b>' + (i + 1) + '. ' + s[1] + '</b><span class="muted text-xs">' + s[2] + '</span></button>';
      }).join('') + '</div><div class="qh-dframe" data-qh-df></div></section></div>';
    list(b, '');
    b.querySelector('[data-qh-dq]').addEventListener('input', function (e) { list(b, e.target.value); });
    frameDoc(b, d);
  }
  function list(b, qv) {
    var n = W.norm(qv.trim());
    b.querySelector('[data-qh-dl]').innerHTML = W.docs().filter(function (d) { return !n || W.norm(d.name + ' ' + d.code).indexOf(n) !== -1; }).map(function (d) {
      return '<li><button type="button" data-qh-doc="' + d.id + '"' + (d.id === doc ? ' aria-current="true"' : '') + '><span class="file-ico sm ft-' + d.kind + '">' + { pdf: 'PDF', word: 'DOC', ppt: 'PPT', img: 'IMG', xls: 'XLS' }[d.kind] + '</span><span class="grow"><b>' + W.esc(d.name) + '</b><span class="muted text-xs mono">' + d.code + ' · ' + d.ver + '</span></span></button></li>';
    }).join('') || '<li class="muted text-sm qh-none">Không có tài liệu khớp.</li>';
  }
  function frameDoc(b, d) {
    var q = encodeURIComponent(W.kb.id), box = b.querySelector('[data-qh-df]');
    if (stage === 'source') {
      box.innerHTML = '<div class="card qh-src"><h3>' + W.esc(d.name) + '</h3><p class="muted">Tài liệu gốc được lưu và xem ở Sources (chỉ xem, không sửa). Mọi hiệu chỉnh sau xử lý (nội dung parse, chunk, entity, relationship) làm ở các bước 2–4 bên trên.</p>' +
        '<dl class="qh-kv"><dt>Mã</dt><dd class="mono">' + d.code + '</dd><dt>Phiên bản</dt><dd>' + d.ver + '</dd><dt>Nguồn</dt><dd>' + (d.src === 'up' ? 'Uploaded' : d.src === 'sp' ? 'ECM / SharePoint' : 'DCM / Document Repository') + '</dd><dt>Trạng thái xử lý</dt><dd><span class="chip chip-success">Đã xử lý</span> Parse · Chunk · Embedding · Trích xuất · Graph · Index</dd></dl>' +
        '<a class="btn btn-secondary" target="_blank" rel="noopener" href="kb-document.html?kb=' + q + '&amp;doc=' + d.id + '&amp;view=source">Mở tài liệu gốc ở Sources</a></div>';
      return;
    }
    /* same document already open: switch its tab in place (keeps unsaved edits and asks before leaving them) */
    var f = box.querySelector('iframe');
    if (f && f.getAttribute('data-doc') === d.id) { try { f.contentWindow.KDV3.go(stage); return; } catch (e) {} }
    box.innerHTML = frame('kb-document.html?embed=1&view=quality&kb=' + q + '&doc=' + d.id + '&tab=' + stage, 'Nội dung tài liệu');
    box.querySelector('iframe').setAttribute('data-doc', d.id);
  }

  function render() {
    pane.innerHTML = nav() + '<div class="qh-body" data-qh-body></div>';
    body(); count();
  }
  function count() { var n = pane.querySelector('[data-qh-n]'); if (!n) return; var c = P.isEmpty(W.kb) ? 0 : (window.KBWS.qualityOpen ? window.KBWS.qualityOpen() : 0); n.textContent = c; n.hidden = !c; }

  window.KBWS.quality = function (p) {
    W = window.KBWS; pane = p;
    sub = qp('qv') || (qp('qg') ? 'issues' : P.isEmpty(W.kb) ? 'ontology' : 'graph');
    if (!SUB.some(function (s) { return s[0] === sub; })) sub = 'graph';
    doc = qp('doc'); stage = qp('dt') || 'preview';
    pane.classList.add('qh-pane');
    render();
    pane.addEventListener('click', function (e) {
      var b = e.target.closest('[data-qv]');
      if (b) { sub = b.getAttribute('data-qv'); setUrl(); render(); return; }
      if (e.target.closest('[data-upload-q]')) return W.upload();
      if ((b = e.target.closest('[data-qh-doc]'))) { doc = b.getAttribute('data-qh-doc'); setUrl('&doc=' + doc + '&dt=' + stage); body(); return; }
      if ((b = e.target.closest('[data-stage]'))) {
        stage = b.getAttribute('data-stage'); setUrl('&doc=' + doc + '&dt=' + stage);
        pane.querySelectorAll('[data-stage]').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
        frameDoc(pane.querySelector('[data-qh-body]'), W.docs().filter(function (x) { return x.id === doc; })[0]);
      }
    });
    document.addEventListener('ecp-quality-changed', count);
  };
})();
