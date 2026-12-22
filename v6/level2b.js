/* Level 2 · Knowledge Base workspace (part 2): Quality, Explorer, Evaluation. */
(function () {
  var D = window.ECP, U = window.UI, I = U.I, esc = U.esc, L = window.L2U, PAGER = window.PAGER;
  function node(id) { return D.NODES.filter(function (n) { return n.id === id; })[0]; }
  function tlabel(n) { return D.TYPES[n.type].label; }
  function L2docName(id) { var d = (D.DOCS.credit || []).filter(function (x) { return x.id === id; })[0]; return d ? d.name : id; }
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
  var CDOC = 'd1', CSEL = null, CT = 'parsed', CHQ = '', CPQ = '', CV = { q: '', i: 0, z: 100, p: 1 }, PEDIT = null;
  var CPUB = {}, PPUB = {}, CDR = {};
  var DPAGE_IDS = ['CH-001', 'CH-002', 'CH-003', 'CH-004', 'CH-005', 'CH-006', 'CH-007', 'CH-008'];
  /* the lexical graph of a re-run document was approved: its draft chunks become the working version (no version bump) */
  window.CCDONE = function (d) { if (CDR[d.id]) { CPUB[d.id] = CDR[d.id].chunks; PPUB[d.id] = CDR[d.id].parse; delete CDR[d.id]; } d.draft = false; d.status = 'Published'; d.cstage = ''; d.cjob = null; };
  window.CCDOC = function (id) { CDOC = id; CSEL = null; CT = 'chunks'; CHQ = ''; CPQ = ''; PEDIT = null; };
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
  var CCPOP = null;
  function ccPopClose() { if (CCPOP) { CCPOP.remove(); CCPOP = null; } }
  document.addEventListener('click', function (e) { if (CCPOP && !CCPOP.contains(e.target) && !e.target.closest('[data-ccsw]')) ccPopClose(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && CCPOP) ccPopClose(); });
  function content(r) {
    var k = r.kb, edit = L.canEdit(k);
    function dlist() { return L.docs(k).filter(function (d) { return d.chunks || d.id === CDOC; }); }
    var ds = dlist();
    if (!ds.length) return { html: L.head('Content & Chunks', '') + '<div class="panel empty"><b>No processed documents yet</b><span class="sm">Content and chunks appear after documents are processed.</span></div>' };
    if (!ds.some(function (d) { return d.id === CDOC; })) CDOC = ds[0].id;
    var h = L.head('Content & Chunks', 'Check what was parsed from each document and how it was split into chunks.') +
      '<div data-cbulk></div><div class="cc-main" data-cmain></div>';
    return { html: h, mount: function (root) {
      var main = root.querySelector('[data-cmain]'), bulk = root.querySelector('[data-cbulk]');
      /* bulk chunk review: documents that finished steps 1–3 and wait for the user; shown when 2 or more wait */
      function waiting() { return dlist().filter(function (d) { return d.status === 'Review' && d.cstage !== 'running'; }); }
      function held(d) { return CDR[d.id] && CDR[d.id].log && CDR[d.id].log.length; }
      function strip() {
        var w = waiting();
        bulk.innerHTML = L.canEdit(k) && w.length > 1 ? '<div class="cc-note cc-bulk">' + I('layers') + '<span class="sm grow"><b>' + w.length + ' documents</b> are waiting for chunk review.</span><button type="button" class="btn btn-sm btn-p" data-ccbulk>' + I('check') + 'Approve several</button></div>' : '';
      }
      function bulkDlg() {
        var w = waiting(), on = {};
        w.forEach(function (d) { if (!held(d)) on[d.id] = 1; });
        function n() { return Object.keys(on).length; }
        function rows() {
          var ok = w.filter(function (d) { return !held(d); }), all = ok.length && ok.every(function (d) { return on[d.id]; });
          return '<label class="row cc-brow cc-bhead"><input type="checkbox" data-cball' + (all ? ' checked' : '') + (ok.length ? '' : ' disabled') + '><b class="sm grow">Select all</b><span class="xs faint">' + n() + ' / ' + w.length + ' selected</span></label>' +
            w.map(function (d) {
              var h = held(d);
              return '<label class="row cc-brow' + (h ? ' is-off' : '') + '"><input type="checkbox" data-cbd="' + d.id + '"' + (on[d.id] ? ' checked' : '') + (h ? ' disabled' : '') + '><span class="ftype">' + I('file') + '<b>' + esc(d.type) + '</b></span><span class="grow" style="min-width:0"><span class="trunc sm" style="display:block">' + esc(d.name) + '</span><span class="xs faint">' + (h ? 'Has chunk edits. Open it to review.' : chunksOf(d).length + ' chunks · ' + d.pages + ' pages') + '</span></span><button type="button" class="btn btn-g btn-sm" data-cbopen="' + d.id + '">Open</button></label>';
            }).join('');
        }
        U.modal({ title: 'Approve chunks', sub: 'The selected documents continue with step 4 (indexing) and step 5 (lexical graph). You then review the lexical graph in Knowledge Correction.', body: '<div class="cc-blist" data-cbl>' + rows() + '</div>',
          buttons: [{ label: 'Cancel' }, { label: 'Approve and run', cls: 'btn-p', fn: function () {
            var ds = w.filter(function (d) { return on[d.id]; });
            if (!ds.length) { U.toast('Select at least one document'); return false; }
            var j = L.startJob(k, 'Index · ' + ds.length + ' document' + (ds.length > 1 ? 's' : ''), ds.map(function (d) { return d.name; }), 'Manual', 'index');
            ds.forEach(function (d) {
              if (CDR[d.id]) { CPUB[d.id] = CDR[d.id].chunks; PPUB[d.id] = CDR[d.id].parse; delete CDR[d.id]; }
              d.status = 'Processing'; d.cstage = 'running'; d.chunks = chunksOf(d).length; d.cjob = j.id;
              D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Approved', obj: 'Chunks', target: d.name + ' · ' + d.chunks + ' chunks', v: 'Unpublished' });
            });
            U.toast(ds.length + ' document' + (ds.length > 1 ? 's' : '') + ' approved. Indexing and lexical graph started'); APP.refreshChrome(); draw();
          } }],
          mount: function (sc, close) {
            var go = sc.querySelector('.modal-f .btn-p');
            function re() { sc.querySelector('[data-cbl]').innerHTML = rows(); go.textContent = n() ? 'Approve ' + n() + ' document' + (n() > 1 ? 's' : '') : 'Approve and run'; go.disabled = !n(); }
            re();
            sc.addEventListener('change', function (e) {
              var t = e.target;
              if (t.matches('[data-cball]')) { w.forEach(function (d) { if (!held(d)) { if (t.checked) on[d.id] = 1; else delete on[d.id]; } }); re(); }
              else if (t.matches('[data-cbd]')) { var id = t.getAttribute('data-cbd'); if (t.checked) on[id] = 1; else delete on[id]; re(); }
            });
            sc.addEventListener('click', function (e) { var b = e.target.closest('[data-cbopen]'); if (!b) return; e.preventDefault(); CDOC = b.getAttribute('data-cbopen'); CSEL = null; PEDIT = null; close(); draw(); });
          } });
      }
      bulk.addEventListener('click', function (e) { if (e.target.closest('[data-ccbulk]')) bulkDlg(); });
      function cur() { return dlist().filter(function (x) { return x.id === CDOC; })[0]; }
      /* document switcher on the title, same pattern as the Knowledge Base switcher */
      function docPop(anchor) {
        if (CCPOP) return ccPopClose();
        var el = document.createElement('div'); el.className = 'npop kbpop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Switch document');
        el.innerHTML = '<div class="kbpop-s"><label class="search"><span class="sr">Search documents</span>' + I('search') + '<input class="inp" id="ccp-q" placeholder="Search documents..." autocomplete="off"></label></div><div class="kbpop-l" role="listbox"></div>';
        function fill(q) {
          q = norm(q || '');
          el.querySelector('.kbpop-l').innerHTML = dlist().filter(function (d) { return !q || norm(d.name).indexOf(q) !== -1; }).map(function (d) {
            var on = d.id === CDOC;
            return '<button type="button" class="kbpop-i' + (on ? ' is-on' : '') + '" role="option" aria-selected="' + on + '" data-cd="' + d.id + '"><span class="ftype">' + I('file') + '<b>' + esc(d.type) + '</b></span><span class="grow" style="min-width:0"><span class="trunc" style="display:block">' + esc(d.name) + '</span><span class="xs faint" style="font-weight:400"><span class="mono">' + L.docCode(d) + '</span> · ' + esc(d.ver.replace(' draft', '')) + (d.draft ? ' · Draft' : '') + (d.status === 'Review' ? ' · Review chunks' : '') + '</span></span>' + (on ? I('check') : '') + '</button>';
          }).join('') || '<div class="ac-empty">No documents match</div>';
        }
        fill(''); document.body.appendChild(el);
        var r = anchor.getBoundingClientRect(); el.style.top = (r.bottom + 6) + 'px'; el.style.left = Math.max(8, r.left) + 'px'; el.style.width = Math.min(460, Math.max(340, r.width)) + 'px';
        el.querySelector('#ccp-q').addEventListener('input', function (e) { fill(e.target.value); });
        el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'ccp-q') { var f = el.querySelector('[data-cd]'); if (f) f.click(); } });
        el.addEventListener('click', function (e) { var b = e.target.closest('[data-cd]'); if (!b) return; ccPopClose(); CDOC = b.getAttribute('data-cd'); CSEL = null; PEDIT = null; CV = { q: '', i: 0, z: 100, p: 1 }; draw(); });
        CCPOP = el; el.querySelector('#ccp-q').focus();
      }
      /* ----- doc head, tabs, note and the version bar ----- */
      function frame(d) {
        edit = L.canEdit(k) && d.cstage !== 'running';
        var ch = chunksOf(d);
        var pubV = d.ver, dr = CDR[d.id], ncl = D.CLOG.filter(function (c) { return c.v === 'Unpublished' && (c.kb || 'credit') === k.id && c.obj === 'Chunk' && (c.target || '').indexOf(d.name + ' · ') === 0; }).length, nch = Math.max(dr ? dr.log.length : d.draft ? 1 : 0, ncl);
        var notes = { parsed: 'The parse result is the text read from the original file after OCR. It is view only. To change what search and the APIs use, edit the chunks.', chunks: 'Chunks are what search and the APIs retrieve. Edit, add, delete or drag to reorder. Changes stay in a draft: save and re-run indexing and the lexical graph, then review the graph. Publish the Knowledge Base to create a new version.', ent: 'Entities and relationships extracted from this document. Correct them in Knowledge Correction.' };
        main.innerHTML = '<section class="panel cc-head"><div class="cc-hr"><span class="ftype lg">' + I('file') + '<b>' + esc(d.type) + '</b></span><div class="grow" style="min-width:0"><div class="row wrap" style="gap:8px"><button type="button" class="cc-sw" data-ccsw aria-haspopup="dialog" title="Switch document"><h2 class="cc-t">' + esc(d.name) + '</h2>' + I('chevd') + '</button><span class="ver">' + esc(d.ver) + '</span></div>' +
          '<div class="xs faint cc-meta"><span class="mono">' + L.docCode(d) + '</span><span>Source: ' + esc(d.src) + '</span><span>Updated by ' + esc(U.user(d.by).name) + ' · ' + window.UPF(d.updated) + '</span></div></div>' +
          '<div class="cc-st">' + (d.draft ? U.st('Draft', 'Draft') : d.status === 'Published' ? U.st('Published', pubV + ' In use') : U.st(d.status, d.status === 'Review' ? 'Review chunks' : d.status)) + '<a class="btn btn-sm" href="#kb-' + k.id + '-doc-' + d.id + '">' + I('ext') + 'Open document</a></div></div>' +
          '<div class="tabs" role="tablist">' + [['parsed', 'Parsed content', ''], ['chunks', 'Chunks', d.chunks ? ch.length : '']].map(function (t) { return '<button type="button" role="tab" data-ctb="' + t[0] + '" aria-selected="' + (CT === t[0]) + '">' + t[1] + (t[2] !== '' ? ' <span class="cnt-chip">' + t[2] + '</span>' : '') + '</button>'; }).join('') + '</div></section>' +
          (d.chunks ? (CT === 'parsed' ? '' : '<div class="cc-note">' + I('alert') + '<span class="sm">' + notes[CT] + '</span></div>') + '<div data-ctab></div>' : '<div class="panel empty"><b>' + (d.status === 'Failed' ? 'Processing failed' : d.status === 'Cancelled' ? 'Processing cancelled' : 'Not processed yet') + '</b><span class="sm">' + (d.status === 'Failed' ? 'There is no content to check. Reprocess the document first.' : d.status === 'Cancelled' ? 'The result was cancelled. Reprocess the document to start again.' : 'Parsed content and chunks appear when processing finishes.') + '</span><a class="btn btn-sm" href="#kb-' + k.id + '-construction">Open Construction</a></div>') +
          (d.chunks ? bar(d, pubV, nch) : '');
        if (d.chunks) tab(d);
      }
      /* the stage bar: first upload › review the chunks › steps 4–5 › review the lexical graph | chunk edit › save & re-run (steps 4–5) › review the lexical graph */
      function bar(d, pubV, nch) {
        var can = L.canEdit(k), j = d.cjob && D.JOBS.filter(function (x) { return x.id === d.cjob; })[0];
        var chg = '<button type="button" class="btn btn-g btn-sm" data-ccchg' + (nch ? '' : ' disabled') + '>View changes</button>';
        var ico, txt, btns = '';
        if (d.cstage === 'running') {
          ico = '<span class="ico-sq info">' + I('refresh') + '</span>';
          txt = '<b>Running steps 4–5: indexing and lexical graph</b> · ' + (j ? j.id + ' · ' + j.prog + '%' : 'finishing') + ' · <span class="muted">Editing is paused until the job finishes.</span>';
          btns = j ? '<a class="btn btn-sm" href="#kb-' + k.id + '-job-' + j.id.replace('JOB-', '') + '">' + I('ext') + 'Open job</a>' : '';
        } else if (d.cstage === 'ready') {
          ico = '<span class="ico-sq ok">' + I('check') + '</span>';
          txt = '<b>Re-run finished</b> · The draft is indexed. The lexical graph is waiting for your review · <span class="muted">' + pubV + ' is in use until you approve</span>';
          if (can) btns = chg + '<button type="button" class="btn btn-sm" data-ccdis>Discard draft</button><button type="button" class="btn btn-p btn-sm" data-cclex>' + I('graph') + 'Review graph</button>';
        } else if (d.status === 'Review') {
          ico = '<span class="ico-sq warn">' + I('alert') + '</span>';
          txt = '<b>Review chunks</b> · Steps 1–3 (validate, extraction, chunking) finished. Check the chunks, then approve to run indexing and the lexical graph.' + (nch ? ' · ' + nch + ' edit' + (nch > 1 ? 's' : '') : '');
          if (can) btns = chg + '<button type="button" class="btn btn-sm" data-cccancel>Cancel</button><button type="button" class="btn btn-p btn-sm" data-ccconf>' + I('check') + 'Approve chunks</button>';
        } else if (d.draft) {
          ico = '<span class="ico-sq warn">' + I('edit') + '</span>';
          txt = '<b>Draft</b> · ' + nch + ' change' + (nch > 1 ? 's' : '') + ' saved, not run yet · <span class="muted">' + pubV + ' is in use</span>';
          if (can) btns = chg + '<button type="button" class="btn btn-sm" data-ccdis>Discard draft</button><button type="button" class="btn btn-p btn-sm" data-ccrun>' + I('play') + 'Save &amp; re-run</button>';
        } else {
          ico = '<span class="ico-sq ok">' + I('check') + '</span>';
          var lx = D.KG.lex.st === 'review' && (D.KG.lex.docs || []).indexOf(d.name) !== -1;
          txt = '<b>Version ' + esc(d.ver) + '</b> · In use · <span class="muted">' + (lx ? 'Indexed. The lexical graph is waiting for your review.' : 'No draft') + '</span>';
          if (lx) btns = '<button type="button" class="btn btn-p btn-sm" data-cclex>' + I('graph') + 'Review graph</button>';
        }
        return '<div class="cc-bar">' + ico + '<div class="grow sm">' + txt + '</div>' + btns + '</div>';
      }
      function tab(d) {
        var host = main.querySelector('[data-ctab]');
        if (CT === 'parsed') {
          var bs = blocks(d), ne = bs.filter(function (b) { return b.ed; }).length;
          host.innerHTML = '<div class="cc-2"><div data-ccv></div><section class="panel cc-pane"><div class="cc-ph"><b class="grow">OCR document' + (ne ? ' <span class="pill warn">Edited</span>' : '') + '</b><label class="search"><span class="sr">Search parse result</span>' + I('search') + '<input class="inp inp-sm" id="cc-pq" placeholder="Search" value="' + esc(CPQ) + '"></label></div><div class="cc-box ocr" data-pbox>' + pblocks(d, bs) + '</div></section></div>';
          L.viewer(d, CV, host.querySelector('[data-ccv]'), { box: true, noSearch: true });
          /* keep the header lines of Original document and OCR document level */
          var ccv = host.querySelector('[data-ccv]'), ph = host.querySelector('.cc-ph');
          new ResizeObserver(function () { var bar = ccv.querySelector('.dv-bar'); if (bar) ph.style.minHeight = bar.offsetHeight + 'px'; }).observe(ccv);
        } else if (CT === 'chunks') {
          host.innerHTML = '<div class="cc-2"><section class="panel cc-pane"><div class="cc-ph"><b class="grow">Parsed content</b><label class="search"><span class="sr">Search parsed content</span>' + I('search') + '<input class="inp inp-sm" id="cc-pq" placeholder="Search" value="' + esc(CPQ) + '"></label></div><div class="cc-box" data-sbox></div></section>' +
            '<section class="panel cc-pane"><div class="cc-ph"><b class="grow">Chunks <span class="cnt-chip" data-ckn></span></b><label class="search"><span class="sr">Search chunks</span>' + I('search') + '<input class="inp inp-sm" id="cc-cq" placeholder="Chunk ID or content" value="' + esc(CHQ) + '"></label>' + '<button type="button" class="btn btn-g btn-i btn-sm" data-ckhist aria-label="Chunk change history" title="Change history">' + I('clock') + '</button>' + (edit ? '<button type="button" class="btn btn-sm" data-ckadd>' + I('plus') + 'Add chunk</button>' : '') + '</div><div class="cc-box cc-cards" data-cbox></div></section></div>';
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
        return bs.map(function (b, i) {
          if (PEDIT === b.id) return '<div class="pblk is-edit"><div class="pblk-h"><b>' + esc(b.h) + '</b><span class="xs faint">Page ' + b.p + '</span></div><textarea class="ta" id="pb-t" rows="5">' + esc(b.t) + '</textarea><div class="row" style="justify-content:flex-end;gap:8px;margin-top:8px"><button type="button" class="btn btn-g btn-sm" data-pbcancel>Cancel</button><button type="button" class="btn btn-p btn-sm" data-pbsave="' + b.id + '">Save</button></div></div>';
          /* OCR text as one continuous document, split only by page breaks (not by chunk) */
          var pg = function (x) { return [1, 1, 2, 2, 2, 3, 3, 3][DPAGE_IDS.indexOf(x.id)]; };
          var brk = !i || pg(bs[i - 1]) !== pg(b) ? '<div class="ocr-pg"><span>Page ' + pg(b) + '</span></div>' + (!i ? '<div class="ocr-b ocr-t"><b>' + hlq(d.name.toUpperCase(), CPQ.trim()) + '</b><p>' + hlq('Số: 2045/2026/QĐ-TGĐ · Hà Nội, ngày 15 tháng 06 năm 2026', CPQ.trim()) + '</p></div>' : '') : '';
          return brk + '<div class="ocr-b' + (b.ed ? ' is-ed' : '') + '"' + (b.ed ? ' title="Edited"' : '') + '><b>' + hlq(b.h, CPQ.trim()) + '</b><p>' + hlq(b.t, CPQ.trim()) + '</p></div>';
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
          return '<div class="chk' + (c.id === CSEL ? ' is-sel' : '') + '" data-ck="' + c.id + '"' + (edit && !q ? ' draggable="true"' : '') + '><div class="chk-h">' + (edit ? '<span class="chk-g" title="Drag to reorder" aria-hidden="true">' + I('grip') + '</span>' : '') + '<b class="mono">' + c.id + '</b><span class="xs faint grow">Page ' + c.p + (art(c.h) ? ' · ' + art(c.h) : '') + ' · ' + c.tok + ' tokens</span>' + (aud(d).some(function (x) { return x.id === c.id; }) ? '<span class="pill" title="This chunk has change history">' + I('clock') + 'Changed</span>' : '') + '</div>' +
            '<div class="chk-t">' + esc(c.h) + '</div><p class="chk-p">' + esc(c.t) + '</p><div class="chk-a"><button type="button" class="btn btn-g btn-sm" data-ckd="' + c.id + '">' + I('eye') + 'Detail</button>' + (edit ? '<button type="button" class="btn btn-g btn-sm" data-cke="' + c.id + '">' + I('edit') + 'Edit</button><button type="button" class="btn btn-g btn-sm btn-d" data-ckx="' + c.id + '">' + I('trash') + 'Delete</button>' : '') + '</div></div>';
        }).join('') || '<div class="empty sm">No chunks match.</div>';
      }
      function draw() { strip(); frame(cur()); }
      function into(sel, box) { var el = main.querySelector(sel), b = main.querySelector(box); if (el && b) b.scrollTop = el.offsetTop - b.offsetTop - 12; }
      function pick(id, from) { CSEL = id; var d = cur(); segs(d); cards(d); if (from !== 'seg') into('[data-ps="' + id + '"]', '[data-sbox]'); if (from !== 'card') into('[data-ck="' + id + '"]', '[data-cbox]'); }
      /* every edit goes into the document's draft and the KB change log */
      function change(d, act, obj, target, msg, diff) {
        if (!d.draft && d.status !== 'Review') { d.draft = true; d.status = 'Draft'; }
        d.updated = D.NOW.toISOString(); d.by = D.ME;
        CDR[d.id].log.unshift({ act: act, obj: obj, target: target, at: D.NOW.toISOString() });
        D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: act, obj: obj, target: d.name + ' · ' + target, v: 'Unpublished', diff: diff || null });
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
            var dr = open(d), x = add ? Object.assign({}, c) : dr.chunks.filter(function (y) { return y.id === c.id; })[0], b0 = add ? '' : x.h + ' · ' + x.t;
            x.h = sc.querySelector('#ck-h').value.trim(); x.t = sc.querySelector('#ck-t').value.trim(); x.p = +sc.querySelector('#ck-p').value || 1; x.tok = toks(x.t);
            if (add) { var at = dr.chunks.map(function (y) { return y.id; }).indexOf(CSEL); dr.chunks.splice(at < 0 ? dr.chunks.length : at + 1, 0, x); CSEL = x.id; }
            if (add) audit(d, 'Added', x.id, 'New chunk', '', x.h + ' · ' + x.t); else if (b0 !== x.h + ' · ' + x.t) audit(d, 'Edited', x.id, 'Title or content', b0, x.h + ' · ' + x.t); else audit(d, 'Edited', x.id, 'Page', '', '');
            change(d, add ? 'Added' : 'Edited', 'Chunk', x.id, add ? x.id + ' added,' : x.id, { kind: 'text', secs: [[x.id + ' · ' + x.h, b0, x.h + ' · ' + x.t]] });
          } }],
          mount: function (sc) { var t = sc.querySelector('#ck-t'); t.addEventListener('input', function () { sc.querySelector('[data-cktok]').textContent = toks(t.value || ' ') + ' tokens'; }); } });
      }
      function detailDlg(d, c) {
        var ents = D.NODES.filter(function (n) { return n.ch === c.id && n.doc === d.id; });
        U.modal({ drawer: true, title: c.id, sub: esc(c.h), body: '<dl class="dl" style="grid-template-columns:110px 1fr"><dt>Document</dt><dd>' + esc(d.name) + '</dd><dt>Page</dt><dd>' + c.p + '</dd><dt>Section</dt><dd>' + (art(c.h) || '—') + '</dd><dt>Tokens</dt><dd>' + c.tok + '</dd></dl>' +
          '<h3 class="sub" style="margin:18px 0 6px">Content</h3><p class="chk-full">' + esc(c.t) + '</p><h3 class="sub" style="margin:18px 0 6px">Entities in this chunk</h3><div class="row wrap" style="gap:6px">' + (ents.length ? ents.map(function (n) { return '<span class="pill"><span class="tdot ' + D.TYPES[n.type].k + '"></span>' + esc(n.n) + '</span>'; }).join('') : '<span class="sm faint">No entities extracted</span>') + '</div>' +
          '<h3 class="sub" style="margin:18px 0 6px">Change history</h3>' + histList(aud(d).filter(function (x) { return x.id === c.id; }), false),
          buttons: edit ? [{ label: 'Close' }, { label: 'Edit', cls: 'btn-p', fn: function () { setTimeout(function () { chunkDlg(d, c); }); } }] : [{ label: 'Close' }] });
      }
      /* chunk change history: every add, edit, delete and reorder is kept with who, when, before and after */
      function aud(d) { return D.CAUD[d.id] = D.CAUD[d.id] || []; }
      function audit(d, act, id, det, before, after) { aud(d).unshift({ at: D.NOW.toISOString(), by: D.ME, act: act, id: id, det: det, before: before || '', after: after || '' }); }
      var wdiff = U.wdiff;
      function wcount(ops, t) { return ops.filter(function (o) { return o[0] === t; }).reduce(function (s, o) { return s + o[1].trim().split(/\s+/).filter(Boolean).length; }, 0); }
      function dside(ops, t) { return ops.filter(function (o) { return o[0] === '=' || o[0] === t; }).map(function (o) { return o[0] === '=' ? esc(o[1]) : o[0] === '-' ? '<del>' + esc(o[1]) + '</del>' : '<ins>' + esc(o[1]) + '</ins>'; }).join(''); }
      function dinline(ops) { return ops.map(function (o) { return o[0] === '=' ? esc(o[1]) : o[0] === '-' ? '<del>' + esc(o[1]) + '</del>' : '<ins>' + esc(o[1]) + '</ins>'; }).join(''); }
      function dstat(ops) { return '<span class="ck-st"><span class="ck-add">+' + wcount(ops, '+') + '</span><span class="ck-rm">−' + wcount(ops, '-') + '</span> words</span>'; }
      var HREG = [];
      function histList(list, showId) {
        if (!list.length) return '<p class="sm faint">No changes recorded yet.</p>';
        return '<div class="ck-hist">' + list.map(function (x) {
          var both = x.before && x.after, ops = both ? wdiff(x.before, x.after) : null, hi = both ? HREG.push(x) - 1 : -1;
          return '<div class="ck-hi"><div class="row" style="gap:8px"><span class="pill ' + ({ Added: 'ok', Edited: 'info', Deleted: 'err' }[x.act] || '') + '">' + x.act + '</span>' + (showId ? '<b class="mono sm">' + x.id + '</b>' : '') + '<span class="sm grow">' + esc(x.det) + '</span>' + (both ? dstat(ops) + '<button type="button" class="btn btn-g btn-sm" data-ckdiff="' + hi + '">' + I('branch') + 'View diff</button>' : '') + '<span class="xs faint" style="white-space:nowrap">' + esc(U.user(x.by).name) + ' · ' + U.rel(x.at) + '</span></div>' +
            (both ? '<div class="ck-diff ck-in sm">' + dinline(ops) + '</div>' : x.before || x.after ? '<div class="ck-diff">' + (x.before ? '<div class="cmp-a sm">' + esc(x.before) + '</div>' : '') + (x.after ? '<div class="cmp-b sm">' + esc(x.after) + '</div>' : '') + '</div>' : '') + '</div>';
        }).join('') + '</div>';
      }
      /* before / after of one audit entry, side by side or inline */
      function diffDlg(x) {
        var ops = wdiff(x.before, x.after), mode = 'side';
        function body() {
          return '<div class="row" style="gap:10px;margin-bottom:12px"><div class="seg seg-sm" role="group" aria-label="Diff view"><button type="button" data-dfm="side" aria-pressed="' + (mode === 'side') + '">Side by side</button><button type="button" data-dfm="inline" aria-pressed="' + (mode === 'inline') + '">Inline</button></div><span class="grow"></span>' + dstat(ops) + '</div>' +
            (mode === 'side' ? '<div class="ck-dv"><div><div class="xs faint ck-dh">Before</div><div class="ck-dt cmp-a">' + dside(ops, '-') + '</div></div><div><div class="xs faint ck-dh">After</div><div class="ck-dt cmp-b">' + dside(ops, '+') + '</div></div></div>'
              : '<div class="ck-dt ck-in">' + dinline(ops) + '</div>') +
            '<div class="row xs faint" style="gap:14px;margin-top:10px"><span><del>Removed</del></span><span><ins>Added</ins></span></div>';
        }
        U.modal({ wide: true, title: 'Changes to ' + x.id, sub: esc(x.det) + ' · ' + esc(U.user(x.by).name) + ' · ' + window.UPF(x.at), body: '<div data-dfb>' + body() + '</div>',
          mount: function (sc) { sc.querySelector('[data-dfb]').addEventListener('click', function (e) { var b = e.target.closest('[data-dfm]'); if (b) { mode = b.getAttribute('data-dfm'); sc.querySelector('[data-dfb]').innerHTML = body(); } }); } });
      }
      window.CKDIFF = function (i) { if (HREG[i]) diffDlg(HREG[i]); };
      if (!window.CKDIFFON) { window.CKDIFFON = 1; document.addEventListener('click', function (e) { var b = e.target.closest('[data-ckdiff]'); if (b) window.CKDIFF(+b.getAttribute('data-ckdiff')); }); }
      function histDlg(d) {
        var list = aud(d);
        U.modal({ wide: true, title: 'Chunk change history', sub: esc(d.name) + ' · ' + list.length + ' change' + (list.length === 1 ? '' : 's'), body: '<label class="search" style="margin-bottom:12px"><span class="sr">Filter by chunk ID</span>' + I('search') + '<input class="inp" id="ckh-q" placeholder="Filter by chunk ID"></label><div data-ckh>' + histList(list, true) + '</div>',
          mount: function (sc) { sc.querySelector('#ckh-q').addEventListener('input', function (e) { var q = e.target.value.trim().toUpperCase(); sc.querySelector('[data-ckh]').innerHTML = histList(list.filter(function (x) { return !q || x.id.indexOf(q) !== -1; }), true); }); } });
      }
      /* draft changes of one document, one row per chunk: before | after, the first row open */
      function changesDlg(d) {
        var pre = d.name + ' · ', by = {}, rows = [];
        D.CLOG.filter(function (c) { return c.v === 'Unpublished' && (c.kb || 'credit') === k.id && (c.obj === 'Chunk' || c.obj === 'Parsed content') && (c.target || '').indexOf(pre) === 0; }).slice().reverse().forEach(function (c) {
          var id = c.target.slice(pre.length).split(' ')[0], sec = c.diff && c.diff.kind === 'text' ? c.diff.secs[0] : null, r = by[id];
          if (!r) { r = by[id] = { id: id, title: c.title || (sec ? sec[0] : c.target.slice(pre.length)), act: c.act, before: sec ? sec[1] : '', after: '', at: c.at, who: c.by, note: '' }; rows.push(r); }
          else if (r.act !== 'Added') r.act = c.act === 'Deleted' ? 'Deleted' : r.act === 'Reordered' ? c.act : r.act;
          if (c.act === 'Deleted') r.act = 'Deleted';
          if (sec) { r.after = sec[2]; if (sec[0].indexOf(id) === 0) r.title = sec[0]; }
          if (c.act === 'Reordered') r.note = c.target.slice(pre.length);
          r.at = c.at; r.who = c.by;
        });
        rows.reverse();
        var nv = (function (v) { var m = /v(\d+)(?:\.(\d+))?/.exec(v || 'v0'); return 'v' + m[1] + '.' + ((+m[2] || 0) + 1); })(k.ver);
        var BD = { Added: 'is-add', Deleted: 'is-del' }, LB = { Added: 'Added', Deleted: 'Deleted', Reordered: 'Reordered' };
        function pane(r, side) {
          var txt = side === 'b' ? r.before : r.after, ops = r.before && r.after ? U.wdiff(r.before, r.after) : null;
          var html = ops ? ops.filter(function (o) { return o[0] === '=' || o[0] === (side === 'b' ? '-' : '+'); }).map(function (o) { return o[0] === '=' ? esc(o[1]) : side === 'b' ? '<del>' + esc(o[1]) + '</del>' : '<ins>' + esc(o[1]) + '</ins>'; }).join('') : txt ? (side === 'b' ? '<del>' + esc(txt) + '</del>' : '<ins>' + esc(txt) + '</ins>') : '<span class="faint">' + (r.note ? esc(r.note) : side === 'b' ? 'Not in ' + k.ver : 'Removed in ' + nv) + '</span>';
          return '<div class="dch-p is-' + side + '"><div class="dch-ph">Version ' + (side === 'b' ? k.ver : nv) + '</div><div class="dch-pt">' + html + '</div></div>';
        }
        function row(r, i) {
          return '<div class="dch-it' + (i === 0 ? ' is-open' : '') + '"><button type="button" class="dch-h" data-dch aria-expanded="' + (i === 0) + '">' + I('chevd') + '<span class="ico-sq">' + I('file') + '</span><b class="grow trunc">' + esc(r.title) + '</b><span class="pbg-b ' + (BD[r.act] || '') + '">' + (LB[r.act] || 'Edited') + '</span><span class="xs faint dch-m">' + I('clock') + window.UPF(r.at) + ' · ' + esc(U.user(r.who).name) + '</span></button>' +
            '<div class="dch-b">' + pane(r, 'b') + '<span class="dch-ar">' + I('arrowr') + '</span>' + pane(r, 'a') + '</div></div>';
        }
        U.modal({ wide: true, title: 'Changes in draft', sub: esc(d.name), body: rows.length ?
          '<div class="dch"><div class="dch-top"><span class="dch-sum">' + I('file') + '<span>1 document changed · <b>' + rows.length + ' chunk' + (rows.length > 1 ? 's' : '') + ' changed</b></span></span><span class="dch-chip">Chunk · ' + rows.length + '</span></div>' + rows.map(row).join('') + '</div>' :
          '<p class="muted">This draft only changes document metadata. See the History tab of the document.</p>',
          buttons: [{ label: 'Close' }],
          mount: function (sc) { sc.addEventListener('click', function (e) { var b = e.target.closest('[data-dch]'); if (!b) return; var it = b.parentNode, op = !it.classList.contains('is-open'); it.classList.toggle('is-open', op); b.setAttribute('aria-expanded', op); }); } });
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
        if (id === 'cc-pq') { CPQ = e.target.value; if (CT === 'parsed') main.querySelector('[data-pbox]').innerHTML = pblocks(d, blocks(d)); else segs(d); }
        if (id === 'cc-cq') { CHQ = e.target.value; cards(d); }
        if (id === 'cc-pq' || id === 'cc-cq') { var n = document.getElementById(id); n.focus(); n.setSelectionRange(pos, pos); }
      });
      root.addEventListener('click', function (e) {
        var b, d = cur();
        if ((b = e.target.closest('[data-ccsw]'))) return docPop(b);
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
        if (e.target.closest('[data-ckhist]')) return histDlg(d);
        var all = chunksOf(d), byId = function (id) { return all.filter(function (x) { return x.id === id; })[0]; };
        if ((b = e.target.closest('[data-ckd]'))) return detailDlg(d, byId(b.getAttribute('data-ckd')));
        if ((b = e.target.closest('[data-cke]'))) return chunkDlg(d, byId(b.getAttribute('data-cke')));
        if ((b = e.target.closest('[data-ckx]'))) {
          var cid = b.getAttribute('data-ckx');
          U.confirm({ title: 'Delete ' + cid + '?', text: 'The chunk is removed from search when you publish this version. Its text stays in the parse result.', ok: 'Delete', danger: true, fn: function () { var dr = open(d), gone = dr.chunks.filter(function (x) { return x.id === cid; })[0]; audit(d, 'Deleted', cid, 'Chunk removed', gone ? gone.h + ' · ' + gone.t : '', ''); dr.chunks = dr.chunks.filter(function (x) { return x.id !== cid; }); if (CSEL === cid) CSEL = null; change(d, 'Deleted', 'Chunk', cid, cid + ' deleted,', gone ? { kind: 'text', secs: [[cid + ' · ' + gone.h, gone.t, '']] } : null); } });
          return;
        }
        if ((b = e.target.closest('[data-ps]'))) { pick(b.getAttribute('data-ps'), 'seg'); return; }
        if ((b = e.target.closest('[data-ck]'))) { pick(b.getAttribute('data-ck'), 'card'); return; }
        if (e.target.closest('[data-ccdis]')) {
          U.confirm({ title: 'Discard draft?', text: 'All unpublished changes to this document are discarded.', ok: 'Discard draft', danger: true, fn: function () { delete CDR[d.id]; d.draft = false; d.status = 'Published'; CSEL = null; d.cstage = ''; U.toast('Draft discarded'); APP.refreshChrome(); draw(); } });
          return;
        }
        if (e.target.closest('[data-cclex]')) { window.KCDOC(d.id, 'lex'); location.hash = 'kb-' + k.id + '-correction'; return; }
        if (e.target.closest('[data-cccancel]')) {
          U.confirm({ title: 'Cancel this result?', text: 'The chunks from this processing run are dropped and the document is not indexed. Reprocess the document to start again.', ok: 'Cancel result', danger: true, fn: function () { delete CDR[d.id]; d.status = 'Cancelled'; d.chunks = 0; d.cstage = ''; CSEL = null; U.toast('Result cancelled'); APP.refreshChrome(); draw(); } });
          return;
        }
        if (e.target.closest('[data-ccconf]')) {
          U.confirm({ title: 'Approve chunks?', text: 'The job continues with step 4 (indexing) and step 5 (lexical graph). You then review the lexical graph in Knowledge Correction.', ok: 'Approve and run', fn: function () {
            if (CDR[d.id]) { CPUB[d.id] = CDR[d.id].chunks; PPUB[d.id] = CDR[d.id].parse; delete CDR[d.id]; }
            d.status = 'Processing'; d.cstage = 'running'; d.chunks = chunksOf(d).length;
            var j = L.startJob(k, 'Index · ' + d.name, [d.name], 'Manual', 'index'); d.cjob = j.id;
            D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, kb: k.id, act: 'Approved', obj: 'Chunks', target: d.name + ' · ' + d.chunks + ' chunks', v: 'Unpublished' });
            U.toast('Chunks approved. Indexing and lexical graph started'); APP.refreshChrome(); draw(); } });
          return;
        }
        if (e.target.closest('[data-ccrun]')) {
          var n0 = CDR[d.id] ? CDR[d.id].log.length : 1;
          U.confirm({ title: 'Save and re-run?', text: 'Only steps 4–5 run again: changed chunks are re-indexed and the lexical graph of this document is rebuilt. You then review the graph. No new version is created.', ok: 'Save & re-run', fn: function () {
            var j = L.startJob(k, 'Re-run · ' + d.name + ' · ' + n0 + ' change' + (n0 > 1 ? 's' : ''), [d.name], 'Manual', 'index', { edit: true }); d.cstage = 'running'; d.cjob = j.id;
            U.toast('Re-run started'); APP.refreshChrome(); draw(); } });
          return;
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
        audit(d, 'Reordered', from, 'Moved ' + (ids.indexOf(from) < ids.indexOf(to) ? 'after ' : 'before ') + to, '', '');
        CSEL = from; change(d, 'Reordered', 'Chunk', from + ' moved ' + (ids.indexOf(from) < ids.indexOf(to) ? 'after ' : 'before ') + to, 'New chunk order');
      });
    } };
  }

  /* =================== Quality › AI Issues: filter toolbar and table like Sources; an issue opens in a drawer =================== */
  var SEV = '', ITYPE = '', IQ = '', ISTAT = 'open', SEVN = { high: 'High', medium: 'Medium', low: 'Low' }, SEVO = { high: 0, medium: 1, low: 2 };
  window.ISSEV = function (s) { SEV = s; ITYPE = ''; IQ = ''; ISTAT = 'open'; };
  function issues(r) {
    var k = r.kb, edit = L.canEdit(k), types = {};
    D.ISSUES.forEach(function (x) { types[x.type] = 1; });
    var h = L.head('AI Issues', 'Problems ECP found in documents and extracted knowledge. Open an issue to see what is wrong and how to fix it.') +
      '<div class="toolbar sfl"><label class="search"><span class="sr">Search issues</span>' + I('search') + '<input class="inp" id="is-q" placeholder="Search issues" value="' + esc(IQ) + '"></label>' +
      '<select class="sel" id="is-s" aria-label="Severity"><option value="">All severities</option>' + opts([['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], SEV) + '</select>' +
      '<select class="sel" id="is-t" aria-label="Issue type"><option value="">All issue types</option>' + opts(Object.keys(types), ITYPE) + '</select>' +
      '<select class="sel" id="is-st" aria-label="Status">' + opts([['open', 'Open'], ['done', 'Resolved'], ['all', 'All statuses']], ISTAT) + '</select>' +
      '<button type="button" class="btn btn-g btn-sm" data-isclr>Clear filters</button><span class="grow"></span><span class="muted sm" data-isn></span></div><div class="panel" data-ib></div>';
    return { html: h, mount: function (root) {
      var box = root.querySelector('[data-ib]');
      function filtered() {
        var q = norm(IQ.trim());
        return D.ISSUES.filter(function (x) { return (ISTAT === 'all' || (ISTAT === 'done') === !!x.done) && (!SEV || x.sev === SEV) && (!ITYPE || x.type === ITYPE) && (!q || norm(x.id + ' ' + x.t + ' ' + L.docName(x.doc)).indexOf(q) !== -1); })
          .sort(function (a, b) { return SEVO[a.sev] - SEVO[b.sev]; });
      }
      function draw() {
        var list = filtered(), any = IQ || SEV || ITYPE || ISTAT !== 'open';
        root.querySelector('[data-isn]').textContent = list.length + ' issue' + (list.length === 1 ? '' : 's');
        root.querySelector('[data-isclr]').hidden = !any;
        box.innerHTML = list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ID</th><th>Issue</th><th>Severity</th><th>Type</th><th>Document</th><th>Status</th></tr></thead><tbody>' + list.map(function (x) {
          return '<tr class="click" data-is="' + x.id + '"><td class="mono faint" style="white-space:nowrap">' + x.id + '</td><td class="ttl" style="min-width:260px">' + esc(x.t) + '</td><td><span class="sev ' + x.sev + '">' + SEVN[x.sev] + '</span></td><td class="sm" style="white-space:nowrap">' + esc(x.type) + '</td><td class="sm muted" style="min-width:180px">' + esc(L.docName(x.doc)) + '</td><td>' + (x.done ? '<span class="pill ok">' + esc(x.done) + '</span>' : '<span class="pill">Open</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty"><span class="ico-sq ok">' + I('check') + '</span><b>No issues match</b><span class="sm">' + (any ? 'Change the filters to see more issues.' : 'Nothing to review.') + '</span>' + (any ? '<button type="button" class="btn btn-sm" data-isclr style="margin-top:6px">Clear filters</button>' : '') + '</div>';
      }
      draw();
      root.querySelector('#is-q').addEventListener('input', function (e) { IQ = e.target.value; draw(); });
      [['#is-s', function (v) { SEV = v; }], ['#is-t', function (v) { ITYPE = v; }], ['#is-st', function (v) { ISTAT = v; }]].forEach(function (x) { root.querySelector(x[0]).onchange = function (e) { x[1](e.target.value); draw(); }; });
      root.addEventListener('click', function (e) {
        var b;
        if (e.target.closest('[data-isclr]')) { IQ = SEV = ITYPE = ''; ISTAT = 'open'; APP.rerender(); return; }
        if ((b = e.target.closest('[data-is]'))) isDlg(b.getAttribute('data-is'), k, edit);
      });
    } };
  }
  function isDlg(id, k, edit) {
    var s = D.ISSUES.filter(function (x) { return x.id === id; })[0], ch = s.ch && D.CHUNKS.filter(function (x) { return x.id === s.ch; })[0], open = edit && !s.done;
    U.modal({ drawer: true, title: s.t, sub: '<span class="sev ' + s.sev + '">' + SEVN[s.sev] + '</span> <span class="xs faint">· ' + esc(s.type) + ' · ' + s.id + '</span>', body: '<div class="form">' +
      '<section class="kc-is"><h3 class="kcf-gt">Where</h3><dl class="kc-attrs ds-dl"><dt>Document</dt><dd><a class="lnk" href="#kb-' + k.id + '-doc-' + s.doc + '">' + esc(L.docName(s.doc)) + '</a></dd>' + (s.ch ? '<dt>Chunk</dt><dd class="mono sm">' + s.ch + '</dd>' : '') + '<dt>Status</dt><dd>' + (s.done ? '<span class="pill ok">Resolved · ' + esc(s.done) + '</span>' : 'Open') + '</dd></dl>' +
      (ch ? '<blockquote style="margin:10px 0 0;padding:10px 12px;background:var(--sunken);border-radius:8px" class="sm">' + esc(ch.t) + '</blockquote>' : '') + '</section>' +
      '<section class="kc-is"><h3 class="kcf-gt">What is wrong</h3><p class="sm">' + esc(s.d) + '</p></section>' +
      '<section class="kc-is"><h3 class="kcf-gt">Suggested fix</h3><p class="sm">' + esc(s.fix) + '</p>' + (edit ? '<a class="btn btn-sm" style="margin-top:10px" href="#kb-' + k.id + '-correction" data-toinst>' + I('edit') + 'Edit in Knowledge Correction</a>' : '') + '</section>' +
      (open ? '<section class="kc-is"><h3 class="kcf-gt">Resolve</h3><div class="form"><label class="fld">Resolution<select class="sel" id="rs-a"><option>Fixed</option><option>Not an issue</option><option>Will fix later</option></select></label><label class="fld">Note<span class="hint">Optional, visible in the change log</span><textarea class="ta" id="rs-n"></textarea></label></div></section>' : '') + '</div>',
      buttons: open ? [{ label: 'Close' }, { label: 'Resolve', cls: 'btn-p', fn: function (sc) { s.done = sc.querySelector('#rs-a').value; log('Resolved', 'AI Issue', s.id + ' · ' + s.t); U.toast(s.id + ' resolved'); APP.rerender(); } }] : [{ label: 'Close' }],
      mount: function (sc) {
        sc.addEventListener('click', function (e) {
          var a = e.target.closest('.modal-b a[href^="#"]'); if (!a) return;
          if (a.hasAttribute('data-toinst')) { if (s.node) window.KCNODE(s.node); else window.KCMODE = 'inst'; }
          sc.remove();
        });
      } });
  }

  /* =================== Explorer (API Playground with the published graph focused on the result) =================== */
  var PGF = { ctx: true, off: {} };
  /* expanded graph of a result: layer, document, surrounding hops, hidden node types, selected node or relationship */
  var BG = { layer: 'sem', doc: '', hops: 1, off: {}, sel: null };
  var API = 'generate', PQ = {}, PK = 5, PHOP = 2, PGRAPH = true, PRES = {}, PTAB = 'response';
  /* run history: every Explorer run of the signed-in user on a KB is kept (newest first) and can be reopened without calling the API again */
  var PHIS = [], PHQ = '', PHSEQ = 0, PINIT = {};
  function hisAdd(k, api, q, topk, ver, res, at) {
    var ms = (res.steps || []).reduce(function (a, s) { return a + s[2]; }, 0), n = res.empty ? 0 : (res.chunks || res.rels || res.cites || []).length;
    var h = { id: 'RN-' + String(++PHSEQ).padStart(3, '0'), kb: k.id, api: api, q: q, k: topk, ver: ver, at: at || D.NOW.toISOString(), st: res.empty ? 'empty' : 'ok', n: n, ms: ms, res: res };
    PHIS.unshift(h); return h;
  }
  function hisOf(k) { return PHIS.filter(function (h) { return h.kb === k.id; }); }
  /* sample history for the mockup: two runs on the version in use, one on the previous version */
  function hisSeed(k) {
    if (PHIS.some(function (h) { return h.kb === k.id; })) return;
    var pv = 'v' + Math.max(0.1, parseFloat(String(k.ver).slice(1)) - 0.1).toFixed(1);
    [['hybrid', 'hạn mức tín dụng SME', 3, pv, 2880], ['hybrid', 'thẩm quyền phê duyệt khoản vay', 5, k.ver, 1440], ['hybrid', 'hồ sơ vay vốn lưu động', 5, k.ver, 95]].forEach(function (x) {
      var keep = PK; PK = x[2]; var r = run(x[0], x[1]); PK = keep; hisAdd(k, x[0], x[1], x[2], x[3], r, D.ago(x[4]));
    });
  }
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
      '<div data-pgx style="display:flex;flex-direction:column;gap:16px;min-width:0"></div>';
    return { html: h, mount: function (root) {
      var box = root.querySelector("[data-pgx]");
      function draw() {
        var a = D.APIS[API], q = PQ[API] != null ? PQ[API] : a.ph, res = PRES[API];
        var params = API === 'generate' ? '<label class="fld" style="flex-direction:row;align-items:center;gap:8px">Top K<select class="sel sel-sm" id="pp-k">' + opts(['3', '5', '8'], String(PK)) + '</select></label><span class="row sm" style="gap:8px">Use Knowledge Graph<button type="button" class="switch" role="switch" id="pp-g" aria-checked="' + PGRAPH + '" aria-label="Use Knowledge Graph context"></button></span>' :
          API === 'hybrid' ? '<label class="fld" style="flex-direction:row;align-items:center;gap:8px">Top K<select class="sel sel-sm" id="pp-k">' + opts(['3', '5', '8'], String(PK)) + '</select></label>' :
          API === 'explore' ? '<label class="fld" style="flex-direction:row;align-items:center;gap:8px">Depth<select class="sel sel-sm" id="pp-h">' + opts([['1', '1 hop'], ['2', '2 hops']], String(PHOP)) + '</select></label>' : '';
        box.innerHTML = '<section class="panel"><div class="panel-h" style="flex-wrap:wrap;row-gap:8px"><label class="pg-api"><span class="sr">API</span><select class="sel" id="pp-api" aria-label="API">' + Object.keys(groups).map(function (g) { return '<optgroup label="' + esc(g) + '">' + groups[g].map(function (id) { return '<option value="' + id + '"' + (id === API ? ' selected' : '') + '>' + esc(D.APIS[id].n) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select></label><span class="grow mono faint trunc" style="min-width:0">' + a.path.replace('{kb}', k.id) + '</span><button type="button" class="btn btn-sm" data-curl>' + I('copy') + 'Copy cURL</button><button type="button" class="btn btn-sm" data-phis aria-haspopup="dialog">' + I('clock') + 'History <span class="cnt-chip">' + hisOf(k).length + '</span></button></div><div class="panel-b form"><p class="sm muted">' + a.d + '</p>' +
          '<label class="fld">' + (API === 'generate' || API === 'hybrid' ? 'Question or keywords' : 'Concept') + '<' + (API === 'generate' ? 'textarea class="ta" style="min-height:60px"' : 'input class="inp"') + ' id="pp-q" placeholder="' + esc(a.ph) + '"' + (API === 'generate' ? '>' + esc(q) + '</textarea>' : ' value="' + esc(q) + '">') + '</label>' +
          '<div class="row wrap" style="gap:16px">' + params + '<span class="grow"></span><button type="button" class="btn btn-p" data-run>' + I('play') + 'Run</button></div></div></section>' + (res && res.his && res.his.ver !== k.ver ? '<div class="note info sm rh-old">' + I('alert') + '<span class="grow">This result ran on version ' + res.his.ver + '. The Knowledge Base now uses ' + k.ver + '.</span><button type="button" class="btn btn-sm" data-phre="' + res.his.id + '">' + I('refresh') + 'Run again</button></div>' : '') + (res ? result(res, k) : '<div class="panel empty sm"><b>Run the API to see its response</b><span>Processing steps, citations and the raw request and response appear here.</span></div>');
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
          '<div class="seg seg-sm" role="group" aria-label="Nodes shown"><button type="button" data-pgf="0" aria-pressed="' + !PGF.ctx + '">Result only</button><button type="button" data-pgf="1" aria-pressed="' + PGF.ctx + '">With context</button></div><button type="button" class="btn btn-g btn-i btn-sm" data-pgexp aria-label="Expand graph" title="Expand">' + I('ext') + '</button></div>';
        var chips = '<div class="pg-leg"><span class="xs faint">Entity types</span>' + Object.keys(D.TYPES).filter(function (t) { return cnt[t]; }).map(function (t) { return '<button type="button" class="gchip" data-pgt="' + t + '" aria-pressed="' + !PGF.off[t] + '" title="' + (PGF.off[t] ? 'Show ' : 'Hide ') + esc(D.TYPES[t].label) + '"><span class="tdot ' + D.TYPES[t].k + '"></span>' + esc(D.TYPES[t].label) + '<span class="xs faint">' + cnt[t] + '</span></button>'; }).join('') +
          '</div><div class="pg-leg2 xs muted"><span><i class="lg-hit"></i>Used by the result</span>' + (PGF.ctx ? '<span><i class="lg-ctx"></i>Connected context</span>' : '') + '<span><i class="lg-edge"></i>Relationship</span></div>';
        if (!ns0.length) return '<section class="panel pg-graph" data-pgg>' + hd + '<div class="panel-b"><div class="empty sm"><b>All entity types are hidden</b><button type="button" class="btn btn-sm" data-pgall>Show all types</button></div>' + chips + '</div></section>';
        var S = 0.6, xs = ns0.map(function (n) { return n.x * S; }), ys = ns0.map(function (n) { return n.y * S; });
        var x0 = Math.min.apply(null, xs) - 90, y0 = Math.min.apply(null, ys) - 30;
        var w = Math.max(380, Math.max.apply(null, xs) - x0 + 90), hh = Math.max(260, Math.max.apply(null, ys) - y0 + 50);
        var ns = ns0.map(function (n) { return { id: n.id, n: n.n, k: D.TYPES[n.type].k + (f[n.id] ? ' is-hit' : ' is-ctx'), x: n.x * S - x0, y: n.y * S - y0, r: f[n.id] ? 11 : 8 }; });
        var es = D.EDGES.filter(function (e) { return ids.indexOf(e.s) !== -1 && ids.indexOf(e.o) !== -1 && (f[e.s] || f[e.o]); }).map(function (e) { return { id: e.id, s: e.s, o: e.o, r: f[e.s] && f[e.o] ? e.r : '' }; });
        var g = U.graph({ nodes: ns, edges: es, w: w, h: hh });
        return '<section class="panel pg-graph" data-pgg>' + hd + '<div class="panel-b">' + g.html + '<p class="xs faint" style="margin-top:6px">Click a node or relationship, or expand, to see details and more filters.</p>' + chips + '</div></section>';
      }
      /* expanded graph: focused on the nodes the result used, with surrounding nodes, filters, colour legend and a detail panel */
      function pgBig(res, sel0) {
        BG.sel = sel0 || null; BG.doc = '';
        var cited = {}; (res.cites || []).forEach(function (c) { if (c.c) cited[c.c.id] = 1; }); (res.rels || []).forEach(function (e) { cited[e.ch] = 1; }); if (res.node) cited[res.node.ch] = 1;
        function lay() { return BG.layer === 'lex' ? { nodes: D.LNODES, edges: D.LEDGES, types: D.LTYPES } : { nodes: D.NODES, edges: D.EDGES, types: D.TYPES }; }
        function nOf(L, id) { return L.nodes.filter(function (n) { return n.id === id; })[0]; }
        function focus(L) {
          var f = {};
          if (BG.layer === 'lex') L.nodes.forEach(function (n) { if (n.ch && cited[n.ch] && (n.type === 'Chunk' || n.type === 'Section')) f[n.id] = 1; });
          else if (res.rels) res.rels.forEach(function (e) { f[e.s] = f[e.o] = 1; });
          else if (res.node) f[res.node.id] = 1;
          else (res.cites || []).forEach(function (c) { D.NODES.forEach(function (n) { if (c.c && n.ch === c.c.id) f[n.id] = 1; }); });
          return f;
        }
        function view() {
          var L = lay(), f = focus(L), lv = {};
          Object.keys(f).forEach(function (id) { lv[id] = 0; });
          for (var h = 1; h <= BG.hops; h++) L.edges.forEach(function (e) { if (lv[e.s] === h - 1 && lv[e.o] == null) lv[e.o] = h; if (lv[e.o] === h - 1 && lv[e.s] == null) lv[e.s] = h; });
          var base = Object.keys(lv).map(function (id) { return nOf(L, id); }).filter(function (n) { return n && (!BG.doc || n.doc === BG.doc); });
          var cnt = {}; base.forEach(function (n) { cnt[n.type] = (cnt[n.type] || 0) + 1; });
          var ns = base.filter(function (n) { return !BG.off[n.type]; });
          return { L: L, f: f, lv: lv, base: base, ns: ns, cnt: cnt };
        }
        function graphHtml(v) {
          if (!v.ns.length) return { html: '<div class="empty sm" style="min-height:320px"><b>No nodes match these filters</b><button type="button" class="btn btn-sm" data-pxreset>Reset filters</button></div>' };
          var xs = v.ns.map(function (n) { return n.x; }), ys = v.ns.map(function (n) { return n.y; }), x0 = Math.min.apply(null, xs) - 110, y0 = Math.min.apply(null, ys) - 40;
          var w = Math.max(520, Math.max.apply(null, xs) - x0 + 110), hh = Math.max(340, Math.max.apply(null, ys) - y0 + 60), ids = {};
          v.ns.forEach(function (n) { ids[n.id] = 1; });
          var nodes = v.ns.map(function (n) { return { id: n.id, n: n.n, k: v.L.types[n.type].k + (v.lv[n.id] === 0 ? ' is-hit' : ' is-ctx'), x: n.x - x0, y: n.y - y0, r: v.lv[n.id] === 0 ? 12 : 9 }; });
          var sel = BG.sel, edges = v.L.edges.filter(function (e) { return ids[e.s] && ids[e.o]; }).map(function (e) { return { id: e.id, s: e.s, o: e.o, r: v.lv[e.s] === 0 || v.lv[e.o] === 0 || (sel && (sel.id === e.id || sel.id === e.s || sel.id === e.o)) ? e.r : '' }; });
          return U.graph({ nodes: nodes, edges: edges, w: w, h: hh, sel: sel, onSelect: function (t, id) { BG.sel = { t: t, id: id }; draw(); } });
        }
        function detail(v) {
          var S = BG.sel, L = v.L;
          if (!S) return '<div class="empty sm" style="padding:24px 8px"><b>Nothing selected</b><span>Click a node or relationship to see its details.</span></div>';
          var used = function (id) { return v.lv[id] === 0; }, row = function (dt, dd) { return '<dt>' + dt + '</dt><dd>' + dd + '</dd>'; }, doc = function (id) { return id ? '<a class="link" href="#kb-' + k.id + '-doc-' + id + '">' + esc(L2docName(id)) + '</a>' : '<span class="faint">—</span>'; };
          if (S.t === 'n') {
            var n = nOf(L, S.id); if (!n) return '';
            var es = L.edges.filter(function (e) { return e.s === n.id || e.o === n.id; }), props = BG.layer === 'lex' ? n.a || {} : null, tp = BG.layer === 'sem' ? D.ONT.ents.filter(function (t) { return t.n === L.types[n.type].label; })[0] : null;
            return '<div class="pgx-dh"><span class="tdot ' + L.types[n.type].k + '"></span><div class="grow" style="min-width:0"><div class="xs faint">' + esc(L.types[n.type].label) + ' · ' + (BG.layer === 'lex' ? 'Lexical' : 'Semantic') + ' layer</div><b>' + esc(n.n) + '</b></div><button type="button" class="btn btn-g btn-i btn-sm" data-pxclr aria-label="Clear selection">' + I('x') + '</button></div>' +
              '<dl class="kc-attrs">' + row('ID', '<span class="mono">' + n.id + '</span>') + row('Document', doc(n.doc)) + row('Chunk', n.ch ? '<span class="mono">' + esc(n.ch) + '</span>' : '<span class="faint">—</span>') + row('In this answer', used(n.id) ? '<span class="pill acc">Used</span>' : v.lv[n.id] != null ? v.lv[n.id] + ' hop' + (v.lv[n.id] > 1 ? 's' : '') + ' away' : '—') + '</dl>' +
              (props && Object.keys(props).length ? '<h3 class="kcf-gt">Attributes</h3><dl class="kc-attrs">' + Object.keys(props).map(function (a) { return row(esc(a), props[a] ? esc(props[a]) : '<span class="faint">—</span>'); }).join('') + '</dl>' : '') +
              (tp && tp.props && tp.props.length ? '<h3 class="kcf-gt">Attributes</h3><p class="sm">' + tp.props.map(function (p) { return esc(p[0]); }).join(', ') + '</p>' : '') +
              '<h3 class="kcf-gt">Relationships · ' + es.length + '</h3><div class="pgx-rels">' + es.map(function (e) { var o = nOf(L, e.s === n.id ? e.o : e.s); return o ? '<button type="button" class="lnk-row sm" data-pxe="' + e.id + '">' + (e.s === n.id ? '→ <span class="pill acc">' + esc(e.r) + '</span> ' + esc(o.n) : '← ' + esc(o.n) + ' <span class="pill acc">' + esc(e.r) + '</span>') + '</button>' : ''; }).join('') + '</div>';
          }
          var e = L.edges.filter(function (x) { return x.id === S.id; })[0]; if (!e) return '';
          var a = nOf(L, e.s), b = nOf(L, e.o), c = D.CHUNKS.filter(function (x) { return x.id === e.ch; })[0];
          return '<div class="pgx-dh"><span class="pill acc">' + esc(e.r) + '</span><div class="grow" style="min-width:0"><div class="xs faint">Relationship · ' + (BG.layer === 'lex' ? 'Lexical' : 'Semantic') + ' layer</div><b class="sm">' + esc(a.n) + ' → ' + esc(b.n) + '</b></div><button type="button" class="btn btn-g btn-i btn-sm" data-pxclr aria-label="Clear selection">' + I('x') + '</button></div>' +
            '<dl class="kc-attrs">' + row('Subject', '<button type="button" class="lnk" data-pxn="' + a.id + '">' + esc(a.n) + '</button>') + row('Relationship', esc(e.r)) + row('Object', '<button type="button" class="lnk" data-pxn="' + b.id + '">' + esc(b.n) + '</button>') + (e.conf != null ? row('Confidence', U.pct(e.conf)) : '') + row('Document', doc(e.doc)) + row('In this answer', used(e.s) && used(e.o) ? '<span class="pill acc">Used</span>' : 'Surrounding node') + '</dl>' +
            (c ? '<h3 class="kcf-gt">Evidence · <span class="mono">' + c.id + '</span></h3><blockquote class="pgx-q sm">' + esc(c.t) + '</blockquote>' : '');
        }
        var box;
        function draw() {
          var v = view(), L = v.L, docs = {}; (BG.layer === 'lex' ? D.LNODES : D.NODES).forEach(function (n) { if (n.doc) docs[n.doc] = 1; });
          var g = graphHtml(v), tb = '<div class="pgx-tb"><label class="fld fl-in"><span>Layer</span><select class="sel sel-sm" id="px-l">' + opts([['sem', 'Semantic'], ['lex', 'Lexical']], BG.layer) + '</select></label>' +
            '<label class="fld fl-in"><span>Document</span><select class="sel sel-sm" id="px-d"><option value="">All documents</option>' + Object.keys(docs).sort().map(function (d) { return '<option value="' + d + '"' + (BG.doc === d ? ' selected' : '') + '>' + esc(L2docName(d)) + '</option>'; }).join('') + '</select></label>' +
            '<label class="fld fl-in"><span>Around the answer</span><select class="sel sel-sm" id="px-h">' + opts([['0', 'Used nodes only'], ['1', '+ 1 hop'], ['2', '+ 2 hops']], String(BG.hops)) + '</select></label>' +
            '<label class="fld fl-in"><span>Instance</span><select class="sel sel-sm" id="px-i"><option value="">Find an instance…</option>' + v.ns.slice().sort(function (a, b) { return a.n.localeCompare(b.n); }).map(function (n) { return '<option value="' + n.id + '"' + (BG.sel && BG.sel.t === 'n' && BG.sel.id === n.id ? ' selected' : '') + '>' + esc(n.n) + '</option>'; }).join('') + '</select></label>' +
            '<span class="grow"></span><span class="xs faint">' + v.ns.length + ' nodes · Used: ' + Object.keys(v.f).length + '</span></div>';
          var leg = '<div class="pg-leg"><span class="xs faint">Node types</span>' + Object.keys(L.types).filter(function (t) { return v.cnt[t]; }).map(function (t) { return '<button type="button" class="gchip" data-pxt="' + t + '" aria-pressed="' + !BG.off[t] + '" title="' + (BG.off[t] ? 'Show ' : 'Hide ') + esc(L.types[t].label) + '"><span class="tdot ' + L.types[t].k + '"></span>' + esc(L.types[t].label) + '<span class="xs faint">' + v.cnt[t] + '</span></button>'; }).join('') +
            '</div><div class="pg-leg2 xs muted"><span><i class="lg-hit"></i>Used by the answer</span><span><i class="lg-ctx"></i>Surrounding node</span><span><i class="lg-edge"></i>Relationship</span></div>';
          box.innerHTML = tb + '<div class="pgx-main"><div class="pgx-g">' + g.html + leg + '</div><aside class="pgx-det">' + detail(v) + '</aside></div>';
          if (g.mount) g.mount(box);
        }
        U.modal({ wide: true, title: 'Published graph · ' + D.APIS[res.api].n, sub: k.ver + ' · focused on the nodes this ' + (res.answer ? 'answer' : 'result') + ' used', body: '<div class="pgx" data-pgx2></div>', mount: function (sc) {
          box = sc.querySelector('[data-pgx2]'); draw();
          box.addEventListener('change', function (e) {
            var t = e.target;
            if (t.id === 'px-l') { BG.layer = t.value; BG.off = {}; BG.doc = ''; BG.sel = null; }
            else if (t.id === 'px-d') BG.doc = t.value;
            else if (t.id === 'px-h') BG.hops = +t.value;
            else if (t.id === 'px-i') BG.sel = t.value ? { t: 'n', id: t.value } : null;
            else return;
            draw();
          });
          box.addEventListener('click', function (e) {
            var b;
            if ((b = e.target.closest('[data-pxt]'))) { var t = b.getAttribute('data-pxt'); BG.off[t] = !BG.off[t]; draw(); return; }
            if (e.target.closest('[data-pxreset]')) { BG.off = {}; BG.doc = ''; BG.hops = 1; draw(); return; }
            if (e.target.closest('[data-pxclr]')) { BG.sel = null; draw(); return; }
            if ((b = e.target.closest('[data-pxe]'))) { BG.sel = { t: 'e', id: b.getAttribute('data-pxe') }; draw(); return; }
            if ((b = e.target.closest('[data-pxn]'))) { BG.sel = { t: 'n', id: b.getAttribute('data-pxn') }; draw(); }
          });
        } });
      }
      /* open a saved run: fill the input and show the stored result, no API call */
      function hisShow(h) { API = h.api; PQ[API] = h.q; PK = h.k; PRES[API] = Object.assign({}, h.res, { his: h }); PTAB = 'response'; draw(); }
      /* deleting a run keeps the result on screen but drops its link to the saved run */
      function hisDel(ids) { PHIS = PHIS.filter(function (x) { return ids.indexOf(x.id) === -1; }); Object.keys(PRES).forEach(function (a) { if (PRES[a] && PRES[a].his && ids.indexOf(PRES[a].his.id) !== -1) delete PRES[a].his; }); }
      function hisRerun(h) { hisShow(h); PRES[API] = null; draw(); box.querySelector('[data-run]').click(); }
      function hisOpen() {
        U.modal({ drawer: true, title: 'Run history', sub: 'Your runs on this Knowledge Base, newest first. Open a run to see its saved result.', body: '<div class="rh"><label class="search"><span class="sr">Search runs</span>' + I('search') + '<input class="inp" id="rh-q" placeholder="Search questions" value="' + esc(PHQ) + '"></label><div data-rhl></div></div>', buttons: [{ label: 'Close' }], mount: function (sc, close) {
          var list = sc.querySelector('[data-rhl]');
          function paint() {
            var all = hisOf(k), xs = all.filter(function (h) { return !PHQ || norm(h.q).indexOf(norm(PHQ)) !== -1; });
            if (!all.length) { list.innerHTML = '<div class="empty sm"><b>No runs yet</b><span>Your API runs on this Knowledge Base appear here.</span></div>'; return; }
            if (!xs.length) { list.innerHTML = '<div class="empty sm"><b>No runs match</b></div>'; return; }
            list.innerHTML = '<div class="row rh-n"><span class="xs faint grow">Runs: ' + xs.length + '</span><button type="button" class="btn btn-g btn-sm btn-d" data-rhall>' + I('trash') + 'Delete all</button></div>' + xs.map(function (h) {
              var stl = h.st === 'ok' ? '<span class="st ok">With results</span>' : h.st === 'err' ? '<span class="st err">Failed</span>' : '<span class="st">No results</span>';
              return '<div class="rh-row"><button type="button" class="rh-open" data-rho="' + h.id + '"><span class="rh-q">' + esc(h.q) + '</span><span class="xs faint">' + esc(D.APIS[h.api].n) + ' · Top K ' + h.k + ' · ' + h.ver + (h.ver !== k.ver ? ' (older version)' : '') + ' · Passages: ' + h.n + ' · ' + h.ms + ' ms</span><span class="row xs faint" style="gap:10px">' + U.dtime(h.at) + stl + '</span></button><button type="button" class="btn btn-g btn-i btn-sm" data-rhr="' + h.id + '" title="Run again" aria-label="Run again">' + I('refresh') + '</button><button type="button" class="btn btn-g btn-i btn-sm" data-rhd="' + h.id + '" title="Delete run" aria-label="Delete run">' + I('trash') + '</button></div>';
            }).join('');
          }
          paint();
          sc.querySelector('#rh-q').addEventListener('input', function (e) { PHQ = e.target.value; paint(); });
          list.addEventListener('click', function (e) {
            var b, h;
            if ((b = e.target.closest('[data-rhr]'))) { h = PHIS.filter(function (x) { return x.id === b.getAttribute('data-rhr'); })[0]; close(); hisRerun(h); return; }
            if ((b = e.target.closest('[data-rhd]'))) { h = PHIS.filter(function (x) { return x.id === b.getAttribute('data-rhd'); })[0];
              U.confirm({ title: 'Delete this run?', text: '“' + esc(h.q) + '” and its saved result are removed from your run history. This cannot be undone.', ok: 'Delete', danger: true, fn: function () { hisDel([h.id]); U.toast('Run deleted'); paint(); draw(); } }); return; }
            if (e.target.closest('[data-rhall]')) {
              U.confirm({ title: 'Delete all runs?', text: 'All ' + hisOf(k).length + ' runs and their saved results on this Knowledge Base are removed from your run history. This cannot be undone.', ok: 'Delete all', danger: true, fn: function () { var n = hisOf(k).length; hisDel(hisOf(k).map(function (x) { return x.id; })); PHQ = ''; sc.querySelector('#rh-q').value = ''; U.toast(n + ' runs deleted'); paint(); draw(); } }); return; }
            if ((b = e.target.closest('[data-rho]'))) { h = PHIS.filter(function (x) { return x.id === b.getAttribute('data-rho'); })[0]; close(); hisShow(h); }
          });
        } });
      }
      /* the first time Explorer opens for a KB it shows the latest saved run */
      hisSeed(k);
      if (!PINIT[k.id]) { PINIT[k.id] = 1; var last = hisOf(k)[0]; if (last) { API = last.api; PQ[API] = last.q; PK = last.k; PRES[API] = Object.assign({}, last.res, { his: last }); } }
      draw();
      function regraph() { var el = root.querySelector('[data-pgg]'); if (el && PRES[API]) el.outerHTML = focusGraph(PRES[API]); }
      root.addEventListener('click', function (e) {
        var b;
        if (e.target.closest('[data-pgexp]') && PRES[API]) { BG.layer = 'sem'; return pgBig(PRES[API]); }
        if ((b = e.target.closest('[data-pgg] [data-gn], [data-pgg] [data-ge]')) && PRES[API]) { BG.layer = 'sem'; return pgBig(PRES[API], b.hasAttribute('data-gn') ? { t: 'n', id: b.getAttribute('data-gn') } : { t: 'e', id: b.getAttribute('data-ge') }); }
        if ((b = e.target.closest('[data-pgf]'))) { PGF.ctx = b.getAttribute('data-pgf') === '1'; regraph(); return; }
        if ((b = e.target.closest('[data-pgt]'))) { var t = b.getAttribute('data-pgt'); PGF.off[t] = !PGF.off[t]; regraph(); return; }
        if (e.target.closest('[data-pgall]')) { PGF.off = {}; regraph(); return; }
        if ((b = e.target.closest('[data-tocrit]'))) { RAPI = b.getAttribute('data-tocrit'); return; }
        if ((b = e.target.closest('[data-pt]'))) { PTAB = b.getAttribute('data-pt'); var qv = box.querySelector('#pp-q').value; draw(); box.querySelector('#pp-q').value = qv; return; }
        if (e.target.closest('#pp-g')) { PGRAPH = !PGRAPH; e.target.closest('#pp-g').setAttribute('aria-checked', PGRAPH); return; }
        if (e.target.closest('[data-run]')) { var q = box.querySelector('#pp-q').value.trim(); PQ[API] = q; var rb = e.target.closest('[data-run]'); rb.disabled = true; rb.innerHTML = I('refresh') + 'Running…'; setTimeout(function () { PRES[API] = run(API, q); hisAdd(k, API, q, PK, k.ver, PRES[API]); PTAB = 'response'; draw(); }, 450); return; }
        if (e.target.closest('[data-phis]')) return hisOpen();
        if ((b = e.target.closest('[data-phre]'))) { var h0 = PHIS.filter(function (x) { return x.id === b.getAttribute('data-phre'); })[0]; if (h0) hisRerun(h0); return; }
        if (e.target.closest('[data-curl]')) { var q2 = box.querySelector('#pp-q').value.trim(), a = D.APIS[API]; COPY('curl -X ' + a.path.split(' ')[0] + ' "https://ecp.msb.com.vn/api' + a.path.split(' ')[1].replace('{kb}', k.id) + '" \\\n  -H "Authorization: Bearer $ECP_TOKEN" -H "Content-Type: application/json" \\\n  -d \'' + JSON.stringify(payload(k, API, q2)) + '\'', 'cURL copied'); }
      });
      root.addEventListener('change', function (e) { if (e.target.id === 'pp-api') { var qi = box.querySelector('#pp-q'); if (qi) PQ[API] = qi.value; API = e.target.value; PTAB = 'response'; draw(); return; } if (e.target.id === 'pp-k') PK = +e.target.value; if (e.target.id === 'pp-h') PHOP = +e.target.value; });
      root.addEventListener('keydown', function (e) { if (e.target.id === 'pp-q' && e.key === 'Enter' && (e.ctrlKey || e.metaKey || e.target.tagName === 'INPUT')) { e.preventDefault(); box.querySelector('[data-run]').click(); } });
    } };
  }

  /* the response the API returned for a test case in an evaluation run (replayed on the published version for the mockup) */
  function runAnswer(q, rn) {
    var r = run(q.api, q.q), b;
    if (r.empty) b = '<p class="sm muted">' + esc(r.empty) + '</p>';
    else if (r.answer) b = '<p class="answer sm">' + r.answer + '</p>';
    else if (r.chunks) b = r.chunks.map(function (c) { return '<div class="cite"><span class="n">' + c.n + '</span><div><div class="row"><span class="mono">' + c.c.id + '</span><span class="sm muted grow trunc">' + esc(c.c.h) + '</span><span class="pill">score ' + c.s.toFixed(2) + '</span></div></div></div>'; }).join('');
    else if (r.rels) b = r.rels.map(function (e, i) { return '<div class="cite"><span class="n">' + (i + 1) + '</span><div class="sm"><b style="font-weight:500">' + esc(node(e.s).n) + '</b> <span class="pill acc">' + esc(e.r) + '</span> <b style="font-weight:500">' + esc(node(e.o).n) + '</b></div></div>'; }).join('');
    else if (r.hops) b = '<p class="sm"><b style="font-weight:500">' + esc(r.node.n) + '</b> · ' + (Object.keys(r.hops).length - 1) + ' related concepts: ' + Object.keys(r.hops).filter(function (id) { return r.hops[id]; }).slice(0, 6).map(function (id) { return esc(node(id).n); }).join(', ') + '</p>';
    else b = '<p class="sm"><b style="font-weight:500">' + esc(r.node.n) + '</b> · ' + esc(tlabel(r.node)) + ' · ' + r.edges.length + ' relationship' + (r.edges.length === 1 ? '' : 's') + '</p>';
    var src = (r.cites || []).filter(function (c) { return c.c; }).map(function (c) { return c.c.id; });
    return '<section class="kc-is"><h3 class="kcf-gt">Answer in run ' + rn.id + '</h3>' + b + (src.length ? '<p class="xs faint" style="margin-top:8px">Sources returned: <span class="mono">' + src.join(', ') + '</span></p>' : '') + '</section>';
  }
  /* =================== Evaluation =================== */
  /* datasets belong to one Evaluation API; every test case belongs to one dataset. Golden Set membership is kept on the test case (gid) */
  var DS = [
    { id: 'core', api: 'generate', n: 'Credit regulations · core set', ver: 'v3' }, { id: 'sme', api: 'generate', n: 'SME lending FAQ', ver: 'v1' },
    { id: 'ret', api: 'hybrid', n: 'Retrieval · core set', ver: 'v2' }, { id: 'ent', api: 'entity', n: 'Concept lookup set', ver: 'v1' },
    { id: 'exp', api: 'explore', n: 'Relationship discovery set', ver: 'v1' }, { id: 'rel', api: 'rel', n: 'Approval relationships', ver: 'v1' }
  ];
  var CURDS = 'core', DQ = '', SUG = [], DAPI = 'generate', DSEL = {};
  D.QS.forEach(function (q) { if (!q.ds || !DS.some(function (d) { return d.id === q.ds && d.api === q.api; })) q.ds = DS.filter(function (d) { return d.api === q.api; })[0].id; });
  [['Q-03', 'G-01'], ['Q-06', 'G-03'], ['Q-09', 'G-04']].forEach(function (x) { var q = D.QS.filter(function (y) { return y.id === x[0]; })[0], g = D.GOLDEN.filter(function (y) { return y.id === x[1]; })[0]; if (q && g) { q.gid = g.id; g.api = q.api; } });
  var RUNS = [{ id: 'RUN-14', n: 'After v2.3', at: D.ago(4300), f: 1 }, { id: 'RUN-13', n: 'Baseline v2.2', at: D.ago(39500), f: 0.9 }], CURRUN = 'RUN-14';
  function apiN(id) { return D.APIS[id].n; }
  function evalHead(title, p, extra) { return L.head(title, p, extra + '<button type="button" class="btn btn-p" data-evrun>' + I('play') + 'Run evaluation</button>'); }
  function scoreCustom() {
    Object.keys(D.METRICS).forEach(function (api) { D.METRICS[api].filter(function (m) { return m.custom; }).forEach(function (m) {
      D.QS.filter(function (q) { return q.api === api && Object.keys(q.m).length && q.m[m.id] == null; }).forEach(function (q, i) { var h = (q.id.charCodeAt(3) * 7 + i * 13 + m.n.length) % 30; q.m[m.id] = m.unit ? Math.round((0.6 + h / 10) * 10) / 10 : Math.min(1, (68 + h) / 100); });
    }); });
  }
  function runEval(k) {
    var ds0 = DS.filter(function (d) { return d.id === CURDS; })[0], nq = tcOf(CURDS).length;
    if (!nq) { U.toast(ds0.n + ' has no test cases to run yet'); return; }
    var sc = U.modal({ title: 'Running evaluation', body: '<p class="sm muted" style="margin-bottom:10px">' + esc(apiN(ds0.api)) + ' · ' + esc(ds0.n) + ' · ' + nq + ' test case' + (nq > 1 ? 's' : '') + ' on version ' + k.ver + '</p><div class="bar info" style="height:8px"><i data-evp style="width:0"></i></div><p class="xs faint" data-evt style="margin-top:6px">Starting…</p>', buttons: [] });
    var p = 0, t = setInterval(function () {
      p += 10; var bar = sc.el.querySelector('[data-evp]'); if (!bar) return clearInterval(t);
      bar.style.width = p + '%'; sc.el.querySelector('[data-evt]').textContent = 'Test case ' + Math.max(1, Math.ceil(p / 100 * nq)) + ' of ' + nq;
      if (p >= 100) { clearInterval(t); scoreCustom(); var id = 'RUN-' + (15 + RUNS.length - 2); RUNS.unshift({ id: id, n: 'Manual run', at: D.NOW.toISOString(), f: 1.02 }); CURRUN = id; sc.close(); D.ACT.unshift({ at: D.NOW.toISOString(), kb: k.id, by: D.ME, type: 'Evaluation', t: 'Ran evaluation ' + id }); U.toast(id + ' finished'); location.hash = 'kb-' + k.id + '-results'; APP.rerender(); }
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
    if (on && !q.gid) { var g = { id: 'G-' + String(D.GOLDEN.reduce(function (m, y) { return Math.max(m, +y.id.slice(2) || 0); }, 0) + 1).padStart(2, '0'), q: q.q, a: q.exp, src: q.src, api: q.api, tag: 'General', upd: D.NOW.toISOString() }; D.GOLDEN.push(g); q.gid = g.id; }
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
    var k = r.kb, ed = L.canEdit(k), sel = {};
    var h = evalHead('Dataset & Test Cases', 'Test cases for each Evaluation API in Explorer, grouped into datasets. Open a test case to see its details.', ed ? '<button type="button" class="btn" data-dscreate aria-haspopup="menu">' + I('plus') + 'Create' + I('chevd') + '</button>' : '') +
      '<div class="toolbar"><select class="sel" id="ds-a" aria-label="API">' + opts(Object.keys(D.APIS).map(function (a) { return [a, apiN(a)]; }), DAPI) + '</select><select class="sel" id="ds-d" aria-label="Dataset"></select><label class="search"><span class="sr">Search questions</span>' + I('search') + '<input class="inp" id="ds-q" placeholder="Search questions" value="' + esc(DQ) + '"></label><span class="grow"></span><span class="muted sm" data-dsn></span></div>' +
      '<div class="bulk" data-dsbulk hidden></div><div class="panel" data-dst></div>';
    return { html: h, mount: function (root) {
      var box = root.querySelector('[data-dst]'), bulk = root.querySelector('[data-dsbulk]'), dsel = root.querySelector('#ds-d');
      function draw() {
        var cur = curDs(DAPI), all = cur ? tcOf(cur) : [], q = norm(DQ.trim()), rows = all.filter(function (x) { return !q || norm(x.q).indexOf(q) !== -1; }), lr = cur && dsLast(cur);
        if (cur) CURDS = cur;
        root.querySelector('#ds-a').value = DAPI;
        dsel.innerHTML = dsOf(DAPI).map(function (x) { return '<option value="' + x.id + '"' + (x.id === cur ? ' selected' : '') + '>' + esc(x.n) + ' · ' + x.ver + '</option>'; }).join('') || '<option>No datasets</option>';
        dsel.disabled = !cur;
        root.querySelector('[data-dsn]').textContent = cur ? all.length + ' test case' + (all.length === 1 ? '' : 's') + ' · ' + all.filter(function (x) { return x.gid; }).length + ' in Golden Set' + (lr ? ' · last run ' + lr.p + ' / ' + lr.n + ' passed' : '') : '';
        Object.keys(sel).forEach(function (id) { if (!rows.some(function (x) { return x.id === id; })) delete sel[id]; });
        var ids = Object.keys(sel), allOn = rows.length && rows.every(function (x) { return sel[x.id]; });
        bulk.hidden = !(ed && ids.length);
        bulk.innerHTML = '<b class="sm">' + ids.length + ' selected</b><button type="button" class="btn btn-sm" data-dsgb="1">' + I('star') + 'Add to Golden Set</button><button type="button" class="btn btn-sm" data-dsgb="0">Remove from Golden Set</button><span class="grow"></span><button type="button" class="btn btn-g btn-sm" data-dsclr>Clear selection</button>';
        if (!cur) { box.innerHTML = '<div class="empty"><b>No datasets for ' + esc(apiN(DAPI)) + ' yet</b><span class="sm">Create a dataset, then add test cases to it.</span>' + (ed ? '<button type="button" class="btn btn-sm" data-dsnew style="margin-top:6px">' + I('plus') + 'Create dataset</button>' : '') + '</div>'; return; }
        var sug = SUG.filter(function (x) { return x.ds === cur; });
        box.innerHTML = (sug.length ? '<div class="ds-sug"><div class="xs muted" style="margin-bottom:6px">' + I('spark') + ' Suggested from documents · review before adding</div>' + sug.map(function (x) { var i = SUG.indexOf(x); return '<div class="ds-sr"><span class="pill acc">New</span><span class="sm grow">' + esc(x.q) + '</span><span class="xs faint mono">' + esc(x.src) + '</span><button type="button" class="btn btn-sm" data-sacc="' + i + '">Add</button><button type="button" class="btn btn-g btn-sm" data-sdis="' + i + '">Dismiss</button></div>'; }).join('') + '</div>' : '') +
          (rows.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + (ed ? '<th class="cb"><input type="checkbox" data-dsall aria-label="Select all test cases"' + (allOn ? ' checked' : '') + '></th>' : '') + '<th>ID</th><th>Question</th><th>Expected answer</th><th>Golden Set</th>' + (ed ? '<th><span class="sr">Actions</span></th>' : '') + '</tr></thead><tbody>' + rows.map(function (x) {
            return '<tr class="click' + (sel[x.id] ? ' is-sel' : '') + '" data-tc="' + x.id + '">' + (ed ? '<td class="cb"><input type="checkbox" data-dsck="' + x.id + '" aria-label="Select ' + x.id + '"' + (sel[x.id] ? ' checked' : '') + '></td>' : '') + '<td class="mono faint" style="white-space:nowrap">' + x.id + '</td><td class="ttl" style="min-width:240px">' + esc(x.q) + '</td><td class="muted sm" style="min-width:200px">' + (x.exp ? esc(x.exp) : '—') + '</td><td><button type="button" class="switch switch-sm" role="switch" data-dsg="' + x.id + '" aria-checked="' + !!x.gid + '" aria-label="' + x.id + ' in Golden Set"' + (ed ? '' : ' disabled') + '></button></td>' + (ed ? '<td class="act"><button type="button" class="btn btn-g btn-i btn-sm" data-tcm="' + x.id + '" aria-label="Test case actions">' + I('more') + '</button></td>' : '') + '</tr>';
          }).join('') + '</tbody></table></div>' : '<div class="empty"><b>' + (all.length ? 'No test cases match' : 'No test cases in this dataset') + '</b><span class="sm">' + (all.length ? 'Change the search.' : 'Use Create › Add Test Case or Upload Test Cases, or suggest test cases from documents.') + '</span></div>');
      }
      draw();
      root.querySelector('#ds-q').addEventListener('input', function (e) { DQ = e.target.value; draw(); });
      dsel.onchange = function (e) { DSEL[DAPI] = CURDS = e.target.value; sel = {}; draw(); };
      root.querySelector('#ds-a').onchange = function (e) { DAPI = e.target.value; DQ = ''; root.querySelector('#ds-q').value = ''; sel = {}; draw(); };
      function createMenu(b) {
        var d = DS.filter(function (x) { return x.id === curDs(DAPI); })[0];
        U.menu(b, [{ h: apiN(DAPI) + (d ? ' · ' + d.n : '') }, { label: 'Create Dataset', icon: 'plus', fn: function () { dsDlg(DAPI, draw); } }, { label: 'Add Test Case', icon: 'edit', fn: function () { if (!d) { U.toast('Create a dataset for this API first'); dsDlg(DAPI, draw); return; } tcDlg(null, draw, d.id); } }, { label: 'Upload Test Cases', icon: 'upload', fn: function () { tcImport(DAPI, draw); } }, { label: 'Suggest Test Cases from Documents', icon: 'spark', fn: function () { if (!d) { U.toast('Create a dataset for this API first'); return; } var xs = (SUGS[DAPI] || []).filter(function (x) { return !D.QS.some(function (q) { return q.q === x.q; }) && !SUG.some(function (y) { return y.q === x.q; }); }).map(function (x) { return Object.assign({ api: DAPI, ds: d.id }, x); }); SUG = SUG.concat(xs); U.toast(xs.length ? xs.length + ' test case' + (xs.length > 1 ? 's' : '') + ' suggested. Review them above the table' : 'No new suggestions for this API'); draw(); } }]);
      }
      function gold(q, on) { setGold(q, on); U.toast(on ? q.id + ' added to the Golden Set' : q.id + ' removed from the Golden Set'); draw(); }
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-dscreate]'))) return createMenu(b);
        if (e.target.closest('[data-dsnew]')) return dsDlg(DAPI, draw);
        if ((b = e.target.closest('[data-sacc]'))) { var s = SUG.splice(+b.getAttribute('data-sacc'), 1)[0]; D.QS.push({ id: nextQ(), api: s.api, ds: s.ds, q: s.q, exp: s.exp, src: s.src, m: {} }); bumpDs(s.ds); U.toast('Test case added'); draw(); return; }
        if ((b = e.target.closest('[data-sdis]'))) { SUG.splice(+b.getAttribute('data-sdis'), 1); draw(); return; }
        if ((b = e.target.closest('[data-dsck]'))) { var cid = b.getAttribute('data-dsck'); if (b.checked) sel[cid] = 1; else delete sel[cid]; draw(); return; }
        if ((b = e.target.closest('[data-dsall]'))) { [].slice.call(box.querySelectorAll('[data-dsck]')).forEach(function (c) { var id = c.getAttribute('data-dsck'); if (b.checked) sel[id] = 1; else delete sel[id]; }); draw(); return; }
        if (e.target.closest('.cb')) return;
        if (e.target.closest('[data-dsclr]')) { sel = {}; draw(); return; }
        if ((b = e.target.closest('[data-dsgb]'))) { var on2 = b.getAttribute('data-dsgb') === '1', n = 0; Object.keys(sel).forEach(function (id) { var y = D.QS.filter(function (z) { return z.id === id; })[0]; if (y && !!y.gid !== on2) { setGold(y, on2); n++; } }); sel = {}; U.toast(n ? n + ' test case' + (n > 1 ? 's' : '') + (on2 ? ' added to' : ' removed from') + ' the Golden Set' : 'No change: ' + (on2 ? 'already in' : 'not in') + ' the Golden Set'); draw(); return; }
        if ((b = e.target.closest('[data-dsg]'))) { if (b.disabled) return; var gq = D.QS.filter(function (y) { return y.id === b.getAttribute('data-dsg'); })[0]; gold(gq, !gq.gid); return; }
        if ((b = e.target.closest('[data-tcm]'))) {
          var mq = D.QS.filter(function (y) { return y.id === b.getAttribute('data-tcm'); })[0];
          U.menu(b, [{ label: 'Edit', icon: 'edit', fn: function () { tcDlg(mq.id, draw); } }, { label: 'Try in Explorer', icon: 'play', fn: function () { tcTry(mq, k); } }, '-', { label: 'Delete', icon: 'trash', danger: true, fn: function () { tcDel(mq, draw); } }]); return;
        }
        if ((b = e.target.closest('[data-tc]'))) tcView(b.getAttribute('data-tc'), draw, ed, k, gold);
      });
    } };
  }
  function tcTry(q, k) { API = q.api; PQ[API] = q.q; PRES[API] = null; location.hash = 'kb-' + k.id + '-playground'; }
  function tcDel(q, redraw) { var d = DS.filter(function (y) { return y.id === q.ds; })[0]; U.confirm({ title: 'Delete ' + q.id + '?', text: 'The test case is removed from ' + esc(d.n) + '.', ok: 'Delete', danger: true, fn: function () { setGold(q, false); D.QS.splice(D.QS.indexOf(q), 1); bumpDs(d.id); U.toast('Test case deleted'); redraw(); } }); }
  /* last result: verdict, then one bar per measured metric with its threshold marked */
  function lastRes(x, v, j) {
    var ms = MS(x.api).filter(function (m) { return v[m.id] != null; }), rq = ms.filter(function (m) { return m.req; }), met = rq.filter(function (m) { return meets(m, v[m.id]); }).length;
    return '<div class="lr-v ' + (j === 'Pass' ? 'ok' : j === 'Fail' ? 'err' : '') + '">' + I(j === 'Pass' ? 'check' : j === 'Fail' ? 'x' : 'alert') + '<b>' + (j === 'none' ? 'Not scored' : j === 'Pass' ? 'Passed' : 'Failed') + '</b><span class="sm muted">' + met + ' of ' + rq.length + ' required metrics met</span></div>' +
      '<div class="lr">' + ms.map(function (m) {
        var x0 = v[m.id], ok = meets(m, x0), c = ok ? 'ok' : m.req ? 'err' : 'warn';
        var bar = m.unit ? '<span class="xs faint">needs ' + rule(m) + '</span>' : '<span class="lr-b"><i class="' + c + '" style="width:' + Math.round(x0 * 100) + '%"></i><em style="left:' + Math.round(m.th * 100) + '%" title="Threshold ' + rule(m) + '"></em></span>';
        return '<div class="lr-r"><span class="sm">' + esc(m.n) + (m.req ? '' : ' <span class="xs faint">optional</span>') + '</span>' + bar + '<b class="sm lr-n ' + c + '">' + fmtM(m, x0) + '</b></div>';
      }).join('') + '</div>';
  }
  /* detail drawer: every field of one test case, with its Golden Set switch and last result */
  function tcView(id, redraw, ed, k, gold) {
    var x = D.QS.filter(function (y) { return y.id === id; })[0], d = DS.filter(function (y) { return y.id === x.ds; })[0];
    function body() {
      var run = RUNS[0], v = Object.keys(x.m || {}).length ? vals(x, run) : null, j = v ? judge(x, v) : null, g = x.gid && D.GOLDEN.filter(function (y) { return y.id === x.gid; })[0];
      return '<section class="kc-is"><h3 class="kcf-gt">Test case</h3><dl class="kc-attrs ds-dl"><dt>Question</dt><dd>' + esc(x.q) + '</dd><dt>Expected answer</dt><dd>' + (x.exp ? esc(x.exp) : '<span class="faint">—</span>') + '</dd><dt>Expected source</dt><dd class="mono sm">' + (x.src ? esc(x.src) : '<span class="faint">—</span>') + '</dd></dl></section>' +
        '<section class="kc-is"><h3 class="kcf-gt">Tests</h3><dl class="kc-attrs ds-dl"><dt>API</dt><dd>' + esc(apiN(x.api)) + '<div class="xs faint mono">' + esc(D.APIS[x.api].path) + '</div></dd><dt>Dataset</dt><dd>' + esc(d.n) + ' <span class="ver">' + d.ver + '</span></dd></dl></section>' +
        '<section class="kc-is"><h3 class="kcf-gt">Golden Set</h3><div class="kcf-sw"><div class="grow"><label for="tc-g" style="font-weight:500">In Golden Set</label><div class="xs faint">' + (g ? 'Kept as ' + g.id + ' with its approved answer.' : 'Add it to keep evaluations consistent across versions.') + '</div></div><button type="button" class="switch" role="switch" id="tc-g" data-dsg="' + x.id + '" aria-checked="' + !!x.gid + '" aria-label="In Golden Set"' + (ed ? '' : ' disabled') + '></button></div></section>' +
        '<section class="kc-is"><h3 class="kcf-gt">Last result <span class="xs faint" style="text-transform:none;font-weight:400;letter-spacing:0">' + run.id + '</span></h3>' + (v ? lastRes(x, v, j) : '<p class="sm faint">Not evaluated yet. It runs with the next evaluation.</p>') + '</section>';
    }
    U.modal({ drawer: true, title: 'Test case ' + x.id, sub: esc(apiN(x.api)) + ' · ' + esc(d.n), body: '<div class="form" data-tcb>' + body() + '</div>',
      buttons: [{ label: 'Try in Explorer', fn: function () { tcTry(x, k); } }].concat(ed ? [{ label: 'Delete', cls: 'btn-g btn-d', fn: function () { tcDel(x, redraw); } }, { label: 'Edit', cls: 'btn-p', fn: function () { tcDlg(x.id, redraw); } }] : [{ label: 'Close' }]),
      mount: function (sc) { sc.querySelector('.modal-b').addEventListener('click', function (e) { var b = e.target.closest('[data-dsg]'); if (!b || b.disabled) return; gold(x, !x.gid); sc.querySelector('[data-tcb]').innerHTML = body(); }); } });
  }
  /* ----- Upload test cases from a file that follows the test case template ----- */
  var TCT = ['Question', 'Expected answer', 'Expected source', 'Golden Set'];
  function tcTpl(sample) {
    var rows = [TCT];
    if (sample) rows.push(['Hạn mức cấp tín dụng tối đa cho một khách hàng SME là bao nhiêu?', 'Không vượt quá 15% vốn tự có của ngân hàng.', 'd1 · CH-003', 'Yes'], ['Khoản vay đến 50 tỷ đồng do ai phê duyệt?', 'Giám đốc Vùng.', 'd1 · CH-006', 'No'], ['Hồ sơ vay vốn lưu động gồm những gì?', 'Phương án kinh doanh, báo cáo tài chính 2 năm gần nhất, hồ sơ pháp lý.', 'd2', ''], ['', 'Thiếu câu hỏi.', 'd1', 'No'], ['Hội đồng tín dụng họp bao nhiêu lần mỗi tháng?', 'Tối thiểu hai lần.', 'd3 · CH-007', 'Maybe']);
    else rows.push(['Hạn mức cấp tín dụng tối đa cho một khách hàng SME là bao nhiêu?', 'Không vượt quá 15% vốn tự có của ngân hàng.', 'd1 · CH-003', 'No']);
    return rows.map(csvLine).join('\r\n');
  }
  function tcImport(api, redraw, preName) {
    var ds = preName != null ? 'new' : curDs(api) || 'new', name = preName || '', rows = null, fname = '', ferr = '';
    function check(r, i, all) {
      var x = { q: r[0].trim(), exp: r[1].trim(), src: r[2].trim(), g: r[3].trim().toLowerCase() };
      if (!x.q) x.err = 'Question is empty';
      else if (x.g && ['yes', 'no', 'có', 'không'].indexOf(x.g) < 0) x.err = 'Golden Set is "' + r[3].trim() + '", use Yes or No';
      else if (all.some(function (o, j) { return j < i && norm(o[0].trim()) === norm(x.q); })) x.err = 'Question appears twice in the file';
      else if (ds !== 'new' && tcOf(ds).some(function (q) { return norm(q.q) === norm(x.q); })) x.err = 'Already in this dataset';
      x.gold = x.g === 'yes' || x.g === 'có';
      return x;
    }
    function res() { return rows ? rows.map(function (r, i) { return check(r, i, rows); }) : []; }
    function body() {
      var rs = res(), bad = rs.filter(function (x) { return x.err; }).length;
      return '<div class="form tc-imp">' +
        '<div class="form-2"><label class="fld">API<select class="sel" id="ti-a">' + opts(Object.keys(D.APIS).map(function (a) { return [a, apiN(a)]; }), api) + '</select></label>' +
        '<label class="fld">Import to<select class="sel" id="ti-d">' + opts(dsOf(api).map(function (d) { return [d.id, d.n + ' · ' + d.ver]; }).concat([['new', 'New dataset…']]), ds) + '</select></label></div>' +
        (ds === 'new' ? '<label class="fld">Dataset name<input class="inp" id="ti-n" value="' + esc(name) + '" placeholder="e.g. Approval levels"></label>' : '') +
        '<div class="imp-tpl"><span class="ico-sq acc">' + I('file') + '</span><div class="grow"><b class="sm">Test case template</b><div class="xs faint">Columns: ' + TCT.join(' · ') + '. Question is required. Golden Set is Yes or No.</div></div><button type="button" class="btn btn-sm" data-titpl>' + I('download') + 'Download template</button></div>' +
        (fname ? '<div class="imp-file"><span class="ftype">' + I('file') + '<b>' + esc(fname.split('.').pop().toUpperCase()) + '</b></span><span class="sm grow">' + esc(fname) + '</span><button type="button" class="btn btn-g btn-sm" data-ticlr>Choose another file</button></div>'
          : '<label class="panel imp-drop" for="ti-f" data-tidrop><span class="ico-sq acc">' + I('upload') + '</span><b>Drop the filled template here or browse</b><span class="sm muted">.csv or .xlsx, one test case per row, up to 500 rows</span></label><input type="file" id="ti-f" class="sr" accept=".csv,.xlsx"><button type="button" class="lnk sm" data-tisample style="align-self:flex-start">Try with a sample file</button>') +
        (ferr ? '<div class="imp-msg err">' + I('alert') + '<span class="sm">' + ferr + '</span></div>' : '') +
        (rows ? '<div><div class="row wrap" style="gap:8px;margin-bottom:8px"><b class="sm grow">Preview · ' + rs.length + ' rows</b><span class="pill ok">' + (rs.length - bad) + ' valid</span><span class="pill err">' + bad + ' error</span></div>' +
          '<div class="tbl-wrap imp-prev"><table class="tbl"><thead><tr><th>#</th><th>Question</th><th>Expected answer</th><th>Source</th><th>Golden Set</th><th>Result</th></tr></thead><tbody>' + rs.map(function (x, i) {
            return '<tr' + (x.err ? ' class="is-err"' : '') + '><td class="xs faint tnum">' + (i + 2) + '</td><td style="min-width:200px">' + (esc(x.q) || '<span class="faint">—</span>') + '</td><td class="sm muted" style="min-width:160px">' + (esc(x.exp) || '—') + '</td><td class="xs mono faint" style="white-space:nowrap">' + (esc(x.src) || '—') + '</td><td class="sm">' + (x.gold ? 'Yes' : 'No') + '</td><td>' + (x.err ? '<span class="pill err">Error</span><div class="xs" style="color:var(--err);margin-top:2px">' + esc(x.err) + '</div>' : '<span class="pill ok">Valid</span>') + '</td></tr>';
          }).join('') + '</tbody></table></div>' + (bad ? '<p class="xs faint" style="margin-top:6px">Rows with errors are skipped. Fix them in the file and upload again.</p>' : '') + '</div>' : '') +
        '</div>';
    }
    function valid() { return res().filter(function (x) { return !x.err; }); }
    function load(text, n) {
      fname = n; ferr = ''; rows = null;
      var all = csvParse(text), hd = (all[0] || []).map(function (s) { return s.trim(); });
      var miss = TCT.filter(function (c) { return hd.indexOf(c) < 0; });
      if (miss.length) { ferr = 'This file does not follow the test case template. Missing columns: <b>' + miss.join(', ') + '</b>. Download the template and copy your test cases into it.'; return; }
      rows = all.slice(1).map(function (r) { return TCT.map(function (c) { return r[hd.indexOf(c)] || ''; }); });
      if (!rows.length) { ferr = 'The template has no rows. Add one test case per row under the header.'; rows = null; }
    }
    U.modal({ wide: true, title: 'Upload test cases', sub: 'Create test cases from a file that follows the template.', body: body(),
      buttons: [{ label: 'Cancel' }, { label: 'Import', cls: 'btn-p', fn: function (sc) {
        var ok = valid(); if (!ok.length) return false;
        if (ds === 'new') {
          if (!U.need(sc, '#ti-n', 'Name the dataset.')) return false;
          ds = 'ds' + Date.now() % 10000; DS.push({ id: ds, api: api, n: name.trim(), ver: 'v0' });
        }
        ok.forEach(function (x) { var q = { id: nextQ(), api: api, ds: ds, q: x.q, exp: x.exp, src: x.src, m: {} }; D.QS.push(q); if (x.gold) setGold(q, true); });
        bumpDs(ds); DAPI = api; DSEL[api] = CURDS = ds;
        U.toast('Imported ' + ok.length + ' test case' + (ok.length > 1 ? 's' : '') + ' from ' + fname); redraw();
      } }],
      mount: function (sc) {
        var mb = sc.querySelector('.modal-b'), go = sc.querySelector('.modal-f .btn-p');
        function re() { mb.innerHTML = body(); var n = valid().length; go.disabled = !n; go.textContent = n ? 'Import ' + n + ' test case' + (n > 1 ? 's' : '') : 'Import'; bind(); }
        function take(f) {
          if (!f) return;
          var ext = f.name.split('.').pop().toLowerCase();
          if (ext !== 'csv' && ext !== 'xlsx') { fname = ''; rows = null; ferr = '<b>' + esc(f.name) + '</b> is not supported. Upload the template as .csv or .xlsx.'; return re(); }
          if (ext === 'xlsx') { load(tcTpl(true), f.name); return re(); }
          var rd = new FileReader(); rd.onload = function () { load(String(rd.result), f.name); re(); }; rd.readAsText(f);
        }
        function bind() {
          var inp = mb.querySelector('#ti-f'), dz = mb.querySelector('[data-tidrop]'), nm = mb.querySelector('#ti-n');
          if (inp) inp.onchange = function () { take(inp.files[0]); };
          if (dz) {
            dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('is-over'); });
            dz.addEventListener('dragleave', function () { dz.classList.remove('is-over'); });
            dz.addEventListener('drop', function (e) { e.preventDefault(); dz.classList.remove('is-over'); take(e.dataTransfer.files[0]); });
          }
          if (nm) nm.oninput = function () { name = nm.value; };
          mb.querySelector('#ti-a').onchange = function (e) { api = e.target.value; ds = curDs(api) || 'new'; re(); };
          mb.querySelector('#ti-d').onchange = function (e) { ds = e.target.value; re(); };
        }
        mb.addEventListener('click', function (e) {
          if (e.target.closest('[data-titpl]')) {
            var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + tcTpl(false)], { type: 'text/csv' })); a.download = 'test-cases-template.csv'; document.body.appendChild(a); a.click(); a.remove();
            U.toast('Template downloaded'); return;
          }
          if (e.target.closest('[data-tisample]')) { load(tcTpl(true), 'test-cases.csv'); re(); return; }
          if (e.target.closest('[data-ticlr]')) { fname = ''; rows = null; ferr = ''; re(); }
        });
        re();
      } });
  }
  function dsDlg(api, redraw) {
    U.modal({ drawer: true, title: 'Create Dataset', sub: 'A dataset holds test cases for one Evaluation API.', body: '<div class="form"><label class="fld">Name<input class="inp" id="dn-n" placeholder="e.g. Approval levels"></label><label class="fld">API<select class="sel" id="dn-a">' + opts(Object.keys(D.APIS).map(function (a) { return [a, apiN(a)]; }), api || 'generate') + '</select></label><label class="fld">Start from<select class="sel" id="dn-f"><option value="empty">Empty dataset</option><option value="golden">Copy the Golden Set questions of this API</option><option value="suggest">Suggestions from documents</option><option value="upload">Upload a file (template)</option></select></label></div>',
      buttons: [{ label: 'Cancel' }, { label: 'Create', cls: 'btn-p', fn: function (sc) {
        if (!U.need(sc, '#dn-n', 'Name the dataset.')) return false;
        var id = 'ds' + Date.now() % 10000, a = sc.querySelector('#dn-a').value, f = sc.querySelector('#dn-f').value;
        if (f === 'upload') { var nm = sc.querySelector('#dn-n').value.trim(); setTimeout(function () { tcImport(a, redraw, nm); }); return; }
        DS.push({ id: id, api: a, n: sc.querySelector('#dn-n').value.trim(), ver: 'v1' }); DAPI = a; DSEL[a] = CURDS = id;
        if (f === 'golden') D.GOLDEN.filter(function (g) { return g.api === a; }).forEach(function (g) { D.QS.push({ id: nextQ(), api: a, ds: id, q: g.q, exp: g.a, src: g.src, m: {}, gid: g.id }); });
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
        bumpDs(x.ds); DSEL[d0.api] = CURDS = x.ds; U.toast(id ? 'Test case saved' : 'Test case added'); redraw();
      } }] });
  }

  var GQ = '', GTAG = '', GAPI = '';
  function gLink(g) { return D.QS.filter(function (q) { return q.gid === g.id; })[0]; }
  function golden(r) {
    var tags = {}; D.GOLDEN.forEach(function (g) { tags[g.tag] = 1; });
    var h = evalHead('Golden Set', 'Reference questions with their approved answers, one API each. Use them to keep evaluations consistent across versions.', '<button type="button" class="btn" data-gadd>' + I('plus') + 'Add test case</button>') +
      '<div class="toolbar"><label class="search"><span class="sr">Search</span>' + I('search') + '<input class="inp" id="gs-q" placeholder="Search test cases" value="' + esc(GQ) + '"></label><select class="sel" id="gs-a" aria-label="API"><option value="">All APIs</option>' + opts(Object.keys(D.APIS).map(function (a) { return [a, apiN(a)]; }), GAPI) + '</select><select class="sel" id="gs-t" aria-label="Topic"><option value="">All topics</option>' + opts(Object.keys(tags), GTAG) + '</select></div><div class="panel" data-gst></div>';
    return { html: h, mount: function (root) {
      function draw() {
        var q = norm(GQ), list = D.GOLDEN.filter(function (g) { return (!q || norm(g.q + g.a).indexOf(q) !== -1) && (!GTAG || g.tag === GTAG) && (!GAPI || g.api === GAPI); });
        root.querySelector('[data-gst]').innerHTML = list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ID</th><th>Question</th><th>API</th><th>Used in</th><th>Topic</th><th>Updated</th><th><span class="sr">Actions</span></th></tr></thead><tbody>' + list.map(function (g) {
          var t = gLink(g), d = t && DS.filter(function (y) { return y.id === t.ds; })[0];
          return '<tr class="click" data-ge="' + g.id + '"><td class="mono faint">' + g.id + '</td><td class="ttl" style="min-width:240px">' + esc(g.q) + '</td><td class="sm" style="white-space:nowrap">' + esc(apiN(g.api)) + '</td><td class="sm" style="white-space:nowrap">' + (t ? '<span class="mono">' + t.id + '</span> <span class="faint">· ' + esc(d.n) + '</span>' : '<span class="faint">Not in a dataset</span>') + '</td><td><span class="tag">' + esc(g.tag) + '</span></td><td class="muted sm" style="white-space:nowrap">' + U.rel(g.upd) + '</td><td class="act"><button type="button" class="btn btn-g btn-i btn-sm" data-gm="' + g.id + '" aria-label="Actions">' + I('more') + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty"><b>No test cases match</b><span class="sm">Change the search or filters.</span></div>';
      }
      draw();
      root.querySelector('#gs-q').addEventListener('input', function (e) { GQ = e.target.value; draw(); });
      root.querySelector('#gs-t').onchange = function (e) { GTAG = e.target.value; draw(); };
      root.querySelector('#gs-a').onchange = function (e) { GAPI = e.target.value; draw(); };
      root.addEventListener('click', function (e) {
        var b;
        if (e.target.closest('[data-gadd]')) return gDlg(null, draw);
        if ((b = e.target.closest('[data-gm]'))) { e.stopPropagation(); var id = b.getAttribute('data-gm'); U.menu(b, [{ label: 'Edit', icon: 'edit', fn: function () { gDlg(id, draw); } }, '-', { label: 'Delete', icon: 'trash', danger: true, fn: function () { var g = D.GOLDEN.filter(function (x) { return x.id === id; })[0], t = gLink(g); if (t) t.gid = null; D.GOLDEN.splice(D.GOLDEN.indexOf(g), 1); U.toast('Test case deleted'); draw(); } }]); return; }
        if ((b = e.target.closest('[data-ge]'))) gDlg(b.getAttribute('data-ge'), draw);
      });
    } };
  }
  function gDlg(id, redraw) {
    var g = id ? D.GOLDEN.filter(function (x) { return x.id === id; })[0] : { q: '', a: '', src: '', tag: '', api: GAPI || 'generate' }, t = id && gLink(g);
    U.modal({ drawer: true, title: id ? 'Edit test case' : 'Add test case', sub: id ? g.id + (t ? ' · used as ' + t.id + ' in Dataset &amp; Test Cases' : '') : '', body: '<div class="form"><label class="fld">API<span class="hint">The Explorer API this question tests</span><select class="sel" id="gg-api"' + (t ? ' disabled' : '') + '>' + opts(Object.keys(D.APIS).map(function (a) { return [a, apiN(a)]; }), g.api) + '</select>' + (t ? '<span class="hint">Set by its dataset ' + esc(DS.filter(function (y) { return y.id === t.ds; })[0].n) + '</span>' : '') + '</label><label class="fld">Question<textarea class="ta" id="gg-q">' + esc(g.q) + '</textarea></label><label class="fld">Approved answer<textarea class="ta" id="gg-a">' + esc(g.a) + '</textarea></label><label class="fld">Source<input class="inp" id="gg-s" value="' + esc(g.src) + '" placeholder="d1 · Điều 8"></label><label class="fld">Topic<span class="hint">Optional label to group questions, e.g. Limit or Approval</span><input class="inp" id="gg-t" value="' + esc(g.tag) + '" placeholder="General"></label></div>',
      buttons: [{ label: 'Cancel' }, { label: 'Save', cls: 'btn-p', fn: function (sc) {
        if (!U.need(sc, '#gg-q', 'Write the question.') || !U.need(sc, '#gg-a', 'Write the approved answer.')) return false;
        if (!id) { g.id = 'G-' + String(D.GOLDEN.reduce(function (m, y) { return Math.max(m, +y.id.slice(2) || 0); }, 0) + 1).padStart(2, '0'); D.GOLDEN.push(g); }
        g.api = sc.querySelector('#gg-api').value; g.q = sc.querySelector('#gg-q').value.trim(); g.a = sc.querySelector('#gg-a').value.trim(); g.src = sc.querySelector('#gg-s').value.trim(); g.tag = sc.querySelector('#gg-t').value.trim() || 'General'; g.upd = D.NOW.toISOString();
        if (t) { t.q = g.q; t.exp = g.a; t.src = g.src; }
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
    var h = evalHead('Criteria & Results', 'Each API has its own metrics. Open a metric to change its threshold, or a question to see its scores.', '<select class="sel" id="rn" aria-label="Run">' + opts(RUNS.map(function (x) { return [x.id, x.id + ' · ' + x.n]; }), CURRUN) + '</select>') +
      '<div class="tabs" role="tablist" aria-label="Evaluation APIs" data-rtabs></div><div data-rs style="display:flex;flex-direction:column;gap:16px"></div>';
    return { html: h, mount: function (root) {
      var run, all, V, J;
      function sum(api) { var qs = all.filter(function (q) { return q.api === api && J[q.id] !== 'none'; }), p = qs.filter(function (q) { return J[q.id] === 'Pass'; }).length; return { n: qs.length, p: p, rate: qs.length ? Math.round(p / qs.length * 100) : null, ok: qs.length ? p / qs.length * 100 >= D.APIPASS[api] : null }; }
      function avg(m) { var xs = all.filter(function (q) { return q.api === RAPI; }).map(function (q) { return V[q.id][m.id]; }).filter(function (v) { return v != null; }); return xs.length ? xs.reduce(function (a, b) { return a + b; }, 0) / xs.length : null; }
      function mst(m, a) { return a == null ? '<span class="faint sm">Not measured</span>' : meets(m, a) ? U.st('Pass') : m.req ? U.st('Fail') : '<span class="st warn">Below target</span>'; }
      function draw() {
        run = RUNS.filter(function (x) { return x.id === CURRUN; })[0]; all = measured(); V = {}; J = {};
        all.forEach(function (q) { V[q.id] = vals(q, run); J[q.id] = judge(q, V[q.id]); });
        root.querySelector('[data-rtabs]').innerHTML = Object.keys(D.METRICS).map(function (api) { var S = sum(api); return '<button type="button" role="tab" data-rapi="' + api + '" aria-selected="' + (api === RAPI) + '">' + esc(apiN(api)) + (S.ok == null ? '' : U.st(S.ok ? 'Pass' : 'Fail', S.rate + '%')) + '</button>'; }).join('');
        var ms = MS(RAPI), qs = all.filter(function (q) { return q.api === RAPI; }), S = sum(RAPI);
        var set = '<section class="panel"><div class="panel-h" style="flex-wrap:wrap;row-gap:8px"><div class="grow"><h2 class="sec">Metrics</h2><div class="xs faint">A question passes when every required metric meets its threshold.</div></div><button type="button" class="btn btn-sm" data-madd>' + I('plus') + 'Add metric</button><label class="row sm" style="gap:8px">API passes at<select class="sel sel-sm" data-rtgt aria-label="Target pass rate">' + [60, 70, 75, 80, 85, 90, 95, 100].map(function (t) { return '<option value="' + t + '"' + (t === D.APIPASS[RAPI] ? ' selected' : '') + '>' + t + '%</option>'; }).join('') + '</select></label>' + (S.rate == null ? '' : '<span class="sm">Now <b>' + S.rate + '%</b></span>' + U.st(S.ok ? 'Pass' : 'Fail')) + '</div>' +
          '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Metric</th><th>Type</th><th class="n">Threshold</th><th class="n">Average</th><th>Status</th></tr></thead><tbody>' + ms.map(function (m) {
            var a = avg(m);
            return '<tr class="click" data-rm="' + m.id + '"><td class="ttl" style="white-space:nowrap">' + esc(m.n) + (m.custom ? ' <span class="pill">Custom</span>' : '') + '</td><td>' + (m.req ? '<span class="pill acc">Required</span>' : '<span class="muted sm">Optional</span>') + '</td><td class="n">' + rule(m) + '</td><td class="n">' + (a == null ? '—' : fmtM(m, Math.round(a * 100) / 100)) + '</td><td>' + mst(m, a) + '</td></tr>';
          }).join('') + '</tbody></table></div></section>';
        var list = qs.filter(function (q) { return RF === 'all' || J[q.id] === RF; });
        var res = '<section class="panel"><div class="panel-h" style="flex-wrap:wrap;row-gap:8px"><div class="grow"><h2 class="sec">Results</h2><div class="xs faint">' + run.id + ' · ' + run.n + ' · ' + U.dtime(run.at) + (S.n ? ' · ' + S.p + ' of ' + S.n + ' passed' : '') + '</div></div><div class="seg" role="group" aria-label="Filter results">' + [['all', 'All'], ['Pass', 'Passed'], ['Fail', 'Failed']].map(function (f) { return '<button type="button" data-rf="' + f[0] + '" aria-pressed="' + (RF === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div></div>' +
          (list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ID</th><th>Question</th>' + ms.map(function (m) { return '<th class="n" title="' + esc(m.n) + ' ' + rule(m) + (m.req ? ' · required' : ' · optional') + '">' + esc(m.n) + '</th>'; }).join('') + '<th>Result</th></tr></thead><tbody>' + list.map(function (q) {
            var v = V[q.id];
            return '<tr class="click" data-rq="' + q.id + '"><td class="mono faint" style="white-space:nowrap">' + q.id + '</td><td style="min-width:220px">' + esc(q.q) + '</td>' + ms.map(function (m) { var x = v[m.id]; if (x == null) return '<td class="n faint">—</td>'; var ok = meets(m, x); return '<td class="n"><span class="rs-v ' + (ok ? '' : m.req ? 'err' : 'warn') + '">' + (ok ? '' : I(m.req ? 'x' : 'alert')) + fmtM(m, x) + '</span></td>'; }).join('') + '<td style="white-space:nowrap">' + (J[q.id] === 'none' ? '<span class="faint sm">Not scored</span>' : U.st(J[q.id])) + '</td></tr>';
          }).join('') + '</tbody></table></div>' : '<div class="empty sm"><b>No questions for this API' + (RF === 'all' ? '' : ' with this result') + '</b><span>Add test cases in Dataset &amp; Test Cases.</span></div>') + '</section>';
        root.querySelector('[data-rs]').innerHTML = set + res;
      }
      function mDlg(m) {
        var add = !m, cu = add || m.custom, a = add ? null : avg(m), n = add ? 0 : all.filter(function (q) { return q.api === RAPI && V[q.id][m.id] != null; }).length;
        if (add) m = { n: '', d: '', op: '>=', th: 0.8, req: false, by: 'LLM judge', custom: true };
        var thv = m.unit ? m.th : Math.round(m.th * 100);
        U.modal({ drawer: true, title: add ? 'Add metric' : m.n, sub: esc(apiN(RAPI)) + (cu ? ' · custom metric' : ''), body: '<div class="form">' +
          (cu ? '<label class="fld">Name<input class="inp" id="mm-n" value="' + esc(m.n) + '" placeholder="e.g. Tone compliance"></label><label class="fld">Description<span class="hint">What a good score means</span><textarea class="ta" id="mm-d" placeholder="The answer uses the bank\'s formal tone.">' + esc(m.d) + '</textarea></label>' +
            '<div class="form-2"><label class="fld">Measured by<select class="sel" id="mm-b">' + opts(['LLM judge', 'Compare with expected answer', 'Rule or script'], m.by) + '</select></label><label class="fld">Unit<select class="sel" id="mm-u"' + (add ? '' : ' disabled') + '>' + opts([['', 'Score (%)'], ['s', 'Seconds']], m.unit || '') + '</select></label></div>'
            : '<p class="sm muted">' + esc(m.d) + (GT[m.id] ? ' Needs an expected answer in the test case.' : '') + '</p>') +
          '<div class="row"><div class="grow"><div style="font-weight:500">Required</div><div class="xs faint">A question fails when a required metric misses its threshold. Optional metrics only raise a warning.</div></div><button type="button" class="switch" role="switch" id="mm-r" aria-checked="' + !!m.req + '" aria-label="Required"></button></div>' +
          '<div class="form-2"><label class="fld">Pass when<select class="sel" id="mm-o"' + (cu ? '' : ' disabled') + '>' + opts([['>=', 'Score is at least'], ['<=', 'Score is at most']], m.op) + '</select></label><label class="fld">Threshold<span class="row" style="gap:6px"><input class="inp" style="flex:1;min-width:0" type="number" id="mm-t" min="0" step="' + (m.unit ? '0.1' : '1') + '"' + (m.unit ? '' : ' max="100"') + ' value="' + thv + '"><span class="sm faint" data-mmu>' + (m.unit ? 's' : '%') + '</span></span></label></div>' +
          (add ? '<p class="xs faint">The metric is scored from the next evaluation run.</p>' : '<section class="kc-is"><h3 class="kcf-gt">In ' + run.id + '</h3><dl class="kc-attrs ds-dl"><dt>Average</dt><dd>' + (a == null ? '—' : fmtM(m, Math.round(a * 100) / 100)) + '</dd><dt>Status</dt><dd>' + mst(m, a) + '</dd><dt>Questions measured</dt><dd>' + n + '</dd></dl></section>') + '</div>',
          buttons: (cu && !add ? [{ label: 'Delete', cls: 'btn-g btn-d', fn: function () { U.confirm({ title: 'Delete metric?', text: '"' + esc(m.n) + '" is removed from ' + esc(apiN(RAPI)) + ' and from its results.', ok: 'Delete', danger: true, fn: function () { var L0 = D.METRICS[RAPI]; L0.splice(L0.indexOf(m), 1); U.toast('Metric deleted'); draw(); } }); } }] : []).concat([{ label: 'Cancel' }, { label: add ? 'Add metric' : 'Save', cls: 'btn-p', fn: function (sc) {
            if (cu && !U.need(sc, '#mm-n', 'Name the metric.')) return false;
            var t = parseFloat(sc.querySelector('#mm-t').value);
            if (cu) { m.n = sc.querySelector('#mm-n').value.trim(); m.d = sc.querySelector('#mm-d').value.trim(); m.by = sc.querySelector('#mm-b').value; m.op = sc.querySelector('#mm-o').value; if (add) { m.unit = sc.querySelector('#mm-u').value || undefined; m.id = 'cm' + Date.now() % 100000; D.METRICS[RAPI].push(m); } }
            if (!isNaN(t)) m.th = m.unit ? t : Math.max(0, Math.min(100, t)) / 100;
            m.req = sc.querySelector('#mm-r').getAttribute('aria-checked') === 'true';
            U.toast(add ? 'Metric added. It is scored from the next run' : 'Metric updated. Results re-scored'); draw();
          } }]),
          mount: function (sc) {
            sc.querySelector('#mm-r').onclick = function (e) { var b = e.currentTarget; b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); };
            var u = sc.querySelector('#mm-u'); if (u && add) u.onchange = function () { var s1 = u.value === 's', t = sc.querySelector('#mm-t'); sc.querySelector('[data-mmu]').textContent = s1 ? 's' : '%'; t.step = s1 ? '0.1' : '1'; t.value = s1 ? 2 : 80; if (s1) t.removeAttribute('max'); else t.max = 100; sc.querySelector('#mm-o').value = s1 ? '<=' : '>='; };
          } });
      }
      draw();
      root.querySelector('#rn').onchange = function (e) { CURRUN = e.target.value; draw(); };
      root.addEventListener('change', function (e) { var t; if ((t = e.target.closest('[data-rtgt]'))) { D.APIPASS[RAPI] = +t.value; draw(); } });
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-rapi]'))) { RAPI = b.getAttribute('data-rapi'); RF = 'all'; draw(); return; }
        if (e.target.closest('[data-madd]')) return mDlg(null);
        if ((b = e.target.closest('[data-rm]'))) return mDlg(MS(RAPI).filter(function (m) { return m.id === b.getAttribute('data-rm'); })[0]);
        if ((b = e.target.closest('[data-rf]'))) { RF = b.getAttribute('data-rf'); draw(); return; }
        if ((b = e.target.closest('[data-rq]'))) {
          var q = D.QS.filter(function (x) { return x.id === b.getAttribute('data-rq'); })[0], v = V[q.id], j = J[q.id];
          U.modal({ drawer: true, title: q.id + ' · ' + (j === 'none' ? 'Not scored' : j), sub: esc(apiN(q.api)) + ' · ' + run.id, body: '<div class="form"><section class="kc-is"><h3 class="kcf-gt">Test case</h3><dl class="kc-attrs ds-dl"><dt>Question</dt><dd>' + esc(q.q) + '</dd><dt>Expected answer</dt><dd>' + esc(q.exp) + '</dd><dt>Expected source</dt><dd class="mono sm">' + esc(q.src) + '</dd></dl></section>' + runAnswer(q, run) +
            '<section class="kc-is"><h3 class="kcf-gt">Scores</h3><div class="tbl-wrap" style="border:1px solid var(--line);border-radius:8px"><table class="tbl"><thead><tr><th>Metric</th><th class="n">Score</th><th class="n">Needs</th><th>Result</th></tr></thead><tbody>' + MS(q.api).map(function (m) { var x = v[m.id]; return '<tr' + (x == null ? ' style="opacity:.5"' : '') + '><td>' + esc(m.n) + '<div class="xs faint">' + (m.req ? 'Required' : 'Optional') + '</div></td><td class="n">' + fmtM(m, x) + '</td><td class="n faint">' + rule(m) + '</td><td>' + mst(m, x) + '</td></tr>'; }).join('') + '</tbody></table></div></section></div>',
            buttons: [{ label: 'Close' }, { label: 'Try in Explorer', cls: 'btn-p', fn: function () { tcTry(q, k); } }] });
        }
      });
    } };
  }

  Object.assign(window.L2P, { metadata: metadata, content: content, issues: issues, playground: playground, dataset: dataset, golden: golden, results: results });
})();
