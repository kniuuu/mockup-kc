/* Level 2 · Knowledge Base workspace (part 1): Overview, Sources, Document Detail, Construction, Versions, Settings (People access). */
(function () {
  var D = window.ECP, U = window.UI, I = U.I, esc = U.esc;
  var PAGER = window.PAGER;
  function docs(k) { return D.DOCS[k.id] || (D.DOCS[k.id] = []); }
  /* Workspace member (no direct grant) of a Workspace KB: edits only when the workspace permission is Can edit */
  function canEdit(k) { return k.role === 'Owner' || k.role === 'Collaborator' || (k.role === 'Workspace' && k.genPerm === 'edit'); }
  function head(t, p, acts) { return '<div class="page-h"><div><h1 style="font-size:19px">' + t + '</h1>' + (p ? '<p>' + p + '</p>' : '') + '</div>' + (acts ? '<div class="acts">' + acts + '</div>' : '') + '</div>'; }
  function unpub(k) { return D.CLOG.filter(function (c) { return c.v === 'Unpublished' && (c.kb ? c.kb === k.id : k.id === 'credit'); }); }
  function bump(v) { var m = /v(\d+)(?:\.(\d+))?/.exec(v || 'v0'); return +m[1] === 0 ? 'v1.0' : 'v' + m[1] + '.' + ((+m[2] || 0) + 1); }
  window.L2U = { unpub: unpub, upload: function (k) { upload(k); }, docs: docs, canEdit: canEdit, head: head, srcFilter: function (st) { SF.q = SF.st = SF.by = SF.from = SF.to = ''; SF.proc = st; PAGER.src = 1; }, cTab: function (t) { CTAB = t; } };

  /* ---------- publish (header action): every unpublished change with its diff, then the release note ---------- */
  var PBI = { Relationship: 'link', Document: 'file', Chunk: 'layers', Entity: 'graph', Metadata: 'tag', Ontology: 'branch', Chunks: 'layers', Version: 'cal' };
  var PBCAT = [['all', 'All'], ['mod', 'Edited'], ['add', 'Added'], ['del', 'Deleted'], ['up', 'Uploads']];
  function pbCat(c) { return c.act === 'Uploaded' ? 'up' : c.act === 'Added' ? 'add' : c.act === 'Deleted' || c.act === 'Removed' ? 'del' : 'mod'; }
  function pbSt(c) { var t = pbCat(c); return t === 'up' || t === 'add' ? 'Added' : t === 'del' ? 'Deleted' : 'Modified'; }
  /* what changed: c.diff when the change recorded it, otherwise built from what the change log knows */
  function pbDiff(k, c) {
    if (c.diff) return c.diff;
    var st = pbSt(c), m = /^(.*?) — (.*?) → (.*)$/.exec(c.target || '');
    if (c.obj === 'Document' && st === 'Added') return { kind: 'new', doc: docs(k).filter(function (d) { return d.name === c.target; })[0] };
    var rows = c.obj === 'Relationship' && m ? [['Source entity', m[1]], ['Relationship type', m[2]], ['Target entity', m[3]]] : [[c.obj, c.target]];
    return { kind: 'fields', rows: rows.map(function (r) { return [r[0], st === 'Added' ? '' : r[1], st === 'Deleted' ? '' : r[1]]; }), partial: st === 'Modified' };
  }
  var pbDel = function (s) { return '<del>' + esc(s) + '</del>'; }, pbIns = function (s) { return '<ins>' + esc(s) + '</ins>'; };
  function pbSide(ops, t) { return ops.filter(function (o) { return o[0] === '=' || o[0] === t; }).map(function (o) { return o[0] === '=' ? esc(o[1]) : o[0] === '-' ? pbDel(o[1]) : pbIns(o[1]); }).join(''); }
  function pbInline(ops) { return ops.map(function (o) { return o[0] === '=' ? esc(o[1]) : o[0] === '-' ? pbDel(o[1]) : pbIns(o[1]); }).join(''); }
  /* field rows [label, before, after]: split = Before | After columns, unified = one column with old struck through and new in green */
  function pbFields(rows, mode) {
    if (mode === 'split') return '<div class="pbd-t"><div class="pbd-h"><span></span><span>Before</span><span>After</span></div>' + rows.map(function (r) {
      var b = r[1] || '', a = r[2] || '', cls = !b && a ? 'is-add' : b && !a ? 'is-del' : b !== a ? 'is-mod' : '', ops = cls === 'is-mod' ? U.wdiff(b, a) : null;
      return '<div class="pbd-r ' + cls + '"><span class="pbd-k">' + esc(r[0]) + '</span><span class="pbd-b">' + (ops ? pbSide(ops, '-') : b ? (a ? esc(b) : pbDel(b)) : '<span class="faint">—</span>') + '</span><span class="pbd-a">' + (ops ? pbSide(ops, '+') : a ? (b ? esc(a) : pbIns(a)) : '<span class="faint">—</span>') + '</span></div>';
    }).join('') + '</div>';
    return '<div class="pbd-u">' + rows.map(function (r) {
      var b = r[1] || '', a = r[2] || '', cls = !b && a ? 'is-add' : b && !a ? 'is-del' : b !== a ? 'is-mod' : '';
      return '<div class="pbd-ur ' + cls + '"><span class="pbd-k">' + esc(r[0]) + '</span><span>' + (cls === 'is-mod' ? pbInline(U.wdiff(b, a)) : cls === 'is-add' ? pbIns(a) : cls === 'is-del' ? pbDel(b) : esc(a)) + '</span></div>';
    }).join('') + '</div>';
  }
  /* document text by section: changed sections diffed, unchanged ones folded */
  function pbText(secs, mode, from, to, title) {
    var same = secs.filter(function (s) { return s[1] === s[2]; }).length;
    return (mode === 'split' && from ? '<div class="pbd-sp pbd-vh"><span>' + from + '</span><span>' + to + '</span></div>' : '') + secs.filter(function (s) { return s[1] !== s[2]; }).map(function (s) {
      var ops = U.wdiff(s[1], s[2]);
      return '<section class="pbd-sec">' + (s[0] === title ? '' : '<div class="pbd-sh">' + esc(s[0]) + '</div>') + (mode === 'split' ? '<div class="pbd-sp"><div class="pbd-tx is-b">' + pbSide(ops, '-') + '</div><div class="pbd-tx is-a">' + pbSide(ops, '+') + '</div></div>' : '<div class="pbd-tx">' + pbInline(ops) + '</div>') + '</section>';
    }).join('') + (same ? '<div class="pbd-fold">' + I('minus') + same + (same > 1 ? ' unchanged sections hidden' : ' unchanged section hidden') + '</div>' : '');
  }
  function pbNew(k, x) {
    var d = x.doc || {}, ln = D.LNODES.filter(function (n) { return n.doc === d.id && n.type === 'Document'; })[0], meta = x.meta || (ln ? Object.keys(ln.a).filter(function (a) { return ln.a[a]; }).map(function (a) { return [a, ln.a[a]]; }) : []);
    var dl = function (rows) { return '<dl class="pbd-dl">' + rows.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>'; };
    return '<div class="pbd-new">' + I('plus') + '<span><b>New document</b></span></div>' +
      dl([['Name', esc(d.name || '')], ['File details', esc((d.type || '') + (d.size ? ' · ' + d.size : '') + (d.pages ? ' · ' + d.pages + ' pages' : ''))]]) +
      (d.err ? '<div class="pbd-warn">' + I('alert') + '<span class="sm"><b>No content extracted yet.</b> ' + esc(d.err) + '</span></div>' : '') +
      (meta.length ? '<h4 class="pbd-gt">Extracted metadata</h4>' + dl(meta.map(function (m) { return [m[0], esc(m[1])]; })) : '') +
      (x.preview ? '<h4 class="pbd-gt">Extracted content</h4>' + x.preview.map(function (p) { return '<section class="pbd-sec"><div class="pbd-sh">' + esc(p[0]) + '</div><div class="pbd-tx">' + esc(p[1]) + '</div></section>'; }).join('') : '');
  }
  function pbBody(k, c, mode, from, to) {
    var x = pbDiff(k, c), st = pbSt(c);
    if (x.kind === 'new') return pbNew(k, x);
    if (x.kind === 'text' && st !== 'Modified') x = { kind: 'fields', rows: x.secs };
    if (st === 'Deleted') return '<div class="pbd-gone">' + I('trash') + '<span><b>Deleted in ' + to + '</b></span></div>' + pbFields(x.rows, 'unified');
    if (st === 'Added') return '<div class="pbd-new">' + I('plus') + '<span><b>Added in ' + to + '</b></span></div>' + pbFields(x.rows, 'unified');
    var tri = c.obj === 'Relationship' && x.kind === 'fields' && x.rows.length >= 3 ? function (i) { return '<div class="pbd-tri">' + [0, 1, 2].map(function (j) { var v = x.rows[j][i], o = x.rows[j][3 - i]; return '<span class="' + (v !== o ? (i === 1 ? 'is-b' : 'is-a') : '') + '">' + esc(v) + '</span>'; }).join(I('arrowr')) + '</div>'; } : null;
    return (tri ? '<div class="pbd-tris"><div><div class="pbd-vl">' + from + '</div>' + tri(1) + '</div><div><div class="pbd-vl">' + to + '</div>' + tri(2) + '</div></div>' : '') +
      (x.kind === 'text' ? pbText(x.secs, mode, from, to, c.title) : pbFields(x.rows, mode)) +
      (x.partial ? '<p class="xs faint" style="margin-top:10px">Only the new value was recorded for this change.</p>' : '');
  }
  /* ----- document-centric grouping: each change belongs to its source document, or to the standalone group ----- */
  function pbDocOf(k, c) {
    var names = docs(k).map(function (d) { return d.name; }), t = c.target || '', first = t.split(' · ')[0];
    if (c.doc) return c.doc;
    if (c.obj === 'Document') return t;
    if (/^(Lexical|Semantic) graph of /.test(t)) return t.replace(/^(Lexical|Semantic) graph of /, '');
    if (names.indexOf(first) !== -1) return first;
    if (names.indexOf(t) !== -1) return t;
    var rows = c.diff && c.diff.rows, sd = rows && rows.filter(function (r) { return r[0] === 'Source document'; })[0];
    if (sd) return sd[2] || sd[1];
    return '';
  }
  function pbGroups(k, ch) {
    var by = {}, out = [];
    ch.forEach(function (c) { var d = pbDocOf(k, c); if (!by[d]) { by[d] = { key: 'g' + out.length, doc: d, items: [] }; out.push(by[d]); } by[d].items.push(c); });
    return out.filter(function (g) { return g.doc; }).concat(out.filter(function (g) { return !g.doc; }));
  }
  /* changes shown under Document content: chunks, document text, metadata and uploads; the rest are Knowledge Graph objects */
  function pbIsText(c) { return c.obj === 'Document' || c.obj === 'Metadata' || (c.obj === 'Chunk' && !!c.diff && c.diff.kind === 'text'); }
  function pbShort(c) { var p = (c.target || '').split(' · '); return p.length > 1 ? p.slice(1).join(' · ') : c.target; }
  KBACT.publish = function (k) {
    var ch = unpub(k), next = bump(k.ver), first = k.ver === 'v0';
    function doPublish(note) {
      if (k.id === 'credit') { D.VERS.forEach(function (v) { if (v.st === 'Current') v.st = 'Archived'; }); D.VERS.unshift({ v: next, at: D.NOW.toISOString(), by: D.ME, st: 'Current', note: note, ch: { docs: '~' + ch.filter(function (c) { return c.obj === 'Document'; }).length, ents: '~1', rels: '~' + ch.filter(function (c) { return c.obj === 'Relationship'; }).length } }); D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, act: 'Published', obj: 'Version', target: next, v: next }); }
      ch.forEach(function (c) { c.v = next; });
      k.ver = next; k.updated = D.NOW.toISOString(); if (k.status === 'Draft') k.status = 'Active'; settleEnds(k, true);
      D.ACT.unshift({ at: D.NOW.toISOString(), kb: k.id, by: D.ME, type: 'Publish', t: 'Published version ' + next });
      U.toast(next + ' published'); location.hash = 'kb-' + k.id + '-versions'; APP.rerender();
    }
    if (!ch.length) {
      U.modal({ title: 'Publish Knowledge Base · ' + next, sub: 'Search, Q&A and APIs will use this version once it is published.', body: '<p class="muted" style="margin-bottom:14px">' + (first ? 'This will be the first published version of this Knowledge Base.' : 'No unpublished changes. Publishing creates a new version identical to ' + k.ver + '.') + '</p><label class="fld">Release note<textarea class="ta" id="pb-n" placeholder="What changed in this version?"></textarea></label>',
        buttons: [{ label: 'Cancel' }, { label: 'Publish ' + next, cls: 'btn-p', fn: function (sc) { doPublish(sc.querySelector('#pb-n').value.trim() || 'Published ' + next + '.'); } }] });
      return;
    }
    var from = first ? 'Draft' : k.ver, MAX = 500, G = pbGroups(k, ch);
    var S = { tab: 'all', g: G[0].key, item: null, rt: 'text', mode: 'split', open: {}, kopen: {} };
    G.forEach(function (g) { S.open[g.key] = true; });
    var ndoc = G.filter(function (g) { return g.doc; }).length;
    var note0 = ch.map(function (c) { return '• ' + (c.desc || c.obj + ' · ' + (c.title || c.target)); }).join('\n').slice(0, MAX);
    function inTab(c) { return S.tab === 'all' || pbCat(c) === S.tab; }
    function grp() { return G.filter(function (g) { return g.key === S.g; })[0]; }
    function tabs() {
      return '<div class="tabs pbx-tabs" role="tablist">' + PBCAT.map(function (t) {
        var n = t[0] === 'all' ? G.length : ch.filter(function (c) { return pbCat(c) === t[0]; }).length;
        return n || t[0] === 'all' ? '<button type="button" role="tab" data-pbt="' + t[0] + '" aria-selected="' + (S.tab === t[0]) + '">' + t[1] + ' <span class="cnt-chip">' + n + '</span></button>' : '';
      }).join('') + '</div>';
    }
    function badge(c) { var st = pbSt(c), t = pbCat(c); return '<span class="pbg-b is-' + (t === 'up' || t === 'add' ? 'add' : t === 'del' ? 'del' : 'mod') + '">' + (t === 'up' ? 'Uploaded' : st === 'Added' ? 'Added' : st === 'Deleted' ? 'Deleted' : 'Edited') + '</span>'; }
    function groups() {
      var vis = G.filter(function (g) { return g.items.some(inTab); });
      if (!vis.length) return '<div class="empty sm"><b>No changes of this kind</b></div>';
      return vis.map(function (g) {
        var op = S.open[g.key], on = g.key === S.g;
        return '<div class="pbg' + (on ? ' is-on' : '') + '"><div class="pbg-h" data-pbg="' + g.key + '"><button type="button" class="btn btn-g btn-i btn-sm" data-pbo="' + g.key + '" aria-expanded="' + !!op + '" aria-label="Show changes">' + I(op ? 'chevd' : 'chevr') + '</button><span class="ico-sq">' + I(g.doc ? 'file' : 'graph') + '</span><b class="grow">' + esc(g.doc || 'Standalone changes') + '</b><span class="cnt-chip">' + g.items.length + ' change' + (g.items.length > 1 ? 's' : '') + '</span></div>' +
          (op ? '<div class="pbg-l">' + g.items.filter(inTab).map(function (c) {
            var i = ch.indexOf(c);
            return '<button type="button" class="pbg-it' + (S.item === i ? ' is-on' : '') + '" data-pbi="' + i + '"><span class="ico-sq">' + I(PBI[c.obj] || 'file') + '</span><span class="pbx-itb"><span class="pbx-itt"><b>' + esc(c.title || pbShort(c)) + '</b>' + badge(c) + '</span></span></button>';
          }).join('') + '</div>' : '') + '</div>';
      }).join('');
    }
    /* right column: the selected document, its text diff and the Knowledge Graph objects it touches */
    function detail() {
      var g = grp(), txt = g.items.filter(pbIsText), kg = g.items.filter(function (c) { return !pbIsText(c); });
      if (!g.doc) S.rt = 'kg'; else if (!txt.length && S.rt === 'text' && kg.length && S.item != null && !pbIsText(ch[S.item])) S.rt = 'kg';
      var hasMode = g.doc && S.rt === 'text' && txt.some(function (c) { return pbSt(c) === 'Modified'; });
      var h = '<div class="pbx-rh"><span class="ico-sq">' + I(g.doc ? 'file' : 'graph') + '</span><div class="grow" style="min-width:0"><b class="trunc" style="display:block">' + esc(g.doc || 'Standalone changes') + '</b></div>' +
        (hasMode ? '<div class="seg seg-sm" role="group" aria-label="Diff view"><button type="button" data-pbm="split" aria-pressed="' + (S.mode === 'split') + '">' + I('compare') + 'Split</button><button type="button" data-pbm="unified" aria-pressed="' + (S.mode === 'unified') + '">' + I('listv') + 'Unified</button></div>' : '') + '</div>' +
        (g.doc ? '<div class="tabs pbr-tabs" role="tablist"><button type="button" role="tab" data-pbrt="text" aria-selected="' + (S.rt === 'text') + '">Document content</button><button type="button" role="tab" data-pbrt="kg" aria-selected="' + (S.rt === 'kg') + '">Knowledge Graph <span class="cnt-chip">' + kg.length + '</span></button></div>' : '');
      var body;
      if (S.rt === 'text') {
        body = txt.length ? txt.map(function (c) {
          var i = ch.indexOf(c), st = pbSt(c);
          return '<section class="pbr-blk' + (S.item === i ? ' is-on' : '') + '" data-pbblk="' + i + '"><div class="pbr-bh"><span class="ico-sq">' + I(PBI[c.obj] || 'file') + '</span><b class="grow">' + esc(c.title || pbShort(c)) + '</b>' + badge(c) + '</div>' + pbBody(k, c, S.mode, from, next) + '</section>';
        }).join('') : '<div class="pbd-fold">' + I('minus') + 'No content changes.</div>';
      } else {
        body = kg.length ? '<div class="pbk">' + kg.map(function (c) {
          var i = ch.indexOf(c), op = S.kopen[i], t = pbCat(c);
          return '<div class="pbk-it' + (op ? ' is-open' : '') + (S.item === i ? ' is-on' : '') + '" data-pbblk="' + i + '"><button type="button" class="pbk-h" data-pbk="' + i + '" aria-expanded="' + !!op + '"><span class="ico-sq is-' + (t === 'del' ? 'del' : t === 'mod' ? 'mod' : 'add') + '">' + I(PBI[c.obj] || 'graph') + '</span><span class="grow" style="min-width:0"><b>' + esc(c.title || pbShort(c)) + ' <span class="faint" style="font-weight:400">(' + c.obj + ')</span></b></span>' + badge(c) + I(op ? 'chevd' : 'chevr') + '</button>' +
            (op ? '<div class="pbk-b">' + pbBody(k, c, 'split', from, next) + '</div>' : '') + '</div>';
        }).join('') + '</div>' : '<div class="pbd-fold">' + I('minus') + 'No graph changes.</div>';
      }
      return h + '<div class="pbx-rb" data-pbrb>' + body + '</div>';
    }
    U.modal({ wide: true, title: 'Publish Knowledge Base · ' + next, body:
      '<div class="pbx"><div class="pbx-bar">' + '<span class="grow sm"><b>' + ndoc + ' document' + (ndoc !== 1 ? 's' : '') + '</b> · <b>' + ch.length + ' change' + (ch.length > 1 ? 's' : '') + '</b></span><span class="ver">' + from + '</span>' + I('arrowr') + '<span class="ver is-to">' + next + '</span></div>' +
      '<div class="pbx-main"><section class="pbx-l" aria-label="Documents with changes">' + tabs() + '<div class="pbx-list" data-pbl>' + groups() + '</div></section><section class="pbx-r" data-pbr aria-live="polite">' + detail() + '</section></div>' +
      '<label class="fld pbx-note"><span class="row"><span class="grow">' + I('msg') + ' Release note</span><span class="xs faint" data-pbc>' + note0.length + '/' + MAX + '</span></span><textarea class="ta" id="pb-n" maxlength="' + MAX + '" rows="3" placeholder="What changed?">' + esc(note0) + '</textarea></label></div>',
      buttons: [{ label: 'Cancel' }, { label: 'Publish ' + next, cls: 'btn-p', fn: function (sc, close) {
        var note = sc.querySelector('#pb-n').value.trim() || 'Published ' + ch.length + ' changes.';
        U.confirm({ title: 'Publish ' + next + '?', text: 'Search, Q&amp;A and APIs switch to ' + next + ' right away.', ok: 'Publish ' + next, fn: function () { close(true); doPublish(note); } });
        return false;
      } }],
      mount: function (sc) {
        var mb = sc.querySelector('.pbx'), pub = sc.querySelector('.modal-f .btn-p');
        pub.innerHTML = I('send') + esc(pub.textContent);
        function drawL() { mb.querySelector('.pbx-tabs').outerHTML = tabs(); var l = mb.querySelector('[data-pbl]'), t = l.scrollTop; l.innerHTML = groups(); l.scrollTop = t; }
        function drawR(scroll) {
          mb.querySelector('[data-pbr]').innerHTML = detail();
          var el = scroll && S.item != null && mb.querySelector('[data-pbblk="' + S.item + '"]'), rb = mb.querySelector('[data-pbrb]');
          if (el && rb) rb.scrollTop = el.offsetTop - rb.offsetTop - 8;
        }
        mb.addEventListener('click', function (e) {
          var b;
          if ((b = e.target.closest('[data-pbt]'))) { S.tab = b.getAttribute('data-pbt'); var g0 = grp(); if (!g0.items.some(inTab)) { var g1 = G.filter(function (g) { return g.items.some(inTab); })[0]; if (g1) { S.g = g1.key; S.item = null; S.rt = 'text'; drawR(); } } drawL(); return; }
          if ((b = e.target.closest('[data-pbo]'))) { var key = b.getAttribute('data-pbo'); S.open[key] = !S.open[key]; drawL(); return; }
          if ((b = e.target.closest('[data-pbi]'))) {
            var i = +b.getAttribute('data-pbi'), c = ch[i]; S.item = i; S.g = G.filter(function (g) { return g.items.indexOf(c) !== -1; })[0].key;
            S.rt = pbIsText(c) ? 'text' : 'kg'; if (!pbIsText(c)) S.kopen[i] = true; drawL(); drawR(true); return;
          }
          if ((b = e.target.closest('[data-pbg]'))) { S.g = b.getAttribute('data-pbg'); S.item = null; S.rt = 'text'; S.open[S.g] = true; drawL(); drawR(); return; }
          if ((b = e.target.closest('[data-pbrt]'))) { S.rt = b.getAttribute('data-pbrt'); drawR(); return; }
          if ((b = e.target.closest('[data-pbk]'))) { var j = +b.getAttribute('data-pbk'); S.kopen[j] = !S.kopen[j]; S.item = j; drawL(); drawR(); return; }
          if ((b = e.target.closest('[data-pbm]'))) { S.mode = b.getAttribute('data-pbm'); drawR(); }
        });
        mb.querySelector('#pb-n').addEventListener('input', function (e) { mb.querySelector('[data-pbc]').textContent = e.target.value.length + '/' + MAX; });
      } });
  };

  /* ---------- Overview ---------- */
  function overview(r) {
    var k = r.kb, ds = docs(k), pub = ds.filter(function (d) { return d.status === 'Published'; }).length, run = ds.filter(function (d) { return d.status === 'Processing'; }).length, fail = ds.filter(function (d) { return d.status === 'Failed'; }).length, dr = ds.filter(function (d) { return d.status === 'Draft'; }).length;
    if (k.fresh && !ds.length) {
      return { html: '<div class="panel" style="padding:28px"><h2 class="sec" style="font-size:17px">Set up your Knowledge Base</h2><p class="muted" style="margin:4px 0 18px">Three steps to make its knowledge searchable.</p><ol class="steps">' +
        [['Add documents', 'Upload files or connect a source. ECP parses, chunks and extracts knowledge.', '<a class="btn btn-p btn-sm" href="#kb-' + k.id + '-sources">' + I('upload') + 'Add documents</a>'], ['Review quality', 'Check content and chunks, then correct entities and relationships.', ''], ['Publish and share', 'Publish the first version and invite your team.', '<button type="button" class="btn btn-sm" data-kbshare>' + I('share') + 'Invite people</button>']].map(function (s, i) {
          return '<li><span class="dot" style="background:var(--accent-soft);color:var(--accent-ink);font-weight:600;font-size:12px">' + (i + 1) + '</span><div><b>' + s[0] + '</b><div class="sm muted">' + s[1] + '</div></div><div>' + s[2] + '</div></li>';
        }).join('') + '</ol></div>' + info(k) };
    }
    var issues = k.id === 'credit' ? ['high', 'medium', 'low'].map(function (sv) { return D.ISSUES.filter(function (x) { return !x.done && x.sev === sv; }).length; }) : D.ISSUE_KB[k.id] || [0, 0, 0], open = issues[0] + issues[1] + issues[2];
    function kpi(icon, label, val, page) { return '<a class="kst" href="#kb-' + k.id + '-' + page + '"><span class="ico-sq acc">' + I(icon) + '</span><span class="l">' + label + '</span><span class="v">' + U.num(val) + '</span></a>'; }
    function att(key, tone, icon, title, desc, n) { return '<button type="button" class="att" data-katt="' + key + '"><span class="ico-sq ' + tone + '">' + I(icon) + '</span><span class="att-t"><b>' + title + '</b><span class="xs muted">' + desc + '</span></span><span class="att-n ' + tone + '">' + n + '</span><span class="faint">' + I('chevr') + '</span></button>'; }
    var h = info(k, kpi('file', 'Documents', k.docs || ds.length, 'sources') + kpi('graph', 'Entities', k.ents, 'correction') + kpi('link', 'Relationships', k.rels, 'correction')) +
      kbQuality(k);
    return { html: h, mount: function (root) {
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-katt]'); if (!b) return;
        if (b.getAttribute('data-katt') === 'failed') { L2U.srcFilter('Failed'); location.hash = 'kb-' + k.id + '-sources'; }
        else { if (window.ISSEV) window.ISSEV(issues[0] ? 'high' : issues[1] ? 'medium' : 'low'); location.hash = 'kb-' + k.id + '-issues'; }
      });
    } };
  }
  /* KB information and KB-level custom metadata; only fields with a value are shown. Fields fill a 2-column grid row by row. */
  function info(k, stats) {
    function chips(a) { return a.map(function (t) { return '<span class="tag kvtag">' + esc(t) + '</span>'; }).join(''); }
    var meta = (k.kmeta || []).filter(function (m) { return m[1]; }).map(function (m) {
      var f = D.KBFIELDS.filter(function (x) { return x.k === m[0]; })[0] || { n: m[0], t: 'Text' };
      return [esc(f.n), f.t === 'List' ? chips(m[1].split(',').map(function (x) { return x.trim(); }).filter(Boolean)) : f.t === 'Date' ? U.date(m[1]) : f.t === 'Boolean' ? (m[1] === 'true' ? 'Yes' : 'No') : esc(m[1])];
    });
    var rows = [['Owner', U.av(k.owner, true) + ' ' + esc(U.user(k.owner).name)], ['Knowledge domain', esc(k.domain || '')], ['Tags', chips(k.tags)]].concat(meta).filter(function (r) { return r[1]; });
    return '<section class="panel"><div class="panel-h"><h2 class="sec grow">Information &amp; metadata</h2>' + (canEdit(k) ? '<button type="button" class="btn btn-g btn-sm" data-kbedit>' + I('edit') + 'Edit</button>' : '') + '</div><div class="panel-b kbinfo">' +
      (stats ? '<div class="kstats">' + stats + '</div>' : '') +
      '<div><h3 class="kbinfo-h">Description</h3><p class="kbinfo-d">' + (k.desc ? esc(k.desc) : '<span class="faint">No description yet.</span>') + '</p></div><dl class="kv">' + rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl></div></section>';
  }
  var EVF2 = new Intl.DateTimeFormat(window.LOC, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
  /* quality band from the configured thresholds in D.QUALITY */
  function qBand(rate) { var q = D.QUALITY; return rate >= q.good ? ['ok', 'Good'] : rate >= q.fair ? ['warn', 'Needs improvement'] : ['err', 'Poor']; }
  function kbQuality(k) {
    var e = k.id === 'credit' && window.EVALSUM ? window.EVALSUM() : D.EVAL_KB[k.id];
    var hd = '<section class="panel"><div class="panel-h"><h2 class="sec grow">Knowledge quality</h2>' + (e && e.total ? '<a class="btn btn-g btn-sm" href="#kb-' + k.id + '-results">View evaluation' + I('arrowr') + '</a>' : '') + '</div>';
    if (!e || !e.total) return hd + '<div class="panel-b"><div class="empty"><span class="ico-sq">' + I('flask') + '</span><b>Not evaluated</b><span class="sm">Run an evaluation to measure how well this Knowledge Base answers questions.</span><a class="btn btn-sm" href="#kb-' + k.id + '-dataset">Open Evaluation</a></div></div></section>';
    var rate = Math.round(e.pass / e.total * 100), band = qBand(rate);
    return hd + '<div class="panel-b kq"><div class="kq-top"><span class="kq-v">' + rate + '%</span><span class="pill ' + band[0] + '">' + band[1] + '</span></div>' +
      '<div class="kq-bar" role="progressbar" aria-label="Pass rate" aria-valuenow="' + rate + '" aria-valuemin="0" aria-valuemax="100"><span class="' + band[0] + '" style="width:' + rate + '%"></span></div>' +
      '<div class="sm muted">' + e.pass + ' / ' + e.total + ' questions passed • Last evaluation: ' + (e.at ? EVF2.format(new Date(e.at)) : '—') + '</div></div></section>';
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-kbedit]')) { var m = /^#kb-([a-z0-9]+)/.exec(location.hash); KBACT.edit(APP.kb(m[1])); }
    if (e.target.closest('[data-goont]')) window.KCMODE = 'ont';
  });

  /* ---------- Sources ---------- */
  var SF = { q: '', st: '', by: '', from: '', to: '', proc: '' };
  function sources(r) {
    var k = r.kb, ds = docs(k), ups = {}, sel = {}, ed = canEdit(k);
    ds.forEach(function (d) { ups[d.by] = 1; });
    function vb(d) { return d.active ? '<span class="pill ok">Hiệu lực</span>' : '<span class="pill">Hết hiệu lực</span>'; }
    var h = head('Sources', 'Documents in this Knowledge Base. Open a document to see the original file, its metadata and history.') +
      '<div class="toolbar sfl"><label class="search"><span class="sr">Document name</span>' + I('search') + '<input class="inp" id="sr-q" placeholder="Search document name" value="' + esc(SF.q) + '"></label>' +
      '<select class="sel" id="sr-st" aria-label="Status"><option value="">All statuses</option><option value="on"' + (SF.st === 'on' ? ' selected' : '') + '>Hiệu lực</option><option value="off"' + (SF.st === 'off' ? ' selected' : '') + '>Hết hiệu lực</option></select>' +
      '<select class="sel" id="sr-by" aria-label="Uploaded by"><option value="">Uploaded by: anyone</option>' + Object.keys(ups).map(function (u) { return '<option value="' + u + '"' + (SF.by === u ? ' selected' : '') + '>' + esc(U.user(u).name) + '</option>'; }).join('') + '</select>' +
      '<div class="drange" role="group" aria-label="Updated between"><span class="xs muted">Updated</span><input class="inp" type="date" id="sr-from" aria-label="Updated from" value="' + SF.from + '"><span class="faint">–</span><input class="inp" type="date" id="sr-to" aria-label="Updated to" value="' + SF.to + '"></div>' +
      '<span data-sr-proc></span><button type="button" class="btn btn-g btn-sm" data-srclear>Clear filters</button><span class="grow"></span><span class="muted sm" data-sr-n></span></div>' +
      '<div class="bulk" data-bulk hidden></div><div class="panel" data-sr-res></div>';
    return { html: h, mount: function (root) {
      var box = root.querySelector('[data-sr-res]'), bulk = root.querySelector('[data-bulk]');
      function day(iso) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(iso)); }
      function filtered() { var q = SF.q.toLowerCase(); return ds.filter(function (d) { var dd = day(d.updated); return (!q || d.name.toLowerCase().indexOf(q) !== -1) && (!SF.st || d.active === (SF.st === 'on')) && (!SF.by || d.by === SF.by) && (!SF.from || dd >= SF.from) && (!SF.to || dd <= SF.to) && (!SF.proc || d.status === SF.proc); }); }
      function picked() { return ds.filter(function (d) { return sel[d.id]; }); }
      function drawBulk() {
        var p = picked(), one = p.length === 1, tip = 'Select one document to use this action';
        function btn(key, icon, label, single, danger) { var off = single && !one; return '<span' + (off ? ' class="tipw" data-tip="' + (key === 'edit' ? 'Select one document to edit' : tip) + '" tabindex="0"' : '') + '><button type="button" class="btn btn-sm' + (danger ? ' btn-g btn-d' : '') + '" data-ba="' + key + '"' + (off ? ' disabled' : '') + '>' + I(icon) + label + '</button></span>'; }
        bulk.hidden = !p.length;
        bulk.innerHTML = '<b class="sm">' + p.length + ' selected</b>' + (ed ? btn('edit', 'edit', 'Edit', true) : '') + btn('history', 'clock', 'View history', true) + btn('share', 'share', 'Share', true) + (ed ? btn('reprocess', 'refresh', 'Reprocess') + btn('remove', 'trash', 'Remove from KB', false, true) : '') + '<span class="grow"></span><button type="button" class="btn btn-g btn-sm" data-ba="none">Clear selection</button>';
      }
      function draw() {
        var list = filtered(), pg = PAGER.src || 1, size = 10; if ((pg - 1) * size >= list.length) pg = 1;
        var page = list.slice((pg - 1) * size, pg * size), any = SF.q || SF.st || SF.by || SF.from || SF.to || SF.proc;
        root.querySelector('[data-sr-n]').textContent = list.length + ' document' + (list.length === 1 ? '' : 's');
        root.querySelector('[data-srclear]').hidden = !any;
        root.querySelector('[data-sr-proc]').innerHTML = SF.proc ? '<span class="fchip">Processing: ' + esc(SF.proc) + '<button type="button" data-srproc aria-label="Remove processing filter">' + I('x') + '</button></span>' : '';
        drawBulk();
        if (!ds.length) { box.innerHTML = '<div class="empty"><span class="ico-sq" style="width:40px;height:40px">' + I('file') + '</span><b>No documents yet</b><span class="sm">Upload files or connect a source to start building this Knowledge Base.</span>' + (ed ? '<button type="button" class="btn btn-p btn-sm" data-upload style="margin-top:6px">' + I('upload') + 'Upload documents</button>' : '') + '</div>'; return; }
        var all = page.length && page.every(function (d) { return sel[d.id]; });
        box.innerHTML = list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="cb"><input type="checkbox" data-sall aria-label="Select all on this page"' + (all ? ' checked' : '') + '></th><th>Document name</th><th>Status</th><th>Uploaded by</th><th>Updated</th><th>Actions</th></tr></thead><tbody>' + page.map(function (d) {
          return '<tr class="click' + (sel[d.id] ? ' is-sel' : '') + '" data-doc="' + d.id + '"><td class="cb"><input type="checkbox" data-sel="' + d.id + '" aria-label="Select ' + esc(d.name) + '"' + (sel[d.id] ? ' checked' : '') + '></td>' +
            '<td style="min-width:300px"><div class="row" style="gap:10px"><span class="ftype">' + I('file') + '<b>' + esc(d.type) + '</b></span><div class="grow" style="min-width:0"><a class="ttl trunc dlink" href="#kb-' + k.id + '-doc-' + d.id + '">' + esc(d.name) + '</a><div class="xs faint">' + d.type + ' · ' + d.pages + ' pages · ' + d.size + (d.status === 'Failed' ? ' · <span style="color:var(--err)">Processing failed</span>' : d.status === 'Processing' || d.status === 'Queued' ? ' · Processing' : '') + (function () { var e = (d.inl || []).filter(function (l) { return REL_END[l.t]; })[0], o = e && docById(k, e.from); return o ? ' · ' + REL_IN[e.t] + ' ' + esc(o.name) + (d.endAt ? ' · ' + endLabel(d) : '') : ''; })() + '</div></div></div></td>' +
            '<td data-vb="' + d.id + '">' + vb(d) + '</td><td style="white-space:nowrap">' + U.who(d.by) + '</td><td style="white-space:nowrap" class="tnum">' + window.UPF(d.updated) + '</td>' +
            '<td><button type="button" class="switch" role="switch" data-act="' + d.id + '" aria-checked="' + d.active + '" aria-label="' + (d.active ? 'Hiệu lực' : 'Hết hiệu lực') + ': ' + esc(d.name) + '"' + (ed ? '' : ' disabled') + '></button></td></tr>';
        }).join('') + '</tbody></table></div>' + U.pager(list.length, pg, size, 'src') : '<div class="empty"><b>No documents match</b><button type="button" class="btn btn-sm" data-srclear style="margin-top:6px">Clear filters</button></div>';
      }
      draw();
      root.querySelector('#sr-q').addEventListener('input', function (e) { SF.q = e.target.value; PAGER.src = 1; draw(); });
      [['#sr-st', 'st'], ['#sr-by', 'by'], ['#sr-from', 'from'], ['#sr-to', 'to']].forEach(function (x) { root.querySelector(x[0]).onchange = function (e) { SF[x[1]] = e.target.value; PAGER.src = 1; draw(); }; });
      function go(d, tab) { DOCTAB = tab; location.hash = 'kb-' + k.id + '-doc-' + d.id; }
      root.addEventListener('change', function (e) {
        var t = e.target;
        if (t.dataset.sel) { if (t.checked) sel[t.dataset.sel] = 1; else delete sel[t.dataset.sel]; draw(); }
        if (t.hasAttribute('data-sall')) { var list = filtered(), pg = PAGER.src || 1; list.slice((pg - 1) * 10, pg * 10).forEach(function (d) { if (t.checked) sel[d.id] = 1; else delete sel[d.id]; }); draw(); }
      });
      root.addEventListener('click', function (e) {
        var b;
        if (e.target.closest('[data-upload]')) return upload(k);
        if (e.target.closest('[data-srclear]')) { SF.q = SF.st = SF.by = SF.from = SF.to = SF.proc = ''; APP.rerender(); return; }
        if (e.target.closest('[data-srproc]')) { SF.proc = ''; draw(); return; }
        if (e.target.closest('.cb')) return;
        if ((b = e.target.closest('[data-act]'))) {
          e.stopPropagation(); if (b.disabled) return; var d = ds.filter(function (x) { return x.id === b.getAttribute('data-act'); })[0], on = !d.active;
          U.confirm({ title: on ? 'Set document to Hiệu lực?' : 'Set document to Hết hiệu lực?', text: on ? '"' + esc(d.name) + '" will be used again for search, Q&amp;A and APIs in this Knowledge Base.' : '"' + esc(d.name) + '" will no longer be used for search, Q&amp;A and APIs in this Knowledge Base. Its content and history are kept, and you can turn it back on at any time.', ok: on ? 'Set Hiệu lực' : 'Set Hết hiệu lực', danger: !on, fn: function () {
            d.active = on; D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Updated', obj: 'Document', target: d.name + ': ' + (on ? 'Hiệu lực' : 'Hết hiệu lực'), v: 'Unpublished' }); U.toast('"' + d.name + '" is now ' + (on ? 'Hiệu lực' : 'Hết hiệu lực')); draw(); } });
          return;
        }
        if ((b = e.target.closest('[data-ba]'))) {
          var a = b.getAttribute('data-ba'), p = picked(), d0 = p[0];
          if (a === 'none') { sel = {}; draw(); return; }
          if (a === 'edit') { if (window.CCDOC) window.CCDOC(d0.id); location.hash = 'kb-' + k.id + '-content'; return; }
          if (a === 'history') return go(d0, 'history');
          if (a === 'share') return KBACT.shareDoc(k, d0);
          if (a === 'reprocess') { p.forEach(function (d) { d.status = 'Processing'; }); startJob(k, 'Reprocess · ' + p.length + ' document' + (p.length > 1 ? 's' : ''), p.map(function (d) { return d.name; }), 'Manual'); U.toast('Reprocessing ' + p.length + ' document' + (p.length > 1 ? 's' : '')); sel = {}; draw(); return; }
          if (a === 'remove') { U.confirm({ title: 'Remove ' + (p.length > 1 ? p.length + ' documents' : 'document') + '?', text: (p.length > 1 ? 'These documents' : '"' + esc(d0.name) + '"') + ' and the knowledge extracted from ' + (p.length > 1 ? 'them' : 'it') + ' will be removed when you publish the next version.', ok: 'Remove', danger: true, fn: function () { p.forEach(function (d) { ds.splice(ds.indexOf(d), 1); D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Removed', obj: 'Document', target: d.name, v: 'Unpublished' }); }); k.docs = ds.length; sel = {}; U.toast(p.length > 1 ? p.length + ' documents removed' : 'Document removed'); draw(); } }); return; }
        }
        if (e.target.closest('.dlink')) { e.preventDefault(); }
        if ((b = e.target.closest('[data-doc]'))) go({ id: b.getAttribute('data-doc') }, 'preview');
      });
    } };
  }
  /* ---------- links between documents (cross-document relationships) ----------
     Set at upload with two dropdowns per file: relationship type and related document(s). The AI preselects both (✦), the user can change or clear them.
     Replace and Abolish set the related documents to Hết hiệu lực. A file that matches a document asks: new version (default) or new document. */
  var REL = { replaces: 'Replace', amends: 'Amend', supplements: 'Supplement', guides: 'Guide', based_on: 'Reference', repeals: 'Abolish', annex_of: 'Annex of' };
  var REL_IN = { replaces: 'Replaced by', amends: 'Amended by', supplements: 'Supplemented by', guides: 'Guided by', based_on: 'Referenced by', repeals: 'Abolished by', annex_of: 'Has annex' };
  var REL_END = { replaces: 1, repeals: 1 };
  var REL_NOTE = { replaces: 'The existing document will be marked as Expired when the Knowledge Base is published. You can set another date in that document\'s metadata.', repeals: 'The selected document will be marked as Expired when the Knowledge Base is published. You can set another date in that document\'s metadata.' };
  /* accepted formats and limits (read from configuration in the product) */
  var UPMB = { PDF: 50, DOCX: 25, JPG: 20, JPEG: 20, PNG: 20 }, UPMAXN = 20, UPMAXMB = 200;
  function docById(k, id) { return docs(k).filter(function (d) { return d.id === id; })[0]; }
  function relLink(k, d) { return d ? '<a class="lnk" href="#kb-' + k.id + '-doc-' + d.id + '">' + esc(d.name) + '</a>' : ''; }
  /* mock AI: matches the file name against the documents of the KB; returns a relationship type and related documents */
  function suggestRel(k, base) {
    var ds = docs(k), low = base.toLowerCase();
    var dup = ds.filter(function (d) { return d.name.toLowerCase() === low; })[0];
    if (dup) return { dup: dup, t: '', to: [] };
    function words(s) { return s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(function (w) { return w.length > 2; }); }
    var ws = words(base), best = null, top = 2;
    ds.forEach(function (d) { var n = words(d.name).filter(function (w) { return ws.indexOf(w) !== -1; }).length; if (n > top) { top = n; best = d; } });
    if (!best) return { t: '', to: [] };
    var t = /sửa đổi/i.test(base) ? 'amends' : /bãi bỏ|thu hồi/i.test(base) ? 'repeals' : /bổ sung/i.test(base) ? 'supplements' : /^hướng dẫn/i.test(base) ? 'guides' : /phụ lục/i.test(base) ? 'annex_of' : low.indexOf(best.name.toLowerCase()) === 0 ? 'replaces' : '';
    return { t: t, to: t ? [best.id] : [], art: (/điều\s*\d+/i.exec(base) || [''])[0] };
  }
  function applyRel(k, d, l) {
    var o = docById(k, l.to); if (!o) return 0;
    (d.links = d.links || []).push({ t: l.t, to: o.id, art: l.art });
    (o.inl = o.inl || []).push({ t: l.t, from: d.id, art: l.art });
    D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Added', obj: 'Relationship', target: d.name + ' — ' + l.t + ' → ' + o.name, v: 'Unpublished' });
    (o.vlog = o.vlog || []).unshift({ at: D.NOW.toISOString(), by: D.ME, txt: REL_IN[l.t] + ' ' + d.name });
    if (REL_END[l.t] && o.active) { o.endAt = { t: l.t, by: d.id, date: '', at: D.NOW.toISOString(), who: D.ME }; return 1; }
    return 0;
  }
  /* Replace / Abolish: B stays Hiệu lực until A takes effect — on A's effective date, or at the next KB publish when A has none */
  function endLabel(o) { return o.endAt.date ? 'Expires on ' + U.date(o.endAt.date) : 'Expires when the Knowledge Base is published'; }
  function settleEnds(k, published) {
    docs(k).forEach(function (o) {
      var e = o.endAt; if (!e || !published || (e.date && e.date > D.NOW.toISOString().slice(0, 10))) return;
      o.active = false; o.ended = { t: e.t, by: e.by, on: e.date || D.NOW.toISOString().slice(0, 10), at: e.at, who: e.who }; delete o.endAt;
      (o.vlog = o.vlog || []).unshift({ at: D.NOW.toISOString(), by: D.ME, txt: 'Marked as Hết hiệu lực' });
      D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Updated', obj: 'Document', target: o.name + ': Hết hiệu lực', v: 'Unpublished' });
    });
  }
  var SAMPLES = { credit: [['Quyết định sửa đổi Điều 8 Quy định cấp tín dụng đối với KHDN.pdf', 420000], ['Mẫu tờ trình đề xuất hạn mức 2027.docx', 180000], ['Quy định cấp tín dụng đối với KHDN.pdf', 2400000], ['Biên bản họp Hội đồng tín dụng tháng 11.pdf', 310000], ['Bảng tính hạn mức.xlsx', 95000], ['Biểu phí dịch vụ tín dụng KHDN.pdf', 1760 * 1024], ['Mẫu hợp đồng tín dụng hạn mức.pdf', 2100000], ['Câu hỏi thường gặp về thẩm định SME.pdf', 2300000], ['Quy định bảo lãnh ngân hàng.pdf', 900000]] };
  /* a matching document that is in a running or queued job: the new file can replace it there */
  function busyJob(k, d) { return D.JOBS.filter(function (j) { return (j.kb || 'credit') === k.id && j.docs.some(function (x) { return x[0] === d.name; }); })[0]; }
  /* the finished ingest job whose chunks for this document still wait for review */
  function pendJob(k, d) { return D.HIST.filter(function (j) { return (j.kb || 'credit') === k.id && j.kind === 'ingest' && jobFiles(k, j, false).some(function (f) { return f.name === d.name && f.wait === 'chunks'; }); })[0]; }
  /* mock: the real check compares a hash of the content; here the same size counts as the same content */
  function sameContent(f, d) { return /KB$/.test(d.size) && Math.round(f.size / 1024) === parseInt(d.size, 10); }
  function upload(k) {
    var files = [], sid = 0, pop = null;
    function kb(n) { return n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }
    function ext(f) { return (f.name.split('.').pop() || 'pdf').toUpperCase(); }
    function byId(id) { return files.filter(function (x) { return x.id === +id; })[0]; }
    U.modal({ wide: true, title: 'Upload documents', sub: 'PDF, DOCX, JPG, JPEG, PNG · PDF up to 50 MB, DOCX 25 MB, images 20 MB per file', body:
      '<label class="upz" for="up-f" data-drop><span class="upz-i">' + I('upload') + '</span><span class="upz-t"><b class="sm">Drag and drop files here</b></span><span class="btn btn-sm">Choose files</span></label><input type="file" id="up-f" multiple class="sr" accept=".pdf,.docx,.jpg,.jpeg,.png">' +
      '<div data-up-list></div>',
      buttons: [{ label: 'Cancel' }, { label: 'Upload', cls: 'btn-p', fn: function () {
        var ok = files.filter(function (x) { return !x.err && !(x.pend && x.mode === 'skip'); }); /* x.err is set by check() each time the list renders */
        if (!ok.length) { U.toast('Choose at least one valid file'); return false; }
        var miss = ok.filter(function (x) { return x.t && !x.to.length && !(x.dup && x.mode === 'ver'); })[0];
        if (miss) { U.toast('Select related documents for ' + miss.f.name); return false; }
        var ds = docs(k), names = [], ended = 0;
        var repl = [];
        ok.forEach(function (x, i) {
          var base = x.f.name.replace(/\.[^.]+$/, '');
          if (x.pend) { /* replace the unfinished version (still processing, queued or waiting for chunk review): same version number, the old job shows it as replaced */
            var dp = x.dup; dp.status = 'Processing'; dp.updated = D.NOW.toISOString(); dp.by = D.ME; dp.repl = { from: x.pend.id }; repl.push(dp); names.push(dp.name);
            if (x.pend.busy) { var bjd = x.pend.busy.docs.filter(function (y) { return y[0] === dp.name; })[0]; if (bjd) bjd[1] = 'Cancelled'; }
            D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Uploaded', obj: 'Document', target: dp.name + ' · ' + dp.ver + ' (replaces the unfinished version)', v: 'Unpublished' });
            return;
          }
          if (x.dup && x.mode === 'ver') {
            var d = x.dup; d.ver = 'v' + ((parseInt(d.ver.replace(/\D/g, ''), 10) || 0) + 1); d.status = 'Processing'; d.updated = D.NOW.toISOString(); d.by = D.ME; names.push(d.name);
            D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Uploaded', obj: 'Document', target: d.name + ' · ' + d.ver, v: 'Unpublished' });
            return;
          }
          var nd = { id: 'u' + Date.now() % 100000 + i, name: base, type: ext(x.f), pages: 1 + Math.round(x.f.size / 40000), src: 'Upload', status: 'Processing', ver: 'v1', updated: D.NOW.toISOString(), by: D.ME, chunks: 0, size: kb(x.f.size), active: true };
          ds.unshift(nd); names.push(base);
          if (x.t) x.to.forEach(function (id) { ended += applyRel(k, nd, { t: x.t, to: id, art: x.t === 'amends' ? x.art : '' }); });
        });
        k.docs = ds.length; k.fresh = false;
        D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Uploaded', obj: 'Document', target: ok.length + ' files', v: 'Unpublished' });
        var job = startJob(k, 'Manual Upload · ' + ok.length + ' document' + (ok.length > 1 ? 's' : ''), names, 'Manual Upload');
        repl.forEach(function (d) { d.repl.to = job.id; var bj = D.JOBS.filter(function (y) { return y.id === d.repl.from; })[0]; if (bj) bj.docs.forEach(function (y) { if (y[0] === d.name) y[2] = 'Replaced by Job #' + job.id.replace('JOB-', ''); }); });
        U.toast(ok.length + ' files received for ' + k.name + '. Transformation Job #' + job.id + ' was created.' + (ended ? ' ' + ended + ' old document' + (ended > 1 ? 's' : '') + ' will expire when the Knowledge Base is published.' : ''), ['View progress', 'kb-' + k.id + '-construction']); APP.rerender();
      } }],

      mount: function (sc, close) {
        var inp = sc.querySelector('#up-f'), drop = sc.querySelector('[data-drop]'), box = sc.querySelector('[data-up-list]'), go = sc.querySelector('.modal-f .btn-p');
        if (SAMPLES[k.id]) drop.insertAdjacentHTML('afterend', '<div class="xs faint upz-s">Mock: <button type="button" class="lnk upf-lb" data-upsample>add sample files</button></div>');
        var ai = '<span class="upd-ai" title="Suggested by AI. Check before you upload.">' + I('spark') + '</span>';
        /* dropdown 1: relationship type (or, for a matching file, how to upload it) — native select, same style as dropdown 2 */
        function typeDd(x) {
          if (x.newT) return '<label class="upd"><input class="inp inp-sm" data-rnew="' + x.id + '" placeholder="New relationship type" aria-label="New relationship type" maxlength="40"></label>';
          return '<label class="upd' + (x.aiT ? ' is-ai' : '') + '">' + (x.aiT ? ai : '') + '<select class="sel sel-sm" data-rtype="' + x.id + '" aria-label="Relationship type"><option value="">New file</option>' + Object.keys(REL).map(function (t) { return '<option value="' + t + '"' + (t === x.t ? ' selected' : '') + '>' + esc(REL[t]) + '</option>'; }).join('') + '<option value="__new">+ Add relationship type…</option></select></label>';
        }
        /* dropdown 2: related documents — searchable, multi-select, selections as chips */
        function docDd(x) {
          var ds = x.to.map(function (id) { return docById(k, id); }).filter(Boolean);
          var val = ds.length ? '<span class="upd-chip"><span class="trunc">' + esc(ds[0].name) + '</span><span role="button" tabindex="0" data-rdx="' + x.id + ':' + ds[0].id + '" aria-label="Remove ' + esc(ds[0].name) + '">' + I('x') + '</span></span>' + (ds.length > 1 ? '<span class="upd-more">+' + (ds.length - 1) + '</span>' : '') : '<span class="faint trunc">Search and select related documents</span>';
          return '<div class="upd upd-docs' + (x.aiD && ds.length ? ' is-ai' : '') + '">' + (x.aiD && ds.length ? ai : '') + '<button type="button" class="sel sel-sm upd-btn" data-rdocs="' + x.id + '" aria-haspopup="listbox" aria-expanded="false">' + val + '</button></div>';
        }
        function cfg(x) {
          if (x.err) return '<div class="xs upf-n" style="color:var(--err)">' + I('alert') + '<span>' + esc(x.err) + '</span></div>';
          if (x.scan) return '<div class="upf-c"><span class="xs faint upf-scan">' + I('spark') + 'Reading the document…</span></div>';
          if (x.pend) return '<div class="upf-c"><label class="upd"><select class="sel sel-sm" data-umode="' + x.id + '" aria-label="Upload as"><option value="rep"' + (x.mode === 'rep' ? ' selected' : '') + '>Replace with this file</option><option value="skip"' + (x.mode === 'skip' ? ' selected' : '') + '>Keep the current one, skip this file</option></select></label><span class="xs faint upf-n">' + I('alert') + '<span>' + (x.ident ? (x.pend.busy ? 'Identical to the version processing' : 'Identical to the version waiting for review') : x.pend.busy ? 'Processing' : 'Waiting for chunk review') + (x.pend.id ? ' in Job #' + x.pend.id.replace('JOB-', '') : '') + ' · <button type="button" class="lnk upf-lb" data-upgo="' + (x.pend.id && (x.pend.busy || !x.ident) ? 'job-' + x.pend.id.replace('JOB-', '') : 'content') + '">' + (x.pend.busy ? 'View job' : x.ident ? 'Go to review' : 'View pending version') + '</button></span></span></div>';
          var nx = x.dup ? 'v' + ((parseInt(x.dup.ver.replace(/\D/g, ''), 10) || 0) + 1) : '';
          var dup = x.dup ? '<div class="upf-c"><label class="upd"><select class="sel sel-sm" data-umode="' + x.id + '" aria-label="Upload as"><option value="ver"' + (x.mode === 'ver' ? ' selected' : '') + '>New version (' + nx + ')</option><option value="new"' + (x.mode === 'new' ? ' selected' : '') + '>Upload as new document</option></select></label><span class="xs faint upf-n">' + I('alert') + '<span>Matches ' + esc(x.dup.name) + ' ' + esc(x.dup.ver) + '</span></span></div>' : '';
          if (x.dup && x.mode === 'ver') return dup;
          var note = x.t && REL_NOTE[x.t] && x.to.length ? '<div class="xs faint upf-n">' + I('alert') + '<span>' + REL_NOTE[x.t] + '</span></div>' : '';
          /* "New file" (no relationship type) needs no related document */
          return dup + '<div class="upf-c">' + typeDd(x) + (x.t ? docDd(x) : '') + '</div>' + note;
        }
        /* checks in order: format, empty, size per format, then files and total size per upload (counted in the order added) */
        function check() {
          var n = 0, tot = 0;
          files.forEach(function (x) {
            var e = ext(x.f), lim = UPMB[e];
            x.err = !lim ? 'Unsupported format. Only PDF, DOCX, JPG, JPEG and PNG are accepted' : !x.f.size ? 'Empty file (0 KB)' : x.f.size > lim * 1048576 ? 'Exceeds ' + lim + ' MB per file (' + kb(x.f.size) + ')' : '';
            if (!x.err && x.block) x.err = x.block;
            if (x.err) return;
            if (n + 1 > UPMAXN) { x.err = 'Exceeds ' + UPMAXN + ' files per upload; this file won\'t be uploaded'; return; }
            if (tot + x.f.size > UPMAXMB * 1048576) { x.err = 'Exceeds ' + UPMAXMB + ' MB per upload; this file won\'t be uploaded'; return; }
            n++; tot += x.f.size;
          });
          return files.filter(function (x) { return !x.err && !x.scan && !(x.pend && x.mode === 'skip'); }).length;
        }
        function list() {
          closePop(); var nOk = check();
          var pd = files.filter(function (x) { return x.pend && !x.err; }), nRep = pd.filter(function (x) { return x.mode === 'rep'; }).length, pj = pd.length && pd.every(function (x) { return x.pend.id === pd[0].pend.id; }) ? pd[0].pend.id : '';
          var sum = pd.length > 1 ? '<div class="upl-sum">' + I('alert') + '<span class="sm grow">' + pd.length + ' files are not finished yet' + (pj ? ' in Job #' + pj.replace('JOB-', '') : ' (processing or waiting for review)') + '</span><button type="button" class="btn btn-sm" data-upall="rep">Replace all</button><button type="button" class="btn btn-sm" data-upall="skip">Skip all</button></div>' : '';
          box.innerHTML = files.length ? sum + '<div class="upl-h"><b class="sm">Selected documents (' + files.length + ')</b><button type="button" class="lnk upf-lb sm" data-upclr>Clear all</button></div><div class="upl">' + files.map(function (x, i) {
            return '<div class="upf"><div class="upf-r"><span class="ftype">' + I('file') + '<b>' + esc(ext(x.f)) + '</b></span><span class="grow" style="min-width:0"><span class="trunc sm upf-nm">' + esc(x.f.name) + '</span><span class="xs faint">' + kb(x.f.size) + ' · ' + esc(ext(x.f)) + '</span></span><button type="button" class="btn btn-g btn-i btn-sm" data-uprm="' + i + '" aria-label="Remove ' + esc(x.f.name) + '">' + I('x') + '</button></div>' + cfg(x) + '</div>';
          }).join('') + '</div>' + (nRep ? '<div class="xs muted upl-rep">' + nRep + ' file' + (nRep > 1 ? 's' : '') + ' will replace the unfinished version</div>' : '') : '';
          go.textContent = nOk ? 'Upload (' + nOk + ')' : 'Upload';
        }
        function add(fs) {
          fs.forEach(function (f) {
            var x = { id: ++sid, f: f, scan: true, t: '', to: [], mode: 'ver' }; files.push(x);
            setTimeout(function () { var s = suggestRel(k, f.name.replace(/\.[^.]+$/, '')); x.scan = false; x.dup = s.dup; if (s.dup) { var bj = busyJob(k, s.dup); if (bj) x.pend = { id: bj.id, busy: bj }; else if (s.dup.status === 'Review') x.pend = pendJob(k, s.dup) || { id: '' }; if (x.pend) { x.ident = sameContent(f, s.dup); x.mode = 'rep'; } } x.t = s.t; x.to = s.to; x.art = s.art; x.aiT = !!s.t; x.aiD = !!s.to.length; if (sc.isConnected) list(); }, 700);
          });
          list();
        }
        /* related-documents popover: fixed to the dropdown so the scrolling list does not clip it */
        function closePop() { if (pop) { pop.el.remove(); var b = sc.querySelector('[data-rdocs="' + pop.x.id + '"]'); if (b) b.setAttribute('aria-expanded', 'false'); pop = null; } }
        function openPop(btn, x) {
          closePop();
          var el = document.createElement('div'); el.className = 'npop upd-pop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Related documents');
          el.innerHTML = '<label class="search"><span class="sr">Search documents</span>' + I('search') + '<input class="inp inp-sm" data-rq placeholder="Search documents" autocomplete="off"></label><div class="upd-l" role="listbox" aria-multiselectable="true"></div>';
          function fill(q) {
            q = (q || '').toLowerCase();
            el.querySelector('.upd-l').innerHTML = docs(k).filter(function (d) { return (!q || d.name.toLowerCase().indexOf(q) !== -1) && d.status !== 'Processing'; }).map(function (d) {
              var on = x.to.indexOf(d.id) !== -1;
              return '<label class="upd-o" role="option" aria-selected="' + on + '"><input type="checkbox" data-ro="' + d.id + '"' + (on ? ' checked' : '') + '><span class="grow trunc sm">' + esc(d.name) + '</span>' + (d.active ? '' : '<span class="xs faint">Hết hiệu lực</span>') + '</label>';
            }).join('') || '<div class="ac-empty">No documents match</div>';
          }
          fill(''); sc.appendChild(el);
          var r = btn.getBoundingClientRect(), h = el.offsetHeight; el.style.top = (r.bottom + 4 + h > innerHeight - 8 ? Math.max(8, r.top - 4 - h) : r.bottom + 4) + 'px'; el.style.left = r.left + 'px'; el.style.width = Math.max(320, r.width) + 'px';
          el.querySelector('[data-rq]').addEventListener('input', function (e) { fill(e.target.value); });
          el.addEventListener('change', function (e) {
            var id = e.target.getAttribute('data-ro'); if (!id) return;
            if (e.target.checked) { if (x.to.indexOf(id) === -1) x.to.push(id); } else x.to = x.to.filter(function (y) { return y !== id; });
            x.aiD = false; var q = el.querySelector('[data-rq]').value; var keep = pop; pop = null; list(); pop = keep; sc.appendChild(el); fill(q);
            var nb = sc.querySelector('[data-rdocs="' + x.id + '"]'); if (nb) nb.setAttribute('aria-expanded', 'true');
          });
          pop = { el: el, x: x }; btn.setAttribute('aria-expanded', 'true'); el.querySelector('[data-rq]').focus();
        }
        inp.onchange = function () { add([].slice.call(inp.files)); inp.value = ''; };
        drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('is-over'); });
        drop.addEventListener('dragleave', function () { drop.classList.remove('is-over'); });
        drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('is-over'); add([].slice.call(e.dataTransfer.files)); });
        sc.querySelector('.modal-b').addEventListener('scroll', closePop);
        sc.addEventListener('change', function (e) {
          var t = e.target, x;
          if (t.matches('[data-rtype]') && t.value === '__new') { x = byId(t.getAttribute('data-rtype')); x.newT = true; list(); var ni = sc.querySelector('[data-rnew="' + x.id + '"]'); if (ni) ni.focus(); return; }
          if (t.matches('[data-rtype]')) { x = byId(t.getAttribute('data-rtype')); x.t = t.value; x.aiT = false; if (!x.t) { x.to = []; x.aiD = false; } list(); }
          else if (t.matches('[data-umode]')) { x = byId(t.getAttribute('data-umode')); x.mode = t.value; list(); }
        });
        sc.addEventListener('mousedown', function (e) { if (pop && !pop.el.contains(e.target) && !e.target.closest('[data-rdocs]')) closePop(); });
        sc.addEventListener('click', function (e) {
          var b, p;
          if (pop && pop.el.contains(e.target)) return;
          if (e.target.closest('[data-upsample]')) { add(SAMPLES[k.id].map(function (s) { return { name: s[0], size: s[1] }; })); return; }
          if (e.target.closest('[data-upclr]')) { files = []; list(); return; }
          if ((b = e.target.closest('[data-upall]'))) { files.forEach(function (x) { if (x.pend) x.mode = b.getAttribute('data-upall'); }); list(); return; }
          if ((b = e.target.closest('[data-upgo]'))) { close(); location.hash = 'kb-' + k.id + '-' + b.getAttribute('data-upgo'); return; }
          if ((b = e.target.closest('[data-uprm]'))) { files.splice(+b.getAttribute('data-uprm'), 1); list(); return; }
          if ((b = e.target.closest('[data-rdx]'))) { e.preventDefault(); p = b.getAttribute('data-rdx').split(':'); var x = byId(p[0]); x.to = x.to.filter(function (y) { return y !== p[1]; }); x.aiD = false; list(); return; }
          if ((b = e.target.closest('[data-rdocs]'))) { if (pop && pop.x.id === +b.getAttribute('data-rdocs')) closePop(); else openPop(b, byId(b.getAttribute('data-rdocs'))); return; }
        });
        sc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop) { e.stopPropagation(); closePop(); } }, true);
        /* a typed relationship type is added to the list for every file (and later uploads) and selected for this file; Escape or an empty value cancels */
        function saveNew(el, keep) {
          var x = byId(el.getAttribute('data-rnew')); if (!x || !x.newT) return;
          var v = keep ? el.value.trim() : '', key = Object.keys(REL).filter(function (t) { return REL[t].toLowerCase() === v.toLowerCase(); })[0];
          if (v && !key) { key = 'c_' + Date.now().toString(36); REL[key] = v; REL_IN[key] = v; U.toast('Relationship type "' + v + '" added'); }
          x.newT = false; if (key) { x.t = key; x.aiT = false; } list();
        }
        sc.addEventListener('keydown', function (e) { var el = e.target; if (!el.matches || !el.matches('[data-rnew]')) return; if (e.key === 'Enter') { e.preventDefault(); saveNew(el, true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); saveNew(el, false); } }, true);
        sc.addEventListener('focusout', function (e) { if (e.target.matches && e.target.matches('[data-rnew]')) saveNew(e.target, true); });
      } });
  }
  /* ---------- jobs ---------- */
  /* job kinds (see KINDS): ingest › user reviews chunks › index (indexing ∥ lexical graph) › user reviews lexical graph;
     semantic runs when an ontology is applied; graph re-runs after instance edits. opt: { layer, edit } */
  /* checked again on click: files whose document already has a newer job are left out; a cancelled document goes back to processing */
  function fresh(k, j0, names) {
    var ok = names.filter(function (n) { return !j0 || !newerJob(k, j0, n); });
    if (ok.length < names.length) U.toast((names.length - ok.length) + ' file' + (names.length - ok.length > 1 ? 's' : '') + ' already in a newer job, not started again');
    docs(k).forEach(function (d) { if (ok.indexOf(d.name) !== -1 && d.status === 'Cancelled') { d.status = 'Processing'; d.repl = null; } });
    return ok;
  }
  /* rerun from a job: a file whose chunk or graph result was cancelled starts again from step 1 (new ingest job); the others keep the old job's type */
  function redoRun(k, j0, names) {
    names = fresh(k, j0, names); if (!names.length) return 0;
    var gate = names.filter(function (n) { var d = docs(k).filter(function (y) { return y.name === n; })[0]; return d && (d.gx || []).indexOf(j0.id) !== -1; }), rest = names.filter(function (n) { return gate.indexOf(n) === -1; });
    docs(k).forEach(function (d) { if (gate.indexOf(d.name) !== -1 && d.status !== 'Processing') { d.ver = 'v' + ((parseInt(String(d.ver).replace(/\D/g, ''), 10) || 0) + 1); d.status = 'Processing'; } });
    function go(ns, kind) { if (ns.length) startJob(k, 'Rerun · ' + ns.length + ' document' + (ns.length > 1 ? 's' : ''), ns, 'Manual', kind, kind === j0.kind ? { layer: j0.layer } : null); }
    go(rest, j0.kind); go(gate, 'ingest');
    return names.length;
  }
  /* a chunk or graph result is cancelled: the document counts as cancelled in that job. A new document becomes Cancelled; a document with an earlier version keeps that version */
  function dropRun(d, jid) {
    d.gx = (d.gx || []).concat(jid); d.cstage = '';
    var v = parseInt(String(d.ver).replace(/\D/g, ''), 10) || 1;
    if (v > 1) { d.ver = 'v' + (v - 1); d.status = 'Published'; } else { d.status = 'Cancelled'; d.chunks = 0; }
  }
  function startJob(k, name, names, trig, kind, opt) {
    var j = { id: 'JOB-' + (1290 + D.JOBS.length + D.HIST.length - 9), name: name, trig: trig, by: D.ME, start: D.NOW.toISOString(), prog: 0, kb: k.id, kind: kind || 'ingest', docs: names.map(function (n) { return [n, 'Queued']; }) };
    if (opt) { j.layer = opt.layer; j.edit = opt.edit; }
    D.JOBS.unshift(j); return j;
  }
  var STEPS = ['Queued', 'Parsing', 'Chunking', 'Extracting', 'Done'];
  /* jobs run in parallel, also jobs of the same KB */
  /* what happens when a job finishes: the next step waits for the user */
  function finish(j) {
    var kid = j.kb || 'credit', names = j.docs.filter(function (x) { return x[1] !== 'Cancelled'; }).map(function (x) { return x[0]; }), n = names.length, G = D.KG;
    function each(fn) { (D.DOCS[kid] || []).forEach(function (d) { if (names.indexOf(d.name) !== -1) fn(d); }); }
    var noti = { id: Date.now(), at: D.NOW.toISOString(), type: 'processing', ic: 'ok', unread: true, kb: kid };
    if (j.kind === 'ingest') {
      each(function (d) { if (d.status === 'Processing' || d.status === 'Queued' || d.status === 'Published') { d.status = 'Review'; d.chunks = d.chunks || 20 + d.pages * 6; } });
      noti.t = 'Chunks ready for review: ' + j.name; noti.d = 'Steps 1–3 finished. Review the chunks in Content & Chunks, then confirm to run indexing and the lexical graph.'; noti.go = 'content';
    } else if (j.kind === 'index') {
      each(function (d) { if (d.cstage === 'running') d.cstage = j.edit ? 'ready' : ''; if (d.status === 'Processing') d.status = 'Published'; if (!j.edit && window.KCLEX) window.KCLEX(d); });
      G.lex.docs = (G.lex.st === 'review' && G.lex.docs ? G.lex.docs : []).concat(names.filter(function (x) { return !G.lex.docs || G.lex.docs.indexOf(x) === -1; })); G.lex.st = 'review';
      noti.t = 'Lexical graph ready for review'; noti.d = n + ' document' + (n > 1 ? 's' : '') + (j.edit ? ' re-indexed after a chunk edit' : ' indexed') + '. Review the Lexical layer in Knowledge Correction and approve it.'; noti.go = 'correction';
    } else {
      var L = G[j.layer || 'sem']; L.st = 'review'; L.job = null;
      if (j.kind === 'semantic' && window.KCFILL) window.KCFILL();
      noti.t = (j.layer === 'lex' ? 'Lexical' : 'Semantic') + ' graph ready for review'; noti.d = 'Review the instances in Knowledge Correction and approve them.'; noti.go = 'correction';
    }
    D.NOTI.unshift(noti);
    U.toast(noti.t, [noti.go === 'content' ? 'Review chunks' : 'Review graph', 'kb-' + kid + '-' + noti.go]);
  }
  setInterval(function () {
    D.JOBS.slice().forEach(function (j) {
      j.prog = Math.min(100, j.prog + 4);
      var n = j.docs.length;
      j.docs.forEach(function (d, i) { if (d[1] === 'Cancelled') return; var p = j.prog / 100 * n - i; d[1] = p >= 1 ? 'Done' : p > .66 ? 'Extracting' : p > .33 ? 'Chunking' : p > 0 ? 'Parsing' : 'Queued'; });
      if (j.prog >= 100) {
        D.JOBS.splice(D.JOBS.indexOf(j), 1);
        D.HIST.unshift({ id: j.id, kb: j.kb, name: j.name, kind: j.kind, layer: j.layer, edit: j.edit, wait: j.kind === 'ingest' ? 'chunks' : j.kind === 'index' ? 'lex' : j.layer || 'sem', st: 'Completed', n: n, ok: n, start: j.start, dur: Math.round(n * 0.8) + 'm ' + (10 + n * 7) % 60 + 's', by: j.by, docs: j.docs });
        finish(j);
        if (APP.refreshChrome) APP.refreshChrome();
      }
    });
  }, 1500);
  /* publish a new KB version for graph or ontology changes; CLOG entries of that layer move into it */
  function release(k, note, chg, comp, layer) {
    var next = bump(k.ver);
    D.CLOG.forEach(function (c) { if (c.v === 'Unpublished' && layer && c.layer === layer) c.v = next; });
    if (k.id === 'credit') { D.VERS.forEach(function (v) { if (v.st === 'Current') v.st = 'Archived'; }); D.VERS.unshift({ v: next, at: D.NOW.toISOString(), by: D.ME, st: 'Current', note: note, chg: chg, comp: comp, ch: { docs: '~0', ents: '~' + chg.filter(function (c) { return c[2] === 'Entity'; }).length, rels: '~' + chg.filter(function (c) { return c[2] === 'Relationship'; }).length } }); }
    D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Published', obj: 'Version', target: next, v: next });
    k.ver = next; k.updated = D.NOW.toISOString(); settleEnds(k, true);
    D.ACT.unshift({ at: D.NOW.toISOString(), kb: k.id, by: D.ME, type: 'Publish', t: 'Published version ' + next });
    return next;
  }

  /* ---------- Document Detail ---------- */
  var DOCTAB = 'preview', PV = { q: '', i: 0, z: 100, p: 1 }, MEDIT = null, DVSEL = null, EEDIT = false;
  /* sample original document: the chunks laid out on 3 pages */
  var DPAGES = [['CH-001', 'CH-002'], ['CH-003', 'CH-004', 'CH-005'], ['CH-006', 'CH-007', 'CH-008']];
  /* document version history (sample, derived from the document's version number) */
  var DV_NOTE = ['Cập nhật ngưỡng điều chỉnh hạn mức theo bản gốc (Điều 9)', 'Sửa ngày hiệu lực bị OCR sai (Điều 11), thêm tag Thẩm định tín dụng', 'Tải bản gốc mới, parse và chunk tự động'];
  var DV_COMP = [['Parsed Content', 'Chunk'], ['Metadata', 'Parsed Content'], ['Original file', 'Parsed Content', 'Chunk']];
  var DV_PROC = ['Re-chunking 1 chunk, re-embedding 1 chunk, re-indexing', 'Re-indexing metadata and 1 chunk', 'Parsing, chunking, embedding and indexing'];
  var DV_KG = [
    [['Biến động doanh thu', 'Entity', 'Edit', 'ngưỡng: 25%', 'ngưỡng: 20%', 'CH-005'], ['Điều 9 — dựa trên → Biến động doanh thu', 'Relationship', 'Edit', 'ngưỡng: 25%', 'ngưỡng: 20%', 'CH-005']],
    [['Điều 11. Phân cấp phê duyệt', 'Entity', 'Edit', 'hiệu lực: 01/07/2025', 'hiệu lực: 01/07/2026', 'CH-006']],
    [['Hạn mức tín dụng SME', 'Entity', 'Add', '—', 'tỷ lệ: 15% vốn tự có', 'CH-003'], ['Hội đồng tín dụng — phê duyệt → Khoản vay > 50 tỷ', 'Relationship', 'Add', '—', '—', 'CH-007']]
  ];
  function docVers(d) {
    var n = parseInt((d.ver.match(/\d+/) || [1])[0], 10), cur = n, out = [];
    if (d.draft) out.push({ v: 'Draft', st: 'Draft', at: d.updated, by: d.by, note: 'Bản nháp: chỉnh sửa metadata và nội dung chưa xác nhận', comp: ['Metadata'], proc: 'Waiting for confirmation', kg: [] });
    for (var i = cur; i >= 1; i--) { var t = i === 1 ? 2 : i % 2; out.push({ v: 'v' + i, st: i === cur ? 'Current' : 'Archived', at: D.ago(4000 * (cur - i + 1) + 300), by: i % 2 ? d.by : 'lh', g: 'g' + (i + 2), note: DV_NOTE[t], comp: DV_COMP[t], proc: DV_PROC[t], kg: DV_KG[t] }); }
    return out;
  }
  var CHG = { Add: 'ok', Edit: 'info', Delete: 'err' };
  /* ----- Original-document viewer (read only): search, paging, zoom, download.
     Shared by Document Detail > Preview (page scroll) and Content & Chunks > Parsed content (opt.box: own scroll box). ----- */
  function viewer(d, S, host, opt) {
    host._vw = { d: d, S: S, opt: opt };
    function pagesHtml() {
      var n = 0, q = S.q.trim().toLowerCase();
      function hl(t) {
        if (!q) return esc(t);
        var out = '', low = t.toLowerCase(), i = 0, j;
        while ((j = low.indexOf(q, i)) !== -1) { out += esc(t.slice(i, j)) + '<mark class="dv-hit' + (n === S.i ? ' is-cur' : '') + '" data-hit="' + n + '">' + esc(t.slice(j, j + q.length)) + '</mark>'; n++; i = j + q.length; }
        return out + esc(t.slice(i));
      }
      var html = DPAGES.map(function (ids, pi) {
        return '<div class="dv-page" data-page="' + (pi + 1) + '">' + (pi === 0 ? '<h2>' + hl(d.name.toUpperCase()) + '</h2><p class="dv-sub">' + hl('Số: 2045/2026/QĐ-TGĐ · Hà Nội, ngày 15 tháng 06 năm 2026') + '</p>' : '') +
          ids.map(function (id) { var c = D.CHUNKS.filter(function (x) { return x.id === id; })[0]; return '<h3>' + hl(c.h) + '</h3><p>' + hl(c.t) + '</p>'; }).join('') + '<div class="dv-pno">Page ' + (pi + 1) + ' / ' + DPAGES.length + '</div></div>';
      }).join('');
      return { html: html, n: n };
    }
    var pg = pagesHtml();
    if (S.i >= pg.n) S.i = 0;
    host.innerHTML = '<section class="panel dv' + (opt.box ? ' is-box' : '') + '"><div class="dv-bar"><span class="ftype">' + I('file') + '<b>' + esc(d.type) + '</b></span><b class="sm">' + (opt.title || 'Original document') + '</b><span class="pill">Read only</span><span class="grow"></span>' +
      '<label class="search dv-q"><span class="sr">Search in document</span>' + I('search') + '<input class="inp inp-sm" data-dvq placeholder="Search in document" value="' + esc(S.q) + '"></label><span class="xs muted dv-n">' + (S.q.trim() ? (pg.n ? (S.i + 1) + ' / ' + pg.n : 'No matches') : '') + '</span>' +
      '<button type="button" class="btn btn-g btn-i btn-sm" data-dvhit="-1" aria-label="Previous match"' + (pg.n ? '' : ' disabled') + '>' + I('chevl') + '</button><button type="button" class="btn btn-g btn-i btn-sm" data-dvhit="1" aria-label="Next match"' + (pg.n ? '' : ' disabled') + '>' + I('chevr') + '</button><span class="dv-sep"></span>' +
      '<button type="button" class="btn btn-g btn-i btn-sm" data-dvpg="-1" aria-label="Previous page">' + I('chevl') + '</button><span class="sm tnum" data-dvp>' + S.p + ' / ' + DPAGES.length + '</span><button type="button" class="btn btn-g btn-i btn-sm" data-dvpg="1" aria-label="Next page">' + I('chevr') + '</button><span class="dv-sep"></span>' +
      '<button type="button" class="btn btn-g btn-i btn-sm" data-dvz="-10" aria-label="Zoom out"' + (S.z <= 50 ? ' disabled' : '') + '>' + I('minus') + '</button><span class="sm tnum" style="min-width:42px;text-align:center">' + S.z + '%</span><button type="button" class="btn btn-g btn-i btn-sm" data-dvz="10" aria-label="Zoom in"' + (S.z >= 200 ? ' disabled' : '') + '>' + I('plus') + '</button><span class="dv-sep"></span>' +
      '<span class="dv-br"></span><button type="button" class="btn btn-sm" data-dvdl aria-label="Download">' + I('download') + '<span class="dv-dlt">Download</span></button></div>' +
      '<div class="dv-pages" style="--z:' + (S.z / 100) + '">' + pg.html + '</div></section>';
    var box = host.querySelector('.dv-pages'), sc = opt.box ? box : opt.scroller;
    var cur = host.querySelector('.dv-hit.is-cur');
    if (cur && S.q.trim()) { if (opt.box) box.scrollTop = cur.offsetTop - box.offsetTop - 60; else cur.scrollIntoView({ block: 'center' }); }
    function onScroll() {
      if (!host.isConnected || (opt.live && !opt.live())) { sc.removeEventListener('scroll', onScroll); return; }
      var ps = host.querySelectorAll('[data-page]'), top = sc.getBoundingClientRect().top + (opt.box ? 40 : 140), p = 1, el = host.querySelector('[data-dvp]');
      ps.forEach(function (x) { if (x.getBoundingClientRect().top <= top) p = +x.getAttribute('data-page'); });
      if (el && p !== S.p) { S.p = p; el.textContent = p + ' / ' + DPAGES.length; }
    }
    if (host._vwScroll) host._vwScroll.el.removeEventListener('scroll', host._vwScroll.fn);
    host._vwScroll = { el: sc, fn: onScroll }; sc.addEventListener('scroll', onScroll);
    if (host._vwBound) return;
    host._vwBound = true;
    function re() { var v = host._vw; viewer(v.d, v.S, host, v.opt); }
    host.addEventListener('input', function (e) {
      if (!e.target.hasAttribute('data-dvq')) return;
      var S2 = host._vw.S, pos = e.target.selectionStart; S2.q = e.target.value; S2.i = 0; re();
      var qi = host.querySelector('[data-dvq]'); qi.focus(); qi.setSelectionRange(pos, pos);
    });
    host.addEventListener('keydown', function (e) { if (e.target.hasAttribute('data-dvq') && e.key === 'Enter') { e.preventDefault(); var b = host.querySelector('[data-dvhit="' + (e.shiftKey ? -1 : 1) + '"]'); if (b && !b.disabled) b.click(); } });
    host.addEventListener('click', function (e) {
      var b, S2 = host._vw.S;
      if (!host.querySelector('.dv')) return;
      if ((b = e.target.closest('[data-dvhit]'))) { var n = host.querySelectorAll('.dv-hit').length; S2.i = (S2.i + (+b.getAttribute('data-dvhit')) + n) % n; re(); return; }
      if ((b = e.target.closest('[data-dvpg]'))) {
        S2.p = Math.min(DPAGES.length, Math.max(1, S2.p + (+b.getAttribute('data-dvpg'))));
        var pgEl = host.querySelector('[data-page="' + S2.p + '"]'), bx = host.querySelector('.dv-pages');
        if (host._vw.opt.box) bx.scrollTop = pgEl.offsetTop - bx.offsetTop; else pgEl.scrollIntoView({ block: 'start' });
        host.querySelector('[data-dvp]').textContent = S2.p + ' / ' + DPAGES.length; return;
      }
      if ((b = e.target.closest('[data-dvz]'))) { S2.z = Math.min(200, Math.max(50, S2.z + (+b.getAttribute('data-dvz')))); re(); return; }
      if (e.target.closest('[data-dvdl]')) { U.toast('Downloading ' + host._vw.d.name + '.' + host._vw.d.type.toLowerCase()); }
    });
  }
  function docDetail(r) {
    var k = r.kb, d = docs(k).filter(function (x) { return x.id === r.doc; })[0], ed = canEdit(k);
    if (!d) return { crumb: 'Not found', html: '<div class="panel empty"><b>Document not found</b><span class="sm">It may have been removed.</span><a class="btn btn-sm" href="#kb-' + k.id + '-sources">Back to Sources</a></div>' };
    if (r.doc !== docDetail.last) { docDetail.last = r.doc; PV = { q: '', i: 0, z: 100, p: 1 }; MEDIT = null; DVSEL = null; EEDIT = false; }
    var tabs = [['preview', 'Preview'], ['metadata', 'Metadata'], ['history', 'History']];
    if (!tabs.some(function (t) { return t[0] === DOCTAB; })) DOCTAB = 'preview';
    var endBy = (d.inl || []).filter(function (l) { return REL_END[l.t]; })[0], amBy = (d.inl || []).filter(function (l) { return l.t === 'amends'; });
    var pend = d.endAt && docById(k, d.endAt.by);
    var h = (pend ? '<div class="panel row" style="padding:10px 14px;background:var(--info-soft);border-color:transparent;color:var(--info)">' + I('clock') + '<span class="sm grow" style="color:var(--fg)">' + REL_IN[d.endAt.t] + ' ' + relLink(k, pend) + '. ' + endLabel(d) + '.' + (d.endAt.date ? ' Until then it stays Hiệu lực and is used in search, Q&amp;A and APIs.' : '') + '</span>' + (ed && !d.endAt.date ? '<button type="button" class="btn btn-sm" data-dsetend>Set date</button>' : '') + '</div>' : '') +
      (endBy && !pend && !d.active ? '<div class="panel row" style="padding:10px 14px;background:var(--sunken);border-color:transparent;color:var(--fg-2)">' + I('alert') + '<span class="sm grow" style="color:var(--fg)">' + REL_IN[endBy.t] + ' ' + relLink(k, docById(k, endBy.from)) + '. ' + (d.ended ? 'Expired from ' + U.date(d.ended.on) + '. ' : '') + 'This document is Hết hiệu lực and is no longer used in search, Q&amp;A and APIs.</span></div>' : '') +
      (amBy.length ? '<div class="panel row" style="padding:10px 14px;background:var(--info-soft);border-color:transparent;color:var(--info)">' + I('link') + '<span class="sm grow" style="color:var(--fg)">' + 'Amended by ' + amBy.map(function (l) { return relLink(k, docById(k, l.from)) + (l.art ? ' (' + esc(l.art) + ')' : ''); }).join(', ') + '. Parts of this document may no longer apply.</span></div>' : '') +
      (d.draft ? '<div class="panel row" style="padding:10px 14px;background:var(--warn-soft);border-color:transparent;color:var(--warn)">' + I('edit') + '<span class="sm grow" style="color:var(--fg)">You are viewing a draft. Search and APIs keep using the version in use until you confirm the changes and the Knowledge Base is published.</span></div>' : '') +
      (d.err ? '<div class="panel row" style="padding:10px 14px;background:var(--err-soft);border-color:transparent;color:var(--err)">' + I('alert') + '<span class="sm grow" style="color:var(--fg)">' + esc(d.err) + '</span>' + (ed ? '<button type="button" class="btn btn-sm" data-dre>Reprocess with OCR</button>' : '') + '</div>' : '') +
      '<div class="tabs" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" data-dt="' + t[0] + '" aria-selected="' + (DOCTAB === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div><div data-dbody></div>';
    return { crumb: d.name, doc: d, html: h, mount: function (root) {
      var body = root.querySelector('[data-dbody]'), scroller = document.getElementById('content');
      /* ----- Preview: the original file, read only, with search, zoom, paging and download ----- */
      function preview() { viewer(d, PV, body, { scroller: scroller, live: function () { return root.isConnected && DOCTAB === 'preview'; } }); }
      /* ----- Metadata: view, edit and remove values; formats come from Metadata Definition ----- */
      function mval(m, v) { if (!v) return '<span class="faint">Not set</span>'; if (m.t === 'List') return v.split(',').map(function (x) { return '<span class="tag kvtag">' + esc(x.trim()) + '</span>'; }).join(''); if (m.t === 'Date') return U.date(v); return esc(v); }
      function mctl(m, v) {
        if (m.t === 'Enum') return '<select class="sel" id="me-v" aria-label="' + esc(m.n) + '"><option value="">Select…</option>' + m.opts.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
        return '<input class="inp" id="me-v" aria-label="' + esc(m.n) + '" type="' + (m.t === 'Date' ? 'date' : m.t === 'Number' ? 'number' : 'text') + '" value="' + esc(v) + '"' + (m.t === 'List' ? ' placeholder="Separate values with commas"' : '') + '>';
      }
      function metadata() {
        var shown = D.META.filter(function (m) { return m.req || D.DOCMETA[m.k] || MEDIT === m.k; }), free = D.META.filter(function (m) { return !m.req && !D.DOCMETA[m.k] && MEDIT !== m.k; });
        var sys = [['Document ID', '<span class="mono">DOC-' + String(1020 + parseInt(d.id.replace(/\D/g, ''), 10)).padStart(5, '0') + '</span>'], ['Version', '<span class="ver">' + esc(d.ver) + '</span>'], ['Knowledge Base', esc(k.name)], ['Source', esc(d.src)], ['Pages', d.pages], ['File size', esc(d.size)], ['Updated', window.UPF(d.updated)], ['Updated by', esc(U.user(d.by).name)]];
        var lk = (d.links || []).map(function (l) { return [REL[l.t], l.to, l.art]; }).concat((d.inl || []).map(function (l) { return [REL_IN[l.t], l.from, l.art]; })).filter(function (l) { return docById(k, l[1]); });
        var rel = d.endAt || d.ended, ra = rel && docById(k, rel.by);
        if (ra) {
          sys.push([REL_IN[rel.t], relLink(k, ra) + (rel.at ? '<div class="xs faint">Set on ' + window.UPF(rel.at) + ' · ' + esc(U.user(rel.who).name) + '</div>' : '')]);
          sys.push(['Expires from', d.endAt && EEDIT ? '<span class="row" style="gap:6px;flex-wrap:wrap"><input class="inp inp-sm" type="date" id="ee-v" aria-label="Expires from" value="' + esc(d.endAt.date) + '" style="width:auto"><button type="button" class="btn btn-g btn-sm" data-eecancel>Cancel</button><button type="button" class="btn btn-p btn-sm" data-eesave>Save</button></span><div class="xs faint">Leave empty to expire when the Knowledge Base is published.</div>'
            : d.endAt ? '<span class="row" style="gap:6px">' + (d.endAt.date ? U.date(d.endAt.date) : '<span class="faint">When the Knowledge Base is published</span>') + (ed ? '<button type="button" class="btn btn-g btn-i btn-sm" data-eeedit aria-label="Edit Expires from" title="Edit">' + I('edit') + '</button>' : '') + '</span>'
            : '<span class="row" style="gap:6px">' + U.date(d.ended.on) + '<span class="lockb" title="The document has expired. The date can no longer be changed.">' + I('lock') + '</span></span>']);
        }
        if (lk.length) sys.push(['Linked documents', lk.map(function (l) { return '<div>' + l[0] + ' · ' + relLink(k, docById(k, l[1])) + (l[2] ? ' (' + esc(l[2]) + ')' : '') + '</div>'; }).join('')]);
        body.innerHTML = '<section class="panel"><div class="panel-h"><div class="grow"><h2 class="sec">Document metadata</h2><div class="xs faint">' + shown.length + ' fields · formats from <a class="lnk" href="#kb-' + k.id + '-metadata">Metadata Definition</a></div></div>' + (ed ? '<button type="button" class="btn btn-sm" data-madd2' + (free.length ? '' : ' disabled') + '>' + I('plus') + 'Add metadata</button>' : '') + '</div>' +
          '<div class="panel-b"><div class="mgrid">' + shown.map(function (m) {
            var v = D.DOCMETA[m.k] || '';
            if (MEDIT === m.k) return '<div class="mrow2 is-edit"><div class="ml">' + esc(m.n) + (m.req ? ' <span class="req-dot" title="Required">*</span>' : '') + '<span class="xs faint">' + m.t + '</span></div><div class="mv">' + mctl(m, v) + '<span class="ferr" data-merr2></span></div><div class="ma"><button type="button" class="btn btn-g btn-sm" data-mcancel>Cancel</button><button type="button" class="btn btn-p btn-sm" data-msave2="' + m.k + '">Save</button></div></div>';
            return '<div class="mrow2"><div class="ml">' + esc(m.n) + (m.req ? ' <span class="req-dot" title="Required">*</span>' : '') + '</div><div class="mv">' + mval(m, v) + '</div><div class="ma">' + (ed ? '<button type="button" class="btn btn-g btn-i btn-sm" data-medit="' + m.k + '" aria-label="Edit ' + esc(m.n) + '" title="Edit">' + I('edit') + '</button>' + (m.req ? '<span class="lockb" title="Required field. It can be edited but not removed.">' + I('lock') + '</span>' : '<button type="button" class="btn btn-g btn-i btn-sm" data-mrm2="' + m.k + '" aria-label="Remove ' + esc(m.n) + '" title="Remove">' + I('trash') + '</button>') : '') + '</div></div>';
          }).join('') + '</div></div></section>' +
          '<section class="panel"><div class="panel-h"><div class="grow"><h2 class="sec">System information</h2><div class="xs faint">Set by ECP. Read only' + (d.endAt && ed ? ', except Expires from' : '') + '.</div></div></div><div class="panel-b"><dl class="kv">' + sys.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl></div></section>';
        var inp = body.querySelector('#me-v'); if (inp) inp.focus();
      }
      /* ----- History: version timeline and what changed in each version ----- */
      function history() {
        var vs = docVers(d), sel = vs.filter(function (v) { return v.v === DVSEL; })[0] || vs[0];
        var stl = function (v) { return v.st === 'Draft' ? U.st('Draft') : U.st('Published') + (v.st === 'Current' ? '<span class="xs muted">Current</span>' : ''); };
        var act = [['Publish ' + sel.v + ': ' + sel.comp.join(', '), 'Version', sel.at]].concat(sel.comp.map(function (c, i) { return [c === 'Metadata' ? 'Edited metadata fields' : c === 'Original file' ? 'Uploaded a new original file' : c === 'Chunk' ? 'Edited content of 1 chunk' : 'Updated parsed content', c, new Date(new Date(sel.at).getTime() - (i + 1) * 9 * 60000).toISOString()]; }));
        if (sel.st === 'Draft') act.shift();
        body.innerHTML = (d.vlog && d.vlog.length ? '<section class="panel" style="margin-bottom:16px"><div class="panel-h"><h2 class="sec grow">Relationships and validity</h2></div><div class="list">' + d.vlog.map(function (a) { return '<div class="li" style="padding:9px 16px;flex-direction:column;align-items:flex-start;gap:2px"><span class="sm">' + esc(a.txt) + '</span><span class="xs faint">' + esc(U.user(a.by).name) + ' · ' + window.UPF(a.at) + '</span></div>'; }).join('') + '</div></section>' : '') +
          '<div class="split l vsplit"><section class="panel" style="padding:8px"><div class="panel-h" style="padding:6px 8px 10px"><h2 class="sec grow">Version history</h2></div><ol class="tl">' + vs.map(function (v) {
            return '<li class="' + (v === sel ? 'is-sel ' : '') + (v.st === 'Current' ? 'is-cur' : '') + '"><span class="pt"></span><button type="button" data-dvs="' + v.v + '"><span class="row wrap" style="gap:6px"><b class="mono" style="font-size:13px">' + v.v + '</b>' + (v.g ? '<span class="xs faint">· ' + v.g + '</span>' : '') + stl(v) + '</span><span class="xs faint">' + window.UPF(v.at) + ' · ' + esc(U.user(v.by).name) + '</span><span class="sm">' + esc(v.note) + '</span></button></li>';
          }).join('') + '</ol></section>' +
          '<section class="panel"><div class="panel-h" style="flex-wrap:wrap"><div class="grow"><h2 class="sec">Version ' + sel.v + '</h2><div class="xs faint">' + window.UPF(sel.at) + ' · ' + esc(U.user(sel.by).name) + '</div></div>' + (sel.st === 'Draft' ? U.st('Draft') : U.st('Published', sel.st === 'Current' ? 'Published · Current' : 'Published')) + '</div>' +
          '<div class="panel-b" style="display:flex;flex-direction:column;gap:16px"><p style="margin:0">' + esc(sel.note) + '</p>' +
          '<dl class="dl" style="grid-template-columns:150px 1fr"><dt>Changed components</dt><dd>' + sel.comp.join(', ') + '</dd><dt>Processed</dt><dd>' + esc(sel.proc) + '</dd><dt>Knowledge Graph</dt><dd>' + (sel.g ? '<span class="mono">' + sel.g + '</span>' : '<span class="faint">Built when the draft is published</span>') + '</dd></dl>' +
          (sel.st !== 'Draft' ? '<p class="xs faint" style="margin:-6px 0 0">Published versions are read only. Edit the document to create a new draft.</p>' : '') +
          (sel.kg.length ? '<div><h3 class="sub" style="margin-bottom:8px">Knowledge Graph changes · ' + sel.v + ' · ' + sel.g + '</h3><div class="tbl-wrap" style="border:1px solid var(--line);border-radius:10px"><table class="tbl"><thead><tr><th>Object</th><th>Change</th><th>Before</th><th>After</th><th>Evidence</th></tr></thead><tbody>' + sel.kg.map(function (x) {
            return '<tr><td style="min-width:200px"><div>' + esc(x[0]) + '</div><div class="xs faint">' + x[1] + '</div></td><td><span class="pill ' + CHG[x[2]] + '">' + x[2] + '</span></td><td class="sm muted">' + esc(x[3]) + '</td><td class="sm">' + esc(x[4]) + '</td><td><span class="mono">' + x[5] + '</span></td></tr>';
          }).join('') + '</tbody></table></div></div>' : '') +
          (vs.length > 1 ? '<div class="row wrap" style="gap:8px"><span class="sm muted">Compare with</span><select class="sel sel-sm" id="dv-cmp" aria-label="Compare with version"><option value="">Choose a version…</option>' + vs.filter(function (v) { return v !== sel; }).map(function (v) { return '<option>' + v.v + '</option>'; }).join('') + '</select></div>' : '') +
          '<div><h3 class="sub" style="margin-bottom:6px">Changes in this version (' + act.length + ')</h3><div class="list" style="border:1px solid var(--line);border-radius:10px">' + act.map(function (a) { return '<div class="li" style="padding:9px 12px;flex-direction:column;align-items:flex-start;gap:2px"><span class="sm">' + esc(a[0]) + '</span><span class="xs faint">' + a[1] + ' · ' + esc(U.user(sel.by).name) + ' · ' + window.UPF(a[2]) + '</span></div>'; }).join('') + '</div><a class="lnk sm" style="display:inline-block;margin-top:8px" href="#kb-' + k.id + '-versions" data-gologs>Open in change log</a></div></div></section></div>';
      }
      function draw() {
        root.querySelectorAll('[data-dt]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-dt') === DOCTAB); });
        if (DOCTAB === 'preview') preview(); else if (DOCTAB === 'metadata') metadata(); else history();
      }
      draw();
      root.addEventListener('change', function (e) { if (e.target.id === 'dv-cmp' && e.target.value) compare(d); });
      root.addEventListener('keydown', function (e) { if (e.target.id === 'me-v' && e.key === 'Enter') { var s = body.querySelector('[data-msave2]'); if (s) s.click(); } if (e.target.id === 'me-v' && e.key === 'Escape') { MEDIT = null; metadata(); } });
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-dt]'))) { DOCTAB = b.getAttribute('data-dt'); MEDIT = null; EEDIT = false; draw(); return; }
        if (e.target.closest('[data-dsetend]')) { DOCTAB = 'metadata'; EEDIT = true; draw(); var di = body.querySelector('#ee-v'); if (di) { di.scrollIntoView({ block: 'center' }); di.focus(); } return; }
        if (e.target.closest('[data-eeedit]')) { EEDIT = true; metadata(); var di2 = body.querySelector('#ee-v'); if (di2) di2.focus(); return; }
        if (e.target.closest('[data-eecancel]')) { EEDIT = false; metadata(); return; }
        if (e.target.closest('[data-eesave]')) {
          var nv = body.querySelector('#ee-v').value, ov = d.endAt.date; EEDIT = false;
          if (nv !== ov) {
            d.endAt.date = nv;
            (d.vlog = d.vlog || []).unshift({ at: D.NOW.toISOString(), by: D.ME, txt: 'Changed Expires from: ' + (ov ? U.date(ov) : 'when published') + ' → ' + (nv ? U.date(nv) : 'when published') });
            D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Updated', obj: 'Document', target: d.name + ': Expires from ' + (nv ? U.date(nv) : 'when published'), v: 'Unpublished' });
            U.toast(nv ? 'Expiry date set: ' + U.date(nv) : 'Expiry date cleared');
          }
          APP.rerender(); return;
        }
        if (e.target.closest('[data-madd2]')) {
          var free = D.META.filter(function (m) { return !m.req && !D.DOCMETA[m.k]; });
          U.menu(e.target.closest('[data-madd2]'), [{ h: 'Fields from Metadata Definition' }].concat(free.map(function (m) { return { label: m.n + ' · ' + m.t, fn: function () { MEDIT = m.k; metadata(); } }; }), ['-', { label: 'Define a new field', icon: 'plus', fn: function () { location.hash = 'kb-' + k.id + '-metadata'; } }]));
          return;
        }
        if ((b = e.target.closest('[data-medit]'))) { MEDIT = b.getAttribute('data-medit'); metadata(); return; }
        if (e.target.closest('[data-mcancel]')) { MEDIT = null; metadata(); return; }
        if ((b = e.target.closest('[data-msave2]'))) {
          var key = b.getAttribute('data-msave2'), m = D.META.filter(function (x) { return x.k === key; })[0], v = body.querySelector('#me-v').value.trim();
          if (m.req && !v) { body.querySelector('#me-v').classList.add('is-err'); body.querySelector('[data-merr2]').textContent = m.n + ' is required.'; return; }
          D.DOCMETA[key] = v; MEDIT = null; markDraft(k, d, m.n); return;
        }
        if ((b = e.target.closest('[data-mrm2]'))) {
          var key2 = b.getAttribute('data-mrm2'), m2 = D.META.filter(function (x) { return x.k === key2; })[0];
          U.confirm({ title: 'Remove ' + esc(m2.n) + '?', text: 'The value is removed from this document in a new draft. You can add it again later.', ok: 'Remove', danger: true, fn: function () { D.DOCMETA[key2] = ''; markDraft(k, d, 'Removed ' + m2.n + ','); } });
          return;
        }
        if (e.target.closest('[data-gologs]')) { VTAB = 'log'; return; }
        if ((b = e.target.closest('[data-dvs]'))) { DVSEL = b.getAttribute('data-dvs'); history(); return; }
        if (e.target.closest('[data-dre]')) { d.status = 'Processing'; d.err = ''; startJob(k, 'Reprocess with OCR · 1 document', [d.name], 'Manual'); U.toast('Reprocessing started'); APP.rerender(); return; }
        if (e.target.closest('[data-dcancel]')) { U.confirm({ title: 'Cancel draft?', text: 'Your unpublished changes to this document will be discarded.', ok: 'Discard draft', danger: true, fn: function () { d.draft = false; d.status = 'Published'; U.toast('Draft discarded'); APP.rerender(); } }); return; }
        if (e.target.closest('[data-dpub]')) { U.confirm({ title: 'Confirm changes?', text: 'The draft of "' + esc(d.name) + '" becomes the working copy. It goes live in search and the APIs with the next Knowledge Base publish, which creates the new version.', ok: 'Confirm changes', fn: function () { d.draft = false; d.status = 'Published'; D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Updated', obj: 'Document', target: d.name, v: 'Unpublished' }); U.toast('Changes confirmed. They go live with the next Knowledge Base publish'); APP.rerender(); } }); return; }
      });
    } };
  }
  function markDraft(k, d, what) {
    if (!d.draft) { d.draft = true; d.status = 'Draft'; }
    d.updated = D.NOW.toISOString(); d.by = D.ME;
    D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Edited', obj: 'Metadata', target: d.name, v: 'Unpublished' });
    U.toast(what + ' saved to draft'); APP.rerender();
  }
  function compare(d) {
    var n = parseInt(d.ver.match(/\d+/)[0], 10), opts = [];
    if (d.draft) opts.push('Draft');
    for (var i = n; i >= 1; i--) opts.push('v' + i);
    function diff() {
      return '<div class="grid-2" style="font-size:13.5px;line-height:1.65"><div class="panel panel-b"><div class="xs faint" style="margin-bottom:6px">Older</div><p><b>Điều 8. Hạn mức tín dụng</b></p><p>Hạn mức tín dụng tối đa cho một khách hàng SME không vượt quá <mark style="background:var(--err-soft);text-decoration:line-through">15%</mark> vốn tự có của ngân hàng.</p><p><b>Điều 11.</b> Khoản cấp tín dụng đến 50 tỷ đồng do <mark style="background:var(--err-soft);text-decoration:line-through">Giám đốc Chi nhánh</mark> phê duyệt.</p></div>' +
        '<div class="panel panel-b"><div class="xs faint" style="margin-bottom:6px">Newer</div><p><b>Điều 8. Hạn mức tín dụng</b></p><p>Hạn mức tín dụng tối đa cho một khách hàng SME không vượt quá <mark style="background:var(--ok-soft)">12%</mark> vốn tự có của ngân hàng.</p><p><b>Điều 11.</b> Khoản cấp tín dụng đến 50 tỷ đồng do <mark style="background:var(--ok-soft)">Giám đốc Vùng</mark> phê duyệt.</p></div></div><p class="sm muted" style="margin-top:12px">2 changes in text · 1 relationship changed in the Knowledge Graph</p>';
    }
    U.modal({ wide: true, title: 'Compare versions', sub: esc(d.name), body: '<div class="row" style="margin-bottom:14px"><select class="sel sel-sm" id="cv-a" aria-label="Older version">' + opts.map(function (o, i) { return '<option' + (i === 1 ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>' + I('arrowr') + '<select class="sel sel-sm" id="cv-b" aria-label="Newer version">' + opts.map(function (o) { return '<option>' + o + '</option>'; }).join('') + '</select></div><div data-cvd>' + diff() + '</div>', mount: function (sc) { sc.addEventListener('change', function () { var a = sc.querySelector('#cv-a').value, b = sc.querySelector('#cv-b').value; sc.querySelector('[data-cvd]').innerHTML = a === b ? '<div class="empty sm"><b>Same version selected</b><span>Choose two different versions to compare.</span></div>' : diff(); }); } });
  }
  function legend() { return '<div class="glegend">' + Object.keys(D.TYPES).map(function (t) { return '<span><i style="border-color:' + { k1: 'var(--c1)', k2: 'var(--c2)', k3: 'var(--c3)', k4: 'var(--c4)', k5: 'var(--c5)', k6: 'var(--c6)' }[D.TYPES[t].k] + '"></i>' + D.TYPES[t].label + '</span>'; }).join('') + '</div>'; }
  function docName(id) { var d = (D.DOCS.credit || []).filter(function (x) { return x.id === id; })[0]; return d ? d.name : id; }
  function detail(sel, k, extra) {
    if (!sel) return '<aside class="panel sticky"><div class="empty sm"><span class="ico-sq">' + I('graph') + '</span><b>Select a node or relationship</b><span>Details and sources appear here.</span></div></aside>';
    if (sel.t === 'n') {
      var n = D.NODES.filter(function (x) { return x.id === sel.id; })[0]; if (!n) return detail(null);
      var es = D.EDGES.filter(function (e) { return e.s === n.id || e.o === n.id; });
      return '<aside class="panel sticky"><div class="panel-h"><div class="grow"><div class="xs faint">' + D.TYPES[n.type].label + '</div><b>' + esc(n.n) + '</b></div></div><div class="panel-b" style="display:flex;flex-direction:column;gap:12px"><dl class="dl" style="grid-template-columns:110px 1fr"><dt>Source</dt><dd><a style="color:var(--accent-ink)" href="#kb-' + k.id + '-doc-' + n.doc + '">' + esc(docName(n.doc)) + '</a></dd><dt>Chunk</dt><dd class="mono">' + n.ch + '</dd></dl><div><div class="xs faint" style="margin-bottom:4px">' + es.length + ' relationships</div>' + es.map(function (e) { var o = D.NODES.filter(function (x) { return x.id === (e.s === n.id ? e.o : e.s); })[0]; return '<div class="sm" style="padding:6px 0;border-top:1px solid var(--line)">' + (e.s === n.id ? '→ <b style="font-weight:500">' + esc(e.r) + '</b> ' + esc(o.n) : '← ' + esc(o.n) + ' <b style="font-weight:500">' + esc(e.r) + '</b>') + '</div>'; }).join('') + '</div>' + (extra || '') + '</div></aside>';
    }
    var e = D.EDGES.filter(function (x) { return x.id === sel.id; })[0]; if (!e) return detail(null);
    var s = D.NODES.filter(function (x) { return x.id === e.s; })[0], o = D.NODES.filter(function (x) { return x.id === e.o; })[0], c = D.CHUNKS.filter(function (x) { return x.id === e.ch; })[0];
    return '<aside class="panel sticky"><div class="panel-h"><div class="grow"><div class="xs faint">Relationship</div><b>' + esc(s.n) + ' → ' + esc(e.r) + ' → ' + esc(o.n) + '</b></div></div><div class="panel-b" style="display:flex;flex-direction:column;gap:12px"><dl class="dl" style="grid-template-columns:110px 1fr"><dt>Confidence</dt><dd>' + U.pct(e.conf) + '</dd><dt>Source</dt><dd><a style="color:var(--accent-ink)" href="#kb-' + k.id + '-doc-' + e.doc + '">' + esc(docName(e.doc)) + '</a></dd></dl>' + (c ? '<blockquote style="margin:0;padding:10px 12px;background:var(--sunken);border-radius:8px" class="sm">' + esc(c.t) + '</blockquote>' : '') + (extra || '') + '</div></aside>';
  }
  window.L2U.legend = legend; window.L2U.detail = detail; window.L2U.docName = docName; window.L2U.startJob = startJob; window.L2U.viewer = viewer; window.L2U.docCode = docCode; window.L2U.release = release; window.L2U.KINDS = KINDS; window.L2U.pendJob = pendJob; window.L2U.dropRun = dropRun;

  /* ---------- Construction: processing runs (jobs) and the files in each run ---------- */
  var CTAB = 'running', CF = { q: '', st: '', from: '', to: '' }, CEXP = {};
  var CERR = ['Timed out while creating embeddings', 'OCR failed: blurry scan', 'File is corrupted', 'File is larger than 50 MB'];
  var CST = { Review: 'Waiting for review', Completed: 'Completed', Failed: 'Failed', Partial: 'Partially failed', Cancelled: 'Cancelled', Running: 'Running' };
  function trigOf(j) { var n = j.name.toLowerCase(); return n.indexOf('sync') !== -1 ? 'Sync' : n.indexOf('upload') !== -1 ? 'Upload' : n.indexOf('reprocess') !== -1 || n.indexOf('re-extract') !== -1 ? 'Reprocess' : j.trig || 'Manual'; }
  function jobFiles(k, j, running) {
    var ds = docs(k), list = j.docs || ds.slice(0, j.n).map(function (d, i) { return [d.name, i < j.ok ? 'Done' : j.st === 'Cancelled' ? 'Cancelled' : 'Failed']; });
    return list.map(function (x, i) {
      var d = ds.filter(function (y) { return y.name === x[0]; })[0], si = STEPS.indexOf(x[1]);
      var st = x[1] === 'Done' ? 'Completed' : x[1] === 'Failed' ? 'Failed' : x[1] === 'Cancelled' ? 'Cancelled' : x[1] === 'Queued' ? 'Queued' : 'Processing';
      var f = { name: x[0], step: x[1], type: d ? d.type : 'PDF', chg: i % 3 === 1 ? 'Modified' : 'New', st: st, err: st === 'Failed' ? (j.note && list.length === 1 ? j.note.split(': ').pop() : CERR[i % CERR.length]) : '', prog: st === 'Completed' ? 100 : st === 'Failed' ? 35 + (i * 17) % 40 : si > 0 ? Math.round(si / 4 * 100) : 0, wait: '', note: x[2] || '' };
      pipePct(j, f, d);
      if (redo(f)) f.newer = newerJob(k, j, f.name);
      return f;
    });
  }
  /* a failed or cancelled file can run again from its job, unless a newer job of the KB already has the document */
  function redo(f) { return f.st === 'Failed' || f.st === 'Cancelled' || f.ps === 'Cancelled'; }
  function newerJob(k, j, name) {
    return D.JOBS.concat(D.HIST).filter(function (y) { return y.id !== j.id && (y.kb || 'credit') === k.id && new Date(y.start) >= new Date(j.start) && (y.docs || []).some(function (x) { return x[0] === name; }); })[0] || null;
  }
  function canRedo(x, f) { return !x.running && redo(f) && !f.newer; }
  function redoNames(x) { return x.fs.filter(function (f) { return canRedo(x, f); }).map(function (f) { return f.name; }); }
  function redoBtn(f, attr, sm) { return '<button type="button" class="btn' + (sm ? ' btn-sm' : '') + '" ' + attr + '>' + I('refresh') + (f.st === 'Failed' ? 'Retry' : 'Run again') + '</button>'; }
  function fnote(k, f) {
    if (f.note) return '<div class="xs faint">' + esc(f.note) + '</div>';
    return f.newer ? '<div class="xs faint">Re-run in <a class="lnk" href="#kb-' + k.id + '-job-' + f.newer.id.replace('JOB-', '') + '">Job #' + f.newer.id.replace('JOB-', '') + '</a></div>' : '';
  }
  /* progress over the whole 5-step pipeline: an ingest covers steps 1–3 (60%), then waits for chunk review; 100% only after step 5 */
  function pipePct(j, f, d) {
    var K = KINDS[j.kind] || KINDS.ingest; if (!K.run || f.st === 'Failed') return;
    var fr = f.prog / 100, p = (K.run[0] + fr * (K.run[1] - K.run[0])) / 5 * 100;
    if (j.kind === 'ingest' && f.st === 'Completed' && d) {
      if ((d.gx || []).indexOf(j.id) !== -1) { p = 60; f.ps = 'Cancelled'; }
      else if (d.repl && d.repl.from === j.id) { p = 60; f.ps = 'Cancelled'; f.note = 'Replaced by Job #' + String(d.repl.to || '').replace('JOB-', ''); }
      else if (d.status === 'Review') { p = 60; f.wait = 'chunks'; }
      else if (d.status === 'Cancelled') { p = 60; f.ps = 'Cancelled'; }
      else if (d.status === 'Processing' || d.cstage === 'running') { var nj = D.JOBS.filter(function (y) { return y.id === d.cjob; })[0]; p = 60 + (nj ? nj.prog : 0) * .4; f.ps = 'Processing'; }
      else p = 100;
    }
    if (j.kind === 'index' && f.st === 'Completed' && d) {
      if ((d.gx || []).indexOf(j.id) !== -1) f.ps = 'Cancelled';
      else if (j.wait === 'lex' && docWaits('lex', d.name)) f.wait = 'lex';
    }
    f.prog = Math.round(p);
  }
  /* is the review a finished job started still open for this document? */
  function docWaits(w, name) {
    var d = null; Object.keys(D.DOCS).forEach(function (id) { (D.DOCS[id] || []).forEach(function (x) { if (x.name === name) d = x; }); });
    if (w === 'chunks') return !!d && d.status === 'Review';
    var G = D.KG[w]; return !!G && G.st === 'review' && (w !== 'lex' || !G.docs || G.docs.indexOf(name) !== -1);
  }
  function jobWaits(j) { return !!j.wait && (j.docs || []).some(function (x) { return docWaits(j.wait, x[0]); }); }
  function jobRow(k, j, running) {
    var fs = jobFiles(k, j, running), done = fs.filter(function (f) { return f.st === 'Completed' && !f.ps && !f.wait; }).length, failed = fs.filter(function (f) { return f.st === 'Failed'; }).length;
    var st = running ? 'Running' : j.st, prog = running ? j.prog : 100, K = KINDS[j.kind] || KINDS.ingest;
    if (K.run && fs.length) {
      prog = Math.round(fs.reduce(function (a, f) { return a + (f.st === 'Failed' || f.st === 'Cancelled' || f.ps === 'Cancelled' ? 0 : f.prog); }, 0) / fs.length);
      if (!running && fs.some(function (f) { return f.wait; })) st = 'Review';
      else if (!running && j.st === 'Completed' && fs.some(function (f) { return f.ps === 'Processing'; })) st = 'Running';
      else if (!running && fs.every(function (f) { return f.st === 'Cancelled' || f.ps === 'Cancelled'; })) st = 'Cancelled';
    }
    var mins = running ? Math.max(1, Math.round((D.NOW - new Date(j.start)) / 60000)) + ' min' : j.dur;
    return { j: j, fs: fs, done: done, failed: failed, st: st, prog: prog, dur: mins, trig: trigOf(j), running: running };
  }
  function fileRows(k, x, ed) {
    return x.fs.map(function (f) {
      return '<div class="jf"><span class="ftype">' + I('file') + '<b>' + esc(f.type) + '</b></span><span class="jf-n trunc" title="' + esc(f.name) + '">' + esc(f.name) + '</span><span class="xs muted jf-c">' + f.chg + '</span>' +
        '<div class="bar ' + (f.st === 'Failed' ? 'err' : f.wait ? 'warn' : f.prog === 100 ? 'ok' : 'info') + ' jf-b"><i style="width:' + f.prog + '%"></i></div>' +
        '<div class="jf-s">' + U.st(f.ps === 'Cancelled' ? 'Cancelled' : f.st) + fnote(k, f) + (f.err ? '<div class="xs" style="color:var(--err)">' + esc(f.err) + '</div>' : '') + '</div>' +
        '<div class="jf-a">' + (ed && canRedo(x, f) ? redoBtn(f, 'data-jretry="' + esc(f.name) + '" data-jid="' + x.j.id + '"', true) : '') + '</div></div>';
    }).join('');
  }
  function construction(r) {
    var k = r.kb, ed = canEdit(k);
    /* a finished job stays under Running while a review it started is open; it moves to History once reviewed */
    function lists() { var h = D.HIST.filter(function (j) { return (j.kb || 'credit') === k.id; }); return { run: D.JOBS.filter(function (j) { return (j.kb || 'credit') === k.id; }).concat(h.filter(jobWaits)), hist: h.filter(function (j) { return !jobWaits(j); }) }; }
    var L0 = lists();
    var h = head('Construction', 'Each run parses, chunks and extracts knowledge from documents. Follow running jobs and review past runs.') +
      '<section class="panel"><div class="tabs" role="tablist" style="padding:0 18px"><button type="button" role="tab" data-ct="running" aria-selected="' + (CTAB === 'running') + '">Running <span class="cnt-chip" data-crn>' + L0.run.length + '</span></button><button type="button" role="tab" data-ct="history" aria-selected="' + (CTAB === 'history') + '">History <span class="cnt-chip" data-chn>' + L0.hist.length + '</span></button></div>' +
      '<div class="toolbar" style="padding:12px 18px"><label class="search"><span class="sr">Job ID</span>' + I('search') + '<input class="inp" id="cj-q" placeholder="Search by Job ID" value="' + esc(CF.q) + '"></label>' +
      '<select class="sel" id="cj-st" aria-label="Status"><option value="">All statuses</option>' + ['Running', 'Completed', 'Partial', 'Failed', 'Cancelled'].map(function (s) { return '<option value="' + s + '"' + (CF.st === s ? ' selected' : '') + '>' + CST[s] + '</option>'; }).join('') + '</select>' +
      '<div class="drange" role="group" aria-label="Run time"><span class="xs muted">Run time</span><input class="inp" type="date" id="cj-from" aria-label="Started from" value="' + CF.from + '"><span class="faint">–</span><input class="inp" type="date" id="cj-to" aria-label="Started to" value="' + CF.to + '"></div>' +
      '<button type="button" class="btn btn-g btn-sm" data-cjclear>Clear filters</button></div><div data-cbody></div></section>';
    return { html: h, mount: function (root) {
      var body = root.querySelector('[data-cbody]');
      function day(iso) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(iso)); }
      function draw() {
        var Ls = lists(), src = CTAB === 'running' ? Ls.run : Ls.hist, q = CF.q.trim().toLowerCase();
        root.querySelectorAll('[data-ct]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-ct') === CTAB); });
        root.querySelector('[data-crn]').textContent = Ls.run.length; root.querySelector('[data-chn]').textContent = Ls.hist.length;
        root.querySelector('[data-cjclear]').hidden = !(CF.q || CF.st || CF.from || CF.to);
        var rows = src.map(function (j) { return jobRow(k, j, D.JOBS.indexOf(j) !== -1); }).filter(function (x) { var dd = day(x.j.start); return (!q || x.j.id.toLowerCase().indexOf(q) !== -1) && (!CF.st || x.st === CF.st) && (!CF.from || dd >= CF.from) && (!CF.to || dd <= CF.to); });
        if (!src.length) { body.innerHTML = '<div class="empty"><span class="ico-sq ok" style="width:40px;height:40px">' + I('check') + '</span><b>' + (CTAB === 'running' ? 'No jobs running' : 'No runs yet') + '</b><span class="sm">' + (CTAB === 'running' ? 'All documents are processed. New uploads and syncs appear here.' : 'Finished runs appear here.') + '</span></div>'; return; }
        if (!rows.length) { body.innerHTML = '<div class="empty"><b>No runs match</b><button type="button" class="btn btn-sm" data-cjclear style="margin-top:6px">Clear filters</button></div>'; return; }
        body.innerHTML = '<div class="tbl-wrap"><table class="tbl jtbl"><thead><tr><th>Run</th><th>Run info</th><th style="width:16%">Progress</th><th>Status</th><th>Volume</th><th>Time</th><th><span class="sr">Actions</span></th></tr></thead><tbody>' + rows.map(function (x) {
          var open = CEXP[x.j.id];
          return '<tr class="jrow click' + (open ? ' is-open' : '') + '" data-jgo="' + x.j.id.replace('JOB-', '') + '"><td style="white-space:nowrap"><button type="button" class="btn btn-g btn-i btn-sm" data-jx="' + x.j.id + '" aria-expanded="' + !!open + '" aria-label="Show files of ' + x.j.id + '">' + I(open ? 'chevd' : 'chevr') + '</button><a class="lnk mono" href="#kb-' + k.id + '-job-' + x.j.id.replace('JOB-', '') + '">#' + x.j.id.replace('JOB-', '') + '</a></td>' +
            '<td><div>' + (KINDS[x.j.kind] || KINDS.ingest).n + ' <span class="xs faint">· ' + x.trig + '</span></div><div class="xs faint trunc" style="max-width:240px">' + esc(x.j.name) + '</div></td>' +
            '<td><div class="bar ' + (x.st === 'Review' ? 'warn' : x.running || x.st === 'Running' ? 'info' : x.failed ? 'err' : 'ok') + '"><i style="width:' + x.prog + '%"></i></div></td>' +
            '<td>' + U.st(x.st, CST[x.st]) + (x.failed ? '<div class="xs" style="color:var(--err);margin-top:2px">' + x.failed + ' file' + (x.failed > 1 ? 's' : '') + ' failed</div>' : '') + '</td>' +
            '<td class="tnum">' + x.done + ' / ' + x.fs.length + ' files</td><td class="tnum" style="white-space:nowrap"><div>' + window.UPF(x.j.start) + '</div><div class="xs faint">' + x.dur + '</div></td>' +
            '<td class="act">' + (ed && x.running ? '<button type="button" class="btn btn-sm" data-jcancel="' + x.j.id + '">' + I('x') + 'Cancel</button>' : ed && redoNames(x).length ? '<button type="button" class="btn btn-sm" data-jrerun="' + x.j.id + '">' + I('refresh') + 'Rerun</button>' : '') + '</td></tr>' +
            (open ? '<tr class="jsub"><td colspan="7"><div class="jfiles">' + fileRows(k, x, ed) + '</div></td></tr>' : '');
        }).join('') + '</tbody></table></div>';
      }
      draw();
      APP.every(function () { if (CTAB === 'running' && root.isConnected) draw(); }, 1500);
      root.querySelector('#cj-q').addEventListener('input', function (e) { CF.q = e.target.value; draw(); });
      [['#cj-st', 'st'], ['#cj-from', 'from'], ['#cj-to', 'to']].forEach(function (x) { root.querySelector(x[0]).onchange = function (e) { CF[x[1]] = e.target.value; draw(); }; });
      function rerun(names, label, j0) { if (!redoRun(k, j0, names)) return; CTAB = 'running'; U.toast(label); draw(); }
      function findRow(id) { var Ls = lists(), j = Ls.run.filter(function (x) { return x.id === id; })[0]; return j ? jobRow(k, j, D.JOBS.indexOf(j) !== -1) : jobRow(k, Ls.hist.filter(function (x) { return x.id === id; })[0], false); }
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-ct]'))) { CTAB = b.getAttribute('data-ct'); draw(); return; }
        if (e.target.closest('[data-cjclear]')) { CF = { q: '', st: '', from: '', to: '' }; APP.rerender(); return; }
        if ((b = e.target.closest('[data-jx]'))) { var id = b.getAttribute('data-jx'); CEXP[id] = !CEXP[id]; draw(); return; }
        if ((b = e.target.closest('[data-jretry]'))) { rerun([b.getAttribute('data-jretry')], 'Started a new run for 1 file', findRow(b.getAttribute('data-jid')).j); return; }
        if ((b = e.target.closest('[data-jrerun]'))) { var x = findRow(b.getAttribute('data-jrerun')), names = redoNames(x); rerun(names, 'Started a new run for ' + names.length + ' file' + (names.length > 1 ? 's' : ''), x.j); return; }
        if ((b = e.target.closest('[data-jcancel]'))) {
          var j = D.JOBS.filter(function (x) { return x.id === b.getAttribute('data-jcancel'); })[0];
          U.confirm({ title: 'Cancel job?', text: 'Documents already processed are kept. The others go back to their previous version.', ok: 'Cancel job', danger: true, fn: function () { if (D.JOBS.indexOf(j) < 0) return; D.JOBS.splice(D.JOBS.indexOf(j), 1); var ok = j.docs.filter(function (d) { return d[1] === 'Done'; }).length; D.HIST.unshift({ id: j.id, kb: j.kb, name: j.name, kind: j.kind, layer: j.layer, st: 'Cancelled', n: j.docs.length, ok: ok, start: j.start, dur: Math.max(1, Math.round((D.NOW - new Date(j.start)) / 60000)) + ' min', by: j.by, docs: j.docs.map(function (d) { return [d[0], d[1] === 'Done' ? 'Done' : 'Cancelled']; }) }); U.toast('Job cancelled'); draw(); } });
          return;
        }
        if ((b = e.target.closest('[data-jgo]')) && !e.target.closest('button, a')) { location.hash = 'kb-' + k.id + '-job-' + b.getAttribute('data-jgo'); }
      });
    } };
  }

  /* ---------- Construction › Job detail: the documents of one run and each document's processing pipeline ---------- */
  /* the standard document pipeline: a first upload runs 1–3 and waits for chunk review, then 4–5 and waits for graph review; a chunk edit re-runs 4–5 only */
  var PIPE = [['val', 'Validate'], ['ext', 'Extract'], ['chunk', 'Chunk / segment'], ['idx', 'Indexing'], ['lex', 'Build lexical graph']];
  var KINDS = {
    ingest: { n: 'Ingest', steps: PIPE, run: [0, 3], rev: 'chunks' },
    index: { n: 'Indexing & lexical graph', steps: PIPE, run: [3, 5], rev: 'lex' },
    semantic: { n: 'Semantic graph', steps: [['ent', 'Entity extraction'], ['rel', 'Relationship extraction'], ['attr', 'Attribute filling']], rev: 'sem' },
    graph: { n: 'Graph update', steps: [['val', 'Validate against ontology'], ['res', 'Entity resolution'], ['upd', 'Update graph']], rev: 'layer' }
  };
  var FRAC = { Queued: 0, Parsing: .25, Chunking: .5, Extracting: .75, Done: 1 };
  var JV = { job: null, sel: null, q: '', st: '', p: 1 };
  function docCode(d) { return 'DOC-' + String(1020 + parseInt(d.id.replace(/\D/g, ''), 10)).padStart(5, '0'); }
  /* how far the file is through its job: fr = 0..1, s = run | err | wait | stop | done */
  function pipeAt(f) {
    if (f.st === 'Completed') return { fr: 1, s: 'done' };
    if (f.st === 'Failed') return { fr: /corrupt|larger/i.test(f.err) ? 0 : /OCR|text layer/i.test(f.err) ? .34 : /embedding/i.test(f.err) ? 0 : .5, s: 'err' };
    if (f.st === 'Cancelled') return { fr: .5, s: 'stop' };
    if (f.st === 'Queued') return { fr: 0, s: 'wait' };
    return { fr: FRAC[f.step] || .5, s: 'run' };
  }
  function secs(n) { return n < 60 ? n + 's' : Math.floor(n / 60) + 'm ' + String(n % 60).padStart(2, '0') + 's'; }
  function jobView(r) {
    var k = r.kb, ed = canEdit(k), id = 'JOB-' + r.job;
    function find() { var j = D.JOBS.filter(function (x) { return x.id === id; })[0]; if (j) return jobRow(k, j, true); j = D.HIST.filter(function (x) { return x.id === id && (x.kb || 'credit') === k.id; })[0]; return j ? jobRow(k, j, false) : null; }
    var x0 = find();
    if (!x0) return { crumb: '#' + r.job, html: '<div class="panel empty"><b>Job not found</b><span class="sm">It may belong to another Knowledge Base.</span><a class="btn btn-sm" href="#kb-' + k.id + '-construction">Back to Construction</a></div>' };
    if (JV.job !== id) JV = { job: id, sel: null, q: '', st: '', p: 1 };
    var h = '<a class="jback sm" href="#kb-' + k.id + '-construction">' + I('chevl') + 'Construction</a><div data-jvh></div>' +
      '<div class="jv" data-jv><section class="panel jv-list"><div class="toolbar" style="padding:12px 18px"><label class="search"><span class="sr">Search documents</span>' + I('search') + '<input class="inp" id="jv-q" placeholder="Search documents" value="' + esc(JV.q) + '"></label><select class="sel" id="jv-st" aria-label="Status"><option value="">All statuses</option>' + ['Completed', 'Processing', 'Queued', 'Failed', 'Cancelled'].map(function (s) { return '<option' + (JV.st === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div><div data-jvt></div></section><aside class="panel jv-side" data-jvs hidden></aside></div>';
    return { crumb: '#' + r.job, html: h, mount: function (root) {
      var hd = root.querySelector('[data-jvh]'), tb = root.querySelector('[data-jvt]'), side = root.querySelector('[data-jvs]'), wrap = root.querySelector('[data-jv]');
      function files(x) {
        var ds = docs(k), t0 = new Date(x.j.start).getTime();
        return x.fs.map(function (f, i) {
          var d = ds.filter(function (y) { return y.name === f.name; })[0], pa = pipeAt(f), spent = pa.s === 'wait' ? 0 : Math.max(2, Math.round((24 + (i % 4) * 9) * (pa.fr || .08)));
          return { f: f, d: d, i: i, pa: pa, start: new Date(t0 + i * 41000).toISOString(), spent: spent };
        });
      }
      /* the review this file waits for: 'chunks', a graph layer, or '' */
      function pending(x, y) {
        var K = KINDS[x.j.kind] || KINDS.ingest, lay = K.rev === 'layer' ? x.j.layer || 'sem' : K.rev;
        if (y.pa.s !== 'done' || !y.d || !x.j.wait) return '';
        return docWaits(x.j.wait, y.d.name) ? x.j.wait : '';
      }
      function head2(x) {
        hd.innerHTML = '<div class="page-h"><div><h1 style="font-size:19px">Job #' + x.j.id.replace('JOB-', '') + '</h1><p>' + esc(x.j.name) + '</p></div><div class="acts">' +
          (ed && x.running ? '<button type="button" class="btn" data-jvcancel>' + I('x') + 'Cancel job</button>' : '') + (ed && redoNames(x).length ? '<button type="button" class="btn btn-p" data-jvrerun>' + I('refresh') + 'Run again · ' + redoNames(x).length + ' file' + (redoNames(x).length > 1 ? 's' : '') + '</button>' : '') + '</div></div>' +
          '<section class="panel jsum"><div><span class="xs faint">Job ID</span><b class="mono">' + x.j.id + '</b></div><div><span class="xs faint">Pipeline</span><b>' + (KINDS[x.j.kind] || KINDS.ingest).n + '</b><span class="xs faint">' + x.trig + '</span></div><div><span class="xs faint">Knowledge Base</span><b class="trunc">' + esc(k.name) + '</b></div><div><span class="xs faint">Start</span><b class="tnum">' + window.UPF(x.j.start) + '</b><span class="xs faint">' + esc(U.user(x.j.by).name) + ' · ' + x.dur + '</span></div>' +
          '<div class="jsum-p"><span class="xs faint">Progress</span><div class="row" style="gap:10px"><div class="bar ' + (x.st === 'Review' ? 'warn' : x.running || x.st === 'Running' ? 'info' : x.failed ? 'err' : 'ok') + ' grow"><i style="width:' + x.prog + '%"></i></div><b class="tnum sm">' + x.done + ' / ' + x.fs.length + ' files</b></div></div>' +
          '<div><span class="xs faint">Status</span>' + U.st(x.st, CST[x.st]) + (x.failed ? '<span class="xs" style="color:var(--err)">' + x.failed + ' file' + (x.failed > 1 ? 's' : '') + ' failed</span>' : '') + '</div></section>' +
          (x.j.note ? '<div class="panel row" style="padding:10px 14px;background:var(--warn-soft);border-color:transparent;color:var(--warn)">' + I('alert') + '<span class="sm grow" style="color:var(--fg)">' + esc(x.j.note) + '</span></div>' : '');
      }
      function table(x, all) {
        var q = JV.q.trim().toLowerCase(), list = all.filter(function (y) { return (!q || y.f.name.toLowerCase().indexOf(q) !== -1) && (!JV.st || y.f.st === JV.st); });
        var size = 10, pages = Math.max(1, Math.ceil(list.length / size)); if (JV.p > pages) JV.p = pages;
        var pg = list.slice((JV.p - 1) * size, JV.p * size);
        if (!list.length) { tb.innerHTML = '<div class="empty"><b>No documents match</b></div>'; return; }
        tb.innerHTML = '<div class="tbl-wrap"><table class="tbl jvt"><thead><tr><th>Document</th><th style="width:15%">Progress</th><th>Status</th><th class="jv-c">Start</th><th>Processing time</th><th><span class="sr">Actions</span></th></tr></thead><tbody>' + pg.map(function (y) {
          var f = y.f, pr = f.st === 'Failed' ? Math.round(y.pa.fr * 100) : f.prog;
          return '<tr class="click' + (JV.sel === y.i ? ' is-sel' : '') + '" data-jvf="' + y.i + '"><td><div class="row" style="gap:10px;flex-wrap:nowrap"><span class="ftype">' + I('file') + '<b>' + esc(f.type) + '</b></span><div style="min-width:0"><div class="trunc jvt-n" title="' + esc(f.name) + '">' + esc(f.name) + '</div><div class="xs faint mono">' + (y.d ? docCode(y.d) : '—') + '</div></div></div></td>' +
            '<td><div class="row" style="gap:8px;flex-wrap:nowrap"><div class="bar ' + (f.st === 'Failed' ? 'err' : f.wait ? 'warn' : f.prog === 100 ? 'ok' : 'info') + ' grow"><i style="width:' + pr + '%"></i></div><span class="xs tnum muted">' + pr + '%</span></div></td>' +
            '<td>' + (f.wait ? U.st('Review', 'Waiting for review') : U.st(f.ps || f.st)) + fnote(k, f) + (f.err ? '<div class="xs trunc" style="color:var(--err);max-width:220px" title="' + esc(f.err) + '">' + esc(f.err) + '</div>' : '') + '</td>' +
            '<td class="tnum jv-c" style="white-space:nowrap">' + (y.pa.s === 'wait' ? '<span class="faint">—</span>' : window.UPF(y.start)) + '</td><td class="tnum">' + (y.spent ? secs(y.spent) : '<span class="faint">—</span>') + '</td>' +
            '<td class="act">' + (ed && canRedo(x, f) ? redoBtn(f, 'data-jvretry="' + y.i + '"', true) : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' + (pages > 1 || list.length > 5 ? U.pager(list.length, JV.p, size, 'jv') : '');
      }
      function panel(x, all) {
        var y = all.filter(function (z) { return z.i === JV.sel; })[0];
        wrap.classList.toggle('has-side', !!y); side.hidden = !y;
        if (!y) return;
        var f = y.f, pa = y.pa, kb = 'kb-' + k.id, K = KINDS[x.j.kind] || KINDS.ingest;
        function stOf(i, n) { var pos = Math.floor(pa.fr * n + 1e-9); return pa.s === 'done' || i < pos ? 'done' : i === pos ? pa.s : 'wait'; }
        function dur(i) { return (3 + (i * 7 + y.i * 5) % 14); }
        var IC = { done: I('check'), err: I('x'), run: '<i class="pp-spin"></i>', wait: '', stop: I('minus'), user: I('user'), skip: I('minus') };
        var LB = { done: '', err: 'Failed', run: 'Running…', wait: 'Pending', stop: 'Cancelled', user: 'Waiting for review', skip: 'Not re-run' };
        function stepRow(i, label, s, extra) {
          return '<li class="pp-step is-' + s + '"><span class="pp-dot">' + IC[s] + '</span><div class="pp-b"><div class="row" style="gap:8px;flex-wrap:nowrap"><span class="pp-l grow">' + label + '</span><span class="xs ' + (s === 'err' ? '' : 'faint') + ' tnum pp-m">' + (s === 'done' ? secs(dur(i)) : LB[s]) + '</span></div>' + (extra || '') + '</div></li>';
        }
        var err = function (s) { return s === 'err' ? '<div class="pp-err">' + esc(f.err) + '</div>' : ''; };
        var r0 = K.run ? K.run[0] : 0, r1 = K.run ? K.run[1] : K.steps.length, d0 = y.d || {};
        /* steps after the run: an ingest holds after chunking until the chunks are reviewed */
        function after(i) {
          if (pa.s !== 'done') return 'wait';
          if (d0.status === 'Review') return i === r1 ? 'user' : 'wait';
          if (d0.status === 'Cancelled') return 'stop';
          if (d0.status === 'Processing' || d0.cstage === 'running') { var nj = D.JOBS.filter(function (z) { return z.id === d0.cjob; })[0], pos = Math.floor((nj ? nj.prog : 0) / 100 * (K.steps.length - r1)); return i - r1 < pos ? 'done' : i - r1 === pos ? 'run' : 'wait'; }
          return 'done';
        }
        var steps = K.steps.map(function (c, i) {
          var st = i < r0 ? (x.j.edit ? 'skip' : 'done') : i >= r1 ? after(i) : stOf(i - r0, r1 - r0);
          var note = i === r1 && st === 'user' ? '<div class="xs muted" style="margin-top:2px">On hold until the chunks are reviewed. Use Review chunks below.</div>' : '';
          return stepRow(i, (i + 1) + '. ' + c[1], st, err(st) + note);
        }).join('');
        var pnote = x.j.edit && r0 > 0 ? '<div class="pp-edit xs">' + I('edit') + 'Chunk edit: only steps 4–5 run again</div>' : '';
        /* the review button sits next to Open document, shown while the review is still open */
        var lay = pending(x, y), rv = !ed || !lay ? '' : (lay === 'chunks' ? '<button type="button" class="btn" data-jvdrop="' + lay + '">Cancel</button>' : '') + (lay === 'chunks' ? '<button type="button" class="btn btn-p" data-jvchunks>' + I('check') + 'Review chunks</button>' : '<button type="button" class="btn btn-p" data-jvgraph="' + lay + '">' + I('graph') + 'Review graph</button>');
        side.innerHTML = '<div class="jv-sh"><span class="ftype">' + I('file') + '<b>' + esc(f.type) + '</b></span><div class="grow" style="min-width:0"><b class="jv-sn">' + esc(f.name) + '</b><div class="xs faint">' + (y.d ? '<span class="mono">' + docCode(y.d) + '</span> · ' + esc(y.d.size) + ' · ' : '') + f.chg + '</div></div><button type="button" class="btn btn-g btn-i btn-sm" data-jvx aria-label="Close panel">' + I('x') + '</button></div>' +
          '<div class="jv-sb"><div class="row" style="gap:8px;margin-bottom:10px"><h3 class="sub grow">Pipeline · ' + K.n + '</h3>' + (f.wait ? U.st('Review', 'Waiting for review') : U.st(f.ps || f.st)) + '</div>' + pnote + '<ol class="pp">' + steps + '</ol></div>' +
          '<div class="jv-sf">' + (ed && canRedo(x, f) ? redoBtn(f, 'data-jvretry="' + y.i + '"') : '') + '<span class="grow"></span>' + rv + (y.d ? '<a class="btn' + (rv ? '' : ' btn-p') + '" href="#' + kb + '-doc-' + y.d.id + '">Open document</a>' : '') + '</div>';
      }
      var last = '';
      function draw(force) {
        var x = find(); if (!x) { location.hash = 'kb-' + k.id + '-construction'; return; }
        var all = files(x), sig = JSON.stringify([x.st, x.prog, x.fs.map(function (f) { return f.st + f.step; }), JV]);
        if (!force && sig === last) return; last = sig;
        var sc = side.querySelector('.jv-sb'), top = sc ? sc.scrollTop : 0;
        head2(x); table(x, all); panel(x, all);
        sc = side.querySelector('.jv-sb'); if (sc) sc.scrollTop = top;
      }
      draw(true);
      APP.every(function () { if (root.isConnected) draw(); }, 1500);
      function rerun(names) { var x1 = find(), n = redoRun(k, x1.j, names); if (!n) return; names = names.slice(0, n); U.toast('Started a new run for ' + names.length + ' file' + (names.length > 1 ? 's' : '')); CTAB = 'running'; location.hash = 'kb-' + k.id + '-job-' + D.JOBS[0].id.replace('JOB-', ''); }
      root.querySelector('#jv-q').addEventListener('input', function (e) { JV.q = e.target.value; JV.p = 1; draw(); });
      root.querySelector('#jv-st').onchange = function (e) { JV.st = e.target.value; JV.p = 1; draw(); };
      root.addEventListener('click', function (e) {
        var b, x = find();
        if ((b = e.target.closest('[data-pg^="jv:"]'))) { e.stopPropagation(); JV.p = +b.getAttribute('data-pg').split(':')[1]; draw(); return; }
        if ((b = e.target.closest('[data-jvretry]'))) { rerun([x.fs[+b.getAttribute('data-jvretry')].name]); return; }
        if (e.target.closest('[data-jvrerun]')) { rerun(redoNames(x)); return; }
        if (e.target.closest('[data-jvcancel]')) {
          U.confirm({ title: 'Cancel job?', text: 'Documents already processed are kept. The others go back to their previous version.', ok: 'Cancel job', danger: true, fn: function () { var j = x.j; if (D.JOBS.indexOf(j) < 0) return; D.JOBS.splice(D.JOBS.indexOf(j), 1); D.HIST.unshift({ id: j.id, kb: j.kb, name: j.name, kind: j.kind, layer: j.layer, st: 'Cancelled', n: j.docs.length, ok: j.docs.filter(function (d) { return d[1] === 'Done'; }).length, start: j.start, dur: Math.max(1, Math.round((D.NOW - new Date(j.start)) / 60000)) + ' min', by: j.by, docs: j.docs.map(function (d) { return [d[0], d[1] === 'Done' ? 'Done' : 'Cancelled']; }) }); U.toast('Job cancelled'); draw(true); } });
          return;
        }
        if (e.target.closest('[data-jvx]')) { JV.sel = null; draw(); return; }
        var y = JV.sel != null && files(x).filter(function (z) { return z.i === JV.sel; })[0];
        if ((b = e.target.closest('[data-jvdrop]')) && y) {
          var dd = y.d;
          U.confirm({ title: 'Cancel this result?', text: 'The chunks from this run are dropped and steps 4–5 do not run. You can rerun the file from this job.', ok: 'Cancel result', danger: true, fn: function () {
            dd.status = 'Cancelled'; dd.chunks = 0; dd.cstage = '';
            dropRun(dd, x.j.id);
            U.toast('Result cancelled'); APP.refreshChrome(); draw(true); } });
          return;
        }
        if (e.target.closest('[data-jvchunks]') && y) { window.CCDOC(y.d.id); location.hash = 'kb-' + k.id + '-content'; return; }
        if ((b = e.target.closest('[data-jvgraph]')) && y) { window.KCDOC(y.d.id, b.getAttribute('data-jvgraph')); location.hash = 'kb-' + k.id + '-correction'; return; }
        if ((b = e.target.closest('[data-jvf]'))) { var i = +b.getAttribute('data-jvf'); JV.sel = JV.sel === i ? null : i; draw(); }
      });
    } };
  }

  /* ---------- Versions ---------- */
  var VTAB = 'timeline', VSEL = null, VF = { q: '', obj: '', by: '' }, VOPEN = { kg: true, chg: true, det: false };
  /* ----- KB version helpers: components, processing and compare, in the same format as the document history ----- */
  var KGOBJ = { Entity: 1, Relationship: 1, Triple: 1, 'Entity type': 1, 'Relationship type': 1, Graph: 1, Ontology: 1 };
  function vcomp(v, chg) {
    if (v.comp && v.comp.length) return v.comp;
    var o = {}; chg.forEach(function (c) { o[{ Document: 'Documents', Chunk: 'Chunks', Entity: 'Semantic graph', Relationship: 'Semantic graph', Triple: 'Semantic graph', Graph: 'Lexical graph', Ontology: 'Ontology', 'Entity type': 'Ontology', 'Relationship type': 'Ontology', Metadata: 'Metadata' }[c[2]] || c[2]] = 1; });
    return Object.keys(o).length ? Object.keys(o) : ['Restored content'];
  }
  function vproc(comp) {
    var p = [];
    if (comp.some(function (c) { return /Documents|Chunks/.test(c); })) p.push('Validate, processing and chunking', 'Indexing and lexical graph');
    if (comp.indexOf('Lexical graph') !== -1 && p.length === 0) p.push('Lexical graph update');
    if (comp.indexOf('Ontology') !== -1) p.push('Semantic graph pipeline (ontology applied)');
    else if (comp.indexOf('Semantic graph') !== -1) p.push('Semantic graph update (validate, resolve entities)');
    return p.length ? p.join(' › ') : 'No re-processing';
  }
  function vcompare(a, b, gi, MAP) {
    var vs = D.VERS, ia = vs.indexOf(a), ib = vs.indexOf(b), lo = Math.min(ia, ib), hi = Math.max(ia, ib), newer = vs[lo], older = vs[hi];
    var rows = []; vs.slice(lo, hi).forEach(function (v) { (v.chg || D.CLOG.filter(function (c) { return c.v === v.v && c.obj !== 'Version'; }).map(function (c) { return [MAP[c.act] || 'Edit', c.target, c.obj]; })).forEach(function (c) { rows.push([v.v].concat(c)); }); });
    var cnt = { Add: 0, Edit: 0, Delete: 0 }; rows.forEach(function (r) { cnt[r[1]] = (cnt[r[1]] || 0) + 1; });
    U.modal({ wide: true, title: 'Compare ' + older.v + ' → ' + newer.v, sub: gi(older) + ' → ' + gi(newer) + ' · ' + rows.length + ' changes', body: '<div class="row wrap" style="gap:14px;margin-bottom:12px"><span style="color:var(--ok)">+' + cnt.Add + ' added</span><span style="color:var(--info)">~' + cnt.Edit + ' edited</span><span style="color:var(--err)">−' + cnt.Delete + ' deleted</span></div>' +
      '<div class="tbl-wrap" style="border:1px solid var(--line);border-radius:10px"><table class="tbl"><thead><tr><th>Version</th><th>Change</th><th>Object</th><th>Type</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td><span class="ver">' + r[0] + '</span></td><td><span class="pill ' + ({ Add: 'ok', Edit: 'info', Delete: 'err' }[r[1]] || '') + '">' + ({ Add: 'Added', Edit: 'Edited', Delete: 'Deleted' }[r[1]] || r[1]) + '</span></td><td class="sm">' + esc(r[2]) + '</td><td class="xs faint">' + esc(r[3]) + '</td></tr>'; }).join('') + '</tbody></table></div>' });
  }
  function versions(r) {
    var k = r.kb, vs = k.id === 'credit' ? D.VERS : k.ver === 'v0' ? [] : [{ v: k.ver, at: k.updated, by: k.owner, st: 'Current', note: 'Current published version.', ch: { docs: '+' + k.docs, ents: '+' + k.ents, rels: '+' + k.rels } }];
    var un = unpub(k);
    var h = head('Versions', 'Published versions of this Knowledge Base and every change made to it.', '') +
      (un.length ? '<div class="panel row" style="padding:10px 14px;background:var(--warn-soft);border-color:transparent">' + I('edit') + '<span class="sm grow"><b>' + un.length + ' unpublished changes.</b> Publish a new version to make them available in search and APIs.</span><button type="button" class="btn btn-sm" data-vlog>Review changes</button></div>' : '') +
      '<div class="tabs" role="tablist"><button type="button" role="tab" data-vt="timeline" aria-selected="' + (VTAB === 'timeline') + '">Versions</button><button type="button" role="tab" data-vt="log" aria-selected="' + (VTAB === 'log') + '">Change log</button></div><div data-vbody></div>';
    return { html: h, mount: function (root) {
      var body = root.querySelector('[data-vbody]');
      function draw() {
        root.querySelectorAll('[data-vt]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-vt') === VTAB); });
        if (VTAB === 'timeline') {
          if (!vs.length) { body.innerHTML = '<div class="panel empty"><b>No published versions yet</b><span class="sm">Publish the Knowledge Base to create v1.0.</span></div>'; return; }
          var sel = vs.filter(function (v) { return v.v === VSEL; })[0] || vs[0], gi = function (v) { return 'g' + (vs.length - vs.indexOf(v)); };
          var MAP = { Added: 'Add', Uploaded: 'Add', Created: 'Add', Edited: 'Edit', Updated: 'Edit', Corrected: 'Edit', Restored: 'Edit', Removed: 'Delete', Deleted: 'Delete' };
          var chg = sel.chg || D.CLOG.filter(function (c) { return c.v === sel.v && c.obj !== 'Version'; }).map(function (c) { return [MAP[c.act] || 'Edit', c.target, c.obj]; });
          var cnt = { Add: 0, Edit: 0, Delete: 0 }; chg.forEach(function (c) { cnt[c[0]] = (cnt[c[0]] || 0) + 1; });
          var cur = sel.st === 'Current', comp = vcomp(sel, chg), kg = chg.filter(function (c) { return KGOBJ[c[2]]; });
          var at0 = new Date(sel.at).getTime();
          var ACT = { Add: 'Added', Edit: 'Edited', Delete: 'Deleted' }, PILL = { Add: 'ok', Edit: '', Delete: 'err' };
          function sec(key, title, n, inner) { return '<details class="vsec" data-vsec="' + key + '"' + (VOPEN[key] ? ' open' : '') + '><summary><span class="vsec-c">' + I('chevr') + '</span><span class="vsec-t">' + title + '</span>' + (n != null ? '<span class="cnt-chip">' + n + '</span>' : '') + '</summary><div class="vsec-b">' + inner + '</div></details>'; }
          var stat = function (lbl, v) { return '<span class="vstat"><b>' + esc(v) + '</b> ' + lbl + '</span>'; };
          var kgRows = kg.map(function (c) {
            var ba = /^(.*?):\s*(.+?)\s*→\s*(.+)$/.exec(c[1]);
            return '<div class="vrow"><span class="pill ' + (PILL[c[0]] || '') + '">' + (ACT[c[0]] || c[0]) + '</span><div class="grow" style="min-width:0"><div class="sm">' + esc(ba ? ba[1] : c[1]) + '</div><div class="xs faint">' + esc(c[2]) + (ba ? ' · <del>' + esc(ba[2]) + '</del> → <ins>' + esc(ba[3]) + '</ins>' : '') + '</div></div>' + (c[3] ? '<span class="mono xs faint">' + c[3] + '</span>' : '') + '</div>';
          }).join('');
          var chRows = chg.map(function (c, i) { return '<div class="vrow"><span class="pill ' + (PILL[c[0]] || '') + '">' + (ACT[c[0]] || c[0]) + '</span><div class="grow" style="min-width:0"><div class="sm">' + esc(c[1]) + '</div><div class="xs faint">' + esc(c[2]) + ' · ' + esc(U.user(sel.by).name) + ' · ' + window.UPF(new Date(at0 - (i + 1) * 9 * 60000).toISOString()) + '</div></div></div>'; }).join('');
          body.innerHTML = '<div class="split l vsplit"><section class="panel" style="padding:8px"><div class="panel-h" style="padding:6px 8px 10px"><h2 class="sec grow">Version history</h2></div><ol class="tl vtl">' + vs.map(function (v) {
            return '<li class="' + (v === sel ? 'is-sel ' : '') + (v.st === 'Current' ? 'is-cur' : '') + '"><span class="pt"></span><button type="button" data-vs="' + v.v + '"><span class="row" style="gap:8px"><b class="mono" style="font-size:13px">' + v.v + '</b>' + (v.st === 'Current' ? '<span class="pill ok">Current</span>' : '') + '<span class="grow"></span><span class="xs faint">' + U.rel(v.at) + '</span></span><span class="sm vtl-n">' + esc(v.note) + '</span></button></li>';
          }).join('') + '</ol></section>' +
            '<section class="panel"><div class="panel-h vhd"><div class="grow" style="min-width:0"><div class="row" style="gap:8px"><h2 class="sec">Version ' + sel.v + '</h2>' + (cur ? '<span class="pill ok">Current</span>' : '') + '</div><div class="xs faint">' + window.UPF(sel.at) + ' · ' + esc(U.user(sel.by).name) + '</div></div>' +
            (vs.length > 1 ? '<select class="sel sel-sm" id="kv-cmp" aria-label="Compare with version"><option value="">Compare with…</option>' + vs.filter(function (v) { return v !== sel; }).map(function (v) { return '<option>' + v.v + '</option>'; }).join('') + '</select>' : '') +
            '<a class="btn btn-g btn-i btn-sm" href="#kb-' + k.id + '-playground" title="Open Explorer" aria-label="Open Explorer">' + I('compass') + '</a>' + (!cur && canEdit(k) ? '<button type="button" class="btn btn-sm" data-vrestore="' + sel.v + '">' + I('undo') + 'Restore</button>' : '') + '</div>' +
            '<div class="panel-b vbody"><p class="vnote">' + esc(sel.note) + '</p><div class="vstats">' + stat('documents', sel.ch.docs) + stat('entities', sel.ch.ents) + stat('relationships', sel.ch.rels) + '<span class="grow"></span><button type="button" class="btn btn-g btn-sm" data-vall>' + (VOPEN.kg && VOPEN.chg && VOPEN.det ? 'Collapse all' : 'Expand all') + '</button></div>' +
            (kg.length ? sec('kg', 'Knowledge Graph changes', kg.length, kgRows) : '') +
            sec('chg', 'Changes in this version', chg.length, (chg.length ? chRows : '<p class="sm muted" style="margin:0;padding:10px 12px">No itemised changes for this version.</p>') + '<a class="lnk xs vlog" href="#kb-' + k.id + '-versions" data-vlog>Open in change log</a>') +
            sec('det', 'Version details', null, '<dl class="dl" style="grid-template-columns:150px 1fr;padding:10px 12px"><dt>Changed components</dt><dd>' + comp.join(', ') + '</dd><dt>Processed</dt><dd>' + esc(vproc(comp)) + '</dd><dt>Published graph</dt><dd><span class="mono">' + gi(sel) + '</span></dd><dt>Used by</dt><dd>' + (cur ? 'Explorer, the APIs and Evaluation' : 'Not in use') + ' · read only</dd></dl>') +
            '</div></section></div>';
          body.querySelectorAll('[data-vsec]').forEach(function (d) { d.addEventListener('toggle', function () { VOPEN[d.getAttribute('data-vsec')] = d.open; var all = body.querySelector('[data-vall]'); if (all) all.textContent = VOPEN.kg && VOPEN.chg && VOPEN.det ? 'Collapse all' : 'Expand all'; }); });
          var cs = body.querySelector('#kv-cmp'); if (cs) cs.onchange = function (e) { if (e.target.value) vcompare(sel, vs.filter(function (v) { return v.v === e.target.value; })[0], gi, MAP); e.target.value = ''; };
        } else {
          var q = VF.q.toLowerCase(), list = D.CLOG.filter(function (c) { return k.id === 'credit' && (!q || c.target.toLowerCase().indexOf(q) !== -1) && (!VF.obj || c.obj === VF.obj) && (!VF.by || c.by === VF.by); });
          var objs = {}, bys = {}; D.CLOG.forEach(function (c) { objs[c.obj] = 1; bys[c.by] = 1; });
          var pg = PAGER.clog || 1, size = 10; if ((pg - 1) * size >= list.length) pg = 1;
          body.innerHTML = '<div class="toolbar" style="margin-bottom:12px"><label class="search"><span class="sr">Search changes</span>' + I('search') + '<input class="inp" id="vl-q" placeholder="Search changes" value="' + esc(VF.q) + '"></label><select class="sel" id="vl-o" aria-label="Object"><option value="">All objects</option>' + Object.keys(objs).map(function (o) { return '<option' + (VF.obj === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select><select class="sel" id="vl-b" aria-label="User"><option value="">Anyone</option>' + Object.keys(bys).map(function (o) { return '<option value="' + o + '"' + (VF.by === o ? ' selected' : '') + '>' + esc(U.user(o).name) + '</option>'; }).join('') + '</select></div>' +
            '<div class="panel">' + (list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Change</th><th>Object</th><th>By</th><th>Version</th><th>Time</th></tr></thead><tbody>' + list.slice((pg - 1) * size, pg * size).map(function (c) { return '<tr><td style="min-width:280px"><span class="muted">' + c.act + '</span> ' + esc(c.target) + '</td><td><span class="pill">' + c.obj + '</span></td><td>' + U.who(c.by) + '</td><td>' + (c.v === 'Unpublished' ? U.st('Unpublished') : '<span class="ver">' + c.v + '</span>') + '</td><td class="muted" style="white-space:nowrap">' + U.dtime(c.at) + '</td></tr>'; }).join('') + '</tbody></table></div>' + U.pager(list.length, pg, size, 'clog') : '<div class="empty"><b>No changes found</b></div>') + '</div>';
          var qi = body.querySelector('#vl-q'); qi.addEventListener('input', function (e) { VF.q = e.target.value; PAGER.clog = 1; draw(); body.querySelector('#vl-q').focus(); body.querySelector('#vl-q').setSelectionRange(VF.q.length, VF.q.length); });
          body.querySelector('#vl-o').onchange = function (e) { VF.obj = e.target.value; draw(); };
          body.querySelector('#vl-b').onchange = function (e) { VF.by = e.target.value; draw(); };
        }
      }
      draw();
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-vt]'))) { VTAB = b.getAttribute('data-vt'); draw(); return; }
        if (e.target.closest('[data-vlog]')) { VTAB = 'log'; VF.obj = ''; draw(); return; }
        if ((b = e.target.closest('[data-vs]'))) { VSEL = b.getAttribute('data-vs'); draw(); return; }
        if (e.target.closest('[data-vall]')) { var on = !(VOPEN.kg && VOPEN.chg && VOPEN.det); VOPEN.kg = VOPEN.chg = VOPEN.det = on; draw(); return; }
        if ((b = e.target.closest('[data-vrestore]'))) {
          var v = b.getAttribute('data-vrestore'), next = bump(k.ver);
          U.confirm({ title: 'Restore ' + v + '?', text: 'ECP publishes the content of ' + v + ' as a new version ' + next + '. Current and newer versions stay in the history.', ok: 'Restore as ' + next, fn: function () {
            D.VERS.forEach(function (x) { if (x.st === 'Current') x.st = 'Archived'; });
            D.VERS.unshift({ v: next, at: D.NOW.toISOString(), by: D.ME, st: 'Current', note: 'Restored from ' + v + '.', ch: { docs: '~', ents: '~', rels: '~' } });
            D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, act: 'Restored', obj: 'Version', target: v + ' as ' + next, v: next });
            k.ver = next; VSEL = next; U.toast('Restored ' + v + ' as ' + next); APP.rerender();
          } });
        }
      });
    } };
  }

  /* ---------- Settings · People & agents (same component as Level 1 Access management, locked to this KB) ---------- */
  function access(r) {
    var o = window.ACCESSUI(r.kb.id);
    return { html: head('People & agents', 'Who can use this Knowledge Base or some of its documents. People can edit or only view; agents can only retrieve content.', '<button type="button" class="btn btn-p" data-grant>' + I('plus') + 'Grant access</button>') + o.html, mount: o.mount };
  }

  window.L2P = { overview: overview, sources: sources, doc: docDetail, construction: construction, job: jobView, versions: versions, access: access };
})();
