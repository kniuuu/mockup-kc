/* KB workspace · tab Quality: open knowledge issues (P1 groups), filter by severity / group / text, detail panel with the
   extracted object next to the source evidence, and the fix action for that object.
   Mock only: the issues are fixtures below. Fixes are recorded in this page (no API yet); technical errors such as chunks
   without embeddings are tracked in the Construction tab, not here. */
(function () {
  var GROUPS = {
    extraction: 'Chất lượng trích xuất', resolution: 'Phân giải thực thể', wrongrel: 'Quan hệ sai', ontology: 'Vi phạm ontology',
    duplicate: 'Thực thể trùng', noevidence: 'Thiếu bằng chứng nguồn', conflict: 'Tri thức mâu thuẫn'
  };
  var SEV = { high: ['Cao', 'is-high', 'chip-error'], mid: ['Trung bình', 'is-mid', 'chip-warning'], low: ['Thấp', 'is-low', 'chip-success'] };
  var ST = { open: ['Chưa xử lý', 'chip-error'], review: ['Đang kiểm tra', 'chip-info'], done: ['Đã xử lý', 'chip-success'] };
  var SRCDOC = 'Quy định cấp tín dụng kênh số';
  /* obj: rel = { from, type, to } · ent = { name, type } · dup = { names: [...] } ; ev: source evidence ([] = none) */
  var ISSUES = [
    { id: 'REL-016', g: 'wrongrel', sev: 'high', st: 'open', t: 'Đảo nghĩa điều kiện tài sản bảo đảm của khoản vay số',
      obj: { k: 'rel', from: 'Khoản vay số', type: 'YÊU CẦU', to: 'Tài sản bảo đảm' },
      ev: [{ doc: SRCDOC, loc: 'Điều 4, trang 6', q: 'Khoản vay qua kênh số không yêu cầu tài sản bảo đảm.' }],
      note: 'Quan hệ đang hiển thị ngược với điều kiện trong tài liệu.' },
    { id: 'ENT-024', g: 'noevidence', sev: 'high', st: 'open', t: 'Hạn mức tối đa 500 triệu đồng không có đoạn trích nguồn',
      obj: { k: 'ent', name: 'Hạn mức tối đa 500 triệu đồng', type: 'Chỉ tiêu tài chính' }, ev: [],
      note: 'Entity được tạo khi enrichment nhưng không gắn với chunk nào. Cần bổ sung nguồn hoặc gỡ entity.' },
    { id: 'ENT-031', g: 'resolution', sev: 'high', st: 'open', t: 'Gán nhầm khoản vay số vào khoản vay tại quầy',
      obj: { k: 'ent', name: 'Khoản vay tại quầy', type: 'Sản phẩm tín dụng', mention: 'khoản vay qua ứng dụng MSB mBank' },
      ev: [{ doc: SRCDOC, loc: 'Điều 2, trang 2', q: 'Khoản vay qua ứng dụng MSB mBank được giải ngân tự động vào tài khoản thanh toán của khách hàng.' }],
      note: 'Cụm từ trong tài liệu nói về kênh số nhưng được gắn vào entity của kênh quầy.' },
    { id: 'ENT-011', g: 'duplicate', sev: 'mid', st: 'open', t: '"Khách hàng cá nhân" và "KHCN" được tạo thành hai thực thể',
      obj: { k: 'dup', names: ['Khách hàng cá nhân', 'KHCN'], type: 'Phân khúc KH' },
      ev: [{ doc: SRCDOC, loc: 'Điều 1, trang 1', q: 'Đối tượng áp dụng: khách hàng cá nhân (sau đây gọi là KHCN) có tài khoản thanh toán tại MSB.' }],
      note: 'Tài liệu định nghĩa KHCN là tên viết tắt của Khách hàng cá nhân.' },
    { id: 'REL-022', g: 'ontology', sev: 'mid', st: 'review', t: 'Quan hệ PHÊ DUYỆT BỞI trỏ tới văn bản thay vì cấp phê duyệt',
      obj: { k: 'rel', from: 'Khoản vay số', type: 'PHÊ DUYỆT BỞI', to: 'Quyết định 1520/2024/QĐ-TGĐ' },
      ev: [{ doc: SRCDOC, loc: 'Điều 6, trang 8', q: 'Khoản vay trên 100 triệu đồng do Giám đốc Trung tâm phê duyệt theo Quyết định 1520/2024/QĐ-TGĐ.' }],
      note: 'Ontology chỉ cho phép đích của PHÊ DUYỆT BỞI là Cấp phê duyệt; "Quyết định 1520" là Văn bản.' },
    { id: 'ENT-045', g: 'extraction', sev: 'mid', st: 'open', t: 'Lãi suất trích xuất sai do OCR: 1,8%/tháng thành 18%/tháng',
      obj: { k: 'ent', name: 'Lãi suất 18%/tháng', type: 'Chỉ tiêu tài chính' },
      ev: [{ doc: 'Biểu lãi suất vay tiêu dùng kênh số', loc: 'Bảng 1, trang 2', q: 'Lãi suất cho vay áp dụng: 1,8%/tháng, tính trên dư nợ giảm dần.' }],
      note: 'Dấu phẩy thập phân bị mất khi OCR bản scan.' },
    { id: 'REL-030', g: 'conflict', sev: 'mid', st: 'open', t: 'Thời hạn vay tối đa khác nhau giữa hai văn bản (36 và 60 tháng)',
      obj: { k: 'rel', from: 'Khoản vay số', type: 'THỜI HẠN TỐI ĐA', to: '36 tháng' },
      ev: [{ doc: SRCDOC, loc: 'Điều 5, trang 7', q: 'Thời hạn cho vay tối đa 36 tháng.' },
        { doc: 'Quyết định sửa đổi 2025/QĐ-KCDS', loc: 'Điều 1, trang 1', q: 'Sửa đổi thời hạn cho vay tối đa thành 60 tháng kể từ ngày 01/01/2026.' }],
      note: 'Văn bản sửa đổi mới hơn; cần xác nhận giá trị đang hiệu lực.' },
    { id: 'ENT-052', g: 'extraction', sev: 'low', st: 'open', t: 'Tên sản phẩm bị cắt cụt: "Vay tiêu dùng tín"',
      obj: { k: 'ent', name: 'Vay tiêu dùng tín', type: 'Sản phẩm tín dụng' },
      ev: [{ doc: SRCDOC, loc: 'Điều 3, trang 4', q: 'Sản phẩm Vay tiêu dùng tín chấp trên kênh số dành cho KHCN.' }],
      note: 'Trích xuất dừng ở cuối dòng của bản PDF.' },
    { id: 'ENT-058', g: 'duplicate', sev: 'low', st: 'open', t: '"Hội đồng tín dụng" và "Hội Đồng Tín Dụng" chỉ khác viết hoa',
      obj: { k: 'dup', names: ['Hội đồng tín dụng', 'Hội Đồng Tín Dụng'], type: 'Cấp phê duyệt' },
      ev: [{ doc: SRCDOC, loc: 'Điều 6, trang 8', q: 'Khoản vay vượt hạn mức kênh số chuyển Hội Đồng Tín Dụng xem xét.' }],
      note: 'Cùng một cấp phê duyệt, khác cách viết hoa giữa hai văn bản.' }
  ];
  var RELS = ['YÊU CẦU', 'KHÔNG YÊU CẦU', 'ÁP DỤNG CHO', 'PHÊ DUYỆT BỞI', 'THỜI HẠN TỐI ĐA', 'THUỘC'];
  var Q = { sev: '', g: '', q: '', sel: ISSUES[0].id }, W, pane;

  function esc(s) { return W.esc(s); }
  function byId(id) { return ISSUES.filter(function (x) { return x.id === id; })[0]; }
  function open() { return ISSUES.filter(function (x) { return x.st !== 'done'; }); }
  function list() {
    var q = W.norm(Q.q.trim());
    return ISSUES.filter(function (x) { return (!Q.sev || x.sev === Q.sev) && (!Q.g || x.g === Q.g) && (!q || W.norm(x.t + ' ' + x.id + ' ' + GROUPS[x.g]).indexOf(q) !== -1); });
  }
  function sevChip(s) { return '<span class="chip ' + SEV[s][2] + ' qa-sev ' + SEV[s][1] + '"><span class="qa-sev-ico" aria-hidden="true"></span>' + SEV[s][0] + '</span>'; }
  function stChip(s) { return '<span class="chip ' + ST[s][1] + '">' + ST[s][0] + '</span>'; }

  function strip() {
    var o = open(), n = function (s) { return o.filter(function (x) { return x.sev === s; }).length; };
    return '<div class="card qa-strip"><span class="qa-total"><span class="qa-alert" aria-hidden="true">!</span><b class="tnum">' + o.length + '</b> vấn đề đang mở</span>' +
      Object.keys(SEV).map(function (s) { return '<span class="qa-sep" aria-hidden="true"></span><button type="button" class="qa-pill ' + SEV[s][1] + '" data-qa-sev="' + s + '" aria-pressed="' + (Q.sev === s) + '" title="Lọc mức ' + SEV[s][0] + '"><span class="qa-sev-ico" aria-hidden="true"></span><b class="tnum">' + n(s) + '</b> ' + SEV[s][0] + '</button>'; }).join('') + '</div>';
  }
  function table() {
    var l = list();
    return '<section class="card ov-panel qa-list"><div class="ov-phead"><h2>Vấn đề cần xử lý</h2></div>' +
      '<div class="qa-tools"><label class="sr-only" for="qa-g">Nhóm vấn đề</label><select id="qa-g" class="input input-sm" data-qa-g><option value="">Tất cả nhóm</option>' + Object.keys(GROUPS).map(function (g) { return '<option value="' + g + '"' + (Q.g === g ? ' selected' : '') + '>' + GROUPS[g] + '</option>'; }).join('') + '</select>' +
      '<label class="sr-only" for="qa-s">Mức độ</label><select id="qa-s" class="input input-sm" data-qa-s><option value="">Mức độ</option>' + Object.keys(SEV).map(function (s) { return '<option value="' + s + '"' + (Q.sev === s ? ' selected' : '') + '>' + SEV[s][0] + '</option>'; }).join('') + '</select>' +
      '<span class="qa-search"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input class="input input-sm" type="search" placeholder="Tìm vấn đề" aria-label="Tìm vấn đề" data-qa-q value="' + esc(Q.q) + '"></span></div>' +
      (l.length ? '<div class="table-scroll"><table class="table qa-table"><caption class="sr-only">Vấn đề chất lượng tri thức</caption><thead><tr><th scope="col">Vấn đề</th><th scope="col">Đối tượng</th><th scope="col">Mức độ</th><th scope="col">Trạng thái</th></tr></thead><tbody>' +
        l.map(function (x) {
          return '<tr data-qa-row="' + x.id + '" tabindex="0" aria-selected="' + (Q.sel === x.id) + '"' + (Q.sel === x.id ? ' class="is-sel"' : '') + '><td><span class="qa-t">' + esc(x.t) + '</span><span class="qa-g muted">' + GROUPS[x.g] + '</span></td><td class="mono nowrap">' + x.id + '</td><td>' + sevChip(x.sev) + '</td><td>' + stChip(x.st) + '</td></tr>';
        }).join('') + '</tbody></table></div>'
        : '<div class="qa-empty"><b>Không có vấn đề phù hợp</b><span class="muted">Thử bỏ bộ lọc hoặc từ khóa.</span><button class="btn btn-ghost btn-sm" type="button" data-qa-clear>Xóa lọc</button></div>') +
      '<div class="qa-foot"><span>Hiển thị ' + l.length + '/' + ISSUES.length + ' vấn đề</span><span class="muted">Lỗi kỹ thuật (chunk chưa embedding, job lỗi) theo dõi ở <a class="link" href="kb-workspace.html?kb=' + W.kb.id + '&amp;tab=construction">Construction</a></span></div></section>';
  }
  function objHtml(o) {
    if (o.k === 'rel') return '<div class="qa-rel"><span class="qa-node">' + esc(o.from) + '</span><span class="qa-edge"><span>' + esc(o.type) + '</span></span><span class="qa-node">' + esc(o.to) + '</span></div>';
    if (o.k === 'dup') return '<div class="qa-dup">' + o.names.map(function (n) { return '<span class="qa-node">' + esc(n) + '</span>'; }).join('<span class="muted">=</span>') + '<span class="muted text-sm">' + esc(o.type) + '</span></div>';
    return '<div class="qa-ent"><span class="qa-node">' + esc(o.name) + '</span><span class="muted text-sm">' + esc(o.type) + '</span></div>' + (o.mention ? '<p class="text-sm qa-mention">Cụm từ trong tài liệu: “' + esc(o.mention) + '”</p>' : '');
  }
  var OBJLBL = { rel: 'Quan hệ đã trích xuất', ent: 'Thực thể đã trích xuất', dup: 'Các thực thể trùng' };
  var FIX = { rel: 'Hiệu chỉnh quan hệ', ent: 'Hiệu chỉnh thực thể', dup: 'Gộp thực thể' };
  function detail() {
    var x = byId(Q.sel);
    if (!x) return '<section class="card ov-panel qa-det"><div class="ov-phead"><h2>Chi tiết vấn đề</h2></div><p class="muted qa-pad">Chọn một vấn đề trong danh sách để xem chi tiết.</p></section>';
    return '<section class="card ov-panel qa-det" aria-live="polite"><div class="ov-phead"><h2>Chi tiết vấn đề</h2></div><div class="qa-pad">' +
      '<div class="qa-dhead"><h3>' + esc(x.t) + '</h3><span class="qa-dchips">' + sevChip(x.sev) + '<span class="chip chip-neutral mono">' + x.id + '</span></span></div>' +
      '<p class="qa-meta muted text-sm">' + GROUPS[x.g] + ' · ' + stChip(x.st) + '</p>' +
      '<h4>' + OBJLBL[x.obj.k] + '</h4>' + objHtml(x.obj) +
      '<h4>' + (x.ev.length > 1 ? 'Bằng chứng nguồn (' + x.ev.length + ')' : 'Bằng chứng nguồn') + '</h4>' +
      (x.ev.length ? x.ev.map(function (e) { return '<div class="qa-ev"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/></svg><div><div>' + esc(e.doc) + ' · ' + esc(e.loc) + '</div><q>' + esc(e.q) + '</q></div></div>'; }).join('')
        : '<div class="qa-ev is-none"><b>Chưa có bằng chứng nguồn</b><span class="muted text-sm">Không có đoạn trích nào trong tài liệu của KB hỗ trợ đối tượng này.</span></div>') +
      (x.note ? '<h4>Ghi chú</h4><p class="qa-note">' + esc(x.note) + '</p>' : '') +
      (x.fixed ? '<p class="qa-fixed">Đã hiệu chỉnh: ' + esc(x.fixed) + '</p>' : '') +
      '<div class="qa-acts"><a class="btn btn-secondary' + (x.ev.length ? '' : ' is-disabled') + '" ' + (x.ev.length ? 'href="kb-document.html?kb=' + W.kb.id + '&amp;doc=d1" data-qa-src' : 'aria-disabled="true" title="Chưa có bằng chứng nguồn"') + '><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></svg>Mở tài liệu nguồn</a>' +
        (x.st === 'done' ? '' : '<button class="btn btn-primary" type="button" data-qa-fix>' + FIX[x.obj.k] + '</button>') + '</div></div></section>';
  }
  function render(keepFocus) {
    var a = document.activeElement, key = a && (a.getAttribute('data-qa-q') !== null ? '[data-qa-q]' : a.getAttribute('data-qa-row') ? '[data-qa-row="' + a.getAttribute('data-qa-row') + '"]' : null);
    pane.innerHTML = strip() + '<div class="qa-grid">' + table() + detail() + '</div>';
    if (keepFocus && key) { var el = pane.querySelector(key); if (el) { el.focus(); if (el.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length); } }
  }

  /* fix dialog (mock: the change is kept in this page only; no API yet) */
  function fixDialog(x) {
    var d = document.createElement('dialog'), o = x.obj, body;
    d.className = 'q-dialog qa-dlg'; d.setAttribute('aria-labelledby', 'qa-dt');
    if (o.k === 'rel') body = '<div class="field"><label for="qf-f">Entity nguồn</label><input id="qf-f" class="input" value="' + esc(o.from) + '"></div>' +
      '<div class="field"><label for="qf-r">Loại quan hệ</label><select id="qf-r" class="input">' + RELS.map(function (r) { return '<option' + (r === o.type ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="qf-t">Entity đích</label><input id="qf-t" class="input" value="' + esc(o.to) + '"></div>';
    else if (o.k === 'dup') body = '<fieldset class="field"><legend class="field-label">Giữ tên</legend>' + o.names.map(function (n, i) { return '<label class="check"><input type="radio" name="qf-k" value="' + esc(n) + '"' + (i ? '' : ' checked') + '> ' + esc(n) + '</label>'; }).join('') + '</fieldset><p class="muted text-sm">Tên còn lại được giữ làm tên gọi khác (alias); quan hệ của cả hai được chuyển về thực thể giữ lại.</p>';
    else body = '<div class="field"><label for="qf-n">Tên thực thể</label><input id="qf-n" class="input" value="' + esc(o.name) + '"></div><div class="field"><label for="qf-y">Loại</label><input id="qf-y" class="input" value="' + esc(o.type) + '"></div>';
    d.innerHTML = '<h2 id="qa-dt">' + FIX[o.k] + ' · <span class="mono">' + x.id + '</span></h2>' + (x.ev[0] ? '<div class="qa-ev"><div><div class="muted text-sm">' + esc(x.ev[0].doc) + ' · ' + esc(x.ev[0].loc) + '</div><q>' + esc(x.ev[0].q) + '</q></div></div>' : '') + body +
      '<p class="field-err" data-qf-err hidden></p><div class="qd-foot"><button class="btn btn-secondary" type="button" data-qf-cancel>Hủy</button><button class="btn btn-primary" type="button" data-qf-ok>Lưu hiệu chỉnh</button></div>';
    document.body.appendChild(d); d.showModal();
    d.addEventListener('close', function () { d.remove(); });
    d.querySelector('[data-qf-cancel]').onclick = function () { d.close(); };
    d.querySelector('[data-qf-ok]').onclick = function () {
      var v = function (s) { return d.querySelector(s).value.trim(); }, msg;
      if (o.k === 'rel') { if (!v('#qf-f') || !v('#qf-t')) return err('Nhập đủ entity nguồn và đích.'); o.from = v('#qf-f'); o.type = v('#qf-r'); o.to = v('#qf-t'); msg = o.from + ' — ' + o.type + ' → ' + o.to; }
      else if (o.k === 'dup') { var k = d.querySelector('input[name="qf-k"]:checked').value; msg = 'giữ "' + k + '", ' + o.names.filter(function (n) { return n !== k; }).map(function (n) { return '"' + n + '"'; }).join(', ') + ' thành alias'; o.names = [k]; }
      else { if (!v('#qf-n')) return err('Tên thực thể không được để trống.'); o.name = v('#qf-n'); o.type = v('#qf-y'); msg = o.name + ' (' + o.type + ')'; }
      x.st = 'done'; x.fixed = msg; d.close(); render();
      W.toast('Đã ghi nhận hiệu chỉnh ' + x.id + '. Bản mẫu chưa có API: thay đổi chỉ lưu trên trang này.');
      function err(m) { var e = d.querySelector('[data-qf-err]'); e.textContent = m; e.hidden = false; }
    };
  }

  window.KBWS.quality = function (p) {
    W = window.KBWS; pane = p; render();
    pane.addEventListener('click', function (e) {
      var b;
      if ((b = e.target.closest('[data-qa-sev]'))) { var s = b.getAttribute('data-qa-sev'); Q.sev = Q.sev === s ? '' : s; return render(); }
      if (e.target.closest('[data-qa-clear]')) { Q.sev = Q.g = Q.q = ''; return render(); }
      if (e.target.closest('[data-qa-fix]')) return fixDialog(byId(Q.sel));
      if ((b = e.target.closest('[aria-disabled="true"]'))) { e.preventDefault(); return; }
      if ((b = e.target.closest('[data-qa-row]'))) { Q.sel = b.getAttribute('data-qa-row'); render(true); }
    });
    pane.addEventListener('keydown', function (e) { var r = e.target.closest('[data-qa-row]'); if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); Q.sel = r.getAttribute('data-qa-row'); render(true); } });
    pane.addEventListener('change', function (e) { if (e.target.matches('[data-qa-g]')) { Q.g = e.target.value; render(); } if (e.target.matches('[data-qa-s]')) { Q.sev = e.target.value; render(); } });
    pane.addEventListener('input', function (e) { if (e.target.matches('[data-qa-q]')) { Q.q = e.target.value; render(true); } });
  };
})();
