/* Evaluation Lab P1 (quality-eval-lab.html).
   Views by URL: (none) = Bộ câu hỏi list · ?set=<id>[&v=<n>] = set detail · ?run=<id>[&q=<qid>] = run result.
   A set pins KB, document scope and Top K per saved version. Questions have stable ids and revisions; edits stay in a
   working copy until "Lưu bộ câu hỏi", which writes the changed revisions and a new set version. A run records the set
   version, the question revisions, the config and snapshots of what was retrieved and cited (document version + chunk).
   Mock: data in eval-data.js, kept in this browser (localStorage ecp-eval-v1, reset with ?mock=reset); the Ask/Agent call
   and the AI suggestions are simulated here (see ask() and the SUGGEST fixture). */
(function () {
  var D = window.EVAL_DATA, P = window.ECP_KB;
  var qs = new URLSearchParams(location.search);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  var norm = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase(); };
  var lang = function () { return document.documentElement.lang || 'vi'; };
  var nowIso = function () { var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
  var fmtDT = function (iso) { var d = new Date(iso); return new Intl.DateTimeFormat(lang(), { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d) + ' ' + new Intl.DateTimeFormat(lang(), { hour: '2-digit', minute: '2-digit' }).format(d); };
  var ME = (P && P.person && P.me && (P.person(P.me() || 'nl') || {}).name) || 'Nguyễn Lan';
  var toast = function (m) { if (P && P.toast) P.toast(m); };
  var ICO = {
    plus: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    doc: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
    edit: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    play: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>',
    redo: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>',
    chev: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    ext: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></svg>',
    trash: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    ok: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
    x: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    dash: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>',
    warn: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 2 20h20z"/><path d="M12 10v4M12 17v.5"/></svg>'
  };

  /* ---------- store ---------- */
  var KEY = 'ecp-eval-v1', ST = null;
  try { if (qs.get('mock') === 'reset') localStorage.removeItem(KEY); ST = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (!ST) ST = { sets: clone(D.SETS), questions: clone(D.QUESTIONS), runs: clone(D.RUNS), work: {} };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} }
  var DOCS = D.DOCS;
  function setOf(id) { return ST.sets.filter(function (s) { return s.id === id; })[0]; }
  function runOf(id) { return ST.runs.filter(function (r) { return r.id === id; })[0]; }
  function rev(qid, r) { var l = ST.questions[qid] || []; return l.filter(function (x) { return x.r === r; })[0]; }
  function latest(set) { return set.versions[0] || null; }
  function kbName(id) { var k = P && P.get && P.get(id); return k ? k.name : id; }
  function kbDocs(kb) { return Object.keys(DOCS).filter(function (d) { return DOCS[d].kb === kb; }); }
  function scopeDocs(kb, scope) { return scope === 'all' ? kbDocs(kb) : scope.slice(); }
  function scopeText(kb, scope) { return scope === 'all' ? 'Toàn bộ KB' : scope.length === 1 ? DOCS[scope[0]].name : scope.length + ' tài liệu'; }
  function nextId(prefix, list, pad) { var n = 0; list.forEach(function (id) { var m = +String(id).replace(/\D/g, ''); if (m > n) n = m; }); return prefix + String(n + 1).padStart(pad, '0'); }
  function chunk(doc, id) { return (DOCS[doc] ? DOCS[doc].chunks : []).filter(function (c) { return c.id === id; })[0]; }
  function srcLabel(s) { return s ? (s.chunk ? s.loc : 'Cả tài liệu') : ''; }
  function srcShort(s) { return s ? (s.chunk ? s.loc.replace(' · ', ' · ') : DOCS[s.doc].name) : ''; }

  /* ---------- grading ---------- */
  function retrieval(res, q, topK) {
    if (!q.src) return { st: null, txt: 'Chưa có nguồn kỳ vọng nên không chấm truy xuất.' };
    var i = -1;
    res.ret.forEach(function (x, k) { if (i === -1 && x.doc === q.src.doc && (!q.src.chunk || x.chunk === q.src.chunk)) i = k; });
    var what = q.src.chunk ? q.src.loc : 'tài liệu "' + DOCS[q.src.doc].name + '"';
    return i === -1 ? { st: 'fail', txt: 'Thiếu ' + what + ' trong top ' + topK } : { st: 'pass', rank: i + 1, txt: (q.src.chunk ? q.src.loc : 'Tài liệu nguồn') + ' có trong top ' + topK + ' (hạng ' + (i + 1) + ')' };
  }
  function outcome(res, q, topK) {
    if (res.st === 'queued') return { st: 'running', why: 'Đang chạy…' };
    if (res.st === 'error') return { st: 'error', why: res.err };
    var rt = retrieval(res, q, topK), a = res.grade && res.grade.a, fails = [];
    if (rt.st === 'fail') fails.push(rt.txt);
    if (a === 'fail') fails.push(res.grade.note || 'Câu trả lời không đạt');
    if (fails.length) return { st: 'fail', why: fails.join('. '), rt: rt };
    if (a === 'pass') return { st: 'pass', why: rt.st === 'pass' ? 'Đúng nguồn kỳ vọng, câu trả lời khớp kỳ vọng' : 'Câu trả lời đạt' + (rt.st ? '' : ' (không có nguồn kỳ vọng)'), rt: rt };
    return { st: 'pending', why: (rt.st === 'pass' ? 'Truy xuất đạt. ' : '') + 'Chờ chấm câu trả lời', rt: rt };
  }
  var STL = { pass: ['Đạt', 'chip-success', 'ok'], fail: ['Không đạt', 'chip-error', 'x'], pending: ['Chưa đánh giá', 'chip-neutral', 'dash'], error: ['Lỗi chạy', 'chip-warning', 'warn'], running: ['Đang chạy', 'chip-info', 'redo'] };
  function chip(st, small) { var s = STL[st]; return '<span class="chip ' + s[1] + ' ev-st' + (small ? '' : ' ev-st-ico') + '">' + (small ? '' : ICO[s[2]]) + s[0] + '</span>'; }
  function runOutcomes(run) { return run.results.map(function (x) { return outcome(x, rev(x.qid, x.r), run.topK); }); }
  function summary(run) {
    var c = {}, o = runOutcomes(run);
    o.forEach(function (x) { c[x.st] = (c[x.st] || 0) + 1; });
    var txt = ['running', 'pass', 'fail', 'pending', 'error'].filter(function (k) { return c[k]; }).map(function (k) { return c[k] + ' ' + STL[k][0]; }).join(' · ');
    var cls = c.running ? 'chip-info' : c.fail ? 'chip-error' : c.error ? 'chip-warning' : c.pass ? 'chip-success' : 'chip-neutral';
    return '<span class="chip ' + cls + ' ev-sum">' + txt + '</span>';
  }
  function setRuns(id) { return ST.runs.filter(function (r) { return r.set === id; }).sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : (a.id < b.id ? 1 : -1); }); }

  /* ---------- working copy of a set (unsaved edits) ---------- */
  function work(set) {
    if (!ST.work[set.id]) {
      var v = latest(set) || set.draft;
      ST.work[set.id] = { scope: clone(v.scope), topK: v.topK, items: (v.items || []).map(function (it) { return { qid: it[0], base: it[1], q: clone(rev(it[0], it[1])), del: false }; }) };
    }
    return ST.work[set.id];
  }
  function changes(set) {
    var W = ST.work[set.id], v = latest(set), out = [];
    if (!W) return out;
    if (!v) { if (W.items.filter(function (i) { return !i.del; }).length) out.push('Bộ mới chưa lưu'); return out; }
    if (!same(W.scope, v.scope)) out.push('Phạm vi tài liệu');
    if (W.topK !== v.topK) out.push('Top K ' + v.topK + ' → ' + W.topK);
    W.items.forEach(function (i) {
      if (!i.base && !i.del) out.push('Thêm ' + i.qid);
      else if (i.base && i.del) out.push('Gỡ ' + i.qid);
      else if (i.base && edited(i)) out.push('Sửa ' + i.qid);
    });
    return out;
  }
  function edited(i) { var b = rev(i.qid, i.base); return !!b && (b.q !== i.q.q || b.a !== i.q.a || !same(b.src, i.q.src)); }
  function saveVersion(set) {
    var W = work(set), v = latest(set), items = [];
    W.items.forEach(function (i) {
      if (i.del) return;
      var r = i.base;
      if (!i.base || edited(i)) {
        var l = ST.questions[i.qid] = ST.questions[i.qid] || [];
        r = l.length + 1;
        l.push({ r: r, q: i.q.q, a: i.q.a, src: i.q.src, origin: i.q.origin, at: nowIso(), by: ME });
      }
      items.push([i.qid, r]);
    });
    var nv = { v: v ? v.v + 1 : 1, at: nowIso(), by: ME, scope: clone(W.scope), topK: W.topK, items: items, note: changes(set).join(', ') };
    set.versions.unshift(nv); delete set.draft; delete ST.work[set.id]; save();
    return nv;
  }

  /* ---------- mock Ask/Agent: rank the chunks in scope by word overlap, answer from the top chunk ---------- */
  function words(s) { return norm(s).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1; }); }
  function ask(q, kb, scope, topK) {
    var qw = words(q.q), pool = [];
    scopeDocs(kb, scope).forEach(function (d) { DOCS[d].chunks.forEach(function (c, k) {
      var cw = words(c.text), sc = 0; qw.forEach(function (w) { if (cw.indexOf(w) !== -1) sc++; });
      pool.push({ s: sc - k * 0.01, x: D.snap(d, c.id) });
    }); });
    pool.sort(function (a, b) { return b.s - a.s; });
    var ret = pool.slice(0, topK).map(function (p) { return p.x; });
    if (!ret.length) return { st: 'done', ans: 'Không tìm thấy thông tin trong phạm vi tài liệu của bộ câu hỏi.', cites: [], ret: [], grade: { a: null } };
    var top = ret[0];
    return { st: 'done', ans: top.text.replace(/\.$/, '') + ' [1].', cites: [top], ret: ret, grade: { a: null } };
  }
  function startRun(set, v, o) {
    o = o || {};
    var items = v.items.filter(function (it) { return !o.only || it[0] === o.only; });
    var run = { id: nextId('RUN-', ST.runs.map(function (r) { return r.id; }), 3), set: set.id, v: v.v, at: nowIso(), by: ME, scope: clone(o.scope || v.scope), topK: o.topK || v.topK,
      of: o.of || null, only: o.only || null, results: items.map(function (it) { return { qid: it[0], r: it[1], st: 'queued', cites: [], ret: [], grade: { a: null } }; }) };
    ST.runs.unshift(run); save();
    location.href = '?run=' + run.id + (o.only ? '&q=' + o.only : '');
  }
  /* resolve queued results one by one (the real run streams results from the Evaluation API) */
  function progress(run, done) {
    var next = run.results.filter(function (x) { return x.st === 'queued'; })[0];
    if (!next) return;
    setTimeout(function () {
      var set = setOf(run.set), r = ask(rev(next.qid, next.r), set.kb, run.scope, run.topK);
      for (var k in r) next[k] = r[k];
      save(); done(); progress(run, done);
    }, 900);
  }

  /* ---------- dialogs ---------- */
  function dlg(o) {
    var d = document.createElement('dialog');
    d.className = 'q-dialog ev-dlg' + (o.size ? ' is-' + o.size : '');
    d.setAttribute('aria-label', o.title);
    d.innerHTML = '<h2>' + esc(o.title) + '</h2><div class="ev-dlg-body">' + (o.html || '') + '</div><div class="qd-foot"></div>';
    var foot = d.querySelector('.qd-foot');
    if (o.note) foot.insertAdjacentHTML('beforeend', '<span class="ev-dlg-note">' + o.note + '</span>');
    (o.actions || [{ l: 'Đóng', cls: 'btn-secondary' }]).forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (a.cls || 'btn-secondary'); b.textContent = a.l;
      if (a.id) b.setAttribute('data-act', a.id);
      b.addEventListener('click', function () { if (a.fn && a.fn(d) === false) return; d.close(); });
      foot.appendChild(b);
    });
    d.addEventListener('close', function () { d.remove(); });
    document.body.appendChild(d); d.showModal();
    if (o.mount) o.mount(d);
    return d;
  }

  /* source viewer: the document, version and location of a source; respects the user's access to the document */
  function docHref(s) { return 'kb-document.html?kb=' + encodeURIComponent(DOCS[s.doc].kb) + '&doc=' + s.doc + '&tab=chunks' + (s.chunk ? '&chunk=' + s.chunk : '') + '&ver=' + encodeURIComponent(s.ver); }
  function openSource(s, title) {
    var d = DOCS[s.doc];
    if (!d.access) return dlg({ title: title || 'Nguồn', html: '<p><b>' + esc(d.name) + '</b></p><p class="ev-deny">Bạn không có quyền xem tài liệu này. Nội dung nguồn không hiển thị. Liên hệ Owner của Knowledge Base để được cấp quyền.</p>' });
    var body = '<p class="ev-src-doc"><b>' + esc(d.name) + '</b></p><dl class="ev-kv"><dt>Phiên bản</dt><dd>' + esc(s.ver) + (s.ver !== d.ver ? ' <span class="muted text-sm">(hiện tại ' + esc(d.ver) + ')</span>' : '') + '</dd>' +
      (s.chunk ? '<dt>Vị trí</dt><dd>' + esc(s.loc) + '</dd><dt>Chunk</dt><dd class="mono">' + esc(s.chunk) + '</dd>' : '<dt>Phạm vi</dt><dd>Cả tài liệu</dd>') + '</dl>';
    if (s.chunk) body += '<blockquote class="ev-quote">' + esc(s.text) + '</blockquote>' + (s.ver !== d.ver ? '<p class="muted text-sm">Đoạn trên là nội dung tại ' + esc(s.ver) + ', đúng thời điểm được lưu hoặc truy xuất.</p>' : '');
    else body += '<p class="muted text-sm">Nguồn kỳ vọng ở cấp tài liệu: truy xuất đạt khi có bất kỳ đoạn nào của tài liệu này trong top K.</p><ul class="ev-chunks">' + d.chunks.map(function (c) { return '<li><span class="muted text-sm">' + esc(c.loc) + ' · <span class="mono">' + c.id + '</span></span><span>' + esc(c.text) + '</span></li>'; }).join('') + '</ul>';
    body += '<p><a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" href="' + docHref(s) + '">' + ICO.ext + 'Mở tài liệu tại vị trí này</a></p>';
    return dlg({ title: title || 'Nguồn', size: 'md', html: body });
  }

  /* expected-source picker: a document in scope the user may open, then the whole document or one chunk */
  function srcPicker(docs, src) {
    var cur = src ? src.doc : '';
    return '<div class="field"><label for="ev-sd">Nguồn kỳ vọng <span class="muted">(tùy chọn)</span></label><select class="input" id="ev-sd" data-sp-doc><option value="">Không chọn nguồn</option>' +
      docs.map(function (d) { return '<option value="' + d + '"' + (d === cur ? ' selected' : '') + (DOCS[d].access ? '' : ' disabled') + '>' + esc(DOCS[d].name) + ' · ' + DOCS[d].ver + (DOCS[d].access ? '' : ' (không có quyền)') + '</option>'; }).join('') + '</select>' +
      '<div data-sp-lvl></div></div>';
  }
  function mountPicker(box, src) {
    var sel = $('[data-sp-doc]', box), lvl = $('[data-sp-lvl]', box), pick = src && src.chunk;
    function draw() {
      var d = sel.value;
      if (!d) { lvl.innerHTML = ''; return; }
      var cs = DOCS[d].chunks, stale = src && src.doc === d && src.chunk && !chunk(d, src.chunk);
      lvl.innerHTML = '<div class="ev-lvl" role="radiogroup" aria-label="Mức nguồn kỳ vọng"><label class="check"><input type="radio" name="ev-lvl" value="" ' + (pick ? '' : 'checked') + '> Cả tài liệu</label>' +
        cs.map(function (c) { return '<label class="check ev-ck"><input type="radio" name="ev-lvl" value="' + c.id + '"' + (pick === c.id ? ' checked' : '') + '><span><span class="muted text-sm">' + esc(c.loc) + ' · <span class="mono">' + c.id + '</span></span><span class="ev-ck-t">' + esc(c.text) + '</span></span></label>'; }).join('') + '</div>' +
        (src && src.doc === d && src.chunk && src.ver !== DOCS[d].ver ? '<p class="muted text-sm">Nguồn đang lưu: ' + esc(src.loc) + ' tại ' + esc(src.ver) + '. Chọn lại đoạn sẽ lưu theo ' + DOCS[d].ver + '.</p>' : '') +
        (stale ? '<p class="field-err">Đoạn ' + src.chunk + ' không còn trong ' + DOCS[d].ver + '.</p>' : '');
      $$('input[name="ev-lvl"]', lvl).forEach(function (i) { i.addEventListener('change', function () { pick = i.value; }); });
    }
    sel.addEventListener('change', function () { pick = ''; src = null; draw(); });
    draw();
    return function read() {
      var d = sel.value; if (!d) return null;
      var c = ($('input[name="ev-lvl"]:checked', lvl) || {}).value || '';
      if (src && src.doc === d && (src.chunk || '') === c) return src;
      return D.snap(d, c || null);
    };
  }

  /* ---------- header / breadcrumb ---------- */
  function crumbs(list) {
    var nav = $('.app-header .breadcrumb'); if (!nav) return;
    nav.innerHTML = list.map(function (c, i) { return i === list.length - 1 ? '<span class="crumb-current" aria-current="page">' + esc(c[0]) + '</span>' : '<a href="' + c[1] + '">' + esc(c[0]) + '</a><span class="sep" aria-hidden="true">›</span>'; }).join('');
    document.title = list[list.length - 1][0] + ' · Evaluation Lab · MSB Context Platform';
  }
  var root;

  /* ======================= 1. list of question sets ======================= */
  function viewList() {
    crumbs([['Evaluation Lab', '?'], ['Bộ câu hỏi', '']]);
    var kbs = []; ST.sets.forEach(function (s) { if (kbs.indexOf(s.kb) === -1) kbs.push(s.kb); });
    root.innerHTML = '<div class="ev-head"><div class="ev-title"><h1 class="page-title">Bộ câu hỏi</h1><p class="muted">Kiểm thử câu trả lời của Ask/Agent trên một Knowledge Base: đối chiếu câu trả lời, trích dẫn và kết quả truy xuất với kỳ vọng.</p></div>' +
      '<div class="ev-acts"><button class="btn btn-primary" type="button" data-new>' + ICO.plus + 'Tạo bộ câu hỏi</button></div></div>' +
      '<div class="page-toolbar ev-tool"><label class="sr-only" for="ev-q">Tìm bộ câu hỏi</label><input id="ev-q" class="input" type="search" placeholder="Tìm theo tên bộ câu hỏi…" data-q>' +
      '<label class="sr-only" for="ev-kb">Knowledge Base</label><select id="ev-kb" class="input" data-kbf><option value="">Tất cả Knowledge Base</option>' + kbs.map(function (k) { return '<option value="' + k + '">' + esc(kbName(k)) + '</option>'; }).join('') + '</select></div>' +
      '<div class="card ev-card"><table class="table ev-table"><caption class="sr-only">Bộ câu hỏi</caption><thead><tr><th scope="col">Tên bộ câu hỏi</th><th scope="col">Knowledge Base</th><th scope="col">Phiên bản mới nhất</th><th scope="col" class="num">Số câu hỏi</th><th scope="col">Lượt chạy gần nhất</th><th class="ev-go" scope="col"><span class="sr-only">Mở</span></th></tr></thead><tbody data-rows></tbody></table></div>';
    function draw() {
      var q = norm($('[data-q]').value.trim()), k = $('[data-kbf]').value;
      var rows = ST.sets.filter(function (s) { return (!q || norm(s.name).indexOf(q) !== -1) && (!k || s.kb === k); });
      $('[data-rows]').innerHTML = rows.length ? rows.map(function (s) {
        var v = latest(s), runs = setRuns(s.id), r = runs[0], n = v ? v.items.length : work(s).items.filter(function (i) { return !i.del; }).length;
        return '<tr class="ev-row" data-href="?set=' + s.id + '" tabindex="0"><td><a class="ev-name" href="?set=' + s.id + '">' + esc(s.name) + '</a>' + (changes(s).length && v ? '<div class="muted text-sm">Có thay đổi chưa lưu</div>' : '') + '</td><td>' + esc(kbName(s.kb)) + '</td>' +
          '<td>' + (v ? '<span class="chip chip-success">v' + v.v + '</span> <span class="muted text-sm">' + fmtDT(v.at) + '</span>' : '<span class="chip chip-warning">Chưa lưu</span>') + '</td><td class="num">' + n + '</td>' +
          '<td>' + (r ? '<div class="ev-lastrun"><span><span class="mono">' + r.id + '</span> <span class="muted text-sm">' + fmtDT(r.at) + ' · v' + r.v + '</span></span>' + summary(r) + '</div>' : '<span class="muted">Chưa chạy</span>') + '</td><td class="ev-go">' + ICO.chev + '</td></tr>';
      }).join('') : '<tr><td colspan="6"><div class="ev-empty"><b>Không có bộ câu hỏi khớp bộ lọc</b></div></td></tr>';
    }
    $('[data-q]').addEventListener('input', draw); $('[data-kbf]').addEventListener('change', draw);
    $('[data-new]').addEventListener('click', function () { setForm(null); });
    rowLinks(root); draw();
  }
  function rowLinks(box) {
    box.addEventListener('click', function (e) { var tr = e.target.closest('[data-href]'); if (tr && !e.target.closest('a,button')) location.href = tr.getAttribute('data-href'); });
    box.addEventListener('keydown', function (e) { var tr = e.target.closest('[data-href]'); if (tr && e.target === tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); location.href = tr.getAttribute('data-href'); } });
  }

  /* create / edit a set: name, KB, document scope, Top K */
  function setForm(set) {
    var W = set ? work(set) : null, kb = set ? set.kb : 'unsecured-digital', scope = W ? clone(W.scope) : 'all', topK = W ? W.topK : 5;
    var kbs = (P && P.all ? P.all() : []).map(function (k) { return k; });
    dlg({ title: set ? 'Sửa bộ câu hỏi' : 'Tạo bộ câu hỏi', size: 'md',
      html: '<div class="field"><label for="sf-name">Tên bộ câu hỏi <span class="req">*</span></label><input class="input" id="sf-name" value="' + esc(set ? set.name : '') + '" maxlength="120"><span class="field-err" data-e-name hidden></span></div>' +
        '<div class="field"><label for="sf-kb">Knowledge Base <span class="req">*</span></label><select class="input" id="sf-kb"' + (set ? ' disabled' : '') + '>' + kbs.map(function (k) { return '<option value="' + k.id + '"' + (k.id === kb ? ' selected' : '') + '>' + esc(k.name) + '</option>'; }).join('') + '</select>' +
          (set ? '<span class="field-hint">Không đổi được Knowledge Base của bộ đã tạo. Tạo bộ mới để kiểm thử KB khác.</span>' : '') + '</div>' +
        '<fieldset class="field ev-fs"><legend class="field-label">Phạm vi tài liệu</legend><label class="check"><input type="radio" name="sf-sc" value="all"' + (scope === 'all' ? ' checked' : '') + '> Toàn bộ KB</label>' +
          '<label class="check"><input type="radio" name="sf-sc" value="pick"' + (scope !== 'all' ? ' checked' : '') + '> Chọn tài liệu trong KB</label><div class="ev-docpick" data-docs></div><span class="field-err" data-e-sc hidden></span></fieldset>' +
        '<div class="field ev-topk"><label for="sf-k">Top K</label><input class="input" id="sf-k" type="number" min="1" max="20" value="' + topK + '"><span class="field-hint">Số đoạn truy xuất đưa vào câu trả lời. Truy xuất đạt khi nguồn kỳ vọng nằm trong top K.</span><span class="field-err" data-e-k hidden></span></div>' +
        '<p class="ev-warn" data-e-out hidden></p>',
      note: set ? 'Đổi phạm vi hoặc Top K là thay đổi của bộ: lưu bộ để tạo phiên bản mới.' : 'Bộ mới chưa có phiên bản. Thêm câu hỏi rồi lưu bộ để tạo v1.',
      actions: [{ l: 'Hủy' }, { l: set ? 'Cập nhật' : 'Tạo bộ câu hỏi', cls: 'btn-primary', fn: function (d) {
        var name = $('#sf-name', d).value.trim(), k = +$('#sf-k', d).value, mode = $('input[name="sf-sc"]:checked', d).value, picked = $$('[data-doc]:checked', d).map(function (i) { return i.value; }), ok = true;
        function err(sel, m) { var e = $(sel, d); e.textContent = m || ''; e.hidden = !m; if (m) ok = false; }
        err('[data-e-name]', name ? '' : 'Nhập tên bộ câu hỏi.');
        err('[data-e-sc]', mode === 'pick' && !picked.length ? 'Chọn ít nhất một tài liệu, hoặc chọn Toàn bộ KB.' : '');
        err('[data-e-k]', k >= 1 && k <= 20 && Math.round(k) === k ? '' : 'Top K là số nguyên từ 1 đến 20.');
        if (!ok) return false;
        var sc = mode === 'all' ? 'all' : picked;
        if (set) { set.name = name; W.scope = sc; W.topK = k; save(); render(); toast(changes(set).length ? 'Đã cập nhật cấu hình. Lưu bộ để tạo phiên bản mới.' : 'Đã cập nhật bộ câu hỏi.'); return; }
        var ns = { id: nextId('ES-', ST.sets.map(function (s) { return s.id; }), 2), name: name, kb: $('#sf-kb', d).value, versions: [], draft: { scope: sc, topK: k, items: [] } };
        ST.sets.unshift(ns); save(); location.href = '?set=' + ns.id;
      } }],
      mount: function (d) {
        function docs() {
          var k = $('#sf-kb', d).value, list = kbDocs(k), pick = $('input[name="sf-sc"]:checked', d).value === 'pick', box = $('[data-docs]', d);
          box.hidden = !pick;
          box.innerHTML = list.length ? list.map(function (x) { return '<label class="check"><input type="checkbox" data-doc value="' + x + '"' + (scope !== 'all' && scope.indexOf(x) !== -1 ? ' checked' : '') + '> ' + esc(DOCS[x].name) + ' <span class="muted text-sm">' + DOCS[x].ver + (DOCS[x].access ? '' : ' · bạn không có quyền xem') + '</span></label>'; }).join('') : '<p class="muted text-sm">KB này chưa có tài liệu demo.</p>';
          outside();
        }
        /* questions whose expected source falls outside the new scope */
        function outside() {
          var e = $('[data-e-out]', d); if (!set) return;
          var pick = $('input[name="sf-sc"]:checked', d).value === 'pick', ch = $$('[data-doc]:checked', d).map(function (i) { return i.value; });
          var n = pick ? W.items.filter(function (i) { return !i.del && i.q.src && ch.indexOf(i.q.src.doc) === -1; }).length : 0;
          e.hidden = !n; e.textContent = n + ' câu có nguồn kỳ vọng nằm ngoài phạm vi mới. Truy xuất của các câu đó sẽ không đạt.';
        }
        $$('input[name="sf-sc"]', d).forEach(function (r) { r.addEventListener('change', docs); });
        $('#sf-kb', d).addEventListener('change', docs);
        $('[data-docs]', d).addEventListener('change', outside);
        docs();
      } });
  }

  /* ======================= 2. set detail ======================= */
  function viewSet(set) {
    var vNum = +qs.get('v') || 0, v = latest(set), old = vNum && v && vNum !== v.v ? set.versions.filter(function (x) { return x.v === vNum; })[0] : null;
    var W = old ? null : work(set), ch = old ? [] : changes(set), cfg = old || W, runs = setRuns(set.id);
    crumbs([['Evaluation Lab', '?'], [set.name, '']]);
    var items = old ? old.items.map(function (it) { return { qid: it[0], base: it[1], q: rev(it[0], it[1]) }; }) : W.items;
    var shown = old || v;
    root.innerHTML = '<div class="ev-head"><div class="ev-title"><div class="ev-trow"><h1 class="page-title">' + esc(set.name) + '</h1>' +
        (shown ? '<span class="chip ' + (old ? 'chip-neutral' : 'chip-success') + '">v' + shown.v + ' · ' + (old ? 'Phiên bản cũ' : 'Mới nhất') + '</span>' : '<span class="chip chip-warning">Chưa lưu</span>') +
        (set.versions.length > 1 ? '<label class="sr-only" for="ev-ver">Phiên bản bộ</label><select class="input input-sm ev-vsel" id="ev-ver" data-ver>' + set.versions.map(function (x) { return '<option value="' + x.v + '"' + (x.v === (shown && shown.v) ? ' selected' : '') + '>v' + x.v + (x === v ? ' (mới nhất)' : '') + ' · ' + fmtDT(x.at) + '</option>'; }).join('') + '</select>' : '') + '</div>' +
        '<p class="muted">KB: ' + esc(kbName(set.kb)) + ' · ' + esc(scopeText(set.kb, cfg.scope)) + ' · Top ' + cfg.topK + '</p></div>' +
      '<div class="ev-acts">' + (old ? '' : '<button class="btn btn-secondary" type="button" data-edit>' + ICO.edit + 'Sửa bộ câu hỏi</button>') +
        '<button class="btn btn-primary" type="button" data-run' + (shown ? '' : ' disabled title="Lưu bộ để tạo v1 trước khi chạy"') + '>' + ICO.play + (old ? 'Chạy kiểm thử v' + old.v : 'Chạy kiểm thử') + '</button></div></div>' +
      (old ? '<div class="ev-banner"><span>Đang xem <b>v' + old.v + '</b> (lưu ' + fmtDT(old.at) + ' · ' + esc(old.by) + '): câu hỏi, kỳ vọng và cấu hình tại thời điểm đó. Chỉ xem.</span><a class="btn btn-secondary btn-sm" href="?set=' + set.id + '">Về phiên bản mới nhất</a></div>' : '') +
      (ch.length ? '<div class="ev-banner is-warn" role="status"><span><b>' + ch.length + ' thay đổi chưa lưu</b> · ' + esc(ch.join(', ')) + '. Lưu bộ để tạo <b>v' + (v ? v.v + 1 : 1) + '</b>; lượt chạy chỉ dùng phiên bản đã lưu.</span><span class="ev-banner-acts">' +
        '<button class="btn btn-secondary btn-sm" type="button" data-discard>Hủy thay đổi</button><button class="btn btn-primary btn-sm" type="button" data-save>Lưu bộ câu hỏi (v' + (v ? v.v + 1 : 1) + ')</button></span></div>' : '') +
      '<div class="ev-grid"><section class="card ev-card" aria-labelledby="ev-qh"><div class="ev-chead"><h2 class="card-title" id="ev-qh">Câu hỏi trong bộ</h2>' +
        (old ? '' : '<span class="ev-acts"><button class="btn btn-secondary btn-sm" type="button" data-add>' + ICO.plus + 'Thêm câu hỏi</button><button class="btn btn-secondary btn-sm" type="button" data-suggest>' + ICO.doc + 'Gợi ý từ tài liệu</button></span>') + '</div>' +
        '<table class="table ev-table ev-qtable"><caption class="sr-only">Câu hỏi trong bộ</caption><thead><tr><th scope="col">Câu hỏi</th><th scope="col">Câu trả lời kỳ vọng</th><th scope="col">Nguồn kỳ vọng</th>' + (old ? '' : '<th class="ev-qact" scope="col"><span class="sr-only">Thao tác</span></th>') + '</tr></thead><tbody>' +
        (items.length ? items.map(function (i, k) { return qRow(i, k, !!old); }).join('') : '<tr><td colspan="4"><div class="ev-empty"><b>Bộ chưa có câu hỏi</b><span class="muted text-sm">Thêm câu tự soạn bằng "Thêm câu hỏi", hoặc để AI gợi ý câu hỏi từ tài liệu trong phạm vi bộ.</span></div></td></tr>') +
        '</tbody></table></section>' +
      '<section class="card ev-card" aria-labelledby="ev-rh"><div class="ev-chead"><h2 class="card-title" id="ev-rh">Lịch sử lượt chạy</h2></div>' +
        (runs.length ? '<table class="table ev-table ev-rtable"><caption class="sr-only">Lịch sử lượt chạy</caption><thead><tr><th scope="col">Lượt chạy</th><th scope="col">Phiên bản bộ</th><th scope="col">Kết quả</th><th class="ev-go" scope="col"><span class="sr-only">Mở</span></th></tr></thead><tbody>' +
          runs.map(function (r) { return '<tr class="ev-row" data-href="?run=' + r.id + '" tabindex="0"><td><a class="ev-name" href="?run=' + r.id + '">' + r.id + '</a><div class="muted text-sm">' + fmtDT(r.at) + (r.only ? ' · chạy lại 1 câu' : r.of ? ' · chạy lại ' + r.of : '') + '</div></td><td>v' + r.v + '</td><td>' + summary(r) + '</td><td class="ev-go">' + ICO.chev + '</td></tr>'; }).join('') + '</tbody></table>'
          : '<div class="ev-empty"><b>Chưa có lượt chạy</b><span class="muted text-sm">' + (v ? 'Bấm Chạy kiểm thử để chạy bộ v' + v.v + '.' : 'Lưu bộ rồi bấm Chạy kiểm thử.') + '</span></div>') + '</section></div>';

    rowLinks(root);
    var vs = $('[data-ver]'); if (vs) vs.addEventListener('change', function () { location.href = '?set=' + set.id + (+vs.value === v.v ? '' : '&v=' + vs.value); });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button,[data-src]'); if (!b) return;
      if (b.matches('[data-src]')) { var it = items[+b.getAttribute('data-src')]; return openSource(it.q.src, 'Nguồn kỳ vọng · ' + it.qid); }
      if (b.matches('[data-edit]')) return setForm(set);
      if (b.matches('[data-add]')) return qForm(set, null);
      if (b.matches('[data-suggest]')) return suggest(set);
      if (b.matches('[data-qedit]')) return qForm(set, W.items[+b.getAttribute('data-qedit')]);
      if (b.matches('[data-qdel]')) { var x = W.items[+b.getAttribute('data-qdel')]; if (!x.base) W.items.splice(W.items.indexOf(x), 1); else x.del = true; save(); return render(); }
      if (b.matches('[data-qundo]')) { W.items[+b.getAttribute('data-qundo')].del = false; save(); return render(); }
      if (b.matches('[data-discard]')) return dlg({ title: 'Hủy thay đổi chưa lưu?', html: '<p>Các thay đổi sau sẽ mất:</p><ul>' + ch.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul><p class="muted text-sm">Bộ giữ nguyên ' + (v ? 'v' + v.v : 'trạng thái chưa lưu') + '.</p>',
        actions: [{ l: 'Giữ thay đổi' }, { l: 'Hủy thay đổi', cls: 'btn-danger', fn: function () { delete ST.work[set.id]; if (!v) set.draft.items = []; save(); render(); } }] });
      if (b.matches('[data-save]')) return doSave();
      if (b.matches('[data-run]')) {
        if (old) return startRun(set, old);
        if (!ch.length) return startRun(set, v);
        return dlg({ title: 'Bộ có thay đổi chưa lưu', html: '<p>Lượt chạy chỉ dùng phiên bản đã lưu. Bạn muốn lưu thay đổi thành <b>v' + (v ? v.v + 1 : 1) + '</b> rồi chạy, hay chạy <b>v' + v.v + '</b> đã lưu?</p>',
          actions: [{ l: 'Hủy' }, { l: 'Chạy v' + v.v + ' đã lưu', fn: function () { startRun(set, v); } }, { l: 'Lưu và chạy v' + (v.v + 1), cls: 'btn-primary', fn: function () { startRun(set, saveVersion(set)); } }] });
      }
    });
    function doSave() {
      var nv = saveVersion(set);
      toast('Đã lưu bộ câu hỏi v' + nv.v + '.'); render();
    }
  }
  function qRow(i, k, ro) {
    var q = i.q, tag = ro ? '' : !i.base ? '<span class="chip chip-info ev-tag">Mới</span>' : i.del ? '<span class="chip chip-error ev-tag">Sẽ gỡ</span>' : edited(i) ? '<span class="chip chip-warning ev-tag">Đã sửa</span>' : '';
    return '<tr class="' + (i.del ? 'is-del' : '') + '"><td><div class="ev-qt">' + esc(q.q) + '</div><div class="ev-origin">' + (q.origin === 'ai' ? 'AI gợi ý' : 'Tự soạn') + ' · <span class="mono">' + i.qid + '</span>' + (i.base ? ' · r' + i.base : '') + tag + '</div></td>' +
      '<td>' + (q.a ? esc(q.a) : '<span class="muted" aria-label="Chưa có">–</span>') + '</td>' +
      '<td>' + (q.src ? '<button class="ev-link" type="button" data-src="' + k + '">' + esc(q.src.chunk ? q.src.loc : DOCS[q.src.doc].name) + '</button><div class="muted text-sm">' + (q.src.chunk ? esc(DOCS[q.src.doc].name) + ' · ' : 'Cả tài liệu · ') + esc(q.src.ver) + '</div>' : '<span class="muted" aria-label="Chưa có">–</span>') + '</td>' +
      (ro ? '' : '<td class="ev-qact">' + (i.del ? '<button class="btn btn-ghost btn-sm" type="button" data-qundo="' + k + '">Hoàn tác</button>' :
        '<button class="icon-btn" type="button" data-qedit="' + k + '" title="Sửa câu hỏi" aria-label="Sửa ' + i.qid + '">' + ICO.edit + '</button><button class="icon-btn" type="button" data-qdel="' + k + '" title="Gỡ khỏi bộ" aria-label="Gỡ ' + i.qid + '">' + ICO.trash + '</button>') + '</td>') + '</tr>';
  }

  /* add / edit one question (manual) */
  function qForm(set, item) {
    var W = work(set), docs = scopeDocs(set.kb, W.scope), q = item ? item.q : { q: '', a: '', src: null, origin: 'manual' }, read;
    dlg({ title: item ? 'Sửa câu hỏi · ' + item.qid : 'Thêm câu hỏi', size: 'md',
      html: '<div class="field"><label for="qf-q">Câu hỏi <span class="req">*</span></label><textarea class="input" id="qf-q" rows="2">' + esc(q.q) + '</textarea><span class="field-err" data-e-q hidden></span></div>' +
        '<div class="field"><label for="qf-a">Câu trả lời kỳ vọng <span class="muted">(tùy chọn)</span></label><textarea class="input" id="qf-a" rows="2" placeholder="Ý chính mà câu trả lời cần có">' + esc(q.a) + '</textarea></div>' +
        srcPicker(docs, q.src) + (docs.some(function (d) { return !DOCS[d].access; }) ? '<p class="muted text-sm">Chỉ chọn được tài liệu trong phạm vi bộ mà bạn có quyền xem.</p>' : ''),
      note: item && item.base ? 'Lưu bộ sẽ tạo bản sửa r' + ((ST.questions[item.qid] || []).length + 1) + ' cho câu này; các câu khác giữ bản sửa hiện tại.' : 'Câu hỏi vào bộ khi bạn lưu bộ câu hỏi.',
      actions: [{ l: 'Hủy' }, { l: item ? 'Cập nhật' : 'Thêm vào bộ', cls: 'btn-primary', fn: function (d) {
        var t = $('#qf-q', d).value.trim(), e = $('[data-e-q]', d);
        e.hidden = !!t; e.textContent = 'Nhập câu hỏi.'; if (!t) return false;
        var nq = { q: t, a: $('#qf-a', d).value.trim(), src: read(), origin: q.origin };
        if (item) item.q = nq;
        else W.items.push({ qid: newQid(), base: null, q: nq, del: false });
        save(); render();
      } }],
      mount: function (d) { read = mountPicker(d, q.src); $('#qf-q', d).focus(); } });
  }
  function newQid() {
    var ids = Object.keys(ST.questions); for (var s in ST.work) ST.work[s].items.forEach(function (i) { ids.push(i.qid); });
    return nextId('Q-', ids.filter(function (i) { return +i.replace(/\D/g, '') < 100; }), 3);
  }

  /* AI suggestions from documents: pick documents (scope + access) → preview, edit, choose → add the chosen ones */
  function suggest(set) {
    var W = work(set), docs = scopeDocs(set.kb, W.scope);
    dlg({ title: 'Gợi ý câu hỏi từ tài liệu', size: 'lg',
      html: '<div data-step="1"><p class="text-sm">Chọn tài liệu để AI đọc và đề xuất câu hỏi, ý trả lời kỳ vọng kèm đoạn nguồn. Chỉ có tài liệu trong phạm vi bộ (' + esc(scopeText(set.kb, W.scope)) + ') mà bạn có quyền xem.</p>' +
          '<div class="ev-docpick">' + (docs.length ? docs.map(function (x) { return '<label class="check"><input type="checkbox" data-sdoc value="' + x + '"' + (DOCS[x].access ? '' : ' disabled') + (x === docs[0] ? ' checked' : '') + '> ' + esc(DOCS[x].name) + ' <span class="muted text-sm">' + DOCS[x].ver + (DOCS[x].access ? '' : ' · bạn không có quyền xem') + '</span></label>'; }).join('') : '<p class="muted text-sm">Phạm vi bộ chưa có tài liệu.</p>') + '</div>' +
          '<div class="field ev-topk"><label for="sg-n">Số câu tối đa mỗi tài liệu</label><select class="input" id="sg-n"><option>2</option><option selected>3</option><option>5</option></select></div><span class="field-err" data-e-s hidden></span></div>' +
        '<div data-step="2" hidden><p class="text-sm muted" data-sg-status role="status"></p><div class="ev-sugs" data-sugs></div></div>',
      note: '<span data-sg-note>Gợi ý chỉ vào bộ khi bạn chọn và xác nhận.</span>',
      actions: [{ l: 'Hủy' }, { l: 'Quay lại', id: 'back', fn: function (d) { step(d, 1); return false; } }, { l: 'Tạo gợi ý', id: 'gen', cls: 'btn-primary', fn: function (d) { gen(d); return false; } },
        { l: 'Thêm câu đã chọn', id: 'add', cls: 'btn-primary', fn: function (d) { return addPicked(d); } }],
      mount: function (d) { step(d, 1); } });
    var SUG = [];
    function step(d, n) {
      $('[data-step="1"]', d).hidden = n !== 1; $('[data-step="2"]', d).hidden = n !== 2;
      $('[data-act="back"]', d).hidden = n !== 2; $('[data-act="gen"]', d).hidden = n !== 1; $('[data-act="add"]', d).hidden = n !== 2;
    }
    function gen(d) {
      var picked = $$('[data-sdoc]:checked', d).map(function (i) { return i.value; }), max = +$('#sg-n', d).value, e = $('[data-e-s]', d);
      e.hidden = !!picked.length; e.textContent = 'Chọn ít nhất một tài liệu.'; if (!picked.length) return;
      var have = W.items.map(function (i) { return norm(i.q.q); });
      SUG = [];
      picked.forEach(function (doc) { (D.SUGGEST[doc] || []).slice(0, max).forEach(function (s) { if (have.indexOf(norm(s[0])) === -1) SUG.push({ q: s[0], a: s[1], src: D.snap(doc, s[2]), on: true }); }); });
      step(d, 2); $('[data-act="add"]', d).disabled = true;
      $('[data-sg-status]', d).textContent = 'AI đang đọc ' + picked.length + ' tài liệu…'; $('[data-sugs]', d).innerHTML = '';
      setTimeout(function () { draw(d); }, 900);
    }
    function draw(d) {
      $('[data-sg-status]', d).textContent = SUG.length ? SUG.length + ' gợi ý. Mở nguồn để kiểm tra, sửa nội dung nếu cần và bỏ chọn câu không muốn thêm.' : 'Không có gợi ý mới: các câu từ tài liệu đã chọn đều có trong bộ.';
      $('[data-sugs]', d).innerHTML = SUG.map(function (s, k) {
        var doc = DOCS[s.src.doc];
        return '<div class="ev-sug' + (s.on ? '' : ' is-off') + '" data-k="' + k + '"><label class="check ev-sug-on"><input type="checkbox" data-on' + (s.on ? ' checked' : '') + '><span class="sr-only">Chọn gợi ý ' + (k + 1) + '</span></label><div class="ev-sug-b">' +
          '<div class="field"><label for="sg-q' + k + '">Câu hỏi</label><input class="input" id="sg-q' + k + '" data-f="q" value="' + esc(s.q) + '"><span class="field-err" data-e hidden>Nhập câu hỏi.</span></div>' +
          '<div class="field"><label for="sg-a' + k + '">Câu trả lời kỳ vọng</label><input class="input" id="sg-a' + k + '" data-f="a" value="' + esc(s.a) + '"></div>' +
          '<div class="ev-sug-src"><span class="muted text-sm">Nguồn:</span> <b class="text-sm">' + esc(doc.name) + '</b> <span class="text-sm">· ' + doc.ver + '</span> <label class="sr-only" for="sg-c' + k + '">Đoạn nguồn</label><select class="input input-sm" id="sg-c' + k + '" data-f="c"><option value="">Cả tài liệu</option>' +
            doc.chunks.map(function (c) { return '<option value="' + c.id + '"' + (c.id === s.src.chunk ? ' selected' : '') + '>' + esc(c.loc) + ' · ' + c.id + '</option>'; }).join('') + '</select><button class="ev-link text-sm" type="button" data-open>Mở nguồn</button></div>' +
          (s.src.chunk ? '<blockquote class="ev-quote is-sm">' + esc(s.src.text) + '</blockquote>' : '') + '</div></div>';
      }).join('');
      count(d);
      $$('.ev-sug', d).forEach(function (row) {
        var s = SUG[+row.getAttribute('data-k')];
        $('[data-on]', row).addEventListener('change', function (e) { s.on = e.target.checked; row.classList.toggle('is-off', !s.on); count(d); });
        $('[data-f="q"]', row).addEventListener('input', function (e) { s.q = e.target.value; });
        $('[data-f="a"]', row).addEventListener('input', function (e) { s.a = e.target.value; });
        $('[data-f="c"]', row).addEventListener('change', function (e) { s.src = D.snap(s.src.doc, e.target.value || null); draw(d); });
        $('[data-open]', row).addEventListener('click', function () { openSource(s.src, 'Nguồn gợi ý'); });
      });
    }
    function count(d) { var n = SUG.filter(function (s) { return s.on; }).length, b = $('[data-act="add"]', d); b.disabled = !n; b.textContent = n ? 'Thêm ' + n + ' câu đã chọn' : 'Thêm câu đã chọn'; }
    function addPicked(d) {
      var bad = false;
      $$('.ev-sug', d).forEach(function (row) { var s = SUG[+row.getAttribute('data-k')], e = $('[data-e]', row); e.hidden = !(s.on && !s.q.trim()); if (!e.hidden) bad = true; });
      if (bad) return false;
      var n = 0;
      SUG.forEach(function (s) { if (!s.on) return; W.items.push({ qid: newQid(), base: null, q: { q: s.q.trim(), a: s.a.trim(), src: s.src, origin: 'ai' }, del: false }); n++; });
      save(); render(); toast('Đã thêm ' + n + ' câu AI gợi ý. Lưu bộ để tạo phiên bản mới.');
    }
  }

  /* ======================= 3. run result ======================= */
  function viewRun(run) {
    var set = setOf(run.set), v = set.versions.filter(function (x) { return x.v === run.v; })[0], lv = latest(set);
    var sel = qs.get('q') && run.results.some(function (x) { return x.qid === qs.get('q'); }) ? qs.get('q') : run.results[0].qid;
    crumbs([['Evaluation Lab', '?'], [set.name, '?set=' + set.id], [run.id, '']]);
    function draw() {
      var outs = runOutcomes(run), running = outs.some(function (o) { return o.st === 'running'; });
      root.innerHTML = '<div class="ev-head"><div class="ev-title"><div class="ev-trow"><h1 class="page-title">Kết quả kiểm thử</h1><span class="chip chip-neutral mono">' + run.id + '</span>' + summary(run) + '</div>' +
          '<p class="muted">' + esc(set.name) + ' · v' + run.v + ' · KB: ' + esc(kbName(set.kb)) + ' · ' + esc(scopeText(set.kb, run.scope)) + ' · Top ' + run.topK + ' · ' + fmtDT(run.at) + ' · ' + esc(run.by) + '</p>' +
          (run.of ? '<p class="muted text-sm">' + (run.only ? 'Chạy lại câu ' + run.only : 'Chạy lại bộ') + ' từ <a class="link" href="?run=' + run.of + '">' + run.of + '</a>, cùng bộ câu hỏi và cấu hình.</p>' : '') + '</div>' +
          '<div class="ev-acts"><button class="btn btn-secondary ev-btn-accent" type="button" data-rerun' + (running ? ' disabled' : '') + '>' + ICO.redo + 'Chạy lại bộ câu hỏi</button></div></div>' +
        (lv && lv.v !== run.v ? '<div class="ev-banner"><span>Lượt này chạy bộ <b>v' + run.v + '</b>; bộ hiện ở v' + lv.v + '. Câu hỏi, kỳ vọng và kết quả dưới đây là của lượt chạy, không đổi theo phiên bản mới.</span><a class="btn btn-secondary btn-sm" href="?set=' + set.id + '&v=' + run.v + '">Xem bộ v' + run.v + '</a></div>' : '') +
        (running ? '<div class="ev-banner is-info" role="status"><span>Đang chạy qua luồng Ask/Agent: ' + outs.filter(function (o) { return o.st !== 'running'; }).length + '/' + outs.length + ' câu xong.</span></div>' : '') +
        '<div class="ev-grid is-run"><section class="card ev-card" aria-labelledby="ev-rq"><div class="ev-chead"><h2 class="card-title" id="ev-rq">Kết quả theo câu hỏi</h2></div>' +
          '<table class="table ev-table ev-res"><caption class="sr-only">Kết quả theo câu hỏi</caption><thead><tr><th scope="col">Câu hỏi</th><th scope="col">Kết quả</th><th scope="col">Lý do</th></tr></thead><tbody>' +
          run.results.map(function (x, k) { var q = rev(x.qid, x.r), o = outs[k]; return '<tr class="ev-row' + (x.qid === sel ? ' is-sel' : '') + '" data-q="' + x.qid + '" tabindex="0" aria-selected="' + (x.qid === sel) + '"><td><div class="ev-qt">' + esc(q.q) + '</div><div class="ev-origin"><span class="mono">' + x.qid + '</span> · r' + x.r + '</div></td><td>' + chip(o.st) + '</td><td class="ev-why">' + esc(o.why) + '</td></tr>'; }).join('') +
          '</tbody></table></section>' +
        '<section class="card ev-card ev-det" aria-labelledby="ev-dh"><div class="ev-chead"><h2 class="card-title" id="ev-dh">Chi tiết câu hỏi</h2></div><div data-det></div></section></div>';
      detail();
    }
    function detail() {
      var x = run.results.filter(function (r) { return r.qid === sel; })[0], q = rev(x.qid, x.r), o = outcome(x, q, run.topK), box = $('[data-det]');
      var head = '<p class="ev-dq"><b>' + esc(q.q) + '</b><span class="muted text-sm"> ' + x.qid + ' · bản sửa r' + x.r + ' · ' + (q.origin === 'ai' ? 'AI gợi ý' : 'Tự soạn') + '</span></p>';
      if (o.st === 'running') { box.innerHTML = head + '<p class="muted">Đang chờ câu trả lời từ Ask/Agent…</p>'; return; }
      var ans = x.st === 'error' ? '<div class="ev-block is-err"><h3>Câu trả lời thực tế</h3><p><b>Lỗi chạy.</b> ' + esc(x.err) + '</p><p class="muted text-sm">Không có câu trả lời, trích dẫn hay kết quả truy xuất. Chạy lại câu hỏi để thử lại.</p></div>' :
        '<div class="ev-block"><h3>Câu trả lời thực tế</h3><p class="ev-ans">' + esc(x.ans).replace(/\[(\d+)\]/g, function (m, n) { return x.cites[n - 1] ? '<button class="ev-cite" type="button" data-cite="' + (n - 1) + '" aria-label="Trích dẫn ' + n + '">[' + n + ']</button>' : m; }) + '</p>' +
          (x.cites.length ? '<ul class="ev-cites">' + x.cites.map(function (c, k) { var d = DOCS[c.doc]; return '<li><button class="ev-link" type="button" data-cite="' + k + '">' + ICO.ext + '[' + (k + 1) + '] ' + esc(d.name) + ' · ' + esc(c.ver) + (c.chunk ? ' · ' + esc(c.loc) : '') + '</button>' + (d.access ? '' : ' <span class="muted text-sm">(bạn không có quyền xem)</span>') + '</li>'; }).join('') + '</ul>' : '<p class="muted text-sm">Câu trả lời không có trích dẫn.</p>') + '</div>';
      var exp = '<div class="ev-block"><h3>Kỳ vọng</h3>' + (q.a ? '<p>' + esc(q.a) + '</p>' : '<p class="muted">Chưa nhập ý trả lời kỳ vọng.</p>') +
        (q.src ? '<p class="text-sm">Nguồn: ' + esc(DOCS[q.src.doc].name) + ' · ' + esc(q.src.chunk ? q.src.loc : 'cả tài liệu') + ' · ' + esc(q.src.ver) + ' <button class="ev-link" type="button" data-exp>Mở nguồn kỳ vọng</button></p>' : '<p class="muted text-sm">Chưa chọn nguồn kỳ vọng.</p>') + '</div>';
      var g = x.grade || {}, rt = o.rt || {};
      var crit = x.st === 'error' ? '' : '<div class="ev-crit"><div class="ev-crit-row"><span class="ev-crit-l">Truy xuất:</span>' + (rt.st ? chip(rt.st, true) : '<span class="chip chip-neutral">Không chấm</span>') + '<span class="muted text-sm">' + esc(rt.txt) + '</span>' +
        (rt.st === 'fail' ? '<button class="ev-link text-sm" type="button" data-exp>Mở nguồn kỳ vọng</button><span class="muted text-sm">để so với các đoạn đã truy xuất bên dưới.</span>' : '') + '</div>' +
        '<div class="ev-crit-row"><span class="ev-crit-l">Câu trả lời:</span>' + chip(g.a || 'pending', true) + (g.a ? '<span class="muted text-sm">' + esc(g.by) + ' · ' + fmtDT(g.at) + '</span>' : '<span class="muted text-sm">Đối chiếu với kỳ vọng và kiểm tra trích dẫn có hỗ trợ nội dung trả lời, rồi chấm.</span>') + '</div>' +
        '<div class="ev-grade" role="group" aria-label="Chấm câu trả lời"><span class="segmented"><button type="button" data-g="pass" aria-pressed="' + (g.a === 'pass') + '">' + ICO.ok + 'Đạt</button><button type="button" data-g="fail" aria-pressed="' + (g.a === 'fail') + '">' + ICO.x + 'Không đạt</button></span>' +
          (g.a ? '<button class="btn btn-ghost btn-sm" type="button" data-g="">Bỏ chấm</button>' : '') + '</div>' +
        '<div class="field ev-gnote" data-gnote' + (g.a === 'fail' ? '' : ' hidden') + '><label for="ev-gn">Lý do không đạt <span class="req">*</span></label><textarea class="input" id="ev-gn" rows="2" placeholder="Ví dụ: Câu trả lời ngược nghĩa với đoạn trích dẫn">' + esc(g.note || '') + '</textarea><span class="field-err" data-e-gn hidden>Nhập lý do để người khác hiểu vì sao không đạt.</span><div><button class="btn btn-secondary btn-sm" type="button" data-gsave>Lưu lý do</button></div></div></div>';
      var ret = x.st === 'error' ? '' : '<details class="ev-ret"' + (rt.st === 'fail' ? ' open' : '') + '><summary>Kết quả truy xuất (' + x.ret.length + ')</summary><ol class="ev-retl">' + x.ret.map(function (c, k) {
        var d = DOCS[c.doc], hit = q.src && c.doc === q.src.doc && (!q.src.chunk || c.chunk === q.src.chunk), ci = x.cites.map(function (z, j) { return z.doc === c.doc && z.chunk === c.chunk ? j + 1 : 0; }).filter(Boolean);
        return '<li><span class="ev-rank">#' + (k + 1) + '</span><div><button class="ev-link" type="button" data-ret="' + k + '">' + esc(c.loc) + ' · ' + esc(c.chunk) + ' · ' + esc(c.ver) + '</button>' + ICO.ext +
          (hit ? ' <span class="chip chip-success">Nguồn kỳ vọng</span>' : '') + (ci.length ? ' <span class="chip chip-info">Được trích dẫn [' + ci.join('][') + ']</span>' : '') +
          '<div class="muted text-sm">' + esc(d.name) + '</div>' + (d.access ? '<p class="ev-snip">' + esc(c.text) + '</p>' : '<p class="muted text-sm">Bạn không có quyền xem đoạn này.</p>') + '</div></li>';
      }).join('') + '</ol></details>';
      box.innerHTML = head + ans + exp + crit + ret + '<div class="ev-dfoot"><button class="btn btn-primary" type="button" data-rq>' + ICO.play + 'Chạy lại câu hỏi</button></div>';
      box.onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-cite')) return openSource(x.cites[+b.getAttribute('data-cite')], 'Trích dẫn [' + (+b.getAttribute('data-cite') + 1) + ']');
        if (b.hasAttribute('data-ret')) return openSource(x.ret[+b.getAttribute('data-ret')], 'Kết quả truy xuất #' + (+b.getAttribute('data-ret') + 1));
        if (b.hasAttribute('data-exp')) return openSource(q.src, 'Nguồn kỳ vọng · ' + x.qid);
        if (b.hasAttribute('data-rq')) return startRun(set, v, { only: x.qid, of: run.id, scope: run.scope, topK: run.topK });
        if (b.hasAttribute('data-g')) {
          var a = b.getAttribute('data-g') || null;
          if (a === 'fail' && !(g.note || '').trim()) { $('[data-gnote]', box).hidden = false; $$('[data-g]', box).forEach(function (z) { z.setAttribute('aria-pressed', String(z === b)); }); $('#ev-gn', box).focus(); return; }
          x.grade = { a: a, note: a === 'fail' ? g.note : '', by: ME, at: nowIso() }; save(); draw(); return;
        }
        if (b.hasAttribute('data-gsave')) {
          var n = $('#ev-gn', box).value.trim(), er = $('[data-e-gn]', box); er.hidden = !!n; if (!n) return;
          x.grade = { a: 'fail', note: n, by: ME, at: nowIso() }; save(); draw(); toast('Đã lưu đánh giá Không đạt.');
        }
      };
    }
    root.addEventListener('click', function (e) {
      var tr = e.target.closest('[data-q]'); if (tr && !e.target.closest('button,a')) { sel = tr.getAttribute('data-q'); history.replaceState(null, '', '?run=' + run.id + '&q=' + sel); draw(); return; }
      if (e.target.closest('[data-rerun]')) startRun(set, v, { of: run.id, scope: run.scope, topK: run.topK });
    });
    root.addEventListener('keydown', function (e) { var tr = e.target.closest('[data-q]'); if (tr && e.target === tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sel = tr.getAttribute('data-q'); draw(); var t = $('[data-q="' + sel + '"]'); if (t) t.focus(); } });
    draw();
    progress(run, draw);
  }

  /* ---------- router ---------- */
  function render() {
    var s = qs.get('set') && setOf(qs.get('set')), r = qs.get('run') && runOf(qs.get('run'));
    var fresh = root.cloneNode(false); root.parentNode.replaceChild(fresh, root); root = fresh;
    if (r) return viewRun(r);
    if (s) return viewSet(s);
    if (qs.get('set') || qs.get('run')) { crumbs([['Evaluation Lab', '?'], ['Không tìm thấy', '']]); root.innerHTML = '<div class="ev-empty"><b>Không tìm thấy bộ câu hỏi hoặc lượt chạy</b><a class="btn btn-secondary btn-sm" href="?">Về danh sách bộ câu hỏi</a></div>'; return; }
    viewList();
  }
  window.EVAL = { state: function () { return ST; }, outcome: outcome };
  document.addEventListener('DOMContentLoaded', function () { root = document.getElementById('ev-root'); render(); });
})();
