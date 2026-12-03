/* KB workspace (kb-workspace.html?kb=<id>&tab=<tab>): KB header + 5 tabs (P1 spec §III.2).
   Overview (kb-ws-overview.js), Document (tab key 'sources': the KB's successfully processed documents), Quality (kb-ws-quality.js),
   Construction (the per-KB Transformation Job list, tj-kb.js), Graph (tab key 'ontology': the KB's instance graph in an embed frame). */
(function () {
  var KBAPI = window.ECP_KB;
  var qs = new URLSearchParams(location.search);
  var kb = (KBAPI && KBAPI.get(qs.get('kb') || 'credit-corp')) || KBAPI.get('credit-corp');
  /* v3 (Knowledge Base-centric): the primary tabs of every KB; sharing is the Share button. */
  var TABS = [
    ['overview', 'Overview'], ['sources', 'Sources'], ['construction', 'Construction'],
    ['quality', 'Quality'], ['explorer', 'Explorer'], ['evaluation', 'Evaluation'], ['versions', 'Phiên bản'], ['settings', 'Settings']
  ];
  /* Ontology Studio scope per KB (mock: only these KBs have their own ontology; the rest use Global).
     The Knowledge Graph fixture is one shared sample graph (ecp-graph-data.js), not split per KB yet. */
  var FRAME = {};
  /* old links: Document → Sources; Ontology and Metadata Definition live in Quality */
  var OLD = { document: 'sources' };
  var tab = qs.get('tab') || 'overview';
  if (OLD[tab]) tab = OLD[tab];
  if (tab === 'ontology') { tab = 'quality'; qs.set('qv', 'ontology'); }
  if (tab === 'settings' && qs.get('s') === 'meta') { tab = 'quality'; qs.set('qv', 'meta'); }
  if (!TABS.some(function (t) { return t[0] === tab; })) tab = 'overview';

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
  /* a KB created in this browser (Tạo Knowledge Base) starts empty: documents come later via Source Path or upload */
  /* v3: a KB created here stays empty until its first upload has gone through Construction (kb.proc → kb.ready) */
  /* v3: documents of a KB created here are the ones uploaded in Setup › Upload Documents (names, type, metadata);
     the rest of each row reuses a sample document so its detail pages still open */
  var SU = null; try { SU = JSON.parse(localStorage.getItem('ecp-v3-setup-' + kb.id) || 'null'); } catch (e) {}
  /* only documents uploaded (sub); one not built yet is in the Construction job that the upload started.
     d.miss: required fields without a value; d.sugg: AI suggestions waiting for review in Document Detail › Metadata */
  if (SU && window.KBMD) SU = KBMD.read(kb.id);
  function fromSetup(list) { return list.map(function (x, i) { var d = JSON.parse(JSON.stringify(DOCS[i % DOCS.length])); d.sid = x.id; d.name = x.name.replace(/\.[^.]+$/, ''); d.kind = x.kind; d.src = 'up'; d.ver = 'v1.0'; d.eff = 'on'; d.by = 'Nguyễn Lan'; d.at = x.at; d.meta = x.meta;
    d.miss = KBMD.missing(SU.meta, x).length; d.sugg = KBMD.suggestions(SU.meta, x).length;
    return d; }); }
  /* Sources lists only the documents Construction processed successfully; the others are followed in the Construction tab */
  var WAIT = 0; try { JSON.parse(localStorage.getItem('ecp-v3-runs-' + kb.id) || '[]').forEach(function (r) { if (r.wait && r.ids) WAIT += r.ids.length; }); } catch (e) {}
  var SUBD = SU && SU.docs ? SU.docs.filter(function (x) { return x.sub && x.built; }) : [];
  var PEND = SU && SU.docs ? SU.docs.filter(function (x) { return x.sub && !x.built; }).length : 0;
  if (!PEND && KBAPI.isEmpty(kb) && kb.proc) PEND = kb.proc.n;
  var SDOCS = kb.created && SUBD.length ? fromSetup(SUBD) : null;
  if (SDOCS) DOCS = SDOCS;
  else if (KBAPI.isEmpty(kb) || (kb.created && SU && SU.docs && SU.docs.some(function (x) { return x.sub; }))) DOCS = [];
  else if (kb.created && kb.docsN) DOCS = DOCS.slice(0, kb.docsN).map(function (d) { d.by = 'Nguyễn Lan'; d.src = 'up'; d.ver = 'v1.0'; return d; });
  var NOW = new Date('2026-11-30T15:30');
  var datePick;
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
    /* the KB's current version: green while the KB is effective, grey when it is not; opens the Phiên bản tab */
    var cur = KBAPI.get(kb.id); if (cur) { kb.ver = cur.ver; kb.active = cur.active; }   /* changed by the Phiên bản tab or the status toggle */
    var stc = $('[data-ws-status]'); stc.className = '';
    stc.innerHTML = '<a class="chip mono ' + (kb.active ? 'chip-success' : 'chip-neutral') + '" href="kb-workspace.html?kb=' + encodeURIComponent(kb.id) + '&amp;tab=versions" data-ecp-tip title="' + (kb.active ? 'Đang hiệu lực' : 'Hết hiệu lực') + ' · phiên bản hiện tại của KB. Bấm để xem lịch sử phiên bản.">' + esc(kb.ver || 'v1.0') + '</a>';
    $('[data-ws-crumb]').textContent = kb.name;
    $('[data-ws-crumb]').href = 'kb-workspace.html?kb=' + kb.id;
    document.title = kb.name + ' · MSB Context Platform';
    $('[data-ws-edit]').setAttribute('aria-label', 'Chỉnh sửa Knowledge Base ' + kb.name);
    $('[data-ws-tabs]').innerHTML = TABS.map(function (t) {
      var on = t[0] === tab;
      return '<a role="tab" href="kb-workspace.html?kb=' + kb.id + '&amp;tab=' + t[0] + '" aria-selected="' + on + '"' + (on ? ' aria-current="page"' : '') + '>' + t[1] + '</a>';
    }).join('');
  }

  function filtered() {
    var q = norm(st.q.trim());
    return DOCS.filter(function (d) {
      return (!q || norm(d.name + ' ' + d.code + ' ' + d.by).indexOf(q) !== -1) && (!st.kind || d.kind === st.kind) &&
        (!st.eff || d.eff === st.eff) && (!st.src || d.src === st.src) && ECP_DateRange.inRange(d.at, st.from, st.to);
    });
  }
  function verChip(d) {
    var e = EFF[d.eff];
    return '<span class="chip ' + e.chip + ' mono ws-ver" data-ecp-tip tabindex="0" title="' + e.label + '">' + esc(d.ver) + '</span>';
  }
  /* Quality › Trùng lặp và thay thế tài liệu: A stays effective until B is published, then becomes "Đã thay thế" */
  function qdState(d) { var q = window.KBQ_DOC && KBQ_DOC.docState(d.id); return q ? ' <span class="chip chip-warning qd-dstate" title="Đã xác nhận ở ' + q.issue + '; A chuyển Đã thay thế khi ' + q.by + ' có hiệu lực">Chờ thay thế bởi ' + q.by + '</span>' : ''; }
  function docHref(d, t) { return 'kb-document.html?kb=' + kb.id + '&doc=' + d.id + '&view=source' + (d.sid ? '&sid=' + d.sid : '') + (t ? '&tab=' + t : ''); }
  function row(d) {
    return '<tr data-doc="' + d.id + '"' + (sel[d.id] ? ' class="selected"' : '') + (d.eff === 'off' ? ' data-off' : '') + '>' +
      '<td class="ws-ck"><input type="checkbox" data-ck="' + d.id + '"' + (sel[d.id] ? ' checked' : '') + ' aria-label="Chọn ' + esc(d.name) + '"></td>' +
      '<td class="c-type"><span class="file-ico sm ft-' + d.kind + '">' + KIND[d.kind] + '</span></td>' +
      '<td><a class="link bold ws-doc-link" href="' + docHref(d) + '">' + esc(d.name) + '</a><div class="ws-src"><span class="mono">' + d.code + '</span> · ' + esc(SRC[d.src]) +
        (d.miss ? ' <a class="chip chip-error ws-miss" href="' + docHref(d, 'metadata') + '" title="Gán metadata ở Document Detail">Thiếu ' + d.miss + ' metadata bắt buộc</a>' : '') +
        (d.sugg ? ' <a class="chip chip-info ws-miss" href="' + docHref(d, 'metadata') + '" title="Duyệt gợi ý metadata của AI ở Document Detail">' + d.sugg + ' gợi ý metadata từ AI</a>' : '') + '</div></td>' +
      '<td>' + verChip(d) + qdState(d) + '</td>' +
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
    /* empty KB (just created): no documents at all, not a filter miss */
    var none = !DOCS.length, nr = $('[data-doc-noresult]'), pb = $('[data-doc-pend]');
    if (PEND && !pb) { pb = document.createElement('div'); pb.className = 'banner banner-info ws-pend'; pb.setAttribute('data-doc-pend', ''); $('[data-doc-list]').parentNode.insertBefore(pb, $('[data-doc-list]')); }
    if (pb) pb.innerHTML = '<span><b>' + PEND + ' tài liệu đang xử lý' + (WAIT ? ' (chờ ontology hợp lệ)' : '') + '.</b> Sources chỉ hiển thị tài liệu đã xử lý thành công. Theo dõi pipeline ở <a class="link" href="kb-workspace.html?kb=' + encodeURIComponent(kb.id) + '&amp;tab=construction">tab Construction</a>' + (WAIT ? ', hoàn tất <a class="link" href="kb-workspace.html?kb=' + encodeURIComponent(kb.id) + '&amp;tab=quality&amp;qv=ontology">Quality › Ontology</a> để job chạy' : '') + '.</span>';
    $('.empty-title', nr).textContent = none ? (PEND ? 'Chưa có tài liệu xử lý xong' : 'Knowledge Base chưa có tài liệu') : 'Không có tài liệu khớp bộ lọc';
    $('.empty-body', nr).textContent = none ? 'Bấm "Tải tài liệu lên" để thêm tài liệu gốc. Tài liệu kế thừa metadata của KB và đi qua Construction trước khi thành tri thức.' : 'Thử từ khóa khác hoặc bỏ bớt điều kiện lọc.';
    $('[data-clear]', nr).hidden = none; $('[data-doc-up]', nr).hidden = !none;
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
    m.querySelector('[data-m-open]').href = docHref(menuDoc);
    m.querySelector('[data-m-quality]').href = 'kb-workspace.html?kb=' + kb.id + '&tab=quality&qv=content&doc=' + menuDoc.id;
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
    /* documents of a KB created here: the metadata fields of its Metadata Definition */
    var ds = DOCS.filter(function (x) { return ids.indexOf(x.id) !== -1 && x.sid; }), sids = ds.map(function (x) { return x.sid; });
    if (sids.length === 1 && ids.length === 1) { location.href = docHref(ds[0], 'metadata'); return; }
    if (sids.length === ids.length && window.KBSetup) return KBSetup.upload(sids);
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

  function initSources() {
    $('[data-pane="sources"]').hidden = false;
    $('#q-doc').addEventListener('input', function (e) { st.q = e.target.value; st.page = 1; render(); });
    $('#f-src').addEventListener('change', function (e) { st.src = e.target.value; st.page = 1; render(); });
    datePick = ECP_DateRange.mount($('[data-date-range]'), { now: NOW, onChange: function (f, t) { st.from = f; st.to = t; st.page = 1; render(); } });
    $('#f-kind').addEventListener('change', function (e) { st.kind = e.target.value; st.page = 1; render(); });
    $('#f-eff').addEventListener('change', function (e) { st.eff = e.target.value; st.page = 1; render(); });
    $$('[data-clear]').forEach(function (b) { b.addEventListener('click', function () {
      st.q = st.kind = st.eff = st.src = st.from = st.to = ''; st.page = 1; ['#q-doc', '#f-kind', '#f-eff', '#f-src'].forEach(function (x) { $(x).value = ''; }); datePick.clear(); render();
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
    render();
  }

  /* Chỉnh sửa Knowledge Base: the same form as Tạo Knowledge Base (kb-form.js). Owner is read-only here (transfer is its own action).
     Saved through ECP_KB.save; every change is logged to the KB history only after the save succeeded. */
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function names(ids) { return KBAPI.names(ids); }
  function tagName(t) { return typeof t === 'string' ? t : t[1]; }
  function changeLog(before, v) {
    var L = [], info = [];
    if (before.name !== v.name) info.push(['Tên KB', before.name, v.name]);
    if (before.desc !== v.desc) info.push(['Mô tả', before.desc, v.desc]);
    if (before.ontology !== v.ontology) info.push(['Ontology preset', KBAPI.ontName(before.ontology), KBAPI.ontName(v.ontology)]);
    if (!same(before.tags, v.tags)) info.push(['Tags', before.tags.map(tagName).join(', '), v.tags.map(tagName).join(', ')]);
    if (info.length) L.push({ k: 'kb', t: 'Cập nhật thông tin KB', d: 'Sửa ' + info.map(function (x) { return x[0]; }).join(', '), diff: info });
    var bm = {}, vm = {}, md = [];
    before.meta.forEach(function (r) { bm[r[0]] = r[1]; }); v.meta.forEach(function (r) { vm[r[0]] = r[1]; });
    v.meta.forEach(function (r) { if (!(r[0] in bm)) md.push([r[0], '', r[1], 'Thêm']); else if (bm[r[0]] !== r[1]) md.push([r[0], bm[r[0]], r[1], 'Sửa']); });
    before.meta.forEach(function (r) { if (!(r[0] in vm)) md.push([r[0], r[1], '', 'Xóa']); });
    if (md.length) L.push({ k: 'meta', t: 'Cập nhật metadata KB', d: md.map(function (x) { return x[3] + ' ' + x[0]; }).join(', '), diff: md.map(function (x) { return x.slice(0, 3); }) });
    return L;
  }
  function apply(saved) {
    var ontChanged = kb.ontology !== saved.ontology;
    ['name', 'desc', 'tags', 'owners', 'meta', 'ontology'].forEach(function (f) { kb[f] = saved[f]; }); header();
    /* new preset: the KB graph is rebuilt (mock: drop the graph kept in this browser and reload the Graph frame) */
    if (ontChanged) { try { localStorage.removeItem('ecp-kb-graph-' + kb.id); } catch (e) {} var f = $('[data-pane="ontology"] [data-ws-frame]'); if (f && f.src) f.src = FRAME.ontology(); } if (window.KBWS.onKbSaved) window.KBWS.onKbSaved(); }
  function initEdit() {
    $('[data-ws-edit]').addEventListener('click', function () {
      var d = document.createElement('dialog');
      d.className = 'q-dialog kf-dlg'; d.setAttribute('aria-labelledby', 'kf-t');
      d.innerHTML = '<div class="kf-head"><h2 id="kf-t">Chỉnh sửa Knowledge Base</h2><button class="icon-btn" type="button" data-kf-close aria-label="Đóng"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
        '<div class="kf-body">' + KBF.html(kb, 'edit') + '</div><div class="qd-foot kf-foot"><button class="btn btn-secondary" type="button" data-kf-close>Hủy</button><button class="btn btn-primary" type="button" data-kf-ok>Lưu</button></div>';
      document.body.appendChild(d);
      var F = KBF.mount(d, kb, 'edit');
      d.addEventListener('close', function () { d.remove(); });
      $$('[data-kf-close]', d).forEach(function (b) { b.addEventListener('click', function () { d.close(); }); });
      $('[data-kf-ok]', d).addEventListener('click', function () {
        if (!F.check()) return;
        var v = F.values(), before = { name: kb.name, desc: kb.desc || '', ontology: kb.ontology, tags: kb.tags || [], meta: kb.meta || [] };
        if (KBAPI.all().some(function (k) { return k.id !== kb.id && k.name.trim().toLowerCase() === v.name.toLowerCase(); })) return F.error('Đã có Knowledge Base tên "' + v.name + '". Hãy đặt tên khác.', 'name');
        var saved = KBAPI.save(kb.id, { name: v.name, desc: v.desc, ontology: v.ontology, tags: v.tags, meta: v.meta });
        if (!saved) return F.error('Không lưu được thay đổi. Dữ liệu bạn nhập vẫn được giữ, hãy thử lại.');
        changeLog(before, v).forEach(function (e) { KBAPI.addLog(kb.id, e); });
        /* v3: the popup edits the KB's Metadata Definition too */
        var st = KBMD.state(kb); st.meta = v.defs; KBMD.write(kb.id, st); if (window.KBWS.onMetaSaved) window.KBWS.onMetaSaved();
        var ontMsg = before.ontology !== v.ontology ? ' Đã tạo job chạy lại enrichment theo preset ' + KBAPI.ontName(v.ontology) + '.' : '';
        d.close(); apply(saved); toast('Đã lưu thông tin Knowledge Base.' + ontMsg);
      });
      d.showModal(); $('#kf-name', d).focus();
    });
  }
  /* Chuyển quyền sở hữu (Overview › Owner): a separate action. P1 has one Owner per KB; the previous Owner keeps no role. */
  function transferOwner() {
    var cur = (kb.owners || [])[0], d = document.createElement('dialog');
    var opts = KBAPI.KC_ACL.filter(function (id) { return id !== cur; }).map(function (id) { var p = KBAPI.person(id); return '<option value="' + id + '">' + esc(p.name) + ' · ' + esc(p.email) + '</option>'; }).join('');
    d.className = 'q-dialog ws-kb-edit'; d.setAttribute('aria-labelledby', 'to-t');
    d.innerHTML = '<h2 id="to-t">Chuyển quyền sở hữu</h2><p class="qd-body">Owner hiện tại: <b>' + esc(names([cur])) + '</b>. Mỗi Knowledge Base có một Owner; sau khi chuyển, Owner cũ không còn quyền Owner trên KB này.</p>' +
      '<div class="field"><label for="to-p">Owner mới</label><select id="to-p" class="input"><option value="">Chọn người được CI ACL cấp quyền…</option>' + opts + '</select><span class="field-err" data-to-err hidden></span></div>' +
      '<div class="qd-foot"><button class="btn btn-secondary" type="button" data-to-cancel>Hủy</button><button class="btn btn-primary" type="button" data-to-ok>Chuyển quyền</button></div>';
    document.body.appendChild(d);
    d.addEventListener('close', function () { d.remove(); });
    $('[data-to-cancel]', d).addEventListener('click', function () { d.close(); });
    $('[data-to-ok]', d).addEventListener('click', function () {
      var to = $('#to-p', d).value, e = $('[data-to-err]', d);
      if (!to) { e.textContent = 'Chọn Owner mới.'; e.hidden = false; return; }
      var saved = KBAPI.save(kb.id, { owners: [to] });
      if (!saved) { e.textContent = 'Không chuyển được quyền sở hữu. Hãy thử lại.'; e.hidden = false; return; }
      KBAPI.addLog(kb.id, { k: 'people', t: 'Chuyển Owner', d: 'Chuyển quyền sở hữu cho ' + names([to]), diff: [['Owner', names([cur]), names([to])]] });
      d.close(); apply(saved); toast('Đã chuyển quyền sở hữu cho ' + names([to]) + '.');
    });
    d.showModal(); $('#to-p', d).focus();
  }

  /* shared with the Overview and Quality tab scripts (kb-ws-overview.js, kb-ws-quality.js) */
  window.KBWS = { kb: kb, docs: function () { return DOCS; }, NOW: NOW, $: $, $$: $$, esc: esc, num: num, norm: norm, toast: toast, date: date, qs: qs, tab: tab,
    editKb: function () { $('[data-ws-edit]').click(); }, transferOwner: transferOwner, header: header };

  document.addEventListener('DOMContentLoaded', function () {
    header(); initEdit();
    if (qs.get('created')) {   /* just created from the Tạo Knowledge Base modal */
      toast('Đã tạo Knowledge Base "' + kb.name + '". Thiết lập Ontology, Metadata Definition và tài liệu theo phần Thiết lập ban đầu bên dưới, theo thứ tự bất kỳ.');
      try { history.replaceState(null, '', 'kb-workspace.html?kb=' + encodeURIComponent(kb.id) + '&tab=' + tab); } catch (e) {}
    }
    /* the upload button sits in the header, so it works on every tab */
    $$('[data-upload]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); window.KBWS.upload(); }); });
    if (tab === 'sources') initSources();
    else {
      var pane = $('[data-pane="' + tab + '"]'); if (!pane) return;
      pane.hidden = false;
      /* full-height tabs: the pane fills the rest of the viewport */
      if (pane.classList.contains('ws-framepane')) $('#main').classList.add('ws-fill');
      if (FRAME[tab]) $('[data-ws-frame]', pane).src = FRAME[tab]();
      if (window.KBWS[tab]) window.KBWS[tab](pane);
    }
  });
})();
