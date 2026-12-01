/* Review page metadata-types.html: the 7 metadata data types, one frame each.
   Each frame puts (A) the "Thêm trường metadata" form with that type selected (ECP_MF, the same form as Metadata Management)
   beside (B) how a value is assigned on Chỉnh sửa Knowledge Base or Document Detail › Metadata (ECP_MI, the same controls).
   Fields come from the shared catalog (ECP_META); the controls are live, the form footer is for review only. */
(function () {
  var M = window.ECP_META, MI = window.ECP_MI, main = document.getElementById('main');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var X = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var TRASH = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
  var n = 0;
  function uid() { return 'mt' + (++n); }

  /* A · the add-field form, inline */
  function modal(key) {
    var f = M.get(key), v = { label: f.label, key: f.key, type: f.type, opts: (f.opts || []).slice(), multi: f.multi, unit: f.unit, hint: f.hint }, p = uid() + '-';
    return '<div class="mt-col"><p class="mt-step">A · Modal "Thêm trường metadata"</p>' +
      '<div class="q-dialog kf-dlg mm-dlg mt-dlg" role="group" aria-labelledby="' + p + 't" data-mt-form="' + key + '" data-idp="' + p + '">' +
      '<div class="kf-head"><h2 id="' + p + 't">Thêm trường metadata</h2><button class="icon-btn" type="button" aria-label="Đóng" disabled>' + X + '</button></div>' +
      '<div class="kf-body">' + ECP_MF.html(v, { idp: p }) + '</div>' +
      '<div class="qd-foot kf-foot"><button class="btn btn-secondary" type="button" data-mt-noop>Hủy</button><button class="btn btn-primary" type="button" data-mt-noop>Thêm</button></div></div></div>';
  }
  /* B · KB: Chỉnh sửa Knowledge Base › Metadata của KB (rows of key + value) */
  function kbRow(key, val, note) {
    var f = M.get(key), id = uid();
    return '<tr data-mt-row data-key="' + key + '" data-val="' + esc(val) + '"><td><label class="sr-only" for="' + id + 'k">Trường</label><select id="' + id + 'k" class="input input-sm"><option>' + esc(f.label) + '</option></select></td>' +
      '<td><label class="sr-only" for="' + id + '">Giá trị</label>' + MI.control(f, val, id) + (note ? '<span class="mt-note">' + note + '</span>' : '') + '</td>' +
      '<td class="kf-mdel"><button class="icon-btn" type="button" aria-label="Xóa dòng metadata ' + esc(f.label) + '" title="Xóa">' + TRASH + '</button></td></tr>';
  }
  function kbCard(rows) {
    return '<section class="card mt-ctx"><p class="mt-ctxhead">Knowledge Base › Chỉnh sửa › <b>Metadata của KB</b></p>' +
      '<table class="table kf-meta"><caption class="sr-only">Metadata của KB</caption><thead><tr><th scope="col">Trường</th><th scope="col">Giá trị</th><th scope="col"><span class="sr-only">Xóa</span></th></tr></thead><tbody>' + rows + '</tbody></table></section>';
  }
  /* B · Document Detail › Metadata: a row being edited, or a read row (own value / inherited from the KB) */
  function docEdit(key, val, note) {
    var f = M.get(key), id = uid();
    return '<div class="kd-mrow is-editing" data-mt-row data-key="' + key + '"><div class="kd-mlbl"><label for="' + id + '">' + esc(f.label) + '</label> <span class="kd-mtag" title="' + esc(f.hint) + '">Tùy chỉnh</span></div>' +
      '<div class="kd-mval">' + MI.control(f, val, id) + (note ? '<span class="mt-note">' + note + '</span>' : '') + '</div>' +
      '<div class="kd-macts"><button class="btn btn-ghost btn-sm" type="button">Hủy</button><button class="btn btn-primary btn-sm" type="button" data-mt-save>Lưu</button></div></div>';
  }
  function docRead(key, val, inh) {
    var f = M.get(key);
    return '<div class="kd-mrow' + (inh ? ' is-inh' : '') + '"><div class="kd-mlbl">' + esc(f.label) + ' ' + (inh ? '<span class="kd-mtag kd-inh" title="Giá trị lấy từ metadata của Knowledge Base">Kế thừa từ KB</span>' : '<span class="kd-mtag">Tùy chỉnh</span>') + '</div>' +
      '<div class="kd-mval">' + MI.fmt(f, val) + '</div><div class="kd-macts">' + (inh ? '<a class="btn btn-ghost btn-sm" href="kb-workspace.html?kb=credit-corp&amp;tab=overview">Sửa ở KB</a>' : '') + '</div></div>';
  }
  function docCard(rows) {
    return '<section class="card kd-mdcard mt-ctx"><p class="mt-ctxhead">Document Detail › Quy định cấp tín dụng đối với KHDN › <b>Metadata</b></p><div class="kd-mlist mt-one">' + rows + '</div></section>';
  }
  function assign(where, html) { return '<div class="mt-col"><p class="mt-step">B · Gán metadata · ' + where + '</p>' + html + '</div>'; }
  function pair(key, b) { return '<div class="mt-pair">' + modal(key) + b + '</div>'; }

  var FRAMES = [
    { id: 'string', t: 'Văn bản', d: 'Ô nhập văn bản. Giá trị được giữ nguyên như đã nhập, kể cả số 0 ở đầu.',
      body: function () { return pair('ma_sp_noi_bo', assign('Document Detail', docCard(docEdit('ma_sp_noi_bo', '00125', 'Lưu đúng "00125", không bị đổi thành 125.')))); } },
    { id: 'integer', t: 'Số nguyên', d: 'Ô nhập số. Nhập số có phần thập phân thì báo lỗi ngay dưới ô.',
      body: function () { return pair('so_ngay_xu_ly', assign('Knowledge Base', kbCard(kbRow('so_ngay_xu_ly', '5', 'Hợp lệ.') + kbRow('so_ngay_xu_ly', '5.5', 'Trạng thái lỗi khi nhập 5.5.')))); } },
    { id: 'decimal', t: 'Số thập phân', d: 'Ô nhập số có phần thập phân, theo dấu thập phân của ngôn ngữ. Đơn vị (tùy chọn) hiện cạnh ô.',
      body: function () { return pair('ty_le_tai_tro', assign('Document Detail', docCard(docEdit('ty_le_tai_tro', '85.5', 'Đơn vị % lấy từ cấu hình trường.')))); } },
    { id: 'date', t: 'Ngày', d: 'Ô chọn ngày có icon lịch, hiển thị dd/mm/yyyy. Gõ tay cũng được.',
      body: function () { return pair('ngay_ra_soat', assign('Document Detail', docCard(docEdit('ngay_ra_soat', '2026-12-15', 'Bấm icon lịch để chọn ngày.')))); } },
    { id: 'datetime', t: 'Ngày và giờ', d: 'Chọn ngày và giờ trên lịch, hiển thị dd/mm/yyyy hh:mm.',
      body: function () { return pair('thoi_diem_ap_dung', assign('Knowledge Base', kbCard(kbRow('thoi_diem_ap_dung', '2026-12-01T09:00', 'Bấm icon lịch để chọn ngày và giờ.')))); } },
    { id: 'boolean', t: 'Có / Không', d: 'Hai lựa chọn Có và Không. Để trống là "Chưa gán", khác với "Không". "Bỏ chọn" đưa về Chưa gán.',
      body: function () {
        var f = M.get('yeu_cau_tsbd');
        var states = [['Có', 'Có'], ['Không', 'Không'], ['', 'Chưa gán']].map(function (s) { var id = uid(); return '<div class="mt-state"><span class="mt-statelbl">' + s[1] + '</span>' + MI.control(f, s[0], id) + '</div>'; }).join('');
        return pair('yeu_cau_tsbd', assign('Document Detail', docCard(docRead('yeu_cau_tsbd', 'Có', true)) +
          '<p class="mt-note">Tài liệu chưa có giá trị riêng nên kế thừa "Có" từ KB. Bấm "Sửa ở KB" để đổi, hoặc thêm giá trị riêng cho tài liệu.</p>' +
          '<section class="card mt-ctx"><p class="mt-ctxhead">Ba trạng thái của control</p><div class="mt-states">' + states + '</div></section>'));
      } },
    { id: 'enum', t: 'Danh sách chọn', d: 'Chỉ chọn trong Giá trị hợp lệ. Chọn một: ô chọn. Chọn nhiều: các giá trị đã chọn hiện dạng chip.',
      body: function () {
        return '<h3 class="mt-sub">Chọn một · Mức độ ưu tiên</h3>' + pair('muc_uu_tien', assign('Knowledge Base', kbCard(kbRow('muc_uu_tien', 'Cao')))) +
          '<h3 class="mt-sub">Chọn nhiều · Kênh</h3>' + pair('kenh', assign('Document Detail', docCard(docEdit('kenh', 'App; Web', 'Chọn thêm ở "+ Thêm giá trị", bấm × để bỏ.') + docRead('kenh', 'App; Web'))));
      } }
  ];

  main.innerHTML = '<div class="page-head mm-head"><div><h1 class="page-title">Kiểu dữ liệu metadata</h1>' +
      '<p class="page-subtitle">7 kiểu dữ liệu của <a class="link" href="config-metadata.html">Metadata Management</a>. Mỗi frame đặt modal cấu hình trường cạnh ví dụ gán giá trị ở Knowledge Base hoặc Document Detail. P1 dùng một danh mục chung cho KB và tài liệu.</p></div></div>' +
    '<nav class="mt-toc" aria-label="Các kiểu dữ liệu">' + FRAMES.map(function (fr, i) { return '<a class="chip chip-neutral" href="#t-' + fr.id + '">' + (i + 1) + '. ' + fr.t + '</a>'; }).join('') + '</nav>' +
    FRAMES.map(function (fr, i) {
      return '<section class="mt-frame" id="t-' + fr.id + '" aria-labelledby="h-' + fr.id + '"><header class="mt-fhead"><h2 id="h-' + fr.id + '">' + (i + 1) + '. ' + fr.t + ' <code class="mt-code">' + fr.id + '</code></h2><p class="muted">' + fr.d + '</p></header>' + fr.body() + '</section>';
    }).join('');

  /* live behaviour: the forms react to type changes, values are checked on Lưu, the integer example shows its error at once */
  Array.prototype.forEach.call(main.querySelectorAll('[data-mt-form]'), function (el) { var f = M.get(el.getAttribute('data-mt-form')); ECP_MF.mount(el, { key: f.key }, { idp: el.getAttribute('data-idp') }); });
  Array.prototype.forEach.call(main.querySelectorAll('[data-mt-row]'), function (r) { var w = r.querySelector('[data-mi]'), f = M.get(r.getAttribute('data-key')); MI.showErr(w, MI.check(f, MI.read(w))); });
  main.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mt-save]'); if (!b) return;
    var r = b.closest('[data-mt-row]'), w = r.querySelector('[data-mi]'), f = M.get(r.getAttribute('data-key')), err = MI.check(f, MI.read(w));
    MI.showErr(w, err); if (!err) (window.ECP_toast || function () {})('Giá trị hợp lệ: ' + MI.text(f, MI.read(w)) + ' (mẫu review, không lưu).');
  });
})();
