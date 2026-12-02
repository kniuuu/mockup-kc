/* KB workspace (v3) · upload to Sources, then the Construction run of that upload.
   Tải tài liệu lên (header or Sources) opens a dialog: pick files (mock: a sample folder), see the KB metadata the documents
   inherit, add document-level metadata. Upload starts one Construction run (Parsing → … → Search indexing) shown on top of the
   Construction tab. When it finishes: a new KB becomes ready (its Candidate Graph, chunks and issues appear); an existing KB
   gets the new documents checked against the documents it already has (Quality › AI Issues › Trùng lặp và thay thế tài liệu).
   Mock: the run is kept in localStorage ecp-v3-up-<kb> and advances with the clock (about 2 s per step, "Chạy nhanh" ends it). */
(function () {
  var W, KB = window.ECP_KB, KEY;
  var STEPS = [
    ['Parsing', 'Đọc tài liệu gốc, OCR trang scan'], ['Content processing', 'Làm sạch, nhận diện cấu trúc heading / đoạn / bảng'],
    ['Chunking', 'Chia chunk theo cấu trúc văn bản'], ['Embedding', 'Sinh vector cho từng chunk'],
    ['Knowledge extraction', 'Trích xuất entity và relationship theo ontology'], ['Entity resolution', 'Gộp entity trùng, liên kết entity đã có'],
    ['Graph construction', 'Dựng Candidate Graph (lexical + semantic)'], ['Search indexing', 'Index hybrid search (BM25 + vector)']
  ];
  var STEP_MS = 2000;
  var NEWKB_FILES = ['Quy định cấp tín dụng đối với KHDN.pdf', 'Hướng dẫn thẩm định hồ sơ vay vốn lưu động.docx', 'Quy trình phê duyệt tín dụng cấp Hội đồng.pdf',
    'Đào tạo - Sản phẩm tín dụng SME 2024.pptx', 'Biên bản họp HĐTD 09-2024 (scan).png', 'Mẫu tờ trình đề xuất hạn mức.docx', 'Thông tư 39-2016-TT-NHNN.pdf', 'Phụ lục 02 - DN mới thành lập.pdf'];
  var MORE_FILES = ['Quy định cấp tín dụng đối với KHDN (sửa đổi 2026).pdf', 'Chinh_sach_KHDN_lon_final.pdf'];

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function store(r) { try { if (r) localStorage.setItem(KEY, JSON.stringify(r)); else localStorage.removeItem(KEY); } catch (e) {} }
  function fresh() { return KB.isEmpty(W.kb); }

  function upload() {
    /* a KB created here: documents and their metadata (Metadata Definition) are uploaded without the wizard, any time */
    if (W.kb.created && window.KBSetup) return KBSetup.upload();
    var files = fresh() ? NEWKB_FILES : MORE_FILES, meta = W.kb.meta || [], d = document.createElement('dialog'), extra = [];
    d.className = 'q-dialog up-dlg'; d.setAttribute('aria-labelledby', 'up-t'); d.setAttribute('data-i18n-skip', '');
    d.innerHTML = '<div class="kf-head"><h2 id="up-t">Tải tài liệu lên · ' + W.esc(W.kb.name) + '</h2><button class="icon-btn" type="button" data-x aria-label="Đóng">✕</button></div>' +
      '<div class="up-body">' +
      '<div class="up-drop"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg><b>Kéo thả tệp vào đây</b><span class="muted text-sm">PDF, Word, PowerPoint, Excel, ảnh scan · tối đa 200 MB mỗi tệp</span><button type="button" class="btn btn-secondary btn-sm" data-pick>Chọn tệp</button></div>' +
      '<h3 class="up-h">Tệp đã chọn <span class="muted text-sm">(bản mẫu: ' + (fresh() ? 'bộ tài liệu tín dụng doanh nghiệp' : 'tài liệu mới cập nhật') + ')</span></h3>' +
      '<ul class="up-files">' + files.map(function (f, i) { return '<li><label class="check"><input type="checkbox" data-f="' + i + '" checked> <span>' + W.esc(f) + '</span></label><span class="muted text-xs tnum">' + (1.2 + i * 0.7).toFixed(1) + ' MB</span></li>'; }).join('') + '</ul>' +
      '<h3 class="up-h">Metadata</h3><p class="muted text-sm">Tài liệu kế thừa metadata của Knowledge Base; thêm metadata riêng cho lần tải này nếu cần.</p>' +
      '<div class="up-inherit">' + (meta.length ? meta.map(function (r) { return '<span class="chip chip-neutral">' + W.esc(r[0]) + ': ' + W.esc(String(r[1])) + '</span>'; }).join('') : '<span class="muted text-sm">KB chưa có metadata.</span>') + '</div>' +
      '<div data-extra></div><button type="button" class="btn btn-ghost btn-sm" data-addm>+ Metadata riêng cho tài liệu</button>' +
      '</div><div class="qd-foot"><button class="btn btn-secondary" type="button" data-x>Hủy</button><button class="btn btn-primary" type="button" data-ok></button></div>';
    document.body.appendChild(d);
    var ok = d.querySelector('[data-ok]');
    function count() { var n = d.querySelectorAll('[data-f]:checked').length; ok.textContent = 'Tải lên ' + n + ' tài liệu'; ok.disabled = !n; return n; }
    function rows() {
      d.querySelector('[data-extra]').innerHTML = extra.map(function (r, i) { return '<div class="up-mrow"><input class="input input-sm" placeholder="Trường" value="' + W.esc(r[0]) + '" data-mk="' + i + '"><input class="input input-sm" placeholder="Giá trị" value="' + W.esc(r[1]) + '" data-mv="' + i + '"><button type="button" class="icon-btn is-sm" data-mdel="' + i + '" aria-label="Xóa">✕</button></div>'; }).join('');
    }
    d.addEventListener('input', function (e) { var t = e.target; if (t.hasAttribute('data-mk')) extra[+t.getAttribute('data-mk')][0] = t.value; if (t.hasAttribute('data-mv')) extra[+t.getAttribute('data-mv')][1] = t.value; });
    d.addEventListener('change', count);
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-x')) return d.close();
      if (b.hasAttribute('data-pick')) return W.toast('Bản mẫu: đã chọn sẵn tệp trong thư mục mẫu.');
      if (b.hasAttribute('data-addm')) { extra.push(['', '']); rows(); d.querySelector('[data-mk="' + (extra.length - 1) + '"]').focus(); return; }
      if (b.hasAttribute('data-mdel')) { extra.splice(+b.getAttribute('data-mdel'), 1); rows(); return; }
      if (b.hasAttribute('data-ok')) {
        var picked = Array.prototype.map.call(d.querySelectorAll('[data-f]:checked'), function (c) { return files[+c.getAttribute('data-f')]; });
        /* v3: uploading does not start processing; the Owner runs Construction from its tab */
        var run = { pending: true, at: new Date().toISOString().slice(0, 16), files: picked, fresh: fresh(), meta: extra.filter(function (r) { return r[0] && r[1]; }), id: 'TJ-' + (4900 + Math.floor(Math.random() * 90)) };
        store(run); d.close(); runBox();
        W.toast('Đã tải lên ' + picked.length + ' tài liệu. Mở tab Construction và bấm Chạy Construction khi sẵn sàng.');
      }
    });
    count(); d.showModal();
  }

  /* ---------- Construction: the run of the last upload ---------- */
  var timer = null;
  function finish(run) {
    run.done = true; store(run);
    if (W.kb.created && window.KBSetup) KBSetup.markBuilt(W.kb.id);
    if (run.fresh) {
      var o = W.kb.ontology === 'global' ? 'tin-dung-dn' : W.kb.ontology;
      KB.save(W.kb.id, { ready: true, proc: null, ontology: o, docsN: run.files.length });
      try { localStorage.removeItem('ecp-kb-graph-' + W.kb.id); } catch (e) {}
      KB.addLog(W.kb.id, { k: 'doc', t: 'Xử lý xong ' + run.files.length + ' tài liệu', d: 'Construction ' + run.id + ': Candidate Graph, chunk và index đã sẵn sàng để kiểm tra ở Quality' });
    }
  }
  function runBox() {
    var box = document.querySelector('[data-up-run]'), run = load(); if (!box) return;
    /* a KB created here: Construction checks its prerequisites (valid ontology, at least one document) before it runs */
    if (W.kb.created && window.KBSetup && !(run && !run.pending && !run.done)) { var inf = KBSetup.docInfo(W.kb.id); if (!run || !run.done || run.closed || (inf && inf.fresh.length)) return prereq(box, inf); }
    if (run && run.pending) return pending(box, run.files, 'Sources');
    if (!run || run.closed) { box.innerHTML = ''; return; }
    var i = run.done ? STEPS.length : Math.min(STEPS.length, Math.floor((Date.now() - run.t0) / STEP_MS));
    if (i >= STEPS.length && !run.done) { finish(run); W.toast(run.fresh ? 'Construction hoàn tất: Candidate Graph đã sẵn sàng ở Quality.' : 'Construction hoàn tất: phát hiện tài liệu trùng lặp / thay thế, xem ở Quality › AI Issues.'); }
    var q = encodeURIComponent(W.kb.id), pct = Math.round(i / STEPS.length * 100);
    box.innerHTML = '<section class="card up-run' + (run.done ? ' is-done' : '') + '"><div class="up-rhead"><div><b>' + (run.done ? 'Đã xử lý xong ' : 'Đang xử lý ') + run.files.length + ' tài liệu tải lên</b>' +
      '<span class="muted text-sm"> · ' + run.id + ' · ' + W.date(run.at) + (run.meta.length ? ' · metadata riêng: ' + run.meta.map(function (r) { return W.esc(r[0] + ' = ' + r[1]); }).join(', ') : '') + '</span></div><span class="grow"></span>' +
      (run.done ? '<span class="chip chip-success">Hoàn tất</span>' : '<span class="chip chip-info">Đang chạy · ' + pct + '%</span><button type="button" class="btn btn-ghost btn-sm" data-up-fast>Chạy nhanh</button>') +
      '<button type="button" class="icon-btn is-sm" data-up-close aria-label="Ẩn">✕</button></div>' +
      '<ol class="up-steps">' + STEPS.map(function (s, k) { return '<li class="' + (k < i ? 'is-done' : k === i ? 'is-now' : '') + '"><span class="up-dot" aria-hidden="true">' + (k < i ? '✓' : k + 1) + '</span><b>' + s[0] + '</b><span class="muted text-xs">' + s[1] + '</span></li>'; }).join('') + '</ol>' +
      (run.done ? '<div class="up-next"><span>' + (run.fresh ? 'Construction đã tạo Candidate Graph, chunk và các vấn đề chất lượng. Kiểm tra và hiệu chỉnh ở Quality rồi Publish Candidate Graph.' : 'Tài liệu mới được so với tài liệu hiện có của KB: có 1 nghi vấn thay thế và 1 tài liệu trùng lặp cần bạn quyết định.') + '</span>' +
        '<a class="btn btn-primary btn-sm" href="kb-workspace.html?kb=' + q + '&amp;tab=quality&amp;qv=' + (run.fresh ? 'graph' : 'issues&amp;qg=docdup') + '">' + (run.fresh ? 'Mở Quality › Candidate Graph' : 'Mở Quality › AI Issues') + '</a></div>' : '') + '</section>';
    clearTimeout(timer); if (!run.done) timer = setTimeout(runBox, 500);
  }

  /* documents uploaded but not processed yet: the Owner starts Construction by hand */
  function pending(box, names, from) {
    box.innerHTML = '<section class="card up-run up-pend"><div class="up-rhead"><div><b>' + names.length + ' tài liệu chờ xử lý</b><span class="muted text-sm"> · tải lên ở ' + from + ' · chưa chạy Construction</span></div><span class="grow"></span><button type="button" class="btn btn-primary btn-sm" data-up-start>Chạy Construction</button></div>' +
      '<ul class="up-plist">' + names.map(function (n) { return '<li>' + W.esc(n) + '</li>'; }).join('') + '</ul>' +
      '<p class="muted text-sm">Construction chạy ' + STEPS.length + ' bước: ' + STEPS.map(function (s) { return s[0]; }).join(' → ') + '. Kết quả (Candidate Graph, chunk, AI Issues) hiện ở Quality.</p></section>';
  }
  function prereq(box, inf) {
    var q = 'kb-workspace.html?kb=' + encodeURIComponent(W.kb.id), docs = inf ? inf.docs : [], nw = inf ? inf.fresh : [];
    var line = function (ok, t, d, href, a) { return '<li class="' + (ok ? 'is-ok' : 'is-no') + '"><span class="up-ck" aria-hidden="true">' + (ok ? '✓' : '✕') + '</span><span class="grow"><b>' + t + '</b><span class="muted text-sm">' + d + '</span></span>' + (ok ? '' : '<a class="btn btn-secondary btn-sm" href="' + href + '">' + a + '</a>') + '</li>'; };
    box.innerHTML = '<section class="card up-run up-pend"><div class="up-rhead"><div><b>' + (nw.length ? nw.length + ' tài liệu chờ xử lý' : 'Chạy Construction') + '</b><span class="muted text-sm"> · Construction chỉ chạy khi bạn bấm, không tự chạy sau khi tải tài liệu</span></div><span class="grow"></span><button type="button" class="btn btn-primary btn-sm" data-up-start>Chạy Construction</button></div>' +
      '<p class="up-err" role="alert" data-up-err hidden></p>' +
      '<ul class="up-pre" aria-label="Điều kiện chạy Construction">' +
        line(inf && inf.ontOk, 'Ontology hợp lệ', inf && inf.ontOk ? 'Construction trích xuất entity và relationship theo ontology của KB.' : W.esc(inf ? inf.ontErr : 'KB chưa có ontology.'), q + '&tab=ontology', 'Mở Ontology') +
        line(docs.length > 0, 'Có ít nhất một tài liệu', docs.length ? docs.length + ' tài liệu trong Sources' + (nw.length ? ', ' + nw.length + ' chưa xử lý' : ', tất cả đã xử lý') : 'KB chưa có tài liệu nguồn.', q + '&tab=sources', 'Tải tài liệu lên') +
        (inf && inf.miss ? '<li class="is-warn"><span class="up-ck" aria-hidden="true">!</span><span class="grow"><b>' + inf.miss + ' tài liệu thiếu metadata bắt buộc</b><span class="muted text-sm">Không chặn Construction; nên gán đủ để tìm kiếm và lọc theo metadata chính xác.</span></span><a class="btn btn-ghost btn-sm" href="' + q + '&amp;tab=sources">Gán metadata</a></li>' : '') +
      '</ul>' + (nw.length ? '<ul class="up-plist">' + nw.map(function (x) { return '<li>' + W.esc(x.name) + '</li>'; }).join('') + '</ul>' : '') +
      '<p class="muted text-sm">Construction chạy ' + STEPS.length + ' bước: ' + STEPS.map(function (s) { return s[0]; }).join(' → ') + '. Kết quả (Candidate Graph, chunk, AI Issues) hiện ở Quality.</p></section>';
  }
  function start() {
    var run = load(), now = new Date().toISOString().slice(0, 16);
    if (W.kb.created && window.KBSetup) {
      var inf = KBSetup.docInfo(W.kb.id), errs = [];
      if (!inf || !inf.ontOk) errs.push('Ontology chưa hợp lệ: ' + (inf ? inf.ontErr : 'KB chưa có ontology.') + ' Hoàn tất ở tab Ontology.');
      if (!inf || !inf.docs.length) errs.push('KB chưa có tài liệu. Tải ít nhất một tài liệu lên ở Sources.');
      else if (!inf.fresh.length) errs.push('Tất cả tài liệu đã được xử lý. Tải thêm tài liệu để chạy Construction lần nữa.');
      if (errs.length) { var e = document.querySelector('[data-up-err]'); e.innerHTML = '<b>Chưa thể chạy Construction.</b> ' + errs.map(W.esc).join(' '); e.hidden = false; return; }
      run = { at: now, files: inf.fresh.map(function (x) { return x.name; }), fresh: fresh(), meta: [], id: 'TJ-' + (4900 + Math.floor(Math.random() * 90)) };
    }
    else if (!run || run.done) { var su = KBSetup.state(W.kb.id); run = { at: now, files: su.docs.map(function (x) { return x.name; }), fresh: true, meta: [], id: 'TJ-' + (4900 + Math.floor(Math.random() * 90)) }; }
    run.pending = false; run.t0 = Date.now(); run.at = now; store(run);
    if (run.fresh) KB.save(W.kb.id, { proc: { at: run.at, n: run.files.length } });
    runBox();
  }

  window.KBWS.upload = function () { W = window.KBWS; KEY = 'ecp-v3-up-' + W.kb.id; upload(); };
  document.addEventListener('DOMContentLoaded', function () {
    W = window.KBWS; KEY = 'ecp-v3-up-' + W.kb.id;
    if (new URLSearchParams(location.search).get('mock') === 'reset') store(null);
    var box = document.querySelector('[data-up-run]'); if (!box) return;
    box.addEventListener('click', function (e) {
      if (e.target.closest('[data-up-start]')) return start();
      var run = load(); if (!run) return;
      if (e.target.closest('[data-up-fast]')) { run.t0 = Date.now() - STEPS.length * STEP_MS; store(run); runBox(); }
      if (e.target.closest('[data-up-close]')) { run.closed = true; if (!run.done) { run.t0 = Date.now() - STEPS.length * STEP_MS; store(run); runBox(); run = load(); run.closed = true; } store(run); runBox(); }
    });
    if (W.tab === 'construction') runBox();
    /* the run keeps going while the user is on another tab: finish it there too */
    else { var run = load(); if (run && !run.done && Date.now() - run.t0 >= STEPS.length * STEP_MS) { finish(run); if (run.fresh) location.reload(); } }
  });
})();
