/* KB workspace (v3) · tab Quality: the single place to inspect, correct and govern processed knowledge.
   Secondary tabs (?qv=): Knowledge Correction = two views: instances (kb-graph.html in candidate mode: triple table / graph, publish)
   and the Ontology (types, kb-setup.js; ?qv=ontology opens it),
   Metadata Definition (kb-metadef.js), Nội dung tài liệu & Chunks
   (per document: parsed content → chunks → extracted entities / relationships, kb-document.html?view=quality) and
   AI Issues (kb-ws-quality.js, incl. Trùng lặp và thay thế tài liệu). The published graph is never edited here directly. */
(function () {
  var W, pane, sub, P = window.ECP_KB;
  var SUB = [
    ['graph', 'Knowledge Correction', '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="9" cy="18" r="2.5"/><path d="M8.2 7.2 15.6 7.6M7 8.3l1.6 7.4M16.6 10l-5.8 6.4"/>'],
    ['meta', 'Metadata Definition', '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>'],
    ['content', 'Nội dung tài liệu & Chunks', '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 12h6M10 16h6"/>'],
    ['issues', 'AI Issues', '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>']
  ];
  /* stage tabs of one document: original → parsed content → chunks → extracted entities / relationships */
  var doc, stage, kcv;   /* kcv: Knowledge Correction view, 'tri' = triple of instances, 'ont' = ontology (types) */

  function qp(k) { return W.qs.get(k); }
  function setUrl(extra) {
    var u = 'kb-workspace.html?kb=' + encodeURIComponent(W.kb.id) + '&tab=quality&qv=' + (sub === 'graph' && kcv === 'ont' ? 'ontology' : sub) + (extra || '');
    try { history.replaceState(null, '', u); } catch (e) {}
  }
  function nav() {
    var open = W.docs().length ? '' : '';
    return '<nav class="qh-nav" role="tablist" aria-label="Quality workspace">' + SUB.map(function (s) {
      return '<button type="button" role="tab" data-qv="' + s[0] + '" aria-selected="' + (s[0] === sub) + '"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + s[2] + '</svg>' + s[1] + (s[0] === 'issues' ? ' <span class="chip chip-error qh-n" data-qh-n></span>' : '') + '</button>';
    }).join('') + open + '</nav>';
  }
  function emptyKb() {
    return '<section class="card empty"><h2 class="empty-title">Chưa có tri thức để kiểm tra</h2><p class="empty-body">Knowledge Correction, nội dung đã parse, chunk và AI Issues xuất hiện sau khi tài liệu tải lên đi qua Construction. Ontology có thể chuẩn bị trước.</p>' +
      '<div class="empty-actions"><button class="btn btn-primary" type="button" data-upload-q>Tải tài liệu lên</button><button class="btn btn-secondary" type="button" data-qv="ontology">Mở Ontology</button></div></section>';
  }
  function frame(src, title) { return '<iframe class="ws-frame qh-frame" title="' + title + '" src="' + src + '"></iframe>'; }

  function body() {
    var b = pane.querySelector('[data-qh-body]'), q = encodeURIComponent(W.kb.id), empty = P.isEmpty(W.kb);
    b.className = 'qh-body is-' + sub + (sub === 'graph' && kcv === 'ont' ? ' is-ont' : '');
    if (sub === 'meta') { b.innerHTML = '<div data-sw-qont></div>'; KBSetup.metadataPanel(b.firstChild); return; }
    /* Knowledge Correction = instances (triple table / graph) and the ontology (types) behind them, one tab */
    if (sub === 'graph') {
      b.innerHTML = '<div class="qh-kcbar"><div class="segmented" role="group" aria-label="Knowledge Correction"><button type="button" data-kcv="tri" aria-pressed="' + (kcv === 'tri') + '">Instance (entity &amp; relationship)</button><button type="button" data-kcv="ont" aria-pressed="' + (kcv === 'ont') + '">Ontology (type)</button></div>' +
        '<span class="muted text-sm">' + (kcv === 'ont' ? 'Quản trị type (Entity Type, Relationship Type) mà các instance của KB tuân theo.' : 'Instance là từng entity và relationship cụ thể trích xuất từ tài liệu. Sửa trực tiếp các triple; Publish để nâng phiên bản KB.') + '</span></div><div class="qh-kcbody" data-qh-kc></div>';
      var c = b.querySelector('[data-qh-kc]');
      if (kcv === 'ont') { c.innerHTML = '<div data-sw-qont></div>'; KBSetup.ontologyTab(c.firstChild); return; }
      if (empty) { c.innerHTML = emptyKb(); return; }
      var x = '';
      ['sel', 'evq', 'evt', 'evs'].forEach(function (k) { if (qp(k)) x += '&' + k + '=' + encodeURIComponent(qp(k)); });
      c.innerHTML = frame('kb-graph.html?embed=1&mode=candidate&kb=' + q + x, 'Knowledge Correction');
      return;
    }
    if (empty) { b.innerHTML = emptyKb(); return; }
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
      '<section class="qh-dmain"><div class="qh-dframe" data-qh-df></div></section></div>';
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
    sub = qp('qv') || (qp('qg') ? 'issues' : 'graph');
    kcv = sub === 'ontology' || (sub === 'graph' && P.isEmpty(W.kb)) ? 'ont' : 'tri'; if (sub === 'ontology') sub = 'graph';
    if (!SUB.some(function (s) { return s[0] === sub; })) sub = 'graph';
    doc = qp('doc'); stage = qp('dt') || 'preview'; if (stage === 'source') stage = 'preview';
    pane.classList.add('qh-pane');
    render();
    pane.addEventListener('click', function (e) {
      var b = e.target.closest('[data-qv]');
      if (b) { sub = b.getAttribute('data-qv'); if (sub === 'ontology') { sub = 'graph'; kcv = 'ont'; } setUrl(); render(); return; }
      if ((b = e.target.closest('[data-kcv]'))) { kcv = b.getAttribute('data-kcv'); setUrl(); body(); return; }
      if (e.target.closest('[data-upload-q]')) return W.upload();
      if ((b = e.target.closest('[data-qh-doc]'))) { doc = b.getAttribute('data-qh-doc'); setUrl('&doc=' + doc + '&dt=' + stage); body(); return; }
    });
    document.addEventListener('ecp-quality-changed', count);
  };
})();
