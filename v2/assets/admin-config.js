/* System administration · Cấu hình chung (admin-config.html), System Admin only.
   Platform-wide defaults grouped in sections (left index). Changes are kept as a draft on the page until "Lưu thay đổi";
   leaving with unsaved changes asks first. Each save is recorded in "Lịch sử thay đổi".
   Model providers, storage and PII stay in Cài đặt (linked from here). Mock: kept in this browser (ecp-sysconfig-v1). */
(function () {
  var P = window.ECP_KB;
  var qs = new URLSearchParams(location.search);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var lang = function () { return document.documentElement.lang || 'vi'; };
  var fmtDT = function (iso) { var d = new Date(iso); return new Intl.DateTimeFormat(lang(), { day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(d).filter(function (x) { return x.type !== 'literal'; }).map(function (x) { return x.value; }).join('/') + ' ' + new Intl.DateTimeFormat(lang(), { hour: '2-digit', minute: '2-digit' }).format(d); };
  var nowIso = function () { var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
  var toast = function (m) { if (P && P.toast) P.toast(m); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var role = function () { return document.documentElement.getAttribute('data-role') || 'owner'; };

  /* field: [key, label, type, hint, options] · type: text | email | num(min,max,unit) | select | switch | multi | time */
  var SECTIONS = [
    { id: 'general', t: 'Thông tin hệ thống', d: 'Tên và mặc định hiển thị cho mọi người dùng mới.', f: [
      ['name', 'Tên nền tảng', 'text', 'Hiển thị trên tiêu đề trình duyệt và email hệ thống.'],
      ['support', 'Email hỗ trợ', 'email', 'Người dùng liên hệ khi cần cấp quyền hoặc báo lỗi.'],
      ['lang', 'Ngôn ngữ mặc định', 'select', 'Người dùng vẫn đổi được trong Cài đặt cá nhân.', [['vi', 'Tiếng Việt'], ['en', 'English']]],
      ['tz', 'Múi giờ mặc định', 'select', 'Dùng cho giờ hiển thị, lịch đồng bộ và báo cáo.', [['Asia/Ho_Chi_Minh', 'Asia/Ho_Chi_Minh · UTC+7'], ['Asia/Singapore', 'Asia/Singapore · UTC+8'], ['UTC', 'UTC · UTC+0']]]] },
    { id: 'auth', t: 'Đăng nhập & phiên làm việc', d: 'Đăng nhập qua SSO MSB (Azure AD) · đã kết nối.', f: [
      ['autoProv', 'Tự tạo tài khoản khi đăng nhập SSO lần đầu', 'switch', 'Tắt: chỉ người được System Admin mời mới vào được.'],
      ['defRole', 'Vai trò mặc định của người dùng mới', 'select', 'Áp dụng cho tài khoản tự tạo. Quyền ở từng KB theo Workspace trong CI.', [['owner', 'Owner (tạo được Knowledge Base)'], ['none', 'Chờ System Admin cấp vai trò']]],
      ['session', 'Tự đăng xuất khi không hoạt động', 'num', 'Từ 15 đến 480 phút.', null, 15, 480, 'phút'],
      ['mfaAdmin', 'Bắt buộc xác thực 2 lớp cho System Admin', 'switch', 'Theo chính sách bảo mật thông tin của MSB.']] },
    { id: 'docs', t: 'Tài liệu & xử lý', d: 'Giới hạn tải lên và cách xử lý tài liệu mặc định cho KB mới.', f: [
      ['maxMb', 'Dung lượng tối đa mỗi file', 'num', 'Từ 1 đến 500 MB.', null, 1, 500, 'MB'],
      ['types', 'Định dạng cho phép', 'multi', 'Chọn ít nhất một định dạng.', [['pdf', 'PDF'], ['docx', 'Word'], ['pptx', 'PowerPoint'], ['xlsx', 'Excel'], ['img', 'Ảnh / scan'], ['html', 'HTML']]],
      ['ocr', 'Nhận dạng chữ (OCR) cho bản scan', 'switch', 'Tắt: bản scan chỉ được lưu, không trích xuất nội dung.'],
      ['sync', 'Lịch đồng bộ nguồn tài liệu', 'select', 'Áp dụng cho nguồn ECM / SharePoint và DCM.', [['hourly', 'Mỗi giờ'], ['daily', 'Hằng ngày lúc 01:00'], ['weekly', 'Hằng tuần, Chủ nhật 01:00'], ['manual', 'Chỉ khi chạy tay']]],
      ['reprocess', 'Tự xử lý lại khi tài liệu nguồn thay đổi', 'switch', 'Tạo bản nháp phiên bản mới; Owner vẫn cần Publish Version.']] },
    { id: 'ask', t: 'Tìm kiếm & hỏi đáp', d: 'Mặc định của Enterprise Search và Ask/Agent. Mô hình ngôn ngữ chọn ở Cài đặt › Mô hình.', f: [
      ['topK', 'Top K mặc định', 'num', 'Số đoạn truy xuất đưa vào câu trả lời (1 đến 20). Bộ câu hỏi Evaluation Lab dùng giá trị này khi tạo mới.', null, 1, 20, 'đoạn'],
      ['cite', 'Bắt buộc trích dẫn nguồn trong câu trả lời', 'switch', 'Câu trả lời không có trích dẫn được thay bằng thông báo "Không tìm thấy nguồn".'],
      ['minConf', 'Ngưỡng tin cậy tối thiểu', 'num', 'Dưới ngưỡng này Ask trả lời "Chưa đủ thông tin" (0 đến 100).', null, 0, 100, '%'],
      ['turns', 'Số lượt hội thoại giữ ngữ cảnh', 'num', 'Từ 1 đến 20 lượt.', null, 1, 20, 'lượt']] },
    { id: 'retention', t: 'Lưu giữ dữ liệu', d: 'Thời gian giữ dữ liệu vận hành. Dữ liệu quá hạn được xóa tự động hằng đêm.', f: [
      ['logDays', 'Nhật ký truy cập', 'num', 'Tối thiểu 365 ngày theo quy định nội bộ.', null, 365, 3650, 'ngày'],
      ['chatDays', 'Lịch sử hội thoại Ask', 'num', 'Từ 30 đến 730 ngày.', null, 30, 730, 'ngày'],
      ['versions', 'Số phiên bản tài liệu giữ lại', 'num', 'Phiên bản cũ hơn chỉ còn trong nhật ký thay đổi (1 đến 50).', null, 1, 50, 'phiên bản']] },
    { id: 'notif', t: 'Thông báo', d: 'Email gửi từ hệ thống. Người dùng tắt được từng loại trong Cài đặt › Thông báo.', f: [
      ['sender', 'Email người gửi', 'email', 'Phải thuộc tên miền msb.com.vn.'],
      ['notifyApproval', 'Gửi email khi có thay đổi chờ duyệt', 'switch', 'Gửi cho Owner của Knowledge Base.'],
      ['digest', 'Tóm tắt hằng ngày', 'switch', 'Việc chờ xử lý, tài liệu lỗi và lượt chạy Evaluation Lab không đạt.'],
      ['digestAt', 'Giờ gửi tóm tắt', 'time', 'Theo múi giờ mặc định.']] }
  ];
  var DEF = { name: 'MSB Context Platform', support: 'ecp-support@msb.com.vn', lang: 'vi', tz: 'Asia/Ho_Chi_Minh', autoProv: true, defRole: 'owner', session: 60, mfaAdmin: true,
    maxMb: 100, types: ['pdf', 'docx', 'pptx', 'xlsx', 'img'], ocr: true, sync: 'daily', reprocess: true, topK: 5, cite: true, minConf: 60, turns: 6,
    logDays: 730, chatDays: 180, versions: 20, sender: 'no-reply-ecp@msb.com.vn', notifyApproval: true, digest: true, digestAt: '08:00' };
  var KEY = 'ecp-sysconfig-v1', S = null;
  try { if (qs.get('mock') === 'reset') localStorage.removeItem(KEY); S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (!S) S = { v: clone(DEF), log: [{ at: '2026-11-20T10:15', by: 'Vũ Đức', ch: ['Top K mặc định: 3 → 5', 'Lịch sử hội thoại Ask: 90 → 180 ngày'] }, { at: '2026-10-02T09:00', by: 'Phan Linh', ch: ['Bắt buộc xác thực 2 lớp cho System Admin: Tắt → Bật'] }] };
  var W = clone(S.v);
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  var FIELD = {}; SECTIONS.forEach(function (s) { s.f.forEach(function (f) { FIELD[f[0]] = f; }); });

  function show(k, v) {
    var f = FIELD[k];
    if (f[2] === 'switch') return v ? 'Bật' : 'Tắt';
    if (f[2] === 'select') return (f[4].filter(function (o) { return o[0] === v; })[0] || [v, v])[1];
    if (f[2] === 'multi') return f[4].filter(function (o) { return v.indexOf(o[0]) !== -1; }).map(function (o) { return o[1]; }).join(', ');
    if (f[2] === 'num') return v + ' ' + f[7];
    return v;
  }
  function diff() { return Object.keys(W).filter(function (k) { return JSON.stringify(W[k]) !== JSON.stringify(S.v[k]); }).map(function (k) { return FIELD[k][1] + ': ' + show(k, S.v[k]) + ' → ' + show(k, W[k]); }); }
  function validate() {
    var errs = {};
    Object.keys(FIELD).forEach(function (k) {
      var f = FIELD[k], v = W[k];
      if (f[2] === 'num' && !(typeof v === 'number' && Math.round(v) === v && v >= f[5] && v <= f[6])) errs[k] = 'Nhập số nguyên từ ' + f[5] + ' đến ' + f[6] + '.';
      if (f[2] === 'text' && !String(v).trim()) errs[k] = 'Không được để trống.';
      if (f[2] === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) errs[k] = 'Email không hợp lệ.';
      if (k === 'sender' && !errs[k] && !/@msb\.com\.vn$/i.test(v)) errs[k] = 'Email người gửi phải thuộc tên miền msb.com.vn.';
      if (f[2] === 'multi' && !v.length) errs[k] = 'Chọn ít nhất một định dạng.';
    });
    return errs;
  }
  function control(f) {
    var k = f[0], v = W[k], id = 'c-' + k, hint = '<span class="field-hint" id="' + id + '-h">' + esc(f[3]) + '</span><span class="field-err" data-err="' + k + '" hidden></span>';
    if (f[2] === 'switch') return '<div class="ac-row ac-sw"><div><span class="field-label" id="' + id + '-l">' + esc(f[1]) + '</span>' + hint + '</div><button class="switch" type="button" role="switch" id="' + id + '" data-k="' + k + '" aria-checked="' + !!v + '" aria-labelledby="' + id + '-l" aria-describedby="' + id + '-h"></button></div>';
    var ctl;
    if (f[2] === 'select') ctl = '<select class="input" id="' + id + '" data-k="' + k + '" aria-describedby="' + id + '-h">' + f[4].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
    else if (f[2] === 'multi') ctl = '<div class="ac-multi" role="group" aria-labelledby="' + id + '-l" aria-describedby="' + id + '-h">' + f[4].map(function (o) { return '<label class="check"><input type="checkbox" data-k="' + k + '" value="' + o[0] + '"' + (v.indexOf(o[0]) !== -1 ? ' checked' : '') + '> ' + esc(o[1]) + '</label>'; }).join('') + '</div>';
    else if (f[2] === 'num') ctl = '<span class="ac-affix"><input class="input" type="number" id="' + id + '" data-k="' + k + '" min="' + f[5] + '" max="' + f[6] + '" value="' + v + '" aria-describedby="' + id + '-h"><span class="ac-unit">' + esc(f[7]) + '</span></span>';
    else ctl = '<input class="input" type="' + (f[2] === 'time' ? 'time' : f[2] === 'email' ? 'email' : 'text') + '" id="' + id + '" data-k="' + k + '" value="' + esc(v) + '" aria-describedby="' + id + '-h"' + (k === 'digestAt' && !W.digest ? ' disabled' : '') + '>';
    return '<div class="ac-row"><label class="field-label" ' + (f[2] === 'multi' ? 'id="' + id + '-l"' : 'for="' + id + '"') + '>' + esc(f[1]) + '</label><div class="ac-ctl">' + ctl + hint + '</div></div>';
  }
  function render() {
    var root = document.getElementById('ac-root'); if (!root) return;
    var nav = $('.app-header .breadcrumb'); if (nav) nav.innerHTML = '<span>Quản trị hệ thống</span><span class="sep" aria-hidden="true">›</span><span class="crumb-current" aria-current="page">Cấu hình chung</span>';
    if (role() !== 'admin') { root.innerHTML = '<section class="card ad-denied"><h1 class="page-title">Cấu hình chung</h1><p><b>Bạn không có quyền xem mục này.</b></p><p class="muted">Mục này chỉ dành cho System Admin. Cần thêm quyền? Liên hệ System Admin.</p></section>'; return; }
    var last = S.log[0];
    root.innerHTML = '<div class="ad-head"><div><h1 class="page-title">Cấu hình chung</h1><p class="muted">Mặc định áp dụng cho toàn hệ thống.' + (last ? ' Cập nhật lần cuối ' + fmtDT(last.at) + ' · ' + esc(last.by) + '.' : '') + '</p></div></div>' +
      '<div class="ac-layout"><nav class="ac-index" aria-label="Nhóm cấu hình"><ul>' + SECTIONS.map(function (s) { return '<li><a href="#' + s.id + '">' + esc(s.t) + '</a></li>'; }).join('') + '<li><a href="#more">Cấu hình khác</a></li><li><a href="#log">Lịch sử thay đổi</a></li></ul></nav><div class="ac-body">' +
      SECTIONS.map(function (s) { return '<section class="card ac-card" id="' + s.id + '" aria-labelledby="' + s.id + '-h"><h2 class="card-title" id="' + s.id + '-h">' + esc(s.t) + '</h2><p class="muted text-sm ac-desc">' + esc(s.d) + '</p>' + s.f.map(control).join('') + '</section>'; }).join('') +
      '<section class="card ac-card" id="more" aria-labelledby="more-h"><h2 class="card-title" id="more-h">Cấu hình khác</h2><ul class="ac-links">' +
        [['settings.html?s=providers', 'Nhà cung cấp mô hình', 'Endpoint và khóa API của nhà cung cấp LLM / embedding.'], ['settings.html?s=models', 'Mô hình', 'Mô hình mặc định cho Ask, trích xuất Graph và embedding.'], ['settings.html?s=storage', 'Lưu trữ', 'MinIO và vùng lưu tài liệu gốc.'], ['settings.html?s=pii', 'Quyền truy cập PII', 'Loại PII được che và ai được xem.'], ['config-metadata.html', 'Metadata Management', 'Trường metadata dùng chung cho KB và tài liệu.'], ['admin-users.html', 'Người dùng & phân quyền', 'Tài khoản, vai trò hệ thống và quyền theo KB.']].map(function (l) { return '<li><a class="link" href="' + l[0] + '">' + l[1] + '</a><span class="muted text-sm">' + l[2] + '</span></li>'; }).join('') + '</ul></section>' +
      '<section class="card ac-card" id="log" aria-labelledby="log-h"><h2 class="card-title" id="log-h">Lịch sử thay đổi</h2><ol class="ac-log">' + S.log.map(function (l) { return '<li><span class="muted text-sm">' + fmtDT(l.at) + ' · ' + esc(l.by) + '</span><ul>' + l.ch.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></li>'; }).join('') + '</ol></section>' +
      '</div></div><div class="ac-bar" data-bar role="region" aria-label="Lưu cấu hình" hidden><span data-bar-t></span><span class="grow"></span><button class="btn btn-secondary" type="button" data-undo>Hủy thay đổi</button><button class="btn btn-primary" type="button" data-save>Lưu thay đổi</button></div>';
    root.oninput = root.onchange = function (e) {
      var el = e.target.closest('[data-k]'); if (!el || el.matches('.switch')) return;
      var k = el.getAttribute('data-k'), f = FIELD[k];
      if (f[2] === 'multi') W[k] = $$('[data-k="' + k + '"]:checked', root).map(function (i) { return i.value; });
      else if (f[2] === 'num') W[k] = el.value === '' ? NaN : +el.value;
      else W[k] = el.value;
      bar();
    };
    root.onclick = function (e) {
      var sw = e.target.closest('.switch[data-k]');
      if (sw) { var k = sw.getAttribute('data-k'); W[k] = !W[k]; sw.setAttribute('aria-checked', String(W[k])); if (k === 'digest') $('#c-digestAt', root).disabled = !W.digest; return bar(); }
      if (e.target.closest('[data-undo]')) { W = clone(S.v); return render(); }
      if (e.target.closest('[data-save]')) {
        var errs = validate(), keys = Object.keys(errs);
        $$('[data-err]', root).forEach(function (x) { var k = x.getAttribute('data-err'); x.hidden = !errs[k]; x.textContent = errs[k] || ''; var c = $('#c-' + k, root); if (c) c.setAttribute('aria-invalid', String(!!errs[k])); });
        if (keys.length) { var first = $('#c-' + keys[0], root) || $('[data-k="' + keys[0] + '"]', root); if (first) { first.scrollIntoView({ block: 'center' }); first.focus(); } $('[data-bar-t]', root).textContent = keys.length + ' trường chưa hợp lệ. Sửa rồi lưu lại.'; return; }
        var ch = diff(); S.v = clone(W); S.log.unshift({ at: nowIso(), by: 'Nguyễn Lan', ch: ch }); persist(); toast('Đã lưu ' + ch.length + ' thay đổi cấu hình.'); render();
      }
    };
    bar();
  }
  function bar() {
    var b = $('[data-bar]'); if (!b) return;
    var ch = diff(); b.hidden = !ch.length;
    $('[data-bar-t]').textContent = ch.length + ' thay đổi chưa lưu';
    $('[data-bar-t]').title = ch.join('\n');
  }
  window.addEventListener('beforeunload', function (e) { if (role() === 'admin' && diff().length) { e.preventDefault(); e.returnValue = ''; } });
  document.addEventListener('DOMContentLoaded', render);
  document.addEventListener('ecp-rolechange', render);
})();
