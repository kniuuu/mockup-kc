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
          return '<button type="button" class="li' + (d.id === CDOC ? ' is-sel' : '') + '" data-cd="' + d.id + '"><span class="ftype">' + I('file') + '<b>' + esc(d.type) + '</b></span><div class="grow" style="min-width:0"><div class="sm cc-dn">' + esc(d.name) + '</div><div class="xs faint"><span class="mono">' + L.docCode(d) + '</span> · ' + esc(d.ver.replace(' draft', '')) + (d.draft ? ' <span class="cc-dot" title="Draft"></span>' : '') + (d.status === 'Review' ? ' · <span class="st warn">Review chunks</span>' : '') + '</div></div></button>';
        }).join('') || '<div class="empty sm">No documents match.</div>';
      }
      /* ----- doc head, tabs, note and the version bar ----- */
      function frame(d) {
        edit = L.canEdit(k) && d.cstage !== 'running';
        var ch = chunksOf(d), ents = D.NODES.filter(function (n) { return n.doc === d.id; }).length + D.EDGES.filter(function (e) { return e.doc === d.id; }).length;
        var pubV = d.draft ? d.ver.replace(' draft', '').replace(/\d+/, function (x) { return +x - 1; }) : d.ver, dr = CDR[d.id], nch = dr ? dr.log.length : d.draft ? 1 : 0;
        var notes = { parsed: 'The parse result is the text read from the original file. Fix OCR or layout mistakes here. Affected chunks are rebuilt when you save and re-run.', chunks: 'Chunks are what search and the APIs retrieve. Edit, add, delete or drag to reorder. Changes stay in a draft: save and re-run the pipeline, then confirm to publish the version.', ent: 'Entities and relationships extracted from this document. Correct them in Knowledge Correction.' };
        main.innerHTML = '<section class="panel cc-head"><div class="cc-hr"><span class="ftype lg">' + I('file') + '<b>' + esc(d.type) + '</b></span><div class="grow" style="min-width:0"><div class="row wrap" style="gap:8px"><h2 class="cc-t">' + esc(d.name) + '</h2><span class="ver">' + esc(d.ver) + '</span></div>' +
          '<div class="xs faint cc-meta"><span class="mono">' + L.docCode(d) + '</span><span>Source: ' + esc(d.src) + '</span><span>Updated by ' + esc(U.user(d.by).name) + ' · ' + window.UPF(d.updated) + '</span></div></div>' +
          '<div class="cc-st">' + (d.draft ? U.st('Draft', 'Draft ' + d.ver.replace(' draft', '')) : d.status === 'Published' ? U.st('Published', pubV + ' In use') : U.st(d.status, d.status === 'Review' ? 'Review chunks' : d.status)) + '<a class="btn btn-sm" href="#kb-' + k.id + '-doc-' + d.id + '">' + I('ext') + 'Open document</a></div></div>' +
          '<div class="tabs" role="tablist">' + [['parsed', 'Parsed content', ''], ['chunks', 'Chunks', d.chunks ? ch.length : ''], ['ent', 'Entity & Relationship', ents]].map(function (t) { return '<button type="button" role="tab" data-ctb="' + t[0] + '" aria-selected="' + (CT === t[0]) + '">' + t[1] + (t[2] !== '' ? ' <span class="cnt-chip">' + t[2] + '</span>' : '') + '</button>'; }).join('') + '</div></section>' +
          (d.chunks ? '<div class="cc-note">' + I('alert') + '<span class="sm">' + notes[CT] + '</span></div><div data-ctab></div>' : '<div class="panel empty"><b>' + (d.status === 'Failed' ? 'Processing failed' : 'Not processed yet') + '</b><span class="sm">' + (d.status === 'Failed' ? 'There is no content to check. Reprocess the document first.' : 'Parsed content and chunks appear when processing finishes.') + '</span><a class="btn btn-sm" href="#kb-' + k.id + '-construction">Open Construction</a></div>') +
          (d.chunks ? bar(d, pubV, nch) : '');
        if (d.chunks) tab(d);
      }
      /* the stage bar: review the generated chunks > confirm (index + lexical graph) | edit > save & re-run > confirm & publish */
      function bar(d, pubV, nch) {
        var can = L.canEdit(k), dv = esc(d.ver.replace(' draft', '')), j = d.cjob && D.JOBS.filter(function (x) { return x.id === d.cjob; })[0];
        var chg = '<button type="button" class="btn btn-g btn-sm" data-ccchg' + (nch ? '' : ' disabled') + '>View changes</button>';
        var ico, txt, btns = '';
        if (d.cstage === 'running') {
          ico = '<span class="ico-sq info">' + I('refresh') + '</span>';
          txt = '<b>Running indexing and lexical graph</b> · ' + (j ? j.id + ' · ' + j.prog + '%' : 'finishing') + ' · <span class="muted">Editing is paused until the job finishes.</span>';
          btns = j ? '<a class="btn btn-sm" href="#kb-' + k.id + '-job-' + j.id.replace('JOB-', '') + '">' + I('ext') + 'Open job</a>' : '';
        } else if (d.cstage === 'ready') {
          ico = '<span class="ico-sq ok">' + I('check') + '</span>';
          txt = '<b>Re-run finished</b> · Draft ' + dv + ' is indexed and the lexical graph is updated · <span class="muted">' + pubV + ' is in use until you confirm</span>';
          if (can) btns = chg + '<button type="button" class="btn btn-sm" data-ccdis>Discard draft</button><button type="button" class="btn btn-p btn-sm" data-ccpub>' + I('send') + 'Confirm &amp; publish ' + dv + '</button>';
        } else if (d.status === 'Review') {
          ico = '<span class="ico-sq warn">' + I('alert') + '</span>';
          txt = '<b>Review chunks</b> · Validate, processing and chunking finished. Check the chunks, then confirm to run indexing and the lexical graph.' + (nch ? ' · ' + nch + ' edit' + (nch > 1 ? 's' : '') : '');
          if (can) btns = chg + '<button type="button" class="btn btn-p btn-sm" data-ccconf>' + I('check') + 'Confirm chunks</button>';
        } else if (d.draft) {
          ico = '<span class="ico-sq warn">' + I('edit') + '</span>';
          txt = '<b>Draft ' + dv + '</b> · ' + nch + ' change' + (nch > 1 ? 's' : '') + ' not run · <span class="muted">' + pubV + ' is in use</span>';
          if (can) btns = chg + '<button type="button" class="btn btn-sm" data-ccdis>Discard draft</button><button type="button" class="btn btn-p btn-sm" data-ccrun>' + I('play') + 'Save &amp; re-run</button>';
        } else {
          ico = '<span class="ico-sq ok">' + I('check') + '</span>';
          var lx = D.KG.lex.st === 'review' && (D.KG.lex.docs || []).indexOf(d.name) !== -1;
          txt = '<b>Version ' + esc(d.ver) + '</b> · In use · <span class="muted">' + (lx ? 'Indexed. The lexical graph is waiting for your review.' : 'No draft') + '</span>';
          if (lx) btns = '<button type="button" class="btn btn-p btn-sm" data-cclex>' + I('graph') + 'Review lexical graph</button>';
        }
        return '<div class="cc-bar">' + ico + '<div class="grow sm">' + txt + '</div>' + btns + '</div>';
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
        if (!d.draft && d.status !== 'Review') { d.draft = true; d.status = 'Draft'; d.ver = 'v' + (parseInt(d.ver.match(/\d+/)[0], 10) + 1) + ' draft'; }
        d.updated = D.NOW.toISOString(); d.by = D.ME;
        CDR[d.id].log.unshift({ act: act, obj: obj, target: target, at: D.NOW.toISOString() });
        D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: act, obj: obj, target: d.name + ' · ' + target, v: 'Unpublished' });
        U.toast(msg + (d.status === 'Review' ? ' saved' : ' saved to draft')); APP.refreshChrome(); draw();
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
      var SIG = '';
      APP.every(function () { var d = cur(); if (!root.isConnected || !d || !d.cjob) return; var sig = d.id + d.status + d.cstage; if (SIG && sig !== SIG) { SIG = sig; draw(); return; } SIG = sig; var bb = main.querySelector('.cc-bar'); if (bb && d.cstage === 'running') bb.outerHTML = bar(d, d.ver, 0); }, 1500);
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
          U.confirm({ title: 'Discard draft?', text: 'All unpublished changes to this document are discarded.', ok: 'Discard draft', danger: true, fn: function () { delete CDR[d.id]; d.draft = false; d.status = 'Published'; d.ver = d.ver.replace(' draft', '').replace(/\d+/, function (x) { return +x - 1; }); CSEL = null; d.cstage = ''; U.toast('Draft discarded'); APP.refreshChrome(); draw(); } });
          return;
        }
        if (e.target.closest('[data-cclex]')) { window.KCDOC(d.id, 'lex'); location.hash = 'kb-' + k.id + '-correction'; return; }
        if (e.target.closest('[data-ccconf]')) {
          U.confirm({ title: 'Confirm chunks?', text: 'A job runs indexing (embedding, search index) and the lexical graph (document structure, cross-document links) in parallel. You then review the Lexical layer in Knowledge Correction before it is published.', ok: 'Confirm and run', fn: function () {
            if (CDR[d.id]) { CPUB[d.id] = CDR[d.id].chunks; PPUB[d.id] = CDR[d.id].parse; delete CDR[d.id]; }
            d.status = 'Processing'; d.cstage = 'running'; d.chunks = chunksOf(d).length;
            var j = L.startJob(k, 'Index · ' + d.name, [d.name], 'Manual', 'index'); d.cjob = j.id;
            D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Confirmed', obj: 'Chunks', target: d.name + ' · ' + d.chunks + ' chunks', v: 'Unpublished' });
            U.toast('Chunks confirmed. Indexing and lexical graph started'); APP.refreshChrome(); draw(); } });
          return;
        }
        if (e.target.closest('[data-ccrun]')) {
          var n0 = CDR[d.id] ? CDR[d.id].log.length : 1;
          U.confirm({ title: 'Save and re-run?', text: 'Changed chunks are re-embedded and re-indexed, and the lexical graph of this document is rebuilt. You confirm the result before ' + d.ver.replace(' draft', '') + ' is published.', ok: 'Save & re-run', fn: function () {
            var j = L.startJob(k, 'Re-run · ' + d.name + ' · ' + n0 + ' change' + (n0 > 1 ? 's' : ''), [d.name], 'Manual', 'index', { edit: true }); d.cstage = 'running'; d.cjob = j.id;
            U.toast('Re-run started'); APP.refreshChrome(); draw(); } });
          return;
        }
        if (e.target.closest('[data-ccpub]')) {
          U.confirm({ title: 'Publish ' + d.ver.replace(' draft', '') + '?', text: 'Changed chunks are re-embedded and re-indexed. Search and APIs use this version after the next Knowledge Base publish.', ok: 'Publish version', fn: function () {
            if (CDR[d.id]) { CPUB[d.id] = CDR[d.id].chunks; PPUB[d.id] = CDR[d.id].parse; delete CDR[d.id]; }
            d.draft = false; d.status = 'Published'; d.cstage = ''; d.cjob = null; d.ver = d.ver.replace(' draft', ''); d.chunks = d.chunks || chunksOf(d).length;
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
        if (e.target.closest('[data-toinst]')) { var s0 = D.ISSUES.filter(function (x) { return x.id === ISSEL; })[0]; if (s0 && s0.node) window.KCNODE(s0.node); else window.KCMODE = 'inst'; return; }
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
        var tabs = [['response', 'Response'], ['steps', 'Steps'], ['citations', 'Citations' + (res.cites.length ? ' <span class="cnt-chip">' + res.cites.length + '</span>' : '')], ['raw', 'JSON']], b = '', mv = res.empty ? null : runMetrics(res).verdict;
        if (mv) tabs.push(['metrics', 'Metrics' + (mv === 'none' ? '' : ' <span class="st ' + (mv === 'Pass' ? 'ok' : 'err') + '" title="' + mv + '"><span class="sr">' + mv + '</span></span>')]);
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
        if (PTAB === 'metrics' && !res.empty) b = metricsTab(res, k);
        if (PTAB === 'raw') b = '<div class="note warn sm" style="margin-bottom:12px">' + I('alert') + '<span><b>Dev note:</b> sample request and response for the mockup. Dev fills the real fields, types and example values from the API contract.</span></div><div class="grid-2"><div><div class="xs faint" style="margin-bottom:6px">Request</div><pre class="code">' + esc(D.APIS[res.api].path.replace('{kb}', k.id) + '\n' + JSON.stringify(payload(k, res.api, res.q), null, 2)) + '</pre></div><div><div class="xs faint" style="margin-bottom:6px">Response · 200 OK</div><pre class="code">' + esc(JSON.stringify(respJson(res), null, 2)) + '</pre></div></div>';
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
        if ((b = e.target.closest('[data-tocrit]'))) { RAPI = b.getAttribute('data-tocrit'); return; }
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
  /* datasets belong to one Evaluation API; every test case belongs to one dataset. Golden Set membership is kept on the test case (gid) */
  var DS = [
    { id: 'core', api: 'generate', n: 'Credit regulations · core set', ver: 'v3' }, { id: 'sme', api: 'generate', n: 'SME lending FAQ', ver: 'v1' },
    { id: 'ret', api: 'hybrid', n: 'Retrieval · core set', ver: 'v2' }, { id: 'ent', api: 'entity', n: 'Concept lookup set', ver: 'v1' },
    { id: 'exp', api: 'explore', n: 'Relationship discovery set', ver: 'v1' }, { id: 'rel', api: 'rel', n: 'Approval relationships', ver: 'v1' }
  ];
  var CURDS = 'core', DQ = '', SUG = [], DAPI = 'generate', DSEL = {}, DGF = 'all', DTC = null, DBULK = {};
  D.QS.forEach(function (q) { if (!q.ds || !DS.some(function (d) { return d.id === q.ds && d.api === q.api; })) q.ds = DS.filter(function (d) { return d.api === q.api; })[0].id; });
  [['Q-03', 'G-01'], ['Q-06', 'G-03'], ['Q-09', 'G-04']].forEach(function (x) { var q = D.QS.filter(function (y) { return y.id === x[0]; })[0], g = D.GOLDEN.filter(function (y) { return y.id === x[1]; })[0]; if (q && g) q.gid = g.id; });
  var RUNS = [{ id: 'RUN-14', n: 'After v2.3', at: D.ago(4300), f: 1 }, { id: 'RUN-13', n: 'Baseline v2.2', at: D.ago(39500), f: 0.9 }], CURRUN = 'RUN-14';
  function apiN(id) { return D.APIS[id].n; }
  function evalHead(title, p, extra) { return L.head(title, p, extra + '<button type="button" class="btn btn-p" data-evrun>' + I('play') + 'Run evaluation</button>'); }
  function runEval(k) {
    var ds0 = DS.filter(function (d) { return d.id === CURDS; })[0], nq = tcOf(CURDS).length;
    if (!nq) { U.toast(ds0.n + ' has no test cases to run yet'); return; }
    var sc = U.modal({ title: 'Running evaluation', body: '<p class="sm muted" style="margin-bottom:10px">' + esc(apiN(ds0.api)) + ' · ' + esc(ds0.n) + ' · ' + nq + ' test case' + (nq > 1 ? 's' : '') + ' on version ' + k.ver + '</p><div class="bar info" style="height:8px"><i data-evp style="width:0"></i></div><p class="xs faint" data-evt style="margin-top:6px">Starting…</p>', buttons: [] });
    var p = 0, t = setInterval(function () {
      p += 10; var bar = sc.el.querySelector('[data-evp]'); if (!bar) return clearInterval(t);
      bar.style.width = p + '%'; sc.el.querySelector('[data-evt]').textContent = 'Test case ' + Math.max(1, Math.ceil(p / 100 * nq)) + ' of ' + nq;
      if (p >= 100) { clearInterval(t); var id = 'RUN-' + (15 + RUNS.length - 2); RUNS.unshift({ id: id, n: 'Manual run', at: D.NOW.toISOString(), f: 1.02 }); CURRUN = id; sc.close(); D.ACT.unshift({ at: D.NOW.toISOString(), kb: k.id, by: D.ME, type: 'Evaluation', t: 'Ran evaluation ' + id }); U.toast(id + ' finished'); location.hash = 'kb-' + k.id + '-results'; APP.rerender(); }
    }, 220);
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-evrun]')) { var m = /^#kb-([a-z0-9]+)/.exec(location.hash); runEval(APP.kb(m[1])); } });

  /* =================== Dataset & Test Cases: one workspace, one accordion section per Evaluation API =================== */
  function dsOf(api) { return DS.filter(function (d) { return d.api === api; }); }
  function tcOf(dsid) { return D.QS.filter(function (q) { return q.ds === dsid; }); }
  function curDs(api) { var ds = dsOf(api); if (!ds.some(function (d) { return d.id === DSEL[api]; })) DSEL[api] = ds.length ? ds[0].id : null; return DSEL[api]; }
  function dsLast(dsid) { var qs = tcOf(dsid).filter(function (q) { return Object.keys(q.m || {}).length; }); if (!qs.length) return null; var run = RUNS[0], p = qs.filter(function (q) { return judge(q, vals(q, run)) === 'Pass'; }).length; return { run: run.id, p: p, n: qs.length }; }
  function nextQ() { var n = D.QS.reduce(function (m, q) { return Math.max(m, +q.id.slice(2) || 0); }, 0) + 1; return 'Q-' + (n < 10 ? '0' : '') + n; }
  function bumpDs(dsid) { var d = DS.filter(function (x) { return x.id === dsid; })[0]; if (d) d.ver = 'v' + ((parseInt(d.ver.slice(1), 10) || 0) + 1); }
  function setGold(q, on) {
    if (on && !q.gid) { var g = { id: 'G-' + String(D.GOLDEN.reduce(function (m, y) { return Math.max(m, +y.id.slice(2) || 0); }, 0) + 1).padStart(2, '0'), q: q.q, a: q.exp, src: q.src, tag: 'General', upd: D.NOW.toISOString() }; D.GOLDEN.push(g); q.gid = g.id; }
    if (!on && q.gid) { D.GOLDEN = D.GOLDEN.filter(function (g) { return g.id !== q.gid; }); q.gid = null; }
  }
  var SUGS = {
    generate: [{ q: 'Khoản vay đến 50 tỷ đồng do ai phê duyệt?', exp: 'Giám đốc Vùng.', src: 'd1 · CH-006' }, { q: 'Hội đồng tín dụng họp bao nhiêu lần mỗi tháng?', exp: 'Tối thiểu hai lần.', src: 'd3 · CH-007' }],
    hybrid: [{ q: 'Điều kiện cấp tín dụng cho khách hàng doanh nghiệp', exp: 'Năng lực pháp luật, phương án khả thi, tài chính lành mạnh.', src: 'd1 · CH-004' }],
    entity: [{ q: 'Giám đốc Vùng', exp: 'Cấp phê duyệt · đến 50 tỷ đồng.', src: 'd1 · CH-006' }],
    explore: [{ q: 'Hội đồng tín dụng Hội sở', exp: 'Điều 12, Khoản vay > 50 tỷ.', src: 'd3' }],
    rel: [{ q: 'Giới hạn bởi', exp: 'Điều 8 — Giới hạn bởi → Vốn tự có.', src: 'd1 · CH-003' }]
  };
  function dataset(r) {
    var k = r.kb, ed = L.canEdit(k);
    var h = evalHead('Dataset & Test Cases', 'Test cases for each Evaluation API in Explorer, grouped into datasets.', ed ? '<button type="button" class="btn" data-dscreate aria-haspopup="menu">' + I('plus') + 'Create' + I('chevd') + '</button>' : '') +
      '<div class="toolbar"><label class="search"><span class="sr">Search questions</span>' + I('search') + '<input class="inp" id="ds-q" value="' + esc(DQ) + '"></label><div class="seg" role="group" aria-label="Show"><button type="button" data-dgf="all" aria-pressed="' + (DGF === 'all') + '">All test cases</button><button type="button" data-dgf="gold" aria-pressed="' + (DGF === 'gold') + '">' + I('star') + 'Golden Set only</button></div></div><div class="panel ds-acc" data-dsacc></div>';
    return { html: h, mount: function (root) {
      var host = root.querySelector('[data-dsacc]');
      function draw() {
        var qi = root.querySelector('#ds-q'); qi.placeholder = DAPI ? 'Search questions in ' + apiN(DAPI) : 'Expand an API to search its questions'; qi.disabled = !DAPI;
        root.querySelectorAll('[data-dgf]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-dgf') === DGF); });
        host.innerHTML = Object.keys(D.APIS).map(function (api) {
          var ds = dsOf(api), n = D.QS.filter(function (q) { return q.api === api; }).length, open = DAPI === api;
          var head = '<button type="button" class="ds-h" data-dsapi="' + api + '" aria-expanded="' + open + '"><span class="ds-chev">' + I('chevr') + '</span><span class="grow" style="min-width:0"><b>' + esc(apiN(api)) + '</b><span class="xs faint mono ds-path">' + esc(D.APIS[api].path) + '</span></span><span class="xs muted ds-cnt">' + n + ' test case' + (n === 1 ? '' : 's') + ' · ' + ds.length + ' dataset' + (ds.length === 1 ? '' : 's') + '</span></button>';
          return '<section class="ds-sec' + (open ? ' is-open' : '') + '">' + head + (open ? '<div class="ds-b">' + body(api) + '</div>' : '') + '</section>';
        }).join('');
      }
      function body(api) {
        var ds = dsOf(api), cur = curDs(api);
        if (!ds.length) return '<div class="empty sm"><b>No datasets for this API yet</b><span>Create a dataset, then add test cases to it.</span>' + (ed ? '<button type="button" class="btn btn-sm" data-dsnew>' + I('plus') + 'Create dataset</button>' : '') + '</div>';
        var tabs = '<div class="ds-list" role="tablist" aria-label="Datasets">' + ds.map(function (d) {
          var tc = tcOf(d.id), g = tc.filter(function (q) { return q.gid; }).length, lr = dsLast(d.id);
          return '<button type="button" role="tab" class="ds-it' + (d.id === cur ? ' is-sel' : '') + '" aria-selected="' + (d.id === cur) + '" data-dssel="' + d.id + '"><span class="row" style="gap:6px"><b class="sm grow">' + esc(d.n) + '</b><span class="ver">' + d.ver + '</span></span><span class="xs faint">' + tc.length + ' test case' + (tc.length === 1 ? '' : 's') + ' · ' + g + ' in Golden Set</span><span class="xs">' + (lr ? '<span class="muted">Last run ' + lr.run + ':</span> ' + U.st(lr.p === lr.n ? 'Pass' : 'Fail', lr.p + ' / ' + lr.n + ' passed') : '<span class="faint">Not evaluated yet</span>') + '</span></button>';
        }).join('') + '</div>';
        var q = norm(DQ.trim()), all = tcOf(cur), rows = all.filter(function (x) { return (!q || norm(x.q).indexOf(q) !== -1) && (DGF === 'all' || x.gid); });
        if (DTC && !all.some(function (x) { return x.id === DTC; })) DTC = null;
        Object.keys(DBULK).forEach(function (id) { if (!all.some(function (x) { return x.id === id; })) delete DBULK[id]; });
        var sel = Object.keys(DBULK), allOn = rows.length && rows.every(function (x) { return DBULK[x.id]; });
        var sug = SUG.filter(function (x) { return x.ds === cur; });
        var bulk = ed && sel.length ? '<div class="ds-bulk"><b class="sm">' + sel.length + ' selected</b><button type="button" class="btn btn-sm" data-dsgb="1">' + I('star') + 'Add to Golden Set</button><button type="button" class="btn btn-sm" data-dsgb="0">Remove from Golden Set</button><span class="grow"></span><button type="button" class="btn btn-g btn-sm" data-dsclr>Clear selection</button></div>' : '';
        var tbl = '<div class="ds-tc"><div class="cc-ph"><b class="grow">' + esc(DS.filter(function (d) { return d.id === cur; })[0].n) + ' <span class="cnt-chip">' + (q || DGF === 'gold' ? rows.length + ' / ' + all.length : all.length) + '</span></b></div>' + bulk +
          (sug.length ? '<div class="ds-sug"><div class="xs muted" style="margin-bottom:6px">' + I('spark') + ' Suggested from documents · review before adding</div>' + sug.map(function (x) { var i = SUG.indexOf(x); return '<div class="ds-sr"><span class="pill acc">New</span><span class="sm grow">' + esc(x.q) + '</span><span class="xs faint mono">' + esc(x.src) + '</span><button type="button" class="btn btn-sm" data-sacc="' + i + '">Add</button><button type="button" class="btn btn-g btn-sm" data-sdis="' + i + '">Dismiss</button></div>'; }).join('') + '</div>' : '') +
          (rows.length ? '<div class="tbl-wrap"><table class="tbl ds-t"><thead><tr>' + (ed ? '<th class="ds-ck"><input type="checkbox" class="ck" data-dsall aria-label="Select all test cases"' + (allOn ? ' checked' : '') + '></th>' : '') + '<th style="width:64px">ID</th><th>Question</th><th style="width:110px">Topic</th><th style="width:96px">Golden Set</th></tr></thead><tbody>' + rows.map(function (x) {
            var g = x.gid && D.GOLDEN.filter(function (y) { return y.id === x.gid; })[0];
            return '<tr class="click' + (x.id === DTC ? ' is-sel' : '') + '" data-tc="' + x.id + '">' + (ed ? '<td class="ds-ck"><input type="checkbox" class="ck" data-dsck="' + x.id + '" aria-label="Select ' + x.id + '"' + (DBULK[x.id] ? ' checked' : '') + '></td>' : '') + '<td class="mono faint">' + x.id + '</td><td>' + esc(x.q) + '</td><td>' + (g ? '<span class="tag">' + esc(g.tag) + '</span>' : '<span class="faint">—</span>') + '</td><td><button type="button" class="switch switch-sm" role="switch" data-dsg="' + x.id + '" aria-checked="' + !!x.gid + '" aria-label="' + x.id + ' in Golden Set"' + (ed ? '' : ' disabled') + '></button></td></tr>';
          }).join('') + '</tbody></table></div>' : '<div class="empty sm"><b>' + (all.length ? 'No test cases match' : 'No test cases in this dataset') + '</b><span>' + (all.length ? 'Change the search or show all test cases.' : 'Use Create › Add Test Case, or suggest test cases from documents.') + '</span></div>') + '</div>';
        return tabs + '<div class="ds-split">' + tbl + '<aside class="ds-det">' + panel(DTC) + '</aside></div>';
      }
      /* detail panel: every field of the selected test case */
      function panel(id) {
        var x = id && D.QS.filter(function (y) { return y.id === id; })[0];
        if (!x) return '<div class="empty sm" style="padding:24px 16px"><span>Select a test case to see its details.</span></div>';
        var d = DS.filter(function (y) { return y.id === x.ds; })[0], run = RUNS[0], v = Object.keys(x.m || {}).length ? vals(x, run) : null, j = v ? judge(x, v) : null, g = x.gid && D.GOLDEN.filter(function (y) { return y.id === x.gid; })[0];
        return '<div class="kc-dh"><div class="grow" style="min-width:0"><div class="xs faint">Test case</div><b class="mono">' + x.id + '</b></div>' + (ed ? '<button type="button" class="btn btn-sm" data-tcedit="' + x.id + '">' + I('edit') + 'Edit</button>' : '') + '<button type="button" class="btn btn-g btn-i btn-sm" data-tcx aria-label="Close details">' + I('x') + '</button></div>' +
          '<section class="kc-is"><h3 class="kcf-gt">Test case</h3><dl class="kc-attrs ds-dl"><dt>Question</dt><dd>' + esc(x.q) + '</dd><dt>Expected answer</dt><dd>' + (x.exp ? esc(x.exp) : '<span class="faint">—</span>') + '</dd><dt>Expected source</dt><dd class="mono sm">' + (x.src ? esc(x.src) : '<span class="faint">—</span>') + '</dd></dl></section>' +
          '<section class="kc-is"><h3 class="kcf-gt">Metadata</h3><dl class="kc-attrs ds-dl"><dt>API</dt><dd>' + esc(apiN(x.api)) + '<div class="xs faint mono">' + esc(D.APIS[x.api].path) + '</div></dd><dt>Dataset</dt><dd>' + esc(d.n) + ' <span class="ver">' + d.ver + '</span></dd><dt>Topic</dt><dd>' + (g ? '<span class="tag">' + esc(g.tag) + '</span>' : '<span class="faint">Set when the test case is in the Golden Set</span>') + '</dd></dl></section>' +
          '<section class="kc-is"><h3 class="kcf-gt">Golden Set</h3><div class="kcf-sw"><div class="grow"><label for="tc-g" style="font-weight:500">In Golden Set</label><div class="xs faint">' + (g ? 'Kept as ' + g.id + ' with its approved answer.' : 'Add it to keep evaluations consistent across versions.') + '</div></div><button type="button" class="switch" role="switch" id="tc-g" data-dsg="' + x.id + '" aria-checked="' + !!x.gid + '" aria-label="In Golden Set"' + (ed ? '' : ' disabled') + '></button></div></section>' +
          '<section class="kc-is"><h3 class="kcf-gt">Last result</h3>' + (v ? '<div class="row" style="gap:8px;margin-bottom:8px">' + U.st(j === 'none' ? '' : j, j === 'none' ? 'Not scored' : j) + '<span class="xs faint">' + run.id + ' · ' + run.n + '</span></div><div class="mchips">' + MS(x.api).filter(function (m) { return v[m.id] != null; }).map(function (m) { var ok = meets(m, v[m.id]); return '<span class="mchip ' + (ok ? 'ok' : m.req ? 'err' : 'warn') + '">' + I(ok ? 'check' : m.req ? 'x' : 'alert') + esc(m.n) + ' <b>' + fmtM(m, v[m.id]) + '</b></span>'; }).join('') + '</div>' : '<p class="sm faint">Not evaluated yet. It runs with the next evaluation.</p>') + '</section>' +
          '<div class="row ds-pa"><button type="button" class="btn btn-sm" data-tctry="' + x.id + '">' + I('play') + 'Try in Explorer</button><span class="grow"></span>' + (ed ? '<button type="button" class="btn btn-g btn-sm btn-d" data-tcdel="' + x.id + '">' + I('trash') + 'Delete</button>' : '') + '</div>';
      }
      draw();
      root.querySelector('#ds-q').addEventListener('input', function (e) { DQ = e.target.value; var pos = e.target.selectionStart; draw(); var n = root.querySelector('#ds-q'); n.focus(); n.setSelectionRange(pos, pos); });
      function createMenu(b) {
        var d = DAPI && DSEL[DAPI] ? DS.filter(function (x) { return x.id === DSEL[DAPI]; })[0] : null;
        U.menu(b, [{ h: DAPI ? apiN(DAPI) + (d ? ' · ' + d.n : '') : 'No API expanded' }, { label: 'Create Dataset', icon: 'plus', fn: function () { dsDlg(DAPI, draw); } }, { label: 'Add Test Case', icon: 'edit', fn: function () { if (!d) { U.toast(DAPI ? 'Create a dataset for this API first' : 'Expand an API and select a dataset first'); if (DAPI) dsDlg(DAPI, draw); return; } tcDlg(null, draw, d.id); } }, { label: 'Suggest Test Cases from Documents', icon: 'spark', fn: function () { if (!d) { U.toast('Expand an API and select a dataset first'); return; } var xs = (SUGS[DAPI] || []).filter(function (x) { return !D.QS.some(function (q) { return q.q === x.q; }) && !SUG.some(function (y) { return y.q === x.q; }); }).map(function (x) { return Object.assign({ api: DAPI, ds: d.id }, x); }); SUG = SUG.concat(xs); U.toast(xs.length ? xs.length + ' test case' + (xs.length > 1 ? 's' : '') + ' suggested for ' + d.n : 'No new suggestions for this dataset'); draw(); } }]);
      }
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-dscreate]'))) return createMenu(b);
        if ((b = e.target.closest('[data-dgf]'))) { DGF = b.getAttribute('data-dgf'); draw(); return; }
        if ((b = e.target.closest('[data-dsapi]'))) { var a = b.getAttribute('data-dsapi'); DAPI = DAPI === a ? null : a; DQ = ''; DTC = null; DBULK = {}; root.querySelector('#ds-q').value = ''; if (DAPI) CURDS = curDs(DAPI) || CURDS; draw(); return; }
        if ((b = e.target.closest('[data-dssel]'))) { DSEL[DAPI] = CURDS = b.getAttribute('data-dssel'); DTC = null; DBULK = {}; draw(); return; }
        if (e.target.closest('[data-dsnew]')) return dsDlg(DAPI, draw);
        if ((b = e.target.closest('[data-sacc]'))) { var s = SUG.splice(+b.getAttribute('data-sacc'), 1)[0]; D.QS.push({ id: nextQ(), api: s.api, ds: s.ds, q: s.q, exp: s.exp, src: s.src, m: {} }); bumpDs(s.ds); U.toast('Test case added'); draw(); return; }
        if ((b = e.target.closest('[data-sdis]'))) { SUG.splice(+b.getAttribute('data-sdis'), 1); draw(); return; }
        if ((b = e.target.closest('[data-dsg]'))) { if (b.disabled) return; var gq = D.QS.filter(function (y) { return y.id === b.getAttribute('data-dsg'); })[0], on = !gq.gid; setGold(gq, on); U.toast(on ? gq.id + ' added to the Golden Set' : gq.id + ' removed from the Golden Set'); draw(); return; }
        if ((b = e.target.closest('[data-dsck]'))) { var cid = b.getAttribute('data-dsck'); if (b.checked) DBULK[cid] = 1; else delete DBULK[cid]; draw(); return; }
        if ((b = e.target.closest('[data-dsall]'))) { var vis = [].slice.call(host.querySelectorAll('[data-dsck]')).map(function (c) { return c.getAttribute('data-dsck'); }); vis.forEach(function (id) { if (b.checked) DBULK[id] = 1; else delete DBULK[id]; }); draw(); return; }
        if (e.target.closest('[data-dsclr]')) { DBULK = {}; draw(); return; }
        if ((b = e.target.closest('[data-dsgb]'))) { var on2 = b.getAttribute('data-dsgb') === '1', ids = Object.keys(DBULK), n = 0; ids.forEach(function (id) { var y = D.QS.filter(function (z) { return z.id === id; })[0]; if (y && !!y.gid !== on2) { setGold(y, on2); n++; } }); DBULK = {}; U.toast(n ? n + ' test case' + (n > 1 ? 's' : '') + (on2 ? ' added to' : ' removed from') + ' the Golden Set' : 'No change: ' + (on2 ? 'already in' : 'not in') + ' the Golden Set'); draw(); return; }
        if (e.target.closest('[data-tcx]')) { DTC = null; draw(); return; }
        if ((b = e.target.closest('[data-tcedit]'))) return tcDlg(b.getAttribute('data-tcedit'), draw);
        if ((b = e.target.closest('[data-tctry]'))) { var tq = D.QS.filter(function (y) { return y.id === b.getAttribute('data-tctry'); })[0]; API = tq.api; PQ[API] = tq.q; PRES[API] = null; location.hash = 'kb-' + k.id + '-playground'; return; }
        if ((b = e.target.closest('[data-tcdel]'))) { var dq = D.QS.filter(function (y) { return y.id === b.getAttribute('data-tcdel'); })[0], dd = DS.filter(function (y) { return y.id === dq.ds; })[0]; U.confirm({ title: 'Delete ' + dq.id + '?', text: 'The test case is removed from ' + esc(dd.n) + '.', ok: 'Delete', danger: true, fn: function () { setGold(dq, false); D.QS.splice(D.QS.indexOf(dq), 1); bumpDs(dd.id); DTC = null; U.toast('Test case deleted'); draw(); } }); return; }
        if ((b = e.target.closest('[data-tc]'))) { DTC = b.getAttribute('data-tc'); draw(); return; }
      });
    } };
  }
  function dsDlg(api, redraw) {
    U.modal({ drawer: true, title: 'Create Dataset', sub: 'A dataset holds test cases for one Evaluation API.', body: '<div class="form"><label class="fld">Name<input class="inp" id="dn-n" placeholder="e.g. Approval levels"></label><label class="fld">API<select class="sel" id="dn-a">' + opts(Object.keys(D.APIS).map(function (a) { return [a, apiN(a)]; }), api || 'generate') + '</select></label><label class="fld">Start from<select class="sel" id="dn-f"><option value="empty">Empty dataset</option><option value="golden">Copy the Golden Set</option><option value="suggest">Suggestions from documents</option></select></label></div>',
      buttons: [{ label: 'Cancel' }, { label: 'Create', cls: 'btn-p', fn: function (sc) {
        if (!U.need(sc, '#dn-n', 'Name the dataset.')) return false;
        var id = 'ds' + Date.now() % 10000, a = sc.querySelector('#dn-a').value, f = sc.querySelector('#dn-f').value;
        DS.push({ id: id, api: a, n: sc.querySelector('#dn-n').value.trim(), ver: 'v1' }); DAPI = a; DSEL[a] = CURDS = id;
        if (f === 'golden') D.GOLDEN.forEach(function (g) { D.QS.push({ id: nextQ(), api: a, ds: id, q: g.q, exp: g.a, src: g.src, m: {}, gid: g.id }); });
        if (f === 'suggest') SUG = SUG.concat((SUGS[a] || []).map(function (x) { return Object.assign({ api: a, ds: id }, x); }));
        U.toast('Dataset created'); redraw();
      } }] });
  }
  function tcDlg(id, redraw, dsid) {
    var x = id ? D.QS.filter(function (y) { return y.id === id; })[0] : { ds: dsid, q: '', exp: '', src: '' }, d0 = DS.filter(function (y) { return y.id === x.ds; })[0];
    U.modal({ drawer: true, title: id ? 'Edit Test Case' : 'Add Test Case', sub: esc(apiN(d0.api)), body: '<div class="form"><label class="fld">Dataset<select class="sel" id="qq-d">' + opts(dsOf(d0.api).map(function (d) { return [d.id, d.n + ' · ' + d.ver]; }), x.ds) + '</select><span class="hint">Datasets of ' + esc(apiN(d0.api)) + '</span></label><label class="fld">Question<textarea class="ta" id="qq-q">' + esc(x.q) + '</textarea></label><label class="fld">Expected answer<textarea class="ta" id="qq-e">' + esc(x.exp) + '</textarea></label><label class="fld">Expected source<span class="hint">Document and chunk, e.g. d1 · CH-003</span><input class="inp" id="qq-s" value="' + esc(x.src) + '"></label></div>',
      buttons: [{ label: 'Cancel' }, { label: id ? 'Save' : 'Add test case', cls: 'btn-p', fn: function (sc) {
        if (!U.need(sc, '#qq-q', 'Write the question.')) return false;
        if (!id) { x.id = nextQ(); x.m = {}; x.api = d0.api; D.QS.push(x); }
        x.ds = sc.querySelector('#qq-d').value; x.q = sc.querySelector('#qq-q').value.trim(); x.exp = sc.querySelector('#qq-e').value.trim(); x.src = sc.querySelector('#qq-s').value.trim();
        if (x.gid) { var g = D.GOLDEN.filter(function (y) { return y.id === x.gid; })[0]; if (g) { g.q = x.q; g.a = x.exp; g.src = x.src; g.upd = D.NOW.toISOString(); } }
        bumpDs(x.ds); DSEL[d0.api] = CURDS = x.ds; DTC = x.id; U.toast(id ? 'Test case saved' : 'Test case added'); redraw();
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

  /* ----- metric sets per API (D.METRICS): a question passes when every required metric meets its threshold;
     optional metrics are reported only; an API passes when its pass rate reaches the target (D.APIPASS) ----- */
  var RF = 'all', RAPI = 'generate', GT = { relev: 1, recall: 1, mrr: 1, ent: 1, relr: 1 };
  function MS(api) { return D.METRICS[api] || []; }
  function fmtM(m, v) { return v == null ? '—' : m.unit ? new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(v) + ' ' + m.unit : U.pct(v); }
  function rule(m) { return (m.op === '<=' ? '≤ ' : '≥ ') + fmtM(m, m.th); }
  function meets(m, v) { return m.op === '<=' ? v <= m.th : v >= m.th; }
  function vals(q, run) { var o = {}; MS(q.api).forEach(function (m) { var x = q.m[m.id]; if (x == null) return; o[m.id] = m.unit ? Math.round(x * (2 - run.f) * 10) / 10 : Math.min(1, Math.round(x * run.f * 100) / 100); }); return o; }
  function judge(q, v) {
    var rq = MS(q.api).filter(function (m) { return m.req && v[m.id] != null; });
    if (!rq.length) return 'none';
    return rq.every(function (m) { return meets(m, v[m.id]); }) ? 'Pass' : 'Fail';
  }
  function warns(q, v) { return MS(q.api).filter(function (m) { return !m.req && v[m.id] != null && !meets(m, v[m.id]); }); }
  function measured() { return D.QS.filter(function (q) { return Object.keys(q.m).length; }); }
  /* latest run of this KB with the current metric sets: used by the platform Overview */
  window.EVALSUM = function () { var run = RUNS[0], qs = measured(), p = qs.filter(function (q) { return judge(q, vals(q, run)) === 'Pass'; }).length; return { pass: p, total: qs.length, run: run.id, at: run.at }; };
  /* metrics for one Explorer run: scored against the matching test case, or by the LLM judge when there is none */
  function runMetrics(res) {
    var q0 = D.QS.filter(function (x) { return x.api === res.api && norm(x.q) === norm(res.q) && Object.keys(x.m).length; })[0];
    var ms = MS(res.api), lat = res.steps.reduce(function (a, s) { return a + s[2]; }, 0) / 1000, v = q0 ? vals(q0, RUNS[0]) : {};
    var rows = ms.map(function (m, i) {
      var x = m.unit ? Math.round(lat * 10) / 10 : q0 ? v[m.id] : GT[m.id] ? null : Math.min(1, 0.68 + ((res.q.length * (i + 3)) % 31) / 100);
      return { m: m, v: x, na: x == null };
    });
    var rq = rows.filter(function (r) { return r.m.req && !r.na; }), fails = rq.filter(function (r) { return !meets(r.m, r.v); });
    return { q0: q0, rows: rows, verdict: !rq.length ? 'none' : fails.length ? 'Fail' : 'Pass', fails: fails, warn: rows.filter(function (r) { return !r.m.req && !r.na && !meets(r.m, r.v); }) };
  }
  function metricsTab(res, k) {
    var R = runMetrics(res);
    var head = R.verdict === 'none' ? '<div class="kc-warn">' + I('alert') + '<span>No required metric can be scored without a test case. Add this question to a dataset with its expected answer.</span></div>'
      : '<div class="mv ' + (R.verdict === 'Pass' ? 'ok' : 'err') + '">' + U.st(R.verdict) + '<span class="sm">' + (R.verdict === 'Pass' ? 'Meets every required metric of ' + esc(apiN(res.api)) + (R.warn.length ? ' · ' + R.warn.length + ' optional metric' + (R.warn.length > 1 ? 's' : '') + ' below target' : '') : R.fails.map(function (r) { return esc(r.m.n) + ' ' + fmtM(r.m, r.v) + ' (needs ' + rule(r.m) + ')'; }).join(' · ')) + '</span></div>';
    return head + '<p class="xs faint" style="margin:10px 0 8px">' + (R.q0 ? 'Scored against test case <b class="mono">' + R.q0.id + '</b> and its expected answer.' : 'No matching test case: scored by the LLM judge. Metrics that need an expected answer are not measured.') + '</p>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Metric</th><th class="n">Score</th><th class="n">Threshold</th><th>Result</th></tr></thead><tbody>' + R.rows.map(function (r) {
        return '<tr' + (r.na ? ' style="opacity:.6"' : '') + '><td title="' + esc(r.m.d) + '"><div class="ttl" style="white-space:nowrap">' + esc(r.m.n) + '</div><div class="xs faint">' + (r.m.req ? 'Required' : 'Optional') + '</div></td><td class="n">' + (r.na ? '<span class="faint sm">Needs test case</span>' : fmtM(r.m, r.v)) + '</td><td class="n faint">' + rule(r.m) + '</td><td>' + (r.na ? '' : meets(r.m, r.v) ? U.st('Pass') : r.m.req ? U.st('Fail') : '<span class="st warn">Below target</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div><div class="row" style="margin-top:12px"><span class="grow xs faint">Thresholds come from the ' + esc(apiN(res.api)) + ' metric set.</span><a class="btn btn-sm" href="#kb-' + k.id + '-results" data-tocrit="' + res.api + '">' + I('ext') + 'Edit in Criteria &amp; Results</a></div>';
  }
  function thOpts(m) {
    var xs = m.unit ? [0.5, 0.8, 1, 1.5, 2, 3, 4, 5, 8] : [0.5, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1];
    if (xs.indexOf(m.th) < 0) { xs.push(m.th); xs.sort(function (a, b) { return a - b; }); }
    return xs.map(function (t) { return '<option value="' + t + '"' + (t === m.th ? ' selected' : '') + '>' + fmtM(m, t) + '</option>'; }).join('');
  }
  function results(r) {
    var k = r.kb;
    var h = evalHead('Criteria & Results', 'Each API has its own metric set. A run passes when it meets the required metrics, and an API passes when enough of its questions pass.', '<select class="sel" id="rn" aria-label="Run">' + opts(RUNS.map(function (x) { return [x.id, x.id + ' · ' + x.n]; }), CURRUN) + '</select>') + '<div data-rs style="display:flex;flex-direction:column;gap:16px"></div>';
    return { html: h, mount: function (root) {
      function draw() {
        var run = RUNS.filter(function (x) { return x.id === CURRUN; })[0], all = measured(), V = {}, J = {};
        all.forEach(function (q) { V[q.id] = vals(q, run); J[q.id] = judge(q, V[q.id]); });
        var apis = Object.keys(D.METRICS);
        function sum(api) { var qs = all.filter(function (q) { return q.api === api && J[q.id] !== 'none'; }), p = qs.filter(function (q) { return J[q.id] === 'Pass'; }).length; return { n: qs.length, p: p, rate: qs.length ? Math.round(p / qs.length * 100) : null, ok: qs.length ? p / qs.length * 100 >= D.APIPASS[api] : null }; }
        var cards = '<div class="ev-apis">' + apis.map(function (api) {
          var S = sum(api);
          return '<button type="button" class="ev-api' + (api === RAPI ? ' is-sel' : '') + '" data-rapi="' + api + '"><span class="xs faint">' + esc(D.APIS[api].g) + '</span><b class="sm">' + esc(apiN(api)) + '</b><span class="ev-rate">' + (S.rate == null ? '<span class="faint sm">No test cases</span>' : '<b>' + S.rate + '%</b><span class="xs faint">' + S.p + ' of ' + S.n + ' · target ' + D.APIPASS[api] + '%</span>') + '</span>' + (S.ok == null ? '' : U.st(S.ok ? 'Pass' : 'Fail')) + '</button>';
        }).join('') + '</div>';
        var ms = MS(RAPI), qs = all.filter(function (q) { return q.api === RAPI; }), S = sum(RAPI);
        var avg = {}; ms.forEach(function (m) { var xs = qs.map(function (q) { return V[q.id][m.id]; }).filter(function (v) { return v != null; }); avg[m.id] = xs.length ? xs.reduce(function (a, b) { return a + b; }, 0) / xs.length : null; });
        var set = '<section class="panel"><div class="panel-h" style="flex-wrap:wrap;row-gap:8px"><div class="grow"><h2 class="sec">Metric set · ' + esc(apiN(RAPI)) + '</h2><div class="xs faint">' + esc(D.APIS[RAPI].path) + '</div></div>' +
          '<label class="row sm" style="gap:8px">API passes when<select class="sel sel-sm" data-rtgt aria-label="Target pass rate">' + [60, 70, 75, 80, 85, 90, 95, 100].map(function (t) { return '<option value="' + t + '"' + (t === D.APIPASS[RAPI] ? ' selected' : '') + '>' + t + '%</option>'; }).join('') + '</select>of questions pass</label></div>' +
          '<div class="ev-rule sm">' + I('alert') + '<span>A question <b>passes</b> when every <b>required</b> metric meets its threshold. Optional metrics are reported as warnings and do not fail the question. The API <b>passes</b> when at least ' + D.APIPASS[RAPI] + '% of its questions pass' + (S.rate == null ? '.' : ': now ' + S.rate + '% (' + S.p + ' of ' + S.n + ').') + '</span></div>' +
          '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Metric</th><th style="width:100px">Required</th><th style="width:150px">Pass when</th><th style="width:210px">Average in ' + run.id + '</th><th style="width:110px">Status</th></tr></thead><tbody>' + ms.map(function (m) {
            var a = avg[m.id], ok = a != null && meets(m, a), w = a == null ? 0 : m.unit ? Math.min(100, Math.round(m.th / Math.max(a, 0.01) * 100)) : Math.round(a * 100);
            return '<tr><td><div class="ttl">' + esc(m.n) + '</div><div class="xs faint">' + esc(m.d) + (GT[m.id] ? ' <span class="faint">· needs expected answer</span>' : '') + '</div></td><td><button type="button" class="switch" role="switch" data-mreq="' + m.id + '" aria-checked="' + !!m.req + '" aria-label="' + esc(m.n) + ' is required"></button></td>' +
              '<td><div class="row" style="gap:6px"><span class="sm faint">' + (m.op === '<=' ? '≤' : '≥') + '</span><select class="sel sel-sm" data-mth="' + m.id + '" aria-label="Threshold for ' + esc(m.n) + '">' + thOpts(m) + '</select></div></td>' +
              '<td>' + (a == null ? '<span class="faint sm">Not measured</span>' : '<div class="row"><div class="bar grow ' + (ok ? 'ok' : '') + '"><i style="width:' + w + '%"></i></div><span class="num sm" style="min-width:44px;text-align:right">' + fmtM(m, Math.round(a * 100) / 100) + '</span></div>') + '</td><td>' + (a == null ? '—' : ok ? U.st('Pass') : m.req ? U.st('Fail') : '<span class="st warn">Below target</span>') + '</td></tr>';
          }).join('') + '</tbody></table></div></section>';
        var list = qs.filter(function (q) { return RF === 'all' || J[q.id] === RF; });
        var res = '<section class="panel"><div class="panel-h" style="flex-wrap:wrap"><div class="grow"><h2 class="sec">Results · ' + esc(apiN(RAPI)) + '</h2><div class="xs faint">' + run.id + ' · ' + run.n + ' · ' + U.dtime(run.at) + '</div></div><b style="font-size:15px">' + S.p + ' of ' + S.n + ' passed</b><div class="seg" role="group" aria-label="Filter results">' + [['all', 'All'], ['Pass', 'Passed'], ['Fail', 'Failed']].map(function (f) { return '<button type="button" data-rf="' + f[0] + '" aria-pressed="' + (RF === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div></div>' +
          (list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ID</th><th>Question</th><th>Metrics</th><th>Result</th></tr></thead><tbody>' + list.map(function (q) {
            var v = V[q.id], wn = warns(q, v);
            return '<tr class="click" data-rq="' + q.id + '"><td class="mono faint">' + q.id + '</td><td style="min-width:220px">' + esc(q.q) + '</td><td><div class="mchips">' + ms.filter(function (m) { return v[m.id] != null; }).map(function (m) { var ok = meets(m, v[m.id]); return '<span class="mchip ' + (ok ? 'ok' : m.req ? 'err' : 'warn') + '" title="' + esc(m.n) + ' ' + rule(m) + (m.req ? ' · required' : ' · optional') + '">' + I(ok ? 'check' : m.req ? 'x' : 'alert') + esc(m.n) + ' <b>' + fmtM(m, v[m.id]) + '</b></span>'; }).join('') + '</div></td><td style="white-space:nowrap">' + (J[q.id] === 'none' ? '<span class="faint sm">Not scored</span>' : U.st(J[q.id])) + (wn.length && J[q.id] === 'Pass' ? '<div class="xs faint">' + wn.length + ' warning' + (wn.length > 1 ? 's' : '') + '</div>' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div>' : '<div class="empty sm"><b>No questions for this API' + (RF === 'all' ? '' : ' with this result') + '</b><span>Add test cases in Dataset &amp; Test Cases.</span></div>') + '</section>';
        root.querySelector('[data-rs]').innerHTML = cards + set + res;
      }
      draw();
      root.querySelector('#rn').onchange = function (e) { CURRUN = e.target.value; draw(); };
      function metric(id) { return MS(RAPI).filter(function (m) { return m.id === id; })[0]; }
      root.addEventListener('change', function (e) {
        var t;
        if ((t = e.target.closest('[data-mth]'))) { metric(t.getAttribute('data-mth')).th = +t.value; U.toast('Threshold updated. Results re-scored'); draw(); }
        if ((t = e.target.closest('[data-rtgt]'))) { D.APIPASS[RAPI] = +t.value; draw(); }
      });
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-rapi]'))) { RAPI = b.getAttribute('data-rapi'); RF = 'all'; draw(); return; }
        if ((b = e.target.closest('[data-mreq]'))) { var m = metric(b.getAttribute('data-mreq')); m.req = !m.req; draw(); return; }
        if ((b = e.target.closest('[data-rf]'))) { RF = b.getAttribute('data-rf'); draw(); return; }
        if ((b = e.target.closest('[data-rq]'))) {
          var q = D.QS.filter(function (x) { return x.id === b.getAttribute('data-rq'); })[0], run = RUNS.filter(function (x) { return x.id === CURRUN; })[0], v = vals(q, run), j = judge(q, v);
          U.modal({ drawer: true, title: q.id + ' · ' + (j === 'none' ? 'Not scored' : j), sub: apiN(q.api), body: '<div class="form"><div><div class="xs faint">Question</div><p>' + esc(q.q) + '</p></div><div><div class="xs faint">Expected</div><p class="sm">' + esc(q.exp) + '</p></div><div><div class="xs faint">Expected source</div><p class="sm mono">' + esc(q.src) + '</p></div>' +
            '<table class="tbl" style="border:1px solid var(--line);border-radius:8px"><thead><tr><th>Metric</th><th class="n">Score</th><th class="n">Needs</th><th></th></tr></thead><tbody>' + MS(q.api).map(function (m) { var x = v[m.id]; return '<tr' + (x == null ? ' style="opacity:.5"' : '') + '><td>' + esc(m.n) + '<div class="xs faint">' + (m.req ? 'Required' : 'Optional') + '</div></td><td class="n">' + fmtM(m, x) + '</td><td class="n faint">' + rule(m) + '</td><td>' + (x == null ? '<span class="xs faint">Not measured</span>' : meets(m, x) ? U.st('Pass') : m.req ? U.st('Fail') : '<span class="st warn">Below target</span>') + '</td></tr>'; }).join('') + '</tbody></table>' +
            '<a class="btn" href="#kb-' + k.id + '-playground" data-tryq="' + q.id + '">' + I('play') + 'Try in Explorer</a></div>',
            mount: function (sc) { sc.querySelector('[data-tryq]').onclick = function () { API = q.api; PQ[API] = q.q; PRES[API] = null; sc.remove(); }; } });
        }
      });
    } };
  }

  Object.assign(window.L2P, { metadata: metadata, content: content, issues: issues, playground: playground, dataset: dataset, golden: golden, results: results });
})();
