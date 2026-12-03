/* Level 2 · Knowledge Base workspace (part 2): Quality, Explorer, Evaluation. */
(function () {
  var D = window.ECP, U = window.UI, I = U.I, esc = U.esc, L = window.L2U, PAGER = window.PAGER;
  function node(id) { return D.NODES.filter(function (n) { return n.id === id; })[0]; }
  function tlabel(n) { return D.TYPES[n.type].label; }
  function log(act, obj, target) { D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, act: act, obj: obj, target: target, v: 'Unpublished' }); }
  function unpubN() { return D.CLOG.filter(function (c) { return c.v === 'Unpublished'; }).length; }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd'); }
  function opts(list, cur) { return list.map(function (x) { var v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); }
  var DT = ['Text', 'Number', 'Date', 'Boolean', 'Enum', 'List'];

  /* =================== Quality › Knowledge Correction =================== */
  window.KCMODE = 'inst';
  window.KCDOC = function (id) { window.KCMODE = 'inst'; IDOC = id; IV = 'graph'; ISEL = null; IQ = ''; };
  var IV = 'table', LINK = false, ISEL = null, IQ = '', IDOC = '', OTAB = 'triple', OGDOC = '';
  function correction(r) {
    var k = r.kb, m = window.KCMODE, edit = L.canEdit(k);
    var h = L.head('Knowledge Correction', m === 'inst' ? 'Review and correct the entities and relationships extracted from documents.' : 'Define the Entity Types, Relationship Types and properties that instances follow.',
      '<div class="seg" role="group" aria-label="Correction area"><button type="button" data-km="inst" aria-pressed="' + (m === 'inst') + '">Instance (Entity &amp; Relationship)</button><button type="button" data-km="ont" aria-pressed="' + (m === 'ont') + '">Ontology (Type)</button></div>') + '<div data-kbody></div>';
    return { html: h, mount: function (root) {
      var body = root.querySelector('[data-kbody]');
      function draw() { root.querySelector('.page-h p').textContent = window.KCMODE === 'inst' ? 'Review and correct the entities and relationships extracted from documents.' : 'Define the Entity Types, Relationship Types and properties that instances follow.'; root.querySelectorAll('[data-km]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-km') === window.KCMODE); }); if (window.KCMODE === 'inst') inst(body, k, edit, draw); else ont(body, k, edit, draw); }
      draw();
      root.querySelector('.page-h').addEventListener('click', function (e) { var b = e.target.closest('[data-km]'); if (b) { window.KCMODE = b.getAttribute('data-km'); draw(); } });
    } };
  }
  function inst(body, k, edit, redraw) {
    var docsUsed = {}; D.EDGES.forEach(function (e) { docsUsed[e.doc] = 1; }); if (IDOC) docsUsed[IDOC] = 1;
    var q = norm(IQ), es = D.EDGES.filter(function (e) { var s = node(e.s), o = node(e.o); return (!q || norm(s.n + ' ' + e.r + ' ' + o.n).indexOf(q) !== -1) && (!IDOC || e.doc === IDOC); });
    var un = unpubN();
    var tb = '<div class="toolbar" style="margin-bottom:12px"><label class="search"><span class="sr">Search triples</span>' + I('search') + '<input class="inp" id="kc-q" placeholder="Search entities or relationships" value="' + esc(IQ) + '"></label><select class="sel" id="kc-d" aria-label="Document"><option value="">All documents</option>' + opts(Object.keys(docsUsed).map(function (d) { return [d, L.docName(d)]; }), IDOC) + '</select>' +
      '<div class="seg" role="group" aria-label="View"><button type="button" data-iv="table" aria-pressed="' + (IV === 'table') + '">' + I('listv') + 'Triples</button><button type="button" data-iv="graph" aria-pressed="' + (IV === 'graph') + '">' + I('graph') + 'Graph</button></div><span class="grow"></span>' +
      (edit ? (IV === 'graph' ? '<button type="button" class="btn" data-link aria-pressed="' + LINK + '">' + I('link') + 'Connect relationships</button>' : '') + '<button type="button" class="btn" data-addt>' + I('plus') + 'Add triple</button>' + (un ? '<button type="button" class="btn btn-p" data-kbpublish>' + I('send') + 'Publish ' + un + ' changes</button>' : '') : '') + '</div>';
    if (IDOC && !es.length && !q) {
      body.innerHTML = tb + '<div class="panel empty"><b>No entities extracted from this document yet</b><span class="sm">' + esc(L.docName(IDOC)) + ' has not finished enrichment, or nothing was found in it.</span><button type="button" class="btn btn-sm" data-kcall>Show all documents</button></div>';
    } else if (IV === 'table') {
      body.innerHTML = tb + '<div class="panel"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Subject</th><th>Relationship</th><th>Object</th><th>Source</th><th class="n">Confidence</th><th><span class="sr">Actions</span></th></tr></thead><tbody>' + (es.length ? es.map(function (e) {
        var s = node(e.s), o = node(e.o);
        return '<tr class="click" data-te="' + e.id + '"><td><div class="ttl">' + esc(s.n) + '</div><div class="xs faint">' + tlabel(s) + '</div></td><td><span class="pill acc">' + esc(e.r) + '</span></td><td><div class="ttl">' + esc(o.n) + '</div><div class="xs faint">' + tlabel(o) + '</div></td><td class="sm"><div class="trunc" style="max-width:220px">' + esc(L.docName(e.doc)) + '</div><div class="xs faint mono">' + e.ch + '</div></td><td class="n"><span class="' + (e.conf < 0.75 ? 'pill warn' : 'muted') + '">' + U.pct(e.conf) + '</span></td><td class="act">' + (edit ? '<button type="button" class="btn btn-g btn-i btn-sm" data-tm="' + e.id + '" aria-label="Triple actions">' + I('more') + '</button>' : '') + '</td></tr>';
      }).join('') : '<tr><td colspan="6"><div class="empty sm">No triples match.</div></td></tr>') + '</tbody></table></div></div>';
    } else {
      var ids = {}; es.forEach(function (e) { ids[e.s] = ids[e.o] = 1; });
      var ns = D.NODES.filter(function (n) { return ids[n.id] || (!q && !IDOC); }).map(function (n) { return { id: n.id, n: n.n, k: D.TYPES[n.type].k, x: n.x, y: n.y }; });
      var g = U.graph({ nodes: ns, edges: es, w: 920, h: 450, sel: ISEL, link: LINK, onSelect: function (t, id) { ISEL = { t: t, id: id }; redraw(); }, onLink: function (s, o) { tripleDlg(null, s, o, redraw); } });
      var extra = ISEL && ISEL.t === 'e' && edit ? '<div class="row" style="padding-top:12px;border-top:1px solid var(--line)"><button type="button" class="btn btn-sm" data-te="' + ISEL.id + '">' + I('edit') + 'Edit</button><button type="button" class="btn btn-sm btn-g btn-d" data-tdel="' + ISEL.id + '">' + I('trash') + 'Delete</button></div>' : '';
      body.innerHTML = tb + '<div class="split"><div style="display:flex;flex-direction:column;gap:10px;min-width:0">' + g.html + L.legend() + '</div>' + L.detail(ISEL, k, extra) + '</div>';
      g.mount(body);
    }
    var qi = body.querySelector('#kc-q'); qi.addEventListener('input', function (e) { IQ = e.target.value; redraw(); var n = document.getElementById('kc-q'); n.focus(); n.setSelectionRange(IQ.length, IQ.length); });
    body.querySelector('#kc-d').onchange = function (e) { IDOC = e.target.value; redraw(); };
    body.onclick = function (e) {
      if (e.target.closest('[data-kcall]')) { IDOC = ''; redraw(); return; }
      var b;
      if ((b = e.target.closest('[data-iv]'))) { IV = b.getAttribute('data-iv'); if (IV === 'table') LINK = false; redraw(); return; }
      if (e.target.closest('[data-link]')) { LINK = !LINK; ISEL = null; redraw(); return; }
      if (e.target.closest('[data-addt]')) return tripleDlg(null, null, null, redraw);
      if ((b = e.target.closest('[data-tdel]'))) return delTriple(b.getAttribute('data-tdel'), redraw);
      if ((b = e.target.closest('[data-tm]'))) { e.stopPropagation(); var id = b.getAttribute('data-tm'); U.menu(b, [{ label: 'Edit', icon: 'edit', fn: function () { tripleDlg(id, null, null, redraw); } }, { label: 'Open source', icon: 'file', fn: function () { var x = D.EDGES.filter(function (y) { return y.id === id; })[0]; location.hash = 'kb-' + k.id + '-doc-' + x.doc; } }, '-', { label: 'Delete', icon: 'trash', danger: true, fn: function () { delTriple(id, redraw); } }]); return; }
      if ((b = e.target.closest('[data-te]')) && edit) tripleDlg(b.getAttribute('data-te'), null, null, redraw);
    };
  }
  function delTriple(id, redraw) {
    var e = D.EDGES.filter(function (x) { return x.id === id; })[0];
    U.confirm({ title: 'Delete relationship?', text: esc(node(e.s).n + ' → ' + e.r + ' → ' + node(e.o).n) + ' will be removed when you publish.', ok: 'Delete', danger: true, fn: function () { D.EDGES.splice(D.EDGES.indexOf(e), 1); log('Deleted', 'Relationship', node(e.s).n + ' — ' + e.r + ' → ' + node(e.o).n); ISEL = null; U.toast('Relationship deleted'); redraw(); } });
  }
  function tripleDlg(id, s0, o0, redraw) {
    var e = id ? D.EDGES.filter(function (x) { return x.id === id; })[0] : null;
    var ns = D.NODES.map(function (n) { return [n.id, n.n + ' · ' + tlabel(n)]; }), rels = D.ONT.rels.map(function (r) { return r.n; });
    var s = e ? e.s : s0, o = e ? e.o : o0, title = e ? 'Edit relationship' : s0 ? 'Create relationship: ' + node(s0).n + ' → ' + node(o0).n : 'Add triple';
    U.modal({ title: title, sub: e ? 'Changes are saved as unpublished until you publish the Knowledge Base.' : 'The new relationship is added as an unpublished change.', body:
      '<div class="form"><label class="fld">Subject<select class="sel" id="tr-s">' + opts(ns, s) + '</select></label><label class="fld">Relationship type<select class="sel" id="tr-r">' + opts(rels, e ? e.r : '') + '</select></label><label class="fld">Object<select class="sel" id="tr-o">' + opts(ns, o) + '</select></label>' +
      '<label class="fld">Evidence<span class="hint">Sentence from the document that supports this relationship</span><textarea class="ta" id="tr-ev">' + esc(e ? ((D.CHUNKS.filter(function (c) { return c.id === e.ch; })[0] || {}).t || '') : '') + '</textarea></label><label class="fld">Source document<select class="sel" id="tr-d">' + opts((D.DOCS.credit || []).slice(0, 8).map(function (d) { return [d.id, d.name]; }), e ? e.doc : (s ? node(s).doc : 'd1')) + '</select></label></div>',
      buttons: [{ label: 'Cancel' }, { label: e ? 'Save' : 'Create relationship', cls: 'btn-p', fn: function (sc) {
        var ns2 = sc.querySelector('#tr-s').value, no = sc.querySelector('#tr-o').value, nr = sc.querySelector('#tr-r').value;
        if (ns2 === no) { U.toast('Subject and object must be different'); return false; }
        if (e) { e.s = ns2; e.o = no; e.r = nr; e.doc = sc.querySelector('#tr-d').value; e.conf = 1; log('Edited', 'Relationship', node(ns2).n + ' — ' + nr + ' → ' + node(no).n); U.toast('Relationship updated'); }
        else { var ne = { id: 'e' + Date.now() % 100000, s: ns2, r: nr, o: no, doc: sc.querySelector('#tr-d').value, ch: node(ns2).ch, conf: 1 }; D.EDGES.push(ne); ISEL = { t: 'e', id: ne.id }; log('Added', 'Relationship', node(ns2).n + ' — ' + nr + ' → ' + node(no).n); U.toast('Relationship created'); }
        LINK = false; redraw();
      } }] });
  }

  /* ----- Ontology (type) ----- */
  function ont(body, k, edit, redraw) {
    var O = D.ONT, tabs = [['triple', 'Triple', O.triples.length], ['entity', 'Entity', O.ents.length], ['relationship', 'Relationship', O.rels.length], ['graph', 'Graph', '']];
    var h = '<div class="tabs" role="tablist" style="margin-bottom:14px">' + tabs.map(function (t) { return '<button type="button" role="tab" data-ot="' + t[0] + '" aria-selected="' + (OTAB === t[0]) + '">' + t[1] + (t[2] !== '' ? ' <span class="cnt-chip">' + t[2] + '</span>' : '') + '</button>'; }).join('') + '</div>';
    var en = O.ents.map(function (x) { return x.n; }), rn = O.rels.map(function (x) { return x.n; });
    function used(t) { return D.EDGES.filter(function (e) { return e.r === t[1] && tlabel(node(e.s)) === t[0] && tlabel(node(e.o)) === t[2]; }).length; }
    if (OTAB === 'triple') {
      h += '<div class="panel"><div class="panel-h"><div class="grow"><b>Allowed triples</b><div class="xs faint">Which Relationship Type can connect which Entity Types</div></div></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Subject type</th><th>Relationship type</th><th>Object type</th><th class="n">Instances</th><th></th></tr></thead><tbody>' + O.triples.map(function (t, i) {
        return '<tr><td>' + esc(t[0]) + '</td><td><span class="pill acc">' + esc(t[1]) + '</span></td><td>' + esc(t[2]) + '</td><td class="n">' + used(t) + '</td><td class="act">' + (edit ? '<button type="button" class="btn btn-g btn-i btn-sm" data-otdel="' + i + '" aria-label="Delete triple">' + I('trash') + '</button>' : '') + '</td></tr>';
      }).join('') + (edit ? '<tr><td><select class="sel sel-sm" id="ot-s" aria-label="Subject type"><option value="">Subject type</option>' + opts(en) + '</select></td><td><select class="sel sel-sm" id="ot-r" aria-label="Relationship type"><option value="">Relationship type</option>' + opts(rn) + '</select></td><td><select class="sel sel-sm" id="ot-o" aria-label="Object type"><option value="">Object type</option>' + opts(en) + '</select></td><td></td><td class="act"><button type="button" class="btn btn-sm" data-otadd>' + I('plus') + 'Add</button></td></tr>' : '') + '</tbody></table></div></div>';
    }
    function typeList(kind) {
      var list = kind === 'ent' ? O.ents : O.rels;
      return '<div class="panel"><div class="panel-h"><div class="grow"><b>' + (kind === 'ent' ? 'Entity Types' : 'Relationship Types') + '</b><div class="xs faint">Each type with its properties. Expand a type to edit its properties.</div></div>' + (edit ? '<button type="button" class="btn btn-p btn-sm" data-tadd="' + kind + '">' + I('plus') + 'Add ' + (kind === 'ent' ? 'Entity' : 'Relationship') + ' Type</button>' : '') + '</div><div class="faq">' + list.map(function (t, i) {
        var tr = O.triples.filter(function (x) { return kind === 'ent' ? x[0] === t.n || x[2] === t.n : x[1] === t.n; });
        return '<details data-ty="' + kind + ':' + i + '"' + (t.open ? ' open' : '') + '><summary><b style="font-weight:600">' + esc(t.n) + '</b><span class="xs faint">' + t.props.length + (t.props.length === 1 ? ' property · ' : ' properties · ') + tr.length + (tr.length === 1 ? ' triple' : ' triples') + '</span></summary><div style="padding:0 0 16px;display:flex;flex-direction:column;gap:10px"><p class="sm muted">' + esc(t.d) + '</p>' +
          (kind === 'rel' && tr.length ? '<div class="row wrap" style="gap:6px">' + tr.map(function (x) { return '<span class="tag">' + esc(x[0]) + ' → ' + esc(x[2]) + '</span>'; }).join('') + '</div>' : '') +
          '<table class="tbl" style="border:1px solid var(--line);border-radius:8px"><thead><tr><th>Property</th><th style="width:160px">Data type</th><th style="width:44px"></th></tr></thead><tbody>' + (t.props.length ? t.props.map(function (p, j) {
            return '<tr><td>' + (edit ? '<input class="inp inp-sm" data-pn="' + kind + ':' + i + ':' + j + '" value="' + esc(p[0]) + '" aria-label="Property name">' : esc(p[0])) + '</td><td>' + (edit ? '<select class="sel sel-sm" data-pt="' + kind + ':' + i + ':' + j + '" aria-label="Data type" style="width:100%">' + opts(DT, p[1]) + '</select>' : p[1]) + '</td><td class="act">' + (edit ? '<button type="button" class="btn btn-g btn-i btn-sm" data-pdel="' + kind + ':' + i + ':' + j + '" aria-label="Delete property">' + I('x') + '</button>' : '') + '</td></tr>';
          }).join('') : '<tr><td colspan="3" class="sm muted">No properties</td></tr>') + '</tbody></table>' +
          (edit ? '<div class="row"><button type="button" class="btn btn-sm" data-padd="' + kind + ':' + i + '">' + I('plus') + 'Add property</button><span class="grow"></span><button type="button" class="btn btn-g btn-sm btn-d" data-tdel="' + kind + ':' + i + '">' + I('trash') + 'Delete type</button></div>' : '') + '</div></details>';
      }).join('') + '</div></div>';
    }
    if (OTAB === 'entity') h += typeList('ent');
    if (OTAB === 'relationship') h += typeList('rel');
    if (OTAB === 'graph') {
      var docsWith = {}; D.NODES.forEach(function (n) { docsWith[n.doc] = 1; });
      var use = null; if (OGDOC) { use = {}; D.NODES.forEach(function (n) { if (n.doc === OGDOC) use[tlabel(n)] = 1; }); D.EDGES.forEach(function (e) { if (e.doc === OGDOC) { use[tlabel(node(e.s))] = use[tlabel(node(e.o))] = 1; } }); }
      var ents = O.ents.filter(function (t) { return !use || use[t.n]; }), trs = O.triples.filter(function (t) { return !use || use[t[0]] && use[t[2]]; });
      var nodes = U.ring(ents.map(function (t, i) { return { id: 't' + i, n: t.n, k: 'k' + (i % 4 + 1), r: 12 }; }), 900, 430), by = {}; nodes.forEach(function (n) { by[n.n] = n.id; });
      var edges = trs.map(function (t, i) { return { id: 'te' + i, s: by[t[0]], o: by[t[2]], r: t[1] }; }).filter(function (e) { return e.s !== e.o; });
      var g = U.graph({ nodes: nodes, edges: edges, w: 900, h: 430, onSelect: function () {} });
      h += '<div class="toolbar" style="margin-bottom:10px"><select class="sel" id="og-d" aria-label="Filter by document"><option value="">All documents</option>' + opts(Object.keys(docsWith).map(function (d) { return [d, L.docName(d)]; }), OGDOC) + '</select><span class="muted sm">' + ents.length + ' Entity Types · ' + edges.length + ' Relationship Types' + (OGDOC ? ' used by this document' : '') + '</span></div>' + g.html +
        '<p class="xs faint" style="margin-top:8px">Each node is an Entity Type and each arrow a Relationship Type allowed by a triple. Self-relationships such as Văn bản → Căn cứ → Văn bản are listed in the Triple tab.</p>';
    }
    body.innerHTML = h;
    body.onclick = function (e) {
      var b, p;
      if ((b = e.target.closest('[data-ot]'))) { OTAB = b.getAttribute('data-ot'); redraw(); return; }
      if (e.target.closest('[data-otadd]')) { var s = body.querySelector('#ot-s').value, r = body.querySelector('#ot-r').value, o = body.querySelector('#ot-o').value; if (!s || !r || !o) return U.toast('Choose subject, relationship and object types'); O.triples.push([s, r, o]); log('Added', 'Ontology', 'Triple ' + s + ' → ' + r + ' → ' + o); U.toast('Triple added'); redraw(); return; }
      if ((b = e.target.closest('[data-otdel]'))) { var t = O.triples[+b.getAttribute('data-otdel')]; O.triples.splice(+b.getAttribute('data-otdel'), 1); log('Deleted', 'Ontology', 'Triple ' + t.join(' → ')); U.toast('Triple deleted'); redraw(); return; }
      if ((b = e.target.closest('[data-tadd]'))) return typeDlg(b.getAttribute('data-tadd'), redraw);
      if ((b = e.target.closest('[data-padd]'))) { p = b.getAttribute('data-padd').split(':'); var ty = (p[0] === 'ent' ? O.ents : O.rels)[+p[1]]; ty.props.push(['', 'Text']); ty.open = true; redraw(); var ins = body.querySelectorAll('[data-pn^="' + p[0] + ':' + p[1] + ':"]'); ins[ins.length - 1].focus(); return; }
      if ((b = e.target.closest('[data-pdel]'))) { p = b.getAttribute('data-pdel').split(':'); var ty2 = (p[0] === 'ent' ? O.ents : O.rels)[+p[1]]; ty2.open = true; ty2.props.splice(+p[2], 1); log('Edited', 'Ontology', ty2.n + ' properties'); redraw(); return; }
      if ((b = e.target.closest('[data-tdel]')) && b.getAttribute('data-tdel').indexOf(':') > 0) {
        p = b.getAttribute('data-tdel').split(':'); var list = p[0] === 'ent' ? O.ents : O.rels, ty3 = list[+p[1]];
        U.confirm({ title: 'Delete ' + (p[0] === 'ent' ? 'Entity' : 'Relationship') + ' Type?', text: '"' + esc(ty3.n) + '" and the triples that use it will be removed from the ontology.', ok: 'Delete', danger: true, fn: function () { list.splice(+p[1], 1); O.triples = O.triples.filter(function (t) { return p[0] === 'ent' ? t[0] !== ty3.n && t[2] !== ty3.n : t[1] !== ty3.n; }); D.ONT = O; log('Deleted', 'Ontology', ty3.n); U.toast('Type deleted'); redraw(); } });
      }
    };
    body.onchange = function (e) {
      var t = e.target, p;
      if (t.id === 'og-d') { OGDOC = t.value; redraw(); return; }
      if (t.hasAttribute('data-pn') || t.hasAttribute('data-pt')) { p = (t.getAttribute('data-pn') || t.getAttribute('data-pt')).split(':'); var ty = (p[0] === 'ent' ? O.ents : O.rels)[+p[1]]; ty.open = true; ty.props[+p[2]][t.hasAttribute('data-pn') ? 0 : 1] = t.value; log('Edited', 'Ontology', ty.n + ' · ' + ty.props[+p[2]][0]); }
    };
    body.querySelectorAll('details[data-ty]').forEach(function (d) { d.addEventListener('toggle', function () { var p = d.getAttribute('data-ty').split(':'); (p[0] === 'ent' ? O.ents : O.rels)[+p[1]].open = d.open; }); });
  }
  function typeDlg(kind, redraw) {
    var O = D.ONT, ent = kind === 'ent', en = O.ents.map(function (x) { return x.n; });
    function row(n, t) { return '<div class="row" data-prow><input class="inp grow" placeholder="Property name" value="' + esc(n || '') + '" aria-label="Property name"><select class="sel" aria-label="Data type">' + opts(DT, t || 'Text') + '</select><button type="button" class="btn btn-g btn-i" data-prm aria-label="Remove property">' + I('x') + '</button></div>'; }
    U.modal({ title: 'Add ' + (ent ? 'Entity' : 'Relationship') + ' Type', sub: 'Define the type and its properties together.', body:
      '<div class="form"><label class="fld">Name<input class="inp" id="ty-n" placeholder="' + (ent ? 'e.g. Tài sản bảo đảm' : 'e.g. Bảo đảm bởi') + '"></label><label class="fld">Description<input class="inp" id="ty-d" placeholder="What this type represents"></label>' +
      (ent ? '' : '<div class="form-2"><label class="fld">From (subject)<select class="sel" id="ty-s">' + opts(en) + '</select></label><label class="fld">To (object)<select class="sel" id="ty-o">' + opts(en) + '</select></label></div>') +
      '<div class="fld" style="font-weight:500">Properties<div data-props style="display:flex;flex-direction:column;gap:8px;margin-top:6px">' + (ent ? row('Tên', 'Text') : '') + row() + '</div><button type="button" class="btn btn-sm" data-pplus style="align-self:flex-start;margin-top:4px">' + I('plus') + 'Add property</button></div></div>',
      buttons: [{ label: 'Cancel' }, { label: 'Add type', cls: 'btn-p', fn: function (sc) {
        if (!U.need(sc, '#ty-n', 'Give the type a name.')) return false;
        var n = sc.querySelector('#ty-n').value.trim(), props = [].slice.call(sc.querySelectorAll('[data-prow]')).map(function (r) { return [r.querySelector('input').value.trim(), r.querySelector('select').value]; }).filter(function (p) { return p[0]; });
        var t = { n: n, d: sc.querySelector('#ty-d').value.trim() || '—', props: props, open: true };
        if (ent) O.ents.push(t); else { O.rels.push(t); O.triples.push([sc.querySelector('#ty-s').value, n, sc.querySelector('#ty-o').value]); }
        log('Added', 'Ontology', (ent ? 'Entity Type ' : 'Relationship Type ') + n); U.toast(n + ' added with ' + props.length + (props.length === 1 ? ' property' : ' properties')); redraw();
      } }],
      mount: function (sc) {
        sc.addEventListener('click', function (e) {
          if (e.target.closest('[data-pplus]')) { sc.querySelector('[data-props]').insertAdjacentHTML('beforeend', row()); var ins = sc.querySelectorAll('[data-prow] input'); ins[ins.length - 1].focus(); }
          var b = e.target.closest('[data-prm]'); if (b) b.closest('[data-prow]').remove();
        });
      } });
  }

  /* =================== Quality › Metadata Definition =================== */
  var MTAB = 'doc';
  function metadata(r) {
    var k = r.kb, edit = L.canEdit(k);
    var h = L.head('Metadata Definition', 'Fields that documents and the Knowledge Base itself carry. Required fields must be filled before publishing.', edit ? '<button type="button" class="btn" data-fimp>' + I('upload') + 'Import</button><button type="button" class="btn btn-p" data-fadd>' + I('plus') + 'Add field</button>' : '') +
      '<div class="tabs" role="tablist">' + [['doc', 'Document fields', D.META.length], ['kb', 'Knowledge Base fields', D.KBFIELDS.length]].map(function (t) { return '<button type="button" role="tab" data-mtab="' + t[0] + '" aria-selected="' + (MTAB === t[0]) + '">' + t[1] + ' <span class="cnt-chip">' + t[2] + '</span></button>'; }).join('') + '</div><p class="sm muted" data-mtd></p><div class="panel" data-mt></div>';
    return { html: h, mount: function (root) {
      function draw() {
        var LIST = MTAB === 'kb' ? D.KBFIELDS : D.META;
        root.querySelector('[data-mtd]').textContent = MTAB === 'kb' ? 'Information every Knowledge Base fills in on its Overview. System fields are common to all Knowledge Bases and cannot be deleted.' : 'Fields every document in this Knowledge Base carries.';
        root.querySelectorAll('[data-mtab]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-mtab') === MTAB); b.querySelector('.cnt-chip').textContent = (b.getAttribute('data-mtab') === 'kb' ? D.KBFIELDS : D.META).length; });
        root.querySelector('[data-mt]').innerHTML = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Field name</th><th>Key</th><th>Data type</th><th>Required</th><th>Description</th><th>Origin</th><th><span class="sr">Actions</span></th></tr></thead><tbody>' + LIST.map(function (m, i) {
          return '<tr class="' + (edit ? 'click' : '') + '" data-fe="' + i + '"><td class="ttl" style="white-space:nowrap">' + esc(m.n) + '</td><td><span class="mono faint">' + m.k + '</span></td><td>' + m.t + (m.opts ? ' <span class="xs faint">· ' + m.opts.length + ' options</span>' : '') + '</td><td>' + (m.req ? '<span class="pill acc">Required</span>' : '<span class="muted sm">Optional</span>') + '</td><td class="muted sm" style="min-width:240px">' + esc(m.d) + '</td><td class="muted sm">' + (m.sys ? 'System' : 'Custom') + '</td><td class="act">' + (edit ? '<button type="button" class="btn btn-g btn-i btn-sm" data-fm="' + i + '" aria-label="Field actions">' + I('more') + '</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      }
      draw();
      root.addEventListener('click', function (e) {
        var b, LIST = MTAB === 'kb' ? D.KBFIELDS : D.META;
        if ((b = e.target.closest('[data-mtab]'))) { MTAB = b.getAttribute('data-mtab'); draw(); return; }
        if (e.target.closest('[data-fadd]')) return fieldDlg(null, draw, LIST);
        if (e.target.closest('[data-fimp]')) return importDlg(MTAB, draw);
        if ((b = e.target.closest('[data-fm]'))) {
          e.stopPropagation(); var i = +b.getAttribute('data-fm'), m = LIST[i], items = [{ label: 'Edit', icon: 'edit', fn: function () { fieldDlg(i, draw, LIST); } }];
          if (!m.sys) items.push('-', { label: 'Delete', icon: 'trash', danger: true, fn: function () { U.confirm({ title: 'Delete field?', text: '"' + esc(m.n) + '" and its values on every ' + (MTAB === 'kb' ? 'Knowledge Base' : 'document') + ' will be removed.', ok: 'Delete', danger: true, fn: function () {
            LIST.splice(i, 1); if (LIST === D.KBFIELDS) D.KBS.forEach(function (x) { if (x.kmeta) x.kmeta = x.kmeta.filter(function (v) { return v[0] !== m.k; }); });
            log('Deleted', 'Metadata', m.n); U.toast('Field deleted'); draw(); } }); } });
          U.menu(b, items); return;
        }
        if ((b = e.target.closest('[data-fe]')) && edit) fieldDlg(+b.getAttribute('data-fe'), draw, LIST);
      });
    } };
  }
  /* ----- Import fields from a file that follows the system template ----- */
  var TPL = ['Field name', 'Key', 'Data type', 'Required', 'Description', 'Options'];
  function csvLine(a) { return a.map(function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }
  function csvParse(t) {
    var rows = [], row = [], f = '', q = false;
    t = t.replace(/^﻿/, '');
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
      else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return x.trim(); }); });
  }
  function tplCsv(sample) {
    var rows = [TPL];
    if (sample) rows.push(['Approval level', 'approval_level', 'Enum', 'Yes', 'Who approves the document.', 'Tổng Giám đốc; Phó Tổng Giám đốc; Giám đốc Khối'], ['Review cycle (months)', 'review_cycle', 'Number', 'No', 'How often the document must be reviewed.', ''], ['Issuer', 'issuer', 'Text', 'Yes', 'Unit that issued the document (updated description).', ''], ['Document type', 'doc_type', 'Date', 'Yes', '', ''], ['Language', '', 'Choice', 'No', 'Language of the original file.', '']);
    else rows.push(['Approval level', 'approval_level', 'Enum', 'Yes', 'Who approves the document.', 'Option A; Option B']);
    return rows.map(csvLine).join('\r\n');
  }
  function importDlg(tab, redraw) {
    var target = tab, rows = null, fname = '', ferr = '';
    function LIST() { return target === 'kb' ? D.KBFIELDS : D.META; }
    function check(r, i, all) {
      var x = { n: (r[0] || '').trim(), k: (r[1] || '').trim(), t: (r[2] || '').trim(), req: /^(yes|y|true|1|có)$/i.test((r[3] || '').trim()), d: (r[4] || '').trim(), opts: (r[5] || '').split(/[;|]/).map(function (s) { return s.trim(); }).filter(Boolean) };
      if (!x.k && x.n) x.k = norm(x.n).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      var cur = LIST().filter(function (m) { return m.k === x.k; })[0];
      x.cur = cur;
      if (!x.n) x.err = 'Field name is empty';
      else if (DT.indexOf(x.t) < 0) x.err = 'Data type "' + x.t + '" is not one of ' + DT.join(', ');
      else if (x.t === 'Enum' && !x.opts.length) x.err = 'Enum needs at least one option';
      else if (all.some(function (o, j) { return j < i && o[1] && (o[1].trim() || norm(o[0] || '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')) === x.k; })) x.err = 'Key ' + x.k + ' appears twice in the file';
      else if (cur && cur.sys && cur.t !== x.t) x.err = 'System field: the data type cannot change';
      x.st = x.err ? 'err' : cur ? 'upd' : 'new';
      return x;
    }
    function body() {
      var res = rows ? rows.map(function (r, i) { return check(r, i, rows); }) : [], ok = res.filter(function (x) { return !x.err; });
      var cnt = function (s) { return res.filter(function (x) { return x.st === s; }).length; };
      return '<div class="form">' +
        '<label class="fld">Import to<select class="sel" id="im-t">' + opts([['doc', 'Document fields'], ['kb', 'Knowledge Base fields']], target) + '</select></label>' +
        '<div class="imp-tpl"><span class="ico-sq acc">' + I('file') + '</span><div class="grow"><b class="sm">System template</b><div class="xs faint">Columns: ' + TPL.join(' · ') + '. Data type is one of ' + DT.join(', ') + '. Required is Yes or No. Separate options with “;”.</div></div><button type="button" class="btn btn-sm" data-imtpl>' + I('download') + 'Download template</button></div>' +
        (fname ? '<div class="imp-file"><span class="ftype">' + I('file') + '<b>' + esc(fname.split('.').pop().toUpperCase()) + '</b></span><span class="sm grow">' + esc(fname) + '</span><button type="button" class="btn btn-g btn-sm" data-imclr>Choose another file</button></div>'
          : '<label class="panel imp-drop" for="im-f" data-imdrop><span class="ico-sq acc">' + I('upload') + '</span><b>Drop the filled template here or browse</b><span class="sm muted">.csv or .xlsx, one field per row, up to 200 rows</span></label><input type="file" id="im-f" class="sr" accept=".csv,.xlsx"><button type="button" class="lnk sm" data-imsample style="align-self:flex-start">Try with a sample file</button>') +
        (ferr ? '<div class="imp-msg err">' + I('alert') + '<span class="sm">' + ferr + '</span></div>' : '') +
        (rows ? '<div><div class="row wrap" style="gap:8px;margin-bottom:8px"><b class="sm grow">Preview · ' + res.length + ' rows</b><span class="pill ok">' + cnt('new') + ' new</span><span class="pill info">' + cnt('upd') + ' update</span><span class="pill err">' + cnt('err') + ' error</span></div>' +
          '<div class="tbl-wrap imp-prev"><table class="tbl"><thead><tr><th>#</th><th>Field name</th><th>Key</th><th>Data type</th><th>Required</th><th>Result</th></tr></thead><tbody>' + res.map(function (x, i) {
            return '<tr' + (x.err ? ' class="is-err"' : '') + '><td class="xs faint tnum">' + (i + 2) + '</td><td>' + (esc(x.n) || '<span class="faint">—</span>') + '</td><td><span class="mono faint">' + esc(x.k) + '</span></td><td>' + esc(x.t) + (x.opts.length && x.t === 'Enum' ? ' <span class="xs faint">· ' + x.opts.length + '</span>' : '') + '</td><td class="sm">' + (x.req ? 'Yes' : 'No') + '</td><td>' + (x.err ? '<span class="pill err">Error</span><div class="xs" style="color:var(--err);margin-top:2px">' + esc(x.err) + '</div>' : x.cur ? '<span class="pill info">Update</span>' : '<span class="pill ok">New</span>') + '</td></tr>';
          }).join('') + '</tbody></table></div>' + (cnt('err') ? '<p class="xs faint" style="margin-top:6px">Rows with errors are skipped. Fix them in the file and import again.</p>' : '') + '</div>' : '') +
        '</div>';
    }
    function valid() { return rows ? rows.map(function (r, i) { return check(r, i, rows); }).filter(function (x) { return !x.err; }) : []; }
    function load(text, name) {
      fname = name; ferr = ''; rows = null;
      var all = csvParse(text), hd = (all[0] || []).map(function (s) { return s.trim(); });
      var miss = TPL.filter(function (c) { return hd.indexOf(c) < 0; });
      if (miss.length) { ferr = 'This file does not follow the system template. Missing columns: <b>' + miss.join(', ') + '</b>. Download the template and copy your fields into it.'; return; }
      rows = all.slice(1).map(function (r) { return TPL.map(function (c) { return r[hd.indexOf(c)] || ''; }); });
      if (!rows.length) { ferr = 'The template has no rows. Add one field per row under the header.'; rows = null; }
    }
    U.modal({ wide: true, title: 'Import metadata fields', sub: 'Upload a file that follows the system template. New keys are added, existing keys are updated.', body: body(),
      buttons: [{ label: 'Cancel' }, { label: 'Import', cls: 'btn-p', fn: function () {
        var ok = valid(); if (!ok.length) return false;
        var L2 = LIST(), a = 0, u = 0;
        ok.forEach(function (x) {
          var m = x.cur || {}; m.n = x.n; m.k = x.k; m.t = x.t; m.req = x.req; if (x.d) m.d = x.d; else if (!x.cur) m.d = ''; m.sys = !!(x.cur && x.cur.sys);
          if (x.t === 'Enum') m.opts = x.opts; else delete m.opts;
          if (x.cur) u++; else { L2.push(m); a++; }
        });
        MTAB = target; log('Imported', 'Metadata', a + ' new, ' + u + ' updated fields from ' + fname); U.toast('Imported ' + ok.length + ' fields: ' + a + ' new, ' + u + ' updated'); redraw();
      } }],
      mount: function (sc) {
        var mb = sc.querySelector('.modal-b'), go = sc.querySelector('.modal-f .btn-p');
        function re() { mb.innerHTML = body(); var n = valid().length; go.disabled = !n; go.textContent = n ? 'Import ' + n + ' field' + (n > 1 ? 's' : '') : 'Import'; bind(); }
        function take(f) {
          if (!f) return;
          var ext = f.name.split('.').pop().toLowerCase();
          if (ext !== 'csv' && ext !== 'xlsx') { fname = ''; rows = null; ferr = '<b>' + esc(f.name) + '</b> is not supported. Upload the template as .csv or .xlsx.'; return re(); }
          if (ext === 'xlsx') { load(tplCsv(true), f.name); return re(); }
          var rd = new FileReader(); rd.onload = function () { load(String(rd.result), f.name); re(); }; rd.readAsText(f);
        }
        function bind() {
          var inp = mb.querySelector('#im-f'), dz = mb.querySelector('[data-imdrop]');
          if (inp) inp.onchange = function () { take(inp.files[0]); };
          if (dz) {
            dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('is-over'); });
            dz.addEventListener('dragleave', function () { dz.classList.remove('is-over'); });
            dz.addEventListener('drop', function (e) { e.preventDefault(); dz.classList.remove('is-over'); take(e.dataTransfer.files[0]); });
          }
          mb.querySelector('#im-t').onchange = function (e) { target = e.target.value; re(); };
        }
        mb.addEventListener('click', function (e) {
          if (e.target.closest('[data-imtpl]')) {
            var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + tplCsv(false)], { type: 'text/csv' })); a.download = 'metadata-fields-template.csv'; document.body.appendChild(a); a.click(); a.remove();
            U.toast('Template downloaded'); return;
          }
          if (e.target.closest('[data-imsample]')) { load(tplCsv(true), 'metadata-fields.csv'); re(); return; }
          if (e.target.closest('[data-imclr]')) { fname = ''; rows = null; ferr = ''; re(); }
        });
        re();
      } });
  }
  function fieldDlg(i, redraw, LIST) {
    var m = i == null ? { n: '', k: '', t: 'Text', req: false, d: '' } : LIST[i], sys = !!m.sys;
    U.modal({ drawer: true, title: i == null ? 'Add field' : 'Edit field', sub: sys ? 'System field: the key and data type are fixed.' : '', body:
      '<div class="form"><label class="fld">Field name<input class="inp" id="fd-n" value="' + esc(m.n) + '" placeholder="e.g. Approval level"></label><label class="fld">Key<span class="hint">Used in APIs and filters</span><input class="inp mono" id="fd-k" value="' + esc(m.k) + '" placeholder="approval_level"' + (sys ? ' disabled' : '') + '></label>' +
      '<label class="fld">Data type<select class="sel" id="fd-t"' + (sys ? ' disabled' : '') + '>' + opts(DT, m.t) + '</select></label><label class="fld" data-fo' + (m.t === 'Enum' ? '' : ' hidden') + '>Options<span class="hint">One per line</span><textarea class="ta" id="fd-o">' + esc((m.opts || []).join('\n')) + '</textarea></label>' +
      '<div class="row"><div class="grow"><div style="font-weight:500">Required</div><div class="xs faint">Documents cannot be published without a value</div></div><button type="button" class="switch" role="switch" id="fd-r" aria-checked="' + !!m.req + '" aria-label="Required"></button></div>' +
      '<label class="fld">Description<textarea class="ta" id="fd-d" placeholder="Explain what to enter">' + esc(m.d) + '</textarea></label></div>',
      buttons: [{ label: 'Cancel' }, { label: i == null ? 'Add field' : 'Save', cls: 'btn-p', fn: function (sc) {
        if (!U.need(sc, '#fd-n', 'Field name is required.')) return false;
        var n = sc.querySelector('#fd-n').value.trim(), key = sc.querySelector('#fd-k').value.trim() || norm(n).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        var x = i == null ? {} : m; x.n = n; x.k = key; x.t = sc.querySelector('#fd-t').value; x.req = sc.querySelector('#fd-r').getAttribute('aria-checked') === 'true'; x.d = sc.querySelector('#fd-d').value.trim(); x.sys = sys;
        if (x.t === 'Enum') x.opts = sc.querySelector('#fd-o').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean); else delete x.opts;
        if (i == null) LIST.push(x); log(i == null ? 'Added' : 'Edited', 'Metadata', 'Field ' + n); U.toast(i == null ? 'Field added' : 'Field saved'); redraw();
      } }],
      mount: function (sc) {
        var nIn = sc.querySelector('#fd-n'), kIn = sc.querySelector('#fd-k'), auto = !m.k;
        nIn.addEventListener('input', function () { if (auto) kIn.value = norm(nIn.value).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); });
        kIn.addEventListener('input', function () { auto = false; });
        sc.querySelector('#fd-t').onchange = function (e) { sc.querySelector('[data-fo]').hidden = e.target.value !== 'Enum'; };
        sc.querySelector('#fd-r').onclick = function (e) { var b = e.currentTarget; b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); };
      } });
  }

  /* =================== Quality › Content & Chunks =================== */
  /* CPUB/PPUB: published chunks / parse-result edits per document (the sample chunks by default); CDR: the open draft per document */
  var CDOC = 'd1', CSEL = null, CQ = '', CT = 'parsed', CHQ = '', CPQ = '', CV = { q: '', i: 0, z: 100, p: 1 }, PEDIT = null;
  var CPUB = {}, PPUB = {}, CDR = {};
  var DPAGE_IDS = ['CH-001', 'CH-002', 'CH-003', 'CH-004', 'CH-005', 'CH-006', 'CH-007', 'CH-008'];
  window.CCDOC = function (id) { CDOC = id; CSEL = null; CQ = ''; CT = 'chunks'; CHQ = ''; CPQ = ''; PEDIT = null; };
  function chunksOf(d) { return CDR[d.id] ? CDR[d.id].chunks : CPUB[d.id] || D.CHUNKS; }
  function parseOf(d) { return CDR[d.id] ? CDR[d.id].parse : PPUB[d.id] || {}; }
  function blocks(d) { var pe = parseOf(d); return DPAGE_IDS.map(function (id) { var c = D.CHUNKS.filter(function (x) { return x.id === id; })[0]; return { id: id, h: c.h, p: c.p, t: pe[id] != null ? pe[id] : c.t, base: c.t, ed: pe[id] != null }; }); }
  function art(h) { var m = /^(Điều \d+|Chương [IVXLC]+)/.exec(h); return m ? m[1] : ''; }
  function toks(t) { return Math.max(1, Math.round(t.trim().split(/\s+/).length * 1.3)); }
  function hlq(t, q) {
    if (!q) return esc(t);
    var low = norm(t), nq = norm(q), out = '', i = 0, j;
    while ((j = low.indexOf(nq, i)) !== -1) { out += esc(t.slice(i, j)) + '<mark class="dv-hit">' + esc(t.slice(j, j + q.length)) + '</mark>'; i = j + q.length; }
    return out + esc(t.slice(i));
  }
  function content(r) {
    var k = r.kb, edit = L.canEdit(k);
    function dlist() { return L.docs(k).filter(function (d) { return d.chunks || d.id === CDOC; }); }
    var ds = dlist();
    if (!ds.length) return { html: L.head('Content & Chunks', '') + '<div class="panel empty"><b>No processed documents yet</b><span class="sm">Content and chunks appear after documents are processed.</span></div>' };
    if (!ds.some(function (d) { return d.id === CDOC; })) CDOC = ds[0].id;
    var h = L.head('Content & Chunks', 'Check what was parsed from each document and how it was split into chunks.') +
      '<div class="cc"><aside class="panel cc-docs"><div class="cc-dh"><b>Documents <span class="cnt-chip">' + ds.length + '</span></b><label class="search"><span class="sr">Search documents</span>' + I('search') + '<input class="inp inp-sm" id="cc-q" placeholder="Search documents" value="' + esc(CQ) + '"></label></div><div class="list cc-dl" data-cdl></div></aside><div class="cc-main" data-cmain></div></div>';
    return { html: h, mount: function (root) {
      var main = root.querySelector('[data-cmain]');
      function cur() { return dlist().filter(function (x) { return x.id === CDOC; })[0]; }
      function list() {
        var q = norm(CQ);
        root.querySelector('[data-cdl]').innerHTML = dlist().filter(function (d) { return !q || norm(d.name).indexOf(q) !== -1; }).map(function (d) {
          return '<button type="button" class="li' + (d.id === CDOC ? ' is-sel' : '') + '" data-cd="' + d.id + '"><span class="ftype">' + I('file') + '<b>' + esc(d.type) + '</b></span><div class="grow" style="min-width:0"><div class="sm cc-dn">' + esc(d.name) + '</div><div class="xs faint"><span class="mono">' + L.docCode(d) + '</span> · ' + esc(d.ver.replace(' draft', '')) + (d.draft ? ' <span class="cc-dot" title="Draft"></span>' : '') + '</div></div></button>';
        }).join('') || '<div class="empty sm">No documents match.</div>';
      }
      /* ----- doc head, tabs, note and the version bar ----- */
      function frame(d) {
        var ch = chunksOf(d), ents = D.NODES.filter(function (n) { return n.doc === d.id; }).length + D.EDGES.filter(function (e) { return e.doc === d.id; }).length;
        var pubV = d.draft ? d.ver.replace(' draft', '').replace(/\d+/, function (x) { return +x - 1; }) : d.ver, dr = CDR[d.id], nch = dr ? dr.log.length : d.draft ? 1 : 0;
        var notes = { parsed: 'The parse result is the text read from the original file. Fix OCR or layout mistakes here. Affected chunks are rebuilt when you publish the version.', chunks: 'Chunks are what search and the APIs retrieve. Edit, add, delete or drag to reorder. Changes stay in a draft until you publish the version.', ent: 'Entities and relationships extracted from this document. Correct them in Knowledge Correction.' };
        main.innerHTML = '<section class="panel cc-head"><div class="cc-hr"><span class="ftype lg">' + I('file') + '<b>' + esc(d.type) + '</b></span><div class="grow" style="min-width:0"><div class="row wrap" style="gap:8px"><h2 class="cc-t">' + esc(d.name) + '</h2><span class="ver">' + esc(d.ver) + '</span></div>' +
          '<div class="xs faint cc-meta"><span class="mono">' + L.docCode(d) + '</span><span>Source: ' + esc(d.src) + '</span><span>Updated by ' + esc(U.user(d.by).name) + ' · ' + window.UPF(d.updated) + '</span></div></div>' +
          '<div class="cc-st">' + (d.draft ? U.st('Draft', 'Draft ' + d.ver.replace(' draft', '')) : d.status === 'Published' ? U.st('Published', pubV + ' In use') : U.st(d.status)) + '<a class="btn btn-sm" href="#kb-' + k.id + '-doc-' + d.id + '">' + I('ext') + 'Open document</a></div></div>' +
          '<div class="tabs" role="tablist">' + [['parsed', 'Parsed content', ''], ['chunks', 'Chunks', d.chunks ? ch.length : ''], ['ent', 'Entity & Relationship', ents]].map(function (t) { return '<button type="button" role="tab" data-ctb="' + t[0] + '" aria-selected="' + (CT === t[0]) + '">' + t[1] + (t[2] !== '' ? ' <span class="cnt-chip">' + t[2] + '</span>' : '') + '</button>'; }).join('') + '</div></section>' +
          (d.chunks ? '<div class="cc-note">' + I('alert') + '<span class="sm">' + notes[CT] + '</span></div><div data-ctab></div>' : '<div class="panel empty"><b>' + (d.status === 'Failed' ? 'Processing failed' : 'Not processed yet') + '</b><span class="sm">' + (d.status === 'Failed' ? 'There is no content to check. Reprocess the document first.' : 'Parsed content and chunks appear when processing finishes.') + '</span><a class="btn btn-sm" href="#kb-' + k.id + '-construction">Open Construction</a></div>') +
          (d.chunks ? '<div class="cc-bar"><span class="ico-sq ' + (d.draft ? 'warn' : 'ok') + '">' + I(d.draft ? 'edit' : 'check') + '</span><div class="grow sm">' + (d.draft ? '<b>Draft ' + esc(d.ver.replace(' draft', '')) + '</b> · ' + nch + ' change' + (nch > 1 ? 's' : '') + ' not published · <span class="muted">' + pubV + ' is in use</span>' : '<b>Version ' + esc(d.ver) + '</b> · In use · <span class="muted">No draft</span>') + '</div>' +
            (edit ? '<button type="button" class="btn btn-g btn-sm" data-ccchg' + (d.draft ? '' : ' disabled') + '>View changes</button><button type="button" class="btn btn-sm" data-ccdis' + (d.draft ? '' : ' disabled') + '>Discard draft</button><button type="button" class="btn btn-p btn-sm" data-ccpub' + (d.draft ? '' : ' disabled') + '>' + I('send') + 'Publish version</button>' : '') + '</div>' : '');
        if (d.chunks) tab(d);
      }
      function tab(d) {
        var host = main.querySelector('[data-ctab]');
        if (CT === 'parsed') {
          var bs = blocks(d), ne = bs.filter(function (b) { return b.ed; }).length;
          host.innerHTML = '<div class="cc-2"><div data-ccv></div><section class="panel cc-pane"><div class="cc-ph"><b class="grow">Parse result' + (ne ? ' <span class="pill warn">Edited</span>' : '') + '</b><label class="search"><span class="sr">Search parse result</span>' + I('search') + '<input class="inp inp-sm" id="cc-pq" placeholder="Search" value="' + esc(CPQ) + '"></label><button type="button" class="btn btn-sm" data-cccmp' + (ne ? '' : ' disabled title="No edits to compare yet"') + '>' + I('compare') + 'View compare</button></div><div class="cc-box" data-pbox>' + pblocks(d, bs) + '</div></section></div>';
          L.viewer(d, CV, host.querySelector('[data-ccv]'), { box: true });
        } else if (CT === 'chunks') {
          host.innerHTML = '<div class="cc-2"><section class="panel cc-pane"><div class="cc-ph"><b class="grow">Parsed content</b><label class="search"><span class="sr">Search parsed content</span>' + I('search') + '<input class="inp inp-sm" id="cc-pq" placeholder="Search" value="' + esc(CPQ) + '"></label></div><div class="cc-box" data-sbox></div></section>' +
            '<section class="panel cc-pane"><div class="cc-ph"><b class="grow">Chunks <span class="cnt-chip" data-ckn></span></b><label class="search"><span class="sr">Search chunks</span>' + I('search') + '<input class="inp inp-sm" id="cc-cq" placeholder="Chunk ID or content" value="' + esc(CHQ) + '"></label>' + (edit ? '<button type="button" class="btn btn-sm" data-ckadd>' + I('plus') + 'Add chunk</button>' : '') + '</div><div class="cc-box cc-cards" data-cbox></div></section></div>';
          segs(d); cards(d);
        } else {
          var ns = D.NODES.filter(function (n) { return n.doc === d.id; }), es = D.EDGES.filter(function (e) { return e.doc === d.id; });
          if (!ns.length && !es.length) { host.innerHTML = '<div class="panel empty"><b>No entities extracted yet</b><span class="sm">Entities appear after enrichment finishes for this document.</span></div>'; return; }
          host.innerHTML = '<div class="row" style="margin-bottom:12px"><span class="grow"></span><button type="button" class="btn btn-sm" data-cckc>' + I('graph') + 'Open in Knowledge Correction</button></div><div class="cc-2">' +
            '<section class="panel"><div class="cc-ph"><b class="grow">Entities <span class="cnt-chip">' + ns.length + '</span></b></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Name</th><th>Type</th><th>Chunk</th></tr></thead><tbody>' + ns.map(function (n) { return '<tr><td class="ttl">' + esc(n.n) + '</td><td><span class="tdot ' + D.TYPES[n.type].k + '"></span>' + esc(D.TYPES[n.type].label) + '</td><td><button type="button" class="lnk mono" data-ccgo="' + n.ch + '">' + n.ch + '</button></td></tr>'; }).join('') + '</tbody></table></div></section>' +
            '<section class="panel"><div class="cc-ph"><b class="grow">Relationships <span class="cnt-chip">' + es.length + '</span></b></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Subject</th><th>Relationship</th><th>Object</th><th>Chunk</th></tr></thead><tbody>' + es.map(function (e) { return '<tr><td>' + esc(node(e.s).n) + '</td><td><span class="pill acc">' + esc(e.r) + '</span></td><td>' + esc(node(e.o).n) + '</td><td><button type="button" class="lnk mono" data-ccgo="' + e.ch + '">' + e.ch + '</button></td></tr>'; }).join('') + '</tbody></table></div></section></div>';
        }
      }
      function pblocks(d, bs) {
        return bs.map(function (b) {
          if (PEDIT === b.id) return '<div class="pblk is-edit"><div class="pblk-h"><b>' + esc(b.h) + '</b><span class="xs faint">Page ' + b.p + '</span></div><textarea class="ta" id="pb-t" rows="5">' + esc(b.t) + '</textarea><div class="row" style="justify-content:flex-end;gap:8px;margin-top:8px"><button type="button" class="btn btn-g btn-sm" data-pbcancel>Cancel</button><button type="button" class="btn btn-p btn-sm" data-pbsave="' + b.id + '">Save</button></div></div>';
          return '<div class="pblk' + (b.ed ? ' is-ed' : '') + '"><div class="pblk-h"><b>' + hlq(b.h, CPQ.trim()) + '</b><span class="xs faint">Page ' + b.p + '</span>' + (b.ed ? '<span class="pill warn">Edited</span>' : '') + '<span class="grow"></span>' + (edit ? '<button type="button" class="btn btn-g btn-i btn-sm" data-pbedit="' + b.id + '" aria-label="Edit ' + esc(b.h) + '" title="Edit">' + I('edit') + '</button>' : '') + '</div><p>' + hlq(b.t, CPQ.trim()) + '</p></div>';
        }).join('');
      }
      function segs(d) {
        var box = main.querySelector('[data-sbox]'); if (!box) return;
        box.innerHTML = chunksOf(d).map(function (c) { return '<div class="pseg' + (c.id === CSEL ? ' is-sel' : '') + '" data-ps="' + c.id + '"><span class="pseg-id mono">' + c.id + '</span><b>' + hlq(c.h, CPQ.trim()) + '</b><p>' + hlq(c.t, CPQ.trim()) + '</p></div>'; }).join('');
      }
      function cards(d) {
        var box = main.querySelector('[data-cbox]'); if (!box) return;
        var q = norm(CHQ.trim()), all = chunksOf(d), cs = all.filter(function (c) { return !q || norm(c.id + ' ' + c.h + ' ' + c.t).indexOf(q) !== -1; });
        main.querySelector('[data-ckn]').textContent = q ? cs.length + ' / ' + all.length : all.length;
        box.innerHTML = cs.map(function (c) {
          return '<div class="chk' + (c.id === CSEL ? ' is-sel' : '') + (c.ex ? ' is-ex' : '') + '" data-ck="' + c.id + '"' + (edit && !q ? ' draggable="true"' : '') + '><div class="chk-h">' + (edit ? '<span class="chk-g" title="Drag to reorder" aria-hidden="true">' + I('grip') + '</span>' : '') + '<b class="mono">' + c.id + '</b><span class="xs faint grow">Page ' + c.p + (art(c.h) ? ' · ' + art(c.h) : '') + ' · ' + c.tok + ' tokens</span>' + (c.ex ? '<span class="pill">Not in search</span>' : '') + '</div>' +
            '<div class="chk-t">' + esc(c.h) + '</div><p class="chk-p">' + esc(c.t) + '</p><div class="chk-a"><button type="button" class="btn btn-g btn-sm" data-ckd="' + c.id + '">' + I('eye') + 'Detail</button>' + (edit ? '<button type="button" class="btn btn-g btn-sm" data-cke="' + c.id + '">' + I('edit') + 'Edit</button><button type="button" class="btn btn-g btn-sm btn-d" data-ckx="' + c.id + '">' + I('trash') + 'Delete</button>' : '') + '</div></div>';
        }).join('') || '<div class="empty sm">No chunks match.</div>';
      }
      function draw() { var d = cur(); list(); frame(d); }
      function into(sel, box) { var el = main.querySelector(sel), b = main.querySelector(box); if (el && b) b.scrollTop = el.offsetTop - b.offsetTop - 12; }
      function pick(id, from) { CSEL = id; var d = cur(); segs(d); cards(d); if (from !== 'seg') into('[data-ps="' + id + '"]', '[data-sbox]'); if (from !== 'card') into('[data-ck="' + id + '"]', '[data-cbox]'); }
      /* every edit goes into the document's draft and the KB change log */
      function change(d, act, obj, target, msg) {
        if (!d.draft) { d.draft = true; d.status = 'Draft'; d.ver = 'v' + (parseInt(d.ver.match(/\d+/)[0], 10) + 1) + ' draft'; }
        d.updated = D.NOW.toISOString(); d.by = D.ME;
        CDR[d.id].log.unshift({ act: act, obj: obj, target: target, at: D.NOW.toISOString() });
        D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: act, obj: obj, target: d.name + ' · ' + target, v: 'Unpublished' });
        U.toast(msg + ' saved to draft'); APP.refreshChrome(); draw();
      }
      function open(d) { if (!CDR[d.id]) CDR[d.id] = { chunks: chunksOf(d).map(function (c) { return Object.assign({}, c); }), parse: Object.assign({}, parseOf(d)), log: [] }; return CDR[d.id]; }
      function chunkDlg(d, c) {
        var add = !c, all = chunksOf(d);
        c = c || { id: 'CH-' + String(all.reduce(function (m, x) { return Math.max(m, +x.id.slice(3)); }, 0) + 1).padStart(3, '0'), h: '', t: '', p: (all.filter(function (x) { return x.id === CSEL; })[0] || all[all.length - 1] || { p: 1 }).p, tok: 0 };
        U.modal({ drawer: true, title: add ? 'Add chunk' : 'Edit ' + c.id, sub: add ? 'The new chunk is placed ' + (CSEL ? 'after ' + CSEL : 'at the end') + '.' : 'Only this chunk is re-embedded when you publish.', body:
          '<div class="form"><div class="form-2"><label class="fld">Chunk ID<input class="inp mono" value="' + c.id + '" disabled></label><label class="fld">Page<input class="inp" type="number" min="1" id="ck-p" value="' + c.p + '"></label></div><label class="fld">Title<input class="inp" id="ck-h" value="' + esc(c.h) + '" placeholder="e.g. Điều 8. Hạn mức tín dụng"></label><label class="fld">Content<textarea class="ta" id="ck-t" rows="10">' + esc(c.t) + '</textarea><span class="hint" data-cktok>' + toks(c.t || ' ') + ' tokens</span></label></div>',
          buttons: [{ label: 'Cancel' }, { label: add ? 'Add chunk' : 'Save', cls: 'btn-p', fn: function (sc) {
            if (!U.need(sc, '#ck-h', 'Title is required.') || !U.need(sc, '#ck-t', 'Content is required.')) return false;
            var dr = open(d), x = add ? Object.assign({}, c) : dr.chunks.filter(function (y) { return y.id === c.id; })[0];
            x.h = sc.querySelector('#ck-h').value.trim(); x.t = sc.querySelector('#ck-t').value.trim(); x.p = +sc.querySelector('#ck-p').value || 1; x.tok = toks(x.t);
            if (add) { var at = dr.chunks.map(function (y) { return y.id; }).indexOf(CSEL); dr.chunks.splice(at < 0 ? dr.chunks.length : at + 1, 0, x); CSEL = x.id; }
            change(d, add ? 'Added' : 'Edited', 'Chunk', x.id, add ? x.id + ' added,' : x.id);
          } }],
          mount: function (sc) { var t = sc.querySelector('#ck-t'); t.addEventListener('input', function () { sc.querySelector('[data-cktok]').textContent = toks(t.value || ' ') + ' tokens'; }); } });
      }
      function detailDlg(d, c) {
        var ents = D.NODES.filter(function (n) { return n.ch === c.id && n.doc === d.id; });
        U.modal({ drawer: true, title: c.id, sub: esc(c.h), body: '<dl class="dl" style="grid-template-columns:110px 1fr"><dt>Document</dt><dd>' + esc(d.name) + '</dd><dt>Page</dt><dd>' + c.p + '</dd><dt>Section</dt><dd>' + (art(c.h) || '—') + '</dd><dt>Tokens</dt><dd>' + c.tok + '</dd><dt>In search</dt><dd>' + (c.ex ? 'No, excluded' : 'Yes') + '</dd></dl>' +
          '<h3 class="sub" style="margin:18px 0 6px">Content</h3><p class="chk-full">' + esc(c.t) + '</p><h3 class="sub" style="margin:18px 0 6px">Entities in this chunk</h3><div class="row wrap" style="gap:6px">' + (ents.length ? ents.map(function (n) { return '<span class="pill"><span class="tdot ' + D.TYPES[n.type].k + '"></span>' + esc(n.n) + '</span>'; }).join('') : '<span class="sm faint">No entities extracted</span>') + '</div>',
          buttons: edit ? [{ label: 'Close' }, { label: c.ex ? 'Include in search' : 'Exclude from search', fn: function () { var x = open(d).chunks.filter(function (y) { return y.id === c.id; })[0]; x.ex = !x.ex; change(d, 'Edited', 'Chunk', c.id + (x.ex ? ' excluded from search' : ' included in search'), c.id); } }, { label: 'Edit', cls: 'btn-p', fn: function () { setTimeout(function () { chunkDlg(d, c); }); } }] : [{ label: 'Close' }] });
      }
      function changesDlg(d) {
        var lg = CDR[d.id] ? CDR[d.id].log : [];
        U.modal({ title: 'Changes in draft ' + d.ver.replace(' draft', ''), sub: esc(d.name), body: lg.length ? '<div class="list" style="border:1px solid var(--line);border-radius:10px">' + lg.map(function (x) { return '<div class="li" style="padding:9px 12px"><span class="pill ' + ({ Added: 'ok', Edited: 'info', Deleted: 'err', Reordered: '' }[x.act] || '') + '">' + x.act + '</span><span class="sm grow">' + x.obj + ' · ' + esc(x.target) + '</span><span class="xs faint">' + window.UPF(x.at) + '</span></div>'; }).join('') + '</div>' : '<p class="muted">This draft only changes document metadata. See the History tab of the document.</p>' });
      }
      function compareDlg(d) {
        var bs = blocks(d).filter(function (b) { return b.ed; });
        U.modal({ wide: true, title: 'Compare parse result', sub: 'Original parse on the left, your edits on the right.', body: bs.map(function (b) { return '<div class="cmp-r"><div class="xs faint" style="grid-column:1/-1"><b style="color:var(--fg)">' + esc(b.h) + '</b> · Page ' + b.p + '</div><div class="cmp-a">' + esc(b.base) + '</div><div class="cmp-b">' + esc(b.t) + '</div></div>'; }).join('') });
      }
      draw();
      root.addEventListener('input', function (e) {
        var id = e.target.id, d = cur(), pos = e.target.selectionStart;
        if (id === 'cc-q') { CQ = e.target.value; list(); return; }
        if (id === 'cc-pq') { CPQ = e.target.value; if (CT === 'parsed') main.querySelector('[data-pbox]').innerHTML = pblocks(d, blocks(d)); else segs(d); }
        if (id === 'cc-cq') { CHQ = e.target.value; cards(d); }
        if (id === 'cc-pq' || id === 'cc-cq') { var n = document.getElementById(id); n.focus(); n.setSelectionRange(pos, pos); }
      });
      root.addEventListener('click', function (e) {
        var b, d = cur();
        if ((b = e.target.closest('[data-cd]'))) { CDOC = b.getAttribute('data-cd'); CSEL = null; PEDIT = null; CV = { q: '', i: 0, z: 100, p: 1 }; draw(); return; }
        if ((b = e.target.closest('[data-ctb]'))) { CT = b.getAttribute('data-ctb'); PEDIT = null; frame(d); return; }
        if (e.target.closest('[data-cccmp]')) return compareDlg(d);
        if (e.target.closest('[data-ccchg]')) return changesDlg(d);
        if (e.target.closest('[data-cckc]')) { window.KCDOC(d.id); location.hash = 'kb-' + k.id + '-correction'; return; }
        if ((b = e.target.closest('[data-ccgo]'))) { CT = 'chunks'; frame(d); pick(b.getAttribute('data-ccgo')); return; }
        if ((b = e.target.closest('[data-pbedit]'))) { PEDIT = b.getAttribute('data-pbedit'); main.querySelector('[data-pbox]').innerHTML = pblocks(d, blocks(d)); main.querySelector('#pb-t').focus(); return; }
        if (e.target.closest('[data-pbcancel]')) { PEDIT = null; main.querySelector('[data-pbox]').innerHTML = pblocks(d, blocks(d)); return; }
        if ((b = e.target.closest('[data-pbsave]'))) {
          var bid = b.getAttribute('data-pbsave'), v = main.querySelector('#pb-t').value.trim(), base = D.CHUNKS.filter(function (x) { return x.id === bid; })[0];
          PEDIT = null; if (v === blocks(d).filter(function (x) { return x.id === bid; })[0].t) { main.querySelector('[data-pbox]').innerHTML = pblocks(d, blocks(d)); return; }
          var dr = open(d); if (v === base.t) delete dr.parse[bid]; else dr.parse[bid] = v;
          change(d, 'Edited', 'Parsed content', base.h, 'Parse result'); return;
        }
        if (e.target.closest('[data-ckadd]')) return chunkDlg(d, null);
        var all = chunksOf(d), byId = function (id) { return all.filter(function (x) { return x.id === id; })[0]; };
        if ((b = e.target.closest('[data-ckd]'))) return detailDlg(d, byId(b.getAttribute('data-ckd')));
        if ((b = e.target.closest('[data-cke]'))) return chunkDlg(d, byId(b.getAttribute('data-cke')));
        if ((b = e.target.closest('[data-ckx]'))) {
          var cid = b.getAttribute('data-ckx');
          U.confirm({ title: 'Delete ' + cid + '?', text: 'The chunk is removed from search when you publish this version. Its text stays in the parse result.', ok: 'Delete', danger: true, fn: function () { var dr = open(d); dr.chunks = dr.chunks.filter(function (x) { return x.id !== cid; }); if (CSEL === cid) CSEL = null; change(d, 'Deleted', 'Chunk', cid, cid + ' deleted,'); } });
          return;
        }
        if ((b = e.target.closest('[data-ps]'))) { pick(b.getAttribute('data-ps'), 'seg'); return; }
        if ((b = e.target.closest('[data-ck]'))) { pick(b.getAttribute('data-ck'), 'card'); return; }
        if (e.target.closest('[data-ccdis]')) {
          U.confirm({ title: 'Discard draft?', text: 'All unpublished changes to this document are discarded.', ok: 'Discard draft', danger: true, fn: function () { delete CDR[d.id]; d.draft = false; d.status = 'Published'; d.ver = d.ver.replace(' draft', '').replace(/\d+/, function (x) { return +x - 1; }); CSEL = null; U.toast('Draft discarded'); APP.refreshChrome(); draw(); } });
          return;
        }
        if (e.target.closest('[data-ccpub]')) {
          U.confirm({ title: 'Publish ' + d.ver.replace(' draft', '') + '?', text: 'Changed chunks are re-embedded and re-indexed. Search and APIs use this version after the next Knowledge Base publish.', ok: 'Publish version', fn: function () {
            if (CDR[d.id]) { CPUB[d.id] = CDR[d.id].chunks; PPUB[d.id] = CDR[d.id].parse; delete CDR[d.id]; }
            d.draft = false; d.status = 'Published'; d.ver = d.ver.replace(' draft', ''); d.chunks = d.chunks || chunksOf(d).length;
            D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Updated', obj: 'Document', target: d.name + ' ' + d.ver, v: 'Unpublished' });
            U.toast('Version ' + d.ver + ' published'); APP.refreshChrome(); draw(); } });
        }
      });
      /* drag to reorder chunks */
      var drag = null;
      root.addEventListener('dragstart', function (e) { var c = e.target.closest && e.target.closest('[data-ck]'); if (!c) return; drag = c.getAttribute('data-ck'); c.classList.add('is-drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag); });
      root.addEventListener('dragend', function () { drag = null; root.querySelectorAll('.chk').forEach(function (x) { x.classList.remove('is-drag', 'is-over'); }); });
      root.addEventListener('dragover', function (e) { var c = drag && e.target.closest('[data-ck]'); if (!c) return; e.preventDefault(); root.querySelectorAll('.chk.is-over').forEach(function (x) { if (x !== c) x.classList.remove('is-over'); }); if (c.getAttribute('data-ck') !== drag) c.classList.add('is-over'); });
      root.addEventListener('drop', function (e) {
        var c = drag && e.target.closest('[data-ck]'); if (!c) return; e.preventDefault();
        var to = c.getAttribute('data-ck'), from = drag, d = cur(); if (to === from) return;
        var dr = open(d), ids = dr.chunks.map(function (x) { return x.id; }), item = dr.chunks.splice(ids.indexOf(from), 1)[0];
        dr.chunks.splice(dr.chunks.map(function (x) { return x.id; }).indexOf(to) + (ids.indexOf(from) < ids.indexOf(to) ? 1 : 0), 0, item);
        CSEL = from; change(d, 'Reordered', 'Chunk', from + ' moved ' + (ids.indexOf(from) < ids.indexOf(to) ? 'after ' : 'before ') + to, 'New chunk order');
      });
    } };
  }

  /* =================== Quality › AI Issues =================== */
  var SEV = 'high', ISSEL = null, ITYPE = '';
  window.ISSEV = function (s) { SEV = s; ISSEL = null; ITYPE = ''; };
  function issues(r) {
    var k = r.kb, edit = L.canEdit(k), open = D.ISSUES.filter(function (x) { return !x.done; });
    var c = { high: 0, medium: 0, low: 0 }; open.forEach(function (x) { c[x.sev]++; });
    var types = {}; open.forEach(function (x) { types[x.type] = 1; });
    var h = L.head('AI Issues', 'Problems ECP found in documents and extracted knowledge, grouped by severity.', '<span class="muted sm">' + D.ISSUES.filter(function (x) { return x.done; }).length + ' resolved</span>') +
      '<div class="row wrap" style="gap:12px"><div class="tabs grow" role="tablist">' + [['high', 'High'], ['medium', 'Medium'], ['low', 'Low']].map(function (t) { return '<button type="button" role="tab" data-sev="' + t[0] + '" aria-selected="' + (SEV === t[0]) + '"><span class="sev ' + t[0] + '">' + t[1] + '</span> <span class="cnt-chip">' + c[t[0]] + '</span></button>'; }).join('') + '</div><select class="sel sel-sm" id="is-t" aria-label="Issue type"><option value="">All issue types</option>' + opts(Object.keys(types), ITYPE) + '</select></div>' +
      '<div class="split" data-ib></div>';
    return { html: h, mount: function (root) {
      var box = root.querySelector('[data-ib]');
      function draw() {
        var list = D.ISSUES.filter(function (x) { return !x.done && x.sev === SEV && (!ITYPE || x.type === ITYPE); });
        if (!list.some(function (x) { return x.id === ISSEL; })) ISSEL = list.length ? list[0].id : null;
        var s = D.ISSUES.filter(function (x) { return x.id === ISSEL; })[0], ch = s && D.CHUNKS.filter(function (x) { return x.id === s.ch; })[0];
        box.innerHTML = '<div class="panel" style="min-width:0"><div class="list">' + (list.length ? list.map(function (x) {
          return '<button type="button" class="li" data-is="' + x.id + '" style="align-items:flex-start;' + (x.id === ISSEL ? 'background:var(--hover)' : '') + '"><span class="sev ' + x.sev + '" style="margin-top:3px"></span><div class="grow"><div class="t">' + esc(x.t) + '</div><div class="xs faint trunc">' + x.type + ' · ' + esc(L.docName(x.doc)) + '</div></div><span class="mono faint">' + x.id + '</span></button>';
        }).join('') : '<div class="empty"><span class="ico-sq ok">' + I('check') + '</span><b>No open issues here</b><span class="sm">Nothing to review at this severity.</span></div>') + '</div></div>' +
          (s ? '<aside class="panel sticky"><div class="panel-h"><div class="grow"><div class="row"><span class="sev ' + s.sev + '">' + s.sev[0].toUpperCase() + s.sev.slice(1) + '</span><span class="xs faint">· ' + s.type + ' · ' + s.id + '</span></div><b style="display:block;margin-top:4px">' + esc(s.t) + '</b></div></div><div class="panel-b" style="display:flex;flex-direction:column;gap:14px">' +
            '<dl class="dl" style="grid-template-columns:90px 1fr"><dt>Document</dt><dd>' + esc(L.docName(s.doc)) + '</dd>' + (s.ch ? '<dt>Location</dt><dd class="mono">' + s.ch + '</dd>' : '') + '</dl>' +
            (ch ? '<blockquote style="margin:0;padding:10px 12px;background:var(--sunken);border-radius:8px" class="sm">' + esc(ch.t) + '</blockquote>' : '') +
            '<div><div class="xs faint" style="margin-bottom:3px">What is wrong</div><p class="sm">' + esc(s.d) + '</p></div><div><div class="xs faint" style="margin-bottom:3px">Suggested fix</div><p class="sm">' + esc(s.fix) + '</p></div>' +
            '<div class="row wrap" style="padding-top:12px;border-top:1px solid var(--line)"><a class="btn btn-sm" href="#kb-' + k.id + '-doc-' + s.doc + '">' + I('file') + 'Open source document</a>' + (edit ? '<a class="btn btn-sm" href="#kb-' + k.id + '-correction" data-toinst>' + I('edit') + 'Edit</a><span class="grow"></span><button type="button" class="btn btn-p btn-sm" data-resolve>' + I('check') + 'Resolve</button>' : '') + '</div></div></aside>' : '<div></div>');
      }
      draw();
      root.querySelector('#is-t').onchange = function (e) { ITYPE = e.target.value; draw(); };
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-sev]'))) { SEV = b.getAttribute('data-sev'); root.querySelectorAll('[data-sev]').forEach(function (x) { x.setAttribute('aria-selected', x === b); }); draw(); return; }
        if ((b = e.target.closest('[data-is]'))) { ISSEL = b.getAttribute('data-is'); draw(); return; }
        if (e.target.closest('[data-toinst]')) { window.KCMODE = 'inst'; return; }
        if (e.target.closest('[data-resolve]')) {
          var s = D.ISSUES.filter(function (x) { return x.id === ISSEL; })[0];
          U.modal({ title: 'Resolve ' + s.id, sub: esc(s.t), body: '<div class="form"><label class="fld">Resolution<select class="sel" id="rs-a"><option>Fixed</option><option>Not an issue</option><option>Will fix later</option></select></label><label class="fld">Note<span class="hint">Optional, visible in the change log</span><textarea class="ta" id="rs-n"></textarea></label></div>',
            buttons: [{ label: 'Cancel' }, { label: 'Resolve', cls: 'btn-p', fn: function (sc) { s.done = sc.querySelector('#rs-a').value; log('Resolved', 'AI Issue', s.id + ' · ' + s.t); U.toast(s.id + ' resolved'); APP.rerender(); } }] });
        }
      });
    } };
  }

  /* =================== Explorer (API Playground with the published graph focused on the result) =================== */
  var PGF = { ctx: true, off: {} };
  var API = 'generate', PQ = {}, PK = 5, PHOP = 2, PGRAPH = true, PRES = {}, PTAB = 'response';
  var STOP = ['la', 'gi', 'nao', 'bao', 'nhieu', 'cho', 'cua', 'do', 'cap', 'co', 'khong', 'va', 'voi', 'nhu', 'duoc', 'trong', 've', 'mot', 'cac', 'nhung', 'ai', 'tu', 'khi'];
  function keys(q) { return norm(q).split(/[^a-z0-9%]+/).filter(function (w) { return w.length > 1 && STOP.indexOf(w) === -1; }); }
  function score(text, ks) { var t = norm(text); return ks.filter(function (w) { return t.indexOf(w) !== -1; }).length / Math.max(1, ks.length); }
  function matchNode(q) { var ks = keys(q), best = null, bs = 0; D.NODES.forEach(function (n) { var s = score(n.n, ks); if (s > bs) { bs = s; best = n; } }); return bs >= (ks.length <= 3 ? 0.99 : 0.6) || bs >= 0.5 && ks.length > 1 ? best : null; }
  function run(api, q) {
    var ks = keys(q), t0 = 8 + q.length % 7, steps = [], res = { api: api, q: q, cites: [] };
    if (!ks.length) return { api: api, q: q, empty: 'Enter a question or a concept to search for.', steps: [] };
    if (api === 'generate' || api === 'hybrid') {
      var hits = D.CHUNKS.map(function (c) { return { c: c, s: score(c.h + ' ' + c.t, ks) }; }).filter(function (x) { return x.s > 0 && !x.c.ex; }).sort(function (a, b) { return b.s - a.s; }).slice(0, PK);
      steps.push(['Understand the question', 'Keywords: ' + ks.join(', '), t0], ['Hybrid search', 'Keyword + vector search over ' + U.num(2840) + ' chunks found ' + hits.length + ' candidates', 84], ['Rerank', 'Kept the top ' + Math.min(PK, hits.length) + ' passages', 41]);
      if (!hits.length) return { api: api, q: q, empty: 'No passages match this question in the published documents.', steps: steps };
      res.cites = hits.map(function (h, i) { return { n: i + 1, c: h.c, s: Math.round((0.55 + h.s * 0.4) * 100) / 100 }; });
      if (api === 'hybrid') { res.chunks = res.cites; }
      else {
        var ents = D.NODES.filter(function (n) { return hits.some(function (h) { return h.c.id === n.ch; }); });
        if (PGRAPH) steps.push(['Knowledge Graph context', ents.length + ' related entities: ' + ents.slice(0, 3).map(function (n) { return n.n; }).join(', '), 33]);
        var top = res.cites.slice(0, 2);
        res.answer = top.map(function (c) { return esc(c.c.t.split('. ').slice(0, 2).join('. ').replace(/\.$/, '')) + '.<sup>[' + c.n + ']</sup>'; }).join(' ');
        res.cites = top;
        steps.push(['Generate answer', 'Answer written from ' + top.length + ' passages', 910], ['Attach citations', top.length + ' citations linked to their source', 6]);
      }
    } else {
      var n = matchNode(q);
      steps.push(['Understand the input', 'Concept: “' + q + '”', t0], ['Match entity', n ? 'Found “' + n.n + '” (' + tlabel(n) + ')' : 'No entity matched', 22]);
      if (api === 'rel') {
        var es = D.EDGES.filter(function (e) { return score(e.r + ' ' + node(e.s).n + ' ' + node(e.o).n, ks) >= 0.5; });
        steps.push(['Find relationships', es.length + ' relationships match', 37], ['Collect evidence', 'Supporting sentence for each relationship', 18]);
        if (!es.length) return { api: api, q: q, empty: 'No relationships match. Try a relationship type such as “phê duyệt” or an entity name.', steps: steps };
        res.rels = es; res.cites = es.map(function (e, i) { return { n: i + 1, c: D.CHUNKS.filter(function (c) { return c.id === e.ch; })[0], s: e.conf }; }).filter(function (x) { return x.c; });
      } else {
        if (!n) return { api: api, q: q, empty: 'No concept in this Knowledge Base matches “' + q + '”. Try the full name, e.g. “Hội đồng tín dụng Hội sở”.', steps: steps };
        res.node = n; var ed = D.EDGES.filter(function (e) { return e.s === n.id || e.o === n.id; });
        if (api === 'explore') {
          var ids = {}; ids[n.id] = 0; ed.forEach(function (e) { ids[e.s === n.id ? e.o : e.s] = 1; });
          if (PHOP > 1) D.EDGES.forEach(function (e) { if (ids[e.s] === 1 && ids[e.o] == null) ids[e.o] = 2; if (ids[e.o] === 1 && ids[e.s] == null) ids[e.s] = 2; });
          res.hops = ids; steps.push(['Traverse graph', Object.keys(ids).length - 1 + ' concepts within ' + PHOP + ' hop' + (PHOP > 1 ? 's' : ''), 46]);
        } else { res.edges = ed; steps.push(['Load properties and relationships', ed.length + ' relationships', 19]); }
        var c0 = D.CHUNKS.filter(function (c) { return c.id === n.ch; })[0]; if (c0) res.cites = [{ n: 1, c: c0, s: 1 }];
      }
    }
    res.steps = steps; return res;
  }
  function payload(k, api, q) {
    var p = api === 'generate' ? { question: q, top_k: PK, use_graph: PGRAPH } : api === 'hybrid' ? { query: q, top_k: PK } : api === 'explore' ? { concept: q, hops: PHOP } : api === 'rel' ? { query: q } : { name: q };
    return p;
  }
  function respJson(r) {
    if (r.empty) return { results: [], message: r.empty };
    if (r.answer) return { answer: r.answer.replace(/<[^>]+>/g, ''), citations: r.cites.map(function (c) { return { id: c.n, chunk_id: c.c.id, document_id: 'd1', page: c.c.p }; }) };
    if (r.chunks) return { results: r.chunks.map(function (c) { return { chunk_id: c.c.id, score: c.s, heading: c.c.h, page: c.c.p }; }) };
    if (r.rels) return { relationships: r.rels.map(function (e) { return { subject: node(e.s).n, type: e.r, object: node(e.o).n, confidence: e.conf, evidence: e.ch }; }) };
    if (r.hops) return { root: r.node.n, related: Object.keys(r.hops).filter(function (id) { return r.hops[id]; }).map(function (id) { return { name: node(id).n, hops: r.hops[id] }; }) };
    return { entity: { id: r.node.id, name: r.node.n, type: tlabel(r.node), relationships: r.edges.length, source: { document_id: r.node.doc, chunk_id: r.node.ch } } };
  }
  function playground(r) {
    var k = r.kb, groups = {};
    Object.keys(D.APIS).forEach(function (id) { var a = D.APIS[id]; (groups[a.g] = groups[a.g] || []).push(id); });
    var h = L.head('Explorer', 'Try the Knowledge Base APIs on the published version. Run an API to see its answer and the part of the published graph it used.') +
      '<div class="split l"><nav class="panel api-list" style="padding:6px" aria-label="APIs">' + Object.keys(groups).map(function (g) { return '<div class="h">' + esc(g) + '</div>' + groups[g].map(function (id) { return '<button type="button" data-api="' + id + '" aria-pressed="' + (API === id) + '"><b>' + D.APIS[id].n + '</b><span>' + D.APIS[id].path.split(' ')[0] + ' /' + D.APIS[id].path.split('/').pop() + '</span></button>'; }).join(''); }).join('') + '</nav><div data-pgx style="display:flex;flex-direction:column;gap:16px;min-width:0"></div></div>';
    return { html: h, mount: function (root) {
      var box = root.querySelector("[data-pgx]");
      function draw() {
        var a = D.APIS[API], q = PQ[API] != null ? PQ[API] : a.ph, res = PRES[API];
        var params = API === 'generate' ? '<label class="fld" style="flex-direction:row;align-items:center;gap:8px">Top K<select class="sel sel-sm" id="pp-k">' + opts(['3', '5', '8'], String(PK)) + '</select></label><span class="row sm" style="gap:8px">Use Knowledge Graph<button type="button" class="switch" role="switch" id="pp-g" aria-checked="' + PGRAPH + '" aria-label="Use Knowledge Graph context"></button></span>' :
          API === 'hybrid' ? '<label class="fld" style="flex-direction:row;align-items:center;gap:8px">Top K<select class="sel sel-sm" id="pp-k">' + opts(['3', '5', '8'], String(PK)) + '</select></label>' :
          API === 'explore' ? '<label class="fld" style="flex-direction:row;align-items:center;gap:8px">Depth<select class="sel sel-sm" id="pp-h">' + opts([['1', '1 hop'], ['2', '2 hops']], String(PHOP)) + '</select></label>' : '';
        box.innerHTML = '<section class="panel"><div class="panel-h"><div class="grow"><h2 class="sec">' + a.n + '</h2><div class="mono faint" style="margin-top:2px">' + a.path.replace('{kb}', k.id) + '</div></div><button type="button" class="btn btn-sm" data-curl>' + I('copy') + 'Copy cURL</button></div><div class="panel-b form"><p class="sm muted">' + a.d + '</p>' +
          '<label class="fld">' + (API === 'generate' || API === 'hybrid' ? 'Question or keywords' : 'Concept') + '<' + (API === 'generate' ? 'textarea class="ta" style="min-height:60px"' : 'input class="inp"') + ' id="pp-q" placeholder="' + esc(a.ph) + '"' + (API === 'generate' ? '>' + esc(q) + '</textarea>' : ' value="' + esc(q) + '">') + '</label>' +
          '<div class="row wrap" style="gap:16px">' + params + '<span class="grow"></span><button type="button" class="btn btn-p" data-run>' + I('play') + 'Run</button></div></div></section>' + (res ? result(res, k) : '<div class="panel empty sm"><b>Run the API to see its response</b><span>Processing steps, citations and the raw request and response appear here.</span></div>');
      }
      function result(res, k) {
        var tabs = [['response', 'Response'], ['steps', 'Steps'], ['citations', 'Citations' + (res.cites.length ? ' <span class="cnt-chip">' + res.cites.length + '</span>' : '')], ['raw', 'JSON']], b = '';
        if (PTAB === 'response') {
          if (res.empty) b = '<div class="empty"><b>No results</b><span class="sm">' + esc(res.empty) + '</span></div>';
          else if (res.answer) b = '<p class="answer">' + res.answer + '</p><p class="xs faint" style="margin-top:10px">Generated from published version ' + k.ver + ' · ' + res.cites.length + ' sources</p>';
          else if (res.chunks) b = res.chunks.map(function (c) { return '<div class="cite"><span class="n">' + c.n + '</span><div><div class="row"><span class="mono">' + c.c.id + '</span><span class="sm muted grow trunc">' + esc(c.c.h) + '</span><span class="pill">score ' + c.s.toFixed(2) + '</span></div><p class="sm" style="margin-top:4px">' + esc(c.c.t) + '</p></div></div>'; }).join('');
          else if (res.rels) b = res.rels.map(function (e, i) { return '<div class="cite"><span class="n">' + (i + 1) + '</span><div><div><b style="font-weight:500">' + esc(node(e.s).n) + '</b> <span class="pill acc">' + esc(e.r) + '</span> <b style="font-weight:500">' + esc(node(e.o).n) + '</b></div><p class="sm muted" style="margin-top:4px">“' + esc((D.CHUNKS.filter(function (c) { return c.id === e.ch; })[0] || {}).t || '') + '”</p></div></div>'; }).join('');
          else if (res.hops) {
            var ns = Object.keys(res.hops).map(function (id) { var n = node(id); return { id: id, n: n.n, k: res.hops[id] === 0 ? 'k1' : res.hops[id] === 1 ? 'k2' : 'k5', x: n.x, y: n.y }; });
            var g = U.graph({ nodes: ns, edges: D.EDGES.filter(function (e) { return res.hops[e.s] != null && res.hops[e.o] != null; }), w: 920, h: 440 });
            b = g.html + '<div class="glegend" style="margin-top:8px"><span><i style="border-color:var(--accent)"></i>Starting concept</span><span><i style="border-color:var(--info)"></i>1 hop</span><span><i style="border-color:var(--fg-3)"></i>2 hops</span></div>';
          } else {
            var n = res.node, tp = D.ONT.ents.filter(function (t) { return t.n === tlabel(n); })[0];
            b = '<div class="row" style="gap:12px;margin-bottom:12px"><span class="ico-sq acc" style="width:36px;height:36px">' + I('graph') + '</span><div><b style="font-size:15px">' + esc(n.n) + '</b><div class="xs faint">' + tlabel(n) + ' · ' + n.id + '</div></div></div><dl class="dl"><dt>Source</dt><dd>' + esc(L.docName(n.doc)) + ' · <span class="mono">' + n.ch + '</span></dd>' + (tp ? '<dt>Properties</dt><dd>' + tp.props.map(function (p) { return esc(p[0]); }).join(', ') + '</dd>' : '') + '</dl><h3 class="sub" style="margin:14px 0 4px">Relationships</h3>' + res.edges.map(function (e) { var o = node(e.s === n.id ? e.o : e.s); return '<div class="sm" style="padding:7px 0;border-top:1px solid var(--line)">' + (e.s === n.id ? '→ <span class="pill acc">' + esc(e.r) + '</span> ' + esc(o.n) : '← ' + esc(o.n) + ' <span class="pill acc">' + esc(e.r) + '</span>') + '</div>'; }).join('');
          }
        }
        if (PTAB === 'steps') b = '<ol class="steps">' + res.steps.map(function (s) { return '<li><span class="dot">' + I('check') + '</span><div><b style="font-weight:500">' + esc(s[0]) + '</b><div class="sm muted">' + esc(s[1]) + '</div></div><span class="xs faint num">' + s[2] + ' ms</span></li>'; }).join('') + '</ol><p class="xs faint" style="margin-top:8px">Total ' + res.steps.reduce(function (a, s) { return a + s[2]; }, 0) + ' ms</p>';
        if (PTAB === 'citations') b = res.cites.length ? res.cites.map(function (c) { return '<div class="cite"><span class="n">' + c.n + '</span><div><div class="row"><b class="sm" style="font-weight:500">' + esc(L.docName('d1')) + '</b><span class="xs faint">· ' + esc(c.c.h) + ' · page ' + c.c.p + '</span><span class="grow"></span><a class="btn btn-g btn-sm" href="#kb-' + k.id + '-doc-d1">Open</a></div><p class="sm muted" style="margin-top:2px">' + esc(c.c.t) + '</p></div></div>'; }).join('') : '<div class="empty sm">No citations for this response.</div>';
        if (PTAB === 'raw') b = '<div class="grid-2"><div><div class="xs faint" style="margin-bottom:6px">Request</div><pre class="code">' + esc(D.APIS[res.api].path.replace('{kb}', k.id) + '\n' + JSON.stringify(payload(k, res.api, res.q), null, 2)) + '</pre></div><div><div class="xs faint" style="margin-bottom:6px">Response · 200 OK</div><pre class="code">' + esc(JSON.stringify(respJson(res), null, 2)) + '</pre></div></div>';
        var out = '<section class="panel" style="min-width:0"><div class="tabs" role="tablist" style="padding:0 18px">' + tabs.map(function (t) { return '<button type="button" role="tab" data-pt="' + t[0] + '" aria-selected="' + (PTAB === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div><div class="panel-b">' + b + '</div></section>';
        var fg = res.empty || res.hops ? null : focusGraph(res);
        return fg ? '<div class="pg-res">' + out + fg + '</div>' : out;
      }
      /* the published graph around the nodes the answer or retrieval used, zoomed to them */
      function focusGraph(res) {
        var f = {};
        if (res.rels) res.rels.forEach(function (e) { f[e.s] = f[e.o] = 1; });
        else if (res.node) { f[res.node.id] = 1; }
        else (res.cites || []).forEach(function (c) { D.NODES.forEach(function (n) { if (c.c && n.ch === c.c.id) f[n.id] = 1; }); });
        var fids = Object.keys(f); if (!fids.length) return '<section class="panel pg-graph" data-pgg><div class="panel-h"><h2 class="sec grow">Published graph</h2></div><div class="empty sm"><b>No graph nodes for this result</b><span>The passages used have no extracted entities.</span></div></section>';
        var ctx = {}; D.EDGES.forEach(function (e) { if (f[e.s] && !f[e.o]) ctx[e.o] = 1; if (f[e.o] && !f[e.s]) ctx[e.s] = 1; });
        var all = fids.concat(Object.keys(ctx)).map(node).filter(Boolean), cnt = {};
        all.forEach(function (n) { if (PGF.ctx || f[n.id]) cnt[n.type] = (cnt[n.type] || 0) + 1; });
        var ns0 = all.filter(function (n) { return (PGF.ctx || f[n.id]) && !PGF.off[n.type]; }), ids = ns0.map(function (n) { return n.id; });
        var hd = '<div class="panel-h pg-gh"><div class="grow"><h2 class="sec">Published graph</h2><div class="xs faint">' + k.ver + ' · ' + fids.length + ' node' + (fids.length > 1 ? 's' : '') + ' used by this ' + (res.answer ? 'answer' : 'result') + '</div></div>' +
          '<div class="seg seg-sm" role="group" aria-label="Nodes shown"><button type="button" data-pgf="0" aria-pressed="' + !PGF.ctx + '">Result only</button><button type="button" data-pgf="1" aria-pressed="' + PGF.ctx + '">With context</button></div></div>';
        var chips = '<div class="pg-leg"><span class="xs faint">Entity types</span>' + Object.keys(D.TYPES).filter(function (t) { return cnt[t]; }).map(function (t) { return '<button type="button" class="gchip" data-pgt="' + t + '" aria-pressed="' + !PGF.off[t] + '" title="' + (PGF.off[t] ? 'Show ' : 'Hide ') + esc(D.TYPES[t].label) + '"><span class="tdot ' + D.TYPES[t].k + '"></span>' + esc(D.TYPES[t].label) + '<span class="xs faint">' + cnt[t] + '</span></button>'; }).join('') +
          '</div><div class="pg-leg2 xs muted"><span><i class="lg-hit"></i>Used by the result</span>' + (PGF.ctx ? '<span><i class="lg-ctx"></i>Connected context</span>' : '') + '<span><i class="lg-edge"></i>Relationship</span></div>';
        if (!ns0.length) return '<section class="panel pg-graph" data-pgg>' + hd + '<div class="panel-b"><div class="empty sm"><b>All entity types are hidden</b><button type="button" class="btn btn-sm" data-pgall>Show all types</button></div>' + chips + '</div></section>';
        var S = 0.6, xs = ns0.map(function (n) { return n.x * S; }), ys = ns0.map(function (n) { return n.y * S; });
        var x0 = Math.min.apply(null, xs) - 90, y0 = Math.min.apply(null, ys) - 30;
        var w = Math.max(380, Math.max.apply(null, xs) - x0 + 90), hh = Math.max(260, Math.max.apply(null, ys) - y0 + 50);
        var ns = ns0.map(function (n) { return { id: n.id, n: n.n, k: D.TYPES[n.type].k + (f[n.id] ? ' is-hit' : ' is-ctx'), x: n.x * S - x0, y: n.y * S - y0, r: f[n.id] ? 11 : 8 }; });
        var es = D.EDGES.filter(function (e) { return ids.indexOf(e.s) !== -1 && ids.indexOf(e.o) !== -1 && (f[e.s] || f[e.o]); }).map(function (e) { return { id: e.id, s: e.s, o: e.o, r: f[e.s] && f[e.o] ? e.r : '' }; });
        var g = U.graph({ nodes: ns, edges: es, w: w, h: hh });
        return '<section class="panel pg-graph" data-pgg>' + hd + '<div class="panel-b">' + g.html + chips + '</div></section>';
      }
      draw();
      function regraph() { var el = root.querySelector('[data-pgg]'); if (el && PRES[API]) el.outerHTML = focusGraph(PRES[API]); }
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-pgf]'))) { PGF.ctx = b.getAttribute('data-pgf') === '1'; regraph(); return; }
        if ((b = e.target.closest('[data-pgt]'))) { var t = b.getAttribute('data-pgt'); PGF.off[t] = !PGF.off[t]; regraph(); return; }
        if (e.target.closest('[data-pgall]')) { PGF.off = {}; regraph(); return; }
        if ((b = e.target.closest('[data-api]'))) { var qi = box.querySelector('#pp-q'); if (qi) PQ[API] = qi.value; API = b.getAttribute('data-api'); PTAB = 'response'; root.querySelectorAll('[data-api]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); draw(); return; }
        if ((b = e.target.closest('[data-pt]'))) { PTAB = b.getAttribute('data-pt'); var qv = box.querySelector('#pp-q').value; draw(); box.querySelector('#pp-q').value = qv; return; }
        if (e.target.closest('#pp-g')) { PGRAPH = !PGRAPH; e.target.closest('#pp-g').setAttribute('aria-checked', PGRAPH); return; }
        if (e.target.closest('[data-run]')) { var q = box.querySelector('#pp-q').value.trim(); PQ[API] = q; var rb = e.target.closest('[data-run]'); rb.disabled = true; rb.innerHTML = I('refresh') + 'Running…'; setTimeout(function () { PRES[API] = run(API, q); PTAB = 'response'; draw(); }, 450); return; }
        if (e.target.closest('[data-curl]')) { var q2 = box.querySelector('#pp-q').value.trim(), a = D.APIS[API]; COPY('curl -X ' + a.path.split(' ')[0] + ' "https://ecp.msb.com.vn/api' + a.path.split(' ')[1].replace('{kb}', k.id) + '" \\\n  -H "Authorization: Bearer $ECP_TOKEN" -H "Content-Type: application/json" \\\n  -d \'' + JSON.stringify(payload(k, API, q2)) + '\'', 'cURL copied'); }
      });
      root.addEventListener('change', function (e) { if (e.target.id === 'pp-k') PK = +e.target.value; if (e.target.id === 'pp-h') PHOP = +e.target.value; });
      root.addEventListener('keydown', function (e) { if (e.target.id === 'pp-q' && e.key === 'Enter' && (e.ctrlKey || e.metaKey || e.target.tagName === 'INPUT')) { e.preventDefault(); box.querySelector('[data-run]').click(); } });
    } };
  }

  /* =================== Evaluation =================== */
  var DS = [{ id: 'core', n: 'Credit regulations · core set' }, { id: 'sme', n: 'SME lending FAQ' }], CURDS = 'core', DQ = '', SUG = [];
  var RUNS = [{ id: 'RUN-14', n: 'After v2.3', at: D.ago(4300), f: 1 }, { id: 'RUN-13', n: 'Baseline v2.2', at: D.ago(39500), f: 0.9 }], CURRUN = 'RUN-14';
  var CRIT = {}; D.CRIT.forEach(function (c) { CRIT[c.id] = { on: c.id !== 'mrr', th: c.g === 'Retrieval' ? 0.6 : 0.7 }; });
  function apiN(id) { return D.APIS[id].n; }
  function evalHead(title, p, extra) { return L.head(title, p, extra + '<button type="button" class="btn btn-p" data-evrun>' + I('play') + 'Run evaluation</button>'); }
  function runEval(k) {
    var sc = U.modal({ title: 'Running evaluation', body: '<p class="sm muted" style="margin-bottom:10px">' + DS.filter(function (d) { return d.id === CURDS; })[0].n + ' · ' + D.QS.length + ' questions on version ' + k.ver + '</p><div class="bar info" style="height:8px"><i data-evp style="width:0"></i></div><p class="xs faint" data-evt style="margin-top:6px">Starting…</p>', buttons: [] });
    var p = 0, t = setInterval(function () {
      p += 10; var bar = sc.el.querySelector('[data-evp]'); if (!bar) return clearInterval(t);
      bar.style.width = p + '%'; sc.el.querySelector('[data-evt]').textContent = 'Question ' + Math.min(D.QS.length, Math.ceil(p / 10)) + ' of ' + D.QS.length;
      if (p >= 100) { clearInterval(t); var id = 'RUN-' + (15 + RUNS.length - 2); RUNS.unshift({ id: id, n: 'Manual run', at: D.NOW.toISOString(), f: 1.02 }); CURRUN = id; sc.close(); D.ACT.unshift({ at: D.NOW.toISOString(), kb: k.id, by: D.ME, type: 'Evaluation', t: 'Ran evaluation ' + id }); U.toast(id + ' finished'); location.hash = 'kb-' + k.id + '-results'; APP.rerender(); }
    }, 220);
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-evrun]')) { var m = /^#kb-([a-z0-9]+)/.exec(location.hash); runEval(APP.kb(m[1])); } });

  function dataset(r) {
    var k = r.kb;
    var h = evalHead('Dataset & Test Cases', 'Questions used to test the Knowledge Base, grouped by the API they exercise.', '<button type="button" class="btn" data-dsnew>' + I('plus') + 'Create dataset</button>') +
      '<div class="toolbar"><select class="sel" id="ds-s" aria-label="Dataset">' + opts(DS.map(function (d) { return [d.id, d.n]; }), CURDS) + '</select><label class="search"><span class="sr">Search questions</span>' + I('search') + '<input class="inp" id="ds-q" placeholder="Search questions" value="' + esc(DQ) + '"></label><span class="grow"></span><button type="button" class="btn" data-sug>' + I('spark') + 'Suggest from documents</button><button type="button" class="btn" data-qadd>' + I('plus') + 'Add question</button></div><div class="panel" data-dst></div>';
    return { html: h, mount: function (root) {
      function list() { return CURDS === 'core' ? D.QS : D.QS.filter(function (q) { return q.ds === CURDS; }); }
      function draw() {
        var q = norm(DQ), qs = list().filter(function (x) { return !q || norm(x.q + x.exp).indexOf(q) !== -1; }), rows = '';
        if (SUG.length) rows += '<tr class="grp"><td colspan="5">' + I('spark') + ' Suggested from documents · review before adding</td></tr>' + SUG.map(function (s, i) { return '<tr><td><span class="pill acc">New</span></td><td>' + esc(s.q) + '</td><td class="muted sm">' + esc(s.exp) + '</td><td class="sm muted">' + apiN(s.api) + ' · ' + s.src + '</td><td class="act"><button type="button" class="btn btn-sm" data-sacc="' + i + '">Add</button> <button type="button" class="btn btn-g btn-sm" data-sdis="' + i + '">Dismiss</button></td></tr>'; }).join('');
        Object.keys(D.APIS).forEach(function (a) {
          var g = qs.filter(function (x) { return x.api === a; }); if (!g.length) return;
          rows += '<tr class="grp"><td colspan="5">' + apiN(a) + ' · ' + g.length + '</td></tr>' + g.map(function (x) { return '<tr><td class="mono faint" style="width:70px">' + x.id + '</td><td style="min-width:240px">' + esc(x.q) + '</td><td class="muted sm" style="min-width:220px">' + esc(x.exp) + '</td><td class="sm muted" style="white-space:nowrap">' + x.src + '</td><td class="act"><button type="button" class="btn btn-g btn-i btn-sm" data-qm="' + x.id + '" aria-label="Question actions">' + I('more') + '</button></td></tr>'; }).join('');
        });
        root.querySelector('[data-dst]').innerHTML = rows ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ID</th><th>Question</th><th>Expected answer</th><th>Expected source</th><th><span class="sr">Actions</span></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="empty"><b>No questions in this dataset</b><span class="sm">Add questions or let ECP suggest some from your documents.</span></div>';
      }
      draw();
      root.querySelector('#ds-s').onchange = function (e) { CURDS = e.target.value; draw(); };
      root.querySelector('#ds-q').addEventListener('input', function (e) { DQ = e.target.value; draw(); });
      root.addEventListener('click', function (e) {
        var b;
        if (e.target.closest('[data-sug]')) { SUG = [{ q: 'Khoản vay đến 50 tỷ đồng do ai phê duyệt?', exp: 'Giám đốc Vùng.', src: 'd1 · CH-006', api: 'generate' }, { q: 'Hội đồng tín dụng họp bao nhiêu lần mỗi tháng?', exp: 'Tối thiểu hai lần.', src: 'd3 · CH-007', api: 'generate' }, { q: 'Giám đốc Vùng', exp: 'Cấp phê duyệt · đến 50 tỷ đồng.', src: 'd1 · CH-006', api: 'entity' }]; U.toast('3 questions suggested'); draw(); return; }
        if ((b = e.target.closest('[data-sacc]'))) { var s = SUG.splice(+b.getAttribute('data-sacc'), 1)[0]; s.id = 'Q-' + (D.QS.length + 1 < 10 ? '0' : '') + (D.QS.length + 1); s.m = {}; s.ds = CURDS; D.QS.push(s); U.toast('Question added'); draw(); return; }
        if ((b = e.target.closest('[data-sdis]'))) { SUG.splice(+b.getAttribute('data-sdis'), 1); draw(); return; }
        if (e.target.closest('[data-qadd]')) return qDlg(null, draw);
        if (e.target.closest('[data-dsnew]')) {
          U.modal({ title: 'Create dataset', body: '<div class="form"><label class="fld">Name<input class="inp" id="dn-n" placeholder="e.g. Approval levels"></label><label class="fld">Start from<select class="sel" id="dn-f"><option value="empty">Empty dataset</option><option value="golden">Copy the Golden Set</option><option value="suggest">Suggestions from documents</option></select></label></div>',
            buttons: [{ label: 'Cancel' }, { label: 'Create', cls: 'btn-p', fn: function (sc) { if (!U.need(sc, '#dn-n', 'Name the dataset.')) return false; var id = 'ds' + Date.now() % 10000; DS.push({ id: id, n: sc.querySelector('#dn-n').value.trim() }); CURDS = id; if (sc.querySelector('#dn-f').value === 'golden') D.GOLDEN.forEach(function (g, i) { D.QS.push({ id: 'Q-' + (11 + i), api: 'generate', q: g.q, exp: g.a, src: g.src, m: {}, ds: id }); }); U.toast('Dataset created'); APP.rerender(); } }] });
          return;
        }
        if ((b = e.target.closest('[data-qm]'))) {
          var id = b.getAttribute('data-qm');
          U.menu(b, [{ label: 'Edit', icon: 'edit', fn: function () { qDlg(id, draw); } }, { label: 'Try in API Playground', icon: 'play', fn: function () { var x = D.QS.filter(function (y) { return y.id === id; })[0]; API = x.api; PQ[API] = x.q; location.hash = 'kb-' + k.id + '-playground'; } }, '-', { label: 'Delete', icon: 'trash', danger: true, fn: function () { D.QS.splice(D.QS.indexOf(D.QS.filter(function (y) { return y.id === id; })[0]), 1); U.toast('Question deleted'); draw(); } }]);
        }
      });
    } };
  }
  function qDlg(id, redraw) {
    var x = id ? D.QS.filter(function (y) { return y.id === id; })[0] : { api: 'generate', q: '', exp: '', src: '' };
    U.modal({ title: id ? 'Edit question' : 'Add question', body: '<div class="form"><label class="fld">API<select class="sel" id="qq-a">' + opts(Object.keys(D.APIS).map(function (a) { return [a, apiN(a)]; }), x.api) + '</select></label><label class="fld">Question<textarea class="ta" id="qq-q">' + esc(x.q) + '</textarea></label><label class="fld">Expected answer<textarea class="ta" id="qq-e">' + esc(x.exp) + '</textarea></label><label class="fld">Expected source<span class="hint">Document and chunk, e.g. d1 · CH-003</span><input class="inp" id="qq-s" value="' + esc(x.src) + '"></label></div>',
      buttons: [{ label: 'Cancel' }, { label: id ? 'Save' : 'Add question', cls: 'btn-p', fn: function (sc) {
        if (!U.need(sc, '#qq-q', 'Write the question.')) return false;
        if (!id) { x.id = 'Q-' + (D.QS.length + 1 < 10 ? '0' : '') + (D.QS.length + 1); x.m = {}; x.ds = CURDS; D.QS.push(x); }
        x.api = sc.querySelector('#qq-a').value; x.q = sc.querySelector('#qq-q').value.trim(); x.exp = sc.querySelector('#qq-e').value.trim(); x.src = sc.querySelector('#qq-s').value.trim();
        U.toast(id ? 'Question saved' : 'Question added'); redraw();
      } }] });
  }

  var GQ = '', GTAG = '';
  function golden(r) {
    var tags = {}; D.GOLDEN.forEach(function (g) { tags[g.tag] = 1; });
    var h = evalHead('Golden Set', 'Reference questions with their approved answers. Use them to keep evaluations consistent across versions.', '<button type="button" class="btn" data-gadd>' + I('plus') + 'Add test case</button>') +
      '<div class="toolbar"><label class="search"><span class="sr">Search</span>' + I('search') + '<input class="inp" id="gs-q" placeholder="Search test cases" value="' + esc(GQ) + '"></label><select class="sel" id="gs-t" aria-label="Topic"><option value="">All topics</option>' + opts(Object.keys(tags), GTAG) + '</select></div><div class="panel" data-gst></div>';
    return { html: h, mount: function (root) {
      function draw() {
        var q = norm(GQ), list = D.GOLDEN.filter(function (g) { return (!q || norm(g.q + g.a).indexOf(q) !== -1) && (!GTAG || g.tag === GTAG); });
        root.querySelector('[data-gst]').innerHTML = list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ID</th><th>Question</th><th>Approved answer</th><th>Source</th><th>Topic</th><th>Updated</th><th><span class="sr">Actions</span></th></tr></thead><tbody>' + list.map(function (g) { return '<tr class="click" data-ge="' + g.id + '"><td class="mono faint">' + g.id + '</td><td style="min-width:220px">' + esc(g.q) + '</td><td class="muted sm" style="min-width:220px">' + esc(g.a) + '</td><td class="sm muted" style="white-space:nowrap">' + esc(g.src) + '</td><td><span class="tag">' + esc(g.tag) + '</span></td><td class="muted sm" style="white-space:nowrap">' + U.rel(g.upd) + '</td><td class="act"><button type="button" class="btn btn-g btn-i btn-sm" data-gm="' + g.id + '" aria-label="Actions">' + I('more') + '</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty"><b>No test cases match</b></div>';
      }
      draw();
      root.querySelector('#gs-q').addEventListener('input', function (e) { GQ = e.target.value; draw(); });
      root.querySelector('#gs-t').onchange = function (e) { GTAG = e.target.value; draw(); };
      root.addEventListener('click', function (e) {
        var b;
        if (e.target.closest('[data-gadd]')) return gDlg(null, draw);
        if ((b = e.target.closest('[data-gm]'))) { e.stopPropagation(); var id = b.getAttribute('data-gm'); U.menu(b, [{ label: 'Edit', icon: 'edit', fn: function () { gDlg(id, draw); } }, '-', { label: 'Delete', icon: 'trash', danger: true, fn: function () { D.GOLDEN.splice(D.GOLDEN.indexOf(D.GOLDEN.filter(function (g) { return g.id === id; })[0]), 1); U.toast('Test case deleted'); draw(); } }]); return; }
        if ((b = e.target.closest('[data-ge]'))) gDlg(b.getAttribute('data-ge'), draw);
      });
    } };
  }
  function gDlg(id, redraw) {
    var g = id ? D.GOLDEN.filter(function (x) { return x.id === id; })[0] : { q: '', a: '', src: '', tag: '' };
    U.modal({ drawer: true, title: id ? 'Edit test case' : 'Add test case', sub: id ? g.id : '', body: '<div class="form"><label class="fld">Question<textarea class="ta" id="gg-q">' + esc(g.q) + '</textarea></label><label class="fld">Approved answer<textarea class="ta" id="gg-a">' + esc(g.a) + '</textarea></label><label class="fld">Source<input class="inp" id="gg-s" value="' + esc(g.src) + '" placeholder="d1 · Điều 8"></label><label class="fld">Topic<input class="inp" id="gg-t" value="' + esc(g.tag) + '" placeholder="Limit"></label></div>',
      buttons: [{ label: 'Cancel' }, { label: 'Save', cls: 'btn-p', fn: function (sc) {
        if (!U.need(sc, '#gg-q', 'Write the question.') || !U.need(sc, '#gg-a', 'Write the approved answer.')) return false;
        if (!id) { g.id = 'G-0' + (D.GOLDEN.length + 1); D.GOLDEN.push(g); }
        g.q = sc.querySelector('#gg-q').value.trim(); g.a = sc.querySelector('#gg-a').value.trim(); g.src = sc.querySelector('#gg-s').value.trim(); g.tag = sc.querySelector('#gg-t').value.trim() || 'General'; g.upd = D.NOW.toISOString();
        U.toast('Test case saved'); redraw();
      } }] });
  }

  var RF = 'all';
  function vals(q, run) { var o = {}; Object.keys(q.m).forEach(function (k) { o[k] = Math.min(1, Math.round(q.m[k] * run.f * 100) / 100); }); return o; }
  function judge(v) { var ks = Object.keys(v).filter(function (k) { return CRIT[k] && CRIT[k].on; }); if (!ks.length) return 'none'; return ks.every(function (k) { return v[k] >= CRIT[k].th; }) ? 'Pass' : 'Fail'; }
  /* latest run of this KB with the current criteria: used by the platform Overview */
  window.EVALSUM = function () { var run = RUNS[0], qs = D.QS.filter(function (q) { return Object.keys(q.m).length; }), p = qs.filter(function (q) { return judge(vals(q, run)) === 'Pass'; }).length; return { pass: p, total: qs.length, run: run.id, at: run.at }; };
  function results(r) {
    var k = r.kb;
    var h = evalHead('Criteria & Results', 'Choose what a good result means, then see which questions pass.', '<select class="sel" id="rn" aria-label="Run">' + opts(RUNS.map(function (x) { return [x.id, x.id + ' · ' + x.n]; }), CURRUN) + '</select>') + '<div data-rs style="display:flex;flex-direction:column;gap:16px"></div>';
    return { html: h, mount: function (root) {
      function draw() {
        var run = RUNS.filter(function (x) { return x.id === CURRUN; })[0], qs = D.QS.filter(function (q) { return Object.keys(q.m).length; }), V = {};
        qs.forEach(function (q) { V[q.id] = vals(q, run); });
        var avg = {}; D.CRIT.forEach(function (c) { var xs = qs.map(function (q) { return V[q.id][c.id]; }).filter(function (v) { return v != null; }); avg[c.id] = xs.length ? xs.reduce(function (a, b) { return a + b; }, 0) / xs.length : null; });
        var groups = []; D.CRIT.forEach(function (c) { if (groups.indexOf(c.g) < 0) groups.push(c.g); });
        var crit = '<section class="panel"><div class="panel-h"><div class="grow"><h2 class="sec">Evaluation criteria</h2><div class="xs faint">A question passes when every enabled criterion that applies to it reaches its threshold.</div></div></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:60px">Use</th><th>Criterion</th><th style="width:130px">Pass when ≥</th><th style="width:200px">Average in ' + run.id + '</th><th style="width:100px">Status</th></tr></thead><tbody>' + groups.map(function (g) {
          return '<tr class="grp"><td colspan="5">' + g + '</td></tr>' + D.CRIT.filter(function (c) { return c.g === g; }).map(function (c) {
            var s = CRIT[c.id], a = avg[c.id], ok = a != null && a >= s.th;
            return '<tr style="' + (s.on ? '' : 'opacity:.55') + '"><td><button type="button" class="switch" role="switch" data-con="' + c.id + '" aria-checked="' + s.on + '" aria-label="Use ' + c.n + '"></button></td><td><div class="ttl">' + c.n + '</div><div class="xs faint">' + c.d + ' <span class="mono">· ' + c.m + '</span></div></td><td><select class="sel sel-sm" data-cth="' + c.id + '" aria-label="Threshold for ' + c.n + '"' + (s.on ? '' : ' disabled') + '>' + [0.5, 0.6, 0.7, 0.8, 0.9].map(function (t) { return '<option value="' + t + '"' + (Math.abs(t - s.th) < 0.001 ? ' selected' : '') + '>' + Math.round(t * 100) + '%</option>'; }).join('') + '</select></td><td>' + (a == null ? '<span class="faint sm">Not measured</span>' : '<div class="row"><div class="bar grow ' + (ok ? 'ok' : '') + '"><i style="width:' + Math.round(a * 100) + '%"></i></div><span class="num sm" style="min-width:36px;text-align:right">' + U.pct(a) + '</span></div>') + '</td><td>' + (!s.on ? '<span class="faint sm">Off</span>' : a == null ? '—' : U.st(ok ? 'Pass' : 'Fail')) + '</td></tr>';
          }).join('');
        }).join('') + '</tbody></table></div></section>';
        var J = {}; qs.forEach(function (q) { J[q.id] = judge(V[q.id]); });
        var pass = qs.filter(function (q) { return J[q.id] === 'Pass'; }).length, list = qs.filter(function (q) { return RF === 'all' || J[q.id] === RF; });
        var res = '<section class="panel"><div class="panel-h" style="flex-wrap:wrap"><div class="grow"><h2 class="sec">Results by question</h2><div class="xs faint">' + run.id + ' · ' + run.n + ' · ' + U.dtime(run.at) + '</div></div><b style="font-size:15px">' + pass + ' of ' + qs.length + ' passed</b><div class="seg" role="group" aria-label="Filter results">' + [['all', 'All'], ['Pass', 'Passed'], ['Fail', 'Failed']].map(function (f) { return '<button type="button" data-rf="' + f[0] + '" aria-pressed="' + (RF === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div></div>' +
          '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ID</th><th>Question</th><th>API</th><th>Weakest criterion</th><th>Result</th></tr></thead><tbody>' + list.map(function (q) {
            var v = V[q.id], ks = Object.keys(v).filter(function (x) { return CRIT[x].on; }).sort(function (a, b) { return (v[a] - CRIT[a].th) - (v[b] - CRIT[b].th); }), w = ks[0], c = w && D.CRIT.filter(function (x) { return x.id === w; })[0];
            return '<tr class="click" data-rq="' + q.id + '"><td class="mono faint">' + q.id + '</td><td style="min-width:240px">' + esc(q.q) + '</td><td class="sm muted" style="white-space:nowrap">' + apiN(q.api) + '</td><td class="sm">' + (c ? c.n + ' <span class="' + (v[w] >= CRIT[w].th ? 'faint' : '') + '" style="' + (v[w] >= CRIT[w].th ? '' : 'color:var(--err);font-weight:600') + '">' + U.pct(v[w]) + '</span>' : '<span class="faint">—</span>') + '</td><td>' + (J[q.id] === 'none' ? '<span class="faint sm">No criteria</span>' : U.st(J[q.id])) + '</td></tr>';
          }).join('') + '</tbody></table></div></section>';
        root.querySelector('[data-rs]').innerHTML = crit + res;
      }
      draw();
      root.querySelector('#rn').onchange = function (e) { CURRUN = e.target.value; draw(); };
      root.addEventListener('change', function (e) { var t = e.target.closest('[data-cth]'); if (t) { CRIT[t.getAttribute('data-cth')].th = +t.value; draw(); } });
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-con]'))) { var c = CRIT[b.getAttribute('data-con')]; c.on = !c.on; draw(); return; }
        if ((b = e.target.closest('[data-rf]'))) { RF = b.getAttribute('data-rf'); draw(); return; }
        if ((b = e.target.closest('[data-rq]'))) {
          var q = D.QS.filter(function (x) { return x.id === b.getAttribute('data-rq'); })[0], run = RUNS.filter(function (x) { return x.id === CURRUN; })[0], v = vals(q, run), j = judge(v);
          U.modal({ drawer: true, title: q.id + ' · ' + (j === 'none' ? 'No criteria' : j), sub: apiN(q.api), body: '<div class="form"><div><div class="xs faint">Question</div><p>' + esc(q.q) + '</p></div><div><div class="xs faint">Expected</div><p class="sm">' + esc(q.exp) + '</p></div><div><div class="xs faint">Expected source</div><p class="sm mono">' + esc(q.src) + '</p></div>' +
            '<table class="tbl" style="border:1px solid var(--line);border-radius:8px"><thead><tr><th>Criterion</th><th class="n">Score</th><th class="n">Needs</th><th></th></tr></thead><tbody>' + Object.keys(v).map(function (id) { var c = D.CRIT.filter(function (x) { return x.id === id; })[0], s = CRIT[id]; return '<tr style="' + (s.on ? '' : 'opacity:.5') + '"><td>' + c.n + '</td><td class="n">' + U.pct(v[id]) + '</td><td class="n faint">' + (s.on ? U.pct(s.th) : 'off') + '</td><td>' + (s.on ? U.st(v[id] >= s.th ? 'Pass' : 'Fail') : '') + '</td></tr>'; }).join('') + '</tbody></table>' +
            '<a class="btn" href="#kb-' + k.id + '-playground" data-tryq="' + q.id + '">' + I('play') + 'Try in API Playground</a></div>',
            mount: function (sc) { sc.querySelector('[data-tryq]').onclick = function () { API = q.api; PQ[API] = q.q; PRES[API] = null; sc.remove(); }; } });
        }
      });
    } };
  }

  Object.assign(window.L2P, { correction: correction, metadata: metadata, content: content, issues: issues, playground: playground, dataset: dataset, golden: golden, results: results });
})();
