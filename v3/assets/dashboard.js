/* Overview (dashboard.html): the Knowledge Bases the current user owns.
   KPI tiles (KBs and their status, documents, processing errors, open AI Issues) · my KBs with version / status ·
   work waiting for the user · documents per KB · document processing status · recent activity on my KBs.
   Mock: figures are fixtures below (deterministic per period); KB names and open-work counts come from kb-data.js
   (ECP_KB), Evaluation Lab runs from the browser copy of eval-data.js. A metrics API replaces all of them. */
(function () {
  var P = window.ECP_KB;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var lang = function () { return document.documentElement.lang || 'vi'; };
  var num = function (n, d) { return new Intl.NumberFormat(lang(), { maximumFractionDigits: d || 0 }).format(n); };
  var pct = function (n) { return new Intl.NumberFormat(lang(), { style: 'percent', maximumFractionDigits: 1 }).format(n); };
  /* day + month in the locale's order, always with a slash (vi would otherwise print 01-12) */
  var dshort = function (d) { return new Intl.DateTimeFormat(lang(), { day: '2-digit', month: '2-digit' }).formatToParts(d).filter(function (x) { return x.type !== 'literal'; }).map(function (x) { return x.value; }).join('/'); };
  var dt = function (iso) { var d = new Date(iso); return dshort(d) + ' ' + new Intl.DateTimeFormat(lang(), { hour: '2-digit', minute: '2-digit' }).format(d); };

  /* ---------- fixtures ---------- */
  var DOCS = { 'deposit-khcn': 142, 'unsecured-digital': 64, card: 118, 'credit-corp': 236, 'core-banking': 311, 'faq-digital': 187, 'kyc-aml': 96, hr: 94 };
  var ACT = [
    { at: '2026-12-01T11:20', who: 'Nguyễn Lan', t: 'publish phiên bản v2.4 của "Quy định cấp tín dụng kênh số"', href: 'kb-workspace.html?kb=unsecured-digital&tab=versions' },
    { at: '2026-12-01T10:05', who: 'Hệ thống', t: 'xử lý xong 12 tài liệu mới của KB "Hướng dẫn Core Banking"', href: 'kb-workspace.html?kb=core-banking&tab=construction' },
    { at: '2026-12-01T09:40', who: 'Trần Hà', t: 'gửi duyệt 3 thay đổi Graph của KB "Quy trình tín dụng doanh nghiệp"', href: 'kb-workspace.html?kb=credit-corp&tab=quality' },
    { at: '2026-11-30T10:15', who: 'Hệ thống', t: 'phát hiện 2 tài liệu trùng lặp trong KB "Hồ sơ KYC / AML"', href: 'kb-workspace.html?kb=kyc-aml&tab=quality&qv=issues' },
    { at: '2026-11-29T15:30', who: 'Nguyễn Lan', t: 'publish phiên bản v2.3 của KB "Quy trình tín dụng doanh nghiệp"', href: 'kb-workspace.html?kb=credit-corp&tab=versions' },
    { at: '2026-11-30T16:41', who: 'Nguyễn Lan', t: 'chạy lại câu Q-001 của bộ "Quy định tín dụng kênh số" (RUN-018)', href: 'quality-eval-lab.html?run=RUN-018' },
    { at: '2026-11-30T15:52', who: 'Nguyễn Lan', t: 'lưu bộ câu hỏi "Quy định tín dụng kênh số" v2', href: 'quality-eval-lab.html?set=ES-01' },
    { at: '2026-11-30T14:12', who: 'Phạm Long', t: 'cập nhật Ontology "Tín dụng doanh nghiệp" v2', href: 'config-ontology.html' }
  ];

  /* ---------- KPI tiles: the current owner's Knowledge Bases only ---------- */
  function mine() { var me = P.me() || 'nl'; return P.all().filter(function (k) { return (k.owners || []).indexOf(me) !== -1; }); }
  function docsOf(k) {   /* a KB created here: its uploaded documents (setup state, kb-metadef.js) */
    if (!k.created) return DOCS[k.id] || 0;
    var st = null; try { st = JSON.parse(localStorage.getItem('ecp-v3-setup-' + k.id) || 'null'); } catch (e) {}
    return st && st.docs ? st.docs.filter(function (d) { return d.sub; }).length : 0;
  }
  var ISSUES = { 'credit-corp': 13, 'unsecured-digital': 4, 'kyc-aml': 9 };
  function kpis(kbs) {
    var docs = 0, err = 0, run = 0, iss = 0, on = 0;
    kbs.forEach(function (k) { var c = k.counts || {}; docs += docsOf(k); err += c.error || 0; run += c.processing || 0; iss += ISSUES[k.id] || 0; if (k.active !== false) on++; });
    var T = [
      ['Knowledge Base của tôi', num(kbs.length), on + ' đang hiệu lực · ' + (kbs.length - on) + ' hết hiệu lực', 'ek-overview-grid.html'],
      ['Tài liệu', num(docs), run ? num(run) + ' tài liệu đang xử lý' : 'đã xử lý xong', 'ek-overview-grid.html'],
      ['Tài liệu lỗi xử lý', num(err), err ? 'cần xử lý lại ở tab Construction' : 'không có lỗi', 'ek-overview-grid.html', err ? 'is-down' : ''],
      ['Vấn đề chất lượng mở', num(iss), 'AI Issues cần rà soát ở tab Quality', 'ek-overview-grid.html', iss ? 'is-down' : '']
    ];
    return '<div class="db-kpis">' + T.map(function (t) {
      return '<a class="card db-kpi" href="' + t[3] + '"><span class="db-kpi-l">' + esc(t[0]) + '</span><span class="db-kpi-v">' + t[1] + '</span><span class="db-kpi-s ' + (t[4] || '') + '">' + esc(t[2]) + '</span></a>';
    }).join('') + '</div>';
  }
  /* ---------- table: each KB of the owner with its version, status and what needs attention ---------- */
  function kbTable(kbs) {
    return '<div class="table-scroll"><table class="table db-table"><caption class="sr-only">Knowledge Base của tôi</caption><thead><tr><th scope="col">Knowledge Base</th><th scope="col">Phiên bản</th><th scope="col" class="num">Tài liệu</th><th scope="col">Xử lý</th><th scope="col" class="num">AI Issues</th><th scope="col">Cập nhật</th></tr></thead><tbody>' + kbs.map(function (k) {
      var c = k.counts || {}, on = k.active !== false, h = 'kb-workspace.html?kb=' + encodeURIComponent(k.id);
      return '<tr><td><a class="link bold" href="' + h + '">' + esc(k.name) + '</a><div class="muted text-xs mono">' + esc(k.code || '') + '</div></td>' +
        '<td><a class="chip mono ' + (on ? 'chip-success' : 'chip-neutral') + '" href="' + h + '&amp;tab=versions" title="' + (on ? 'Đang hiệu lực' : 'Hết hiệu lực') + '">' + esc(k.ver || 'v1.0') + '</a></td><td class="num">' + num(docsOf(k)) + '</td>' +
        '<td>' + (c.error ? '<a class="chip chip-error" href="' + h + '&amp;tab=construction">' + c.error + ' lỗi</a> ' : '') + (c.processing ? '<span class="chip chip-info">' + c.processing + ' đang xử lý</span>' : '') + (!c.error && !c.processing ? '<span class="muted text-sm">Ổn định</span>' : '') + '</td>' +
        '<td class="num">' + (ISSUES[k.id] ? '<a class="link" href="' + h + '&amp;tab=quality&amp;qv=issues">' + ISSUES[k.id] + '</a>' : '<span class="muted">0</span>') + '</td><td class="nowrap muted text-sm">' + dt(k.updated || (k.created && k.created.at) || '2026-12-01T09:00') + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  }

  /* ---------- bars: documents per KB (single series, sorted) ---------- */
  function barChart(kbs) {
    var rows = kbs.map(function (k) { return { id: k.id, n: k.name, v: docsOf(k) }; }).sort(function (a, b) { return b.v - a.v; }), max = rows[0] ? rows[0].v : 1;
    return '<ul class="db-bars" aria-label="Số tài liệu theo Knowledge Base">' + rows.map(function (r) {
      return '<li><a class="db-bar-l" href="kb-workspace.html?kb=' + encodeURIComponent(r.id) + '">' + esc(r.n) + '</a><span class="db-bar-t" title="' + esc(r.n) + ': ' + num(r.v) + ' tài liệu"><span class="db-bar" style="width:' + (r.v / max * 100).toFixed(1) + '%"></span></span><span class="db-bar-v">' + num(r.v) + '</span></li>';
    }).join('') + '</ul>';
  }

  /* ---------- processing status (status colors + icon + label) ---------- */
  var ICO = {
    ok: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
    run: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>',
    err: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 2 20h20z"/><path d="M12 10v4M12 17v.5"/></svg>',
    wait: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',
    chev: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>'
  };
  function pipeline(kbs) {
    var c = { done: 0, run: 0, err: 0 }, total = 0;
    kbs.forEach(function (k) { total += docsOf(k); c.run += (k.counts && k.counts.processing) || 0; c.err += (k.counts && k.counts.error) || 0; });
    c.done = total - c.run - c.err;
    var seg = [['done', 'Hoàn tất', 'ok'], ['run', 'Đang xử lý', 'run'], ['err', 'Lỗi', 'err']];
    return '<div class="db-stack" role="img" aria-label="' + seg.map(function (x) { return x[1] + ' ' + c[x[0]]; }).join(', ') + '">' + seg.map(function (x) { return c[x[0]] ? '<span class="db-seg is-' + x[0] + '" style="flex-grow:' + c[x[0]] + '" title="' + x[1] + ': ' + num(c[x[0]]) + '"></span>' : ''; }).join('') + '</div>' +
      '<ul class="db-legend">' + seg.map(function (x) { return '<li class="is-' + x[0] + '">' + ICO[x[2]] + '<span>' + x[1] + '</span><b>' + num(c[x[0]]) + '</b><span class="muted">' + pct(c[x[0]] / total) + '</span></li>'; }).join('') + '</ul>' +
      '<p class="muted text-sm">Parse → chunk → embedding → trích xuất Graph. Tài liệu lỗi được xử lý lại ở tab Xây dựng của từng KB.</p>';
  }

  /* ---------- work waiting for the user (from each KB's counters) ---------- */
  function todo(kbs) {
    var items = [];
    kbs.forEach(function (k) {
      var c = k.counts || {}, h = 'kb-workspace.html?kb=' + encodeURIComponent(k.id);
      if (c.error) items.push([ICO.err, 'is-err', c.error + ' tài liệu lỗi xử lý', k.name, h + '&tab=construction']);
      if (c.pending) items.push([ICO.wait, 'is-wait', c.pending + ' thay đổi chờ duyệt', k.name, h + '&tab=overview']);
      if (c.suggest) items.push([ICO.run, 'is-info', c.suggest + ' đề xuất cập nhật schema', k.name, h + '&tab=ontology']);
    });
    items.sort(function (a, b) { var o = { 'is-err': 0, 'is-wait': 1, 'is-info': 2 }; return o[a[1]] - o[b[1]]; });
    return items.length ? '<ul class="db-todo">' + items.slice(0, 6).map(function (i) { return '<li><a href="' + i[4] + '"><span class="db-todo-i ' + i[1] + '">' + i[0] + '</span><span class="db-todo-t"><b>' + esc(i[2]) + '</b><span class="muted text-sm">' + esc(i[3]) + '</span></span>' + ICO.chev + '</a></li>'; }).join('') + '</ul>' +
      (items.length > 6 ? '<p class="muted text-sm">Và ' + (items.length - 6) + ' việc khác.</p>' : '') : '<p class="muted">Không có việc nào đang chờ.</p>';
  }
  function activity(list) {
    return '<ol class="db-feed">' + list.map(function (a) { return '<li><span class="muted text-sm">' + dt(a.at) + '</span><span><b>' + esc(a.who) + '</b> ' + esc(a.t) + '</span><a class="link text-sm" href="' + a.href + '">Mở</a></li>'; }).join('') + '</ol>';
  }

  /* ---------- page ---------- */
  function render() {
    var root = document.getElementById('db-root'), kbs = mine(), ids = kbs.map(function (k) { return k.id; });
    var act = ACT.filter(function (x) { var m = /kb=([^&]+)/.exec(x.href); return m && ids.indexOf(m[1]) !== -1; });
    root.innerHTML = '<div class="db-head"><div><h1 class="page-title">Overview</h1><p class="muted">Các Knowledge Base bạn là Owner · cập nhật ' + dt('2026-12-01T14:30') + '</p></div></div>' +
      (kbs.length ? kpis(kbs) +
      '<div class="db-grid">' +
        '<section class="card db-card db-wide" aria-labelledby="db-h0"><div class="db-chead"><h2 class="card-title" id="db-h0">Knowledge Base của tôi</h2><a class="link text-sm" href="ek-overview-grid.html">Tất cả KB</a></div>' + kbTable(kbs) + '</section>' +
        '<section class="card db-card" aria-labelledby="db-h2"><div class="db-chead"><h2 class="card-title" id="db-h2">Việc cần xử lý</h2></div>' + todo(kbs) + '</section>' +
        '<section class="card db-card" aria-labelledby="db-h3"><div class="db-chead"><h2 class="card-title" id="db-h3">Tài liệu theo Knowledge Base</h2></div>' + barChart(kbs) + '</section>' +
        '<section class="card db-card" aria-labelledby="db-h4"><div class="db-chead"><h2 class="card-title" id="db-h4">Xử lý tài liệu</h2></div>' + pipeline(kbs) + '</section>' +
        '<section class="card db-card db-wide2" aria-labelledby="db-h7"><div class="db-chead"><h2 class="card-title" id="db-h7">Hoạt động gần đây</h2></div>' + (act.length ? activity(act) : '<p class="muted">Chưa có hoạt động.</p>') + '</section>' +
      '</div>' : '<section class="card empty"><h2 class="empty-title">Bạn chưa là Owner của Knowledge Base nào</h2><p class="empty-body">Tạo Knowledge Base mới để bắt đầu.</p><div class="empty-actions"><a class="btn btn-primary" href="ek-overview-grid.html">Đến Knowledge Base List</a></div></section>');
  }
  document.addEventListener('DOMContentLoaded', render);
})();
