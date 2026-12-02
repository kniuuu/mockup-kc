/* Document Detail · tab Chunks (hybrid chunk management).
   The system creates the chunks; people review them and step in when needed: edit (manual override), add, delete, re-chunk preview.
   Selection is two-way: chunk card ↔ the parsed blocks it was built from. */
(function () {
  var KD = window.KD, S = KD.S, $ = KD.$, $$ = KD.$$, esc = KD.esc, byId = KD.byId;
  var CK = { sel: null, q: '', lq: '', edit: null, det: {}, add: null, drag: null };
  var ST = {
    done: ['chip-success', 'Đã embed'], pending: ['chip-neutral', 'Chưa embed'], rechunk: ['chip-warning', 'Cần tạo lại'],
    processing: ['chip-info', 'Đang xử lý'], error: ['chip-error', 'Lỗi xử lý']
  };
  function status(c, affIds) {
    if (c.emb === 'error') return 'error';
    if (c.emb === 'processing') return 'processing';
    if (affIds.indexOf(c.id) !== -1) return 'rechunk';
    if (c.emb === 'stale') return 'pending';
    return 'done';
  }
  function title(c) {
    var bs = c.blocks.map(function (id) { return byId(S.W.blocks, id); }).filter(Boolean);
    var h = bs.filter(function (b) { return b.type === 'h3'; })[0] || bs.filter(function (b) { return b.type === 'table'; })[0] || bs.filter(function (b) { return b.type === 'h2'; })[0];
    return h ? (h.type === 'table' ? h.caption : h.text) : (c.manual ? 'Chunk bổ sung thủ công' : bs[0] ? bs[0].sec : '');
  }
  function body(c) { var t = title(c), x = c.text; if (t && x.indexOf(t) !== -1) x = x.slice(x.indexOf(t) + t.length); return x.replace(/^\s+/, '').replace(/\n+/g, ' '); }

  function render() {
    var pane = $('[data-kd-pane="chunks"]');
    if (!pane.__built) { build(pane); pane.__built = true; }
    var aff = KD.affected(S.W), affIds = aff.map(function (c) { return c.id; });
    /* Re-chunking warning (full width) */
    var ban = $('[data-ck-banner]');
    if (aff.length) {
      var ovr = aff.filter(function (c) { return c.override; });
      ban.hidden = false;
      ban.innerHTML = '<span class="kd-ban-ico">!</span><div class="grow"><b>Nội dung parse đã thay đổi ở ' + KD.diffBlocks(S.P, S.W).length + ' khối → ' + aff.length + ' chunk cần tạo lại: ' + affIds.join(', ') + '.</b>' +
        (ovr.length ? '<div class="text-sm">' + ovr.map(function (c) { return c.id; }).join(', ') + ' đang có chỉnh sửa thủ công, re-chunk có thể ghi đè.</div>' : '<div class="text-sm">Chưa có gì bị ghi đè. Xem trước kết quả rồi xác nhận.</div>') + '</div><button class="btn btn-sm btn-primary" type="button" data-ck-plan>Xem trước re-chunk</button>';
    } else ban.hidden = true;
    /* left: parsed, structured, chunk of each block marked in the gutter */
    var sel = CK.sel && byId(S.W.chunks, CK.sel), first = {};
    S.W.chunks.forEach(function (c) { if (c.blocks[0] && !first[c.blocks[0]]) first[c.blocks[0]] = c.id; });
    var lq = CK.lq;
    $('[data-ck-parsed]').innerHTML = KD.structured(S.W.blocks, function (b) {
      var on = sel && sel.blocks.indexOf(b.id) !== -1, mod = !KD.same(byId(S.P.blocks, b.id), b);
      return '<div class="kd-pblk kd-' + b.type + (on ? ' is-sel' : '') + (mod ? ' is-draft' : '') + '" data-ckb="' + b.id + '" title="Bấm để chọn chunk chứa đoạn này">' + (first[b.id] ? '<span class="kd-cklbl">' + first[b.id] + '</span>' : '') + '<div class="kd-pblk-in">' + KD.renderBlockInner(b, lq) + '</div></div>';
    });
    if (lq && !$$('.kd-hit', $('[data-ck-parsed]')).length) $('[data-ck-parsed]').insertAdjacentHTML('afterbegin', '<p class="kd-empty-inline">Không có đoạn nào chứa "' + esc(lq) + '".</p>');
    /* right: list */
    var dcP = KD.diffChunks(S.P, S.W), q = KD.norm(CK.q);
    var list = S.W.chunks.filter(function (c) { return !q || KD.norm(c.id + ' ' + c.text).indexOf(q) !== -1; });
    $('[data-ck-count]').textContent = S.W.chunks.length + ' chunk' + (dcP.rem.length ? ' · ' + dcP.rem.length + ' sẽ xóa khi publish' : '') + (dcP.ord ? ' · đã đổi thứ tự' : '');
    var html = list.map(function (c) { return card(c, affIds, dcP) + (CK.add && CK.add.after === c.id ? newCard() : ''); }).join('');
    if (CK.add && !CK.add.after) html = newCard() + html;
    $('[data-ck-list]').innerHTML = html ||
      '<div class="kd-empty"><b>Không có chunk phù hợp</b><span class="muted text-sm">Thử từ khóa khác.</span><button class="btn btn-ghost btn-sm" type="button" data-ck-clear>Xóa tìm kiếm</button></div>';
    var nt = $('[data-nc-t]'); if (nt && !nt.value) nt.focus();
    var ta = $('[data-ck-ta]'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
  }
  function card(c, affIds, dcP) {
    var on = c.id === CK.sel, st = status(c, affIds), ch = dcP.upd.indexOf(c.id) !== -1, cr = dcP.cre.indexOf(c.id) !== -1, det = CK.det[c.id], ed = CK.edit === c.id;
    var flags = (c.override ? '<span class="kd-flag" title="Nội dung đã sửa tay, khác nội dung parse">Sửa tay</span>' : '') + (c.manual ? '<span class="kd-flag">Thêm thủ công</span>' : '') + (cr ? '<span class="kd-flag is-new">Mới · nháp</span>' : ch ? '<span class="kd-flag is-new">Đã đổi · nháp</span>' : '');
    var h = '<article class="kd-ck' + (on ? ' is-sel' : '') + (st === 'rechunk' ? ' is-aff' : '') + (st === 'error' ? ' is-err' : '') + '" data-ck="' + c.id + '"' + (ed ? '' : ' draggable="true"') + '>' +
      '<div class="kd-ck-top">' + (ed ? '' : '<span class="kd-ck-drag" data-ck-handle tabindex="0" role="button" aria-label="Kéo để đổi vị trí ' + c.id + ' (hoặc Alt + mũi tên lên/xuống)" title="Kéo để đổi vị trí">⋮⋮</span>') + '<button type="button" class="kd-ck-id" data-ck-open="' + c.id + '" aria-pressed="' + on + '">' + c.id + '</button><span class="muted text-sm">' + esc(KD.secOf(c.blocks, S.W.blocks)) + ' · ' + KD.tokens(c.text) + ' tokens</span>' + flags + '</div>' +
      '<div class="kd-ck-title">' + esc(title(c)) + '</div>';
    if (ed) {
      return h + '<div class="kd-ck-edit"><label class="text-sm muted" for="ck-ed">Nội dung chunk</label><textarea id="ck-ed" class="textarea input kd-ck-ta" data-ck-ta rows="6">' + esc(c.text) + '</textarea>' +
        '<div class="kd-ck-cmp"><span class="kd-on-h">Trước → sau khi sửa</span><div class="kd-diff-b" data-ck-diff><span class="muted">Chưa có thay đổi.</span></div></div>' +
        (c.emb === 'done' ? '<p class="kd-note is-warn">Chunk đã được embed. Sau khi publish, hệ thống sẽ embed lại chunk này.</p>' : '') +
        '<div class="kd-ck-acts"><span class="muted text-sm" data-ck-tok>' + KD.tokens(c.text) + ' tokens</span><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-ck-cancel>Hủy</button><button class="btn btn-primary btn-sm" type="button" data-ck-ok>Lưu thay đổi</button></div></div></article>';
    }
    h += '<div class="kd-ck-txt' + (on ? ' is-open' : '') + '">' + KD.hl(on ? body(c) : body(c).slice(0, 240), CK.q) + (!on && body(c).length > 240 ? '…' : '') + '</div>';
    if (st === 'error') h += '<div class="kd-ck-err"><span>Lỗi embedding: ' + esc(c.err || 'không xác định') + '</span><button class="btn btn-secondary btn-sm" type="button" data-ck-retry>Thử lại</button></div>';
    if (det) {
      var canApply = c.override && !c.manual && c.blocks.length;
      h += '<div class="kd-ck-det"><dl class="kd-kv"><dt>Thứ tự</dt><dd>#' + c.idx + '</dd><dt>Khối nguồn</dt><dd>' + (c.blocks.length ? c.blocks.map(function (id) { var b = byId(S.W.blocks, id); return b ? esc(b.sec + ' · ' + ({ h1: 'tiêu đề', h2: 'chương', h3: 'điều', p: 'đoạn', table: 'bảng' }[b.type])) : id; }).join(', ') : '—') + '</dd>' +
        '<dt>Cách tạo</dt><dd>' + (c.manual ? 'Thêm thủ công' : c.mark === 'created' ? 'Re-chunk (tách mới)' : 'Tự động (Auto chunking)') + '</dd><dt>Embedding</dt><dd>' + ST[st][1] + '</dd></dl>' +
        (c.override ? '<p class="kd-note">Chunk đang dùng nội dung sửa tay (manual override); nội dung parse chưa đổi theo.' + (canApply ? ' Nếu đây là lỗi parse, áp dụng sửa vào nội dung parse để các bước sau dùng đúng.' : '') + '</p>' + (canApply ? '<button class="btn btn-secondary btn-sm" type="button" data-ck-apply>Áp dụng vào nội dung parse</button>' : '') : '') + '</div>';
    }
    return h + '<div class="kd-ck-foot"><button type="button" class="kd-linkbtn" data-ck-det aria-expanded="' + !!det + '">' + (det ? 'Ẩn chi tiết' : 'Chi tiết') + '</button><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-ck-edit>Sửa</button><button class="btn btn-ghost btn-sm kd-danger" type="button" data-ck-del>Xóa</button></div></article>';
  }
  function build(pane) {
    pane.innerHTML = '<div class="banner banner-warning kd-ckban" data-ck-banner hidden></div><div class="kd-split kd-split-ck">' +
      '<section class="card kd-panel"><div class="kd-phead"><b>Nội dung đã parse</b><span class="muted text-sm">Phần tô màu thuộc chunk đang chọn</span></div>' +
        '<div class="kd-ptool"><span class="kd-sbox">' + KD.ICO.search + '<input class="input input-sm" type="search" placeholder="Tìm trong nội dung parse…" data-ck-lq aria-label="Tìm trong nội dung parse"></span></div>' +
        '<div class="kd-pbody kd-parsed is-ro" data-ck-parsed></div></section>' +
      '<section class="card kd-panel"><div class="kd-phead"><b>Chunks</b><span class="muted text-sm" data-ck-count></span></div>' +
        '<div class="kd-ptool"><span class="kd-sbox">' + KD.ICO.search + '<input class="input input-sm" type="search" placeholder="Tìm theo Chunk ID hoặc nội dung…" data-ck-q aria-label="Tìm chunk"></span>' +
        '<button class="btn btn-secondary btn-sm" type="button" data-ck-add>+ Thêm chunk</button></div>' +
        '<div class="kd-pbody kd-cklist" data-ck-list></div></section></div>';
    $('[data-ck-banner]', pane).addEventListener('click', function (e) { if (e.target.closest('[data-ck-plan]')) rechunkDialog(); });
    $('[data-ck-q]', pane).addEventListener('input', function (e) { CK.q = e.target.value.trim(); render(); });
    $('[data-ck-lq]', pane).addEventListener('input', function (e) { CK.lq = e.target.value.trim(); render(); var h = $('.kd-hit', $('[data-ck-parsed]')); if (h) h.scrollIntoView({ block: 'center' }); });
    $('[data-ck-add]', pane).addEventListener('click', startAdd);
    $('[data-ck-parsed]', pane).addEventListener('click', function (e) {
      var b = e.target.closest('[data-ckb]'); if (!b) return;
      if (CK.edit || CK.add) return KD.toast('Đang ' + (CK.add ? 'thêm chunk' : 'sửa ' + CK.edit) + ': lưu hoặc hủy trước.');
      var id = b.getAttribute('data-ckb'), c = S.W.chunks.filter(function (x) { return x.blocks.indexOf(id) !== -1; });
      if (!c.length) return KD.toast('Đoạn này chưa thuộc chunk nào.');
      var i = c.map(function (x) { return x.id; }).indexOf(CK.sel);   /* a block shared by several chunks: each click moves to the next one */
      selectChunk(c[(i + 1) % c.length].id, 'left');
    });
    $('[data-ck-list]', pane).addEventListener('input', function (e) {
      if (e.target.matches('[data-nc-t]')) return newTok();
      if (!e.target.matches('[data-ck-ta]')) return;
      var c = byId(S.W.chunks, CK.edit), v = e.target.value;
      $('[data-ck-tok]').textContent = KD.tokens(v) + ' tokens';
      $('[data-ck-diff]').innerHTML = v.trim() === c.text ? '<span class="muted">Chưa có thay đổi.</span>' : KD.diffHtml(c.text, v.trim());
    });
    $('[data-ck-list]', pane).addEventListener('click', function (e) {
      if (e.target.closest('[data-ck-clear]')) { CK.q = ''; $('[data-ck-q]').value = ''; render(); return; }
      if (e.target.closest('[data-nc-cancel]')) { CK.add = null; render(); return; }
      if (e.target.closest('[data-nc-ok]')) return commitAdd();
      if (e.target.closest('[data-ck-new]')) return;
      if (CK.add) return KD.toast('Đang thêm chunk: thêm hoặc hủy trước.');
      var art = e.target.closest('[data-ck]'); if (!art) return;
      var id = art.getAttribute('data-ck'), c = byId(S.W.chunks, id);
      if (CK.edit && CK.edit !== id) return KD.toast('Đang sửa ' + CK.edit + ': lưu hoặc hủy trước.');
      if (e.target.closest('[data-ck-det]')) { CK.det[id] = !CK.det[id]; return selectChunk(id, 'card'); }
      if (e.target.closest('[data-ck-edit]')) { CK.edit = id; return selectChunk(id, 'card'); }
      if (e.target.closest('[data-ck-cancel]')) { CK.edit = null; render(); return; }
      if (e.target.closest('[data-ck-ok]')) return saveEdit(c);
      if (e.target.closest('[data-ck-retry]')) return retry(c);
      if (e.target.closest('[data-ck-apply]')) return applyCorrection(c);
      if (e.target.closest('[data-ck-del]')) return del(c);
      if (e.target.closest('textarea, button:not([data-ck-open])')) return;
      selectChunk(id, 'right');
    });
    $('[data-ck-list]', pane).addEventListener('change', function (e) {
      if (!e.target.closest('[data-src]')) return;
      var ids = $$('[data-src] input:checked').map(function (i) { return i.value; });
      CK.add.src = ids; $('[data-nc-t]').value = KD.srcOf(ids, S.W.blocks); $('[data-src-n]').textContent = ids.length ? ids.length + ' đoạn đã chọn' : 'chưa chọn'; newTok();
    });
    /* drag & drop to reorder; Alt + arrow keys on the handle does the same from the keyboard */
    var list = $('[data-ck-list]', pane);
    list.addEventListener('dragstart', function (e) {
      var art = e.target.closest && e.target.closest('[data-ck]');
      if (!art || CK.edit || CK.add) { e.preventDefault(); return; }
      CK.drag = art.getAttribute('data-ck'); art.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', CK.drag);
    });
    list.addEventListener('dragover', function (e) {
      if (!CK.drag) return; var art = e.target.closest('[data-ck]'); e.preventDefault();
      $$('.kd-drop-before, .kd-drop-after', list).forEach(function (x) { x.classList.remove('kd-drop-before', 'kd-drop-after'); });
      if (!art || art.getAttribute('data-ck') === CK.drag) return;
      var r = art.getBoundingClientRect(); art.classList.add(e.clientY < r.top + r.height / 2 ? 'kd-drop-before' : 'kd-drop-after');
    });
    list.addEventListener('drop', function (e) {
      if (!CK.drag) return; e.preventDefault();
      var art = $('.kd-drop-before, .kd-drop-after', list);
      if (art) move(CK.drag, art.getAttribute('data-ck'), art.classList.contains('kd-drop-after'));
    });
    list.addEventListener('dragend', function () { CK.drag = null; $$('.is-dragging, .kd-drop-before, .kd-drop-after', list).forEach(function (x) { x.classList.remove('is-dragging', 'kd-drop-before', 'kd-drop-after'); }); });
    list.addEventListener('keydown', function (e) {
      var h = e.target.closest('[data-ck-handle]'); if (!h || !e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      e.preventDefault();
      var id = h.closest('[data-ck]').getAttribute('data-ck'), i = S.W.chunks.indexOf(byId(S.W.chunks, id)), j = i + (e.key === 'ArrowUp' ? -1 : 1);
      if (j < 0 || j >= S.W.chunks.length) return;
      move(id, S.W.chunks[j].id, e.key === 'ArrowDown');
      var nh = $('[data-ck="' + id + '"] [data-ck-handle]'); if (nh) nh.focus();
    });
  }
  function move(id, target, after) {
    var c = byId(S.W.chunks, id); if (!c || id === target) return;
    S.W.chunks.splice(S.W.chunks.indexOf(c), 1);
    var t = S.W.chunks.indexOf(byId(S.W.chunks, target));
    S.W.chunks.splice(t + (after ? 1 : 0), 0, c);
    S.W.chunks.forEach(function (x, i) { x.idx = i + 1; });
    CK.sel = id; KD.rerender();
    KD.toast('Đã chuyển ' + id + ' tới vị trí #' + c.idx + ' (chưa lưu).');
  }
  function selectChunk(id, from) {
    CK.sel = CK.sel === id && from === 'right' ? null : id;
    render();
    var c = CK.sel && byId(S.W.chunks, CK.sel); if (!c) return;
    var box = $('[data-ck-parsed]'), el = $('[data-ckb="' + c.blocks[0] + '"]', box);
    if (el && from !== 'left') box.scrollTop = el.offsetTop - box.offsetTop - 12;
    var card = $('[data-ck="' + id + '"]');
    if (card && from === 'left') { var list = $('[data-ck-list]'); list.scrollTop = card.offsetTop - list.offsetTop - 8; }
  }
  function saveEdit(c) {
    var v = $('[data-ck-ta]').value.trim();
    if (!v) return KD.toast('Nội dung chunk không được để trống. Dùng "Xóa" nếu muốn bỏ chunk.');
    if (KD.tokens(v) > 512) return KD.toast('Chunk vượt giới hạn 512 tokens (' + KD.tokens(v) + '). Hãy rút gọn hoặc tách thành chunk mới.');
    if (v !== c.text) { c.text = v; c.override = !c.manual; c.emb = 'stale'; c.err = ''; }
    CK.edit = null; render(); KD.refreshChrome();
    KD.toast(c.manual ? 'Đã cập nhật ' + c.id + ' (chưa lưu).' : 'Đã sửa ' + c.id + ' (chưa lưu). Nội dung parse không bị đổi.');
  }
  function retry(c) {
    [S.P, S.D, S.W].forEach(function (L) { var x = byId(L.chunks, c.id); if (x) { x.emb = 'processing'; x.err = ''; } });
    render(); KD.toast('Đang embed lại ' + c.id + '…');
    setTimeout(function () {
      [S.P, S.D, S.W].forEach(function (L) { var x = byId(L.chunks, c.id); if (x && x.emb === 'processing') x.emb = 'done'; });
      KD.rec({ by: 'Hệ thống', comp: 'Chunk', act: 'Embed lại', field: c.id, old: 'Lỗi xử lý', nw: 'Đã embed', sum: 'Embed lại ' + c.id + ' sau lỗi', ver: S.docVer, st: 'Published' });
      if (S.tab === 'chunks') render(); KD.toast(c.id + ' đã embed thành công.');
    }, 1500);
  }
  function del(c) {
    var emb = c.emb === 'done', ev = S.GP.edges.concat(S.GP.nodes).some(function (x) { return x.ev.indexOf(c.id) !== -1; });
    KD.confirmDlg('Xóa ' + c.id + '?', '<p>Chunk sẽ bị gỡ khỏi bản nháp.</p>' +
      (emb ? '<p class="kd-note is-warn">Chunk này đã được embed và đang phục vụ tìm kiếm. Khi publish, vector của chunk bị xóa khỏi chỉ mục; câu trả lời đang dựa trên chunk này có thể thay đổi.</p>' : '') +
      (ev ? '<p class="kd-note">Có entity / quan hệ trong Knowledge Graph lấy chunk này làm evidence, hệ thống sẽ kiểm tra lại (KG enrichment).</p>' : ''), 'Xóa chunk', function () {
      S.W.chunks = S.W.chunks.filter(function (x) { return x !== c; }); S.W.chunks.forEach(function (x, i) { x.idx = i + 1; }); CK.sel = null; KD.rerender(); KD.toast('Đã xóa ' + c.id + ' khỏi bản nháp (chưa lưu).');
    }, true);
  }
  /* + Thêm chunk: an inline editor card appears right after the selected chunk (or at the end); it can be dragged elsewhere once added */
  function startAdd() {
    if (CK.edit) return KD.toast('Đang sửa ' + CK.edit + ': lưu hoặc hủy trước.');
    if (CK.add) { var t = $('[data-nc-t]'); if (t) t.focus(); return; }
    var last = S.W.chunks[S.W.chunks.length - 1];
    CK.q = ''; $('[data-ck-q]').value = '';
    CK.add = { id: 'CH-' + String(S.cid).padStart(3, '0'), after: CK.sel || (last && last.id) || null, src: [] };
    render();
    var n = $('[data-ck-new]'); if (n) { var list = $('[data-ck-list]'); list.scrollTop = n.offsetTop - list.offsetTop - 60; }
  }
  function newCard() {
    var a = CK.add, blocks = S.W.blocks.filter(function (b) { return b.type !== 'h1'; });
    return '<article class="kd-ck is-new is-sel" data-ck-new><div class="kd-ck-top"><span class="kd-ck-id">' + a.id + '</span><span class="kd-flag is-new">Chunk mới</span><span class="muted text-sm">' + (a.after ? 'Chèn sau ' + a.after : 'Chèn ở đầu danh sách') + ' · có thể kéo thả để đổi vị trí sau khi thêm</span></div>' +
      '<details class="kd-ncsrc"><summary>Nội dung nguồn từ kết quả parse · <span data-src-n>' + (a.src.length ? a.src.length + ' đoạn đã chọn' : 'chưa chọn') + '</span></summary><div class="kd-evpick" data-src>' +
        blocks.map(function (b) { return '<label class="check"><input type="checkbox" value="' + b.id + '"' + (a.src.indexOf(b.id) !== -1 ? ' checked' : '') + '> <span><b>' + esc(b.sec) + '</b> <span class="muted text-sm">' + esc((b.type === 'table' ? b.caption : b.text).slice(0, 60)) + '…</span></span></label>'; }).join('') + '</div></details>' +
      '<textarea class="textarea input kd-ck-ta" rows="4" data-nc-t aria-label="Nội dung chunk mới" placeholder="Chọn nội dung nguồn ở trên hoặc nhập trực tiếp"></textarea>' +
      '<p class="field-err" data-nc-err hidden></p>' +
      '<div class="kd-ck-acts"><span class="muted text-sm" data-nc-tok>0 tokens · tối đa 512</span><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-nc-cancel>Hủy</button><button class="btn btn-primary btn-sm" type="button" data-nc-ok>Thêm chunk</button></div></article>';
  }
  function newTok() { var t = $('[data-nc-t]').value; $('[data-nc-tok]').textContent = KD.tokens(t || ' ') + ' tokens · tối đa 512'; }
  function commitAdd() {
    var a = CK.add, t = $('[data-nc-t]').value.trim(), err = $('[data-nc-err]');
    function fail(m) { err.textContent = m; err.hidden = false; }
    if (!t) return fail('Nhập nội dung chunk hoặc chọn nội dung nguồn.');
    if (t.length < 20) return fail('Nội dung quá ngắn (tối thiểu 20 ký tự) để tạo embedding có ý nghĩa.');
    if (KD.tokens(t) > 512) return fail('Nội dung vượt 512 tokens. Hãy chọn ít đoạn nguồn hơn.');
    if (S.W.chunks.some(function (c) { return c.text === t; })) return fail('Đã có chunk với nội dung giống hệt.');
    var at = a.after ? S.W.chunks.indexOf(byId(S.W.chunks, a.after)) + 1 : 0; S.cid++;
    S.W.chunks.splice(at, 0, { id: a.id, idx: 0, blocks: a.src, text: t, src: t, emb: 'stale', err: '', override: false, manual: true, mark: 'created' });
    S.W.chunks.forEach(function (x, i) { x.idx = i + 1; });
    CK.add = null; CK.sel = a.id; KD.rerender(); KD.toast('Đã thêm ' + a.id + ' (chưa lưu). Chunk sẽ được embed khi publish.');
  }
  function rechunkDialog() {
    var tmp = KD.clone(S.W), plan = KD.rechunk(tmp, false), ovr = plan.filter(function (p) { return p.ovr; });
    var act = { update: ['chip-info', 'Cập nhật'], create: ['chip-success', 'Tạo mới'], remove: ['chip-error', 'Xóa'], keep: ['chip-neutral', 'Giữ'] };
    KD.dlg({ title: 'Xem trước re-chunk', size: 'lg', html: '<p>Chỉ tạo lại các chunk lấy nội dung từ đoạn parse đã sửa; các chunk khác giữ nguyên và không cần embed lại. Chưa có dữ liệu nào bị ghi đè cho đến khi bạn xác nhận.</p>' +
      plan.map(function (p) { return '<div class="kd-diff"><div class="kd-diff-h"><span class="chip ' + act[p.act][0] + '">' + act[p.act][1] + '</span> <b class="mono">' + p.id + '</b>' + (p.ovr ? ' <span class="chip chip-warning">Chỉnh sửa thủ công sẽ bị ghi đè</span>' : '') + '</div><div class="kd-diff-b">' + (p.act === 'create' ? '<ins>' + esc(p.nw) + '</ins>' : p.act === 'remove' ? '<del>' + esc(p.old) + '</del>' : KD.diffHtml(p.old, p.nw)) + '</div></div>'; }).join('') +
      (ovr.length ? '<label class="check kd-keep"><input type="checkbox" data-keep> Giữ chỉnh sửa thủ công của ' + ovr.map(function (p) { return p.id; }).join(', ') + ' (chỉ cập nhật liên kết nguồn)</label>' : '') +
      '<p class="kd-note is-warn">Các chunk được tạo lại sẽ chuyển sang "Chưa embed" và được embed lại khi publish.</p>',
      actions: [{ l: 'Đóng' }, { l: 'Xác nhận re-chunk', cls: 'btn-primary', fn: function (d) {
        var keep = $('[data-keep]', d) && $('[data-keep]', d).checked, pl = KD.rechunk(S.W, keep);
        CK.sel = pl[0] && pl[0].id; KD.rerender();
        KD.toast('Đã re-chunk ' + pl.length + ' chunk trong bản nháp (chưa lưu).');
      } }] });
  }
  /* push a manual chunk correction back into the parsed content (chunk text is split per source block by blank lines) */
  function applyCorrection(c) {
    var parts = c.text.split(/\n\n/), blocks = c.blocks.map(function (id) { return byId(S.W.blocks, id); }).filter(function (b) { return KD.blockText(b).trim(); });
    if (parts.length !== blocks.length) return KD.dlg({ title: 'Không áp dụng tự động được', html: '<p>' + c.id + ' có ' + parts.length + ' đoạn nhưng lấy từ ' + blocks.length + ' khối nội dung parse, hệ thống không xác định được vị trí cần sửa. Hãy sửa trực tiếp ở tab Preview.</p>' });
    var changes = [];
    blocks.forEach(function (b, i) {
      if (KD.blockText(b) === parts[i]) return;
      var nb = KD.clone(b);
      if (b.type === 'table') { var ls = parts[i].split('\n'); nb.caption = ls[0]; nb.rows = ls.slice(1).map(function (l) { return l.split(' | '); }); } else nb.text = parts[i].replace(/\n/g, ' ');
      changes.push({ b: b, nb: nb });
    });
    if (!changes.length) return KD.toast('Nội dung chunk đã khớp nội dung parse.');
    KD.confirmDlg('Áp dụng vào nội dung parse?', '<p>Sửa ' + changes.length + ' khối nội dung parse theo ' + c.id + ':</p>' + changes.map(function (x) { return '<div class="kd-diff"><div class="kd-diff-h">' + esc(KD.blockLabel(x.b)) + '</div><div class="kd-diff-b">' + KD.diffHtml(KD.blockText(x.b), KD.blockText(x.nb)) + '</div></div>'; }).join('') + '<p class="kd-note">Các chunk khác dùng chung khối này sẽ được đánh dấu "Cần tạo lại".</p>', 'Áp dụng', function () {
      changes.forEach(function (x) { var i = S.W.blocks.indexOf(x.b); S.W.blocks[i] = x.nb; });
      c.src = KD.srcOf(c.blocks, S.W.blocks); c.override = false;
      KD.rec({ comp: 'Parsed Content', act: 'Áp dụng sửa', field: c.id + ' → ' + changes.map(function (x) { return x.b.sec; }).join(', '), old: changes.map(function (x) { return KD.blockText(x.b); }).join('\n\n'), nw: changes.map(function (x) { return KD.blockText(x.nb); }).join('\n\n'), sum: 'Áp dụng sửa từ ' + c.id + ' vào nội dung parse', ver: KD.nextVer(S.docVer) + ' (nháp)', st: 'Draft' });
      KD.rerender(); KD.toast('Đã sửa nội dung parse theo ' + c.id + ' (chưa lưu).');
    });
  }
  KD.pane('chunks', render);
  KD.goChunk = function (id) { KD.go('chunks', function () { CK.sel = id; CK.q = ''; var q = $('[data-ck-q]'); if (q) q.value = ''; selectChunk(id, 'right-open'); }); };
})();
