/* KB workspace (kb-workspace.html?kb=<id>&tab=<tab>): KB header + 6 tabs (P1 spec §III.2).
   Built so far: Document tab (tab key 'sources': the KB's successfully processed documents). Other tabs show a "coming next" placeholder. */
(function () {
  var KBAPI = window.ECP_KB;
  var qs = new URLSearchParams(location.search);
  var kb = (KBAPI && KBAPI.get(qs.get('kb') || 'credit-corp')) || KBAPI.get('credit-corp');
  var TABS = [
    ['overview', 'Overview'], ['sources', 'Document'], ['ontology', 'Ontology'],
    ['construction', 'Construction'], ['quality', 'Quality'], ['explorer', 'Explorer']
  ];
  var TAB_NOTE = {
    overview: 'Tổng quan tình trạng và quy mô tri thức của Knowledge Base.',
    ontology: 'Ontology riêng của Knowledge Base: entity types, relationship types (thay cho menu Ontology Studio chung).',
    construction: 'Các job xử lý của riêng Knowledge Base này (thay cho menu Transformation Job chung).',
    quality: 'Kiểm tra và hiệu chỉnh chất lượng knowledge.',
    explorer: 'Tìm kiếm và khám phá Knowledge Graph của Knowledge Base.'
  };
  var tab = qs.get('tab') || 'sources';

  /* Document tab lists only successfully processed documents; the version chip shows effectivity */
  var EFF = {
    on:  { label: 'Có hiệu lực',  chip: 'chip-success' },
    off: { label: 'Hết hiệu lực', chip: 'chip-neutral' }
  };
  var KIND = { pdf: 'PDF', word: 'DOC', ppt: 'PPT', img: 'IMG', xls: 'XLS' };
  /* source label: <system> / <location> / <folder>, or Uploaded for files added by hand */
  var SRC = { sp: 'ECM / SharePoint / TinDung', s3: 'DCM / Document Repository', up: 'Uploaded' };
  var DOCS = [
    { id: 'd1', name: 'Quy định cấp tín dụng đối với KHDN', kind: 'pdf', src: 'sp', ver: 'v2.3', eff: 'on', by: 'Nguyễn Lan', at: '2026-11-30T05:10' },
    { id: 'd2', name: 'Hướng dẫn thẩm định hồ sơ vay vốn lưu động', kind: 'word', src: 'sp', ver: 'v1.7', eff: 'on', by: 'Trần Hải', at: '2026-11-29T16:20' },
    { id: 'd3', name: 'Quy trình phê duyệt tín dụng cấp Hội đồng', kind: 'pdf', src: 's3', ver: 'v3.1', eff: 'on', by: 'Trần Minh Tuấn', at: '2026-11-29T11:02' },
    { id: 'd4', name: 'Đào tạo: Sản phẩm tín dụng SME 2024', kind: 'ppt', src: 'up', ver: 'v3.0', eff: 'on', by: 'Nguyễn Thị Hà', at: '2026-11-27T09:00' },
    { id: 'd5', name: 'Biên bản họp HĐTD 09/2024 (scan)', kind: 'img', src: 'up', ver: 'v1.0', eff: 'on', by: 'Trần Hải', at: '2026-11-27T08:40' },
    { id: 'd6', name: 'Mẫu tờ trình đề xuất hạn mức', kind: 'word', src: 'sp', ver: 'v2.0', eff: 'on', by: 'Nguyễn Lan', at: '2026-11-23T10:15' },
    { id: 'd7', name: 'Thông tư 39/2016/TT-NHNN', kind: 'pdf', src: 's3', ver: 'v1.2', eff: 'on', by: 'Nguyễn Lan', at: '2026-11-22T14:00' },
    { id: 'd8', name: 'Phụ lục 02: DN mới thành lập', kind: 'pdf', src: 'up', ver: 'v1.1', eff: 'off', by: 'Trần Minh Tuấn', at: '2026-11-16T07:30' },
    { id: 'd9', name: 'Bảng xếp hạng tín dụng nội bộ', kind: 'xls', src: 'sp', ver: 'v4.0', eff: 'on', by: 'Trần Hải', at: '2026-11-16T11:45' },
    { id: 'd10', name: 'Định giá tài sản bảo đảm', kind: 'ppt', src: 'up', ver: 'v1.3', eff: 'on', by: 'Nguyễn Thị Hà', at: '2026-11-09T09:30' },
    { id: 'd11', name: 'Chính sách khách hàng doanh nghiệp lớn', kind: 'pdf', src: 's3', ver: 'v2.1', eff: 'on', by: 'Nguyễn Lan', at: '2026-11-08T15:00' },
    { id: 'd12', name: 'Quy định về tài sản bảo đảm', kind: 'pdf', src: 's3', ver: 'v1.0', eff: 'off', by: 'Trần Hải', at: '2026-11-05T08:20' },
    { id: 'd13', name: 'Hướng dẫn phân loại nợ', kind: 'word', src: 'sp', ver: 'v2.2', eff: 'on', by: 'Trần Minh Tuấn', at: '2026-11-04T13:10' },
    { id: 'd14', name: 'Quy trình giải ngân KHDN', kind: 'pdf', src: 'sp', ver: 'v1.5', eff: 'on', by: 'Nguyễn Thị Hà', at: '2026-11-02T10:00' }
  ];
  DOCS.forEach(function (d, i) { d.code = 'DOC-' + String(1021 + i * 7).padStart(5, '0'); });
  var NOW = new Date('2026-11-30T15:30');
  var PAGE = 10, st = { q: '', kind: '', eff: '', src: '', from: '', to: '', page: 1 }, sel = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var lang = function () { return document.documentElement.lang || 'vi'; };
  var num = function (n) { return new Intl.NumberFormat(lang()).format(n); };
  var date = function (iso) { return new Intl.DateTimeFormat(lang(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); };
  var norm = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase(); };
  function toast(m) { if (KBAPI && KBAPI.toast) KBAPI.toast(m); else alert(m); }

  function header() {
    $('[data-ws-name]').textContent = kb.name;
    $('[data-ws-desc]').textContent = kb.desc;
    $('[data-ws-crumb]').textContent = kb.name;
    $('[data-ws-crumb]').href = 'kb-workspace.html?kb=' + kb.id;
    document.title = kb.name + ' · MSB Context Platform';
    $('[data-ws-stats]').innerHTML =
      '<span><b>' + num(DOCS.length) + '</b> tài liệu</span>';
    $('[data-ws-edit]').setAttribute('aria-label', 'Chỉnh sửa Knowledge Base ' + kb.name);
    $('[data-ws-tabs]').innerHTML = TABS.map(function (t) {
      var on = t[0] === tab;
      return '<a role="tab" href="kb-workspace.html?kb=' + kb.id + '&amp;tab=' + t[0] + '" aria-selected="' + on + '"' + (on ? ' aria-current="page"' : '') + '>' + t[1] + '</a>';
    }).join('');
  }

  /* "Cập nhật" filter: from–to calendar range, both ends inclusive, either may be empty */
  function inRange(iso) {
    var t = new Date(iso);
    return (!st.from || t >= new Date(st.from + 'T00:00')) && (!st.to || t <= new Date(st.to + 'T23:59:59'));
  }
  function filtered() {
    var q = norm(st.q.trim());
    return DOCS.filter(function (d) {
      return (!q || norm(d.name + ' ' + d.code + ' ' + d.by).indexOf(q) !== -1) && (!st.kind || d.kind === st.kind) &&
        (!st.eff || d.eff === st.eff) && (!st.src || d.src === st.src) && inRange(d.at);
    });
  }
  function verChip(d) {
    var e = EFF[d.eff];
    return '<span class="chip ' + e.chip + ' mono ws-ver" data-ecp-tip tabindex="0" title="' + e.label + '">' + esc(d.ver) + '</span>';
  }
  function row(d) {
    return '<tr data-doc="' + d.id + '"' + (sel[d.id] ? ' class="selected"' : '') + (d.eff === 'off' ? ' data-off' : '') + '>' +
      '<td class="ws-ck"><input type="checkbox" data-ck="' + d.id + '"' + (sel[d.id] ? ' checked' : '') + ' aria-label="Chọn ' + esc(d.name) + '"></td>' +
      '<td class="c-type"><span class="file-ico sm ft-' + d.kind + '">' + KIND[d.kind] + '</span></td>' +
      '<td><a class="link bold ws-doc-link" href="document-workspace.html?kb=' + kb.id + '&amp;doc=' + d.id + '">' + esc(d.name) + '</a><div class="ws-src"><span class="mono">' + d.code + '</span> · ' + esc(SRC[d.src]) + '</div></td>' +
      '<td>' + verChip(d) + '</td>' +
      '<td class="nowrap">' + esc(d.by) + '</td>' +
      '<td class="nowrap tnum muted">' + date(d.at) + '</td>' +
      '<td><button type="button" role="switch" class="switch switch-sm" data-eff-switch="' + d.id + '" aria-checked="' + (d.eff === 'on') + '" aria-label="Hiệu lực của ' + esc(d.name) + '" title="' + (d.eff === 'on' ? 'Có hiệu lực: bấm để chuyển sang hết hiệu lực' : 'Hết hiệu lực: bấm để chuyển sang có hiệu lực') + '"></button></td>' +
      '<td class="ws-act"><button class="btn btn-ghost btn-sm ws-kebab" type="button" aria-haspopup="menu" data-menu-for="' + d.id + '" aria-label="Hành động cho ' + esc(d.name) + '">⋯</button></td></tr>';
  }
  function render() {
    var rows = filtered(), pages = Math.max(1, Math.ceil(rows.length / PAGE));
    if (st.page > pages) st.page = pages;
    var start = (st.page - 1) * PAGE, view = rows.slice(start, start + PAGE);
    $('[data-doc-rows]').innerHTML = view.map(row).join('');
    $('[data-doc-list]').hidden = !rows.length;
    $('[data-doc-noresult]').hidden = !!rows.length;
    $('[data-doc-range]').textContent = rows.length ? 'Hiển thị ' + (start + 1) + '–' + (start + view.length) + ' / ' + rows.length + ' tài liệu' : '';
    var p = ''; for (var i = 1; i <= pages; i++) p += '<button type="button" data-page="' + i + '"' + (i === st.page ? ' aria-current="page"' : '') + '>' + i + '</button>';
    $('[data-doc-pager]').innerHTML = pages > 1 ? p : '';
    $('[data-clear]').hidden = !(st.q || st.kind || st.eff || st.src || st.from || st.to);
    var n = Object.keys(sel).length;
    $('[data-bulk]').hidden = !n;
    $('[data-bulk-n]').textContent = 'Đã chọn ' + n + ' tài liệu';
    var all = $('[data-ck-all]'); all.checked = view.length && view.every(function (d) { return sel[d.id]; });
  }

  var menuDoc = null;
  function closeMenu() { $('[data-doc-menu]').hidden = true; menuDoc = null; }
  function openMenu(btn) {
    var m = $('[data-doc-menu]'), r = btn.getBoundingClientRect();
    menuDoc = DOCS.filter(function (d) { return d.id === btn.getAttribute('data-menu-for'); })[0];
    m.querySelector('[data-m-open]').href = 'document-workspace.html?kb=' + kb.id + '&doc=' + menuDoc.id;
    m.hidden = false;
    m.style.top = (r.bottom + window.scrollY + 4) + 'px';
    m.style.left = (r.right + window.scrollX - m.offsetWidth) + 'px';
  }
  function download(ids) {
    sel = {}; render();
    toast(ids.length === 1 ? 'Đang tải xuống tài liệu gốc.' : 'Đang tải xuống ' + ids.length + ' tài liệu (file .zip).');
  }
  /* Edit metadata: one document edits every field; several documents edit only the shared fields (empty = keep) */
  var metaIds = [];
  function editMeta(ids) {
    metaIds = ids;
    var d = $('[data-doc-meta]'), one = ids.length === 1, doc = one ? DOCS.filter(function (x) { return x.id === ids[0]; })[0] : null;
    $('#dm-t').textContent = one ? 'Sửa metadata tài liệu' : 'Sửa metadata cho ' + ids.length + ' tài liệu';
    $('[data-dm-one]').hidden = !one; $('[data-dm-many]').hidden = one;
    $('#dm-name').value = one ? doc.name : ''; $('#dm-desc').value = '';
    $('#dm-lang').value = one ? 'vi' : ''; $('#dm-cls').value = one ? 'internal' : '';
    d.showModal();
  }
  function reprocess(ids) {
    sel = {}; render();
    toast('Đã tạo job xử lý lại cho ' + ids.length + ' tài liệu. Theo dõi ở tab Construction; tài liệu vẫn hiển thị bản hiện tại đến khi job hoàn tất.');
  }
  function removeDocs(ids) {
    var msg = (ids.length === 1 ? 'Xóa tài liệu này khỏi Knowledge Base?' : 'Xóa ' + ids.length + ' tài liệu khỏi Knowledge Base?') +
      ' Knowledge chỉ được trích xuất từ các tài liệu này sẽ bị gỡ khỏi Knowledge Graph. File gốc ở nguồn (ECM, DCM) không bị xóa.';
    var go = function () { DOCS = DOCS.filter(function (d) { return ids.indexOf(d.id) === -1; }); sel = {}; header(); render(); toast('Đã xóa ' + ids.length + ' tài liệu khỏi Knowledge Base.'); };
    if (KBAPI && KBAPI.confirm) KBAPI.confirm({ title: 'Xóa khỏi Knowledge Base', body: msg, ok: 'Xóa khỏi KB', danger: true, onOk: go }); else if (confirm(msg)) go();
  }

  /* "Ngày cập nhật": one field; the popover calendar takes two clicks (from, then to) and Áp dụng filters */
  var dp = { y: NOW.getFullYear(), m: NOW.getMonth(), from: '', to: '' };
  var ymd = function (y, m, d) { return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); };
  var dmy = function (v) { return new Intl.DateTimeFormat(lang(), { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(v + 'T00:00')); };
  function dateLabel() {
    $('[data-date-label]').textContent = st.from ? dmy(st.from) + ' – ' + dmy(st.to || st.from) : 'Ngày cập nhật';
    $('#f-date').classList.toggle('is-set', !!st.from);
  }
  function drawCal() {
    var first = new Date(dp.y, dp.m, 1), days = new Date(dp.y, dp.m + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
    $('[data-dp-month]').textContent = new Intl.DateTimeFormat(lang(), { month: 'long', year: 'numeric' }).format(first);
    var h = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(function (d) { return '<span class="ws-dp-dow">' + d + '</span>'; }).join('');
    for (var i = 0; i < lead; i++) h += '<span></span>';
    var today = ymd(NOW.getFullYear(), NOW.getMonth(), NOW.getDate());
    for (var d = 1; d <= days; d++) {
      var v = ymd(dp.y, dp.m, d), end = dp.to || dp.from;
      var cls = (v === dp.from || v === dp.to ? ' is-end' : '') + (dp.from && v > dp.from && v < end ? ' in-range' : '') + (v === today ? ' is-today' : '');
      h += '<button type="button" class="ws-dp-day' + cls + '" data-day="' + v + '"' + (v > today ? ' disabled' : '') + '>' + d + '</button>';
    }
    $('[data-dp-grid]').innerHTML = h;
    $('[data-dp-hint]').textContent = !dp.from ? 'Chọn ngày bắt đầu' : !dp.to ? 'Chọn ngày kết thúc' : dmy(dp.from) + ' – ' + dmy(dp.to);
  }
  function initDatePicker() {
    var pop = $('#dp-pop'), btn = $('#f-date');
    var close = function () { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!pop.hidden) { close(); return; }
      dp.from = st.from; dp.to = st.to; pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); drawCal();
    });
    pop.addEventListener('click', function (e) {
      e.stopPropagation();
      var day = e.target.closest('[data-day]');
      if (day) {
        var v = day.getAttribute('data-day');
        if (!dp.from || dp.to) { dp.from = v; dp.to = ''; } else if (v < dp.from) { dp.to = dp.from; dp.from = v; } else dp.to = v;
        drawCal(); return;
      }
      if (e.target.closest('[data-dp-prev]')) { if (--dp.m < 0) { dp.m = 11; dp.y--; } drawCal(); }
      if (e.target.closest('[data-dp-next]')) { if (++dp.m > 11) { dp.m = 0; dp.y++; } drawCal(); }
      if (e.target.closest('[data-dp-clear]')) { dp.from = dp.to = ''; st.from = st.to = ''; dateLabel(); close(); st.page = 1; render(); }
      if (e.target.closest('[data-dp-apply]')) { st.from = dp.from; st.to = dp.to || dp.from; dateLabel(); close(); st.page = 1; render(); }
    });
    document.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  function initSources() {
    $('[data-pane="sources"]').hidden = false;
    $('#q-doc').addEventListener('input', function (e) { st.q = e.target.value; st.page = 1; render(); });
    $('#f-src').addEventListener('change', function (e) { st.src = e.target.value; st.page = 1; render(); });
    initDatePicker();
    $('#f-kind').addEventListener('change', function (e) { st.kind = e.target.value; st.page = 1; render(); });
    $('#f-eff').addEventListener('change', function (e) { st.eff = e.target.value; st.page = 1; render(); });
    $$('[data-clear]').forEach(function (b) { b.addEventListener('click', function () {
      st.q = st.kind = st.eff = st.src = st.from = st.to = ''; st.page = 1; ['#q-doc', '#f-kind', '#f-eff', '#f-src'].forEach(function (x) { $(x).value = ''; }); dateLabel(); render();
    }); });
    $('[data-doc-pager]').addEventListener('click', function (e) { var b = e.target.closest('[data-page]'); if (b) { st.page = +b.getAttribute('data-page'); render(); } });
    $('[data-doc-rows]').addEventListener('click', function (e) {
      var k = e.target.closest('.ws-kebab');
      if (k) { e.stopPropagation(); if (menuDoc && menuDoc.id === k.getAttribute('data-menu-for')) closeMenu(); else openMenu(k); return; }
    });
    $('[data-doc-rows]').addEventListener('click', function (e) {
      var b = e.target.closest('[data-eff-switch]'); if (!b) return;
      var d = DOCS.filter(function (x) { return x.id === b.getAttribute('data-eff-switch'); })[0];
      d.eff = d.eff === 'on' ? 'off' : 'on'; render();
      toast('"' + d.name + '" ' + (d.eff === 'on' ? 'đã chuyển sang có hiệu lực.' : 'đã chuyển sang hết hiệu lực.'));
    });
    $('[data-doc-rows]').addEventListener('change', function (e) {
      var c = e.target.closest('[data-ck]'); if (!c) return;
      if (c.checked) sel[c.getAttribute('data-ck')] = 1; else delete sel[c.getAttribute('data-ck')];
      render();
    });
    $('[data-ck-all]').addEventListener('change', function (e) {
      $$('[data-ck]').forEach(function (c) { if (e.target.checked) sel[c.getAttribute('data-ck')] = 1; else delete sel[c.getAttribute('data-ck')]; });
      render();
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('[data-doc-menu]')) closeMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
    $('[data-m-reprocess]').addEventListener('click', function () { var d = menuDoc; closeMenu(); reprocess([d.id]); });
    $('[data-m-del]').addEventListener('click', function () { var d = menuDoc; closeMenu(); removeDocs([d.id]); });
    $('[data-m-meta]').addEventListener('click', function () { var d = menuDoc; closeMenu(); editMeta([d.id]); });
    $('[data-m-dl]').addEventListener('click', function () { var d = menuDoc; closeMenu(); download([d.id]); });
    $('[data-bulk-meta]').addEventListener('click', function () { editMeta(Object.keys(sel)); });
    $('[data-bulk-dl]').addEventListener('click', function () { download(Object.keys(sel)); });
    $('[data-dm-cancel]').addEventListener('click', function () { $('[data-doc-meta]').close(); });
    $('[data-dm-save]').addEventListener('click', function () {
      if (metaIds.length === 1) { var n = $('#dm-name').value.trim(); if (n) DOCS.forEach(function (x) { if (x.id === metaIds[0]) x.name = n; }); }
      $('[data-doc-meta]').close(); sel = {}; render();
      toast('Đã cập nhật metadata cho ' + metaIds.length + ' tài liệu.');
    });
    $('[data-bulk-reprocess]').addEventListener('click', function () { reprocess(Object.keys(sel)); });
    $('[data-bulk-del]').addEventListener('click', function () { removeDocs(Object.keys(sel)); });
    $('[data-bulk-clear]').addEventListener('click', function () { sel = {}; render(); });
    $$('[data-upload]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); toast('Màn Upload tài liệu sẽ dựng ở bước sau.'); }); });
    render();
  }

  function initEdit() {
    var d = $('[data-kb-edit]');
    $('[data-ws-edit]').addEventListener('click', function () {
      $('#kbe-name').value = kb.name; $('#kbe-desc').value = kb.desc;
      $('#kbe-owner').value = (kb.owners || []).map(function (id) { var p = KBAPI.person(id); return p ? p.name : id; }).join(', ');
      $('#kbe-steward').value = (kb.stewards || []).map(function (id) { var p = KBAPI.person(id); return p ? p.name : id; }).join(', ');
      $('[data-kbe-err]').hidden = true; d.showModal(); $('#kbe-name').focus();
    });
    $('[data-kbe-cancel]').addEventListener('click', function () { d.close(); });
    $('[data-kbe-save]').addEventListener('click', function () {
      var n = $('#kbe-name').value.trim();
      if (!n) { $('[data-kbe-err]').hidden = false; $('#kbe-name').focus(); return; }
      kb.name = n; kb.desc = $('#kbe-desc').value.trim(); d.close(); header(); toast('Đã lưu thông tin Knowledge Base.');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    header(); initEdit();
    if (tab === 'sources') initSources();
    else {
      var p = $('[data-pane="todo"]'); p.hidden = false;
      $('[data-todo-title]').textContent = TABS.filter(function (t) { return t[0] === tab; })[0][1];
      $('[data-todo-body]').textContent = TAB_NOTE[tab] + ' Màn này sẽ dựng ở các bước sau.';
    }
  });
})();
