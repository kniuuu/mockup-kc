/* Document Detail (v3) · the two ways in:
   view=source (Sources): the original document, metadata, versions and sync history; read-only content, no knowledge editing.
   view=quality (Quality › Nội dung tài liệu & Chunks, embedded): parsed content, chunks and the entities / relationships extracted
   from them; the parent page drives the tab (window.KDV3.go). */
(function () {
  var qs = new URLSearchParams(location.search), view = qs.get('view');
  document.addEventListener('DOMContentLoaded', function () {
    var head = document.querySelector('.kd-head'), kb = encodeURIComponent(qs.get('kb') || 'credit-corp'), doc = encodeURIComponent(qs.get('doc') || 'd1');
    if (!head) return;
    var box = document.createElement('div');
    if (view === 'source') {
      box.className = 'kdv3-src';
      box.innerHTML = '<div class="kdv3-status"><b>Trạng thái xử lý</b><span class="chip chip-success">Đã xử lý</span>' +
        ['Parsing', 'Chunking', 'Embedding', 'Trích xuất tri thức', 'Graph construction', 'Search indexing'].map(function (s) { return '<span class="kdv3-step">✓ ' + s + '</span>'; }).join('') +
        '<span class="grow"></span><span class="muted text-sm">Đồng bộ lần cuối từ ECM / SharePoint: 30/11/2026 08:40 · không có thay đổi mới</span></div>' +
        '<div class="banner banner-info">Sources lưu và hiển thị <b>tài liệu gốc</b> (chỉ xem). Hiệu chỉnh nội dung đã parse, chunk và entity / relationship trích xuất ở ' +
        '<a class="link" href="kb-workspace.html?kb=' + kb + '&amp;tab=quality&amp;qv=content&amp;doc=' + doc + '">Quality › Nội dung tài liệu &amp; Chunks</a>.</div>';
      head.parentNode.insertBefore(box, head.nextSibling);
      var bc = document.querySelector('.breadcrumb a[href^="ek-overview-list"]');
      var crumbs = document.querySelectorAll('.breadcrumb a');
      crumbs.forEach(function (a) { if (/kb-workspace\.html/.test(a.getAttribute('href') || '')) a.href = 'kb-workspace.html?kb=' + kb + '&tab=sources'; });
    }
    if (view === 'quality') {
      box.className = 'kdv3-q';
      box.innerHTML = '<div class="banner banner-info"><span>Sửa nội dung parse, chunk và entity / relationship của tài liệu này rồi <b>Publish Version</b>: thay đổi vào <b>Candidate Graph</b> của KB. Published Graph chỉ đổi khi Publish Candidate Graph.</span></div>';
      head.parentNode.insertBefore(box, head.nextSibling);
    }
  });
  window.KDV3 = { go: function (t) { if (window.KD && window.KD.go) window.KD.go(t); } };
})();
