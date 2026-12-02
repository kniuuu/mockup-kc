/* Dashboard (dashboard.html): one page with the state of the whole platform.
   KPI tiles · query volume over time · documents per Knowledge Base · document processing status · knowledge quality ·
   Evaluation Lab runs · work waiting for the user · recent activity.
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
  var dlong = function (d) { return new Intl.DateTimeFormat(lang(), { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }).format(d); };
  var dt = function (iso) { var d = new Date(iso); return dshort(d) + ' ' + new Intl.DateTimeFormat(lang(), { hour: '2-digit', minute: '2-digit' }).format(d); };
  var TODAY = new Date('2026-12-01T12:00:00');
  var PERIOD = 30;
  try { PERIOD = +localStorage.getItem('ecp-dash-period') || 30; } catch (e) {}

  /* ---------- fixtures ---------- */
  var DOCS = { 'deposit-khcn': 142, 'unsecured-digital': 64, card: 118, 'credit-corp': 236, 'core-banking': 311, 'faq-digital': 187, 'kyc-aml': 96, hr: 94 };
  function series(days) {
    var out = [];
    for (var i = days - 1; i >= 0; i--) {
      var d = new Date(TODAY); d.setDate(d.getDate() - i);
      var wd = d.getDay(), base = wd === 0 || wd === 6 ? 610 : 1480, wave = Math.round(Math.sin((days - i) * 1.7) * 140 + ((days - i) * 37 % 90));
      out.push({ d: d, v: base + wave + Math.round((days - i) * 6) });
    }
    return out;
  }
  var PREV = { 7: 0.92, 30: 0.88, 90: 0.81 };
  var ACT = [
    { at: '2026-12-01T11:20', who: 'Nguyễn Lan', t: 'publish phiên bản v2.4 của "Quy định cấp tín dụng kênh số"', href: 'kb-document.html?kb=unsecured-digital&doc=d1&tab=history' },
    { at: '2026-12-01T10:05', who: 'Hệ thống', t: 'xử lý xong 12 tài liệu mới của KB "Hướng dẫn Core Banking"', href: 'kb-workspace.html?kb=core-banking&tab=construction' },
    { at: '2026-12-01T09:40', who: 'Trần Hà', t: 'gửi duyệt 3 thay đổi Graph của KB "Quy trình tín dụng doanh nghiệp"', href: 'kb-workspace.html?kb=credit-corp&tab=ontology' },
    { at: '2026-11-30T16:41', who: 'Nguyễn Lan', t: 'chạy lại câu Q-001 của bộ "Quy định tín dụng kênh số" (RUN-018)', href: 'quality-eval-lab.html?run=RUN-018' },
    { at: '2026-11-30T15:52', who: 'Nguyễn Lan', t: 'lưu bộ câu hỏi "Quy định tín dụng kênh số" v2', href: 'quality-eval-lab.html?set=ES-01' },
    { at: '2026-11-30T14:12', who: 'Phạm Long', t: 'cập nhật Ontology "Tín dụng doanh nghiệp" v2', href: 'config-ontology.html' }
  ];

  /* ---------- KPI tiles ---------- */
  function kpis(s) {
    var kbs = P.all(), docs = 0; kbs.forEach(function (k) { docs += DOCS[k.id] || 0; });
    var q = s.reduce(function (a, x) { return a + x.v; }, 0), prev = Math.round(q * PREV[PERIOD]), dq = (q - prev) / prev;
    var T = [
      ['Knowledge Base', num(kbs.length), 'đang hoạt động', 'ek-overview-list.html'],
      ['Tài liệu', num(docs), '+' + num(PERIOD === 7 ? 36 : PERIOD === 30 ? 148 : 402) + ' trong ' + PERIOD + ' ngày', 'ek-overview-list.html'],
      ['Entity · Relationship', num(18420) + ' · ' + num(41365), 'trong Knowledge Graph', 'knowledge-graph.html'],
      ['Lượt hỏi đáp & tìm kiếm', num(q), (dq >= 0 ? '▲ ' : '▼ ') + pct(Math.abs(dq)) + ' so với ' + PERIOD + ' ngày trước', 'enterprise-search-home.html', dq >= 0 ? 'is-up' : 'is-down'],
      ['Câu trả lời có trích dẫn', pct(0.934), 'trên tổng câu trả lời của Ask', 'enterprise-search-home.html'],
      ['Thời gian phản hồi p95', num(2.8, 1) + ' giây', 'Ask/Agent · mục tiêu ≤ 4 giây', 'enterprise-search-home.html']
    ];
    return '<div class="db-kpis">' + T.map(function (t) {
      return '<a class="card db-kpi" href="' + t[3] + '"><span class="db-kpi-l">' + esc(t[0]) + '</span><span class="db-kpi-v">' + t[1] + '</span><span class="db-kpi-s ' + (t[4] || '') + '">' + esc(t[2]) + '</span></a>';
    }).join('') + '</div>';
  }

  /* ---------- line: queries per day (single series, crosshair + tooltip) ---------- */
  function lineChart(box, s) {
    var W = Math.max(280, box.clientWidth), H = 220, L = 44, R = 12, T = 12, B = 28, max = Math.max.apply(null, s.map(function (x) { return x.v; }));
    var top = Math.ceil(max / 500) * 500, x = function (i) { return L + (W - L - R) * (s.length === 1 ? 0 : i / (s.length - 1)); }, y = function (v) { return T + (H - T - B) * (1 - v / top); };
    var grid = '', ticks = [0, top / 2, top];
    ticks.forEach(function (t) { grid += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(t) + '" y2="' + y(t) + '" class="db-gl"/><text x="' + (L - 8) + '" y="' + (y(t) + 4) + '" class="db-axis" text-anchor="end">' + num(t) + '</text>'; });
    var step = Math.ceil(s.length / 6), xl = '';
    s.forEach(function (p, i) { if (i % step === 0 || i === s.length - 1) xl += '<text x="' + x(i) + '" y="' + (H - 8) + '" class="db-axis" text-anchor="middle">' + dshort(p.d) + '</text>'; });
    var path = s.map(function (p, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1); }).join(' ');
    var area = path + ' L' + x(s.length - 1) + ' ' + y(0) + ' L' + x(0) + ' ' + y(0) + ' Z';
    box.innerHTML = '<svg class="db-svg" width="' + W + '" height="' + H + '" role="img" aria-label="Lượt hỏi đáp và tìm kiếm mỗi ngày, ' + PERIOD + ' ngày gần nhất">' + grid + xl +
      '<path d="' + area + '" class="db-area"/><path d="' + path + '" class="db-line"/><line class="db-cross" y1="' + T + '" y2="' + y(0) + '" hidden/><circle class="db-dot" r="4" hidden/>' +
      '<rect class="db-hit" x="' + L + '" y="' + T + '" width="' + (W - L - R) + '" height="' + (H - T - B) + '"/></svg><div class="db-tip" role="status" hidden></div>';
    var svg = $('svg', box), tip = $('.db-tip', box), cross = $('.db-cross', box), dot = $('.db-dot', box);
    function show(i) {
      var p = s[i]; cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(p.v));
      cross.hidden = dot.hidden = tip.hidden = false;
      tip.innerHTML = '<b>' + num(p.v) + '</b> lượt<br><span>' + dlong(p.d) + '</span>';
      var left = Math.min(Math.max(x(i) - 60, 0), W - 130); tip.style.left = left + 'px'; tip.style.top = Math.max(y(p.v) - 64, 0) + 'px';
    }
    function hide() { cross.hidden = dot.hidden = tip.hidden = true; }
    var hit = $('.db-hit', box);
    hit.addEventListener('pointermove', function (e) { var r = svg.getBoundingClientRect(), px = e.clientX - r.left; show(Math.round((px - L) / ((W - L - R) / Math.max(1, s.length - 1)))); });
    hit.addEventListener('pointerleave', hide);
  }

  /* ---------- bars: documents per KB (single series, sorted) ---------- */
  function barChart(kbs) {
    var rows = kbs.map(function (k) { return { id: k.id, n: k.name, v: DOCS[k.id] || 0 }; }).sort(function (a, b) { return b.v - a.v; }), max = rows[0] ? rows[0].v : 1;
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
    kbs.forEach(function (k) { total += DOCS[k.id] || 0; c.run += (k.counts && k.counts.processing) || 0; c.err += (k.counts && k.counts.error) || 0; });
    c.done = total - c.run - c.err;
    var seg = [['done', 'Hoàn tất', 'ok'], ['run', 'Đang xử lý', 'run'], ['err', 'Lỗi', 'err']];
    return '<div class="db-stack" role="img" aria-label="' + seg.map(function (x) { return x[1] + ' ' + c[x[0]]; }).join(', ') + '">' + seg.map(function (x) { return c[x[0]] ? '<span class="db-seg is-' + x[0] + '" style="flex-grow:' + c[x[0]] + '" title="' + x[1] + ': ' + num(c[x[0]]) + '"></span>' : ''; }).join('') + '</div>' +
      '<ul class="db-legend">' + seg.map(function (x) { return '<li class="is-' + x[0] + '">' + ICO[x[2]] + '<span>' + x[1] + '</span><b>' + num(c[x[0]]) + '</b><span class="muted">' + pct(c[x[0]] / total) + '</span></li>'; }).join('') + '</ul>' +
      '<p class="muted text-sm">Parse → chunk → embedding → trích xuất Graph. Tài liệu lỗi được xử lý lại ở tab Xây dựng của từng KB.</p>';
  }

  /* ---------- quality + evaluation ---------- */
  function quality() {
    var Q = [['Cao', 7, 'chip-error'], ['Trung bình', 15, 'chip-warning'], ['Thấp', 9, 'chip-success']];
    return '<ul class="db-qual">' + Q.map(function (q) { return '<li><span class="chip ' + q[2] + '">' + q[0] + '</span><b>' + q[1] + '</b><span class="muted text-sm">vấn đề mở</span></li>'; }).join('') + '</ul>' +
      '<p class="muted text-sm">Quan hệ sai, thực thể trùng, thiếu bằng chứng nguồn, vi phạm ontology… trên toàn bộ KB. Xem chi tiết ở tab Quality của từng KB.</p>';
  }
  function evalRuns() {
    var st = null; try { st = JSON.parse(localStorage.getItem('ecp-eval-v1') || 'null'); } catch (e) {}
    var D = window.EVAL_DATA; if (!st && D) st = { sets: D.SETS, runs: D.RUNS, questions: D.QUESTIONS };
    if (!st) return '<p class="muted">Chưa có lượt chạy.</p>';
    var runs = st.runs.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 4);
    /* same rule as Evaluation Lab: a failed criterion → Không đạt; all configured criteria passed → Đạt; else Chưa đánh giá */
    function outcome(x, q) {
      var rf = q.src && !x.ret.some(function (c) { return c.doc === q.src.doc && (!q.src.chunk || c.chunk === q.src.chunk); }), a = x.grade && x.grade.a;
      return rf || a === 'fail' ? 'fail' : a === 'pass' ? 'pass' : 'pending';
    }
    return '<table class="table db-table"><caption class="sr-only">Lượt chạy kiểm thử gần nhất</caption><thead><tr><th scope="col">Lượt chạy</th><th scope="col">Bộ câu hỏi</th><th scope="col">Kết quả</th></tr></thead><tbody>' + runs.map(function (r) {
      var set = st.sets.filter(function (x) { return x.id === r.set; })[0] || { name: r.set }, c = { pass: 0, fail: 0, pending: 0, error: 0 };
      r.results.forEach(function (x) {
        var q = (st.questions[x.qid] || []).filter(function (z) { return z.r === x.r; })[0];
        var o = x.st === 'error' ? 'error' : x.st === 'queued' ? 'pending' : q ? outcome(x, q) : 'pending'; c[o] = (c[o] || 0) + 1;
      });
      var txt = [['pass', 'Đạt'], ['fail', 'Không đạt'], ['pending', 'Chưa đánh giá'], ['error', 'Lỗi chạy']].filter(function (k) { return c[k[0]]; }).map(function (k) { return c[k[0]] + ' ' + k[1]; }).join(' · ');
      var cls = c.fail ? 'chip-error' : c.error ? 'chip-warning' : c.pass ? 'chip-success' : 'chip-neutral';
      return '<tr><td><a class="link" href="quality-eval-lab.html?run=' + r.id + '">' + r.id + '</a><div class="muted text-sm">' + dt(r.at) + '</div></td><td>' + esc(set.name) + ' <span class="muted text-sm">v' + r.v + '</span></td><td><span class="chip ' + cls + ' db-sum">' + txt + '</span></td></tr>';
    }).join('') + '</tbody></table>';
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
  function activity() {
    return '<ol class="db-feed">' + ACT.map(function (a) { return '<li><span class="muted text-sm">' + dt(a.at) + '</span><span><b>' + esc(a.who) + '</b> ' + esc(a.t) + '</span><a class="link text-sm" href="' + a.href + '">Mở</a></li>'; }).join('') + '</ol>';
  }

  /* ---------- page ---------- */
  function render() {
    var root = document.getElementById('db-root'), kbs = P.all(), s = series(PERIOD);
    root.innerHTML = '<div class="db-head"><div><h1 class="page-title">Dashboard</h1><p class="muted">Tổng quan toàn hệ thống MSB Context Platform · cập nhật ' + dt('2026-12-01T14:30') + '</p></div>' +
      '<div class="segmented" role="group" aria-label="Khoảng thời gian">' + [7, 30, 90].map(function (d) { return '<button type="button" data-p="' + d + '" aria-pressed="' + (d === PERIOD) + '">' + d + ' ngày</button>'; }).join('') + '</div></div>' +
      kpis(s) +
      '<div class="db-grid">' +
        '<section class="card db-card db-wide" aria-labelledby="db-h1"><div class="db-chead"><h2 class="card-title" id="db-h1">Lượt hỏi đáp & tìm kiếm mỗi ngày</h2><span class="muted text-sm">Ask/Agent + Enterprise Search · ' + PERIOD + ' ngày</span></div><div class="db-chart" data-line></div>' +
          '<details class="db-tv"><summary>Xem dạng bảng</summary><table class="table db-table"><thead><tr><th scope="col">Ngày</th><th scope="col" class="num">Lượt</th></tr></thead><tbody>' + s.slice().reverse().map(function (p) { return '<tr><td>' + dlong(p.d) + '</td><td class="num">' + num(p.v) + '</td></tr>'; }).join('') + '</tbody></table></details></section>' +
        '<section class="card db-card" aria-labelledby="db-h2"><div class="db-chead"><h2 class="card-title" id="db-h2">Việc cần xử lý</h2></div>' + todo(kbs) + '</section>' +
        '<section class="card db-card" aria-labelledby="db-h3"><div class="db-chead"><h2 class="card-title" id="db-h3">Tài liệu theo Knowledge Base</h2><a class="link text-sm" href="ek-overview-list.html">Tất cả KB</a></div>' + barChart(kbs) + '</section>' +
        '<section class="card db-card" aria-labelledby="db-h4"><div class="db-chead"><h2 class="card-title" id="db-h4">Xử lý tài liệu</h2></div>' + pipeline(kbs) + '</section>' +
        '<section class="card db-card" aria-labelledby="db-h5"><div class="db-chead"><h2 class="card-title" id="db-h5">Chất lượng tri thức</h2></div>' + quality() + '</section>' +
        '<section class="card db-card" aria-labelledby="db-h6"><div class="db-chead"><h2 class="card-title" id="db-h6">Evaluation Lab</h2><a class="link text-sm" href="quality-eval-lab.html">Bộ câu hỏi</a></div>' + evalRuns() + '</section>' +
        '<section class="card db-card db-wide2" aria-labelledby="db-h7"><div class="db-chead"><h2 class="card-title" id="db-h7">Hoạt động gần đây</h2></div>' + activity() + '</section>' +
      '</div>';
    lineChart($('[data-line]', root), s);
    root.querySelectorAll('[data-p]').forEach(function (b) { b.addEventListener('click', function () { PERIOD = +b.getAttribute('data-p'); try { localStorage.setItem('ecp-dash-period', PERIOD); } catch (e) {} render(); }); });
  }
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { var b = $('[data-line]'); if (b) lineChart(b, series(PERIOD)); }, 150); });
  document.addEventListener('DOMContentLoaded', render);
})();
