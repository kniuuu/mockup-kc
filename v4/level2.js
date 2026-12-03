/* Level 2 · Knowledge Base workspace (part 1): Overview, Sources, Document Detail, Construction, Versions, Settings (People access). */
(function () {
  var D = window.ECP, U = window.UI, I = U.I, esc = U.esc;
  var PAGER = window.PAGER;
  function docs(k) { return D.DOCS[k.id] || (D.DOCS[k.id] = []); }
  function canEdit(k) { return k.role === 'Owner' || k.role === 'Editor'; }
  function head(t, p, acts) { return '<div class="page-h"><div><h1 style="font-size:19px">' + t + '</h1>' + (p ? '<p>' + p + '</p>' : '') + '</div>' + (acts ? '<div class="acts">' + acts + '</div>' : '') + '</div>'; }
  function unpub(k) { return k.id === 'credit' ? D.CLOG.filter(function (c) { return c.v === 'Unpublished'; }) : []; }
  function bump(v) { var m = /v(\d+)(?:\.(\d+))?/.exec(v || 'v0'); return +m[1] === 0 ? 'v1.0' : 'v' + m[1] + '.' + ((+m[2] || 0) + 1); }
  window.L2U = { docs: docs, canEdit: canEdit, head: head, srcFilter: function (st) { SF.q = SF.type = SF.src = ''; SF.st = st; PAGER.src = 1; }, cTab: function (t) { CTAB = t; } };

  /* ---------- publish (header action) ---------- */
  KBACT.publish = function (k) {
    var ch = unpub(k), next = bump(k.ver), first = k.ver === 'v0';
    U.modal({ title: 'Publish ' + next, sub: 'Search, Q&A and APIs will use this version once it is published.', body:
      (ch.length ? '<div class="xs faint" style="margin-bottom:6px">' + ch.length + ' unpublished changes</div><div class="list" style="border:1px solid var(--line);border-radius:10px;margin-bottom:14px">' + ch.map(function (c) { return '<div class="li" style="padding:9px 12px"><span class="pill">' + c.act + '</span><span class="grow sm trunc">' + c.obj + ' · ' + esc(c.target) + '</span><span class="when">' + U.rel(c.at) + '</span></div>'; }).join('') + '</div>' : '<p class="muted" style="margin-bottom:14px">' + (first ? 'This will be the first published version of this Knowledge Base.' : 'No unpublished changes. Publishing creates a new version identical to ' + k.ver + '.') + '</p>') +
      '<label class="fld">Release note<textarea class="ta" id="pb-n" placeholder="What changed in this version?"></textarea></label>',
      buttons: [{ label: 'Cancel' }, { label: 'Publish ' + next, cls: 'btn-p', fn: function (sc) {
        var note = sc.querySelector('#pb-n').value.trim() || 'Published ' + ch.length + ' changes.';
        if (k.id === 'credit') { D.VERS.forEach(function (v) { if (v.st === 'Current') v.st = 'Archived'; }); D.VERS.unshift({ v: next, at: D.NOW.toISOString(), by: D.ME, st: 'Current', note: note, ch: { docs: '~' + ch.filter(function (c) { return c.obj === 'Document'; }).length, ents: '~1', rels: '~' + ch.filter(function (c) { return c.obj === 'Relationship'; }).length } }); ch.forEach(function (c) { c.v = next; }); D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, act: 'Published', obj: 'Version', target: next, v: next }); }
        k.ver = next; k.updated = D.NOW.toISOString(); if (k.status === 'Draft') k.status = 'Active';
        D.ACT.unshift({ at: D.NOW.toISOString(), kb: k.id, by: D.ME, type: 'Publish', t: 'Published version ' + next });
        U.toast(next + ' published'); location.hash = 'kb-' + k.id + '-versions'; APP.rerender();
      } }] });
  };

  /* ---------- Overview ---------- */
  function overview(r) {
    var k = r.kb, ds = docs(k), pub = ds.filter(function (d) { return d.status === 'Published'; }).length, run = ds.filter(function (d) { return d.status === 'Processing'; }).length, fail = ds.filter(function (d) { return d.status === 'Failed'; }).length, dr = ds.filter(function (d) { return d.status === 'Draft'; }).length;
    if (k.fresh && !ds.length) {
      return { html: '<div class="panel" style="padding:28px"><h2 class="sec" style="font-size:17px">Set up your Knowledge Base</h2><p class="muted" style="margin:4px 0 18px">Three steps to make its knowledge searchable.</p><ol class="steps">' +
        [['Add documents', 'Upload files or connect a source. ECP parses, chunks and extracts knowledge.', '<a class="btn btn-p btn-sm" href="#kb-' + k.id + '-sources">' + I('upload') + 'Add documents</a>'], ['Review quality', 'Check AI Issues and correct entities and relationships.', ''], ['Publish and share', 'Publish the first version and invite your team.', '<button type="button" class="btn btn-sm" data-kbshare>' + I('share') + 'Invite people</button>']].map(function (s, i) {
          return '<li><span class="dot" style="background:var(--accent-soft);color:var(--accent-ink);font-weight:600;font-size:12px">' + (i + 1) + '</span><div><b>' + s[0] + '</b><div class="sm muted">' + s[1] + '</div></div><div>' + s[2] + '</div></li>';
        }).join('') + '</ol></div>' + about(k) };
    }
    var tot = Math.max(1, ds.length), bars = [['Published', pub, 'ok'], ['Draft', dr, ''], ['Processing', run, 'info'], ['Failed', fail, '']];
    var acts = (k.id === 'credit' ? D.CLOG : []).slice(0, 6);
    var h = '<div class="stats">' + [['Documents', k.docs || ds.length, 'file', 'sources'], ['Chunks', k.chunks, 'layers', 'content'], ['Entities', k.ents, 'graph', 'graph'], ['Relationships', k.rels, 'link', 'graph']].map(function (s) {
        return '<a class="stat" href="#kb-' + k.id + '-' + s[3] + '"><span class="l">' + I(s[2]) + s[0] + '</span><span class="v">' + U.num(s[1]) + '</span></a>';
      }).join('') + '</div>' +
      '<div class="grid-32"><div style="display:flex;flex-direction:column;gap:16px;min-width:0">' +
      '<section class="panel"><div class="panel-h"><h2 class="sec grow">Processing status</h2><a class="btn btn-g btn-sm" href="#kb-' + k.id + '-construction">Open Construction ' + I('arrowr') + '</a></div><div class="panel-b" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="row" style="gap:12px"><span class="ico-sq ' + (fail ? 'err' : run ? 'info' : 'ok') + '" style="width:36px;height:36px">' + I(fail ? 'alert' : run ? 'refresh' : 'check') + '</span><div class="grow"><b>' + (fail ? fail + ' document' + (fail > 1 ? 's' : '') + ' failed to process' : run ? run + ' document' + (run > 1 ? 's are' : ' is') + ' being processed' : 'All documents are up to date') + '</b><div class="sm muted">' + (run ? D.JOBS.length + ' jobs running · last finished ' + U.rel(D.HIST[0].start) : 'Last processed ' + U.rel(D.HIST[0].start)) + '</div></div>' + (fail ? '<a class="btn btn-sm" href="#kb-' + k.id + '-sources">Review</a>' : '') + '</div>' +
        '<div style="display:flex;height:8px;border-radius:4px;overflow:hidden;background:var(--sunken)">' + bars.map(function (b, i) { return b[1] ? '<i style="width:' + (b[1] / tot * 100) + '%;background:' + ['var(--ok)', '#E39B1A', 'var(--info)', 'var(--err)'][i] + '"></i>' : ''; }).join('') + '</div>' +
        '<div class="row wrap" style="gap:18px">' + bars.map(function (b, i) { return '<span class="st ' + ['ok', 'warn', 'info', 'err'][i] + '">' + b[0] + ' <b style="color:var(--fg)">' + b[1] + '</b></span>'; }).join('') + '</div></div></section>' +
      about(k) + '</div>' +
      '<section class="panel"><div class="panel-h"><h2 class="sec grow">Recent activity</h2><a class="btn btn-g btn-sm" href="#kb-' + k.id + '-versions" data-gologs>View all</a></div><div class="list">' + (acts.length ? acts.map(function (c) {
        return '<div class="li" style="align-items:flex-start">' + U.av(c.by, true) + '<div class="grow"><div class="sm"><b style="font-weight:500">' + esc(U.user(c.by).name) + '</b> <span class="muted">' + c.act.toLowerCase() + ' ' + c.obj.toLowerCase() + '</span></div><div class="sm trunc">' + esc(c.target) + '</div><div class="xs faint">' + U.rel(c.at) + '</div></div></div>';
      }).join('') : '<div class="empty sm">No activity yet.</div>') + '</div></section></div>';
    return { html: h, mount: function (root) { var g = root.querySelector('[data-gologs]'); if (g) g.onclick = function () { VTAB = 'log'; }; } };
  }
  function about(k) {
    return '<section class="panel"><div class="panel-h"><h2 class="sec grow">About this Knowledge Base</h2>' + (k.role === 'Owner' ? '<button type="button" class="btn btn-sm" data-kbedit>' + I('edit') + 'Edit</button>' : '') + '</div><div class="panel-b" style="display:flex;flex-direction:column;gap:14px"><p>' + esc(k.desc) + '</p>' +
      (k.tags.length ? '<div class="row wrap" style="gap:5px">' + k.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
      '<dl class="dl"><dt>Created</dt><dd>' + U.date(k.created) + ' by ' + esc(U.user(k.owner).name) + '</dd><dt>Document source</dt><dd>' + esc(k.source) + '</dd><dt>Content language</dt><dd>' + k.lang + '</dd><dt>Ontology</dt><dd>' + (k.id === 'credit' ? 'Tín dụng doanh nghiệp' : 'Global') + ' · <a style="color:var(--accent-ink)" href="#kb-' + k.id + '-correction" data-goont>View types</a></dd></dl></div></section>';
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-kbedit]')) { var m = /^#kb-([a-z0-9]+)/.exec(location.hash); KBACT.edit(APP.kb(m[1])); }
    if (e.target.closest('[data-goont]')) window.KCMODE = 'ont';
  });

  /* ---------- Sources ---------- */
  var SF = { q: '', st: '', type: '', src: '' };
  function sources(r) {
    var k = r.kb, ds = docs(k), types = {}, srcs = {};
    ds.forEach(function (d) { types[d.type] = 1; srcs[d.src] = 1; });
    var h = head('Sources', 'Documents in this Knowledge Base. Open a document to see its content, chunks, knowledge and history.', canEdit(k) ? (k.source.indexOf('Upload') ? '<button type="button" class="btn" data-sync>' + I('refresh') + 'Sync now</button>' : '') + '<button type="button" class="btn btn-p" data-upload>' + I('upload') + 'Upload documents</button>' : '') +
      '<div class="toolbar"><label class="search"><span class="sr">Search documents</span>' + I('search') + '<input class="inp" id="sr-q" placeholder="Search documents" value="' + esc(SF.q) + '"></label>' +
      '<select class="sel" id="sr-st" aria-label="Status"><option value="">All statuses</option>' + ['Published', 'Draft', 'Processing', 'Queued', 'Failed'].map(function (s) { return '<option' + (SF.st === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
      '<select class="sel" id="sr-t" aria-label="File type"><option value="">All file types</option>' + Object.keys(types).map(function (s) { return '<option' + (SF.type === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
      '<select class="sel" id="sr-s" aria-label="Source"><option value="">All sources</option>' + Object.keys(srcs).map(function (s) { return '<option' + (SF.src === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select><span class="grow"></span><span class="muted sm" data-sr-n></span></div>' +
      '<div class="panel" data-sr-res></div>';
    return { html: h, mount: function (root) {
      var box = root.querySelector('[data-sr-res]');
      function draw() {
        var q = SF.q.toLowerCase(), list = ds.filter(function (d) { return (!q || d.name.toLowerCase().indexOf(q) !== -1) && (!SF.st || d.status === SF.st) && (!SF.type || d.type === SF.type) && (!SF.src || d.src === SF.src); });
        var pg = PAGER.src || 1, size = 10; if ((pg - 1) * size >= list.length) pg = 1;
        root.querySelector('[data-sr-n]').textContent = list.length + ' document' + (list.length === 1 ? '' : 's');
        if (!ds.length) { box.innerHTML = '<div class="empty"><span class="ico-sq" style="width:40px;height:40px">' + I('file') + '</span><b>No documents yet</b><span class="sm">Upload files or connect a source to start building this Knowledge Base.</span>' + (canEdit(k) ? '<button type="button" class="btn btn-p btn-sm" data-upload style="margin-top:6px">' + I('upload') + 'Upload documents</button>' : '') + '</div>'; return; }
        box.innerHTML = list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Name</th><th>Status</th><th>Version</th><th>Source</th><th class="n">Chunks</th><th>Updated</th><th><span class="sr">Actions</span></th></tr></thead><tbody>' + list.slice((pg - 1) * size, pg * size).map(function (d) {
          return '<tr class="click" data-doc="' + d.id + '"><td style="min-width:300px"><div class="row" style="gap:10px"><span class="faint">' + I('file') + '</span><div class="grow"><div class="ttl trunc">' + esc(d.name) + '</div><div class="xs faint">' + d.type + ' · ' + d.pages + ' pages · ' + d.size + '</div></div></div></td><td>' + U.st(d.status) + '</td><td><span class="ver">' + d.ver + '</span></td><td class="muted">' + esc(d.src) + '</td><td class="n">' + (d.chunks ? U.num(d.chunks) : '—') + '</td><td style="white-space:nowrap"><div>' + U.rel(d.updated) + '</div><div class="xs faint">' + esc(U.user(d.by).name) + '</div></td><td class="act"><button type="button" class="btn btn-g btn-i btn-sm" data-dm="' + d.id + '" aria-label="More actions for ' + esc(d.name) + '">' + I('more') + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' + U.pager(list.length, pg, size, 'src') : '<div class="empty"><b>No documents match</b><button type="button" class="btn btn-sm" data-srclear style="margin-top:6px">Clear filters</button></div>';
      }
      draw();
      root.querySelector('#sr-q').addEventListener('input', function (e) { SF.q = e.target.value; PAGER.src = 1; draw(); });
      [['#sr-st', 'st'], ['#sr-t', 'type'], ['#sr-s', 'src']].forEach(function (x) { root.querySelector(x[0]).onchange = function (e) { SF[x[1]] = e.target.value; PAGER.src = 1; draw(); }; });
      root.addEventListener('click', function (e) {
        var b;
        if (e.target.closest('[data-upload]')) return upload(k);
        if (e.target.closest('[data-sync]')) { startJob(k, 'Incremental sync · ' + k.source, ['Quy định cho vay hợp vốn', 'Danh mục ngành hạn chế cấp tín dụng'], 'Manual'); U.toast('Sync started. Follow progress in Construction.'); return; }
        if (e.target.closest('[data-srclear]')) { SF.q = SF.st = SF.type = SF.src = ''; APP.rerender(); return; }
        if ((b = e.target.closest('[data-dm]'))) {
          e.stopPropagation(); var d = ds.filter(function (x) { return x.id === b.getAttribute('data-dm'); })[0];
          var items = [{ label: 'Open', icon: 'arrowr', fn: function () { DOCTAB = 'preview'; location.hash = 'kb-' + k.id + '-doc-' + d.id; } }, { label: 'View history', icon: 'clock', fn: function () { DOCTAB = 'history'; location.hash = 'kb-' + k.id + '-doc-' + d.id; } }, { label: 'Share', icon: 'share', fn: function () { shareDoc(d); } }];
          if (canEdit(k)) items.push({ label: 'Reprocess', icon: 'refresh', fn: function () { d.status = 'Processing'; startJob(k, 'Reprocess · 1 document', [d.name], 'Manual'); U.toast('Reprocessing "' + d.name + '"'); draw(); } }, '-', { label: 'Remove from KB', icon: 'trash', danger: true, fn: function () { U.confirm({ title: 'Remove document?', text: '"' + esc(d.name) + '" and the knowledge extracted from it will be removed when you publish the next version.', ok: 'Remove', danger: true, fn: function () { ds.splice(ds.indexOf(d), 1); D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, act: 'Removed', obj: 'Document', target: d.name, v: 'Unpublished' }); U.toast('Document removed'); draw(); } }); } });
          U.menu(b, items); return;
        }
        if ((b = e.target.closest('[data-doc]'))) { DOCTAB = 'preview'; location.hash = 'kb-' + k.id + '-doc-' + b.getAttribute('data-doc'); }
      });
    } };
  }
  function upload(k) {
    var files = [];
    U.modal({ title: 'Upload documents', sub: 'PDF, DOCX, PPTX, XLSX or TXT up to 50 MB each. Processing starts right after upload.', body:
      '<label class="panel" for="up-f" data-drop style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:28px;border-style:dashed;cursor:pointer;text-align:center"><span class="ico-sq acc" style="width:40px;height:40px">' + I('upload') + '</span><b>Drop files here or browse</b><span class="sm muted">You can select several files</span></label><input type="file" id="up-f" multiple class="sr" accept=".pdf,.docx,.pptx,.xlsx,.txt"><div data-up-list style="margin-top:12px"></div>' +
      '<label class="fld" style="margin-top:12px">Metadata template<select class="sel" id="up-m"><option>Use KB metadata definition</option><option>Fill in later</option></select></label>',
      buttons: [{ label: 'Cancel' }, { label: 'Upload', cls: 'btn-p', fn: function (sc) {
        if (!files.length) { U.toast('Choose at least one file'); return false; }
        var ds = docs(k);
        files.forEach(function (f, i) { ds.unshift({ id: 'u' + Date.now() % 100000 + i, name: f.name.replace(/\.[^.]+$/, ''), type: (f.name.split('.').pop() || 'PDF').toUpperCase(), pages: 1 + Math.round(f.size / 40000), src: 'Upload', status: 'Processing', ver: 'v1', updated: D.NOW.toISOString(), by: D.ME, chunks: 0, size: Math.max(1, Math.round(f.size / 1024)) + ' KB' }); });
        k.docs = ds.length; k.fresh = false;
        D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, act: 'Uploaded', obj: 'Document', target: files.length + ' files', v: 'Unpublished' });
        startJob(k, 'Upload · ' + files.length + ' document' + (files.length > 1 ? 's' : ''), files.map(function (f) { return f.name.replace(/\.[^.]+$/, ''); }), 'Manual');
        U.toast(files.length + ' document' + (files.length > 1 ? 's' : '') + ' uploaded. Processing started.'); APP.rerender();
      } }],
      mount: function (sc) {
        var inp = sc.querySelector('#up-f'), drop = sc.querySelector('[data-drop]');
        function list() { sc.querySelector('[data-up-list]').innerHTML = files.map(function (f, i) { return '<div class="row" style="padding:6px 0;border-top:1px solid var(--line)"><span class="faint">' + I('file') + '</span><span class="grow trunc">' + esc(f.name) + '</span><span class="xs faint">' + Math.max(1, Math.round(f.size / 1024)) + ' KB</span><button type="button" class="btn btn-g btn-i btn-sm" data-uprm="' + i + '" aria-label="Remove">' + I('x') + '</button></div>'; }).join(''); }
        inp.onchange = function () { files = files.concat([].slice.call(inp.files)); list(); };
        drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.style.borderColor = 'var(--accent)'; });
        drop.addEventListener('dragleave', function () { drop.style.borderColor = ''; });
        drop.addEventListener('drop', function (e) { e.preventDefault(); drop.style.borderColor = ''; files = files.concat([].slice.call(e.dataTransfer.files)); list(); });
        sc.addEventListener('click', function (e) { var b = e.target.closest('[data-uprm]'); if (b) { files.splice(+b.getAttribute('data-uprm'), 1); list(); } });
      } });
  }
  function shareDoc(d) {
    U.modal({ title: 'Share document', sub: esc(d.name), body: '<div class="form"><div class="row"><input class="inp grow" id="sd-e" placeholder="Name or email" aria-label="Email"><select class="sel" id="sd-r" aria-label="Access"><option>Can view</option><option>Can comment</option></select></div><p class="sm muted">People you share with can open this document only, not the whole Knowledge Base.</p><div class="row"><span class="grow sm muted">' + I('link') + ' Anyone in MSB with the link can view</span><button type="button" class="btn btn-sm" data-cl>' + I('copy') + 'Copy link</button></div></div>',
      buttons: [{ label: 'Done' }, { label: 'Share', cls: 'btn-p', fn: function (sc) { if (!U.need(sc, '#sd-e', 'Enter an email address.')) return false; U.toast('Shared with ' + sc.querySelector('#sd-e').value.trim()); } }],
      mount: function (sc) { sc.querySelector('[data-cl]').onclick = function () { COPY('https://ecp.msb.com.vn/doc/' + d.id, 'Link copied'); }; } });
  }

  /* ---------- jobs ---------- */
  function startJob(k, name, names, trig) {
    D.JOBS.unshift({ id: 'JOB-' + (1290 + D.JOBS.length + D.HIST.length - 9), name: name, trig: trig, by: D.ME, start: D.NOW.toISOString(), prog: 0, kb: k.id, docs: names.map(function (n) { return [n, 'Queued']; }) });
  }
  var STEPS = ['Queued', 'Parsing', 'Chunking', 'Extracting', 'Done'];
  setInterval(function () {
    D.JOBS.slice().forEach(function (j) {
      j.prog = Math.min(100, j.prog + 4);
      var n = j.docs.length;
      j.docs.forEach(function (d, i) { var p = j.prog / 100 * n - i; d[1] = p >= 1 ? 'Done' : p > .66 ? 'Extracting' : p > .33 ? 'Chunking' : p > 0 ? 'Parsing' : 'Queued'; });
      if (j.prog >= 100) {
        D.JOBS.splice(D.JOBS.indexOf(j), 1);
        D.HIST.unshift({ id: j.id, name: j.name, st: 'Completed', n: n, ok: n, start: j.start, dur: Math.round(n * 0.8) + 'm ' + (10 + n * 7) % 60 + 's', by: j.by, docs: j.docs });
        Object.keys(D.DOCS).forEach(function (kid) { D.DOCS[kid].forEach(function (d) { if (d.status === 'Processing' && j.docs.some(function (x) { return x[0] === d.name; })) { d.status = 'Published'; d.chunks = 20 + d.pages * 6; } }); });
        D.NOTI.unshift({ id: Date.now(), at: D.NOW.toISOString(), type: 'processing', ic: 'ok', unread: true, kb: j.kb || 'credit', t: 'Processing completed: ' + j.name, d: n + ' documents processed', go: 'construction' });
        if (APP.refreshChrome) APP.refreshChrome();
      }
    });
  }, 1500);

  /* ---------- Document Detail ---------- */
  var DOCTAB = 'preview', DSEL = 'CH-003', DGSEL = null;
  function docDetail(r) {
    var k = r.kb, d = docs(k).filter(function (x) { return x.id === r.doc; })[0];
    if (!d) return { crumb: 'Not found', html: '<div class="panel empty"><b>Document not found</b><span class="sm">It may have been removed.</span><a class="btn btn-sm" href="#kb-' + k.id + '-sources">Back to Sources</a></div>' };
    var tabs = [['preview', 'Preview'], ['chunks', 'Chunks'], ['graph', 'Knowledge Graph'], ['metadata', 'Metadata'], ['history', 'History']];
    var acts = '<button type="button" class="btn" data-dshare>' + I('share') + 'Share</button>' + (d.draft && canEdit(k) ? '<button type="button" class="btn btn-g btn-d" data-dcancel>Cancel draft</button><button type="button" class="btn btn-p" data-dpub>' + I('send') + 'Publish version</button>' : '');
    var h = '<a class="back-link" href="#kb-' + k.id + '-sources" style="align-self:flex-start;margin:-6px 0 -8px -10px">' + I('arrowl') + 'Sources</a>' +
      '<div class="page-h"><span class="ico-sq" style="width:40px;height:40px">' + I('file') + '</span><div class="grow"><div class="row wrap" style="gap:10px"><h1 style="font-size:19px">' + esc(d.name) + '</h1>' + U.st(d.status) + '<span class="ver">' + d.ver + '</span></div><p class="sm">' + d.type + ' · ' + d.pages + ' pages · ' + d.size + ' · ' + esc(d.src) + ' · updated ' + U.rel(d.updated) + ' by ' + esc(U.user(d.by).name) + '</p></div><div class="acts">' + acts + '</div></div>' +
      (d.draft ? '<div class="panel row" style="padding:10px 14px;background:var(--warn-soft);border-color:transparent;color:var(--warn)">' + I('edit') + '<span class="sm grow" style="color:var(--fg)">You are viewing a draft. Search and APIs still use the published version until you publish.</span></div>' : '') +
      (d.err ? '<div class="panel row" style="padding:10px 14px;background:var(--err-soft);border-color:transparent;color:var(--err)">' + I('alert') + '<span class="sm grow" style="color:var(--fg)">' + esc(d.err) + '</span>' + (canEdit(k) ? '<button type="button" class="btn btn-sm" data-dre>Reprocess with OCR</button>' : '') + '</div>' : '') +
      '<div class="tabs" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" data-dt="' + t[0] + '" aria-selected="' + (DOCTAB === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div><div data-dbody></div>';
    return { crumb: d.name, html: h, mount: function (root) {
      var body = root.querySelector('[data-dbody]');
      function draw() {
        root.querySelectorAll('[data-dt]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-dt') === DOCTAB); });
        if (!d.chunks && DOCTAB !== 'metadata' && DOCTAB !== 'history') { body.innerHTML = '<div class="panel empty"><b>' + (d.status === 'Failed' ? 'No content: processing failed' : 'Content is being processed') + '</b><span class="sm">' + (d.status === 'Failed' ? 'Reprocess the document to extract its content.' : 'Preview, chunks and knowledge appear when processing finishes.') + '</span></div>'; return; }
        if (DOCTAB === 'preview') body.innerHTML = '<div class="doc"><h2>' + esc(d.name) + '</h2><p class="muted sm">Số: 2045/2026/QĐ-TGĐ · Hà Nội, ngày 15 tháng 06 năm 2026</p>' + D.CHUNKS.map(function (c, i) { return (i === 0 || c.h.indexOf('Chương') === 0 ? '<h3>' + esc(c.h) + '</h3>' : '<h3>' + esc(c.h) + '</h3>') + '<p class="chunk" data-pc="' + c.id + '" title="' + c.id + ' · page ' + c.p + '">' + esc(c.t) + '</p>'; }).join('') + '</div>';
        if (DOCTAB === 'chunks') {
          var c = D.CHUNKS.filter(function (x) { return x.id === DSEL; })[0] || D.CHUNKS[0], ents = D.NODES.filter(function (n) { return n.ch === c.id; });
          body.innerHTML = '<div class="split l"><div class="panel"><div class="panel-h"><b class="grow">' + D.CHUNKS.length + ' chunks</b><span class="xs faint">of ' + d.chunks + ' · sample</span></div><div class="list" style="max-height:560px;overflow:auto">' + D.CHUNKS.map(function (x) { return '<button type="button" class="li" data-cs="' + x.id + '" style="' + (x.id === c.id ? 'background:var(--accent-soft)' : '') + '"><div class="grow"><div class="row"><span class="mono">' + x.id + '</span><span class="xs faint">p.' + x.p + ' · ' + x.tok + ' tokens</span></div><div class="sm trunc">' + esc(x.h) + '</div></div></button>'; }).join('') + '</div></div>' +
            '<div class="panel"><div class="panel-h"><div class="grow"><b class="mono" style="font-size:13px">' + c.id + '</b> <span class="muted sm">· ' + esc(c.h) + '</span></div><span class="xs faint">Page ' + c.p + ' · ' + c.tok + ' tokens</span></div><div class="panel-b" style="display:flex;flex-direction:column;gap:16px"><p class="answer">' + esc(c.t) + '</p>' +
            '<div><div class="xs faint" style="margin-bottom:6px">Entities found in this chunk</div><div class="row wrap" style="gap:6px">' + (ents.length ? ents.map(function (n) { return '<span class="pill">' + esc(n.n) + ' <span class="faint">· ' + D.TYPES[n.type].label + '</span></span>'; }).join('') : '<span class="sm muted">None</span>') + '</div></div>' +
            '<div class="row" style="padding-top:12px;border-top:1px solid var(--line)"><span class="grow sm muted">Include this chunk in search and Q&amp;A</span><button type="button" class="switch" role="switch" aria-checked="' + !c.ex + '" data-cex aria-label="Include in search"></button></div></div></div></div>';
        }
        if (DOCTAB === 'graph') {
          var ids = {}; D.NODES.forEach(function (n) { if (n.doc === d.id || d.id !== 'd1' && n.doc === 'd1') ids[n.id] = 1; });
          D.EDGES.forEach(function (e) { if (ids[e.s] || ids[e.o]) { ids[e.s] = ids[e.o] = 1; } });
          var ns = D.NODES.filter(function (n) { return ids[n.id]; }).map(function (n) { return { id: n.id, n: n.n, k: D.TYPES[n.type].k, x: n.x, y: n.y }; });
          var es = D.EDGES.filter(function (e) { return ids[e.s] && ids[e.o]; });
          var g = U.graph({ nodes: ns, edges: es, w: 920, h: 440, sel: DGSEL, onSelect: function (t, id) { DGSEL = { t: t, id: id }; draw(); } });
          body.innerHTML = '<div class="split"><div style="display:flex;flex-direction:column;gap:10px;min-width:0">' + g.html + legend() + '</div>' + detail(DGSEL, k) + '</div>';
          g.mount(body);
        }
        if (DOCTAB === 'metadata') {
          body.innerHTML = '<div class="panel"><div class="panel-h"><div class="grow"><h2 class="sec">Metadata</h2><p class="sm muted">Fields come from this KB\'s Metadata Definition.</p></div>' + (canEdit(k) ? '<button type="button" class="btn btn-p btn-sm" data-msave>Save to draft</button>' : '') + '</div><div class="panel-b"><div class="form-2">' + D.META.map(function (m) {
            var v = D.DOCMETA[m.k] || '', ctl = m.t === 'Enum' ? '<select class="sel" id="dm-' + m.k + '"' + (canEdit(k) ? '' : ' disabled') + '><option value="">—</option>' + (m.opts || []).map(function (o) { return '<option' + (v === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>' : '<input class="inp" id="dm-' + m.k + '" type="' + (m.t === 'Date' ? 'date' : 'text') + '" value="' + esc(v) + '"' + (canEdit(k) ? '' : ' disabled') + '>';
            return '<label class="fld">' + esc(m.n) + (m.req ? ' <span style="color:var(--accent)">*</span>' : '') + ctl + '</label>';
          }).join('') + '</div></div></div>';
        }
        if (DOCTAB === 'history') {
          var n = parseInt((d.ver.match(/\d+/) || [1])[0], 10), rows = [];
          if (d.draft) rows.push(['Draft', d.updated, d.by, 'Edited metadata and 2 relationships', 'Unpublished']);
          for (var i = d.draft ? n - 1 : n; i >= 1; i--) rows.push(['v' + i, D.ago(4000 * (n - i + 1) + 300), i % 2 ? d.by : 'lh', i === 1 ? 'First version' : ['Updated Điều 8 and Điều 11', 'Added appendix tables', 'Corrected approval levels'][i % 3], i === (d.draft ? n - 1 : n) ? 'Current' : 'Archived']);
          body.innerHTML = '<div class="panel"><div class="panel-h"><h2 class="sec grow">Version history</h2>' + (rows.length > 1 ? '<button type="button" class="btn btn-sm" data-cmp>' + I('compare') + 'Compare versions</button>' : '') + '</div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Version</th><th>Status</th><th>Changes</th><th>By</th><th>Date</th></tr></thead><tbody>' + rows.map(function (x) { return '<tr><td><span class="ver">' + x[0] + '</span></td><td>' + U.st(x[4]) + '</td><td>' + esc(x[3]) + '</td><td>' + U.who(x[2]) + '</td><td class="muted">' + U.dtime(x[1]) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
        }
      }
      draw();
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-dt]'))) { DOCTAB = b.getAttribute('data-dt'); draw(); return; }
        if ((b = e.target.closest('[data-pc]'))) { DSEL = b.getAttribute('data-pc'); DOCTAB = 'chunks'; draw(); return; }
        if ((b = e.target.closest('[data-cs]'))) { DSEL = b.getAttribute('data-cs'); draw(); return; }
        if ((b = e.target.closest('[data-cex]'))) { var c = D.CHUNKS.filter(function (x) { return x.id === DSEL; })[0] || D.CHUNKS[0]; c.ex = !c.ex; b.setAttribute('aria-checked', !c.ex); U.toast(c.ex ? 'Chunk excluded from search' : 'Chunk included in search'); return; }
        if (e.target.closest('[data-dshare]')) return shareDoc(d);
        if (e.target.closest('[data-msave]')) { D.META.forEach(function (m) { var el = root.querySelector('#dm-' + m.k); if (el) D.DOCMETA[m.k] = el.value; }); markDraft(k, d, 'Metadata'); return; }
        if (e.target.closest('[data-dre]')) { d.status = 'Processing'; d.err = ''; startJob(k, 'Reprocess with OCR · 1 document', [d.name], 'Manual'); U.toast('Reprocessing started'); APP.rerender(); return; }
        if (e.target.closest('[data-dcancel]')) { U.confirm({ title: 'Cancel draft?', text: 'Your unpublished changes to this document will be discarded.', ok: 'Discard draft', danger: true, fn: function () { d.draft = false; d.status = 'Published'; d.ver = d.ver.replace(' draft', '').replace(/\d+/, function (x) { return +x - 1; }); U.toast('Draft discarded'); APP.rerender(); } }); return; }
        if (e.target.closest('[data-dpub]')) { U.confirm({ title: 'Publish ' + d.ver.replace(' draft', '') + '?', text: 'This version of "' + esc(d.name) + '" will be used by search and APIs after the next KB publish.', ok: 'Publish version', fn: function () { d.draft = false; d.status = 'Published'; d.ver = d.ver.replace(' draft', ''); D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, act: 'Updated', obj: 'Document', target: d.name + ' ' + d.ver, v: 'Unpublished' }); U.toast('Document version published'); APP.rerender(); } }); return; }
        if (e.target.closest('[data-cmp]')) return compare(d);
      });
    } };
  }
  function markDraft(k, d, what) {
    if (!d.draft) { d.draft = true; d.status = 'Draft'; d.ver = 'v' + (parseInt(d.ver.match(/\d+/)[0], 10) + 1) + ' draft'; }
    d.updated = D.NOW.toISOString(); d.by = D.ME;
    D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, act: 'Edited', obj: 'Metadata', target: d.name, v: 'Unpublished' });
    U.toast(what + ' saved to draft'); APP.rerender();
  }
  function compare(d) {
    var n = parseInt(d.ver.match(/\d+/)[0], 10), opts = [];
    for (var i = n; i >= 1; i--) opts.push('v' + i + (d.draft && i === n ? ' (draft)' : ''));
    function diff() {
      return '<div class="grid-2" style="font-size:13.5px;line-height:1.65"><div class="panel panel-b"><div class="xs faint" style="margin-bottom:6px">Older</div><p><b>Điều 8. Hạn mức tín dụng</b></p><p>Hạn mức tín dụng tối đa cho một khách hàng SME không vượt quá <mark style="background:var(--err-soft);text-decoration:line-through">15%</mark> vốn tự có của ngân hàng.</p><p><b>Điều 11.</b> Khoản cấp tín dụng đến 50 tỷ đồng do <mark style="background:var(--err-soft);text-decoration:line-through">Giám đốc Chi nhánh</mark> phê duyệt.</p></div>' +
        '<div class="panel panel-b"><div class="xs faint" style="margin-bottom:6px">Newer</div><p><b>Điều 8. Hạn mức tín dụng</b></p><p>Hạn mức tín dụng tối đa cho một khách hàng SME không vượt quá <mark style="background:var(--ok-soft)">12%</mark> vốn tự có của ngân hàng.</p><p><b>Điều 11.</b> Khoản cấp tín dụng đến 50 tỷ đồng do <mark style="background:var(--ok-soft)">Giám đốc Vùng</mark> phê duyệt.</p></div></div><p class="sm muted" style="margin-top:12px">2 changes in text · 1 relationship changed in the Knowledge Graph</p>';
    }
    U.modal({ wide: true, title: 'Compare versions', sub: esc(d.name), body: '<div class="row" style="margin-bottom:14px"><select class="sel sel-sm" id="cv-a" aria-label="Older version">' + opts.map(function (o, i) { return '<option' + (i === 1 ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>' + I('arrowr') + '<select class="sel sel-sm" id="cv-b" aria-label="Newer version">' + opts.map(function (o) { return '<option>' + o + '</option>'; }).join('') + '</select></div><div data-cvd>' + diff() + '</div>', mount: function (sc) { sc.addEventListener('change', function () { var a = sc.querySelector('#cv-a').value, b = sc.querySelector('#cv-b').value; sc.querySelector('[data-cvd]').innerHTML = a === b ? '<div class="empty sm"><b>Same version selected</b><span>Choose two different versions to compare.</span></div>' : diff(); }); } });
  }
  function legend() { return '<div class="glegend">' + Object.keys(D.TYPES).map(function (t) { return '<span><i style="border-color:' + { k1: 'var(--accent)', k2: 'var(--info)', k3: 'var(--ok)', k4: '#E39B1A', k5: 'var(--fg-3)', k6: 'var(--teal)' }[D.TYPES[t].k] + '"></i>' + D.TYPES[t].label + '</span>'; }).join('') + '</div>'; }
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
  window.L2U.legend = legend; window.L2U.detail = detail; window.L2U.docName = docName; window.L2U.startJob = startJob;

  /* ---------- Construction ---------- */
  var CTAB = 'running';
  function construction(r) {
    var k = r.kb;
    var h = head('Construction', 'Document processing: parsing, chunking and knowledge extraction.', canEdit(k) ? '<button type="button" class="btn" data-cupload>' + I('upload') + 'Upload documents</button>' : '') +
      '<div class="tabs" role="tablist"><button type="button" role="tab" data-ct="running" aria-selected="' + (CTAB === 'running') + '">Running <span class="cnt-chip" data-crn>' + D.JOBS.length + '</span></button><button type="button" role="tab" data-ct="history" aria-selected="' + (CTAB === 'history') + '">History <span class="cnt-chip">' + D.HIST.length + '</span></button></div><div data-cbody></div>';
    return { html: h, mount: function (root) {
      var body = root.querySelector('[data-cbody]');
      function draw() {
        root.querySelectorAll('[data-ct]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-ct') === CTAB); });
        root.querySelector('[data-crn]').textContent = D.JOBS.length;
        if (CTAB === 'running') {
          body.innerHTML = D.JOBS.length ? D.JOBS.map(function (j) {
            var done = j.docs.filter(function (d) { return d[1] === 'Done'; }).length;
            return '<section class="panel" style="margin-bottom:14px"><div class="panel-h" style="flex-wrap:wrap"><div class="grow"><div class="row wrap"><b>' + esc(j.name) + '</b>' + U.st('Running') + '</div><div class="xs faint">' + j.id + ' · ' + j.trig + ' · started ' + U.rel(j.start) + ' by ' + esc(U.user(j.by).name) + '</div></div>' + (canEdit(k) ? '<button type="button" class="btn btn-sm btn-d" data-jcancel="' + j.id + '">Cancel job</button>' : '') + '</div>' +
              '<div class="panel-b" style="display:flex;flex-direction:column;gap:8px"><div class="row"><div class="bar grow info" style="height:8px"><i style="width:' + j.prog + '%"></i></div><b class="num" style="min-width:42px;text-align:right">' + j.prog + '%</b></div><span class="sm muted">' + done + ' of ' + j.docs.length + ' documents done</span></div>' +
              '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Document</th><th>Step</th><th style="width:40%">Progress</th></tr></thead><tbody>' + j.docs.map(function (d) {
                var i = STEPS.indexOf(d[1]);
                return '<tr><td>' + esc(d[0]) + '</td><td>' + U.st(d[1]) + '</td><td><div class="row" style="gap:4px">' + STEPS.slice(1).map(function (s, x) { return '<span title="' + s + '" style="flex:1;height:4px;border-radius:2px;background:' + (x < i ? 'var(--ok)' : x === i ? 'var(--info)' : 'var(--sunken)') + '"></span>'; }).join('') + '</div><div class="xs faint" style="margin-top:3px">Parse · Chunk · Extract · Index</div></td></tr>';
              }).join('') + '</tbody></table></div></section>';
          }).join('') : '<div class="panel empty"><span class="ico-sq ok" style="width:40px;height:40px">' + I('check') + '</span><b>No jobs running</b><span class="sm">All documents are processed. New uploads and syncs appear here.</span></div>';
        } else {
          body.innerHTML = '<div class="panel"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Job</th><th>Status</th><th class="n">Documents</th><th>Started</th><th>Duration</th><th>Triggered by</th><th></th></tr></thead><tbody>' + D.HIST.map(function (j) {
            return '<tr class="click" data-jh="' + j.id + '"><td><div class="ttl">' + esc(j.name) + '</div><div class="xs faint mono">' + j.id + '</div></td><td>' + U.st(j.st) + '</td><td class="n">' + j.ok + ' / ' + j.n + '</td><td class="muted" style="white-space:nowrap">' + U.dtime(j.start) + '</td><td class="num">' + j.dur + '</td><td>' + U.who(j.by) + '</td><td class="act"><button type="button" class="btn btn-sm">View details</button></td></tr>';
          }).join('') + '</tbody></table></div></div>';
        }
      }
      draw();
      APP.every(function () { if (CTAB === 'running') draw(); }, 1500);
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-ct]'))) { CTAB = b.getAttribute('data-ct'); draw(); return; }
        if (e.target.closest('[data-cupload]')) return upload(k);
        if ((b = e.target.closest('[data-jcancel]'))) {
          var j = D.JOBS.filter(function (x) { return x.id === b.getAttribute('data-jcancel'); })[0];
          U.confirm({ title: 'Cancel job?', text: 'Documents already processed are kept. The others go back to their previous version.', ok: 'Cancel job', danger: true, fn: function () { if (D.JOBS.indexOf(j) < 0) return; D.JOBS.splice(D.JOBS.indexOf(j), 1); var ok = j.docs.filter(function (d) { return d[1] === 'Done'; }).length; D.HIST.unshift({ id: j.id, name: j.name, st: 'Cancelled', n: j.docs.length, ok: ok, start: j.start, dur: '—', by: j.by, docs: j.docs }); U.toast('Job cancelled'); draw(); } });
          return;
        }
        if ((b = e.target.closest('[data-jh]'))) {
          var h = D.HIST.filter(function (x) { return x.id === b.getAttribute('data-jh'); })[0], dl = h.docs || D.DOCS.credit.slice(0, h.n).map(function (d, i) { return [d.name, i < h.ok ? 'Done' : 'Failed']; });
          U.modal({ drawer: true, title: h.name, sub: h.id, body: '<dl class="dl"><dt>Status</dt><dd>' + U.st(h.st) + '</dd><dt>Started</dt><dd>' + U.dtime(h.start) + '</dd><dt>Duration</dt><dd>' + h.dur + '</dd><dt>Triggered by</dt><dd>' + esc(U.user(h.by).name) + '</dd><dt>Documents</dt><dd>' + h.ok + ' of ' + h.n + ' succeeded</dd></dl>' + (h.note ? '<div class="panel" style="margin-top:14px;padding:10px 12px;background:var(--warn-soft);border-color:transparent" class="sm">' + esc(h.note) + '</div>' : '') +
            '<h3 class="sub" style="margin:18px 0 6px">Documents</h3><div class="list" style="border:1px solid var(--line);border-radius:10px">' + dl.map(function (d) { return '<div class="li" style="padding:9px 12px"><span class="grow sm">' + esc(d[0]) + '</span>' + U.st(d[1] === 'Done' ? 'Completed' : d[1] === 'Queued' ? 'Cancelled' : d[1]) + '</div>'; }).join('') + '</div>' });
        }
      });
    } };
  }

  /* ---------- Versions ---------- */
  var VTAB = 'timeline', VSEL = null, VF = { q: '', obj: '', by: '' };
  function versions(r) {
    var k = r.kb, vs = k.id === 'credit' ? D.VERS : k.ver === 'v0' ? [] : [{ v: k.ver, at: k.updated, by: k.owner, st: 'Current', note: 'Current published version.', ch: { docs: '+' + k.docs, ents: '+' + k.ents, rels: '+' + k.rels } }];
    var un = unpub(k);
    var h = head('Versions', 'Published versions of this Knowledge Base and every change made to it.', canEdit(k) ? '<button type="button" class="btn btn-p" data-kbpublish>' + I('send') + 'Publish new version</button>' : '') +
      (un.length ? '<div class="panel row" style="padding:10px 14px;background:var(--warn-soft);border-color:transparent">' + I('edit') + '<span class="sm grow"><b>' + un.length + ' unpublished changes.</b> Publish a new version to make them available in search and APIs.</span><button type="button" class="btn btn-sm" data-vlog>Review changes</button></div>' : '') +
      '<div class="tabs" role="tablist"><button type="button" role="tab" data-vt="timeline" aria-selected="' + (VTAB === 'timeline') + '">Version timeline</button><button type="button" role="tab" data-vt="log" aria-selected="' + (VTAB === 'log') + '">Change log</button></div><div data-vbody></div>';
    return { html: h, mount: function (root) {
      var body = root.querySelector('[data-vbody]');
      function draw() {
        root.querySelectorAll('[data-vt]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-vt') === VTAB); });
        if (VTAB === 'timeline') {
          if (!vs.length) { body.innerHTML = '<div class="panel empty"><b>No published versions yet</b><span class="sm">Publish the Knowledge Base to create v1.0.</span></div>'; return; }
          var sel = vs.filter(function (v) { return v.v === VSEL; })[0] || vs[0];
          body.innerHTML = '<div class="split l"><div class="panel" style="padding:8px"><ol class="tl">' + vs.map(function (v) {
            return '<li class="' + (v === sel ? 'is-sel ' : '') + (v.st === 'Current' ? 'is-cur' : '') + '"><span class="pt"></span><button type="button" data-vs="' + v.v + '"><span class="row"><b class="mono" style="font-size:13px">' + v.v + '</b>' + (v.st === 'Current' ? '<span class="pill acc">Current</span>' : '') + '</span><span class="xs faint">' + U.date(v.at) + ' · ' + esc(U.user(v.by).name) + '</span></button></li>';
          }).join('') + '</ol></div>' +
            '<section class="panel"><div class="panel-h" style="flex-wrap:wrap"><div class="grow"><div class="row"><h2 class="sec">Version ' + sel.v + '</h2>' + U.st(sel.st) + '</div><div class="xs faint">Published ' + U.dtime(sel.at) + ' by ' + esc(U.user(sel.by).name) + '</div></div><a class="btn btn-sm" href="#kb-' + k.id + '-graph">' + I('graph') + 'View graph</a>' + (sel.st !== 'Current' && canEdit(k) ? '<button type="button" class="btn btn-sm" data-vrestore="' + sel.v + '">' + I('undo') + 'Restore</button>' : '') + '</div>' +
            '<div class="panel-b" style="display:flex;flex-direction:column;gap:16px"><p>' + esc(sel.note) + '</p><div class="stats" style="border-radius:10px">' + [['Documents', sel.ch.docs], ['Entities', sel.ch.ents], ['Relationships', sel.ch.rels], ['Status', sel.st]].map(function (s) { return '<div class="stat"><span class="l">' + s[0] + '</span><span class="v" style="font-size:17px">' + esc(s[1]) + '</span></div>'; }).join('') + '</div>' +
            '<div><h3 class="sub" style="margin-bottom:6px">Changes in this version</h3><div class="list" style="border:1px solid var(--line);border-radius:10px">' + (D.CLOG.filter(function (c) { return c.v === sel.v && c.obj !== 'Version'; }).map(function (c) { return '<div class="li" style="padding:9px 12px"><span class="pill">' + c.act + '</span><span class="sm muted">' + c.obj + '</span><span class="grow sm trunc">' + esc(c.target) + '</span><span class="when">' + esc(U.user(c.by).name) + '</span></div>'; }).join('') || '<div class="li sm muted" style="padding:9px 12px">Detailed changes are not recorded for this version.</div>') + '</div></div></div></section></div>';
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

  /* ---------- Settings · People access ---------- */
  function access(r) {
    var k = r.kb, list = D.ACCESS[k.id] || (D.ACCESS[k.id] = [[k.owner, 'Owner', k.updated], [D.ME, k.role, k.accessed]].filter(function (x, i, a) { return i === 0 || x[0] !== a[0][0]; })), own = k.role === 'Owner';
    var h = head('People access', 'Who can open this Knowledge Base and what they can do. Changes apply to this KB only.', own ? '<button type="button" class="btn btn-p" data-invite>' + I('plus') + 'Invite people</button>' : '') +
      '<div class="panel"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Person</th><th>Role</th><th>Permissions</th><th>Last active</th><th><span class="sr">Actions</span></th></tr></thead><tbody data-acc></tbody></table></div></div>' +
      '<section class="panel"><div class="panel-h"><h2 class="sec grow">Roles</h2></div><div class="tbl-wrap"><table class="tbl"><tbody>' + Object.keys(D.ROLES).map(function (r) { return '<tr><td style="width:140px"><b style="font-weight:500">' + r + '</b></td><td class="muted">' + D.ROLES[r] + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
    return { html: h, mount: function (root) {
      function draw() {
        root.querySelector('[data-acc]').innerHTML = list.map(function (p, i) {
          var u = U.user(p[0]), me = p[0] === D.ME, owner = p[1] === 'Owner';
          return '<tr><td><div class="row" style="gap:10px">' + U.av(p[0]) + '<div><div class="ttl">' + esc(u.name) + (me ? ' <span class="faint">(you)</span>' : '') + '</div><div class="xs faint">' + esc(u.email) + '</div></div></div></td><td>' + (own && !owner ? '<select class="sel sel-sm" data-role="' + i + '" aria-label="Role of ' + esc(u.name) + '">' + ['Editor', 'Reviewer', 'Viewer'].map(function (r) { return '<option' + (p[1] === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select>' : '<span>' + p[1] + '</span>') + '</td><td class="muted sm" style="max-width:320px">' + D.ROLES[p[1]] + '</td><td class="muted" style="white-space:nowrap">' + (p[2] ? U.rel(p[2]) : '—') + '</td><td class="act">' + (own && !owner ? '<button type="button" class="btn btn-g btn-sm btn-d" data-rm="' + i + '">Remove</button>' : '') + '</td></tr>';
        }).join('');
      }
      draw();
      root.addEventListener('change', function (e) { var s = e.target.closest('[data-role]'); if (!s) return; var p = list[+s.getAttribute('data-role')]; p[1] = s.value; D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, act: 'Changed', obj: 'Access', target: U.user(p[0]).name + ' → ' + s.value, v: 'Unpublished' }); U.toast(U.user(p[0]).name + ' is now ' + s.value); draw(); });
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-rm]'))) { var p = list[+b.getAttribute('data-rm')]; U.confirm({ title: 'Remove access?', text: esc(U.user(p[0]).name) + ' will no longer be able to open this Knowledge Base.', ok: 'Remove', danger: true, fn: function () { list.splice(list.indexOf(p), 1); U.toast('Access removed'); draw(); } }); return; }
        if (e.target.closest('[data-invite]')) {
          var cand = Object.keys(D.USERS).filter(function (id) { return id !== 'sys' && !list.some(function (p) { return p[0] === id; }); });
          U.modal({ title: 'Invite people', sub: 'They get access to "' + esc(k.name) + '" only.', body: '<div class="form"><label class="fld">People<select class="sel" id="iv-u"><option value="">Choose a person</option>' + cand.map(function (id) { return '<option value="' + id + '">' + esc(U.user(id).name) + ' · ' + esc(U.user(id).email) + '</option>'; }).join('') + '</select><span class="hint">Or enter an email below</span><input class="inp" id="iv-e" placeholder="name@msb.com.vn"></label><label class="fld">Role<select class="sel" id="iv-r"><option>Viewer</option><option>Reviewer</option><option>Editor</option></select></label><label class="fld">Message<span class="hint">Optional</span><textarea class="ta" id="iv-m" placeholder="Add a note to the invitation"></textarea></label></div>',
            buttons: [{ label: 'Cancel' }, { label: 'Send invite', cls: 'btn-p', fn: function (sc) {
              var id = sc.querySelector('#iv-u').value, em = sc.querySelector('#iv-e').value.trim(), role = sc.querySelector('#iv-r').value;
              if (!id && !em) return U.need(sc, '#iv-e', 'Choose a person or enter an email.');
              if (!id) { if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return U.need(sc, '#iv-e', 'Enter a valid email address.') && false; id = 'x' + Date.now() % 10000; D.USERS[id] = { name: em.split('@')[0], email: em, c: 'c2' }; }
              list.push([id, role, '']); U.toast('Invitation sent to ' + U.user(id).name); draw();
            } }] });
        }
      });
    } };
  }

  window.L2P = { overview: overview, sources: sources, doc: docDetail, construction: construction, versions: versions, access: access };
})();
