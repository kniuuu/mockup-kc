/* KB workspace · tab Overview: 4 size cards, KB information, change history timeline.
   Mock only: knowledge counts, packages and the sample activity log are fixtures below (no API yet); documents come from the Document tab list.
   History = changes saved in this browser (ECP_KB.logOf: create KB, metadata, Owner / Steward, with before → after) + the sample log
   (sample KBs only; a KB created here starts with its own "Tạo Knowledge Base" entry). */
(function () {
  /* knowledge size and published packages per KB (fixture); KBs without an entry use 'default' */
  var STATS = {
    'credit-corp': { chunks: 318, entities: 146, rels: 212, pkgs: { Wiki: 2, FAQ: 3, Playbook: 1 } },
    'unsecured-digital': { chunks: 42, entities: 28, rels: 16, pkgs: { Wiki: 2, FAQ: 3, Playbook: 1 } },
    default: { chunks: 96, entities: 54, rels: 61, pkgs: { Wiki: 1, FAQ: 2, Playbook: 0 } },
    empty: { chunks: 0, entities: 0, rels: 0, pkgs: {} }
  };
  function stats() { return P.isEmpty(K) ? STATS.empty : STATS[K.id] || STATS.default; }
  /* activity kinds: filter label + timeline dot colour */
  var KIND = {
    meta: ['Metadata', 'is-meta'], content: ['Nội dung parse', 'is-content'], doc: ['Tài liệu', 'is-doc'],
    kb: ['Thông tin KB', 'is-kb'], people: ['Người phụ trách', 'is-people'], publish: ['Phiên bản', 'is-publish']
  };
  var LOG = [
    { k: 'meta', t: 'Cập nhật metadata', d: 'Thêm metadata: Phòng ban = Khối Tín dụng', at: '2026-11-30T14:32', by: 'nl' },
    { k: 'content', t: 'Chỉnh sửa nội dung parse', d: 'Cập nhật Điều 2. Đối tượng khách hàng', at: '2026-11-29T16:20', by: 'th' },
    { k: 'doc', t: 'Thêm văn bản', d: 'Thêm tài liệu: Quy định về hạn mức tín dụng', at: '2026-11-29T10:15', by: 'nh' },
    { k: 'kb', t: 'Cập nhật thông tin KB', d: 'Sửa mô tả và cập nhật Tags', at: '2026-11-28T09:45', by: 'nl' },
    { k: 'publish', t: 'Publish phiên bản v2.3', d: 'Cập nhật phiên bản mới', at: '2026-11-27T17:30', by: 'th' },
    { k: 'doc', t: 'Gỡ văn bản', d: 'Gỡ tài liệu: Phụ lục 01 (đã thay bằng Phụ lục 02)', at: '2026-11-25T11:05', by: 'tt' },
    { k: 'content', t: 'Hiệu chỉnh quan hệ', d: 'Sửa quan hệ Điều 9 → Hồ sơ chứng minh doanh thu', at: '2026-11-21T15:40', by: 'tt' },
    { k: 'publish', t: 'Publish phiên bản v2.2', d: 'Sửa ngày hiệu lực Điều 11, thêm tag Thẩm định tín dụng', at: '2026-10-15T09:20', by: 'th' }
  ];
  var W, K, P = window.ECP_KB, f = '';

  function when(iso, live) {
    var d = new Date(iso), n = live ? new Date() : W.NOW, day = 864e5, a = new Date(d.getFullYear(), d.getMonth(), d.getDate()), b = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    var hm = new Intl.DateTimeFormat(document.documentElement.lang || 'vi', { hour: '2-digit', minute: '2-digit' }).format(d);
    var diff = Math.round((b - a) / day);
    return (diff === 0 ? 'Hôm nay' : diff === 1 ? 'Hôm qua' : new Intl.DateTimeFormat(document.documentElement.lang || 'vi', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d)) + ', ' + hm;
  }
  function person(id) { var p = P.person(id); return p ? '<span class="person"><span class="av" aria-hidden="true">' + p.ini + '</span><span>' + W.esc(p.name) + '</span></span>' : '—'; }
  function people(ids) { return '<span class="ov-people">' + ids.map(person).join('') + '</span>'; }

  function cards() {
    var s = stats(), docs = W.docs(), on = docs.filter(function (d) { return d.eff === 'on'; }).length, pg = !P.isEmpty(K) && window.ECP_V3KG ? ECP_V3KG.published(K.id).G : null;
    if (pg) s = { chunks: s.chunks, entities: pg.nodes.length, rels: pg.edges.length }; /* v3: counts of the Published Graph */
    var c = [
      ['is-doc', '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>', docs.length, 'Tài liệu', on + ' có hiệu lực'],
      ['is-chunk', '<path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>', s.chunks, 'Chunk', ''],
      ['is-entity', '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><circle cx="12" cy="12" r="2.5"/><path d="M8 8l2 2M16 8l-2 2M8 16l2-2M16 16l-2-2"/>', s.entities, 'Entity', ''],
      ['is-rel', '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', s.rels, 'Relationship', '']
    ];
    return '<div class="ov-cards">' + c.map(function (x) {
      return '<div class="card ov-card ' + x[0] + '"><span class="ov-ico"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + x[1] + '</svg></span><span class="ov-num"><b class="tnum">' + W.num(x[2]) + '</b><span>' + x[3] + (x[4] ? ' <span class="muted">· ' + x[4] + '</span>' : '') + '</span></span></div>';
    }).join('') + '</div>';
  }
  /* v3: where the KB stands in the flow Sources → Construction → Quality → Published Graph */
  function status() {
    var q = encodeURIComponent(K.id), run = null, g = null, issues = window.KBWS.qualityOpen && !P.isEmpty(K) ? window.KBWS.qualityOpen() : 0;
    try { run = JSON.parse(localStorage.getItem('ecp-v3-up-' + K.id) || 'null'); g = JSON.parse(localStorage.getItem('ecp-kb-graph-' + K.id) || 'null'); } catch (e) {}
    var pub = window.ECP_V3KG ? ECP_V3KG.published(K.id) : null, pend = g && g.GD && JSON.stringify(g.GD) !== JSON.stringify(g.GP);
    var job = run ? (run.done ? '<span class="chip chip-success">Hoàn tất</span> ' + run.id + ' · ' + run.files.length + ' tài liệu' : '<span class="chip chip-info">Đang chạy</span> ' + run.id)
      : P.isEmpty(K) ? (W.docs().length ? '<span class="chip chip-warning">Chờ chạy</span> ' + W.docs().length + ' tài liệu chưa xử lý' : '<span class="chip chip-neutral">Chưa có tài liệu</span>') : '<span class="chip chip-success">Hoàn tất</span> Lần xử lý gần nhất 30/11/2026';
    var c = [
      ['Construction', job, 'construction', 'Xem tiến trình'],
      ['Quality', P.isEmpty(K) ? '<span class="muted">Chưa có dữ liệu</span>' : issues ? '<span class="chip chip-error">' + issues + ' vấn đề mở</span> ' + (pend ? '· Candidate có thay đổi chưa publish' : '') : '<span class="chip chip-success">Không còn vấn đề mở</span>', 'quality&qv=' + (issues ? 'issues' : 'graph'), 'Mở Quality'],
      ['Published Graph', P.isEmpty(K) || !pub ? '<span class="muted">Chưa publish</span>' : '<span class="mono">' + W.esc(pub.ver) + '</span> · ' + pub.G.nodes.length + ' entity · ' + pub.G.edges.length + ' relationship', 'explorer&ev=graph', 'Xem (chỉ đọc)']
    ];
    return '<div class="ov-status">' + c.map(function (x) { return '<div class="card ov-st"><span class="muted text-sm">' + x[0] + '</span><span>' + x[1] + '</span><a class="link text-sm" href="kb-workspace.html?kb=' + q + '&tab=' + x[2] + '">' + x[3] + ' →</a></div>'; }).join('') + '</div>';
  }
  function info() {
    var s = stats(), n = 0; for (var k in s.pkgs) n += s.pkgs[k];
    var P0 = window.ECP_KB, dom = P0.DOMAINS.filter(function (x) { return x.id === K.domain; })[0] || P0.DOMAINS[0], meta = K.meta || [];
    var rows = [
      ['KB ID', '<span class="ov-code"><span class="mono">' + W.esc(K.code) + '</span><button class="icon-btn is-sm" type="button" data-ov-copy title="Sao chép KB ID" aria-label="Sao chép KB ID"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg></button></span>'],
      ['Knowledge Domain', W.esc(dom.name)],
      ['Ontology', W.esc(P0.ontName(K.ontology))],
      ['Mô tả', K.desc ? W.esc(K.desc) : '<span class="muted">—</span>'],
      ['Tags', (K.tags || []).length ? '<span class="ov-tags">' + P.tagsHtml(K) + '</span>' : '<span class="muted">—</span>'],
      ['Phiên bản', '<span class="mono">' + W.esc(K.ver) + '</span>'],
      ['Nguồn', !(K.srcs || []).length ? '<span class="muted">Chưa có nguồn</span>' : '<span class="ov-src" title="' + W.esc((K.srcs || []).join('\n')) + '">' + (K.srcs || []).length + ' nguồn</span><div class="ov-srclist">' + (K.srcs || []).map(function (x) { return '<span class="mono">' + W.esc(x) + '</span>'; }).join('') + '</div>'],
      ['Package', n ? '<b class="tnum">' + n + '</b><span class="ov-pk">' + Object.keys(s.pkgs).map(function (k) { return k + ' ' + s.pkgs[k]; }).join(' · ') + '</span>' : '<span class="muted">Chưa có package</span>'],
      ['Metadata', meta.length ? '<span class="ov-meta">' + meta.map(function (r) { return '<span class="ov-mk">' + W.esc(r[0]) + '</span><span>' + ECP_MI.fmtLabel(r[0], r[1]) + '</span>'; }).join('') + '</span><span class="muted text-xs">Tài liệu kế thừa các giá trị này.</span>' : '<span class="muted">—</span>'],
      ['Owner', '<span class="ov-owner">' + people(K.owners || []) + '</span>'],
      ['Workspace', window.ECP_Share ? W.esc(ECP_Share.workspaceOf(K.id).name) + ' <span class="muted">· CI</span>' : '—'],
      ['Quyền truy cập', window.ECP_Share ? (ECP_Share.kbAccess(K.id).general === 'workspace' ? 'Workspace <span class="muted">· mọi thành viên Workspace</span>' : 'Restricted <span class="muted">· Owner và người được chia sẻ</span>') : '—']
    ];
    return '<section class="card ov-panel"><div class="ov-phead"><h2>Thông tin Knowledge Base</h2><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-ov-edit>Chỉnh sửa</button></div>' +
      '<dl class="ov-kv">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl></section>';
  }
  function diff(x) {
    if (!x.diff || !x.diff.length) return '';
    return '<dl class="ov-diff">' + x.diff.map(function (r) {
      return '<dt>' + W.esc(r[0]) + '</dt><dd>' + (r[1] ? '<span class="ov-before">' + W.esc(r[1]) + '</span> → ' : '') + (r[2] ? '<span class="ov-after">' + W.esc(r[2]) + '</span>' : '<span class="muted">(đã xóa)</span>') + '</dd>';
    }).join('') + '</dl>';
  }
  function history() {
    var live = P.logOf(K.id).map(function (x) { x.live = true; return x; });
    var list = live.concat(K.created ? [] : LOG).filter(function (x) { return !f || x.k === f; });
    return '<section class="card ov-panel"><div class="ov-phead"><h2>Lịch sử thay đổi</h2><span class="grow"></span><label class="sr-only" for="ov-f">Lọc hoạt động</label>' +
      '<select id="ov-f" class="input input-sm ov-filter" data-ov-f><option value="">Tất cả hoạt động</option>' + Object.keys(KIND).map(function (k) { return '<option value="' + k + '"' + (f === k ? ' selected' : '') + '>' + KIND[k][0] + '</option>'; }).join('') + '</select></div>' +
      (list.length ? '<ol class="ov-tl">' + list.map(function (x) {
        return '<li><span class="ov-dot ' + KIND[x.k][1] + '" aria-hidden="true"></span><div class="ov-what"><b>' + W.esc(x.t) + '</b><span class="muted">' + W.esc(x.d) + '</span>' + diff(x) + '</div>' +
          '<time class="ov-when tnum muted" datetime="' + x.at + '">' + when(x.at, x.live) + '</time><span class="ov-who">' + person(x.by) + '</span></li>';
      }).join('') + '</ol>' : '<p class="muted ov-empty">Không có hoạt động thuộc loại này.</p>') + '</section>';
  }
  function render(pane) {
    pane.innerHTML = (window.KBSetup ? KBSetup.checklist(K) : '') + cards() + status() + '<div class="ov-grid">' + info() + history() + '</div>';
  }
  window.KBWS.overview = function (pane) {
    W = window.KBWS; K = W.kb;
    render(pane);
    pane.addEventListener('change', function (e) { if (e.target.matches('[data-ov-f]')) { f = e.target.value; render(pane); pane.querySelector('[data-ov-f]').focus(); } });
    pane.addEventListener('click', function (e) { if (e.target.closest('[data-ov-edit]')) W.editKb(); if (e.target.closest('[data-ov-owner]')) W.transferOwner();
      if (e.target.closest('[data-ov-copy]')) { try { navigator.clipboard.writeText(K.code).catch(function () {}); } catch (x) {} W.toast('Đã sao chép KB ID'); } });
    W.onKbSaved = function () { render(pane); };
    W.refreshOverview = function () { render(pane); };
  };
})();
