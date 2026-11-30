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
  var SRC = { up: 'Tải lên', sp: 'SharePoint/TinDung', s3: 's3://ecp-landing/tin-dung/khdn/' };
  var DOCS = [
    { id: 'd1', name: 'Quy định cấp tín dụng đối với KHDN', kind: 'pdf', src: 'sp', ver: 'v2.3', eff: 'on', by: 'Nguyễn Lan', ent: 142, rel: 318, at: '2026-11-30T05:10' },
    { id: 'd2', name: 'Hướng dẫn thẩm định hồ sơ vay vốn lưu động', kind: 'word', src: 'sp', ver: 'v1.7', eff: 'on', by: 'Trần Hải', ent: 96, rel: 201, at: '2026-11-29T16:20' },
    { id: 'd3', name: 'Quy trình phê duyệt tín dụng cấp Hội đồng', kind: 'pdf', src: 's3', ver: 'v3.1', eff: 'on', by: 'Trần Minh Tuấn', ent: 124, rel: 265, at: '2026-11-29T11:02' },
    { id: 'd4', name: 'Đào tạo: Sản phẩm tín dụng SME 2024', kind: 'ppt', src: 'up', ver: 'v3.0', eff: 'on', by: 'Nguyễn Thị Hà', ent: 58, rel: 77, at: '2026-11-27T09:00' },
    { id: 'd5', name: 'Biên bản họp HĐTD 09/2024 (scan)', kind: 'img', src: 'up', ver: 'v1.0', eff: 'on', by: 'Trần Hải', ent: 22, rel: 31, at: '2026-11-27T08:40' },
    { id: 'd6', name: 'Mẫu tờ trình đề xuất hạn mức', kind: 'word', src: 'sp', ver: 'v2.0', eff: 'on', by: 'Nguyễn Lan', ent: 31, rel: 44, at: '2026-11-23T10:15' },
    { id: 'd7', name: 'Thông tư 39/2016/TT-NHNN', kind: 'pdf', src: 's3', ver: 'v1.2', eff: 'on', by: 'Nguyễn Lan', ent: 210, rel: 486, at: '2026-11-22T14:00' },
    { id: 'd8', name: 'Phụ lục 02: DN mới thành lập', kind: 'pdf', src: 'up', ver: 'v1.1', eff: 'off', by: 'Trần Minh Tuấn', ent: 18, rel: 25, at: '2026-11-16T07:30' },
    { id: 'd9', name: 'Bảng xếp hạng tín dụng nội bộ', kind: 'xls', src: 'sp', ver: 'v4.0', eff: 'on', by: 'Trần Hải', ent: 64, rel: 120, at: '2026-11-16T11:45' },
    { id: 'd10', name: 'Định giá tài sản bảo đảm', kind: 'ppt', src: 'up', ver: 'v1.3', eff: 'on', by: 'Nguyễn Thị Hà', ent: 73, rel: 109, at: '2026-11-09T09:30' },
    { id: 'd11', name: 'Chính sách khách hàng doanh nghiệp lớn', kind: 'pdf', src: 's3', ver: 'v2.1', eff: 'on', by: 'Nguyễn Lan', ent: 118, rel: 260, at: '2026-11-08T15:00' },
    { id: 'd12', name: 'Quy định về tài sản bảo đảm', kind: 'pdf', src: 's3', ver: 'v1.0', eff: 'off', by: 'Trần Hải', ent: 87, rel: 190, at: '2026-11-05T08:20' },
    { id: 'd13', name: 'Hướng dẫn phân loại nợ', kind: 'word', src: 'sp', ver: 'v2.2', eff: 'on', by: 'Trần Minh Tuấn', ent: 52, rel: 98, at: '2026-11-04T13:10' },
    { id: 'd14', name: 'Quy trình giải ngân KHDN', kind: 'pdf', src: 'sp', ver: 'v1.5', eff: 'on', by: 'Nguyễn Thị Hà', ent: 66, rel: 131, at: '2026-11-02T10:00' }
  ];
  DOCS.forEach(function (d, i) { d.code = 'DOC-' + String(1021 + i * 7).padStart(5, '0'); });
  var NOW = new Date('2026-11-30T15:30');
  var PAGE = 10, st = { q: '', kind: '', eff: '', src: '', upd: '', from: '', to: '', page: 1 }, sel = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var lang = function () { return document.documentElement.lang || 'vi'; };
  var num = function (n) { return new Intl.NumberFormat(lang()).format(n); };
  var date = function (iso) { return new Intl.DateTimeFormat(lang(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); };
  var norm = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase(); };
  function toast(m) { if (KBAPI && KBAPI.toast) KBAPI.toast(m); else alert(m); }

  function header() {
    var totals = DOCS.reduce(function (a, d) { a.e += d.ent; a.r += d.rel; return a; }, { e: 0, r: 0 });
    $('[data-ws-name]').textContent = kb.name;
    $('[data-ws-desc]').textContent = kb.desc;
    $('[data-ws-crumb]').textContent = kb.name;
    $('[data-ws-crumb]').href = 'kb-workspace.html?kb=' + kb.id;
    document.title = kb.name + ' · MSB Context Platform';
    $('[data-ws-stats]').innerHTML =
      '<span><b>' + num(DOCS.length) + '</b> tài liệu</span><span><b>' + num(totals.e) + '</b> entities</span><span><b>' + num(totals.r) + '</b> relationships</span>';
    $('[data-ws-edit]').setAttribute('aria-label', 'Chỉnh sửa Knowledge Base ' + kb.name);
    $('[data-ws-tabs]').innerHTML = TABS.map(function (t) {
      var on = t[0] === tab;
      return '<a role="tab" href="kb-workspace.html?kb=' + kb.id + '&amp;tab=' + t[0] + '" aria-selected="' + on + '"' + (on ? ' aria-current="page"' : '') + '>' + t[1] +
        (t[0] === 'sources' ? '<span class="ws-count">' + DOCS.length + '</span>' : '') + '</a>';
    }).join('');
  }

  /* "Cập nhật" filter: last 7 / 30 days, or a custom from–to range (dates inclusive) */
  function inRange(iso) {
    var t = new Date(iso);
    if (st.upd === '7' || st.upd === '30') return NOW - t <= st.upd * 864e5;
    if (st.upd === 'custom') return (!st.from || t >= new Date(st.from + 'T00:00')) && (!st.to || t <= new Date(st.to + 'T23:59:59'));
    return true;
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
      '<td><button type="button" role="switch" class="switch switch-sm" data-eff-switch="' + d.id + '" aria-checked="' + (d.eff === 'on') + '" aria-label="Hiệu lực của ' + esc(d.name) + '" title="' + (d.eff === 'on' ? 'Có hiệu lực: bấm để chuyển sang hết hiệu lực' : 'Hết hiệu lực: bấm để chuyển sang có hiệu lực') + '"></button></td>' +
      '<td class="right tnum">' + num(d.ent) + '</td>' +
      '<td class="right tnum">' + num(d.rel) + '</td>' +
      '<td class="nowrap">' + esc(d.by) + '</td>' +
      '<td class="nowrap tnum muted">' + date(d.at) + '</td>' +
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
    $('[data-clear]').hidden = !(st.q || st.kind || st.eff || st.src || st.upd);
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
  function reprocess(ids) {
    sel = {}; render();
    toast('Đã tạo job xử lý lại cho ' + ids.length + ' tài liệu. Theo dõi ở tab Construction; tài liệu vẫn hiển thị bản hiện tại đến khi job hoàn tất.');
  }
  function removeDocs(ids) {
    var msg = ids.length === 1 ? 'Xóa tài liệu này? Knowledge trích xuất chỉ từ tài liệu này sẽ bị gỡ khỏi Knowledge Graph.'
      : 'Xóa ' + ids.length + ' tài liệu? Knowledge trích xuất chỉ từ các tài liệu này sẽ bị gỡ khỏi Knowledge Graph.';
    var go = function () { DOCS = DOCS.filter(function (d) { return ids.indexOf(d.id) === -1; }); sel = {}; header(); render(); toast('Đã xóa ' + ids.length + ' tài liệu.'); };
    if (KBAPI && KBAPI.confirm) KBAPI.confirm({ title: 'Xóa tài liệu', body: msg, ok: 'Xóa', danger: true, onOk: go }); else if (confirm(msg)) go();
  }

  function initSources() {
    $('[data-pane="sources"]').hidden = false;
    $('#q-doc').addEventListener('input', function (e) { st.q = e.target.value; st.page = 1; render(); });
    $('#f-src').addEventListener('change', function (e) { st.src = e.target.value; st.page = 1; render(); });
    $('#f-upd').addEventListener('change', function (e) {
      st.upd = e.target.value; $('[data-range-inputs]').hidden = st.upd !== 'custom'; st.page = 1; render();
    });
    $('#f-from').addEventListener('change', function (e) { st.from = e.target.value; st.page = 1; render(); });
    $('#f-to').addEventListener('change', function (e) { st.to = e.target.value; st.page = 1; render(); });
    $('#f-kind').addEventListener('change', function (e) { st.kind = e.target.value; st.page = 1; render(); });
    $('#f-eff').addEventListener('change', function (e) { st.eff = e.target.value; st.page = 1; render(); });
    $$('[data-clear]').forEach(function (b) { b.addEventListener('click', function () {
      st.q = st.kind = st.eff = st.src = st.upd = st.from = st.to = ''; st.page = 1; ['#q-doc', '#f-kind', '#f-eff', '#f-src', '#f-upd', '#f-from', '#f-to'].forEach(function (x) { $(x).value = ''; }); $('[data-range-inputs]').hidden = true; render();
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
