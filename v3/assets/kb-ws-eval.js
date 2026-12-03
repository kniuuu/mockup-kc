/* KB workspace (v3) · tab Evaluation: measures the Explorer API capabilities of this KB.
   ?vv=cases   Dataset & Test Cases: datasets, questions (each tied to one API capability), add by hand or suggest from a document
   ?vv=golden  Golden Set: curated reference questions + expected results, run repeatedly, compare with the previous run
   ?vv=results Tiêu chí & Kết quả: the criteria (metrics) in plain words, on / off with a passing score, and the result per question
   Question detail (drawer): expected vs actual, Pass / Fail, metrics, retrieved chunks, citations, and View Visualization
   (opens Quality › Candidate Graph in a new tab focused on the question's main entity).
   Mock: EVAL_V3 fixtures, kept per KB in localStorage ecp-v3-eval-<kb> (reset with ?mock=reset); runs are simulated against
   the KB's published graph (ECP_V3KG), so a fix published from Quality changes the next run. */
(function () {
  var W, pane, sub, E = window.EVAL_V3, K = window.ECP_V3KG, P = window.ECP_KB, S, KEY;
  var f = { cap: '', q: '', ds: 'DS-01' }, runSel = null;
  var SUB = [['cases', 'Dataset & Test Cases'], ['golden', 'Golden Set'], ['results', 'Tiêu chí & Kết quả']];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function load() {
    var s = null; try { if (W.qs.get('mock') === 'reset') localStorage.removeItem(KEY); s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    S = s || { questions: clone(E.QUESTIONS), runs: clone(E.RUNS), datasets: clone(E.DATASETS), seq: 10, rseq: 14 };
    /* a KB created in this browser: only the run made right after its first Publish (no older baseline) */
    if (!s && W.kb.created) { S.runs = S.runs.slice(0, 1); S.runs[0].at = new Date(Date.now() - 6e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function esc(s) { return W.esc(s == null ? '' : s); }
  function q(id) { return S.questions.filter(function (x) { return x.id === id; })[0]; }
  function ds() { return S.datasets.filter(function (d) { return d.id === f.ds; })[0] || S.datasets[0]; }
  function latest() { return S.runs[0]; }
  function capChip(c) { return '<span class="chip ev-cap is-' + E.CAP[c].g.toLowerCase() + '">' + E.CAP[c].l + '</span>'; }
  function stChip(r) { return !r ? '<span class="chip chip-neutral">Chưa chạy</span>' : r.st === 'pass' ? '<span class="chip chip-success">Pass</span>' : '<span class="chip chip-error">Fail</span>'; }
  function pct(v) { return v == null ? '—' : new Intl.NumberFormat(document.documentElement.lang || 'vi', { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(v); }
  function star(on) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"' + (on ? ' fill="currentColor"' : '') + '/></svg>'; }
  function metricDef(id) { return E.METRICS.filter(function (m) { return m.id === id; })[0]; }

  function nav() {
    return '<nav class="qh-nav" role="tablist" aria-label="Evaluation">' + SUB.map(function (s) { return '<button type="button" role="tab" data-vv="' + s[0] + '" aria-selected="' + (s[0] === sub) + '">' + s[1] + (s[0] === 'golden' ? ' <span class="chip chip-neutral">' + S.questions.filter(function (x) { return x.golden; }).length + '</span>' : '') + '</button>'; }).join('') +
      '<span class="grow"></span><span class="muted text-sm">Published Graph ' + K.published(W.kb.id).ver + '</span><button type="button" class="btn btn-primary btn-sm" data-ev-run>Chạy đánh giá</button></nav>';
  }

  /* ---------- Dataset & Test Cases ---------- */
  function cases() {
    var d = ds(), list = S.questions.filter(function (x) { return d.qs.indexOf(x.id) !== -1; }), n = W.norm(f.q.trim()), r = latest();
    var counts = {}; list.forEach(function (x) { counts[x.cap] = (counts[x.cap] || 0) + 1; });
    var rows = list.filter(function (x) { return (!f.cap || x.cap === f.cap) && (!n || W.norm(x.q + ' ' + x.id).indexOf(n) !== -1); });
    return '<div class="ev-dsbar card"><label class="sr-only" for="ev-ds">Dataset</label><select id="ev-ds" class="input input-sm" data-ev-ds>' + S.datasets.map(function (x) { return '<option value="' + x.id + '"' + (x.id === d.id ? ' selected' : '') + '>' + esc(x.name) + ' (' + x.qs.length + ')</option>'; }).join('') + '</select>' +
        '<span class="muted text-sm">' + esc(d.desc) + '</span><span class="grow"></span><button type="button" class="btn btn-ghost btn-sm" data-ev-newds>+ Tạo dataset</button></div>' +
      '<div class="ev-tools"><div class="ev-caps" role="group" aria-label="Lọc theo API">' + [['', 'Tất cả', list.length]].concat(Object.keys(E.CAP).map(function (c) { return [c, E.CAP[c].l, counts[c] || 0]; })).map(function (c) { return '<button type="button" class="qa-pill" data-ev-cap="' + c[0] + '" aria-pressed="' + (f.cap === c[0]) + '">' + c[1] + ' <b class="tnum">' + c[2] + '</b></button>'; }).join('') + '</div>' +
        '<span class="grow"></span><input class="input input-sm" type="search" placeholder="Tìm câu hỏi" aria-label="Tìm câu hỏi" data-ev-q value="' + esc(f.q) + '"><button type="button" class="btn btn-secondary btn-sm" data-ev-suggest>Gợi ý từ tài liệu</button><button type="button" class="btn btn-secondary btn-sm" data-ev-add>+ Câu hỏi</button></div>' +
      '<section class="card"><div class="table-scroll"><table class="table ev-table"><caption class="sr-only">Câu hỏi kiểm thử</caption><thead><tr><th scope="col">ID</th><th scope="col">Câu hỏi</th><th scope="col">API</th><th scope="col">Kết quả kỳ vọng</th><th scope="col">Golden</th><th scope="col">Lần chạy gần nhất</th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (x) {
        return '<tr data-ev-open="' + x.id + '" tabindex="0"><td class="mono nowrap">' + x.id + '</td><td><b>' + esc(x.q) + '</b></td><td>' + capChip(x.cap) + '</td><td class="text-sm ev-ref">' + esc(x.ref) + '</td>' +
          '<td><button type="button" class="icon-btn ev-star' + (x.golden ? ' is-on' : '') + '" data-ev-gold="' + x.id + '" aria-pressed="' + !!x.golden + '" aria-label="Golden Set: ' + esc(x.id) + '" title="' + (x.golden ? 'Bỏ khỏi Golden Set' : 'Đưa vào Golden Set') + '">' + star(x.golden) + '</button></td><td>' + stChip(r && r.res[x.id]) + '</td></tr>';
      }).join('') : '<tr><td colspan="6" class="muted">Không có câu hỏi khớp bộ lọc.</td></tr>') + '</tbody></table></div></section>';
  }

  /* ---------- Golden Set ---------- */
  function golden() {
    var G = S.questions.filter(function (x) { return x.golden; }), a = S.runs[0], b = S.runs[1];
    return '<div class="qh-note">Golden Set là bộ câu hỏi tham chiếu đã được duyệt, có kết quả kỳ vọng cố định, dùng làm chuẩn so sánh giữa các lần chạy. Đánh dấu ★ ở Dataset & Test Cases để thêm câu hỏi.</div>' +
      '<div class="ev-gtools"><b>' + G.length + ' câu hỏi</b><span class="muted text-sm">' + Object.keys(E.CAP).map(function (c) { var n = G.filter(function (x) { return x.cap === c; }).length; return n ? E.CAP[c].l + ' ' + n : ''; }).filter(Boolean).join(' · ') + '</span><span class="grow"></span><button type="button" class="btn btn-primary btn-sm" data-ev-rungold>Chạy Golden Set</button></div>' +
      '<section class="card"><div class="table-scroll"><table class="table ev-table"><thead><tr><th>ID</th><th>Câu hỏi</th><th>API</th><th>Kết quả kỳ vọng (tham chiếu)</th><th>' + (b ? b.id : '') + '</th><th>' + (a ? a.id : '') + '</th></tr></thead><tbody>' +
      G.map(function (x) {
        return '<tr><td class="mono nowrap"><button type="button" class="kd-linkbtn" data-ev-open="' + x.id + '">' + x.id + '</button></td><td>' + esc(x.q) + '</td><td>' + capChip(x.cap) + '</td>' +
          '<td><textarea class="textarea input-sm ev-refedit" rows="2" data-ev-ref="' + x.id + '" aria-label="Kết quả kỳ vọng ' + x.id + '">' + esc(x.ref) + '</textarea></td><td>' + stChip(b && b.res[x.id]) + '</td><td>' + stChip(a && a.res[x.id]) + '</td></tr>';
      }).join('') + '</tbody></table></div><div class="ev-gfoot"><span class="muted text-sm" data-ev-refst></span><button type="button" class="btn btn-secondary btn-sm" data-ev-refsave disabled>Lưu kết quả kỳ vọng</button></div></section>' +
      (a && b ? '<section class="card ev-cmp"><h3>So sánh ' + a.id + ' với ' + b.id + ' trên Golden Set</h3>' + compare(a, b, G) + '</section>' : '');
  }
  function avg(run, ids, m) {
    var v = ids.map(function (i) { return run.res[i] && run.res[i].m[m]; }).filter(function (x) { return x != null; });
    return v.length ? v.reduce(function (s, x) { return s + x; }, 0) / v.length : null;
  }
  function compare(a, b, list) {
    var ids = list.map(function (x) { return x.id; });
    var pr = function (r) { var v = ids.filter(function (i) { return r.res[i]; }); return v.length ? v.filter(function (i) { return r.res[i].st === 'pass'; }).length / v.length : null; };
    var rows = [['Tỷ lệ Pass', pr(b), pr(a)]].concat(E.METRICS.map(function (m) { return [m.l, avg(b, ids, m.id), avg(a, ids, m.id)]; })).filter(function (r) { return r[1] != null || r[2] != null; });
    return '<table class="table kd-mini"><thead><tr><th>Chỉ số</th><th>' + b.id + '</th><th>' + a.id + '</th><th>Δ</th></tr></thead><tbody>' + rows.map(function (r) {
      var d = r[1] != null && r[2] != null ? r[2] - r[1] : null;
      return '<tr><td>' + r[0] + '</td><td class="tnum">' + pct(r[1]) + '</td><td class="tnum"><b>' + pct(r[2]) + '</b></td><td class="tnum ' + (d > 0.001 ? 'ev-up' : d < -0.001 ? 'ev-down' : '') + '">' + (d == null ? '—' : (d > 0 ? '+' : '') + pct(d)) + '</td></tr>';
    }).join('') + '</tbody></table>';
  }

  /* ---------- Tiêu chí & Kết quả: the criteria (metrics) in plain words, each on / off with its passing score;
     a question is Đạt when every criterion that is on and applies to it reaches its score. Saved with the evaluation state. ---------- */
  var FM = {
    context_recall: ['Tìm đủ đoạn văn cần thiết', 'Các đoạn văn chứa câu trả lời có nằm trong kết quả tìm kiếm.'],
    context_precision: ['Đoạn văn tìm được đều liên quan', 'Kết quả tìm kiếm ít đoạn lạc đề.'],
    mrr: ['Đoạn đúng nằm ở đầu', 'Đoạn văn đúng xuất hiện ở các vị trí đầu danh sách.'],
    faithfulness: ['Trả lời bám tài liệu, không bịa', 'Mọi ý trong câu trả lời đều có trong tài liệu đã tìm được.'],
    answer_relevance: ['Trả lời đúng ý câu hỏi', 'Câu trả lời khớp với câu trả lời mẫu của câu hỏi.'],
    citation_coverage: ['Có trích dẫn nguồn', 'Mỗi ý trong câu trả lời đều kèm trích dẫn.'],
    citation_precision: ['Trích dẫn đúng chỗ', 'Trích dẫn trỏ đúng đoạn văn chứa bằng chứng.'],
    entity_accuracy: ['Tìm đúng khái niệm', 'Khái niệm trả về khớp khái niệm mong đợi (tên, loại, thuộc tính chính).'],
    relation_recall: ['Tìm đủ quan hệ liên quan', 'Các quan hệ, khái niệm liên quan mong đợi đều có trong kết quả.']
  };
  var GRP = { retrieval: 'Tìm kiếm tài liệu', answer: 'Chất lượng câu trả lời', grounded: 'Trích dẫn nguồn', graph: 'Tra cứu tri thức (Graph)' };
  var APIN = { hybrid: 'Tìm đoạn văn', generate: 'Hỏi đáp', entity: 'Tra cứu khái niệm', rel: 'Giải thích quan hệ', explore: 'Khám phá liên kết' };
  function crit(id) { S.crit = S.crit || {}; return S.crit[id] || (S.crit[id] = { on: true, th: E.PASS }); }
  function per(v) { return v == null ? '—' : new Intl.NumberFormat(document.documentElement.lang || 'vi', { style: 'percent', maximumFractionDigits: 0 }).format(v); }
  function judge(rr) {
    var ks = Object.keys(rr.m).filter(function (k) { return crit(k).on; });
    if (!ks.length) return 'none';
    return ks.every(function (k) { return rr.m[k] >= crit(k).th; }) ? 'pass' : 'fail';
  }
  function jChip(st) { return st === 'pass' ? '<span class="chip chip-success">Đạt</span>' : st === 'fail' ? '<span class="chip chip-error">Chưa đạt</span>' : '<span class="chip chip-neutral">Không có tiêu chí</span>'; }
  function results() {
    var r = S.runs.filter(function (x) { return x.id === runSel; })[0] || latest(); runSel = r.id;
    var ids = Object.keys(r.res).filter(function (i) { return q(i); }), st = {}; ids.forEach(function (i) { st[i] = judge(r.res[i]); });
    var pass = ids.filter(function (i) { return st[i] === 'pass'; }).length, on = E.METRICS.filter(function (m) { return crit(m.id).on; }).length;
    return '<section class="card ev-crit"><div class="ev-crith"><div><h3>Tiêu chí đánh giá</h3><p class="muted text-sm">Bật tiêu chí muốn dùng và chọn mức điểm tối thiểu. Một câu hỏi được tính là <b>Đạt</b> khi mọi tiêu chí đang bật áp dụng cho nó đều đạt mức này. Thay đổi được lưu ngay và áp dụng cho mọi lần chạy.</p></div>' +
        '<span class="chip chip-info">' + on + '/' + E.METRICS.length + ' tiêu chí đang bật</span></div>' +
      '<div class="table-scroll"><table class="table ev-ctable"><thead><tr><th scope="col"><span class="sr-only">Bật</span></th><th scope="col">Tiêu chí</th><th scope="col">Áp dụng cho</th><th scope="col">Mức đạt</th><th scope="col">Lần chạy ' + esc(r.id) + '</th></tr></thead>' +
      Object.keys(GRP).map(function (g) {
        return '<tbody><tr class="ev-cgrp"><th colspan="5" scope="rowgroup">' + GRP[g] + '</th></tr>' + E.METRICS.filter(function (m) { return m.cat === g; }).map(function (m) {
          var c = crit(m.id), v = avg(r, ids, m.id), caps = Object.keys(E.BY_CAP).filter(function (k) { return E.BY_CAP[k].indexOf(m.id) !== -1; });
          return '<tr class="' + (c.on ? '' : 'is-off') + '"><td><button type="button" role="switch" class="switch" data-ev-con="' + m.id + '" aria-checked="' + c.on + '" aria-label="Dùng tiêu chí ' + esc(FM[m.id][0]) + '"></button></td>' +
            '<td><b>' + esc(FM[m.id][0]) + '</b><div class="muted text-sm">' + esc(FM[m.id][1]) + '</div><div class="muted text-xs" title="' + esc(m.def + ' Cách tính: ' + m.calc) + '">' + esc(m.l) + '</div></td>' +
            '<td class="text-sm">' + caps.map(function (k) { return APIN[k]; }).join(', ') + '</td>' +
            '<td><select class="input input-sm" data-ev-cth="' + m.id + '"' + (c.on ? '' : ' disabled') + ' aria-label="Mức đạt của ' + esc(FM[m.id][0]) + '">' + [0.5, 0.6, 0.7, 0.8, 0.9].map(function (t) { return '<option value="' + t + '"' + (Math.abs(t - c.th) < 0.001 ? ' selected' : '') + '>≥ ' + per(t) + '</option>'; }).join('') + '</select></td>' +
            '<td class="nowrap">' + (v == null ? '<span class="muted">Chưa có dữ liệu</span>' : '<b class="tnum">' + per(v) + '</b> ' + (c.on ? (v >= c.th ? '<span class="chip chip-success">Đạt</span>' : '<span class="chip chip-error">Chưa đạt</span>') : '<span class="muted text-xs">đang tắt</span>')) + '</td></tr>';
        }).join('') + '</tbody>';
      }).join('') + '</table></div></section>' +
      '<div class="ev-dsbar card"><label class="sr-only" for="ev-run">Lần chạy</label><select id="ev-run" class="input input-sm" data-ev-runsel>' + S.runs.map(function (x) { return '<option value="' + x.id + '"' + (x.id === r.id ? ' selected' : '') + '>' + x.id + ' · ' + esc(x.name) + (x.baseline ? ' (baseline)' : '') + '</option>'; }).join('') + '</select>' +
        '<span class="muted text-sm">' + W.date(r.at) + ' · ' + esc(r.by) + ' · Published Graph ' + r.graph + '</span><span class="grow"></span><b>Đạt ' + pass + '/' + ids.length + ' câu hỏi</b><span class="ev-bar ev-barw"><span style="width:' + Math.round(pass / Math.max(1, ids.length) * 100) + '%"></span></span></div>' +
      '<section class="card"><h3 class="ev-th">Kết quả theo câu hỏi</h3><div class="table-scroll"><table class="table ev-table"><thead><tr><th>ID</th><th>Câu hỏi</th><th>Cách hỏi</th><th>Kết quả</th><th>Điểm theo tiêu chí</th></tr></thead><tbody>' +
      ids.map(function (i) { var x = q(i), rr = r.res[i]; return '<tr data-ev-open="' + i + '" tabindex="0"><td class="mono">' + i + '</td><td>' + esc(x.q) + '</td><td class="text-sm">' + APIN[x.cap] + '</td><td>' + jChip(st[i]) + '</td><td class="text-sm">' + Object.keys(rr.m).filter(function (k) { return crit(k).on; }).map(function (k) { return '<span class="ev-mm' + (rr.m[k] < crit(k).th ? ' is-low' : '') + '">' + esc(FM[k][0]) + ' <b class="tnum">' + per(rr.m[k]) + '</b></span>'; }).join('') + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
  }

  /* ---------- question detail ---------- */
  function vizHref(x, rr) {
    return 'kb-workspace.html?kb=' + encodeURIComponent(W.kb.id) + '&tab=quality&qv=graph&sel=' + encodeURIComponent(x.focus || '') + '&evq=' + encodeURIComponent(x.id) + '&evt=' + encodeURIComponent(x.q) + '&evs=' + (rr ? (rr.st === 'pass' ? 'Pass' : 'Fail') : 'Chưa chạy');
  }
  function detail(id) {
    var x = q(id), r = S.runs.filter(function (z) { return z.id === runSel; })[0] || latest(), rr = r && r.res[id], d = document.createElement('dialog');
    var G = K.published(W.kb.id).G, fn = G.nodes.filter(function (n) { return n.id === x.focus; })[0];
    d.className = 'q-dialog ev-drawer'; d.setAttribute('aria-labelledby', 'evd-t'); d.setAttribute('data-i18n-skip', '');
    var chunkRow = function (c) { var ch = K.chunk(c[0]); return '<tr><td class="mono">' + c[0] + '</td><td class="text-sm">' + (ch ? esc(K.DOCN[ch.doc]) + '<div class="muted text-xs">' + esc(ch.heading) + ' · trang ' + ch.page + '</div>' : '—') + '</td><td class="tnum">' + pct(c[1]) + '</td><td>' + (c[2] ? '<span class="chip chip-success">Liên quan</span>' : '<span class="chip chip-neutral">Không</span>') + '</td></tr>'; };
    d.innerHTML = '<div class="ev-dh"><div><span class="mono muted">' + x.id + '</span> ' + capChip(x.cap) + ' ' + stChip(rr) + (x.golden ? ' <span class="chip chip-warning">★ Golden</span>' : '') + '<h2 id="evd-t">' + esc(x.q) + '</h2><span class="muted text-sm">' + (r ? r.id + ' · Published Graph ' + r.graph : '') + '</span></div><button type="button" class="icon-btn" data-x aria-label="Đóng">✕</button></div>' +
      '<div class="ev-db">' +
      '<div class="ev-cmp2"><div><h3>Kết quả kỳ vọng</h3><p>' + esc(x.ref) + '</p></div><div><h3>Kết quả thực tế</h3><p>' + (rr ? esc(rr.actual) : '<span class="muted">Chưa chạy</span>') + '</p></div></div>' +
      (rr && rr.why ? '<div class="banner banner-warning">' + esc(rr.why) + '</div>' : '') +
      (rr ? '<h3>Metric</h3><div class="ev-dm">' + Object.keys(rr.m).map(function (k) { var m = metricDef(k); return '<div class="card ev-metric is-sm"><b>' + m.l + '</b><span class="ev-mv tnum' + (rr.m[k] < E.PASS ? ' is-low' : '') + '">' + pct(rr.m[k]) + '</span><span class="muted text-xs">' + m.calc + '</span></div>'; }).join('') + '</div>' : '') +
      (rr && rr.ret.length ? '<h3>Chunk / tài liệu được truy xuất</h3><table class="table kd-mini"><thead><tr><th>Chunk</th><th>Tài liệu</th><th>Điểm</th><th>Đánh giá</th></tr></thead><tbody>' + rr.ret.map(chunkRow).join('') + '</tbody></table>' : '') +
      (rr && rr.cit.length ? '<h3>Trích dẫn và bằng chứng</h3><ul class="ev-cits">' + rr.cit.map(function (c, i) { var ch = K.chunk(c[0]); return '<li><span class="chip ' + (c[1] ? 'chip-success' : 'chip-error') + '">[' + (i + 1) + '] ' + (c[1] ? 'đúng nguồn' : 'sai nguồn') + '</span> <span class="mono">' + c[0] + '</span> · ' + (ch ? esc(K.DOCN[ch.doc]) + '<q>' + esc(ch.text.slice(0, 180)) + (ch.text.length > 180 ? '…' : '') + '</q>' : '') + '</li>'; }).join('') + '</ul>' : '') +
      '<h3>Entity chính</h3><p>' + (fn ? '<b>' + esc(fn.name) + '</b> <span class="mono muted">' + fn.id + '</span> · ' + esc(K.ONT.types[fn.type] ? K.ONT.types[fn.type].label : fn.type) : '<span class="muted">Chưa có trong Published Graph</span>') + '</p>' +
      '</div><div class="qd-foot"><button type="button" class="btn btn-secondary" data-ev-rerun>Chạy lại câu hỏi</button><span class="grow"></span><a class="btn btn-primary" target="_blank" rel="noopener" href="' + esc(vizHref(x, rr)) + '" data-ev-viz><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="9" cy="18" r="2.5"/><path d="M8.2 7.2 15.6 7.6M7 8.3l1.6 7.4M16.6 10l-5.8 6.4"/></svg>View Visualization</a></div>';
    document.body.appendChild(d);
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) {
      if (e.target === d || e.target.closest('[data-x]')) return d.close();
      if (e.target.closest('[data-ev-rerun]')) { d.close(); runNow([x.id], 'single', 'Chạy lại ' + x.id); }
    });
    d.showModal();
  }

  /* ---------- running (simulated against the published graph) ---------- */
  function evalOne(x) {
    var G = K.published(W.kb.id).G, base = E.RUNS[0].res[x.id];
    var has = function (pred) { return G.nodes.filter(pred)[0]; };
    if (x.id === 'Q-08') {   /* fixed once the candidate with "Điều 10" and its CAN_CO edge has been published */
      var n10 = has(function (n) { return /Điều 10/.test(n.name); }), ok = n10 && G.edges.some(function (e) { return e.from === n10.id && e.type === 'CAN_CO'; });
      if (n10) return { st: ok ? 'pass' : 'fail', m: { relation_recall: ok ? 1 : 0.5 }, actual: ok ? n10.name + ' —cần có→ ' + G.edges.filter(function (e) { return e.from === n10.id && e.type === 'CAN_CO'; }).map(function (e) { return (has(function (n) { return n.id === e.to; }) || {}).name; }).join(', ') : n10.name + ' có trong graph nhưng chưa có quan hệ CAN_CO', ret: [], cit: [], why: ok ? '' : 'Thêm quan hệ "cần có" từ Điều 10 tới hồ sơ ở Quality › Candidate Graph.' };
    }
    if (base) return clone(base);
    if (x.cap === 'hybrid' || x.cap === 'generate') {
      var hits = K.search(x.q, 5), good = hits.filter(function (h) { return h.score >= 0.4; }), st = hits[0] && hits[0].score >= 0.45 ? 'pass' : 'fail';
      var m = { context_recall: st === 'pass' ? 1 : 0 };
      if (x.cap === 'hybrid') { m.context_precision = good.length / 5; m.mrr = good.length ? 1 / (hits.indexOf(good[0]) + 1) : 0; }
      else { m.faithfulness = 0.9; m.answer_relevance = st === 'pass' ? 0.82 : 0.4; m.citation_coverage = 1; m.citation_precision = st === 'pass' ? 1 : 0.5; }
      return { st: st, m: m, actual: x.cap === 'hybrid' ? hits.length + ' chunk: ' + hits.map(function (h) { return h.chunk.id + ' (' + pct(h.score) + ')'; }).join(', ') : hits[0].chunk.text.split('. ')[0] + ' [1].', ret: hits.map(function (h) { return [h.chunk.id, h.score, h.score >= 0.4 ? 1 : 0]; }), cit: x.cap === 'generate' ? [[hits[0].chunk.id, 1]] : [], why: st === 'pass' ? '' : 'Không có chunk đủ liên quan (điểm < 0,45).' };
    }
    var fe = has(function (n) { return n.id === x.focus; });
    return { st: fe ? 'pass' : 'fail', m: x.cap === 'entity' ? { entity_accuracy: fe ? 1 : 0 } : x.cap === 'rel' ? { entity_accuracy: fe ? 1 : 0, relation_recall: fe ? 1 : 0 } : { relation_recall: fe ? 1 : 0 }, actual: fe ? fe.id + ' · ' + fe.name : '404 · không có entity trong Published Graph', ret: [], cit: [], why: fe ? '' : 'Entity kỳ vọng chưa có trong Published Graph.' };
  }
  function runNow(ids, scope, name) {
    var ver = K.published(W.kb.id).ver, d = document.createElement('dialog');
    d.className = 'q-dialog'; d.setAttribute('data-i18n-skip', '');
    d.innerHTML = '<h2>' + esc(name) + '</h2><p class="qd-body">' + ids.length + ' câu hỏi · Published Graph ' + ver + ' · gọi API Explorer của KB rồi chấm điểm.</p><div class="ev-prog"><span data-p style="width:0"></span></div><p class="muted text-sm" data-pt>Chuẩn bị…</p>';
    document.body.appendChild(d); d.showModal();
    var steps = ['Gọi API cho từng câu hỏi', 'So với kết quả kỳ vọng', 'Tính metric', 'Tổng hợp'], i = 0;
    (function tick() {
      if (i < steps.length) { d.querySelector('[data-p]').style.width = Math.round((i + 1) / steps.length * 100) + '%'; d.querySelector('[data-pt]').textContent = steps[i]; i++; return setTimeout(tick, 550); }
      var prev = latest(), res = {};
      if (scope === 'single') { res = clone(prev.res); }
      ids.forEach(function (id) { res[id] = evalOne(q(id)); });
      S.rseq++; var run = { id: 'RUN-0' + S.rseq, name: name, at: new Date().toISOString().slice(0, 16), by: 'Nguyễn Lan', ds: f.ds, scope: scope === 'golden' ? 'golden' : 'all', graph: ver, res: res };
      S.runs.unshift(run); runSel = run.id; save(); d.close();
      var pass = Object.keys(res).filter(function (k) { return res[k].st === 'pass'; }).length;
      W.toast(run.id + ': ' + pass + '/' + Object.keys(res).length + ' Pass trên Published Graph ' + ver + '.');
      sub = scope === 'golden' ? 'golden' : 'results'; setUrl(); render();
      if (scope === 'single') detail(ids[0]);
    })();
  }
  function runDlg() {
    var d = document.createElement('dialog'), dd = ds();
    d.className = 'q-dialog'; d.setAttribute('data-i18n-skip', '');
    d.innerHTML = '<h2>Chạy đánh giá</h2><div class="field"><label>Phạm vi</label><label class="check"><input type="radio" name="evs" value="all" checked> Toàn bộ dataset "' + esc(dd.name) + '" (' + dd.qs.length + ')</label><label class="check"><input type="radio" name="evs" value="golden"> Chỉ Golden Set (' + S.questions.filter(function (x) { return x.golden; }).length + ')</label></div>' +
      '<p class="qd-body">Chạy trên <b>Published Graph ' + K.published(W.kb.id).ver + '</b> và tài liệu đang có hiệu lực, giống Explorer. Candidate Graph chưa publish không được dùng.</p><div class="qd-foot"><button type="button" class="btn btn-secondary" data-x>Hủy</button><button type="button" class="btn btn-primary" data-ok>Chạy</button></div>';
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-x]')) return d.close();
      if (!e.target.closest('[data-ok]')) return;
      var sc = d.querySelector('[name="evs"]:checked').value; d.close();
      runNow(sc === 'golden' ? S.questions.filter(function (x) { return x.golden; }).map(function (x) { return x.id; }) : dd.qs.slice(), sc, sc === 'golden' ? 'Chạy Golden Set' : 'Đánh giá ' + dd.name);
    });
    d.showModal();
  }

  /* ---------- create questions ---------- */
  function addDlg(pre) {
    var G = K.published(W.kb.id).G, d = document.createElement('dialog');
    d.className = 'q-dialog ev-add'; d.setAttribute('data-i18n-skip', '');
    d.innerHTML = '<h2>Thêm câu hỏi kiểm thử</h2>' +
      '<div class="field"><label for="ea-c">API được kiểm thử</label><select id="ea-c" class="input">' + Object.keys(E.CAP).map(function (c) { return '<option value="' + c + '">' + E.CAP[c].g + ' · ' + E.CAP[c].l + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="ea-q">Câu hỏi / yêu cầu</label><textarea id="ea-q" class="textarea" rows="2"></textarea></div>' +
      '<div class="field"><label for="ea-r">Kết quả kỳ vọng (tham chiếu)</label><textarea id="ea-r" class="textarea" rows="2" placeholder="Câu trả lời đúng, chunk / entity / quan hệ kỳ vọng"></textarea></div>' +
      '<div class="field"><label for="ea-f">Entity chính <span class="muted">(dùng cho View Visualization)</span></label><select id="ea-f" class="input"><option value="">—</option>' + G.nodes.map(function (n) { return '<option value="' + n.id + '">' + esc(n.name) + ' · ' + n.id + '</option>'; }).join('') + '</select></div>' +
      '<label class="check"><input type="checkbox" id="ea-g"> Đưa vào Golden Set</label><p class="field-err" data-e hidden></p>' +
      '<div class="qd-foot"><button type="button" class="btn btn-secondary" data-x>Hủy</button><button type="button" class="btn btn-primary" data-ok>Thêm</button></div>';
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); });
    if (pre) { d.querySelector('#ea-c').value = pre[0]; d.querySelector('#ea-q').value = pre[1]; d.querySelector('#ea-r').value = pre[2]; d.querySelector('#ea-f').value = pre[3] || ''; }
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-x]')) return d.close();
      if (!e.target.closest('[data-ok]')) return;
      var qq = d.querySelector('#ea-q').value.trim(), rf = d.querySelector('#ea-r').value.trim(), er = d.querySelector('[data-e]');
      if (!qq || !rf) { er.textContent = 'Nhập câu hỏi và kết quả kỳ vọng.'; er.hidden = false; return; }
      add({ cap: d.querySelector('#ea-c').value, q: qq, ref: rf, focus: d.querySelector('#ea-f').value, golden: d.querySelector('#ea-g').checked });
      d.close(); W.toast('Đã thêm câu hỏi vào ' + ds().name + '.');
    });
    d.showModal(); d.querySelector('#ea-q').focus();
  }
  function add(o) { S.seq++; o.id = 'Q-' + (S.seq < 10 ? '0' : '') + S.seq; o.exp = {}; S.questions.push(o); ds().qs.push(o.id); save(); render(); return o; }
  function suggestDlg() {
    var docs = W.docs().filter(function (x) { return E.SUGGEST[x.id]; }), d = document.createElement('dialog');
    d.className = 'q-dialog ev-add'; d.setAttribute('data-i18n-skip', '');
    d.innerHTML = '<h2>Gợi ý câu hỏi từ tài liệu</h2><div class="field"><label for="es-d">Tài liệu</label><select id="es-d" class="input">' + docs.map(function (x) { return '<option value="' + x.id + '">' + esc(x.name) + '</option>'; }).join('') + '</select></div><div data-sl></div>' +
      '<p class="muted text-sm">AI đọc nội dung đã parse và Published Graph của tài liệu để gợi ý câu hỏi kèm kết quả kỳ vọng; bạn chọn câu muốn thêm.</p><div class="qd-foot"><button type="button" class="btn btn-secondary" data-x>Hủy</button><button type="button" class="btn btn-primary" data-ok>Thêm câu đã chọn</button></div>';
    document.body.appendChild(d); d.addEventListener('close', function () { d.remove(); });
    function list() { d.querySelector('[data-sl]').innerHTML = '<ul class="ev-sugg">' + E.SUGGEST[d.querySelector('#es-d').value].map(function (s, i) { return '<li><label class="check"><input type="checkbox" data-s="' + i + '" checked> <span><b>' + esc(s[1]) + '</b> ' + capChip(s[0]) + '<span class="muted text-sm">Kỳ vọng: ' + esc(s[2]) + '</span></span></label></li>'; }).join('') + '</ul>'; }
    d.querySelector('#es-d').addEventListener('change', list); list();
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-x]')) return d.close();
      if (!e.target.closest('[data-ok]')) return;
      var L = E.SUGGEST[d.querySelector('#es-d').value], n = 0;
      d.querySelectorAll('[data-s]:checked').forEach(function (c) { var s = L[+c.getAttribute('data-s')]; add({ cap: s[0], q: s[1], ref: s[2], focus: s[3], golden: false, ai: true }); n++; });
      d.close(); W.toast('Đã thêm ' + n + ' câu hỏi gợi ý. Bấm ★ để đưa vào Golden Set.');
    });
    d.showModal();
  }

  function setUrl() { try { history.replaceState(null, '', 'kb-workspace.html?kb=' + encodeURIComponent(W.kb.id) + '&tab=evaluation&vv=' + sub); } catch (e) {} }
  function render() {
    if (P.isEmpty(W.kb)) { pane.innerHTML = '<section class="card empty"><h2 class="empty-title">Chưa có gì để đánh giá</h2><p class="empty-body">Evaluation đo các API của Explorer trên Published Graph. Tải tài liệu lên, kiểm tra ở Quality và Publish Candidate Graph trước.</p></section>'; return; }
    pane.innerHTML = nav() + '<div class="ev-body">' + (sub === 'golden' ? golden() : sub === 'results' ? results() : cases()) + '</div>';
  }

  window.KBWS.evaluation = function (p) {
    W = window.KBWS; pane = p; KEY = 'ecp-v3-eval-' + W.kb.id; load();
    sub = W.qs.get('vv') || 'cases'; if (!SUB.some(function (s) { return s[0] === sub; })) sub = 'cases';
    render();
    if (W.qs.get('q') && q(W.qs.get('q'))) detail(W.qs.get('q'));
    pane.addEventListener('click', function (e) {
      var sw = e.target.closest('[data-ev-con]'); if (sw) { var cc = crit(sw.getAttribute('data-ev-con')); cc.on = !cc.on; save(); return render(); }
      var b;
      if ((b = e.target.closest('[data-vv]'))) { sub = b.getAttribute('data-vv'); setUrl(); render(); return; }
      if (e.target.closest('[data-ev-run]')) return runDlg();
      if (e.target.closest('[data-ev-rungold]')) return runNow(S.questions.filter(function (x) { return x.golden; }).map(function (x) { return x.id; }), 'golden', 'Chạy Golden Set');
      if ((b = e.target.closest('[data-ev-gold]'))) { var x = q(b.getAttribute('data-ev-gold')); x.golden = !x.golden; save(); render(); W.toast(x.golden ? x.id + ' đã vào Golden Set.' : x.id + ' đã bỏ khỏi Golden Set.'); return; }
      if ((b = e.target.closest('[data-ev-cap]'))) { f.cap = b.getAttribute('data-ev-cap'); render(); return; }
      if (e.target.closest('[data-ev-add]')) return addDlg();
      if (e.target.closest('[data-ev-suggest]')) return suggestDlg();
      if (e.target.closest('[data-ev-newds]')) {
        var n = S.datasets.length + 1, nd = { id: 'DS-0' + n, name: 'Dataset mới ' + n, desc: 'Tạo lúc ' + W.date(new Date().toISOString().slice(0, 16)), qs: [] };
        S.datasets.push(nd); f.ds = nd.id; save(); render(); W.toast('Đã tạo ' + nd.name + '. Thêm câu hỏi bằng "+ Câu hỏi" hoặc "Gợi ý từ tài liệu".'); return;
      }
      if (e.target.closest('[data-ev-refsave]')) {
        pane.querySelectorAll('[data-ev-ref]').forEach(function (t) { q(t.getAttribute('data-ev-ref')).ref = t.value.trim(); });
        save(); render(); W.toast('Đã lưu kết quả kỳ vọng của Golden Set. Lần chạy sau dùng giá trị mới.'); return;
      }
      if ((b = e.target.closest('[data-ev-open]')) && !e.target.closest('[data-ev-gold]')) detail(b.getAttribute('data-ev-open'));
    });
    pane.addEventListener('keydown', function (e) { var r = e.target.closest && e.target.closest('tr[data-ev-open]'); if (r && e.key === 'Enter') detail(r.getAttribute('data-ev-open')); });
    pane.addEventListener('change', function (e) {
      if (e.target.matches('[data-ev-ds]')) { f.ds = e.target.value; render(); }
      if (e.target.matches('[data-ev-runsel]')) { runSel = e.target.value; render(); }
      if (e.target.matches('[data-ev-cth]')) { crit(e.target.getAttribute('data-ev-cth')).th = +e.target.value; save(); render(); }
    });
    pane.addEventListener('input', function (e) {
      if (e.target.matches('[data-ev-q]')) { f.q = e.target.value; render(); var i = pane.querySelector('[data-ev-q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
      if (e.target.matches('[data-ev-ref]')) { pane.querySelector('[data-ev-refsave]').disabled = false; pane.querySelector('[data-ev-refst]').textContent = 'Có thay đổi chưa lưu'; }
    });
  };
})();
