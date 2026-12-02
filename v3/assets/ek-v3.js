/* Knowledge Base List (v3): toolbar "Chia sẻ" (pick a KB, then the shared Share modal). A card opens the KB Detail
   workspace through its name link, which covers the whole card. Create Knowledge Base is the toolbar button / empty-state CTA. */
(function () {
  var KB = window.ECP_KB;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pick() {
    var d = document.createElement('dialog'), kbs = KB.all();
    d.className = 'q-dialog ek-sharepick'; d.setAttribute('aria-labelledby', 'esp-t'); d.setAttribute('data-i18n-skip', '');
    d.innerHTML = '<h2 id="esp-t">Chia sẻ Knowledge Base</h2><p class="qd-body">Chọn Knowledge Base cần chia sẻ. Mặc định mọi thành viên Workspace có quyền truy cập; Owner có thể đổi sang Restricted.</p>' +
      '<input class="input" type="search" placeholder="Tìm Knowledge Base" aria-label="Tìm Knowledge Base" data-q><ul class="ek-plist" data-l></ul><div class="qd-foot"><button type="button" class="btn btn-secondary" data-x>Hủy</button></div>';
    function list(q) {
      d.querySelector('[data-l]').innerHTML = kbs.filter(function (k) { return !q || k.name.toLowerCase().indexOf(q.toLowerCase()) !== -1; }).map(function (k) {
        return '<li><button type="button" data-kb="' + esc(k.id) + '"><b>' + esc(k.name) + '</b><span class="muted text-xs">' + esc(k.code) + ' · ' + (k.active ? 'Active' : 'Inactive') + '</span></button></li>';
      }).join('') || '<li class="muted text-sm">Không có Knowledge Base khớp.</li>';
    }
    document.body.appendChild(d); list('');
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('input', function (e) { if (e.target.hasAttribute('data-q')) list(e.target.value); });
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-x]')) return d.close();
      var b = e.target.closest('[data-kb]'); if (!b) return;
      d.close(); window.ECP_Share.open(b.getAttribute('data-kb'));
    });
    d.showModal(); d.querySelector('[data-q]').focus();
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-ek-share]')) { e.preventDefault(); pick(); }
  });
})();
