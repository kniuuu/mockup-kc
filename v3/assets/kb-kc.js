/* Quality › Knowledge Correction (kb-graph.html?mode=candidate): the instances of the KB (entities + relationships) as a
   triple table Subject → Predicate → Object, the default view; "Đồ thị" switches to the graph editor of kb-doc-graph.js.
   - Phạm vi: the whole KB or one source document (triples whose evidence is that document).
   - Each box of a triple is edited in place: Subject / Object = pick another entity or type a new name (rename the entity, or
     create a new one), Predicate = another relationship type of the ontology. Every change shows its impact, asks to confirm,
     and is written to the correction log (localStorage ecp-kc-log-<kb>).
   - + Thêm triple: Subject, Predicate and Object together; Subject / Object may be new entities (type chosen in the row).
   - While the candidate differs from the published graph, a preview graph of the changed triples is shown above the table.
   - Publish makes a new version of the KB (ECP_KB.addVersion, tab Phiên bản), Explorer serves it. */
(function () {
  var KD = window.KD, S = KD.S, P = window.ECP_KB, G = null, esc = KD.esc;
  var ED = null, ADD = null, LOGKEY = 'ecp-kc-log-' + KD.kbId;
  function ont() { return KD.DATA.ontology; }
  function log() { try { return JSON.parse(localStorage.getItem(LOGKEY) || '[]'); } catch (e) { return []; } }
  function addLog(act, before, after) {
    var l = log(); l.unshift({ at: KD.nowIso(), by: KD.ME, act: act, before: before, after: after });
    try { localStorage.setItem(LOGKEY, JSON.stringify(l.slice(0, 200))); } catch (e) {}
    KD.rec({ comp: 'Knowledge Correction', act: act, field: before || after, old: before, nw: after, sum: act });
  }
  function nm(id) { var n = G.node(S.GW, id); return n ? n.name : id; }
  function tl(t) { return G.T(t) ? G.T(t).label : t; }
  function tri(e) { return nm(e.from) + ' —' + G.REL(e.type).label + '→ ' + nm(e.to); }
  function byName(v) { var k = KD.norm(v.trim()); return S.GW.nodes.filter(function (n) { return KD.norm(n.name) === k; })[0]; }
  function edgesOf(id) { return S.GW.edges.filter(function (e) { return e.from === id || e.to === id; }); }
  function shown() {
    var q = KD.norm(KD.kcQ || '');
    return S.GW.edges.filter(function (e) {
      if (KD.kcDoc && (e.ev || []).indexOf(KD.kcDoc) === -1) return false;
      return !q || KD.norm(tri(e)).indexOf(q) !== -1;
    });
  }
  function typeOpts(sel) { return Object.keys(ont().types).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(tl(k)) + '</option>'; }).join(''); }
  function relOpts(sel) { return Object.keys(ont().rels).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(G.REL(k).label) + '</option>'; }).join(''); }
  function chip(st) { return st === 'new' ? '<span class="chip chip-success">Mới</span>' : st === 'mod' ? '<span class="chip chip-warning">Đã sửa</span>' : '<span class="chip chip-neutral">Đã publish</span>'; }

  /* ---------- table ---------- */
  function box(e, part) {
    if (ED && ED.id === e.id && ED.part === part) {
      if (part === 'type') return '<select class="input input-sm" data-kc-in aria-label="Predicate">' + relOpts(e.type) + '</select>';
      return '<input class="input input-sm" list="kc-ents" data-kc-in value="' + esc(nm(e[part])) + '" aria-label="' + (part === 'from' ? 'Subject' : 'Object') + '" autocomplete="off">';
    }
    if (part === 'type') return '<button type="button" class="kc-box is-p" data-kc-edit="' + e.id + ':type" title="Bấm để sửa Predicate"><span class="kc-nm">' + esc(G.REL(e.type).label) + '</span><span class="mono muted text-xs">' + esc(e.type) + '</span></button>';
    var n = G.node(S.GW, e[part]);
    return '<button type="button" class="kc-box" data-kc-edit="' + e.id + ':' + part + '" title="Bấm để sửa ' + (part === 'from' ? 'Subject' : 'Object') + '"><i class="kd-sw" style="background:' + G.T(n.type).color + '"></i><span class="kc-nm">' + esc(n.name) + '</span><span class="muted text-xs">' + esc(tl(n.type)) + '</span></button>';
  }
  function addRow() {
    if (!ADD) return '';
    var r0 = G.REL(ADD.p);   /* a new Subject / Object takes a type the chosen Predicate allows */
    if (r0.from.indexOf(ADD.st) === -1) ADD.st = r0.from[0];
    if (r0.to.indexOf(ADD.ot) === -1) ADD.ot = r0.to[0];
    var ns = !byName(ADD.s || '') && (ADD.s || '').trim(), no = !byName(ADD.o || '') && (ADD.o || '').trim();
    return '<tr class="kc-add"><td class="muted">+</td>' +
      '<td><input class="input input-sm" list="kc-ents" data-kc-a="s" value="' + esc(ADD.s || '') + '" placeholder="Subject: chọn hoặc nhập entity mới" aria-label="Subject">' + (ns ? '<select class="input input-sm kc-nt" data-kc-a="st" aria-label="Loại của entity mới">' + typeOpts(ADD.st) + '</select><span class="kc-new">Entity mới</span>' : '') + '</td>' +
      '<td><select class="input input-sm" data-kc-a="p" aria-label="Predicate">' + relOpts(ADD.p) + '</select></td>' +
      '<td><input class="input input-sm" list="kc-ents" data-kc-a="o" value="' + esc(ADD.o || '') + '" placeholder="Object: chọn hoặc nhập entity mới" aria-label="Object">' + (no ? '<select class="input input-sm kc-nt" data-kc-a="ot" aria-label="Loại của entity mới">' + typeOpts(ADD.ot) + '</select><span class="kc-new">Entity mới</span>' : '') + '</td>' +
      '<td colspan="2" class="nowrap"><button type="button" class="btn btn-primary btn-sm" data-kc-aok>Thêm</button><button type="button" class="btn btn-ghost btn-sm" data-kc-acancel>Hủy</button></td></tr>';
  }
  function table(el) {
    G = KD.G;
    var rows = shown(), d = G.diff(S.GP, S.GW), docs = KD.DOCS || {}, L = log();
    el.innerHTML = '<div class="kc-tools"><label class="kc-scope"><span class="muted text-sm">Phạm vi</span><select class="input input-sm" data-kc-doc aria-label="Phạm vi"><option value="">Toàn bộ KB</option>' +
        Object.keys(docs).map(function (k) { return '<option value="' + k + '"' + (k === KD.kcDoc ? ' selected' : '') + '>Tài liệu: ' + esc(docs[k]) + '</option>'; }).join('') + '</select></label>' +
        '<input class="input input-sm kc-q" type="search" data-kc-q placeholder="Tìm trong triple" aria-label="Tìm trong triple" value="' + esc(KD.kcQ || '') + '"><span class="grow"></span>' +
        '<span class="muted text-sm">' + rows.length + ' triple' + (KD.kcDoc ? ' trong tài liệu' : '') + '</span><button type="button" class="btn btn-secondary btn-sm" data-kc-add>+ Thêm triple</button></div>' +
      (d.length ? preview(d) : '') +
      '<datalist id="kc-ents">' + S.GW.nodes.map(function (n) { return '<option value="' + esc(n.name) + '" label="' + esc(tl(n.type)) + '"></option>'; }).join('') + '</datalist>' +
      '<div class="table-scroll"><table class="table kc-table"><caption class="sr-only">Triple của Knowledge Base</caption><thead><tr><th scope="col" class="kc-n">#</th><th scope="col">Subject</th><th scope="col">Predicate</th><th scope="col">Object</th><th scope="col">Trạng thái</th><th scope="col"><span class="sr-only">Xóa</span></th></tr></thead><tbody>' +
      addRow() + (rows.map(function (e, i) {
        return '<tr data-kc-row="' + e.id + '"><td class="kc-n muted tnum">' + (i + 1) + '</td><td>' + box(e, 'from') + '</td><td>' + box(e, 'type') + '</td><td>' + box(e, 'to') + '</td><td>' + chip(G.status('e', e.id)) + '</td>' +
          '<td><button type="button" class="icon-btn is-sm" data-kc-del="' + e.id + '" aria-label="Xóa triple ' + esc(tri(e)) + '" title="Xóa triple">✕</button></td></tr>';
      }).join('') || '<tr><td colspan="6" class="muted kc-none">' + (KD.kcDoc || KD.kcQ ? 'Không có triple nào khớp.' : 'Chưa có triple nào. Bấm "+ Thêm triple".') + '</td></tr>') + '</tbody></table></div>' +
      '<details class="kc-log"' + (L.length ? '' : ' hidden') + '><summary><b>Nhật ký hiệu chỉnh</b> <span class="muted text-sm">· ' + L.length + ' thay đổi</span></summary><ul>' +
        L.slice(0, 30).map(function (x) { return '<li><span class="muted text-xs tnum">' + KD.fmtDT(x.at) + ' · ' + esc(x.by) + '</span><b>' + esc(x.act) + '</b>' + (x.before ? '<span class="kc-old">' + esc(x.before) + '</span>' : '') + (x.after ? '<span>→ ' + esc(x.after) + '</span>' : '') + '</li>'; }).join('') + '</ul></details>';
    var f = el.querySelector('[data-kc-in]') || (ADD && ADD.focus ? el.querySelector('[data-kc-a="' + ADD.focus + '"]') : null);
    if (f) { f.focus(); if (f.select && f.tagName === 'INPUT' && ED) f.select(); }
  }

  /* ---------- preview: the changed triples as a small graph ---------- */
  function preview(d) {
    var ids = {}, E = [];
    d.forEach(function (x) {
      if (x.comp === 'Relationship') { ids[x.x.from] = 1; ids[x.x.to] = 1; E.push({ e: x.x, act: x.act }); }
      else ids[x.x.id] = 1;
    });
    var nodes = Object.keys(ids).map(function (id) { return G.node(S.GW, id) || G.node(S.GP, id); }).filter(Boolean), w = 520, h = 200, cx = w / 2, cy = h / 2, rx = w / 2 - 80, ry = h / 2 - 34, pos = {};
    nodes.forEach(function (n, i) { var a = nodes.length === 1 ? 0 : (i / nodes.length) * Math.PI * 2 - Math.PI / 2; pos[n.id] = { x: cx + Math.cos(a) * (nodes.length === 1 ? 0 : rx), y: cy + Math.sin(a) * (nodes.length === 1 ? 0 : ry) }; });
    var st = function (n) { var x = d.filter(function (y) { return y.comp === 'Entity' && y.x.id === n.id; })[0]; return x ? x.act : ''; };
    var svg = '<svg class="kc-pv" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Xem trước ' + d.length + ' thay đổi"><defs><marker id="kc-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 10 5 0 10z" fill="var(--muted)"/></marker></defs>' +
      E.map(function (x) {
        var a = pos[x.e.from], b = pos[x.e.to]; if (!a || !b) return '';
        var dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
        return '<g class="kc-pe is-' + (x.act === 'Thêm' ? 'add' : x.act === 'Xóa' ? 'del' : 'mod') + '"><line x1="' + (a.x + ux * 14) + '" y1="' + (a.y + uy * 14) + '" x2="' + (b.x - ux * 16) + '" y2="' + (b.y - uy * 16) + '" marker-end="url(#kc-ar)"/><text x="' + (a.x + b.x) / 2 + '" y="' + ((a.y + b.y) / 2 - 5) + '">' + esc(G.REL(x.e.type).label) + '</text></g>';
      }).join('') +
      nodes.map(function (n) { var s = st(n); return '<g class="kc-pn' + (s ? ' is-' + (s === 'Thêm' ? 'add' : s === 'Xóa' ? 'del' : 'mod') : '') + '" transform="translate(' + pos[n.id].x + ' ' + pos[n.id].y + ')"><circle r="12" style="fill:' + G.T(n.type).color + '"/><text y="27">' + esc(n.name.length > 22 ? n.name.slice(0, 21) + '…' : n.name) + '</text></g>'; }).join('') + '</svg>';
    return '<section class="kc-prev" aria-label="Xem trước thay đổi"><div class="kc-prevh"><b>Xem trước thay đổi</b><span class="muted text-sm">' + esc(G.summary(d)) + ' so với Published ' + esc(S.graphVer) + '</span><span class="grow"></span>' +
      '<span class="kc-lg"><i class="is-add"></i>Thêm</span><span class="kc-lg"><i class="is-mod"></i>Sửa</span><span class="kc-lg"><i class="is-del"></i>Xóa</span><button type="button" class="btn btn-ghost btn-sm" data-kc-graph>Mở đồ thị</button></div>' + svg + '</section>';
  }

  /* ---------- confirm + apply ---------- */
  function confirm(title, html, ok, fn) { return KD.dlg({ title: title, size: 'md', html: html, actions: [{ l: 'Hủy' }, { l: ok, cls: 'btn-primary', fn: fn }] }); }
  function propFields(type, pfx) {
    var req = G.T(type).props.filter(function (p) { return p.req; });
    return req.map(function (p) { return '<div class="field"><label for="' + pfx + p.k + '">' + esc(p.l) + ' * <span class="muted text-xs">(' + esc(tl(type)) + ')</span></label><input id="' + pfx + p.k + '" class="input input-sm" data-kc-p="' + pfx + '" data-k="' + p.k + '"></div>'; }).join('');
  }
  function readProps(dl, pfx, type) {
    var o = {}, miss = [];
    G.T(type).props.filter(function (p) { return p.req; }).forEach(function (p) { var i = dl.querySelector('#' + pfx + p.k), v = i ? i.value.trim() : ''; if (v) o[p.k] = v; else miss.push(p.l); });
    return { props: o, miss: miss };
  }
  function errIn(dl, m) { var e = dl.querySelector('[data-kc-err]'); e.textContent = m; e.hidden = false; return false; }
  function place(near) {
    var a = near ? G.node(S.GW, near) : null;
    if (a) return { x: Math.round(a.x + 150 + Math.random() * 40), y: Math.round(a.y + (Math.random() * 120 - 60)) };
    var xs = S.GW.nodes.map(function (n) { return n.x; }), ys = S.GW.nodes.map(function (n) { return n.y; });
    return xs.length ? { x: Math.round(Math.max.apply(0, xs) + 120), y: Math.round((Math.min.apply(0, ys) + Math.max.apply(0, ys)) / 2) } : { x: 400, y: 240 };
  }
  function newNode(name, type, props, near) {
    var p = place(near), n = { id: G.nid('n', S.GW.nodes.concat(S.GP.nodes)), type: type, name: name, props: props || {}, ev: KD.kcDoc ? [KD.kcDoc] : [], x: p.x, y: p.y };
    S.GW.nodes.push(n); return n;
  }
  function done(msg) { ED = null; G.changed(); KD.toast(msg + ' Chưa lưu: bấm "Lưu Candidate" hoặc "Publish".'); }

  /* Subject / Object box */
  function commitEnd(e, part, v) {
    var cur = G.node(S.GW, e[part]), label = part === 'from' ? 'Subject' : 'Object';
    v = v.trim(); if (!v || v === cur.name) { ED = null; return G.changed(); }
    var m = byName(v), other = edgesOf(cur.id).filter(function (x) { return x !== e; });
    if (m) {
      var from = part === 'from' ? m.id : e.from, to = part === 'to' ? m.id : e.to, er = G.relError(e.type, from, to);
      if (!er && S.GW.edges.some(function (x) { return x !== e && x.type === e.type && x.from === from && x.to === to; })) er = 'Triple này đã có trong graph.';
      if (er) { KD.toast(er); return; }
      return confirm('Đổi ' + label + ' của triple?', '<p><span class="kc-old">' + esc(tri(e)) + '</span><br>→ <b>' + esc(part === 'from' ? m.name + ' —' + G.REL(e.type).label + '→ ' + nm(e.to) : nm(e.from) + ' —' + G.REL(e.type).label + '→ ' + m.name) + '</b></p>' +
        '<div class="kd-note"><b>Ảnh hưởng:</b> chỉ triple này đổi. "' + esc(cur.name) + '" vẫn còn ' + other.length + ' triple khác' + (other.length ? '' : ' (sẽ thành entity không có quan hệ)') + '. Explorer và API chỉ thấy thay đổi sau khi Publish.</div>', 'Xác nhận đổi', function () {
          var before = tri(e); e[part] = m.id; addLog('Đổi ' + label, before, tri(e)); done('Đã đổi ' + label + '.');
        });
    }
    var all = edgesOf(cur.id);
    confirm('"' + esc(v) + '" chưa có trong graph', '<p>Chọn cách áp dụng cho ' + label + ' của triple <b>' + esc(tri(e)) + '</b>:</p>' +
      '<label class="check kc-opt"><input type="radio" name="kc-m" value="rename" checked> <span><b>Đổi tên entity "' + esc(cur.name) + '" thành "' + esc(v) + '"</b><span class="muted text-sm">Ảnh hưởng ' + all.length + ' triple dùng entity này' + (all.length > 1 ? ': ' + all.slice(0, 4).map(function (x) { return esc(tri(x)); }).join('; ') + (all.length > 4 ? '…' : '') : '') + '.</span></span></label>' +
      '<label class="check kc-opt"><input type="radio" name="kc-m" value="new"> <span><b>Tạo entity mới "' + esc(v) + '" cho riêng triple này</b><span class="muted text-sm">"' + esc(cur.name) + '" giữ nguyên ở ' + (all.length - 1) + ' triple khác.</span></span></label>' +
      '<div class="field kc-ntype" hidden><label for="kc-nt">Loại entity mới</label><select id="kc-nt" class="input input-sm">' + typeOpts(cur.type) + '</select></div><div data-kc-pf></div><p class="field-err" data-kc-err hidden></p>' +
      '<p class="muted text-sm">Thay đổi được ghi vào nhật ký hiệu chỉnh và chỉ lên Explorer sau khi Publish.</p>', 'Xác nhận', function (dl) {
        var mode = dl.querySelector('[name="kc-m"]:checked').value, before = tri(e);
        if (mode === 'rename') { var on = cur.name; cur.name = v; addLog('Đổi tên entity', on, v + ' (' + all.length + ' triple)'); return done('Đã đổi tên entity thành "' + v + '".'); }
        var type = dl.querySelector('#kc-nt').value, pr = readProps(dl, 'kc-pn-', type);
        if (pr.miss.length) return errIn(dl, 'Thiếu thuộc tính bắt buộc theo ontology: ' + pr.miss.join(', ') + '.');
        var from = part === 'from' ? '__new' : e.from, to = part === 'to' ? '__new' : e.to, r = G.REL(e.type);
        if ((part === 'from' ? r.from : r.to).indexOf(type) === -1) return errIn(dl, 'Ontology không cho phép: quan hệ "' + r.label + '" cần ' + label + ' là ' + (part === 'from' ? r.from : r.to).map(tl).join(' / ') + '.');
        var n = newNode(v, type, pr.props, part === 'from' ? e.to : e.from); e[part] = n.id; addLog('Tạo entity mới cho ' + label, before, tri(e)); done('Đã tạo entity "' + v + '".');
      }).querySelector('.kd-dlg-body').addEventListener('change', function (ev) {
        var dl = ev.currentTarget; if (ev.target.name !== 'kc-m' && ev.target.id !== 'kc-nt') return;
        var nw = dl.querySelector('[name="kc-m"]:checked').value === 'new'; dl.querySelector('.kc-ntype').hidden = !nw;
        dl.querySelector('[data-kc-pf]').innerHTML = nw ? propFields(dl.querySelector('#kc-nt').value, 'kc-pn-') : '';
      });
  }
  /* Predicate box */
  function commitType(e, t) {
    if (t === e.type) { ED = null; return G.changed(); }
    var er = G.relError(t, e.from, e.to);
    if (!er && S.GW.edges.some(function (x) { return x !== e && x.type === t && x.from === e.from && x.to === e.to; })) er = 'Triple này đã có trong graph.';
    if (er) { KD.toast(er); ED = null; return G.changed(); }
    var lost = Object.keys(e.props || {}).filter(function (k) { return e.props[k] && !G.REL(t).props.some(function (p) { return p.k === k; }); }), req = G.REL(t).props.filter(function (p) { return p.req; });
    confirm('Đổi Predicate của triple?', '<p><span class="kc-old">' + esc(tri(e)) + '</span><br>→ <b>' + esc(nm(e.from) + ' —' + G.REL(t).label + '→ ' + nm(e.to)) + '</b></p>' +
      '<div class="kd-note"><b>Ảnh hưởng:</b> chỉ triple này.' + (lost.length ? ' Thuộc tính không còn trong loại quan hệ mới sẽ bị bỏ: ' + lost.map(esc).join(', ') + '.' : '') + '</div>' +
      req.map(function (p) { return '<div class="field"><label for="kc-rp' + p.k + '">' + esc(p.l) + ' *</label><input id="kc-rp' + p.k + '" class="input input-sm" value="' + esc((e.props || {})[p.k] || '') + '"></div>'; }).join('') + '<p class="field-err" data-kc-err hidden></p>', 'Xác nhận đổi', function (dl) {
        var props = {}, miss = [];
        G.REL(t).props.forEach(function (p) { var i = dl.querySelector('#kc-rp' + p.k), v = i ? i.value.trim() : (e.props || {})[p.k]; if (v) props[p.k] = v; else if (p.req) miss.push(p.l); });
        if (miss.length) return errIn(dl, 'Thiếu thuộc tính bắt buộc: ' + miss.join(', ') + '.');
        var before = tri(e); e.type = t; e.props = props; addLog('Đổi Predicate', before, tri(e)); done('Đã đổi Predicate.');
      });
    ED = null; G.changed();
  }
  function del(e) {
    var orph = [e.from, e.to].filter(function (id) { return edgesOf(id).length === 1; }).map(nm);
    confirm('Xóa triple?', '<p><b>' + esc(tri(e)) + '</b></p><div class="kd-note"><b>Ảnh hưởng:</b> quan hệ bị xóa khỏi Candidate Graph.' + (orph.length ? ' Entity ' + orph.map(function (x) { return '"' + esc(x) + '"'; }).join(', ') + ' sẽ không còn quan hệ nào (vẫn giữ trong graph).' : '') + '</div>', 'Xóa triple', function () {
      var before = tri(e); S.GW.edges = S.GW.edges.filter(function (x) { return x !== e; }); addLog('Xóa triple', before, ''); done('Đã xóa triple.');
    });
  }
  function add() {
    var s = (ADD.s || '').trim(), o = (ADD.o || '').trim(), p = ADD.p;
    if (!s || !o) return KD.toast('Nhập đủ Subject và Object.');
    var sn = byName(s), on = byName(o), st = sn ? sn.type : ADD.st, ot = on ? on.type : ADD.ot, r = G.REL(p);
    if (s.toLowerCase() === o.toLowerCase()) return KD.toast('Subject và Object phải là hai entity khác nhau.');
    var bad = [];
    if (r.from.indexOf(st) === -1) bad.push('Subject phải là ' + r.from.map(tl).join(' / '));
    if (r.to.indexOf(ot) === -1) bad.push('Object phải là ' + r.to.map(tl).join(' / '));
    if (bad.length) return KD.toast('Ontology không cho phép quan hệ "' + r.label + '": ' + bad.join('; ') + '.');
    if (sn && on && S.GW.edges.some(function (x) { return x.type === p && x.from === sn.id && x.to === on.id; })) return KD.toast('Triple này đã có trong graph.');
    var created = [sn ? '' : s + ' (' + tl(st) + ')', on ? '' : o + ' (' + tl(ot) + ')'].filter(Boolean), rp = r.props.filter(function (x) { return x.req; });
    confirm('Thêm triple?', '<p><b>' + esc(s + ' —' + r.label + '→ ' + o) + '</b></p><div class="kd-note"><b>Ảnh hưởng:</b> thêm 1 quan hệ' + (created.length ? ' và ' + created.length + ' entity mới: ' + created.map(esc).join(', ') : '') + '. Explorer chỉ thấy sau khi Publish.</div>' +
      (sn ? '' : propFields(st, 'kc-sp-')) + (on ? '' : propFields(ot, 'kc-op-')) + rp.map(function (x) { return '<div class="field"><label for="kc-ap' + x.k + '">' + esc(x.l) + ' * <span class="muted text-xs">(quan hệ)</span></label><input id="kc-ap' + x.k + '" class="input input-sm"></div>'; }).join('') + '<p class="field-err" data-kc-err hidden></p>', 'Thêm triple', function (dl) {
        var sp = sn ? { props: {}, miss: [] } : readProps(dl, 'kc-sp-', st), op = on ? { props: {}, miss: [] } : readProps(dl, 'kc-op-', ot), eprops = {}, miss = sp.miss.concat(op.miss);
        rp.forEach(function (x) { var v = dl.querySelector('#kc-ap' + x.k).value.trim(); if (v) eprops[x.k] = v; else miss.push(x.l); });
        if (miss.length) return errIn(dl, 'Thiếu thuộc tính bắt buộc: ' + miss.join(', ') + '.');
        var a = sn || newNode(s, st, sp.props), b = on || newNode(o, ot, op.props, a.id);
        var e = { id: G.nid('e', S.GW.edges.concat(S.GP.edges)), type: p, from: a.id, to: b.id, props: eprops, ev: KD.kcDoc ? [KD.kcDoc] : [] };
        S.GW.edges.push(e); ADD = null; addLog('Thêm triple', '', tri(e) + (created.length ? ' · entity mới: ' + created.join(', ') : '')); done('Đã thêm triple.');
      });
  }

  /* ---------- events (the table is re-rendered by kb-doc-graph.js on every change) ---------- */
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-g-table]'); if (!el || !G) return;
    var b = ev.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-kc-edit')) { var x = b.getAttribute('data-kc-edit').split(':'); ED = { id: x[0], part: x[1] }; ADD = null; return table(el); }
    if (b.hasAttribute('data-kc-del')) return del(G.edge(S.GW, b.getAttribute('data-kc-del')));
    if (b.hasAttribute('data-kc-add')) { ADD = { s: '', o: '', p: Object.keys(ont().rels)[0], st: Object.keys(ont().types)[0], ot: Object.keys(ont().types)[0], focus: 's' }; ED = null; return table(el); }
    if (b.hasAttribute('data-kc-acancel')) { ADD = null; return table(el); }
    if (b.hasAttribute('data-kc-aok')) return add();
    if (b.hasAttribute('data-kc-graph')) return G.view('graph');
  });
  function readAdd(el) { ['s', 'o', 'p', 'st', 'ot'].forEach(function (k) { var i = el.querySelector('[data-kc-a="' + k + '"]'); if (i) ADD[k] = i.value; }); }
  document.addEventListener('change', function (ev) {
    var el = ev.target.closest('[data-g-table]'); if (!el || !G) return;
    var t = ev.target;
    if (t.hasAttribute('data-kc-doc')) { KD.kcDoc = t.value || ''; G.changed(); return; }
    if (t.hasAttribute('data-kc-a')) { readAdd(el); ADD.focus = t.getAttribute('data-kc-a') === 's' ? 'p' : t.getAttribute('data-kc-a') === 'o' ? null : ADD.focus; if (/^[sop]$/.test(t.getAttribute('data-kc-a'))) table(el); return; }
    if (t.hasAttribute('data-kc-in') && t.tagName === 'SELECT') return commitType(G.edge(S.GW, ED.id), t.value);
  });
  document.addEventListener('input', function (ev) {
    var t = ev.target; if (!t.hasAttribute || !t.hasAttribute('data-kc-q')) return;
    KD.kcQ = t.value; var el = t.closest('[data-g-table]'), pos = t.selectionStart; table(el); var q = el.querySelector('[data-kc-q]'); q.focus(); q.setSelectionRange(pos, pos);
  });
  document.addEventListener('keydown', function (ev) {
    var t = ev.target; if (!t.hasAttribute) return;
    if (t.hasAttribute('data-kc-in') && t.tagName === 'INPUT') {
      if (ev.key === 'Enter') { ev.preventDefault(); commitEnd(G.edge(S.GW, ED.id), ED.part, t.value); }
      if (ev.key === 'Escape') { ev.preventDefault(); ED = null; G.changed(); }
    }
    if (t.hasAttribute('data-kc-a') && ev.key === 'Enter') { ev.preventDefault(); readAdd(t.closest('[data-g-table]')); add(); }
  });
  document.addEventListener('focusout', function (ev) {
    var t = ev.target; if (!t.hasAttribute || !t.hasAttribute('data-kc-in') || t.tagName !== 'INPUT' || !ED) return;
    var e = G.edge(S.GW, ED.id), part = ED.part, v = t.value;
    setTimeout(function () { if (ED && ED.id === e.id && ED.part === part && !document.querySelector('dialog[open]')) commitEnd(e, part, v); }, 120);
  });

  /* Publish → a new version of the KB */
  KD.onPublish = function (gv, note, d) {
    var c = { add: 0, mod: 0, del: 0 }; d.forEach(function (x) { c[x.act === 'Thêm' ? 'add' : x.act === 'Xóa' ? 'del' : 'mod']++; });
    var v = P.addVersion(KD.kbId, { g: gv, note: note, ch: c, snap: KD.clone(S.GP), items: d.slice(0, 30).map(function (x) { var lb = ''; try { lb = KD.graphLabel(x.act === 'Xóa' ? S.GD : S.GP, x.x, x.comp); } catch (e) {} return { act: x.act, comp: x.comp, label: lb || (x.x && (x.x.name || x.x.id)) || '' }; }) });
    P.addLog(KD.kbId, { k: 'publish', t: 'Publish phiên bản ' + v.v, d: note + ' · Graph ' + gv });
    addLog('Publish ' + v.v, '', note);
    try { if (parent !== window && parent.KBWS && parent.KBWS.header) { parent.KBWS.kb.ver = v.v; parent.KBWS.header(); } } catch (e) {}
    setTimeout(function () { KD.toast('Đã publish phiên bản ' + v.v + ' (Graph ' + gv + '). Explorer, API và Evaluation dùng phiên bản mới; xem ở tab Phiên bản.'); }, 50);
  };
  KD.kc = { table: table };
})();
