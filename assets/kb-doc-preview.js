/* Document Detail · tab Preview: original PDF (read-only) next to the parsed result (editable).
   Selection is two-way: click a parsed block → the PDF scrolls to and highlights it, click a PDF block → the parsed block is selected.
   Block state: unchanged from the parser output · edited (published) · saved in draft · unsaved. */
(function () {
  var KD = window.KD, S = KD.S, DATA = KD.DATA, $ = KD.$, $$ = KD.$$, esc = KD.esc, byId = KD.byId, same = KD.same;
  var PV = { oq: '', oi: 0, pq: '', pi: 0, page: 1, zoom: 100, sel: null, find: false };
  var TYPE = { h1: 'Tiêu đề', h2: 'Chương', h3: 'Điều', p: 'Đoạn văn', table: 'Bảng' };

  /* per-block state, from the most pressing to the calmest */
  function bstate(id) {
    var w = byId(S.W.blocks, id);
    if (!same(byId(S.D.blocks, id), w)) return 'unsaved';
    if (!same(byId(S.P.blocks, id), w)) return 'draft';
    if (!same(byId(S.raw, id), w)) return 'edited';
    return '';
  }
  var TAG = { unsaved: ['is-unsaved', 'Chưa lưu'], draft: ['is-draft', 'Đã lưu vào Draft'], edited: ['is-edited', 'Đã chỉnh sửa'] };

  function render() {
    var pane = $('[data-kd-pane="preview"]');
    if (!pane.__built) { build(pane); pane.__built = true; }
    renderOrig(); renderParsed();
  }
  function build(pane) {
    pane.innerHTML =
      '<div class="kd-split">' +
      '<section class="card kd-panel">' +
        '<div class="kd-phead is-tight"><span class="file-ico sm ft-pdf" aria-hidden="true">PDF</span><b>Tài liệu gốc</b><span class="chip chip-neutral">Chỉ đọc</span><span class="grow"></span>' +
          '<button class="icon-btn is-sm" type="button" data-o-find aria-label="Tìm trong tài liệu gốc" title="Tìm trong tài liệu gốc">' + KD.ICO.search + '</button><span class="kd-tsep"></span>' +
          '<button class="icon-btn is-sm" type="button" data-pg-prev aria-label="Trang trước">‹</button><span class="tnum text-sm" data-pg></span><button class="icon-btn is-sm" type="button" data-pg-next aria-label="Trang sau">›</button><span class="kd-tsep"></span>' +
          '<button class="icon-btn is-sm" type="button" data-zoom="-10" aria-label="Thu nhỏ">−</button><span class="tnum text-sm kd-zv" data-zoomv></span><button class="icon-btn is-sm" type="button" data-zoom="10" aria-label="Phóng to">+</button><span class="kd-tsep"></span>' +
          '<button class="icon-btn is-sm" type="button" data-o-dl aria-label="Tải tài liệu gốc" title="Tải tài liệu gốc">' + KD.ICO.download + '</button></div>' +
        '<div class="kd-findbar" data-o-findbar hidden><input class="input input-sm" type="search" placeholder="Tìm trong tài liệu gốc…" data-o-q aria-label="Tìm trong tài liệu gốc"><span class="kd-cnt" data-o-cnt></span><button class="icon-btn is-sm" type="button" data-o-prev aria-label="Kết quả trước">‹</button><button class="icon-btn is-sm" type="button" data-o-next aria-label="Kết quả sau">›</button><button class="icon-btn is-sm" type="button" data-o-close aria-label="Đóng tìm kiếm">' + KD.ICO.close + '</button></div>' +
        '<div class="kd-pbody kd-orig" data-orig></div></section>' +
      '<section class="card kd-panel">' +
        '<div class="kd-phead"><b>Kết quả Parse</b><span data-p-state></span><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-p-cmp>Xem so sánh</button></div>' +
        '<div class="kd-stats" data-p-stats></div>' +
        '<div class="kd-ptool"><span class="kd-sbox">' + KD.ICO.search + '<input class="input input-sm" type="search" placeholder="Tìm trong nội dung parse…" data-p-q aria-label="Tìm trong nội dung parse"></span><span class="kd-cnt" data-p-cnt></span><button class="icon-btn is-sm" type="button" data-p-prev aria-label="Kết quả trước">‹</button><button class="icon-btn is-sm" type="button" data-p-next aria-label="Kết quả sau">›</button>' +
          '<select class="input input-sm kd-jump" data-p-jump aria-label="Đi tới mục"></select></div>' +
        '<div class="kd-pbody kd-parsed" data-parsed></div>' +
        '<div class="kd-ref" data-p-ref hidden></div></section>' +
      '</div>';
    bind(pane);
  }
  function renderOrig() {
    var box = $('[data-orig]'), pages = {}, q = PV.oq;
    DATA.blocks.forEach(function (b) { (pages[b.page] = pages[b.page] || []).push(b); });
    box.style.setProperty('--z', PV.zoom / 100);
    box.innerHTML = Object.keys(pages).map(function (p) {
      return '<div class="kd-page" data-page="' + p + '">' + pages[p].map(function (b) {
        var o = KD.clone(b); if (b.orig) o.text = b.orig;
        return '<div class="kd-oblk kd-' + b.type + (PV.sel === b.id ? ' is-sel' : '') + '" data-ob="' + b.id + '" title="Bấm để xem đoạn tương ứng ở kết quả parse">' + KD.renderBlockInner(o, q) + '</div>';
      }).join('') + '<div class="kd-pgno">Trang ' + p + ' / ' + DATA.doc.pages + '</div></div>';
    }).join('');
    var hits = $$('.kd-hit', box); $('[data-o-cnt]').textContent = q ? (hits.length ? (Math.min(PV.oi, hits.length - 1) + 1) + '/' + hits.length : 'Không thấy') : '';
    if (q && hits.length) { var h = hits[Math.min(PV.oi, hits.length - 1)]; h.classList.add('is-cur'); scrollIn(box, h); }
    pageLbl(); $('[data-zoomv]').textContent = PV.zoom + '%';
  }
  function pageLbl() { $('[data-pg]').textContent = PV.page + ' / ' + DATA.doc.pages; }
  function scrollIn(box, el) { var r = el.getBoundingClientRect(), b = box.getBoundingClientRect(); box.scrollTop += r.top - b.top - box.clientHeight / 3; }
  function blockHtml(b) {
    var q = PV.pq, st = bstate(b.id);
    var inner = b.type === 'table'
      ? '<div class="kd-cap" contenteditable="true" spellcheck="false" data-cap>' + KD.hl(b.caption, q) + '</div><table class="kd-tbl">' + b.rows.map(function (r, i) { return '<tr>' + r.map(function (c, j) { return '<td contenteditable="true" spellcheck="false" data-cell="' + i + ',' + j + '"' + (i ? '' : ' class="is-th"') + '>' + KD.hl(c, q) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'
      : '<div class="kd-pblk-in" contenteditable="true" spellcheck="false">' + KD.hl(b.text, q) + '</div>';
    return '<div class="kd-pblk kd-' + b.type + (st ? ' ' + TAG[st][0] : '') + (PV.sel === b.id ? ' is-sel' : '') + '" data-pb="' + b.id + '">' + inner + (st ? '<span class="kd-modtag">' + TAG[st][1] + '</span>' : '') + '</div>';
  }
  function renderParsed() {
    var box = $('[data-parsed]'), top = box.scrollTop;
    box.innerHTML = KD.structured(S.W.blocks, blockHtml);
    box.scrollTop = top;
    var hits = $$('.kd-hit', box); $('[data-p-cnt]').textContent = PV.pq ? (hits.length ? (Math.min(PV.pi, hits.length - 1) + 1) + '/' + hits.length : 'Không thấy') : '';
    if (PV.pq && hits.length) { var h = hits[Math.min(PV.pi, hits.length - 1)]; h.classList.add('is-cur'); scrollIn(box, h); }
    if (PV.pq && !hits.length) box.insertAdjacentHTML('afterbegin', '<p class="kd-empty-inline">Không có đoạn nào chứa "' + esc(PV.pq) + '".</p>');
    var jump = $('[data-p-jump]');
    jump.innerHTML = '<option value="">Đi tới mục…</option>' + S.W.blocks.filter(function (b) { return b.type === 'h2' || b.type === 'h3' || b.type === 'table'; }).map(function (b) { return '<option value="' + b.id + '">' + (b.type === 'h2' ? '' : '  ') + esc((b.type === 'table' ? b.caption : b.text).slice(0, 48)) + '</option>'; }).join('');
    status();
  }
  /* stats, panel state chip, block tags, selection reference — without re-rendering the editable blocks */
  function status() {
    var total = S.W.blocks.length, edited = S.W.blocks.filter(function (b) { return !same(byId(S.raw, b.id), b); }).length;
    $('[data-p-stats]').innerHTML =
      '<div class="kd-stat"><span class="kd-stat-ico is-total">≡</span><span><b class="tnum">' + total + '</b><small>Tổng số khối</small></span></div>' +
      '<div class="kd-stat"><span class="kd-stat-ico is-ok">✓</span><span><b class="tnum">' + (total - edited) + '</b><small>Chưa chỉnh sửa</small></span></div>' +
      '<div class="kd-stat"><span class="kd-stat-ico is-ed">✎</span><span><b class="tnum">' + edited + '</b><small>Đã chỉnh sửa</small></span></div>';
    var u = KD.unsaved('blocks'), d = !same(S.D.blocks, S.P.blocks);
    $('[data-p-state]').innerHTML = u ? '<span class="chip chip-error">Có thay đổi chưa lưu</span>' : d ? '<span class="chip chip-warning">Đã lưu vào Draft</span>' : edited ? '<span class="chip chip-info">Đã chỉnh sửa</span>' : '<span class="chip chip-neutral">Chưa chỉnh sửa</span>';
    $$('[data-pb]').forEach(function (el) {
      var st = bstate(el.getAttribute('data-pb')), t = el.querySelector('.kd-modtag');
      el.classList.remove('is-unsaved', 'is-draft', 'is-edited'); if (st) el.classList.add(TAG[st][0]);
      if (st && !t) { t = document.createElement('span'); t.className = 'kd-modtag'; el.appendChild(t); }
      if (t) { if (!st) t.remove(); else t.textContent = TAG[st][1]; }
    });
    var ref = $('[data-p-ref]'), sb = PV.sel && byId(S.W.blocks, PV.sel);
    ref.hidden = !sb;
    if (sb) ref.innerHTML = 'Vị trí ở bản gốc: <b>Trang ' + sb.page + ' · ' + esc(sb.sec) + '</b> · ' + TYPE[sb.type] + '<span class="grow"></span><span class="muted">Thuộc chunk ' + S.W.chunks.filter(function (c) { return c.blocks.indexOf(sb.id) !== -1; }).map(function (c) { return c.id; }).join(', ') + '</span>';
    KD.refreshChrome();
  }
  function select(id, from) {
    PV.sel = id;
    $$('[data-pb]').forEach(function (e) { e.classList.toggle('is-sel', e.getAttribute('data-pb') === id); });
    $$('[data-ob]').forEach(function (e) { e.classList.toggle('is-sel', e.getAttribute('data-ob') === id); });
    var o = $('[data-ob="' + id + '"]'), p = $('[data-pb="' + id + '"]');
    if (o && from !== 'orig') { scrollIn($('[data-orig]'), o); PV.page = byId(DATA.blocks, id).page; pageLbl(); }
    if (p && from === 'orig') scrollIn($('[data-parsed]'), p);
    status();
  }
  function bind(pane) {
    var oq = $('[data-o-q]', pane), pq = $('[data-p-q]', pane);
    $('[data-o-find]', pane).addEventListener('click', function () { PV.find = !PV.find; $('[data-o-findbar]').hidden = !PV.find; if (PV.find) oq.focus(); else { oq.value = ''; PV.oq = ''; renderOrig(); } });
    $('[data-o-close]', pane).addEventListener('click', function () { PV.find = false; $('[data-o-findbar]').hidden = true; oq.value = ''; PV.oq = ''; renderOrig(); });
    oq.addEventListener('input', function () { PV.oq = oq.value.trim(); PV.oi = 0; renderOrig(); });
    pq.addEventListener('input', function () { PV.pq = pq.value.trim(); PV.pi = 0; renderParsed(); });
    function nav(which, d) { var box = which === 'o' ? $('[data-orig]') : $('[data-parsed]'), n = $$('.kd-hit', box).length; if (!n) return; if (which === 'o') { PV.oi = (PV.oi + d + n) % n; renderOrig(); } else { PV.pi = (PV.pi + d + n) % n; renderParsed(); } }
    $('[data-o-prev]', pane).addEventListener('click', function () { nav('o', -1); });
    $('[data-o-next]', pane).addEventListener('click', function () { nav('o', 1); });
    $('[data-p-prev]', pane).addEventListener('click', function () { nav('p', -1); });
    $('[data-p-next]', pane).addEventListener('click', function () { nav('p', 1); });
    [oq, pq].forEach(function (i) { i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); nav(i === oq ? 'o' : 'p', e.shiftKey ? -1 : 1); } }); });
    function toPage(p) { PV.page = Math.max(1, Math.min(DATA.doc.pages, p)); var box = $('[data-orig]'), pg = $('[data-page="' + PV.page + '"]', box); box.scrollTop = pg.offsetTop - box.offsetTop - 8; pageLbl(); }
    $('[data-pg-prev]', pane).addEventListener('click', function () { toPage(PV.page - 1); });
    $('[data-pg-next]', pane).addEventListener('click', function () { toPage(PV.page + 1); });
    $('[data-orig]', pane).addEventListener('scroll', function () {
      var box = this, top = box.scrollTop + box.offsetTop + 40, cur = 1;
      $$('.kd-page', box).forEach(function (p) { if (p.offsetTop <= top) cur = +p.getAttribute('data-page'); });
      if (cur !== PV.page) { PV.page = cur; pageLbl(); }
    });
    $('[data-orig]', pane).addEventListener('click', function (e) { var o = e.target.closest('[data-ob]'); if (o) select(o.getAttribute('data-ob'), 'orig'); });
    $$('[data-zoom]', pane).forEach(function (b) { b.addEventListener('click', function () { PV.zoom = Math.max(60, Math.min(160, PV.zoom + +b.getAttribute('data-zoom'))); $('[data-orig]').style.setProperty('--z', PV.zoom / 100); $('[data-zoomv]').textContent = PV.zoom + '%'; }); });
    $('[data-o-dl]', pane).addEventListener('click', function () { KD.toast('Đang tải bản gốc ' + DATA.doc.file + '.'); });
    $('[data-p-cmp]', pane).addEventListener('click', compare);
    $('[data-p-jump]', pane).addEventListener('change', function (e) { var id = e.target.value; if (!id) return; var el = $('[data-pb="' + id + '"]'); if (el) { $('[data-parsed]').scrollTop = el.offsetTop - $('[data-parsed]').offsetTop - 8; select(id); } e.target.value = ''; });
    var parsed = $('[data-parsed]', pane);
    parsed.addEventListener('focusin', function (e) { var el = e.target.closest('[data-pb]'); if (el && PV.sel !== el.getAttribute('data-pb')) select(el.getAttribute('data-pb')); });
    parsed.addEventListener('click', function (e) { var el = e.target.closest('[data-pb]'); if (el && PV.sel !== el.getAttribute('data-pb')) select(el.getAttribute('data-pb')); });
    parsed.addEventListener('input', function (e) {
      var el = e.target.closest('[data-pb]'); if (!el) return;
      var b = byId(S.W.blocks, el.getAttribute('data-pb'));
      if (b.type === 'table') {
        var cell = e.target.closest('[data-cell]');
        if (cell) { var ij = cell.getAttribute('data-cell').split(','); b.rows[+ij[0]][+ij[1]] = cell.innerText.trim(); }
        else if (e.target.closest('[data-cap]')) b.caption = e.target.closest('[data-cap]').innerText.trim();
      } else b.text = el.querySelector('.kd-pblk-in').innerText.replace(/\n+/g, ' ').trim();
      status();
    });
  }
  /* compare the working copy with the parser output or with the published version */
  function compare() {
    function body(base) {
      var A = base === 'raw' ? S.raw : S.P.blocks, ids = S.W.blocks.filter(function (b) { return !same(byId(A, b.id), b); }).map(function (b) { return b.id; });
      return ids.length ? ids.map(function (id) { var a = byId(A, id), b = byId(S.W.blocks, id); return '<div class="kd-diff"><div class="kd-diff-h">' + esc(KD.blockLabel(b)) + '<span class="grow"></span><span class="muted">' + TAG[bstate(id) || 'edited'][1] + '</span></div><div class="kd-diff-b">' + KD.diffHtml(KD.blockText(a), KD.blockText(b)) + '</div></div>'; }).join('')
        : '<p class="kd-empty-inline">Không có khác biệt.</p>';
    }
    KD.dlg({ title: 'So sánh nội dung parse', size: 'lg', html: '<div class="segmented kd-seg" role="group" aria-label="So sánh với"><button type="button" aria-pressed="true" data-base="raw">Với kết quả parse ban đầu (' + S.rawVer + ')</button><button type="button" aria-pressed="false" data-base="pub">Với phiên bản đang dùng (' + S.docVer + ')</button></div><p class="muted text-sm">Gạch đỏ = nội dung cũ, tô xanh = nội dung sau chỉnh sửa.</p><div data-cmp-body>' + body('raw') + '</div>',
      mount: function (d) { $$('[data-base]', d).forEach(function (b) { b.addEventListener('click', function () { $$('[data-base]', d).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); $('[data-cmp-body]', d).innerHTML = body(b.getAttribute('data-base')); }); }); } });
  }
  KD.pane('preview', render);
})();
