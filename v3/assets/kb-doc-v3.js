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
      box.innerHTML = '<div class="banner banner-info">Sources lưu và hiển thị <b>tài liệu gốc</b> (chỉ xem). Hiệu chỉnh nội dung đã parse, chunk và entity / relationship trích xuất ở ' +
        '<a class="link" href="kb-workspace.html?kb=' + kb + '&amp;tab=quality&amp;qv=content&amp;doc=' + doc + '">Quality › Nội dung tài liệu &amp; Chunks</a>.</div>';
      head.parentNode.insertBefore(box, head.nextSibling);
      var bc = document.querySelector('.breadcrumb a[href^="ek-overview-"]');
      var crumbs = document.querySelectorAll('.breadcrumb a');
      crumbs.forEach(function (a) { if (/kb-workspace\.html/.test(a.getAttribute('href') || '')) a.href = 'kb-workspace.html?kb=' + kb + '&tab=sources'; });
    }
    if (view === 'quality') {
      box.className = 'kdv3-q';
      box.innerHTML = '<div class="banner banner-info"><span>Sửa nội dung parse, chunk và entity / relationship của tài liệu này rồi <b>Publish Version</b>: thay đổi vào bản nháp ở <b>Quality › Knowledge Correction</b>. Published Graph chỉ đổi khi Publish ở Knowledge Correction.</span></div>';
      head.parentNode.insertBefore(box, head.nextSibling);
    }
  });
  /* the version chip next to the title opens Phiên bản & đồng bộ */
  document.addEventListener('click', function (e) { if (e.target.closest('[data-kd-vchip]') && window.KD && KD.go) KD.go('history'); });
  window.KDV3 = { go: function (t) { if (window.KD && window.KD.go) window.KD.go(t); } };
})();
