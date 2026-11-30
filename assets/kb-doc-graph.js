/* Document Detail · tab Knowledge Graph (needs kb-doc.js → window.KD).
   Own version line: GP published gN, GD saved draft, GW working copy. Publish → gN+1 linked to the current document version.
   Every entity / relationship change is validated against the approved ontology (DATA.ontology), which is read-only here. */
(function () {
  var KD, S, DATA, ONT, $, $$, esc;
  var VIEW = { k: 1, tx: 0, ty: 0, fitted: false }, SEL = null, EDIT = false, Q = '', R = 24;
  var drag = null;

  function T(t) { return ONT.types[t]; }
  function REL(t) { return ONT.rels[t]; }
  function node(G, id) { return KD.byId(G.nodes, id); }
  function edge(G, id) { return KD.byId(G.edges, id); }
  function nid(prefix, list) { var n = 1; list.forEach(function (x) { var m = +String(x.id).slice(1); if (m >= n) n = m + 1; }); return prefix + n; }
  function propRows(defs, vals) {
    return defs.length ? defs.map(function (p) { var v = vals[p.k]; return '<dt>' + esc(p.l) + (p.req ? ' <span class="kd-req" title="Bắt buộc theo ontology">*</span>' : '') + '</dt><dd>' + (v ? esc(v) : '<span class="muted">—</span>') + '</dd>'; }).join('') : '<dt>Thuộc tính</dt><dd class="muted">Ontology không định nghĩa thuộc tính</dd>';
  }
  function evLinks(ev) { return ev && ev.length ? ev.map(function (c) { return '<button type="button" class="link kd-evlink mono" data-ev="' + c + '">' + c + '</button>'; }).join(' ') : '<span class="muted">Thêm thủ công, chưa có evidence</span>'; }

  /* ---------- diff / validation ---------- */
  function strip(x) { var o = KD.clone(x); delete o.x; delete o.y; return o; }
  function status(kind, id) {
    var p = kind === 'n' ? node(S.GP, id) : edge(S.GP, id), w = kind === 'n' ? node(S.GW, id) : edge(S.GW, id);
    if (!p) return 'new'; if (!KD.same(strip(p), strip(w))) return 'mod'; return '';
  }
  function diffGraph(A, B) {
    var out = [];
    [['nodes', 'Entity'], ['edges', 'Relationship']].forEach(function (k) {
      B[k[0]].forEach(function (b) { var a = KD.byId(A[k[0]], b.id); if (!a) out.push({ comp: k[1], act: 'Thêm', x: b }); else if (!KD.same(strip(a), strip(b))) out.push({ comp: k[1], act: 'Sửa', x: b, a: a }); });
      A[k[0]].forEach(function (a) { if (!KD.byId(B[k[0]], a.id)) out.push({ comp: k[1], act: 'Xóa', x: a, a: a }); });
    });
    return out;
  }
  function label(G, x, comp) {
    if (comp === 'Entity') return x.name + ' (' + T(x.type).label + ')';
    var f = node(G, x.from) || node(S.GP, x.from), t = node(G, x.to) || node(S.GP, x.to);
    return (f ? f.name : x.from) + ' —' + REL(x.type).label + '→ ' + (t ? t.name : x.to);
  }
  function propsText(x) { return Object.keys(x.props).filter(function (k) { return x.props[k]; }).map(function (k) { return k + ': ' + x.props[k]; }).join('\n') + (x.name ? '\nname: ' + x.name : ''); }
  function summary(d) {
    var c = { Thêm: 0, Sửa: 0, Xóa: 0 }; d.forEach(function (x) { c[x.act]++; });
    return d.length ? [c.Thêm ? '+' + c.Thêm + ' thêm' : '', c.Sửa ? c.Sửa + ' sửa' : '', c.Xóa ? c.Xóa + ' xóa' : ''].filter(Boolean).join(' · ') : 'Không có thay đổi';
  }
  /* returns an error string, or '' when the relationship fits the ontology */
  function relError(type, from, to) {
    var r = REL(type), f = node(S.GW, from), t = node(S.GW, to);
    if (!r || !f || !t) return 'Chọn đủ entity nguồn, quan hệ và entity đích.';
    if (from === to) return 'Entity không thể nối với chính nó.';
    var bad = [];
    if (r.from.indexOf(f.type) === -1) bad.push('nguồn phải là ' + r.from.map(function (x) { return T(x).label; }).join(' / ') + ', "' + f.name + '" là ' + T(f.type).label);
    if (r.to.indexOf(t.type) === -1) bad.push('đích phải là ' + r.to.map(function (x) { return T(x).label; }).join(' / ') + ', "' + t.name + '" là ' + T(t.type).label);
    return bad.length ? 'Ontology ' + ONT.ver + ' không cho phép: quan hệ "' + r.label + '" có ' + bad.join('; ') + '.' : '';
  }
  function validate(G) {
    var errs = [];
    G.nodes.forEach(function (n) { T(n.type).props.forEach(function (p) { if (p.req && !n.props[p.k]) errs.push('Entity "' + n.name + '" thiếu thuộc tính bắt buộc ' + p.l); }); });
    G.edges.forEach(function (e) { var m = relError(e.type, e.from, e.to); if (m) errs.push(m); REL(e.type).props.forEach(function (p) { if (p.req && !e.props[p.k]) errs.push('Quan hệ ' + e.id + ' thiếu ' + p.l); }); });
    return errs;
  }

  /* ---------- save / discard / publish ---------- */
  function save(silent) {
    var d = diffGraph(S.GD, S.GW); if (!d.length) return;
    var gv = KD.nextVer(S.graphVer, 'g');
    d.forEach(function (x) {
      KD.rec({ comp: x.comp, act: x.act, field: label(S.GW, x.x, x.comp), old: x.a ? propsText(x.a) : '', nw: x.act === 'Xóa' ? '' : propsText(x.x), sum: x.act + ' ' + (x.comp === 'Entity' ? 'entity ' : 'quan hệ ') + label(S.GW, x.x, x.comp), ver: gv + ' (nháp)', st: 'Draft' });
    });
    S.GD = KD.clone(S.GW);
    if (!silent) KD.toast('Đã lưu bản nháp Graph ' + gv + '. Graph ' + S.graphVer + ' vẫn đang dùng cho tìm kiếm.');
    KD.rerender();
  }
  function discard() {
    var gv = KD.nextVer(S.graphVer, 'g');
    KD.confirmDlg('Hủy bản nháp Graph ' + gv + '?', '<p>Mọi thay đổi entity và quan hệ chưa publish sẽ bị bỏ, graph quay về <b>' + S.graphVer + '</b>.</p>', 'Hủy bản nháp', function () {
      if (KD.hasGraphDraft()) KD.rec({ comp: 'Version', act: 'Hủy nháp', field: 'Bản nháp Graph ' + gv, old: summary(diffGraph(S.GP, S.GD)), nw: '', sum: 'Hủy bản nháp Graph ' + gv, ver: gv + ' (nháp)', st: 'Draft' });
      S.GD = KD.clone(S.GP); S.GW = KD.clone(S.GP); S.gBase = S.graphVer; SEL = null; EDIT = false; KD.rerender(); KD.toast('Đã hủy bản nháp Graph.');
    }, true);
  }
  function publish() {
    if (KD.unsaved('graph')) {
      KD.dlg({ title: 'Có thay đổi chưa lưu', html: '<p>Lưu các thay đổi graph đang mở vào bản nháp trước khi publish?</p>', actions: [{ l: 'Hủy' }, { l: 'Lưu nháp và tiếp tục', cls: 'btn-primary', fn: function () { save(true); setTimeout(publish, 50); } }] });
      return;
    }
    if (!KD.hasGraphDraft()) return KD.toast('Chưa có bản nháp Graph để publish.');
    var gv = KD.nextVer(S.graphVer, 'g'), d = diffGraph(S.GP, S.GD), errs = validate(S.GD);
    var h = '<p class="kd-pub-sum">' + summary(d) + '</p>' +
      (errs.length ? '<div class="banner banner-error kd-gban"><b>Không publish được: ' + errs.length + ' lỗi theo ontology</b><ul>' + errs.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul></div>'
        : '<p class="kd-note">✓ ' + S.GD.nodes.length + ' entity và ' + S.GD.edges.length + ' quan hệ hợp lệ theo ontology <b>' + esc(ONT.name) + ' ' + ONT.ver + '</b> (đã phê duyệt ' + ONT.approved + ').</p>') +
      '<h3 class="kd-sub">Thay đổi</h3><table class="table table-dense kd-mini"><thead><tr><th>Thành phần</th><th>Hành động</th><th>Đối tượng</th></tr></thead><tbody>' +
      d.map(function (x) { return '<tr><td>' + x.comp + '</td><td>' + x.act + '</td><td>' + esc(label(S.GD, x.x, x.comp)) + '</td></tr>'; }).join('') + '</tbody></table>' +
      (S.gBase !== S.graphVer ? '<p class="kd-note is-warn">Bản nháp dựa trên ' + S.gBase + ', graph hiện tại là ' + S.graphVer + '. Publish sẽ thay ' + S.graphVer + ' bằng bản nháp này.</p>' : '') +
      '<h3 class="kd-sub">Xử lý sau khi publish</h3><ul class="kd-jobplan"><li class="on"><span class="kd-jp-ico">✓</span><b>Cập nhật Graph index</b><span class="muted"> · ' + d.length + ' thay đổi</span></li><li class="on"><span class="kd-jp-ico">✓</span><b>Đồng bộ entity search</b><span class="muted"> · entity dùng cho Ask / Search</span></li><li class="off"><span class="kd-jp-ico">–</span>Re-chunking, Re-embedding<span class="muted"> · không chạy: tài liệu không đổi</span></li></ul>' +
      '<p class="kd-note">Graph ' + gv + ' sẽ được liên kết với tài liệu <b>' + S.docVer + '</b>.</p>';
    KD.dlg({ title: 'Publish Graph ' + gv + '?', size: 'lg', html: h, actions: [{ l: 'Hủy' }].concat(errs.length ? [] : [{ l: 'Publish ' + gv, cls: 'btn-primary', fn: function () { doPublish(gv, d); } }]) });
  }
  function doPublish(gv, d) {
    var prev = S.graphVer;
    S.GP = KD.clone(S.GD); S.GW = KD.clone(S.GD);
    S.graphVersions.unshift({ v: gv, docV: S.docVer, at: KD.nowIso(), by: KD.DATA.me, note: 'Sửa tay: ' + summary(d) });
    S.graphVer = gv; S.gBase = gv;
    KD.rec({ comp: 'Version', act: 'Publish', field: 'Phiên bản Graph', old: prev, nw: gv, sum: 'Publish Graph ' + gv + ' (từ tài liệu ' + S.docVer + '): ' + summary(d), ver: gv + ' (từ ' + S.docVer + ')', st: 'Published' });
    var job = { id: 'JOB-' + (S.jid++), target: 'graph', ver: gv, st: 'queued', start: KD.nowIso(), steps: [
      { k: 'gindex', n: 'Cập nhật Graph index', d: d.length + ' thay đổi', st: 'queued' },
      { k: 'gsync', n: 'Đồng bộ entity search', d: S.GP.nodes.length + ' entity', st: 'queued' }] };
    KD.runJob(job);
    KD.toast('Đã publish Graph ' + gv + ' và tạo ' + job.id + '.');
    KD.rerender();
  }

  /* ---------- render ---------- */
  function render() {
    var pane = $('[data-kd-pane="graph"]');
    if (!pane.firstChild) build(pane);
    if (SEL && !(SEL.k === 'n' ? node(S.GW, SEL.id) : edge(S.GW, SEL.id))) { SEL = null; EDIT = false; }
    bar(); draw(); inspector(); versions();
    if (!VIEW.fitted) { VIEW.fitted = true; fit(); }
  }
  function build(pane) {
    pane.innerHTML =
      '<div class="kd-gbar card" data-g-bar></div>' +
      '<div class="kd-split kd-split-g">' +
      '<section class="card kd-panel"><div class="kd-ptool"><b>Knowledge Graph</b><span class="muted text-sm" data-g-count></span><span class="grow"></span>' +
        '<input class="input input-sm kd-g-q" type="search" placeholder="Tìm entity…" data-g-q aria-label="Tìm entity">' +
        '<button class="btn btn-secondary btn-sm" type="button" data-g-addn>+ Entity</button><button class="btn btn-secondary btn-sm" type="button" data-g-adde>+ Quan hệ</button></div>' +
        '<div class="kd-gcanvas" data-g-canvas><svg data-g-svg role="img" aria-label="Knowledge Graph của tài liệu"><defs><marker id="kd-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--muted)"/></marker><marker id="kd-arr-s" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--text)"/></marker></defs><g data-g-root></g></svg>' +
          '<div class="kd-gzoom"><button class="icon-btn is-sm" type="button" data-gz="1.2" aria-label="Phóng to">+</button><button class="icon-btn is-sm" type="button" data-gz="0.83" aria-label="Thu nhỏ">−</button><button class="icon-btn is-sm" type="button" data-gfit aria-label="Vừa khung" title="Vừa khung">⤢</button><span class="tnum text-sm" data-gzv></span></div>' +
          '<div class="kd-glegend" data-g-legend></div></div>' +
        '<div class="kd-pfoot"><span class="muted text-sm">Kéo nền để di chuyển, cuộn để phóng to, kéo entity để sắp xếp. Bấm entity hoặc quan hệ để xem chi tiết.</span><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-g-ont>Xem ontology</button></div></section>' +
      '<section class="card kd-panel kd-ginsp" data-g-insp></section></div>' +
      '<section class="card kd-gvers" data-g-vers></section>';
    var svg = $('[data-g-svg]', pane);
    $('[data-g-q]', pane).addEventListener('input', function (e) { Q = e.target.value.trim().toLowerCase(); draw(); });
    $('[data-g-addn]', pane).addEventListener('click', addNode);
    $('[data-g-adde]', pane).addEventListener('click', function () { addEdge(SEL && SEL.k === 'n' ? SEL.id : ''); });
    $('[data-g-ont]', pane).addEventListener('click', ontologyDlg);
    $$('[data-gz]', pane).forEach(function (b) { b.addEventListener('click', function () { var r = svg.getBoundingClientRect(); zoomAt(+b.getAttribute('data-gz'), r.width / 2, r.height / 2); }); });
    $('[data-gfit]', pane).addEventListener('click', fit);
    svg.addEventListener('wheel', function (e) { e.preventDefault(); var r = svg.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.1 : 0.9, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    svg.addEventListener('pointerdown', function (e) {
      var n = e.target.closest('[data-gn]'), ed = e.target.closest('[data-ge]');
      drag = { x: e.clientX, y: e.clientY, tx: VIEW.tx, ty: VIEW.ty, moved: false, n: n && n.getAttribute('data-gn'), e: ed && ed.getAttribute('data-ge') };
      if (drag.n) { var nd = node(S.GW, drag.n); drag.nx = nd.x; drag.ny = nd.y; }
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      if (!drag.moved) return;
      if (drag.n) { [S.GW, S.GD, S.GP].forEach(function (G) { var nd = node(G, drag.n); if (nd) { nd.x = drag.nx + dx / VIEW.k; nd.y = drag.ny + dy / VIEW.k; } }); }
      else { VIEW.tx = drag.tx + dx; VIEW.ty = drag.ty + dy; }
      draw();
    });
    svg.addEventListener('pointerup', function () {
      if (!drag) return;
      var d = drag; drag = null;
      if (d.moved) return;
      if (EDIT && !(SEL && ((d.n && SEL.id === d.n) || (d.e && SEL.id === d.e)))) { KD.toast('Đang sửa: bấm Cập nhật hoặc Hủy trước.'); return; }
      SEL = d.n ? { k: 'n', id: d.n } : d.e ? { k: 'e', id: d.e } : null; EDIT = false;
      draw(); inspector();
    });
  }
  /* node positions are layout, not content: kept in sync across GP/GD/GW so dragging never creates a draft */
  function zoomAt(f, cx, cy) { var k = Math.max(0.4, Math.min(2.5, VIEW.k * f)); VIEW.tx = cx - (cx - VIEW.tx) * k / VIEW.k; VIEW.ty = cy - (cy - VIEW.ty) * k / VIEW.k; VIEW.k = k; draw(); }
  function fit() {
    var svg = $('[data-g-svg]'); if (!svg) return; var r = svg.getBoundingClientRect(); if (!r.width) return;
    var xs = S.GW.nodes.map(function (n) { return n.x; }), ys = S.GW.nodes.map(function (n) { return n.y; });
    if (!xs.length) { VIEW.k = 1; VIEW.tx = 0; VIEW.ty = 0; draw(); return; }
    var x0 = Math.min.apply(0, xs) - 70, x1 = Math.max.apply(0, xs) + 70, y0 = Math.min.apply(0, ys) - 50, y1 = Math.max.apply(0, ys) + 60;
    VIEW.k = Math.max(0.4, Math.min(1.4, Math.min(r.width / (x1 - x0), r.height / (y1 - y0))));
    VIEW.tx = (r.width - (x1 - x0) * VIEW.k) / 2 - x0 * VIEW.k; VIEW.ty = (r.height - (y1 - y0) * VIEW.k) / 2 - y0 * VIEW.k;
    draw();
  }
  function draw() {
    var root = $('[data-g-root]'); if (!root) return;
    root.setAttribute('transform', 'translate(' + VIEW.tx + ' ' + VIEW.ty + ') scale(' + VIEW.k + ')');
    $('[data-gzv]').textContent = Math.round(VIEW.k * 100) + '%';
    var G = S.GW, hit = function (n) { return !Q || n.name.toLowerCase().indexOf(Q) !== -1 || T(n.type).label.toLowerCase().indexOf(Q) !== -1; };
    var selN = SEL && SEL.k === 'n' ? SEL.id : null, selE = SEL && SEL.k === 'e' ? SEL.id : null;
    var h = G.edges.map(function (e) {
      var a = node(G, e.from), b = node(G, e.to); if (!a || !b) return '';
      var dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L;
      var x1 = a.x + ux * R, y1 = a.y + uy * R, x2 = b.x - ux * (R + 3), y2 = b.y - uy * (R + 3), st = status('e', e.id), on = selE === e.id || (selN && (e.from === selN || e.to === selN));
      var dim = Q && !(hit(a) || hit(b));
      return '<g class="kd-ge' + (on ? ' is-on' : '') + (st ? ' is-' + st : '') + (dim ? ' is-dim' : '') + '" data-ge="' + e.id + '"><line class="kd-ge-hit" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/><line class="kd-ge-l" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" marker-end="url(#' + (on ? 'kd-arr-s' : 'kd-arr') + ')"/>' +
        '<text class="kd-ge-t" x="' + (a.x + b.x) / 2 + '" y="' + ((a.y + b.y) / 2 - 4) + '">' + esc(REL(e.type).label) + (st ? ' •' : '') + '</text></g>';
    }).join('') + G.nodes.map(function (n) {
      var st = status('n', n.id), t = T(n.type), nm = n.name.length > 26 ? n.name.slice(0, 25) + '…' : n.name;
      return '<g class="kd-gn' + (selN === n.id ? ' is-sel' : '') + (st ? ' is-' + st : '') + (Q && !hit(n) ? ' is-dim' : '') + (Q && hit(n) ? ' is-hit' : '') + '" data-gn="' + n.id + '" transform="translate(' + n.x + ' ' + n.y + ')" tabindex="0" role="button" aria-label="' + esc(n.name + ', ' + t.label) + '">' +
        '<circle class="kd-gn-ring" r="' + (R + 5) + '"/><circle class="kd-gn-c" r="' + R + '" style="fill:' + t.color + '"/><text class="kd-gn-i" y="4">' + esc(t.label.split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase()) + '</text>' +
        '<text class="kd-gn-t" y="' + (R + 16) + '">' + esc(nm) + '</text>' + (st ? '<text class="kd-gn-b" x="' + (R - 2) + '" y="' + (-R + 4) + '">' + (st === 'new' ? 'Mới' : 'Sửa') + '</text>' : '') + '</g>';
    }).join('');
    root.innerHTML = h;
    $('[data-g-count]').textContent = G.nodes.length + ' entity · ' + G.edges.length + ' quan hệ';
    var used = {}; G.nodes.forEach(function (n) { used[n.type] = 1; });
    $('[data-g-legend]').innerHTML = Object.keys(used).map(function (k) { return '<span><i style="background:' + T(k).color + '"></i>' + esc(T(k).label) + '</span>'; }).join('');
  }
  function bar() {
    var b = $('[data-g-bar]'), un = KD.unsaved('graph'), dr = KD.hasGraphDraft(), gv = KD.nextVer(S.graphVer, 'g'), cur = S.graphVersions[0];
    var d = diffGraph(S.GP, S.GW);
    var stale = S.gBase !== S.graphVer && (dr || un);
    var docDraft = !KD.same(S.D, S.P);
    b.innerHTML = '<div class="kd-gstat"><span class="kd-verlbl">Graph đang publish</span><span><b>' + S.graphVer + '</b> <span class="chip chip-success">Đã publish</span></span><span class="muted text-sm">Sinh từ tài liệu ' + cur.docV + ' · ' + KD.fmtDT(cur.at) + '</span></div>' +
      '<div class="kd-gstat' + (dr || un ? ' is-draft' : '') + '"><span class="kd-verlbl">Bản nháp Graph</span>' + (dr || un ? '<span><span class="kd-dot"></span><b>' + gv + '</b> <span class="chip chip-warning">' + (un ? 'Chưa lưu' : 'Draft') + '</span></span><span class="muted text-sm">' + summary(d) + '</span>' : '<span class="muted">Không có</span>') + '</div>' +
      '<div class="kd-gstat"><span class="kd-verlbl">Ontology</span><span><b>' + esc(ONT.name) + ' ' + ONT.ver + '</b></span><span class="muted text-sm">Đã phê duyệt · chỉ đọc</span></div>' +
      '<span class="grow"></span>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-g-discard' + (dr || un ? '' : ' disabled') + '>Hủy bản nháp</button>' +
      '<button class="btn btn-secondary btn-sm" type="button" data-g-save' + (un ? '' : ' disabled') + '>Lưu bản nháp Graph</button>' +
      '<button class="btn btn-primary btn-sm" type="button" data-g-pub' + (dr || un ? '' : ' disabled') + '>' + (dr || un ? 'Publish Graph ' + gv : 'Publish Graph Version') + '</button>' +
      (stale ? '<div class="banner banner-warning kd-gban">Bản nháp dựa trên ' + S.gBase + ', nhưng KG enrichment đã tạo ' + S.graphVer + '. Kiểm tra lại trước khi publish để không ghi đè thay đổi mới.</div>' : '') +
      (docDraft ? '<div class="banner banner-info kd-gban">Tài liệu có bản nháp ' + KD.nextVer(S.docVer) + ' chưa publish. Graph vẫn dựa trên tài liệu ' + S.docVer + '; KG enrichment chỉ chạy khi publish tài liệu.</div>' : '');
    b.querySelector('[data-g-discard]').addEventListener('click', discard);
    b.querySelector('[data-g-save]').addEventListener('click', function () { save(); });
    b.querySelector('[data-g-pub]').addEventListener('click', publish);
  }
  function inspector() {
    var box = $('[data-g-insp]'), G = S.GW, h;
    if (!SEL) {
      var d = diffGraph(S.GP, S.GW), cnt = {};
      G.nodes.forEach(function (n) { cnt[n.type] = (cnt[n.type] || 0) + 1; });
      h = '<div class="kd-ptool"><b>Tổng quan</b></div><div class="kd-pbody kd-gib"><p class="muted text-sm">Chọn một entity hoặc quan hệ trên graph để xem thuộc tính và evidence.</p>' +
        '<dl class="kd-kv">' + Object.keys(cnt).map(function (k) { return '<dt><i class="kd-sw" style="background:' + T(k).color + '"></i>' + esc(T(k).label) + '</dt><dd>' + cnt[k] + '</dd>'; }).join('') + '<dt>Quan hệ</dt><dd>' + G.edges.length + '</dd></dl>' +
        (d.length ? '<h3 class="kd-sub">Thay đổi so với ' + S.graphVer + '</h3><ul class="kd-glist">' + d.map(function (x) { return '<li><span class="chip ' + ({ Thêm: 'chip-success', Sửa: 'chip-info', Xóa: 'chip-error' })[x.act] + '">' + x.act + '</span> ' + esc(label(x.act === 'Xóa' ? S.GP : G, x.x, x.comp)) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
    } else if (SEL.k === 'n') h = nodeInsp(node(G, SEL.id));
    else h = edgeInsp(edge(G, SEL.id));
    box.innerHTML = h;
    bindInsp(box);
  }
  function nodeInsp(n) {
    var t = T(n.type), st = status('n', n.id), rels = S.GW.edges.filter(function (e) { return e.from === n.id || e.to === n.id; });
    var head = '<div class="kd-ptool"><i class="kd-sw" style="background:' + t.color + '"></i><b>' + esc(n.name) + '</b><span class="chip chip-neutral">' + esc(t.label) + '</span>' + (st ? '<span class="chip chip-warning">' + (st === 'new' ? 'Mới · ' : 'Đã sửa · ') + (KD.unsaved('graph') ? 'chưa lưu' : 'nháp') + '</span>' : '') + '<span class="grow"></span><button class="icon-btn is-sm" type="button" data-gi-x aria-label="Bỏ chọn">×</button></div>';
    if (EDIT) return head + '<div class="kd-pbody kd-gib"><div class="field"><label for="gi-name">Tên entity</label><input id="gi-name" class="input input-sm" value="' + esc(n.name) + '"></div>' +
      '<div class="field"><label>Loại (ontology)</label><div class="muted text-sm">' + esc(t.label) + ' · không đổi được, xóa và tạo lại nếu sai loại</div></div>' +
      t.props.map(function (p) { return '<div class="field"><label for="gi-' + p.k + '">' + esc(p.l) + (p.req ? ' *' : '') + '</label><input id="gi-' + p.k + '" class="input input-sm" data-gp="' + p.k + '" value="' + esc(n.props[p.k] || '') + '"></div>'; }).join('') +
      '<p class="muted text-sm">Chỉ nhập được thuộc tính có trong ontology ' + ONT.ver + '.</p><p class="field-err" data-gi-err hidden></p>' +
      '<div class="kd-ck-acts"><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-gi-cancel>Hủy</button><button class="btn btn-primary btn-sm" type="button" data-gi-ok>Cập nhật</button></div></div>';
    return head + '<div class="kd-pbody kd-gib"><dl class="kd-kv"><dt>ID</dt><dd class="mono">' + n.id + '</dd>' + propRows(t.props, n.props) +
      '<dt>Evidence</dt><dd>' + evLinks(n.ev) + '</dd>' + (n.verified ? '<dt>KG enrichment</dt><dd>Kiểm tra lại theo tài liệu ' + n.verified + '</dd>' : '') + '</dl>' +
      '<h3 class="kd-sub">Quan hệ (' + rels.length + ')</h3><ul class="kd-glist">' + (rels.length ? rels.map(function (e) { return '<li><button type="button" class="link" data-gsel="' + e.id + '">' + esc(label(S.GW, e, 'Relationship')) + '</button></li>'; }).join('') : '<li class="muted">Chưa có quan hệ</li>') + '</ul>' +
      '<div class="kd-ck-acts"><button class="btn btn-secondary btn-sm" type="button" data-gi-edit>Sửa</button><button class="btn btn-secondary btn-sm" type="button" data-gi-rel>+ Quan hệ từ entity này</button><span class="grow"></span><button class="btn btn-danger-outline btn-sm" type="button" data-gi-del>Xóa</button></div></div>';
  }
  function edgeInsp(e) {
    var r = REL(e.type), st = status('e', e.id), f = node(S.GW, e.from), t = node(S.GW, e.to);
    var head = '<div class="kd-ptool"><b>Quan hệ: ' + esc(r.label) + '</b><span class="chip chip-neutral mono">' + e.type + '</span>' + (st ? '<span class="chip chip-warning">' + (st === 'new' ? 'Mới' : 'Đã sửa') + '</span>' : '') + '<span class="grow"></span><button class="icon-btn is-sm" type="button" data-gi-x aria-label="Bỏ chọn">×</button></div>';
    var ends = '<dt>Nguồn</dt><dd><button type="button" class="link" data-gsel="' + f.id + '">' + esc(f.name) + '</button> <span class="muted text-sm">' + esc(T(f.type).label) + '</span></dd><dt>Đích</dt><dd><button type="button" class="link" data-gsel="' + t.id + '">' + esc(t.name) + '</button> <span class="muted text-sm">' + esc(T(t.type).label) + '</span></dd>';
    if (EDIT) return head + '<div class="kd-pbody kd-gib"><dl class="kd-kv">' + ends + '</dl>' +
      (r.props.length ? r.props.map(function (p) { return '<div class="field"><label for="gi-' + p.k + '">' + esc(p.l) + (p.req ? ' *' : '') + '</label><input id="gi-' + p.k + '" class="input input-sm" data-gp="' + p.k + '" value="' + esc(e.props[p.k] || '') + '"></div>'; }).join('') : '<p class="muted text-sm">Ontology không định nghĩa thuộc tính cho quan hệ này. Muốn đổi nguồn / đích, xóa và tạo quan hệ mới.</p>') +
      '<p class="field-err" data-gi-err hidden></p><div class="kd-ck-acts"><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-gi-cancel>Hủy</button><button class="btn btn-primary btn-sm" type="button" data-gi-ok>Cập nhật</button></div></div>';
    return head + '<div class="kd-pbody kd-gib"><dl class="kd-kv"><dt>ID</dt><dd class="mono">' + e.id + '</dd>' + ends + propRows(r.props, e.props) + '<dt>Evidence</dt><dd>' + evLinks(e.ev) + '</dd></dl>' +
      '<p class="muted text-sm">Ontology: ' + r.from.map(function (x) { return T(x).label; }).join(' / ') + ' → ' + r.to.map(function (x) { return T(x).label; }).join(' / ') + '</p>' +
      '<div class="kd-ck-acts">' + (r.props.length ? '<button class="btn btn-secondary btn-sm" type="button" data-gi-edit>Sửa thuộc tính</button>' : '') + '<span class="grow"></span><button class="btn btn-danger-outline btn-sm" type="button" data-gi-del>Xóa</button></div></div>';
  }
  function changed() { KD.renderTabs(); KD.renderHeader(); bar(); draw(); inspector(); }
  function bindInsp(box) {
    box.onclick = function (e) {
      var b;
      if ((b = e.target.closest('[data-ev]'))) return KD.goChunk(b.getAttribute('data-ev'));
      if ((b = e.target.closest('[data-gsel]'))) { var id = b.getAttribute('data-gsel'); SEL = { k: id[0] === 'n' ? 'n' : 'e', id: id }; EDIT = false; draw(); inspector(); return; }
      if (e.target.closest('[data-gi-x]')) { SEL = null; EDIT = false; draw(); inspector(); return; }
      if (e.target.closest('[data-gi-edit]')) { EDIT = true; inspector(); var f = $('input', box); if (f) f.focus(); return; }
      if (e.target.closest('[data-gi-cancel]')) { EDIT = false; inspector(); return; }
      if (e.target.closest('[data-gi-rel]')) return addEdge(SEL.id);
      if (e.target.closest('[data-gi-ok]')) {
        var x = SEL.k === 'n' ? node(S.GW, SEL.id) : edge(S.GW, SEL.id), defs = SEL.k === 'n' ? T(x.type).props : REL(x.type).props, props = {}, err = '';
        $$('[data-gp]', box).forEach(function (i) { var v = i.value.trim(); if (v) props[i.getAttribute('data-gp')] = v; });
        defs.forEach(function (p) { if (p.req && !props[p.k]) err = err || 'Thiếu "' + p.l + '" (bắt buộc theo ontology ' + ONT.ver + ').'; });
        var nm = $('#gi-name', box); if (nm && !nm.value.trim()) err = 'Tên entity không được để trống.';
        if (err) { var el = $('[data-gi-err]', box); el.textContent = err; el.hidden = false; return; }
        x.props = props; if (nm) x.name = nm.value.trim();
        EDIT = false; changed(); KD.toast('Đã cập nhật ' + (SEL.k === 'n' ? 'entity' : 'quan hệ') + ' (chưa lưu).');
        return;
      }
      if (e.target.closest('[data-gi-del]')) {
        if (SEL.k === 'n') {
          var n = node(S.GW, SEL.id), rels = S.GW.edges.filter(function (r) { return r.from === n.id || r.to === n.id; });
          KD.confirmDlg('Xóa entity "' + n.name + '"?', '<p>Entity bị gỡ khỏi bản nháp graph.' + (rels.length ? ' <b>' + rels.length + ' quan hệ</b> nối với entity này cũng bị xóa:</p><ul>' + rels.map(function (r) { return '<li>' + esc(label(S.GW, r, 'Relationship')) + '</li>'; }).join('') + '</ul>' : '</p>'), 'Xóa entity', function () {
            S.GW.nodes = S.GW.nodes.filter(function (x) { return x !== n; }); S.GW.edges = S.GW.edges.filter(function (r) { return rels.indexOf(r) === -1; }); SEL = null; changed();
          }, true);
        } else {
          var ed = edge(S.GW, SEL.id);
          KD.confirmDlg('Xóa quan hệ?', '<p>' + esc(label(S.GW, ed, 'Relationship')) + '</p>', 'Xóa quan hệ', function () { S.GW.edges = S.GW.edges.filter(function (x) { return x !== ed; }); SEL = null; changed(); }, true);
        }
      }
    };
  }
  function versions() {
    $('[data-g-vers]').innerHTML = '<div class="kd-ptool"><b>Lịch sử phiên bản Graph</b><span class="muted text-sm">Mỗi phiên bản graph gắn với phiên bản tài liệu mà nó được sinh ra hoặc sửa theo.</span></div>' +
      '<table class="table table-dense kd-mini"><thead><tr><th>Graph</th><th>Tài liệu</th><th>Thời gian</th><th>Người / hệ thống</th><th>Ghi chú</th></tr></thead><tbody>' +
      S.graphVersions.map(function (g, i) { return '<tr><td><b>' + g.v + '</b>' + (i === 0 ? ' <span class="chip chip-success">Hiện tại</span>' : '') + '</td><td>' + g.docV + '</td><td class="nowrap tnum">' + KD.fmtDT(g.at) + '</td><td>' + esc(g.by) + '</td><td class="text-sm">' + esc(g.note) + '</td></tr>'; }).join('') + '</tbody></table>';
  }

  /* ---------- dialogs ---------- */
  function chunkPick() {
    return '<div class="field"><span class="field-label">Evidence (chunk)</span><div class="kd-evpick">' + S.P.chunks.map(function (c) { return '<label class="check"><input type="checkbox" value="' + c.id + '"> <span class="mono">' + c.id + '</span> <span class="muted text-sm">' + esc(c.text.slice(0, 48)) + '…</span></label>'; }).join('') + '</div></div>';
  }
  function addNode() {
    var types = Object.keys(ONT.types);
    KD.dlg({ title: 'Thêm entity', size: 'md', html: '<div class="field"><label for="an-t">Loại entity (theo ontology ' + ONT.ver + ')</label><select id="an-t" class="input">' + types.map(function (k) { return '<option value="' + k + '">' + esc(T(k).label) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="an-n">Tên entity</label><input id="an-n" class="input" placeholder="VD: Doanh nghiệp siêu nhỏ"></div><div data-an-props></div>' + chunkPick() + '<p class="field-err" data-err hidden></p>',
      mount: function (d) {
        function props() { var t = T($('#an-t', d).value); $('[data-an-props]', d).innerHTML = t.props.map(function (p) { return '<div class="field"><label for="an-' + p.k + '">' + esc(p.l) + (p.req ? ' *' : '') + '</label><input id="an-' + p.k + '" class="input" data-ap="' + p.k + '"></div>'; }).join(''); }
        $('#an-t', d).addEventListener('change', props); props();
      },
      actions: [{ l: 'Hủy' }, { l: 'Thêm vào bản nháp', cls: 'btn-primary', fn: function (d) {
        var type = $('#an-t', d).value, name = $('#an-n', d).value.trim(), props = {}, err = $('[data-err]', d);
        function fail(m) { err.textContent = m; err.hidden = false; return false; }
        $$('[data-ap]', d).forEach(function (i) { if (i.value.trim()) props[i.getAttribute('data-ap')] = i.value.trim(); });
        if (!name) return fail('Nhập tên entity.');
        var miss = T(type).props.filter(function (p) { return p.req && !props[p.k]; });
        if (miss.length) return fail('Thiếu thuộc tính bắt buộc theo ontology: ' + miss.map(function (p) { return p.l; }).join(', ') + '.');
        if (S.GW.nodes.some(function (n) { return n.type === type && n.name.toLowerCase() === name.toLowerCase(); })) return fail('Đã có ' + T(type).label + ' "' + name + '" trong graph.');
        var svg = $('[data-g-svg]').getBoundingClientRect(), id = nid('n', S.GW.nodes.concat(S.GP.nodes));
        var n = { id: id, type: type, name: name, props: props, ev: $$('.kd-evpick input:checked', d).map(function (i) { return i.value; }), x: Math.round((svg.width / 2 - VIEW.tx) / VIEW.k + (Math.random() * 80 - 40)), y: Math.round((svg.height / 2 - VIEW.ty) / VIEW.k + (Math.random() * 60 - 30)) };
        S.GW.nodes.push(n); SEL = { k: 'n', id: id }; EDIT = false; changed();
        KD.toast('Đã thêm entity "' + name + '" (chưa lưu).');
      } }] });
  }
  function addEdge(from) {
    var nodes = S.GW.nodes, opt = function (sel) { return nodes.map(function (n) { return '<option value="' + n.id + '"' + (n.id === sel ? ' selected' : '') + '>' + esc(n.name) + ' · ' + esc(T(n.type).label) + '</option>'; }).join(''); };
    KD.dlg({ title: 'Thêm quan hệ', size: 'md', html: '<div class="field"><label for="ae-f">Entity nguồn</label><select id="ae-f" class="input">' + opt(from) + '</select></div>' +
      '<div class="field"><label for="ae-r">Quan hệ (ontology ' + ONT.ver + ')</label><select id="ae-r" class="input">' + Object.keys(ONT.rels).map(function (k) { var r = REL(k); return '<option value="' + k + '">' + esc(r.label) + ' · ' + r.from.map(function (x) { return T(x).label; }).join('/') + ' → ' + r.to.map(function (x) { return T(x).label; }).join('/') + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="ae-t">Entity đích</label><select id="ae-t" class="input">' + opt('') + '</select></div><div data-ae-props></div>' + chunkPick() +
      '<div class="kd-note" data-ae-check></div>',
      mount: function (d) {
        var f = $('#ae-f', d), r = $('#ae-r', d), t = $('#ae-t', d);
        /* preselect the first relationship the source type allows, and a valid target */
        function pickRel() { var ft = node(S.GW, f.value).type, k = Object.keys(ONT.rels).filter(function (k) { return REL(k).from.indexOf(ft) !== -1; })[0]; if (k) r.value = k; pickTo(); }
        function pickTo() { var ok = nodes.filter(function (n) { return REL(r.value).to.indexOf(n.type) !== -1 && n.id !== f.value; })[0]; if (ok) t.value = ok.id; check(); }
        function check() {
          var m = relError(r.value, f.value, t.value), dup = S.GW.edges.some(function (e) { return e.type === r.value && e.from === f.value && e.to === t.value; });
          if (!m && dup) m = 'Quan hệ này đã có trong graph.';
          var c = $('[data-ae-check]', d); c.className = 'kd-note' + (m ? ' is-err' : ''); c.textContent = m || '✓ Hợp lệ theo ontology ' + ONT.ver + '.';
          $('[data-ae-props]', d).innerHTML = REL(r.value).props.map(function (p) { return '<div class="field"><label for="ae-' + p.k + '">' + esc(p.l) + (p.req ? ' *' : '') + '</label><input id="ae-' + p.k + '" class="input" data-ep="' + p.k + '"></div>'; }).join('');
          d.querySelector('[data-act="ok"]').disabled = !!m;
        }
        f.addEventListener('change', pickRel); r.addEventListener('change', check); t.addEventListener('change', check);
        if (from) pickRel(); else check();
      },
      actions: [{ l: 'Hủy' }, { l: 'Thêm vào bản nháp', id: 'ok', cls: 'btn-primary', fn: function (d) {
        var type = $('#ae-r', d).value, props = {};
        $$('[data-ep]', d).forEach(function (i) { if (i.value.trim()) props[i.getAttribute('data-ep')] = i.value.trim(); });
        var miss = REL(type).props.filter(function (p) { return p.req && !props[p.k]; });
        if (miss.length) { var c = $('[data-ae-check]', d); c.className = 'kd-note is-err'; c.textContent = 'Thiếu thuộc tính bắt buộc: ' + miss.map(function (p) { return p.l; }).join(', ') + '.'; return false; }
        var id = nid('e', S.GW.edges.concat(S.GP.edges));
        S.GW.edges.push({ id: id, type: type, from: $('#ae-f', d).value, to: $('#ae-t', d).value, props: props, ev: $$('.kd-evpick input:checked', d).map(function (i) { return i.value; }) });
        SEL = { k: 'e', id: id }; EDIT = false; changed(); KD.toast('Đã thêm quan hệ (chưa lưu).');
      } }] });
  }
  function ontologyDlg() {
    KD.dlg({ title: 'Ontology ' + ONT.name + ' ' + ONT.ver, size: 'lg', html: '<p class="kd-note">Ontology đã được phê duyệt ngày ' + ONT.approved + ' và chỉ đọc ở đây. Mọi entity và quan hệ của graph phải khớp ontology này. Thay đổi ontology thực hiện ở tab Ontology của Knowledge Base và cần phê duyệt.</p>' +
      '<h3 class="kd-sub">Loại entity</h3><table class="table table-dense kd-mini"><thead><tr><th>Loại</th><th>Mã</th><th>Thuộc tính (* bắt buộc)</th></tr></thead><tbody>' +
      Object.keys(ONT.types).map(function (k) { var t = T(k); return '<tr><td><i class="kd-sw" style="background:' + t.color + '"></i>' + esc(t.label) + '</td><td class="mono">' + k + '</td><td>' + t.props.map(function (p) { return esc(p.l) + (p.req ? '*' : ''); }).join(', ') + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<h3 class="kd-sub">Loại quan hệ</h3><table class="table table-dense kd-mini"><thead><tr><th>Quan hệ</th><th>Mã</th><th>Nguồn → Đích</th><th>Thuộc tính</th></tr></thead><tbody>' +
      Object.keys(ONT.rels).map(function (k) { var r = REL(k); return '<tr><td>' + esc(r.label) + '</td><td class="mono">' + k + '</td><td>' + r.from.map(function (x) { return T(x).label; }).join(' / ') + ' → ' + r.to.map(function (x) { return T(x).label; }).join(' / ') + '</td><td>' + (r.props.map(function (p) { return esc(p.l) + (p.req ? '*' : ''); }).join(', ') || '—') + '</td></tr>'; }).join('') + '</tbody></table>' });
  }

  function init() {
    KD = window.KD; S = KD.S; DATA = KD.DATA; ONT = DATA.ontology; $ = KD.$; $$ = KD.$$; esc = KD.esc;
    KD.graph = { render: render, save: save };
    window.addEventListener('resize', function () { if (S.tab === 'graph') draw(); });
  }
  if (window.KD) init();
})();
