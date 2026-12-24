/* Level 1 · ECP Workspace: Overview, Knowledge Bases, My Activities, Notifications, Settings, Help & Support. */
(function () {
  var D = window.ECP, U = window.UI, I = U.I, esc = U.esc;
  var F = { q: '', status: '', owner: '', upd: '', view: U.load('kbview', 'grid') };
  window.PAGER = window.PAGER || {};
  function kbLink(k) { return '#kb-' + k.id + '-overview'; }
  function kbName(id) { var k = APP.kb(id); return k ? k.name : id; }

  /* ---------- KB actions shared by L1 and L2 ---------- */
  var KBACT = window.KBACT = {
    share: function (k) { shareKb(k); },
    shareDoc: function (k, d) { shareDoc(k, d); },
    /* hdr: the menu in the page header (no Open / Manage access / Edit details); doc: on Document Detail, Share and Copy link act on that document */
    more: function (btn, k, after, hdr, doc) {
      var own = k.role === 'Owner', items = hdr ? [] : [{ label: 'Open', icon: 'arrowr', fn: function () { location.hash = 'kb-' + k.id + '-overview'; } }];
      items.push({ label: 'Share', icon: 'share', fn: function () { doc ? KBACT.shareDoc(k, doc) : KBACT.share(k); } },
        { label: 'Copy link', icon: 'link', fn: function () { copy('https://ecp.msb.com.vn/kb/' + k.id + (doc ? '/doc/' + doc.id : ''), 'Link copied'); } }, '-');
      if (!hdr) items.push({ label: 'Manage access', icon: 'lock', fn: function () { location.hash = 'kb-' + k.id + '-access'; } }, { label: 'Edit details', icon: 'edit', fn: function () { KBACT.edit(k, after); } });
      items.push({ label: k.status === 'Inactive' ? 'Activate' : 'Deactivate', icon: 'eye', fn: function () { k.status = k.status === 'Inactive' ? 'Active' : 'Inactive'; U.toast(k.name + ' is now ' + k.status.toLowerCase()); (after || APP.rerender)(); } });
      if (own) {
        items.push({ label: 'Delete', icon: 'trash', danger: true, fn: function () { U.confirm({ title: 'Delete Knowledge Base?', text: '"' + esc(k.name) + '" and all its documents, knowledge and versions will be deleted for everyone. This cannot be undone.', ok: 'Delete', danger: true, fn: function () { D.KBS.splice(D.KBS.indexOf(k), 1); U.toast('Knowledge Base deleted'); location.hash === '#knowledge-bases' ? APP.rerender() : (location.hash = 'knowledge-bases'); } }); } });
      } else {
        items.push({ label: 'Leave Knowledge Base', icon: 'logout', danger: true, fn: function () { U.confirm({ title: 'Leave Knowledge Base?', text: 'You will lose access to "' + esc(k.name) + '" until the owner invites you again.', ok: 'Leave', danger: true, fn: function () { D.KBS.splice(D.KBS.indexOf(k), 1); U.toast('You left ' + k.name); location.hash === '#knowledge-bases' ? APP.rerender() : (location.hash = 'knowledge-bases'); } }); } });
      }
      U.menu(btn, items);
    },
    edit: function (k, after) {
      /* metadata rows are [field key, value]; fields and formats come from D.KBFIELDS (Metadata Definition › Knowledge Base fields) */
      var mt = (k.kmeta || []).map(function (m) { return m.slice(); }), newFor = null, DT = ['Text', 'Number', 'Date', 'Boolean', 'Enum', 'List'];
      D.KBFIELDS.forEach(function (f) { if (f.sys && !mt.some(function (m) { return m[0] === f.k; })) mt.push([f.k, '']); });
      function fld(key) { return D.KBFIELDS.filter(function (f) { return f.k === key; })[0]; }
      function ctl(f, v, i) {
        var a = ' data-mv="' + i + '" aria-label="Value of ' + esc(f ? f.n : 'field') + '"';
        if (!f) return '<input class="inp" disabled placeholder="Select a field first"' + a + '>';
        if (f.t === 'Enum' || f.t === 'Boolean') return '<select class="sel"' + a + '><option value="">Select…</option>' + (f.t === 'Enum' ? f.opts.map(function (o) { return [o, o]; }) : [['true', 'Yes'], ['false', 'No']]).map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
        return '<input class="inp"' + a + ' type="' + (f.t === 'Date' ? 'date' : f.t === 'Number' ? 'number' : 'text') + '" value="' + esc(v) + '" placeholder="' + (f.t === 'List' ? 'Separate values with commas' : 'Enter value') + '">';
      }
      function mrows() {
        return '<div class="mtbl-r h"><span>Field name</span><span>Value</span><span></span></div>' + mt.map(function (m, i) {
          var f = fld(m[0]), used = mt.map(function (x, j) { return j === i ? '' : x[0]; });
          var list = D.KBFIELDS.filter(function (x) { return x.k === m[0] || (!x.sys && used.indexOf(x.k) === -1); });
          return '<div class="mtbl-r"><div><select class="sel" data-mf="' + i + '" aria-label="Field name"' + (f && f.sys ? ' disabled' : '') + '>' + (f ? '' : '<option value="">Select a field</option>') + list.map(function (x) { return '<option value="' + x.k + '"' + (x.k === m[0] ? ' selected' : '') + '>' + esc(x.n) + (x.req ? ' *' : '') + '</option>'; }).join('') + (f && f.sys ? '' : '<option value="__new">+ New field…</option>') + '</select>' +
            (f ? '<span class="xs faint">' + f.t + (f.req ? ' · Required' : ' · Optional') + (f.sys ? ' · Common' : '') + '</span>' : '') + '</div>' +
            '<div>' + ctl(f, m[1], i) + '<span class="ferr" data-merr="' + i + '"></span></div>' +
            '<div>' + (f && f.sys ? '<span class="lockb" title="Common field. It cannot be removed.">' + I('lock') + '</span>' : '<button type="button" class="btn btn-g btn-i btn-sm" data-mrm="' + i + '" aria-label="Remove field">' + I('x') + '</button>') + '</div></div>';
        }).join('');
      }
      function nform() {
        return newFor == null ? '' : '<div class="mnew"><div><b>New metadata field</b><div class="xs muted">Added to Metadata Definition › Knowledge Base fields, so other Knowledge Bases can use it too.</div></div>' +
          '<div class="form-2"><label class="fld">Field name<input class="inp" id="nf-n" placeholder="e.g. Approval level"></label><label class="fld">Key<span class="hint">Used in APIs and filters</span><input class="inp mono" id="nf-k" placeholder="approval_level"></label></div>' +
          '<div class="form-2"><label class="fld">Data type<select class="sel" id="nf-t">' + DT.map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select></label><div class="fld"><span>Required</span><div class="row" style="height:36px"><button type="button" class="switch" role="switch" id="nf-r" aria-checked="false" aria-label="Required"></button><span class="xs faint">Every Knowledge Base must fill it</span></div></div></div>' +
          '<label class="fld" data-nfo hidden>Options<span class="hint">One per line</span><textarea class="ta" id="nf-o"></textarea></label>' +
          '<label class="fld">Description<textarea class="ta" id="nf-d" placeholder="Explain what to enter"></textarea></label>' +
          '<div class="row" style="justify-content:flex-end;gap:8px"><button type="button" class="btn btn-sm" data-nfx>Cancel</button><button type="button" class="btn btn-p btn-sm" data-nfok>Add field</button></div></div>';
      }
      function key(n) { return n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }
      U.modal({ wide: true, title: 'Edit information', sub: esc(k.name), body: '<div class="form"><label class="fld">Name<input class="inp" id="ke-n" value="' + esc(k.name) + '"></label><label class="fld">Description<textarea class="ta" id="ke-d">' + esc(k.desc) + '</textarea></label>' +
        '<div class="form-2 fa"><div class="fld"><span class="row" style="gap:4px">Knowledge domain<span class="tipi" tabindex="0" role="img" aria-label="Đây là chế độ cấu hình Knowledge Base." data-tip="Đây là chế độ cấu hình Knowledge Base.">' + I('help') + '</span></span><select class="sel" id="ke-dm" aria-label="Knowledge domain">' + D.KB_DOMAINS.map(function (x) { return '<option' + (x === (k.domain || D.KB_DOMAINS[0]) ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></div>' +
        '<label class="fld">Tags<input class="inp" id="ke-t" value="' + esc(k.tags.join(', ')) + '" placeholder="e.g. Tín dụng, KHDN"><span class="hint">Separate tags with commas</span></label></div>' +
        (k.general === 'workspace' && k.role === 'Owner' ? '<label class="fld">Permission for everyone in the workspace<select class="sel" id="ke-p">' + PERMS.slice().reverse().map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === (k.genPerm || 'view') ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select><span class="hint">People added individually keep the higher of the two permissions.</span></label>' : '') +
        '<div class="fld fcol"><span>Metadata</span><span class="hint">Fields and formats come from Metadata Definition › Knowledge Base fields. Common fields are required for every Knowledge Base and cannot be removed.</span><div class="mtbl" data-mrows>' + mrows() + '</div><div data-mnew></div><button type="button" class="btn btn-sm" data-madd style="align-self:flex-start">' + I('plus') + 'Add field</button></div></div>',
        buttons: [{ label: 'Cancel' }, { label: 'Save', cls: 'btn-p', fn: function (sc) {
          if (!U.need(sc, '#ke-n', 'Name is required.')) return false;
          var bad = null;
          mt.forEach(function (m, i) { var f = fld(m[0]), el = sc.querySelector('[data-mv="' + i + '"]'), e = sc.querySelector('[data-merr="' + i + '"]'), miss = f && f.req && !String(m[1]).trim(); e.textContent = miss ? f.n + ' is required.' : ''; el.classList.toggle('is-err', !!miss); if (miss && bad == null) bad = el; });
          if (bad) { bad.focus(); return false; }
          k.name = sc.querySelector('#ke-n').value.trim(); k.desc = sc.querySelector('#ke-d').value.trim(); k.domain = sc.querySelector('#ke-dm').value; k.tags = sc.querySelector('#ke-t').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean); if (sc.querySelector('#ke-p')) k.genPerm = sc.querySelector('#ke-p').value;
          k.kmeta = mt.filter(function (m) { return m[0]; }).map(function (m) { return [m[0], String(m[1]).trim()]; });
          k.updated = D.NOW.toISOString(); U.toast('Information saved'); (after || APP.rerender)();
        } }],
        mount: function (sc) {
          var box = sc.querySelector('[data-mrows]'), nb = sc.querySelector('[data-mnew]'), auto = true;
          function draw() { box.innerHTML = mrows(); nb.innerHTML = nform(); auto = true; }
          sc.addEventListener('input', function (e) { var t = e.target; if (t.dataset.mv) { mt[+t.dataset.mv][1] = t.value; t.classList.remove('is-err'); sc.querySelector('[data-merr="' + t.dataset.mv + '"]').textContent = ''; } if (t.id === 'nf-n' && auto) sc.querySelector('#nf-k').value = key(t.value); if (t.id === 'nf-k') auto = false; });
          sc.addEventListener('change', function (e) {
            var t = e.target;
            if (t.dataset.mv) mt[+t.dataset.mv][1] = t.value;
            if (t.dataset.mf) { var i = +t.dataset.mf; if (t.value === '__new') { newFor = i; draw(); sc.querySelector('#nf-n').focus(); } else { mt[i] = [t.value, '']; draw(); } }
            if (t.id === 'nf-t') sc.querySelector('[data-nfo]').hidden = t.value !== 'Enum';
          });
          sc.addEventListener('click', function (e) {
            var b;
            if (e.target.closest('[data-madd]')) { mt.push(['', '']); draw(); box.querySelector('[data-mf="' + (mt.length - 1) + '"]').focus(); }
            if ((b = e.target.closest('[data-mrm]'))) { var i = +b.getAttribute('data-mrm'); mt.splice(i, 1); if (newFor === i) newFor = null; else if (newFor > i) newFor--; draw(); }
            if ((b = e.target.closest('#nf-r'))) b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true');
            if (e.target.closest('[data-nfx]')) { newFor = null; draw(); }
            if (e.target.closest('[data-nfok]')) {
              if (!U.need(sc, '#nf-n', 'Field name is required.')) return;
              var n = sc.querySelector('#nf-n').value.trim(), kk = sc.querySelector('#nf-k').value.trim() || key(n), t = sc.querySelector('#nf-t').value;
              if (fld(kk)) { var ki = sc.querySelector('#nf-k'); ki.value = kk; ki.classList.add('is-err'); ki.focus(); U.toast('A field with the key "' + kk + '" already exists'); return; }
              var f = { n: n, k: kk, t: t, req: sc.querySelector('#nf-r').getAttribute('aria-checked') === 'true', d: sc.querySelector('#nf-d').value.trim() };
              if (t === 'Enum') { f.opts = sc.querySelector('#nf-o').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean); if (!f.opts.length) return U.need(sc, '#nf-o', 'Add at least one option.'); }
              D.KBFIELDS.push(f); D.CLOG.unshift({ at: D.NOW.toISOString(), by: D.ME, act: 'Added', obj: 'Metadata', target: 'KB field ' + n, v: 'Unpublished' });
              mt[newFor] = [kk, '']; newFor = null; draw(); U.toast('Field "' + n + '" added to Metadata Definition');
            }
          });
        } });
    },
    create: function () {
      U.modal({ title: 'Create Knowledge Base', sub: 'You will be the owner. You can add documents and invite people next.', body:
        '<div class="form"><label class="fld">Name<input class="inp" id="kc-n" placeholder="e.g. Quy định bảo lãnh ngân hàng" maxlength="80"></label>' +
        '<label class="fld">Description<textarea class="ta" id="kc-d" placeholder="What knowledge does this KB hold and who is it for?"></textarea></label>' +
        '<label class="fld">Tags<input class="inp" id="kc-t" placeholder="Tín dụng, KHDN"></label>' +
        '<div class="fld kb-sf"><span>Access scope</span><div class="kb-scope" role="radiogroup" aria-label="Access scope">' +
          [['workspace', 'users', 'Workspace', 'Anyone in ' + esc(D.WS[U.user(D.ME).ws]) + ' can open this Knowledge Base and all its documents.'], ['restricted', 'lock', 'Restricted', 'Only the people and agents you add can open this Knowledge Base.']].map(function (o) { return '<label class="kb-sc"><input type="radio" name="kc-g" value="' + o[0] + '"' + (o[0] === 'restricted' ? ' checked' : '') + '><span class="ico-sq">' + I(o[1]) + '</span><span class="grow"><b class="sm">' + o[2] + '</b><span class="xs muted">' + o[3] + '</span></span></label>'; }).join('') +
        '</div><label class="fld kb-wsp" style="display:none"><span>Permission for everyone in the workspace</span><select class="sel" id="kc-p">' + PERMS.slice().reverse().map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select><span class="hint">You can change this later in Edit information.</span></label><span class="hint">You can change this later in Share.</span></div></div>',
        mount: function (sc) { sc.addEventListener('change', function (e) { if (e.target.name === 'kc-g') sc.querySelector('.kb-wsp').style.display = e.target.value === 'workspace' ? '' : 'none'; }); },
        buttons: [{ label: 'Cancel' }, { label: 'Create', cls: 'btn-p', fn: function (sc) {
          if (!U.need(sc, '#kc-n', 'Give the Knowledge Base a name.')) return false;
          var id = 'kb' + (Date.now() % 100000), tags = sc.querySelector('#kc-t').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
          D.KBS.unshift({ id: id, domain: D.KB_DOMAINS[0], code: 'KB_' + String(Math.max.apply(null, D.KBS.map(function (x) { return +x.code.slice(3); })) + 1).padStart(6, '0'), name: sc.querySelector('#kc-n').value.trim(), desc: sc.querySelector('#kc-d').value.trim() || 'No description yet.', tags: tags, icon: 'db', tone: 't1', general: sc.querySelector('[name="kc-g"]:checked').value, genPerm: sc.querySelector('#kc-p').value, status: 'Active', ver: 'v0', owner: D.ME, role: 'Owner', updated: D.NOW.toISOString(), created: D.NOW.toISOString(), accessed: D.NOW.toISOString(), docs: 0, chunks: 0, ents: 0, rels: 0, lang: 'Vietnamese', fresh: true });
          D.DOCS[id] = [];
          D.ACT.unshift({ at: D.NOW.toISOString(), kb: id, by: D.ME, type: 'Edit', t: 'Created Knowledge Base' });
          U.toast('Knowledge Base created'); location.hash = 'kb-' + id + '-overview';
        } }] });
    }
  };
  function copy(text, msg) {
    try { navigator.clipboard.writeText(text).then(function () { U.toast(msg); }, function () { U.toast('Copy this link: ' + text); }); } catch (e) { U.toast('Copy this link: ' + text); }
  }
  window.COPY = copy;

  /* ---------- Platform Overview: knowledge totals, what needs attention, evaluation and recent activity, for the KBs the user can access ---------- */
  var PER = 30;
  var DAY = 86400000;
  function sum(a, f) { return a.reduce(function (s, x) { return s + f(x); }, 0); }
  function stats() {
    var kbs = D.KBS, ids = {}; kbs.forEach(function (k) { ids[k.id] = 1; });
    var docs = 0, failed = [];
    kbs.forEach(function (k) { (D.DOCS[k.id] || []).forEach(function (d) { docs++; if (d.status === 'Failed') failed.push({ k: k, d: d }); }); });
    var iss = kbs.map(function (k) {
      var a = k.id === 'credit' ? ['high', 'medium', 'low'].map(function (s) { return D.ISSUES.filter(function (x) { return !x.done && x.sev === s; }).length; }) : D.ISSUE_KB[k.id] || [0, 0, 0];
      return { k: k, a: a, n: a[0] + a[1] + a[2] };
    }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; });
    var ev = kbs.map(function (k) { var e = k.id === 'credit' && window.EVALSUM ? window.EVALSUM() : D.EVAL_KB[k.id]; return e ? { k: k, e: e } : null; }).filter(Boolean);
    /* SLA: only KBs with a configured threshold count; a job is over SLA when its queue wait or its run time exceeds the threshold */
    var slaKbs = kbs.filter(function (k) { return D.SLA[k.id]; }), late = D.INFLIGHT.filter(function (j) { return ids[j.kb] && D.SLA[j.kb]; }).map(function (j) {
      var t = D.SLA[j.kb], wait = (j.started == null ? j.queued : j.queued - j.started), run = j.started == null ? 0 : j.started;
      return wait > t.wait ? { j: j, why: 'Waiting in queue ' + wait + ' min', lim: 'SLA ' + t.wait + ' min' } : run > t.run ? { j: j, why: 'Running for ' + run + ' min', lim: 'SLA ' + t.run + ' min' } : null;
    }).filter(Boolean);
    return { kbs: kbs, docs: docs, failed: failed, iss: iss, ev: ev, slaKbs: slaKbs, late: late, ents: sum(kbs, function (k) { return k.ents; }), rels: sum(kbs, function (k) { return k.rels; }) };
  }
  function kbGroups(list) {
    var by = {}; list.forEach(function (x) { (by[x.k.id] = by[x.k.id] || { k: x.k, xs: [] }).xs.push(x); });
    return Object.keys(by).map(function (id) { return by[id]; }).sort(function (a, b) { return b.xs.length - a.xs.length; });
  }
  function kbHead(k, n) { return '<div class="row"><span class="kb-ico ' + k.tone + '">' + I(k.icon) + '</span><b class="grow trunc">' + esc(k.name) + '</b><span class="muted sm">' + n + '</span></div>'; }
  function goJobs(sc) { sc.addEventListener('click', function (e) { var b = e.target.closest('[data-gojobs]'); if (b) { var q = b.getAttribute('data-gojobs').split(':'); window.L2U.cTab(q[1]); location.hash = 'kb-' + q[0] + '-construction'; } }); }
  function failedDrawer(S) {
    U.modal({ drawer: true, title: 'Failed jobs · ' + S.failed.length, sub: 'Documents that failed during processing', body: S.failed.length ? kbGroups(S.failed).map(function (g) {
      return '<section class="dsec">' + kbHead(g.k, g.xs.length) + '<div class="dsec-b">' + g.xs.map(function (x) { return '<div class="sm"><div class="trunc">' + esc(x.d.name) + '</div>' + (x.d.err ? '<div class="xs" style="color:var(--err)">' + esc(x.d.err) + '</div>' : '') + '</div>'; }).join('') +
        '<div><button type="button" class="btn btn-sm" data-gojobs="' + g.k.id + ':history">' + I('layers') + 'View failed jobs</button></div></div></section>';
    }).join('') : '<div class="empty"><b>No failed jobs</b><span class="sm">All documents were processed successfully.</span></div>', mount: goJobs });
  }
  function slaDrawer(S) {
    U.modal({ drawer: true, title: 'Jobs exceeding SLA · ' + S.late.length, sub: 'Queue wait or run time above the SLA set on ' + S.slaKbs.length + ' of ' + S.kbs.length + ' Knowledge Bases', body: S.late.length ? kbGroups(S.late.map(function (x) { return { k: APP.kb(x.j.kb), x: x }; })).map(function (g) {
      return '<section class="dsec">' + kbHead(g.k, g.xs.length) + '<div class="dsec-b">' + g.xs.map(function (y) { return '<div class="sm"><div class="trunc"><span class="mono xs faint">' + y.x.j.id + '</span> ' + esc(y.x.j.name) + '</div><div class="xs" style="color:var(--warn)">' + y.x.why + ' · ' + y.x.lim + '</div></div>'; }).join('') +
        '<div><button type="button" class="btn btn-sm" data-gojobs="' + g.k.id + ':running">' + I('layers') + 'View running jobs</button></div></div></section>';
    }).join('') : '<div class="empty"><b>All jobs are within SLA</b></div>', mount: goJobs });
  }
  function issueDrawer(S) {
    var open = sum(S.iss, function (x) { return x.n; });
    U.modal({ drawer: true, title: 'Open quality issues · ' + open, sub: 'Unresolved AI Issues by Knowledge Base', body: S.iss.length ? '<div class="list qlist">' + S.iss.map(function (x) {
      var top = x.a[0] ? 'high' : x.a[1] ? 'medium' : 'low';
      return '<a class="li" href="#kb-' + x.k.id + '-issues" data-sev="' + top + '"><span class="kb-ico ' + x.k.tone + '">' + I(x.k.icon) + '</span><div class="grow"><div class="sm trunc">' + esc(x.k.name) + '</div><div class="row xs" style="gap:10px;margin-top:2px">' + ['high', 'medium', 'low'].map(function (s, i) { return x.a[i] ? '<span class="sev ' + s + '">' + x.a[i] + ' ' + s + '</span>' : ''; }).join('') + '</div></div><b class="sm">' + x.n + '</b><span class="faint">' + I('chevr') + '</span></a>';
    }).join('') + '</div>' : '<div class="empty"><b>No open issues</b></div>',
      mount: function (sc) { sc.addEventListener('click', function (e) { var a = e.target.closest('[data-sev]'); if (a && window.ISSEV) window.ISSEV(a.getAttribute('data-sev')); }); } });
  }
  function overview() {
    var S = stats();
    if (!S.kbs.length) return { title: 'Overview', crumbs: [['Overview']], html: '<div class="page-h"><div><h1>Overview</h1></div></div><div class="panel empty" style="padding:48px"><span class="ico-sq acc" style="width:40px;height:40px">' + I('db') + '</span><b>No Knowledge Bases yet</b><span class="sm">Create a Knowledge Base or ask a colleague to share one with you.</span><button type="button" class="btn btn-p btn-sm" data-create style="margin-top:6px">' + I('plus') + 'Create Knowledge Base</button></div>', mount: function (root) { root.querySelector('[data-create]').onclick = KBACT.create; } };
    var addP = sum(D.SERIES.slice(0, PER), function (x) { return x.p; }), newKb = S.kbs.filter(function (k) { return (D.NOW - new Date(k.created)) / DAY <= PER; }).length, per = 'in last ' + PER + ' days';
    function kpi(icon, label, val, n, w) { return '<a class="panel kpi" href="#knowledge-bases"><span class="ico-sq acc">' + I(icon) + '</span><span class="l">' + label + '</span><span class="v">' + U.num(val) + '</span><span class="s">' + (n ? '<b class="up">+' + U.num(n) + '</b> ' + w + ' ' + per : '<span class="faint">No change ' + per + '</span>') + '</span></a>'; }
    var open = sum(S.iss, function (x) { return x.n; }), high = sum(S.iss, function (x) { return x.a[0]; });
    function att(key, tone, icon, title, desc, n, note) { return '<button type="button" class="att" data-att="' + key + '"><span class="ico-sq ' + (n ? tone : 'ok') + '">' + I(n ? icon : 'check') + '</span><span class="att-t"><b>' + title + '</b><span class="xs muted">' + desc + '</span>' + (note ? '<span class="xs faint">' + note + '</span>' : '') + '</span><span class="att-n' + (n ? ' ' + tone : '') + '">' + U.num(n) + '</span><span class="faint">' + I('chevr') + '</span></button>'; }
    var atts = [att('failed', 'err', 'alert', 'Failed jobs', 'Documents failed during processing', S.failed.length)];
    if (S.slaKbs.length) atts.push(att('sla', 'warn', 'clock', 'Jobs exceeding SLA', 'Queue wait or run time over the SLA', S.late.length, 'SLA set on ' + S.slaKbs.length + ' of ' + S.kbs.length + ' KBs'));
    atts.push(att('issues', high ? 'err' : 'warn', 'shieldc', 'Open quality issues', 'Unresolved issues to review', open, high ? high + ' high severity' : ''));
    var h = '<div class="page-h"><div><h1>Overview</h1><p>Knowledge you can access across ' + S.kbs.length + ' Knowledge Bases.</p></div><div class="acts ov-acts"><label class="per-sel"><span class="sr">Period</span>' + I('clock') + '<select class="sel" data-per aria-label="Period">' + [7, 30, 90].map(function (n) { return '<option value="' + n + '"' + (PER === n ? ' selected' : '') + '>Last ' + n + ' days</option>'; }).join('') + '</select></label><button type="button" class="btn btn-p" data-create>' + I('plus') + '<span class="l-full">Create Knowledge Base</span><span class="l-short">Create KB</span></button></div></div>' +
      '<div class="kpis">' + kpi('db', 'Knowledge Bases', S.kbs.length, newKb, 'new') + kpi('file', 'Documents', S.docs, addP, 'processed') + kpi('graph', 'Entities', S.ents, Math.round(addP * 5.4), 'extracted') + kpi('link', 'Relationships', S.rels, Math.round(addP * 3.1), 'extracted') + '</div>' +
      '<section class="panel attn"><div class="panel-h"><div class="grow"><h2 class="sec">Needs attention</h2><div class="xs faint">Current state, not affected by the period</div></div></div><div class="att-row c' + atts.length + '">' + atts.join('') + '</div></section>' +
      '<div class="grid-11">' +
        '<section class="panel"><div class="panel-h"><h2 class="sec grow">Knowledge quality</h2>' + (S.ev.length ? '<a class="btn btn-g btn-sm" href="#kb-' + S.ev.slice().sort(function (a, b) { return a.e.at < b.e.at ? 1 : -1; })[0].k.id + '-results">View evaluation' + I('arrowr') + '</a>' : '') + '</div>' + quality(S) + '</section>' +
        '<section class="panel"><div class="panel-h"><h2 class="sec grow">Recent activities</h2><a class="btn btn-g btn-sm" href="#activities">View all' + I('arrowr') + '</a></div><div class="list">' + feed() + '</div></section>' +
      '</div>';
    return { title: 'Overview', crumbs: [['Overview']], html: h, mount: function (root) {
      root.querySelector('[data-per]').addEventListener('change', function (e) { PER = +e.target.value; APP.rerender(); });
      root.addEventListener('click', function (e) {
        var b;
        if (e.target.closest('[data-create]')) return KBACT.create();
        if ((b = e.target.closest('[data-att]'))) { var t = b.getAttribute('data-att'); return t === 'failed' ? failedDrawer(S) : t === 'sla' ? slaDrawer(S) : issueDrawer(S); }
      });
    } };
  }
  var EVF = new Intl.DateTimeFormat(window.LOC, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
  function quality(S) {
    var ep = sum(S.ev, function (x) { return x.e.pass; }), et = sum(S.ev, function (x) { return x.e.total; }), rate = et ? Math.round(ep / et * 100) : null;
    if (rate == null) return '<div class="panel-b"><div class="empty"><span class="ico-sq">' + I('flask') + '</span><b>Not evaluated</b><span class="sm">None of your Knowledge Bases has been evaluated yet. Run an evaluation from a Knowledge Base\'s Evaluation module.</span></div></div>';
    var last = S.ev.reduce(function (m, x) { return !m || x.e.at > m ? x.e.at : m; }, null), r = 46, c = 2 * Math.PI * r, tone = rate >= 70 ? 'var(--ok)' : 'var(--warn)';
    return '<div class="panel-b evq"><div class="evq-top"><div class="ring" role="img" aria-label="Pass rate ' + rate + '%"><svg viewBox="0 0 108 108"><circle cx="54" cy="54" r="' + r + '" fill="none" stroke="var(--sunken)" stroke-width="9"/><circle cx="54" cy="54" r="' + r + '" fill="none" stroke="' + tone + '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (c * rate / 100) + ' ' + c + '" transform="rotate(-90 54 54)"/></svg><span><b>' + rate + '%</b><span class="xs muted">Pass rate</span></span></div>' +
      '<div class="evq-s"><div class="evq-n">' + ep + ' / ' + et + '</div><div class="sm muted">Questions passed</div><div class="xs faint row" style="gap:6px;margin-top:10px">' + I('clock') + 'Last evaluation: ' + EVF.format(new Date(last)) + '</div><div class="xs faint" style="margin-top:4px">Latest run of ' + S.ev.length + ' of ' + S.kbs.length + ' Knowledge Bases</div></div></div>' +
      '<div class="list qlist">' + S.ev.map(function (x) { return '<a class="li" href="#kb-' + x.k.id + '-results"><span class="grow sm trunc">' + esc(x.k.name) + '</span><span class="xs faint">' + x.e.run + '</span><span class="sm" style="min-width:42px;text-align:right">' + x.e.pass + '/' + x.e.total + '</span><span class="faint">' + I('chevr') + '</span></a>'; }).join('') + '</div></div>';
  }
  var FICON = { 'Job failed': 'alert', 'Job completed': 'refresh', 'Construction completed': 'layers', 'Document uploaded': 'upload', 'Issue detected': 'shieldc', 'Issue resolved': 'check', 'Evaluation completed': 'flask' };
  function feed() {
    var ids = {}; D.KBS.forEach(function (k) { ids[k.id] = 1; });
    var list = D.FEED.filter(function (a) { return ids[a.kb] && FICON[a.type]; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 5);
    if (!list.length) return '<div class="empty sm"><b>No recent activity</b><span>Activity in your Knowledge Bases will appear here.</span></div>';
    return list.map(function (a) {
      return '<a class="li act" href="#kb-' + a.kb + '-' + a.go + '"' + (a.go === 'construction' ? ' data-hist' : '') + '><span class="ico-sq ' + a.pill[0] + '">' + I(FICON[a.type]) + '</span><div class="grow"><div class="sm trunc">' + esc(a.t) + '</div><div class="xs faint trunc">' + esc(kbName(a.kb)) + ' · ' + U.rel(a.at) + '</div></div><span class="pill ' + a.pill[0] + '">' + a.pill[1] + '</span></a>';
    }).join('');
  }
  document.addEventListener('click', function (e) { var a = e.target.closest('a[data-hist]'); if (a && window.L2U) window.L2U.cTab('history'); });
  var TYPEI = { Edit: 'edit', Upload: 'upload', Publish: 'send', Correction: 'shieldc', Evaluation: 'flask', View: 'eye', Access: 'lock', Processing: 'layers' };


  /* ---------- Knowledge Bases ---------- */
  function within(iso, f) { var m = { d1: 1440, d7: 10080, d30: 43200 }[f]; return !m || (D.NOW - new Date(iso)) / 60000 <= m; }
  function filtered() {
    var q = F.q.toLowerCase();
    return D.KBS.filter(function (k) {
      return (!q || (k.name + ' ' + k.desc + ' ' + k.tags.join(' ')).toLowerCase().indexOf(q) !== -1) && (!F.status || k.status === F.status) &&
        (!F.owner || (F.owner === 'me' ? k.owner === D.ME : F.owner === 'shared' ? k.owner !== D.ME : k.owner === F.owner)) && within(k.updated, F.upd);
    });
  }
  function kbCard(k) {
    return '<article class="kbc" data-open="' + k.id + '" tabindex="0" aria-label="' + esc(k.name) + '"><div class="kbc-top"><span class="kb-ico lg ' + k.tone + '">' + I(k.icon) + '</span><span class="grow"></span>' + U.st(k.status) + '<button type="button" class="btn btn-g btn-i btn-sm" data-kbm="' + k.id + '" aria-label="More actions for ' + esc(k.name) + '">' + I('more') + '</button></div>' +
      '<h3>' + esc(k.name) + '</h3><p class="desc">' + esc(k.desc) + '</p><div class="tags">' + k.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<span class="xs faint kbc-meta">' + U.num(k.docs || 0) + ' documents · <span class="ver">' + k.ver + '</span></span>' +
      '<div class="foot">' + U.av(k.owner, true) + '<span class="trunc" style="color:var(--fg-2)">' + esc(U.user(k.owner).name) + '</span><span>·</span><span class="trunc">' + U.rel(k.updated) + '</span><span class="grow"></span><span class="btn btn-sm kbc-go" aria-hidden="true">Open</span></div></article>';
  }
  function kbList(list) {
    return '<div class="panel"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Name</th><th>Status</th><th>Version</th><th>Owner</th><th>Your role</th><th class="n">Documents</th><th>Updated</th><th><span class="sr">Actions</span></th></tr></thead><tbody>' + list.map(function (k) {
      return '<tr class="click" data-open="' + k.id + '"><td style="min-width:280px"><div class="row" style="gap:10px"><span class="kb-ico ' + k.tone + '">' + I(k.icon) + '</span><div class="grow"><div class="ttl trunc">' + esc(k.name) + '</div><div class="xs faint trunc" style="max-width:380px">' + esc(k.desc) + '</div></div></div></td><td>' + U.st(k.status) + '</td><td><span class="ver">' + k.ver + '</span></td><td>' + U.who(k.owner) + '</td><td class="muted">' + (k.role === 'Workspace' ? 'Workspace member' : k.role) + '</td><td class="n">' + U.num(k.docs) + '</td><td class="muted" style="white-space:nowrap">' + U.rel(k.updated) + '</td><td class="act"><button type="button" class="btn btn-g btn-i btn-sm" data-kbm="' + k.id + '" aria-label="More actions">' + I('more') + '</button></td></tr>';
    }).join('') + '</tbody></table></div></div>';
  }
  function owners() { var s = {}; D.KBS.forEach(function (k) { s[k.owner] = 1; }); return Object.keys(s); }
  /* hero illustration: an original knowledge-graph motif in the MSB palette */
  /* hero illustration: a knowledge graph on a sphere that turns slowly; drag to rotate it. Static when reduced motion is on. */
  function heroArt() { return '<svg class="kbh-art" viewBox="-180 -100 360 200" data-g3d aria-hidden="true"></svg>'; }
  function spin(svg) {
    var NS = 'http://www.w3.org/2000/svg', N = 22, P = [], E = [], seen = {}, i, j, cls = ['c1', 'c2', 'c4', 'c1', 'c3', 'c4', 'c2'];
    for (i = 0; i < N; i++) { var y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), t = i * 2.39996; P.push({ x: Math.cos(t) * r, y: y, z: Math.sin(t) * r, c: cls[i % cls.length], s: i % 5 === 2 ? 8 : i % 3 ? 4.5 : 6 }); }
    P.forEach(function (a, i) { P.map(function (b, j) { return [j, (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y) + (a.z - b.z) * (a.z - b.z)]; }).sort(function (u, v) { return u[1] - v[1]; }).slice(1, 3).forEach(function (q) { var k = Math.min(i, q[0]) + '-' + Math.max(i, q[0]); if (!seen[k]) { seen[k] = 1; E.push([i, q[0]]); } }); });
    var ring = document.createElementNS(NS, 'ellipse'); ring.setAttribute('class', 'orbit'); ring.setAttribute('rx', 150); ring.setAttribute('ry', 34); svg.appendChild(ring);
    var L = E.map(function () { var l = document.createElementNS(NS, 'line'); svg.appendChild(l); return l; });
    var C = P.map(function (p) { var c = document.createElementNS(NS, 'circle'); c.setAttribute('class', p.c + (p.s === 8 ? ' hub' : '')); svg.appendChild(c); return c; });
    var ang = .6, tilt = .38, R = 86, drag = null, still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function frame() {
      var ca = Math.cos(ang), sa = Math.sin(ang), ct = Math.cos(tilt), st = Math.sin(tilt);
      var Q = P.map(function (p) { var x = p.x * ca + p.z * sa, z = -p.x * sa + p.z * ca, y = p.y * ct - z * st; z = p.y * st + z * ct; var f = 3.2 / (3.2 - z); return { x: x * R * f, y: y * R * f, z: z, f: f }; });
      E.forEach(function (e, k) { var a = Q[e[0]], b = Q[e[1]]; L[k].setAttribute('x1', a.x.toFixed(1)); L[k].setAttribute('y1', a.y.toFixed(1)); L[k].setAttribute('x2', b.x.toFixed(1)); L[k].setAttribute('y2', b.y.toFixed(1)); L[k].style.opacity = (.35 + .45 * ((a.z + b.z) / 4 + .5)).toFixed(2); });
      Q.map(function (q, k) { return k; }).sort(function (u, v) { return Q[u].z - Q[v].z; }).forEach(function (k) { var q = Q[k], c = C[k]; c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); c.setAttribute('r', (P[k].s * q.f).toFixed(1)); c.style.opacity = (.45 + .55 * (q.z / 2 + .5)).toFixed(2); svg.appendChild(c); });
    }
    function loop() { if (!svg.isConnected) return; if (!drag) ang += .0045; frame(); requestAnimationFrame(loop); }
    svg.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; svg.setPointerCapture(e.pointerId); });
    svg.addEventListener('pointermove', function (e) { if (!drag) return; ang += (e.clientX - drag.x) * .01; tilt = Math.max(-1.2, Math.min(1.2, tilt + (e.clientY - drag.y) * .01)); drag = { x: e.clientX, y: e.clientY }; if (still) frame(); });
    svg.addEventListener('pointerup', function () { drag = null; });
    frame(); if (!still) requestAnimationFrame(loop);
  }
  function kbs() {
    var sum = function (f) { return D.KBS.reduce(function (a, k) { return a + (k[f] || 0); }, 0); };
    var stats = [['Knowledge Bases', D.KBS.length], ['Documents', sum('docs')], ['Entities', sum('ents')], ['Relationships', sum('rels')]], me = U.user(D.ME).name.split(' ').pop();
    var h = '<div class="page-h kbp-h"><h1>Context Platform</h1><label class="search kbp-q"><span class="sr">Search Knowledge Bases</span>' + I('search') + '<input class="inp" id="kb-q" placeholder="Search Knowledge Bases" value="' + esc(F.q) + '" autocomplete="off"></label>' +
      '<div class="acts ov-acts"><button type="button" class="btn btn-p" data-create>' + I('plus') + '<span class="l-full">Create Knowledge Base</span><span class="l-short">Create KB</span></button></div></div>' +
      '<section class="kbh-hero"><div class="kbh-copy"><h2>Hi ' + esc(me) + ', <span>welcome back.</span></h2><p>Open a Knowledge Base to manage its sources, check quality and test answers.</p>' +
        '<div class="kbh-recent"><span class="xs muted">Recently updated</span><div class="kbh-rcs">' + D.KBS.slice().sort(function (a, b) { return a.updated < b.updated ? 1 : -1; }).slice(0, 3).map(function (k) {
          return '<a class="kbh-rc" href="#kb-' + k.id + '-overview"><span class="kb-ico ' + k.tone + '">' + I(k.icon) + '</span><span class="grow" style="min-width:0"><b class="sm trunc">' + esc(k.name) + '</b><span class="xs faint">' + U.rel(k.updated) + '</span></span></a>';
        }).join('') + '</div></div></div>' + heroArt() +
      '<dl class="kbh-stats">' + stats.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + U.num(x[1]) + '</dd></div>'; }).join('') + '</dl></section>' +
      '<section class="kbh-all"><div class="toolbar">' +
      '<select class="sel" id="kb-st" aria-label="Status"><option value="">All statuses</option>' + ['Active', 'Inactive'].map(function (s) { return '<option' + (F.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
      '<select class="sel" id="kb-ow" aria-label="Owner"><option value="">Any owner</option><option value="me"' + (F.owner === 'me' ? ' selected' : '') + '>Owned by me</option><option value="shared"' + (F.owner === 'shared' ? ' selected' : '') + '>Shared with me</option><option disabled>──────</option>' + owners().map(function (o) { return '<option value="' + o + '"' + (F.owner === o ? ' selected' : '') + '>' + esc(U.user(o).name) + '</option>'; }).join('') + '</select>' +
      '<select class="sel" id="kb-up" aria-label="Last updated"><option value="">Updated any time</option><option value="d1"' + (F.upd === 'd1' ? ' selected' : '') + '>Last 24 hours</option><option value="d7"' + (F.upd === 'd7' ? ' selected' : '') + '>Last 7 days</option><option value="d30"' + (F.upd === 'd30' ? ' selected' : '') + '>Last 30 days</option></select>' +
      '<span class="grow"></span><span class="muted sm" data-kb-count></span><div class="seg ico" role="group" aria-label="View"><button type="button" data-view="grid" aria-pressed="' + (F.view === 'grid') + '" aria-label="Grid view">' + I('grid') + '</button><button type="button" data-view="list" aria-pressed="' + (F.view === 'list') + '" aria-label="List view">' + I('listv') + '</button></div></div>' +
      '<div data-kb-res></div></section>';
    return { title: 'Context Platform', crumbs: [['Context Platform']], html: h, mount: function (root) {
      var box = root.querySelector('[data-kb-res]'), g3 = root.querySelector('[data-g3d]'); if (g3) spin(g3);
      function draw() {
        var list = filtered();
        root.querySelector('[data-kb-count]').textContent = list.length + ' of ' + D.KBS.length;
        if (!list.length) { box.innerHTML = '<div class="panel empty"><b>No Knowledge Bases match these filters</b><span class="sm">Try another keyword or clear the filters.</span><button type="button" class="btn btn-sm" data-clear style="margin-top:6px">Clear filters</button></div>'; return; }
        box.innerHTML = F.view === 'grid' ? '<div class="kb-grid">' + list.map(kbCard).join('') + '</div>' : kbList(list);
      }
      draw();
      root.querySelector('#kb-q').addEventListener('input', function (e) { F.q = e.target.value; draw(); });
      root.querySelector('#kb-st').onchange = function (e) { F.status = e.target.value; draw(); };
      root.querySelector('#kb-ow').onchange = function (e) { F.owner = e.target.value; draw(); };
      root.querySelector('#kb-up').onchange = function (e) { F.upd = e.target.value; draw(); };
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-view]'))) { F.view = b.getAttribute('data-view'); U.save('kbview', F.view); root.querySelectorAll('[data-view]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); draw(); return; }
        if (e.target.closest('[data-create]')) return KBACT.create();
        if (e.target.closest('[data-clear]')) { F.q = F.status = F.owner = F.upd = ''; APP.rerender(); return; }
        if ((b = e.target.closest('[data-kbm]'))) { e.stopPropagation(); return KBACT.more(b, APP.kb(b.getAttribute('data-kbm')), draw); }
        if ((b = e.target.closest('[data-open]'))) location.hash = 'kb-' + b.getAttribute('data-open') + '-overview';
      });
      root.addEventListener('keydown', function (e) { var b = e.target.closest('.kbc[data-open]'); if (b && e.key === 'Enter' && e.target === b) location.hash = 'kb-' + b.getAttribute('data-open') + '-overview'; });
    } };
  }

  /* ---------- My Activities ---------- */
  var AF = { q: '', type: '', kb: '', per: '' };
  function activities() {
    var types = ['Upload', 'Edit', 'Correction', 'Publish', 'Processing', 'Evaluation', 'Access', 'View'];
    var h = '<div class="page-h"><div><h1>My Activities</h1><p>What you did across all Knowledge Bases. Each KB keeps its full change history in Versions.</p></div></div>' +
      '<div class="toolbar"><label class="search"><span class="sr">Search</span>' + I('search') + '<input class="inp" id="ac-q" placeholder="Search activities" value="' + esc(AF.q) + '"></label>' +
      '<select class="sel" id="ac-t" aria-label="Activity type"><option value="">All types</option>' + types.map(function (t) { return '<option' + (AF.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>' +
      '<select class="sel" id="ac-k" aria-label="Knowledge Base"><option value="">All Knowledge Bases</option>' + D.KBS.map(function (k) { return '<option value="' + k.id + '"' + (AF.kb === k.id ? ' selected' : '') + '>' + esc(k.name) + '</option>'; }).join('') + '</select>' +
      '<select class="sel" id="ac-p" aria-label="Period"><option value="">Any time</option><option value="d1"' + (AF.per === 'd1' ? ' selected' : '') + '>Last 24 hours</option><option value="d7"' + (AF.per === 'd7' ? ' selected' : '') + '>Last 7 days</option><option value="d30"' + (AF.per === 'd30' ? ' selected' : '') + '>Last 30 days</option></select></div>' +
      '<div class="panel" data-ac-res></div>';
    return { title: 'My Activities', crumbs: [['My Activities']], html: h, mount: function (root) {
      var box = root.querySelector('[data-ac-res]');
      function draw() {
        var q = AF.q.toLowerCase(), list = D.ACT.filter(function (a) { return (!q || (a.t + kbName(a.kb)).toLowerCase().indexOf(q) !== -1) && (!AF.type || a.type === AF.type) && (!AF.kb || a.kb === AF.kb) && within(a.at, AF.per); });
        var pg = PAGER.act || 1, size = 10; if ((pg - 1) * size >= list.length) pg = 1;
        box.innerHTML = list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Activity</th><th>Knowledge Base</th><th>Type</th><th>Performed by</th><th>Time</th></tr></thead><tbody>' + list.slice((pg - 1) * size, pg * size).map(function (a) {
          return '<tr><td style="min-width:260px">' + esc(a.t) + '</td><td><a class="trunc" style="max-width:240px;display:inline-block;vertical-align:bottom;color:var(--fg)" href="#kb-' + a.kb + '-overview">' + esc(kbName(a.kb)) + '</a></td><td><span class="pill">' + I(TYPEI[a.type] || 'activity') + a.type + '</span></td><td>' + U.who(a.by) + '</td><td class="muted" style="white-space:nowrap" title="' + U.dtime(a.at) + '">' + U.rel(a.at) + '</td></tr>';
        }).join('') + '</tbody></table></div>' + U.pager(list.length, pg, size, 'act') : '<div class="empty"><b>No activities found</b><span class="sm">Try a different filter.</span></div>';
      }
      draw();
      root.querySelector('#ac-q').addEventListener('input', function (e) { AF.q = e.target.value; PAGER.act = 1; draw(); });
      [['#ac-t', 'type'], ['#ac-k', 'kb'], ['#ac-p', 'per']].forEach(function (x) { root.querySelector(x[0]).onchange = function (e) { AF[x[1]] = e.target.value; PAGER.act = 1; draw(); }; });
    } };
  }

  /* ---------- Notifications ---------- */
  var NF = { tab: 'all', type: '', per: '' };
  var NTYPES = { processing: 'Processing', share: 'Sharing', permission: 'Permissions', approval: 'Approvals', publish: 'Publishing' };
  var NICON = { processing: 'layers', share: 'share', permission: 'lock', approval: 'users', publish: 'send' };
  function notifications() {
    var h = '<div class="page-h"><div><h1>Notifications</h1><p>Processing results, sharing, permissions, approvals and publishing events.</p></div><div class="acts"><button type="button" class="btn" data-allread>' + I('check') + 'Mark all as read</button><a class="btn btn-g" href="#account" data-gonotiset>' + I('gear') + 'Preferences</a></div></div>' +
      '<div class="row wrap" style="gap:12px"><div class="tabs grow" role="tablist" data-ntabs></div><select class="sel sel-sm" id="nt-t" aria-label="Type"><option value="">All types</option>' + Object.keys(NTYPES).map(function (k) { return '<option value="' + k + '"' + (NF.type === k ? ' selected' : '') + '>' + NTYPES[k] + '</option>'; }).join('') + '</select>' +
      '<select class="sel sel-sm" id="nt-p" aria-label="Time"><option value="">Any time</option>' + [['d1', 'Last 24 hours'], ['d7', 'Last 7 days'], ['d30', 'Last 30 days']].map(function (o) { return '<option value="' + o[0] + '"' + (NF.per === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="panel" data-nt-res></div>';
    return { title: 'Notifications', crumbs: [['Notifications']], html: h, mount: function (root) {
      var box = root.querySelector('[data-nt-res]');
      function draw() {
        var un = D.NOTI.filter(function (n) { return n.unread; }).length;
        root.querySelector('[data-ntabs]').innerHTML = [['all', 'All', D.NOTI.length], ['unread', 'Unread', un]].map(function (t) { return '<button type="button" role="tab" data-nt="' + t[0] + '" aria-selected="' + (NF.tab === t[0]) + '">' + t[1] + ' <span class="cnt-chip">' + t[2] + '</span></button>'; }).join('');
        var list = D.NOTI.filter(function (n) { return (NF.tab === 'all' || n.unread) && (!NF.type || n.type === NF.type) && within(n.at, NF.per); });
        box.innerHTML = list.length ? list.map(function (n) {
          return '<div class="nt' + (n.unread ? ' is-unread' : '') + '"><span class="ico ' + n.ic + '">' + I(NICON[n.type]) + '</span><button type="button" style="border:0;background:none;text-align:left;padding:0;cursor:pointer;min-width:0" data-nopen="' + n.id + '"><div class="t" style="font-weight:' + (n.unread ? 600 : 500) + '">' + esc(n.t) + (n.unread ? '<span class="udot" aria-label="Unread"></span>' : '') + '</div><div class="sm muted">' + esc(n.d) + '</div><div class="xs faint" style="margin-top:2px">' + NTYPES[n.type] + ' · ' + U.rel(n.at) + '</div></button><button type="button" class="btn btn-g btn-i btn-sm" data-nm="' + n.id + '" aria-label="Notification actions">' + I('more') + '</button></div>';
        }).join('') : '<div class="empty"><b>' + (NF.tab === 'unread' ? 'No unread notifications' : 'No notifications') + '</b><span class="sm">' + (NF.type || NF.per ? 'Try a different type or time range.' : 'You are all caught up.') + '</span></div>';
      }
      function find(id) { return D.NOTI.filter(function (n) { return n.id === +id; })[0]; }
      draw();
      root.querySelector('#nt-t').onchange = function (e) { NF.type = e.target.value; draw(); };
      root.querySelector('#nt-p').onchange = function (e) { NF.per = e.target.value; draw(); };
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-nt]'))) { NF.tab = b.getAttribute('data-nt'); draw(); return; }
        if (e.target.closest('[data-allread]')) { D.NOTI.forEach(function (n) { n.unread = false; }); U.toast('All notifications marked as read'); draw(); APP.refreshChrome(); return; }
        if ((b = e.target.closest('[data-nopen]'))) { var n = find(b.getAttribute('data-nopen')); n.unread = false; location.hash = 'kb-' + n.kb + '-' + n.go; return; }
        if ((b = e.target.closest('[data-nm]'))) {
          var m = find(b.getAttribute('data-nm'));
          U.menu(b, [{ label: m.unread ? 'Mark as read' : 'Mark as unread', icon: 'check', fn: function () { m.unread = !m.unread; draw(); APP.refreshChrome(); } }, { label: 'Open', icon: 'arrowr', fn: function () { m.unread = false; location.hash = 'kb-' + m.kb + '-' + m.go; } }, '-', { label: 'Remove', icon: 'trash', danger: true, fn: function () { D.NOTI.splice(D.NOTI.indexOf(m), 1); draw(); APP.refreshChrome(); U.toast('Notification removed'); } }]);
        }
      });
    } };
  }

  /* ---------- Settings (personal) ---------- */
  /* profile and platform permissions come from MSB IAM and are read-only here */
  var PREF = window.PREF = { lang: window.LANG === 'vi' ? 'Tiếng Việt' : 'English', tz: 'Asia/Ho_Chi_Minh', nt: { processing: [true, true], share: [true, true], permission: [true, false], approval: [true, true], publish: [true, false] } };
  var IAM = { id: 'MSB-024518', title: 'Chuyên viên phân tích tín dụng', unit: 'Phòng Thẩm định tín dụng KHDN · Hội sở', manager: 'Trần Minh', synced: D.ago(42) };
  function ro(label, val) { return '<div class="ro"><span class="xs faint">' + label + '</span><span>' + val + '</span></div>'; }
  function account() {
    var u = U.user(D.ME), th = APP.theme();
    var h = '<div class="page-h"><div><h1>Settings</h1><p>Your profile and preferences. Knowledge Base settings live inside each KB.</p></div></div>' +
      '<div class="set"><nav class="set-nav" aria-label="Settings sections"><a href="#account" data-sec="s-profile" class="is-on">Personal information</a><a href="#account" data-sec="s-prefs">Preferences</a><a href="#account" data-sec="s-notif">Notifications</a></nav><div style="display:flex;flex-direction:column;gap:16px;min-width:0">' +
      '<section class="panel" id="s-profile"><div class="panel-h"><h2 class="sec grow">Personal information</h2><span class="pill">' + I('lock') + 'Managed by IAM</span></div><div class="panel-b form">' +
        '<div class="row" style="gap:14px"><span class="avatar" style="width:56px;height:56px;font-size:18px">' + U.initials(u.name) + '</span><div><div style="font-weight:600;font-size:16px">' + esc(u.name) + '</div><div class="sm muted">' + esc(IAM.title) + '</div></div></div>' +
        '<div class="ro-grid">' + ro('Full name', esc(u.name)) + ro('Employee ID', IAM.id) + ro('Email', esc(u.email)) + ro('Phone number', '+84 912 345 678') + ro('Department', esc(u.dept)) + ro('Unit', esc(IAM.unit)) + ro('Job title', esc(IAM.title)) + ro('Line manager', esc(IAM.manager)) + '</div>' +
        '<p class="xs faint">' + I('refresh') + ' Synced from MSB IAM ' + U.rel(IAM.synced) + '. To change this information, contact HR or IT Service Desk.</p></div></section>' +
      '<section class="panel" id="s-prefs"><div class="panel-h"><h2 class="sec grow">Preferences</h2></div><div class="panel-b form"><div class="form-2"><label class="fld">Language<select class="sel" id="pr-l"><option' + (PREF.lang === 'Tiếng Việt' ? ' selected' : '') + '>Tiếng Việt</option><option' + (PREF.lang === 'English' ? ' selected' : '') + '>English</option></select></label>' +
        '<label class="fld">Time zone<select class="sel" id="pr-tz"><option value="Asia/Ho_Chi_Minh">(GMT+07:00) Hà Nội, Bangkok</option><option value="Asia/Singapore">(GMT+08:00) Singapore</option><option value="UTC">(GMT+00:00) UTC</option></select></label></div>' +
        '<div class="fld" style="font-weight:500">Theme<div class="seg" role="group" aria-label="Theme" style="align-self:flex-start;margin-top:6px">' + (APP.themes || [['system', 'System', 'monitor'], ['light', 'Light', 'sun'], ['dark', 'Dark', 'moon']]).map(function (t) { return '<button type="button" data-theme-set="' + t[0] + '" aria-pressed="' + (th === t[0]) + '">' + I(t[2]) + t[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="row"><span class="grow"></span><button type="button" class="btn btn-p" data-save="Preferences">Save preferences</button></div></div></section>' +
      '<section class="panel" id="s-notif"><div class="panel-h"><h2 class="sec grow">Notifications</h2></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Event</th><th style="width:90px">In-app</th><th style="width:90px">Email</th></tr></thead><tbody>' +
        [['processing', 'Document processing completed or failed'], ['share', 'A Knowledge Base or document is shared with me'], ['permission', 'Access changes in my Knowledge Bases'], ['approval', 'Approval requests and results'], ['publish', 'Versions published in my Knowledge Bases']].map(function (r) {
          return '<tr><td>' + r[1] + '</td>' + [0, 1].map(function (i) { return '<td><button type="button" class="switch" role="switch" aria-checked="' + PREF.nt[r[0]][i] + '" data-nsw="' + r[0] + ':' + i + '" aria-label="' + (i ? 'Email' : 'In-app') + ': ' + r[1] + '"></button></td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div></section>' +
      '</div></div>';
    return { title: 'Settings', crumbs: [['Settings']], html: h, mount: function (root) {
      root.querySelector('#pr-tz').value = PREF.tz;
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-sec]'))) { e.preventDefault(); root.querySelectorAll('[data-sec]').forEach(function (x) { x.classList.toggle('is-on', x === b); }); root.querySelector('#' + b.getAttribute('data-sec')).scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
        if (e.target.closest('[data-save]')) { var nl = root.querySelector('#pr-l').value; PREF.tz = root.querySelector('#pr-tz').value; if (nl !== PREF.lang) { window.setLang(nl === 'Tiếng Việt' ? 'vi' : 'en'); return; } U.toast('Preferences saved'); return; }
        if ((b = e.target.closest('[data-theme-set]'))) { APP.setTheme(b.getAttribute('data-theme-set')); root.querySelectorAll('[data-theme-set]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); return; }
        if ((b = e.target.closest('[data-nsw]'))) { var p = b.getAttribute('data-nsw').split(':'), v = !PREF.nt[p[0]][+p[1]]; PREF.nt[p[0]][+p[1]] = v; b.setAttribute('aria-checked', v); U.toast('Notification preference saved'); return; }
      });
    } };
  }

  /* ---------- Access management: people (can edit or can view) and agents (retrieve content only) per KB or per document ---------- */
  var ACC = window.ACC = { kb: '', kind: '', scope: '', q: '' };
  function principal(g) {
    if (g.kind === 'agent') return '<div class="row" style="gap:10px"><span class="ico-sq info">' + I('bot') + '</span><div class="grow" style="min-width:0"><div class="ttl trunc">' + esc(g.name) + '</div><div class="xs faint trunc"><span class="mono">' + esc(g.aid) + '</span> · ' + idtText(g) + '</div></div></div>';
    var u = U.user(g.who); return '<div class="row" style="gap:10px">' + U.av(g.who) + '<div class="grow" style="min-width:0"><div class="ttl trunc">' + esc(u.name) + (g.who === D.ME ? ' <span class="faint">(you)</span>' : '') + '</div><div class="xs faint trunc">' + esc(u.email) + '</div></div></div>';
  }
  /* labels for people's permission and an agent's identity */
  var PERMS = [['edit', 'Can edit'], ['view', 'Can view']];
  function permLabel(v) { return v === 'view' ? 'Can view' : 'Can edit'; }
  function permPill(v) { return '<span class="pill ' + (v === 'view' ? '' : 'ok') + '">' + permLabel(v) + '</span>'; }
  function permSel(attr, v, label) { return '<select class="sel sel-sm sh-perm" ' + attr + ' aria-label="' + (label || 'Permission') + '">' + PERMS.map(function (o) { return '<option value="' + o[0] + '"' + ((v || 'edit') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; }
  function uidUser(uid) { return Object.keys(D.USERS).filter(function (id) { return D.USERS[id].uid === uid; })[0]; }
  function uidLabel(uid) { var u = uidUser(uid); return (u ? U.user(u).name + ' · ' : '') + uid; }
  function idtText(g) { return g.idt === 'bound' ? 'Acts for ' + esc(uidLabel(g.uid)) : 'Automated agent'; }
  var IDT = [['bound', 'Agent acting for a user', 'Acts on behalf of one specific user.'], ['anon', 'Automated agent', 'Runs on its own, not on behalf of any user.']];
  /* registered agents and workspace users as dropdown options; taken[aid] = reason it cannot be picked */
  function agentOpts(cur, taken) { return '<option value="">Select an agent</option>' + Object.keys(D.AGENT_REG).map(function (id) { var why = id !== cur && taken(id); return '<option value="' + id + '"' + (id === cur ? ' selected' : '') + (why ? ' disabled' : '') + '>' + esc(D.AGENT_REG[id]) + ' · ' + id + (why ? ' (' + why + ')' : '') + '</option>'; }).join(''); }
  function uidOpts(cur, wsId) { return '<option value="">Select a user</option>' + Object.keys(D.USERS).filter(function (id) { return id !== 'sys' && U.user(id).ws === wsId; }).map(function (id) { var u = U.user(id); return '<option value="' + u.uid + '"' + (u.uid === cur ? ' selected' : '') + '>' + esc(u.name) + ' · ' + u.uid + '</option>'; }).join(''); }
  function docName(k, id) { var d = (D.DOCS[k] || []).filter(function (x) { return x.id === id; })[0]; return d ? d.name : id; }
  function itemOf(g, kb) { return g.items.filter(function (it) { return it.kb === kb; })[0]; }
  function scopeText(it) { return it.docs ? it.docs.length + ' document' + (it.docs.length > 1 ? 's' : '') : 'Whole KB' + (it.except && it.except.length ? ', except ' + it.except.length + ' document' + (it.except.length > 1 ? 's' : '') : ''); }
  /* Grant access (also used to edit a grant): one Person (Collaborator, same workspace as the KB owners) or one Agent
     (retrieve only, identified by Agent ID), to one or more KBs, each with its own scope */
  function grantModal(g, fixedKb, done) {
    var edit = !!g;
    var F = { kind: 'user', who: '', q: '', perm: 'edit', idt: 'bound', name: '', aid: '', uid: '', items: [{ kb: fixedKb || ACC.kb || D.KBS[0].id, docs: null }], dq: {} };
    if (edit) { F.kind = g.kind; F.items = g.items.map(function (it) { return { kb: it.kb, docs: it.docs ? it.docs.slice() : null, except: it.except }; }); if (g.kind === 'user') { F.who = g.who; F.perm = g.items[0].perm || 'edit'; } else { F.name = g.name; F.aid = g.aid; F.idt = g.idt; F.uid = g.uid || ''; } }
    var T = {}, draw;
    function others() { return D.GRANTS.filter(function (x) { return x !== g; }); }
    function ws() { var o = F.items.length ? APP.kb(F.items[0].kb).owner : D.ME; return U.user(o).ws; }
    /* why a person cannot be picked: they own, or already have whole access to, every selected KB */
    function blocked(id) {
      if (!F.items.length) return '';
      var all = F.items.every(function (it) { return APP.kb(it.kb).owner === id || others().some(function (x) { return x.kind === 'user' && x.who === id && x.items.some(function (y) { return y.kb === it.kb && !y.docs; }); }); });
      return all ? (F.items.length === 1 && APP.kb(F.items[0].kb).owner === id ? 'Owner' : 'Already has this access') : '';
    }
    function conflict(it) {
      if (F.kind === 'user') {
        if (!F.who) return '';
        if (APP.kb(it.kb).owner === F.who) return U.user(F.who).name + ' owns this Knowledge Base.';
        if (others().some(function (x) { return x.kind === 'user' && x.who === F.who && x.items.some(function (y) { return y.kb === it.kb && !y.docs; }); })) return U.user(F.who).name + ' already has access to this whole Knowledge Base.';
      }
      return '';
    }
    function aidNorm() { return F.aid.trim().toUpperCase(); }
    function errs() {
      var e = {};
      if (F.kind === 'user') { if (!F.who) e.who = 'Choose a person to grant access to.'; }
      else {
        var dup = F.items.filter(function (it) { return others().some(function (x) { return x.kind === 'agent' && x.aid === aidNorm() && x.items.some(function (y) { return y.kb === it.kb; }); }); });
        if (!aidNorm()) e.aid = 'Select an agent.';
        else if (dup.length) e.aid = aidNorm() + ' already has access to ' + APP.kb(dup[0].kb).name + '.';
        if (F.idt === 'bound' && !F.uid.trim()) e.uid = 'Select the user this agent acts for.';
      }
      if (!F.items.length) e.items = 'Add at least one Knowledge Base.';
      F.items.forEach(function (it) { var c = conflict(it); if (c) e['kb_' + it.kb] = c; else if (it.docs && !it.docs.length) e['kb_' + it.kb] = 'Choose at least one document.'; });
      return e;
    }
    function err(k, E) { return '<span class="ferr" data-err="' + k + '">' + (T[k] && E[k] ? esc(E[k]) : '') + '</span>'; }
    function docList(it) {
      var q = (F.dq[it.kb] || '').toLowerCase(), ds = (D.DOCS[it.kb] || []).filter(function (d) { return !q || d.name.toLowerCase().indexOf(q) !== -1; });
      return ds.length ? ds.map(function (d) { return '<label class="row sm"><input type="checkbox" data-doc="' + it.kb + ':' + d.id + '"' + (it.docs.indexOf(d.id) !== -1 ? ' checked' : '') + '><span class="trunc">' + esc(d.name) + '</span></label>'; }).join('') : '<span class="sm muted" style="padding:6px 0">No documents match.</span>';
    }
    function itemCard(it, E) {
      var k = APP.kb(it.kb);
      return '<div class="gi" data-gi="' + it.kb + '"><div class="gi-h"><span class="kb-ico ' + k.tone + '">' + I(k.icon) + '</span><b class="grow trunc sm">' + esc(k.name) + '</b>' +
        '<div class="seg seg-sm" role="group" aria-label="Scope for ' + esc(k.name) + '"><button type="button" data-gs="' + it.kb + ':kb" aria-pressed="' + !it.docs + '">Whole KB</button><button type="button" data-gs="' + it.kb + ':docs" aria-pressed="' + !!it.docs + '">Specific documents</button></div>' +
        '<button type="button" class="btn btn-g btn-i btn-sm" data-girm="' + it.kb + '" aria-label="Remove ' + esc(k.name) + '">' + I('x') + '</button></div>' +
        (it.docs ? '<div class="doc-sel"><label class="search sm"><span class="sr">Search documents</span>' + I('search') + '<input class="inp" data-dq="' + it.kb + '" placeholder="Search documents in this KB" value="' + esc(F.dq[it.kb] || '') + '"></label><div class="doc-pick" data-dl="' + it.kb + '">' + docList(it) + '</div><span class="xs faint" data-dc="' + it.kb + '">' + it.docs.length + ' selected</span></div>' : '') +
        err('kb_' + it.kb, E) + '</div>';
    }
    function kbsBlock(E) {
      var left = D.KBS.filter(function (k) { return !F.items.some(function (it) { return it.kb === k.id; }); });
      return '<div class="fld fcol"><span>Knowledge Bases &amp; scope <b class="req">*</b></span><div class="gis">' + F.items.map(function (it) { return itemCard(it, E); }).join('') + '</div>' +
        (left.length ? '<select class="sel" id="gm-add" aria-label="Add a Knowledge Base"><option value="">+ Add a Knowledge Base</option>' + left.map(function (k) { return '<option value="' + k.id + '">' + esc(k.name) + '</option>'; }).join('') + '</select>' : '') +
        '<span class="hint">' + (F.kind === 'user' ? 'Access applies only to the Knowledge Bases and documents listed here.' : 'The Agent can retrieve only from the Knowledge Bases and documents listed here.') + '</span>' + err('items', E) + '</div>';
    }
    function personBlock(E) {
      var sel = F.who ? U.user(F.who) : null;
      return '<div class="fld fcol"><span>Person <b class="req">*</b></span>' + (sel ? '<div class="pchip">' + U.av(F.who, true) + '<div class="grow" style="min-width:0"><div class="sm trunc" style="font-weight:500">' + esc(sel.name) + '</div><div class="xs faint trunc">' + esc(sel.email) + '</div></div><button type="button" class="btn btn-g btn-i btn-sm" data-pclear aria-label="Change person">' + I('x') + '</button></div>' :
        '<div class="ac"><label class="search"><span class="sr">Search by name or email</span>' + I('search') + '<input class="inp' + (T.who && E.who ? ' is-err' : '') + '" id="gm-pq" placeholder="Search by name or email" autocomplete="off" value="' + esc(F.q || '') + '"></label><div class="ac-list" data-aclist hidden></div></div>') +
        '<span class="hint">Only people in the ' + esc(D.WS[ws()]) + ' workspace can be added.</span>' + err('who', E) + '</div>' +
        '<div class="fld fcol"><span>Permission</span><div class="row" style="gap:10px">' + permSel('id="gm-perm"', F.perm) + '<span class="xs muted">' + (F.perm === 'view' ? 'Can open and search, but cannot change anything.' : 'Can change documents and knowledge in what you share.') + '</span></div></div>';
    }
    function acList() {
      var q = (F.q || '').toLowerCase().trim(), ps = Object.keys(D.USERS).filter(function (id) { return id !== 'sys' && U.user(id).ws === ws() && (!q || (U.user(id).name + ' ' + U.user(id).email).toLowerCase().indexOf(q) !== -1); });
      return ps.length ? ps.map(function (id) { var dis = blocked(id), u = U.user(id); return '<button type="button" class="ac-i" data-pick="' + id + '"' + (dis ? ' disabled' : '') + '>' + U.av(id, true) + '<span class="grow" style="min-width:0"><span class="sm trunc" style="display:block;font-weight:500">' + esc(u.name) + (id === D.ME ? ' <span class="faint">(you)</span>' : '') + '</span><span class="xs faint trunc" style="display:block">' + esc(u.email) + '</span></span>' + (dis ? '<span class="xs faint">' + dis + '</span>' : '') + '</button>'; }).join('') : '<div class="ac-empty">No users found in this workspace</div>';
    }
    function agentBlock(E) {
      function sel(k, label, opts, hint) { return '<label class="fld"><span>' + label + ' <b class="req">*</b></span>' + (hint ? '<span class="hint">' + hint + '</span>' : '') + '<select class="sel' + (T[k] && E[k] ? ' is-err' : '') + '" data-f="' + k + '">' + opts + '</select>' + err(k, E) + '</label>'; }
      var taken = function (id) { return others().some(function (x) { return x.kind === 'agent' && x.aid === id && F.items.some(function (it) { return x.items.some(function (y) { return y.kb === it.kb; }); }); }) ? 'already has access' : ''; };
      return '<div class="fld fcol"><span>Agent type</span><div class="idt">' + IDT.map(function (o) {
        return '<label class="idt-o' + (F.idt === o[0] ? ' is-on' : '') + '"><input type="radio" name="gm-idt" value="' + o[0] + '"' + (F.idt === o[0] ? ' checked' : '') + '><span><b>' + o[1] + '</b><span class="xs muted">' + o[2] + '</span></span></label>'; }).join('') + '</div></div>' +
        (F.idt === 'bound' ? '<div class="form-2">' + sel('aid', 'Agent', agentOpts(aidNorm(), taken)) + sel('uid', 'User ID', uidOpts(F.uid, ws()), 'The user this agent acts for') + '</div>' : sel('aid', 'Agent', agentOpts(aidNorm(), taken)) + '<div class="note info">' + I('lock') + '<span>Automated does not mean public. Only this registered agent can retrieve content from the Knowledge Bases below.</span></div>') +
        '<div class="perm-box">' + I('shieldc') + '<div><div class="xs muted">Permission</div><b>Retrieve content only</b><div class="xs muted">Agents can only retrieve content from the authorized Knowledge Bases. They cannot change anything.</div></div></div>';
    }
    function body() {
      var E = errs();
      return '<div class="form"><div class="fld fcol"><span>Grant access to</span><div class="seg" role="group" aria-label="Grant access to">' + [['user', 'user', 'Person'], ['agent', 'bot', 'Agent']].map(function (o) { return '<button type="button" data-gk="' + o[0] + '" aria-pressed="' + (F.kind === o[0]) + '"' + (edit && F.kind !== o[0] ? ' disabled' : '') + '>' + I(o[1]) + o[2] + '</button>'; }).join('') + '</div></div>' +
        (F.kind === 'user' ? personBlock(E) : agentBlock(E)) + kbsBlock(E) +
        '' + '</div>';
    }
    U.modal({ title: edit ? 'Edit access' : 'Grant access', sub: edit ? 'Granted by ' + esc(U.user(g.by).name) + ' · ' + U.rel(g.at) : '', body: '<div data-gm></div>',
      buttons: [{ label: 'Cancel' }, { label: edit ? 'Save changes' : 'Grant access', cls: 'btn-p', fn: function () {
        var E = errs(); if (Object.keys(E).length) { Object.keys(E).forEach(function (k) { T[k] = 1; }); draw(); return false; }
        var items = F.items.map(function (it) { var o = { kb: it.kb, docs: it.docs ? it.docs.slice() : null }; if (F.kind === 'user' && F.perm === 'view') o.perm = 'view'; if (!it.docs && it.except && it.except.length) o.except = it.except; return o; }), n = items.length + ' Knowledge Base' + (items.length > 1 ? 's' : '');
        var rec = edit ? g : { id: Date.now(), by: D.ME, at: D.NOW.toISOString() };
        ['who', 'aid', 'name', 'idt', 'uid'].forEach(function (k) { delete rec[k]; });
        rec.kind = F.kind; rec.items = items;
        if (F.kind === 'user') rec.who = F.who; else { rec.aid = aidNorm(); rec.name = D.AGENT_REG[rec.aid]; rec.idt = F.idt; if (F.idt === 'bound') rec.uid = F.uid.trim(); }
        if (!edit) D.GRANTS.unshift(rec);
        U.toast(edit ? 'Access updated' : (F.kind === 'user' ? U.user(F.who).name : rec.name) + ' now has access to ' + n);
        done();
      } }],
      mount: function (sc) {
        var box = sc.querySelector('[data-gm]'), ok = sc.querySelector('.modal-f .btn-p');
        function sync() { ok.disabled = !!Object.keys(errs()).length; }
        function refresh(k) { var E = errs(), on = !!(T[k] && E[k]), el = box.querySelector('[data-err="' + k + '"]'), inp = box.querySelector('[data-f="' + k + '"]') || (k === 'who' && box.querySelector('#gm-pq')); if (el) el.textContent = on ? E[k] : ''; if (inp) inp.classList.toggle('is-err', on); sync(); }
        function item(kb) { return F.items.filter(function (it) { return it.kb === kb; })[0]; }
        draw = function () { var a = document.activeElement, sel = a && (a.id ? '#' + a.id : a.getAttribute('data-f') ? '[data-f="' + a.getAttribute('data-f') + '"]' : a.getAttribute('data-dq') ? '[data-dq="' + a.getAttribute('data-dq') + '"]' : null), pos = a && a.selectionStart; box.innerHTML = body(); sync(); if (sel) { var el = box.querySelector(sel); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (x) {} } } };
        draw();
        function openList(show) { var l = box.querySelector('[data-aclist]'); if (!l) return; l.innerHTML = acList(); l.hidden = !show; }
        box.addEventListener('focusin', function (e) { if (e.target.id === 'gm-pq') openList(true); });
        box.addEventListener('input', function (e) {
          var t = e.target;
          if (t.id === 'gm-pq') { F.q = t.value; openList(true); return; }
          if (t.dataset.dq) { F.dq[t.dataset.dq] = t.value; box.querySelector('[data-dl="' + t.dataset.dq + '"]').innerHTML = docList(item(t.dataset.dq)); return; }
          if (t.dataset.f) { F[t.dataset.f] = t.value; refresh(t.dataset.f); }
        });
        box.addEventListener('focusout', function (e) {
          var t = e.target;
          if (t.dataset && t.dataset.f) { T[t.dataset.f] = 1; refresh(t.dataset.f); }
          if (t.id === 'gm-pq') setTimeout(function () { var l = box.querySelector('[data-aclist]'); if (l) l.hidden = true; if (!F.who) { T.who = 1; refresh('who'); } }, 150);
        });
        box.addEventListener('change', function (e) {
          var t = e.target;
          if (t.id === 'gm-add' && t.value) { F.items.push({ kb: t.value, docs: null }); T['kb_' + t.value] = 1; draw(); return; }
          if (t.name === 'gm-idt') { F.idt = t.value; draw(); return; }
          if (t.id === 'gm-perm') { F.perm = t.value; draw(); return; }
          if (t.dataset.f) { F[t.dataset.f] = t.value; T[t.dataset.f] = 1; draw(); return; }
          if (t.dataset.doc) { var p = t.dataset.doc.split(':'), it = item(p[0]), i = it.docs.indexOf(p[1]); if (t.checked && i === -1) it.docs.push(p[1]); if (!t.checked && i !== -1) it.docs.splice(i, 1); box.querySelector('[data-dc="' + p[0] + '"]').textContent = it.docs.length + ' selected'; T['kb_' + p[0]] = 1; refresh('kb_' + p[0]); }
        });
        box.addEventListener('mousedown', function (e) { if (e.target.closest('[data-aclist]')) e.preventDefault(); });
        box.addEventListener('click', function (e) {
          var b;
          if ((b = e.target.closest('[data-pick]'))) { F.who = b.getAttribute('data-pick'); F.q = ''; F.items.forEach(function (it) { T['kb_' + it.kb] = 1; }); draw(); return; }
          if (e.target.closest('[data-pclear]')) { F.who = ''; draw(); var q = box.querySelector('#gm-pq'); if (q) q.focus(); return; }
          if ((b = e.target.closest('[data-gk]'))) { F.kind = b.getAttribute('data-gk'); draw(); return; }
          if ((b = e.target.closest('[data-gs]'))) { var p = b.getAttribute('data-gs').split(':'), it = item(p[0]); it.docs = p[1] === 'docs' ? (it.docs || []) : null; draw(); return; }
          if ((b = e.target.closest('[data-girm]'))) { var kb = b.getAttribute('data-girm'); F.items = F.items.filter(function (it) { return it.kb !== kb; }); T.items = 1; draw(); }
        });
        box.addEventListener('keydown', function (e) { if (e.target.id === 'gm-pq' && e.key === 'Enter') { e.preventDefault(); var f = box.querySelector('[data-pick]:not([disabled])'); if (f) f.click(); } });
      } });
  }
  /* shared by the Level 1 page and each KB's Settings › People & agents page (there it shows only that KB's part of each grant) */
  window.ACCESSUI = function (fixedKb) {
    var h = (fixedKb ? '' : '<div class="page-h"><div><h1>Access management</h1><p>People and agents with access to the Knowledge Bases and documents you work on.</p></div><div class="acts"><button type="button" class="btn btn-p" data-grant>' + I('plus') + 'Grant access</button></div></div>') +
      '<div class="toolbar"><label class="search"><span class="sr">Search</span>' + I('search') + '<input class="inp" id="ac2-q" placeholder="Search people or agents" value="' + esc(ACC.q) + '"></label>' +
      (fixedKb ? '' : '<select class="sel" id="ac2-kb" aria-label="Knowledge Base"><option value="">All Knowledge Bases</option>' + D.KBS.map(function (k) { return '<option value="' + k.id + '"' + (ACC.kb === k.id ? ' selected' : '') + '>' + esc(k.name) + '</option>'; }).join('') + '</select>') +
      '<select class="sel" id="ac2-s" aria-label="Scope"><option value="">Any scope</option><option value="kb"' + (ACC.scope === 'kb' ? ' selected' : '') + '>Whole Knowledge Base</option><option value="docs"' + (ACC.scope === 'docs' ? ' selected' : '') + '>Specific documents</option></select>' +
      '<span class="grow"></span><div class="seg" role="group" aria-label="Type" data-ac2k>' + [['', 'All'], ['user', 'People'], ['agent', 'Agents']].map(function (t) { return '<button type="button" data-k="' + t[0] + '" aria-pressed="' + (ACC.kind === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="panel" data-ac2></div>';
    return { html: h, mount: function (root) {
      var box = root.querySelector('[data-ac2]');
      function draw() {
        var kbf = fixedKb || ACC.kb, q = ACC.q.toLowerCase();
        var owners = D.KBS.filter(function (k) { return kbf && k.id === kbf; }).map(function (k) { return { owner: true, kind: 'user', who: k.owner, items: [{ kb: k.id, docs: null }] }; });
        /* KBs shared with their whole workspace show as one "Everyone in …" row */
        var wsKbs = D.KBS.filter(function (k) { return k.general === 'workspace' && (!kbf || k.id === kbf); });
        var wsRow = wsKbs.length && ACC.scope !== 'docs' && ACC.kind !== 'agent' && (!q || 'everyone workspace'.indexOf(q) !== -1) ? { g: { ws: true, kind: 'ws' }, its: wsKbs.map(function (k) { var ex = (D.DOCS[k.id] || []).filter(function (d) { return d.restrict; }).map(function (d) { return d.id; }); return { kb: k.id, docs: null, except: ex }; }) } : null;
        var list = owners.concat(D.GRANTS).map(function (g) {
          var its = g.items.filter(function (it) { return APP.kb(it.kb) && (!kbf || it.kb === kbf) && (!ACC.scope || (ACC.scope === 'docs') === !!it.docs); });
          return its.length ? { g: g, its: its } : null;
        }).filter(function (r) {
          if (!r) return false;
          var g = r.g, n = g.kind === 'agent' ? g.name + ' ' + g.aid : U.user(g.who).name + ' ' + U.user(g.who).email;
          return (!ACC.kind || g.kind === ACC.kind) && (!q || n.toLowerCase().indexOf(q) !== -1);
        });
        var ppl = list.filter(function (r) { return r.g.kind === 'user'; }).length;
        if (wsRow) list.unshift(wsRow);
        box.innerHTML = list.length ? '<div class="panel-h"><span class="sm muted grow">' + (wsRow ? 'Workspace · ' : '') + ppl + ' people · ' + (list.length - ppl - (wsRow ? 1 : 0)) + ' agents</span></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Who</th><th>' + (fixedKb ? 'Scope' : 'Knowledge Bases &amp; scope') + '</th><th>Access</th><th>Granted</th><th><span class="sr">Actions</span></th></tr></thead><tbody>' + list.map(function (r) {
          var g = r.g, scope = '<div class="gscope">' + r.its.map(function (it) {
            var dn = it.docs ? it.docs.map(function (d) { return docName(it.kb, d); }).join(', ') : '';
            return '<div>' + (fixedKb ? '' : '<a class="sm trunc" href="#kb-' + it.kb + '-overview">' + esc(APP.kb(it.kb).name) + '</a>') + '<span class="xs ' + (fixedKb ? 'sm' : 'faint') + ' trunc"' + (dn ? ' title="' + esc(dn) + '"' : '') + '>' + (fixedKb ? '' : ' · ') + scopeText(it) + (dn && fixedKb ? ': ' + esc(dn) : '') + '</span></div>';
          }).join('') + (!fixedKb && g.items && g.items.length > r.its.length ? '<div class="xs faint">+ ' + (g.items.length - r.its.length) + ' more in this grant</div>' : '') + '</div>';
          if (g.ws) { var wk = APP.kb(r.its[0].kb).owner; return '<tr><td style="min-width:220px"><div class="row" style="gap:10px"><span class="ico-sq ok">' + I('users') + '</span><div class="grow" style="min-width:0"><div class="ttl trunc">Everyone in ' + esc(D.WS[U.user(wk).ws]) + '</div><div class="xs faint">' + SHR.ws(APP.kb(r.its[0].kb)).length + ' members · workspace sharing</div></div></div></td><td style="max-width:360px">' + scope + '</td><td>' + permPill(APP.kb(r.its[0].kb).genPerm) + '</td><td class="xs muted">Set in Share</td><td class="act"></td></tr>'; }
          var acc = g.owner ? '<span class="pill acc">Owner</span>' : g.kind === 'agent' ? '<span class="pill info">Retrieve content only</span>' : permPill(r.its[0].perm);
          return '<tr><td style="min-width:220px">' + principal(g) + '</td><td style="max-width:360px">' + scope + '</td><td>' + acc + '</td><td class="xs muted" style="white-space:nowrap">' + (g.owner ? 'Creator' : esc(U.user(g.by).name) + '<br>' + U.rel(g.at)) + '</td><td class="act">' + (g.owner ? '' : '<button type="button" class="btn btn-g btn-i btn-sm" data-gm="' + g.id + '" aria-label="Access actions">' + I('more') + '</button>') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty"><b>No one matches</b><span class="sm">Try a different filter, or grant access to a person or an agent.</span></div>';
      }
      draw();
      root.querySelector('#ac2-q').addEventListener('input', function (e) { ACC.q = e.target.value; draw(); });
      var kbs = root.querySelector('#ac2-kb'); if (kbs) kbs.onchange = function (e) { ACC.kb = e.target.value; draw(); };
      root.querySelector('#ac2-s').onchange = function (e) { ACC.scope = e.target.value; draw(); };
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-k]'))) { ACC.kind = b.getAttribute('data-k'); root.querySelectorAll('[data-k]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); draw(); return; }
        if (e.target.closest('[data-grant]')) return grantModal(null, fixedKb, draw);
        if ((b = e.target.closest('[data-gm]'))) {
          var g = D.GRANTS.filter(function (x) { return x.id === +b.getAttribute('data-gm'); })[0], nm = g.kind === 'agent' ? g.name : U.user(g.who).name, many = g.items.length > 1;
          var items = [{ label: 'Edit access', icon: 'edit', fn: function () { grantModal(g, fixedKb, draw); } }, '-'];
          if (fixedKb && many) items.push({ label: 'Remove from this KB', icon: 'x', danger: true, fn: function () { U.confirm({ title: 'Remove from this Knowledge Base?', text: esc(nm) + ' keeps access to the other ' + (g.items.length - 1) + ' Knowledge Base' + (g.items.length > 2 ? 's' : '') + ' in this grant.', ok: 'Remove', danger: true, fn: function () { g.items = g.items.filter(function (it) { return it.kb !== fixedKb; }); U.toast('Removed from this Knowledge Base'); draw(); } }); } });
          items.push({ label: g.who === D.ME ? 'Leave' : 'Revoke access', icon: 'trash', danger: true, fn: function () {
            U.confirm({ title: 'Revoke access?', text: esc(nm) + ' will lose access to all ' + g.items.length + ' Knowledge Base' + (many ? 's' : '') + ' in this grant.', ok: 'Revoke', danger: true, fn: function () { D.GRANTS.splice(D.GRANTS.indexOf(g), 1); U.toast('Access revoked'); draw(); } });
          } });
          U.menu(b, items);
        }
      });
    } };
  };
  /* ---------- Sharing: whole-KB share (people + agents, general access) and per-document share; both write to D.GRANTS ---------- */
  var SHR = window.SHR = {
    ws: function (k) { var w = U.user(k.owner).ws; return Object.keys(D.USERS).filter(function (id) { return id !== 'sys' && U.user(id).ws === w; }); },
    /* everyone holding a whole-KB item for k: [{ g, it }] */
    kbItems: function (k) { var out = []; D.GRANTS.forEach(function (g) { g.items.forEach(function (it) { if (it.kb === k.id && !it.docs) out.push({ g: g, it: it }); }); }); return out; },
    docItems: function (k, d) { var out = []; D.GRANTS.forEach(function (g) { g.items.forEach(function (it) { if (it.kb === k.id && it.docs && it.docs.indexOf(d.id) !== -1) out.push({ g: g, it: it }); }); }); return out; },
    dropItem: function (g, it) { g.items.splice(g.items.indexOf(it), 1); if (!g.items.length) D.GRANTS.splice(D.GRANTS.indexOf(g), 1); },
    key: function (g) { return g.kind === 'agent' ? 'a:' + g.aid : 'u:' + g.who; },
    find: function (pred) { return D.GRANTS.filter(pred)[0]; },
    /* give a person or agent whole-KB access, upgrading a document-level item if they have one */
    addKb: function (k, p, perm) {
      var g = D.GRANTS.filter(function (x) { return SHR.key(x) === SHR.key(p) && x.items.some(function (it) { return it.kb === k.id; }); })[0];
      if (g) { var it = g.items.filter(function (y) { return y.kb === k.id; })[0]; it.docs = null; delete it.except; if (perm === 'view') it.perm = 'view'; else delete it.perm; return; }
      D.GRANTS.unshift(Object.assign({ id: Date.now() + Math.floor(Math.random() * 1000), items: [perm === 'view' ? { kb: k.id, docs: null, perm: 'view' } : { kb: k.id, docs: null }], by: D.ME, at: D.NOW.toISOString() }, p));
    },
    snap: function () { var k = JSON.stringify(D.GRANTS); return function () { D.GRANTS.splice.apply(D.GRANTS, [0, D.GRANTS.length].concat(JSON.parse(k))); }; }
  };
  function pRow(p, badge, rm) {
    var who = p.kind === 'agent' ? '<span class="ico-sq info">' + I('bot') + '</span><div class="grow" style="min-width:0"><div class="t trunc">' + esc(p.name) + '</div><div class="xs faint trunc"><span class="mono">' + esc(p.aid) + '</span> · ' + idtText(p) + '</div></div>'
      : U.av(p.who) + '<div class="grow" style="min-width:0"><div class="t trunc">' + esc(U.user(p.who).name) + (p.who === D.ME ? ' <span class="faint">(you)</span>' : '') + '</div><div class="xs faint trunc">' + esc(U.user(p.who).email) + '</div></div>';
    return '<div class="sh-row">' + who + badge + (rm ? '<button type="button" class="btn btn-g btn-i btn-sm" data-rm="' + rm + '" aria-label="Remove access">' + I('x') + '</button>' : '<span style="width:28px"></span>') + '</div>';
  }
  function wsRow(k) { return '<div class="sh-row"><span class="ico-sq ok" style="width:32px;height:32px;border-radius:50%">' + I('users') + '</span><div class="grow" style="min-width:0"><div class="t">Everyone in ' + esc(D.WS[U.user(k.owner).ws]) + '</div><div class="xs faint">' + SHR.ws(k).length + ' people · workspace access</div></div>' + permPill(k.genPerm) + '<span style="width:28px"></span></div>'; }
  /* collapsible "with access" list: title, count, rows */
  function accList(title, n, rows) { return '<details class="sh-acc" open><summary><span class="sub">' + title + '</span><span class="cnt-chip">' + n + '</span><span class="grow"></span><span class="faint chev">' + I('chevd') + '</span></summary><div class="sh-list">' + rows + '</div></details>'; }
  function badge(p, owner, it) { return owner ? '<span class="pill acc">Owner</span>' : p.kind === 'agent' ? '<span class="pill info">Retrieve content only</span>' : permPill(it && it.perm); }
  /* person search box limited to a candidate list */
  function pSearch(id, ph, list) {
    return '<div class="ac"><label class="search"><span class="sr">' + ph + '</span>' + I('search') + '<input class="inp" id="' + id + '" placeholder="' + ph + '" autocomplete="off"></label><div class="ac-list" data-aclist="' + id + '" hidden></div></div>';
  }
  function acItems(cands, q, empty) {
    q = (q || '').toLowerCase().trim();
    var c = cands.filter(function (p) { var n = p.kind === 'agent' ? p.name + ' ' + p.aid : U.user(p.who).name + ' ' + U.user(p.who).email; return !q || n.toLowerCase().indexOf(q) !== -1; });
    return c.length ? c.map(function (p, i) { var u = p.kind === 'agent' ? null : U.user(p.who); return '<button type="button" class="ac-i" data-pick="' + SHR.key(p) + '">' + (u ? U.av(p.who, true) : '<span class="ico-sq info" style="width:24px;height:24px">' + I('bot') + '</span>') + '<span class="grow" style="min-width:0"><span class="sm trunc" style="display:block;font-weight:500">' + esc(u ? u.name : p.name) + '</span><span class="xs faint trunc" style="display:block">' + esc(u ? u.email : p.aid) + '</span></span></button>'; }).join('') : '<div class="ac-empty">' + empty + '</div>';
  }
  function wireSearch(sc, id, get, pick) {
    sc.addEventListener('focusin', function (e) { if (e.target.id === id) { var l = sc.querySelector('[data-aclist="' + id + '"]'); l.innerHTML = get(e.target.value); l.hidden = false; } });
    sc.addEventListener('input', function (e) { if (e.target.id === id) { var l = sc.querySelector('[data-aclist="' + id + '"]'); l.innerHTML = get(e.target.value); l.hidden = false; } });
    sc.addEventListener('focusout', function (e) { if (e.target.id === id) setTimeout(function () { var l = sc.querySelector('[data-aclist="' + id + '"]'); if (l) l.hidden = true; }, 150); });
    sc.addEventListener('mousedown', function (e) { if (e.target.closest('[data-aclist="' + id + '"]')) e.preventDefault(); });
    sc.addEventListener('click', function (e) { var b = e.target.closest('[data-aclist="' + id + '"] [data-pick]'); if (b) pick(b.getAttribute('data-pick')); });
  }

  function shareKb(k) {
    var undo = SHR.snap(), gen0 = k.general, gp0 = k.genPerm, wsName = D.WS[U.user(k.owner).ws], S = { tab: 'user', np: 'edit', idt: 'bound', aid: '', uid: '', T: {}, pop: false };
    function pub() { return k.general === 'workspace'; }
    function members() { return SHR.kbItems(k); }
    function candidates() { var has = {}; has['u:' + k.owner] = 1; members().forEach(function (m) { has[SHR.key(m.g)] = 1; }); return SHR.ws(k).filter(function (id) { return !has['u:' + id]; }).map(function (id) { return { kind: 'user', who: id }; }); }
    function agentErr() {
      var e = {};
      if (!S.aid) e.aid = 'Select an agent.';
      if (S.idt === 'bound' && !S.uid) e.uid = 'Select the user this agent acts for.';
      return e;
    }
    /* 1. add people or agents; in Public, people added here get more than the workspace permission (e.g. Can edit when the workspace can only view) */
    function addBlock() {
      var tab = S.tab;
      if (tab === 'user') return '<div class="sh2-q"><div class="grow">' + pSearch('sh-q', 'Search people in ' + esc(wsName), []) + '</div>' + permSel('id="sh-np"', S.np, 'Permission for people you add') + '</div>';
      var E = agentErr();
      function sel(f, label, opts) { return '<label class="fld"><span>' + label + '</span><select class="sel' + (S.T[f] && E[f] ? ' is-err' : '') + '" data-af="' + f + '">' + opts + '</select><span class="ferr" data-aerr="' + f + '">' + (S.T[f] && E[f] ? esc(E[f]) : '') + '</span></label>'; }
      var taken = function (id) { return members().some(function (m) { return m.g.kind === 'agent' && m.g.aid === id; }) ? 'already has access' : ''; };
      return '<div class="sh2-ag"><label class="fld"><span>Agent type</span><select class="sel" id="sh-idt">' + IDT.map(function (o) { return '<option value="' + o[0] + '"' + (S.idt === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' + sel('aid', 'Agent', agentOpts(S.aid, taken)) +
        (S.idt === 'bound' ? sel('uid', 'User ID', uidOpts(S.uid, U.user(k.owner).ws)) : '<div></div>') +
        '<div class="sh2-agb"><span class="xs muted">' + I('shieldc') + 'Retrieve content only</span><button type="button" class="btn btn-sm" data-addag' + (Object.keys(E).length ? ' disabled' : '') + '>' + I('plus') + 'Add agent</button></div></div>';
    }
    function addSec() {
      return '<section class="sh2-add"><div class="row"><h3 class="sub grow">Add people or agents</h3>' +
        ('<div class="seg seg-sm" role="group" aria-label="Add"><button type="button" data-tab="user" aria-pressed="' + (S.tab === 'user') + '">' + I('user') + 'People</button><button type="button" data-tab="agent" aria-pressed="' + (S.tab === 'agent') + '">' + I('bot') + 'Agent</button></div>') +
        '</div><div class="sh-add">' + addBlock() + '</div></section>';
    }
    /* 2. general access: compact card, the mode is switched in a small popover */
    var MODES = [['workspace', 'Public', 'globe', 'Everyone in the workspace can open it. Choose Can view or Can edit.'], ['restricted', 'Private', 'lock', 'Only the people and agents listed below can open this Knowledge Base.']];
    function genSec() {
      var m = MODES[pub() ? 0 : 1];
      return '<section class="sh2-gen"><button type="button" class="sh2-ga" data-gpop aria-haspopup="true" aria-expanded="' + S.pop + '"><span class="ico-sq ' + (pub() ? 'info' : '') + '">' + I(m[2]) + '</span><span class="grow" style="min-width:0"><span class="sh2-gl">General access <span class="pill ' + (pub() ? 'info' : '') + '">' + m[1] + '</span></span><span class="xs muted">' + (pub() ? 'Everyone in ' + esc(wsName) + ' (' + SHR.ws(k).length + ' members) · ' + permLabel(k.genPerm) : m[3]) + '</span></span>' + I('chevd') + '</button>' +
        (S.pop ? '<div class="sh2-pop" role="menu">' + MODES.map(function (o) { var on = k.general === o[0]; return '<button type="button" role="menuitemradio" aria-checked="' + on + '" class="sh2-po' + (on ? ' is-on' : '') + '" data-gen="' + o[0] + '"><span class="ico-sq ' + (o[0] === 'workspace' ? 'info' : '') + '">' + I(o[2]) + '</span><span class="grow"><span class="sh2-pt">' + o[1] + '</span><span class="xs muted">' + o[3] + '</span></span>' + (on ? I('check') : '<span style="width:16px"></span>') + '</button>'; }).join('') + '</div>' : '') + '</section>';
    }
    /* 3. people & agents with access: Public adds a row for the whole workspace with its own Can view / Can edit dropdown; people added directly keep their own permission (the higher one applies) */
    function shown() { return members().map(function (m, i) { return { m: m, i: i }; }); }
    var MORE = function (i) { return '<button type="button" class="btn btn-g btn-i btn-sm" data-more="' + i + '" aria-label="More actions" title="More actions">' + I('more') + '</button>'; };
    function row(key, who, ctl, more) { return '<div class="sh2-r" data-acc="' + key + '">' + who + '<div class="sh2-c">' + ctl + '</div>' + (more || '<span class="sh2-sp"></span>') + '</div>'; }
    function userWho(id, owner, extra) { var u = U.user(id); return U.av(id) + '<div class="grow sh2-n"><div class="t trunc"><span>' + esc(u.name) + '</span>' + (id === D.ME ? ' <span class="faint">(you)</span>' : '') + (owner ? ' <span class="pill acc">Owner</span>' : '') + '</div><div class="xs faint trunc">' + esc(u.email) + (extra || '') + '</div></div>'; }
    function agentWho(g, extra) { return '<span class="ico-sq info sh2-av">' + I('bot') + '</span><div class="grow sh2-n"><div class="t trunc">' + esc(g.name) + '</div><div class="xs faint trunc"><span class="mono">' + esc(g.aid) + '</span> · ' + idtText(g) + (extra || '') + '</div></div>'; }
    function agentSel(i) { return '<select class="sel sel-sm sh-perm" data-aperm="' + i + '" aria-label="Agent permission"><option selected>Retrieve content only</option></select>'; }
    function exc(it) { var n = it.except ? it.except.length : 0; return n ? ' · ' + n + (n > 1 ? ' documents excluded' : ' document excluded') : ''; }
    function listSec() {
      var xs = shown(), n = pub() ? SHR.ws(k).length + xs.length : 1 + xs.length;
      var rows = row('owner', userWho(k.owner, true), '<span class="sh2-fa">Full access</span>') +
        (pub() ? row('ws', '<span class="ico-sq info sh2-av">' + I('users') + '</span><div class="grow sh2-n"><div class="t trunc">Everyone in ' + esc(wsName) + '</div><div class="xs faint trunc">' + SHR.ws(k).length + ' members · from General access</div></div>', permSel('data-gperm', k.genPerm, 'Permission for everyone in the workspace')) : '') +
        xs.map(function (x) { var g = x.m.g; return g.kind === 'agent' ? row(x.i, agentWho(g, exc(x.m.it)), agentSel(x.i), MORE(x.i)) : row(x.i, userWho(g.who, false, exc(x.m.it)), permSel('data-sperm="' + x.i + '"', x.m.it.perm, 'Permission for ' + esc(U.user(g.who).name)), MORE(x.i)); }).join('');
      return '<div class="row sh2-lh"><h3 class="sub">People &amp; agents with access</h3><span class="cnt-chip">' + n + '</span></div><div class="sh2-list">' + rows + '</div>';
    }
    function details(key, box, redraw) {
      var dl, title, sub, rm = null;
      function dd(a) { return '<dl class="sh2-dl">' + a.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl>'; }
      if (key === 'owner') { var o = U.user(k.owner); title = o.name; sub = esc(o.email); dl = dd([['Permission', 'Full access'], ['Scope', 'Whole Knowledge Base'], ['Created on', U.date(k.created) + ' · Owner of this Knowledge Base']]); }
      else if (key === 'ws') { title = 'Everyone in ' + wsName; sub = SHR.ws(k).length + ' members · from General access'; dl = dd([['Permission', permLabel(k.genPerm)], ['Scope', 'Whole Knowledge Base']]) + '<div class="sh2-list sh2-mini">' + SHR.ws(k).map(function (id) { return row('', userWho(id, id === k.owner), '<span class="sh2-fa">' + (id === k.owner ? 'Full access' : permLabel(k.genPerm)) + '</span>'); }).join('') + '</div>'; }
      else {
        var m = members()[+key], g = m.g, it = m.it, ag = g.kind === 'agent';
        title = ag ? g.name : U.user(g.who).name; sub = ag ? '<span class="mono">' + esc(g.aid) + '</span>' : esc(U.user(g.who).email);
        dl = dd([['Type', ag ? 'Agent' : 'User'], ['Permission', ag ? 'Retrieve content only' : permLabel(it.perm)]].concat(ag ? [['Agent type', g.idt === 'bound' ? 'Agent acting for a user' : 'Automated agent']].concat(g.idt === 'bound' ? [['Acts for', esc(uidLabel(g.uid))]] : []) : []).concat([
          ['Scope', 'Whole Knowledge Base' + (it.except && it.except.length ? '<div class="xs muted">Except: ' + it.except.map(function (d) { return esc(docName(k.id, d)); }).join(', ') + '</div>' : '')],
          ['Granted by', esc(U.user(g.by || k.owner).name)], ['Granted', g.at ? U.date(g.at) : '—']]));
        rm = function () { SHR.dropItem(g, it); U.toast('Access removed'); redraw(); };
      }
      U.modal({ title: title, sub: sub, body: dl, buttons: (rm ? [{ label: 'Remove access', cls: 'btn-g btn-d f-left', fn: rm }] : []).concat([{ label: 'Close' }]) });
    }
    U.modal({ title: 'Share Knowledge Base', sub: esc(k.name) + ' · ' + esc(wsName), body: '<div class="sh2" data-sh></div>', onCancel: function () { undo(); k.general = gen0; k.genPerm = gp0; },
      buttons: [{ label: 'Copy link', cls: 'btn-g f-left', fn: function () { copy('https://ecp.msb.com.vn/kb/' + k.id, 'Link copied'); return false; } }, { label: 'Cancel' }, { label: 'Done', cls: 'btn-p', fn: function () { U.toast('Sharing updated'); if (location.hash.slice(1) === 'access' || /-access$/.test(location.hash)) APP.rerender(); } }],
      mount: function (sc) {
        var box = sc.querySelector('[data-sh]');
        box.innerHTML = '<div class="sh2-a"></div><div class="sh2-g"></div><section class="sh2-l"></section>';
        function drawAdd() { box.querySelector('.sh2-a').innerHTML = addSec(); }
        function drawGen() { box.querySelector('.sh2-g').innerHTML = genSec(); }
        function drawList() { var l = box.querySelector('.sh2-l'), st = l.querySelector('.sh2-list'), y = st ? st.scrollTop : 0; l.innerHTML = listSec(); l.querySelector('.sh2-list').scrollTop = y; }
        function draw() { drawAdd(); drawGen(); drawList(); }
        draw();
        wireSearch(box, 'sh-q', function (q) { return acItems(candidates(), q, 'No users found in this workspace'); }, function (key) { SHR.addKb(k, { kind: 'user', who: key.slice(2) }, S.np); drawAdd(); drawList(); });
        function aRefresh(f) { var E = agentErr(), on = !!(S.T[f] && E[f]); var el = box.querySelector('[data-aerr="' + f + '"]'), inp = box.querySelector('[data-af="' + f + '"]'); if (el) el.textContent = on ? E[f] : ''; if (inp) inp.classList.toggle('is-err', on); var b = box.querySelector('[data-addag]'); if (b) b.disabled = !!Object.keys(E).length; }
        box.addEventListener('focusout', function (e) { var f = e.target.getAttribute && e.target.getAttribute('data-af'); if (f) { S.T[f] = 1; aRefresh(f); } });
        box.addEventListener('change', function (e) {
          if (e.target.id === 'sh-idt') { S.idt = e.target.value; drawAdd(); }
          if (e.target.id === 'sh-np') S.np = e.target.value;
          if (e.target.hasAttribute('data-gperm')) { k.genPerm = e.target.value; drawGen(); U.toast('Everyone in ' + wsName + ': ' + permLabel(k.genPerm)); }
          if (e.target.hasAttribute('data-sperm')) { var mm = members()[+e.target.getAttribute('data-sperm')]; if (e.target.value === 'view') mm.it.perm = 'view'; else delete mm.it.perm; U.toast(U.user(mm.g.who).name + ': ' + permLabel(e.target.value)); }
          var af = e.target.getAttribute('data-af'); if (af) { S[af] = e.target.value; S.T[af] = 1; drawAdd(); }
        });
        /* close the general-access popover on any click outside it */
        sc.addEventListener('mousedown', function (e) { if (S.pop && !e.target.closest('.sh2-gen')) { S.pop = false; drawGen(); } });
        box.addEventListener('click', function (e) {
          var b;
          if ((b = e.target.closest('[data-tab]'))) { S.tab = b.getAttribute('data-tab'); drawAdd(); return; }
          if (e.target.closest('[data-gpop]')) { S.pop = !S.pop; drawGen(); return; }
          if ((b = e.target.closest('[data-gen]'))) { k.general = b.getAttribute('data-gen'); if (pub() && !k.genPerm) k.genPerm = 'view'; S.pop = false; draw(); U.toast('General access: ' + (pub() ? 'Public' : 'Private')); return; }
          if (e.target.closest('[data-addag]')) { var a = { kind: 'agent', aid: S.aid, name: D.AGENT_REG[S.aid], idt: S.idt }; if (S.idt === 'bound') a.uid = S.uid; SHR.addKb(k, a); S.aid = S.uid = ''; S.T = {}; drawAdd(); drawList(); return; }
          if ((b = e.target.closest('[data-more]'))) {
            var i = b.getAttribute('data-more');
            U.menu(b, [{ label: 'View access details', icon: 'eye', fn: function () { details(i, box, function () { drawAdd(); drawList(); }); } }, '-', { label: 'Remove access', icon: 'trash', danger: true, fn: function () { var m = members()[+i]; SHR.dropItem(m.g, m.it); U.toast('Access removed'); drawAdd(); drawList(); } }]);
            return;
          }
          if (e.target.closest('select, button, a')) return;
          if ((b = e.target.closest('[data-acc]')) && b.getAttribute('data-acc')) details(b.getAttribute('data-acc'), box, function () { drawAdd(); drawList(); });
        });
      } });
  }

  /* Document share. Workspace KB: the document follows the workspace, or is restricted to chosen people/agents.
     Restricted KB: the document is restricted to the KB's people/agents; you can only remove them or add them back. */
  function shareDoc(k, d) {
    var undo = SHR.snap(), r0 = !!d.restrict, wsName = D.WS[U.user(k.owner).ws];
    function restricted() { return k.general === 'restricted' || d.restrict; }
    function members() {
      var out = [];
      SHR.kbItems(k).forEach(function (m) { if (!(m.it.except && m.it.except.indexOf(d.id) !== -1)) out.push(m); });
      SHR.docItems(k, d).forEach(function (m) { out.push(m); });
      return out;
    }
    function excluded() { return SHR.kbItems(k).filter(function (m) { return m.it.except && m.it.except.indexOf(d.id) !== -1; }); }
    function candidates() {
      var has = {}; has['u:' + k.owner] = 1; members().forEach(function (m) { has[SHR.key(m.g)] = 1; });
      var c = excluded().map(function (m) { return m.g; });
      if (k.general === 'workspace') c = c.concat(SHR.ws(k).filter(function (id) { return !has['u:' + id] && !c.some(function (g) { return g.who === id; }); }).map(function (id) { return { kind: 'user', who: id }; }));
      return c;
    }
    function body() {
      var ms = members(), cands = candidates();
      var gen = k.general === 'workspace' ? '<div class="sh-gen"><span class="ico-sq ' + (d.restrict ? '' : 'ok') + '">' + I(d.restrict ? 'lock' : 'users') + '</span><div class="grow" style="min-width:0"><select class="sel" id="sd-gen" aria-label="General access"><option value="ws"' + (d.restrict ? '' : ' selected') + '>Workspace (same as the Knowledge Base)</option><option value="r"' + (d.restrict ? ' selected' : '') + '>Restricted</option></select><div class="xs muted" style="margin-top:4px">' + (d.restrict ? 'Only the people and agents listed below can open this document.' : 'Anyone in ' + esc(wsName) + ' (' + SHR.ws(k).length + ' members) can open this document.') + '</div></div>' + (d.restrict ? '' : '<span class="pill ok">Full access</span>') + '</div>'
        : '<div class="sh-gen"><span class="ico-sq">' + I('lock') + '</span><div class="grow"><b class="sm">Restricted</b><div class="xs muted">The Knowledge Base is restricted, so this document is too. Only people and agents with access to the Knowledge Base can be added.</div></div></div>';
      return '<div class="sh">' +
        (restricted() ? '<section><h3 class="sub">Add people or agents</h3>' + (cands.length ? pSearch('sd-q', k.general === 'workspace' ? 'Search people in ' + esc(wsName) : 'Search people and agents of this Knowledge Base', []) : '<p class="sm muted" style="margin:0">' + (k.general === 'workspace' ? 'Everyone in the workspace already has access.' : 'Everyone with access to the Knowledge Base already has access to this document. To add someone new, share the Knowledge Base first.') + '</p>') + '</section>' : '') +
        '<section><h3 class="sub">General access</h3>' + gen + '</section>' +
        '<section>' + (function () {
          var shown = ms.map(function (m, i) { return { m: m, i: i }; }).filter(function (x) { return restricted() || x.m.g.kind === 'agent'; });
          var rows = pRow({ kind: 'user', who: k.owner }, badge(null, true)) + (restricted() ? '' : wsRow(k)) + shown.map(function (x) { return pRow(x.m.g, badge(x.m.g, false, x.m.it) + (x.m.it.docs ? '<span class="xs faint">This document</span>' : '<span class="xs faint">Via KB</span>'), restricted() ? String(x.i) : ''); }).join('');
          return accList(restricted() ? 'People &amp; agents with access' : 'Who has access', restricted() ? 1 + shown.length : SHR.ws(k).length + ' people · ' + shown.length + ' agent' + (shown.length === 1 ? '' : 's'), rows);
        })() + '</section></div>';
    }
    U.modal({ title: 'Share document', sub: '<span class="pill">Document</span> ' + esc(d.name) + ' · ' + esc(k.name), body: '<div data-sd></div>', onCancel: function () { undo(); d.restrict = r0; },
      buttons: [{ label: 'Copy link', cls: 'btn-g f-left', fn: function () { copy('https://ecp.msb.com.vn/doc/' + d.id, 'Link copied'); return false; } }, { label: 'Cancel' }, { label: 'Done', cls: 'btn-p', fn: function () { U.toast('Document sharing updated'); } }],
      mount: function (sc) {
        var box = sc.querySelector('[data-sd]');
        function draw() { box.innerHTML = body(); }
        draw();
        wireSearch(box, 'sd-q', function (q) { return acItems(candidates(), q, k.general === 'workspace' ? 'No users found in this workspace' : 'No one else has access to this Knowledge Base'); }, function (key) {
          var ex = excluded().filter(function (m) { return SHR.key(m.g) === key; })[0];
          if (ex) { ex.it.except.splice(ex.it.except.indexOf(d.id), 1); if (!ex.it.except.length) delete ex.it.except; }
          else { var who = key.slice(2), g = D.GRANTS.filter(function (x) { return x.kind === 'user' && x.who === who && x.items.some(function (it) { return it.kb === k.id && it.docs; }); })[0];
            if (g) g.items.filter(function (it) { return it.kb === k.id; })[0].docs.push(d.id); else D.GRANTS.unshift({ id: Date.now(), kind: 'user', who: who, items: [{ kb: k.id, docs: [d.id] }], by: D.ME, at: D.NOW.toISOString() }); }
          draw();
        });
        box.addEventListener('change', function (e) { if (e.target.id === 'sd-gen') { d.restrict = e.target.value === 'r'; draw(); } });
        box.addEventListener('click', function (e) {
          var b = e.target.closest('[data-rm]'); if (!b) return;
          var m = members()[+b.getAttribute('data-rm')];
          if (m.it.docs) { m.it.docs.splice(m.it.docs.indexOf(d.id), 1); if (!m.it.docs.length) SHR.dropItem(m.g, m.it); }
          else { m.it.except = (m.it.except || []).concat([d.id]); }
          draw();
        });
      } });
  }

  function access() { var o = window.ACCESSUI(); return { title: 'Access management', crumbs: [['Access management']], html: o.html, mount: o.mount }; }

  /* ---------- Help & Support ---------- */
  var GUIDES = [
    ['book', 't1', 'Getting started', 'Create a Knowledge Base, add documents and invite your team.', ['Open Knowledge Bases and choose Create Knowledge Base.', 'Name the KB and choose its access scope: Workspace or Restricted.', 'Upload documents in Sources. Processing runs automatically in Construction.', 'Invite people in Settings › People access.']],
    ['file', 't2', 'Managing documents', 'Upload, sync, preview and version the documents in a KB.', ['Sources lists every document with its status and version.', 'Open a document to see its preview, chunks, graph, metadata and history.', 'Edits create a draft. Confirm the changes, then publish the Knowledge Base to create a new version.']],
    ['shieldc', 't3', 'Correcting knowledge', 'Fix entities, relationships and types.', ['Knowledge Correction › Instance lets you edit triples or draw new relationships.', 'Publish creates a new KB version with your corrections.']],
    ['flask', 't4', 'Evaluating quality', 'Build test questions and measure retrieval and answers.', ['Add questions in Dataset & Test Cases, or let ECP suggest them from documents.', 'Choose criteria and passing thresholds in Criteria & Results.', 'Run the evaluation and inspect each question that failed.']]
  ];
  var FAQ = [
    ['Who can see a Knowledge Base I create?', 'Only you, until you share it. People you share a KB or a document with can edit or only view it, as you choose. Agents can only retrieve content. Manage people and agents in Access management.'],
    ['Why is my document stuck in Processing?', 'Large or scanned files take longer. Check Construction › Running for its current step. Scanned PDFs without a text layer fail at extraction: use Retry on the file in its job to run OCR.'],
    ['What is the difference between a draft and a published version?', 'Edits to documents or knowledge are saved as a draft. Search, Q&A and APIs only use published versions, so your changes reach users when you publish.'],
    ['Can I restore an older version of a KB?', 'Yes. Open Versions, choose a version in the timeline and select Restore. ECP publishes it as a new version, so nothing is lost.'],
    ['What is the difference between Instance and Ontology?', 'Ontology defines the types (Entity Types, Relationship Types and their properties). Instances are the concrete entities and relationships extracted from your documents.'],
    ['How are evaluation results calculated?', 'Each question is scored on the criteria you enable. A question passes when every enabled criterion reaches its threshold.']
  ];
  function help() {
    var h = '<div class="page-h"><div><h1>Help &amp; Support</h1><p>Guides, answers to common questions and ways to reach the ECP team.</p></div></div>' +
      '<label class="search" style="max-width:520px"><span class="sr">Search help</span>' + I('search') + '<input class="inp" id="hp-q" placeholder="Search guides and questions"></label>' +
      '<section style="display:flex;flex-direction:column;gap:10px"><h2 class="sec">User guides</h2><div class="help-grid">' + GUIDES.map(function (g, i) { return '<button type="button" class="panel help-c" data-guide="' + i + '" style="text-align:left;font:inherit"><span class="kb-ico ' + g[1] + '">' + I(g[0]) + '</span><b>' + g[2] + '</b><span class="sm muted">' + g[3] + '</span></button>'; }).join('') + '</div></section>' +
      '<div class="grid-32"><section class="panel"><div class="panel-h"><h2 class="sec grow">Frequently asked questions</h2></div><div class="faq" data-faq>' + FAQ.map(function (f) { return '<details><summary>' + esc(f[0]) + '</summary><p>' + esc(f[1]) + '</p></details>'; }).join('') + '</div><div class="empty" data-faq-empty hidden><b>No matching questions</b><span class="sm">Contact support and we will help.</span></div></section>' +
      '<div style="display:flex;flex-direction:column;gap:16px"><section class="panel"><div class="panel-h"><h2 class="sec grow">Product documentation</h2></div><div class="list">' + [['API reference', 'Endpoints, parameters and examples', 'code'], ['Release notes', 'What changed in ECP 2.4', 'spark'], ['Ontology guide', 'How to design Entity and Relationship Types', 'graph']].map(function (d, i) { return '<button type="button" class="li" data-doc="' + i + '"><span class="faint">' + I(d[2] === 'code' ? 'file' : d[2]) + '</span><div class="grow"><div class="t">' + d[0] + '</div><div class="xs faint">' + d[1] + '</div></div><span class="faint">' + I('chevr') + '</span></button>'; }).join('') + '</div></section>' +
      '<section class="panel"><div class="panel-h"><h2 class="sec grow">Contact support</h2></div><div class="panel-b form"><div class="dl"><dt>Email</dt><dd class="row"><span style="user-select:all">ecp-support@msb.com.vn</span><button type="button" class="btn btn-g btn-sm btn-i" data-copymail aria-label="Copy email">' + I('copy') + '</button></dd><dt>Hotline</dt><dd style="user-select:all">1900 6083 · ext. 4521</dd><dt>Hours</dt><dd>Mon–Fri, 8:00–17:30</dd></div><button type="button" class="btn btn-p" data-ticket>' + I('msg') + 'Create support ticket</button></div></section></div></div>';
    return { title: 'Help & Support', crumbs: [['Help & Support']], html: h, mount: function (root) {
      root.querySelector('#hp-q').addEventListener('input', function (e) {
        var q = e.target.value.toLowerCase(), n = 0;
        root.querySelectorAll('[data-faq] details').forEach(function (d, i) { var hit = !q || (FAQ[i][0] + FAQ[i][1]).toLowerCase().indexOf(q) !== -1; d.hidden = !hit; d.open = !!q && hit; if (hit) n++; });
        root.querySelectorAll('[data-guide]').forEach(function (b, i) { b.hidden = !!q && (GUIDES[i][2] + GUIDES[i][3]).toLowerCase().indexOf(q) === -1; });
        root.querySelector('[data-faq-empty]').hidden = n > 0;
      });
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-guide]'))) { var g = GUIDES[+b.getAttribute('data-guide')]; U.modal({ drawer: true, title: g[2], sub: g[3], body: '<ol class="steps">' + g[4].map(function (s, i) { return '<li><span class="dot" style="background:var(--accent-soft);color:var(--accent-ink);font-size:12px;font-weight:600">' + (i + 1) + '</span><span>' + esc(s) + '</span><span></span></li>'; }).join('') + '</ol>' }); return; }
        if ((b = e.target.closest('[data-doc]'))) {
          var i = +b.getAttribute('data-doc');
          var body = i === 0 ? '<p class="muted" style="margin-bottom:12px">All endpoints use your personal access token and return JSON.</p>' + Object.keys(D.APIS).map(function (k) { var a = D.APIS[k]; return '<div style="padding:10px 0;border-top:1px solid var(--line)"><b>' + a.n + '</b><div class="mono faint">' + a.path + '</div><div class="sm muted">' + a.d + '</div></div>'; }).join('') :
            i === 1 ? '<h3 class="sub">ECP 2.4 · 28 Nov 2026</h3><ul class="muted" style="padding-left:18px"><li>Draw relationships directly on the Knowledge Graph.</li><li>Ontology Graph can be filtered by document.</li><li>Simpler evaluation criteria with pass thresholds.</li><li>Document sharing.</li></ul>' :
            '<p class="muted">Start from the questions users ask. Each Entity Type should be something people search for by name; each Relationship Type should connect two types in a sentence you can find in your documents. Keep properties to the facts you need to filter or display.</p>';
          U.modal({ drawer: true, title: b.querySelector('.t').textContent, body: body }); return;
        }
        if (e.target.closest('[data-copymail]')) return copy('ecp-support@msb.com.vn', 'Email copied');
        if (e.target.closest('[data-ticket]')) {
          U.modal({ title: 'Create support ticket', body: '<div class="form"><label class="fld">Subject<input class="inp" id="tk-s" placeholder="Short summary of the problem"></label><label class="fld">Knowledge Base<select class="sel" id="tk-k"><option>Not related to a KB</option>' + D.KBS.map(function (k) { return '<option>' + esc(k.name) + '</option>'; }).join('') + '</select></label><label class="fld">Description<textarea class="ta" id="tk-d" placeholder="What happened, and what did you expect?"></textarea></label></div>',
            buttons: [{ label: 'Cancel' }, { label: 'Submit ticket', cls: 'btn-p', fn: function (sc) { if (!U.need(sc, '#tk-s', 'Add a subject.')) return false; U.toast('Ticket SUP-2291 created. We will reply by email.'); } }] });
        }
      });
    } };
  }

  window.L1P = { 'knowledge-bases': kbs, notifications: notifications, account: account, help: help };
})();
