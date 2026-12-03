/* Level 1 · ECP Workspace: Overview, Knowledge Bases, My Activities, Notifications, Settings, Help & Support. */
(function () {
  var D = window.ECP, U = window.UI, I = U.I, esc = U.esc;
  var F = { q: '', status: '', owner: '', upd: '', view: U.load('kbview', 'grid') };
  window.PAGER = window.PAGER || {};
  function kbLink(k) { return '#kb-' + k.id + '-overview'; }
  function kbName(id) { var k = APP.kb(id); return k ? k.name : id; }

  /* ---------- KB actions shared by L1 and L2 ---------- */
  var KBACT = window.KBACT = {
    share: function (k) {
      var people = (D.ACCESS[k.id] || [[k.owner, 'Owner']]);
      U.modal({ title: 'Share "' + k.name + '"', sub: 'People you invite get access to this Knowledge Base only.', body:
        '<div class="form"><div class="row"><input class="inp grow" id="sh-email" placeholder="Name or email, e.g. hoa.le@msb.com.vn" aria-label="Email"><select class="sel" id="sh-role" aria-label="Role"><option>Viewer</option><option>Reviewer</option><option>Editor</option></select></div>' +
        '<div><div class="xs faint" style="margin-bottom:6px">People with access</div><div class="list" style="border:1px solid var(--line);border-radius:10px">' + people.map(function (p) { return '<div class="li" style="padding:9px 12px">' + U.av(p[0], true) + '<div class="grow"><div class="t">' + esc(U.user(p[0]).name) + '</div><div class="xs faint">' + esc(U.user(p[0]).email) + '</div></div><span class="muted sm">' + p[1] + '</span></div>'; }).join('') + '</div></div>' +
        '<div class="row"><span class="muted sm grow">' + I('link') + ' Only people with access can open the link.</span><button type="button" class="btn btn-sm" data-copylink>' + I('copy') + 'Copy link</button></div></div>',
        buttons: [{ label: 'Done' }, { label: 'Send invite', cls: 'btn-p', fn: function (sc) {
          if (!U.need(sc, '#sh-email', 'Enter an email address.')) return false;
          var em = sc.querySelector('#sh-email').value.trim(); D.ACCESS[k.id] = D.ACCESS[k.id] || people; U.toast('Invited ' + em + ' as ' + sc.querySelector('#sh-role').value);
        } }],
        mount: function (sc) { sc.querySelector('[data-copylink]').onclick = function () { copy('https://ecp.msb.com.vn/kb/' + k.id, 'Link copied'); }; } });
    },
    more: function (btn, k, after) {
      var own = k.role === 'Owner', items = [
        { label: 'Open', icon: 'arrowr', fn: function () { location.hash = 'kb-' + k.id + '-overview'; } },
        { label: 'Share', icon: 'share', fn: function () { KBACT.share(k); } },
        { label: 'Copy link', icon: 'link', fn: function () { copy('https://ecp.msb.com.vn/kb/' + k.id, 'Link copied'); } }, '-'];
      if (own) {
        items.push({ label: 'Edit details', icon: 'edit', fn: function () { KBACT.edit(k, after); } });
        items.push({ label: k.status === 'Inactive' ? 'Activate' : 'Deactivate', icon: 'eye', fn: function () { k.status = k.status === 'Inactive' ? 'Active' : 'Inactive'; U.toast(k.name + ' is now ' + k.status.toLowerCase()); (after || APP.rerender)(); } });
        items.push({ label: 'Delete', icon: 'trash', danger: true, fn: function () { U.confirm({ title: 'Delete Knowledge Base?', text: '"' + esc(k.name) + '" and all its documents, knowledge and versions will be deleted for everyone. This cannot be undone.', ok: 'Delete', danger: true, fn: function () { D.KBS.splice(D.KBS.indexOf(k), 1); U.toast('Knowledge Base deleted'); location.hash === '#knowledge-bases' ? APP.rerender() : (location.hash = 'knowledge-bases'); } }); } });
      } else {
        items.push({ label: 'Leave Knowledge Base', icon: 'logout', danger: true, fn: function () { U.confirm({ title: 'Leave Knowledge Base?', text: 'You will lose access to "' + esc(k.name) + '" until the owner invites you again.', ok: 'Leave', danger: true, fn: function () { D.KBS.splice(D.KBS.indexOf(k), 1); U.toast('You left ' + k.name); location.hash === '#knowledge-bases' ? APP.rerender() : (location.hash = 'knowledge-bases'); } }); } });
      }
      U.menu(btn, items);
    },
    edit: function (k, after) {
      U.modal({ title: 'Edit details', body: '<div class="form"><label class="fld">Name<input class="inp" id="ke-n" value="' + esc(k.name) + '"></label><label class="fld">Description<textarea class="ta" id="ke-d">' + esc(k.desc) + '</textarea></label><label class="fld">Tags<span class="hint">Separate tags with commas</span><input class="inp" id="ke-t" value="' + esc(k.tags.join(', ')) + '"></label></div>',
        buttons: [{ label: 'Cancel' }, { label: 'Save', cls: 'btn-p', fn: function (sc) {
          if (!U.need(sc, '#ke-n', 'Name is required.')) return false;
          k.name = sc.querySelector('#ke-n').value.trim(); k.desc = sc.querySelector('#ke-d').value.trim(); k.tags = sc.querySelector('#ke-t').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
          k.updated = D.NOW.toISOString(); U.toast('Details saved'); (after || APP.rerender)();
        } }] });
    },
    create: function () {
      U.modal({ title: 'Create Knowledge Base', sub: 'You will be the owner. You can add documents and invite people next.', body:
        '<div class="form"><label class="fld">Name<input class="inp" id="kc-n" placeholder="e.g. Quy định bảo lãnh ngân hàng" maxlength="80"></label>' +
        '<label class="fld">Description<textarea class="ta" id="kc-d" placeholder="What knowledge does this KB hold and who is it for?"></textarea></label>' +
        '<div class="form-2"><label class="fld">Tags<input class="inp" id="kc-t" placeholder="Tín dụng, KHDN"></label><label class="fld">Ontology<select class="sel" id="kc-o"><option>Global (default)</option><option>Tín dụng doanh nghiệp</option><option>Sản phẩm thẻ tín dụng</option><option>Start empty</option></select></label></div>' +
        '<label class="fld">Add documents from<select class="sel" id="kc-s"><option>Upload files later</option><option>ECM folder</option><option>S3 bucket</option><option>Confluence space</option></select></label></div>',
        buttons: [{ label: 'Cancel' }, { label: 'Create', cls: 'btn-p', fn: function (sc) {
          if (!U.need(sc, '#kc-n', 'Give the Knowledge Base a name.')) return false;
          var id = 'kb' + (Date.now() % 100000), tags = sc.querySelector('#kc-t').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
          D.KBS.unshift({ id: id, name: sc.querySelector('#kc-n').value.trim(), desc: sc.querySelector('#kc-d').value.trim() || 'No description yet.', tags: tags, icon: 'db', tone: 't1', status: 'Draft', ver: 'v0', owner: D.ME, role: 'Owner', updated: D.NOW.toISOString(), created: D.NOW.toISOString(), accessed: D.NOW.toISOString(), docs: 0, chunks: 0, ents: 0, rels: 0, lang: 'Vietnamese', source: sc.querySelector('#kc-s').value, fresh: true });
          D.DOCS[id] = []; D.ACCESS[id] = [[D.ME, 'Owner', D.NOW.toISOString()]];
          D.ACT.unshift({ at: D.NOW.toISOString(), kb: id, by: D.ME, type: 'Edit', t: 'Created Knowledge Base' });
          U.toast('Knowledge Base created'); location.hash = 'kb-' + id + '-overview';
        } }] });
    }
  };
  function copy(text, msg) {
    try { navigator.clipboard.writeText(text).then(function () { U.toast(msg); }, function () { U.toast('Copy this link: ' + text); }); } catch (e) { U.toast('Copy this link: ' + text); }
  }
  window.COPY = copy;

  /* ---------- Platform Overview: scale, processing, quality and recent activity of the KBs the user can access ---------- */
  var PER = 30;
  var DAY = 86400000;
  function sum(a, f) { return a.reduce(function (s, x) { return s + f(x); }, 0); }
  function bucket(d) { return d.status === 'Published' || d.status === 'Draft' ? 'Processed' : d.status; }
  var STC = { Processed: ['ok', 'var(--ok)'], Processing: ['info', 'var(--info)'], Queued: ['', 'var(--line-2)'], Failed: ['err', 'var(--err)'] };
  function stats() {
    var kbs = D.KBS, docs = [], c = { Processed: 0, Processing: 0, Queued: 0, Failed: 0 };
    kbs.forEach(function (k) { (D.DOCS[k.id] || []).forEach(function (d) { var b = bucket(d); if (c[b] != null) { c[b]++; docs.push({ d: d, k: k, b: b }); } }); });
    var iss = kbs.map(function (k) {
      var a = k.id === 'credit' ? ['high', 'medium', 'low'].map(function (s) { return D.ISSUES.filter(function (x) { return !x.done && x.sev === s; }).length; }) : D.ISSUE_KB[k.id] || [0, 0, 0];
      return { k: k, a: a, n: a[0] + a[1] + a[2] };
    }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; });
    var ev = kbs.map(function (k) { var e = k.id === 'credit' && window.EVALSUM ? window.EVALSUM() : D.EVAL_KB[k.id]; return e ? { k: k, e: e } : null; }).filter(Boolean);
    return { kbs: kbs, docs: docs, c: c, iss: iss, ev: ev, ents: sum(kbs, function (k) { return k.ents; }), rels: sum(kbs, function (k) { return k.rels; }) };
  }
  /* buckets for the trend chart, oldest first: daily for 7/30 days, weekly for 90 days */
  function buckets(per) {
    var size = per === 90 ? 7 : 1, out = [];
    for (var i = 0; i < per; i += size) {
      var days = D.SERIES.slice(i, Math.min(per, i + size)), to = new Date(D.NOW - i * DAY), from = new Date(D.NOW - (i + days.length - 1) * DAY);
      out.unshift({ from: from, to: to, p: sum(days, function (x) { return x.p; }), f: sum(days, function (x) { return x.f; }) });
    }
    return out;
  }
  var DFS = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Ho_Chi_Minh' }), WD = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });
  function blabel(b, long) { return +b.from === +b.to ? (long ? U.date(b.to.toISOString()) : PER === 7 ? WD.format(b.to) : DFS.format(b.to)) : DFS.format(b.from) + ' – ' + DFS.format(b.to); }
  function chart(bs) {
    var W = 720, H = 190, L = 30, B = 22, T = 8, max = Math.max(1, Math.max.apply(null, bs.map(function (b) { return b.p + b.f; })));
    var step = max <= 4 ? 1 : max <= 10 ? 2 : max <= 25 ? 5 : 10, top = Math.ceil(max / step) * step, slot = (W - L) / bs.length, bw = Math.min(22, slot * 0.62);
    function y(v) { return T + (H - T - B) * (1 - v / top); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Documents processed per ' + (PER === 90 ? 'week' : 'day') + '">';
    for (var v = 0; v <= top; v += step) s += '<line x1="' + L + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--line)" stroke-width="1"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="11" fill="var(--fg-3)">' + v + '</text>';
    var every = bs.length > 20 ? 5 : bs.length > 10 ? 2 : 1;
    bs.forEach(function (b, i) {
      var x = L + slot * i + (slot - bw) / 2, yp = y(b.p), yf = y(b.p + b.f);
      if (b.p) s += '<path d="M' + x + ' ' + y(0) + 'V' + (yp + 3) + 'q0 -3 3 -3h' + (bw - 6) + 'q3 0 3 3V' + y(0) + 'z" fill="var(--ok)"/>';
      if (b.f) s += '<path d="M' + x + ' ' + (b.p ? yp - 2 : y(0)) + 'V' + (yf + 3) + 'q0 -3 3 -3h' + (bw - 6) + 'q3 0 3 3V' + (b.p ? yp - 2 : y(0)) + 'z" fill="var(--err)"/>';
      if ((bs.length - 1 - i) % every === 0) s += '<text x="' + (i === bs.length - 1 ? x + bw : x + bw / 2) + '" y="' + (H - 6) + '" text-anchor="' + (i === bs.length - 1 ? 'end' : 'middle') + '" font-size="11" fill="var(--fg-3)">' + esc(PER === 90 ? DFS.format(b.to) : blabel(b)) + '</text>';
      s += '<rect data-bk="' + i + '" x="' + (L + slot * i) + '" y="' + T + '" width="' + slot + '" height="' + (H - T - B) + '" fill="transparent" style="cursor:pointer"><title>' + esc(blabel(b, true)) + ': ' + b.p + ' processed, ' + b.f + ' failed</title></rect>';
    });
    return s + '</svg>';
  }
  function statusDrawer(st) {
    var S = stats(), list = S.docs.filter(function (x) { return x.b === st; }), by = {};
    list.forEach(function (x) { (by[x.k.id] = by[x.k.id] || { k: x.k, ds: [] }).ds.push(x.d); });
    var groups = Object.keys(by).map(function (id) { return by[id]; }).sort(function (a, b) { return b.ds.length - a.ds.length; });
    U.modal({ drawer: true, title: (st === 'Failed' ? 'Failed documents' : st + ' documents') + ' · ' + list.length, sub: 'Across the Knowledge Bases you can access', body: groups.length ? groups.map(function (g) {
      return '<section style="padding:12px 0;border-top:1px solid var(--line)"><div class="row"><span class="kb-ico ' + g.k.tone + '">' + I(g.k.icon) + '</span><b class="grow trunc">' + esc(g.k.name) + '</b><span class="muted sm">' + g.ds.length + '</span></div>' +
        (st === 'Processed' ? '' : '<div style="margin:8px 0 0 38px;display:flex;flex-direction:column;gap:6px">' + g.ds.map(function (d) { return '<div class="sm"><div class="trunc">' + esc(d.name) + '</div>' + (d.err ? '<div class="xs" style="color:var(--err)">' + esc(d.err) + '</div>' : '<div class="xs faint">Updated ' + U.rel(d.updated) + '</div>') + '</div>'; }).join('') + '</div>') +
        '<div class="row" style="margin:10px 0 0 38px;gap:6px"><button type="button" class="btn btn-sm" data-godocs="' + g.k.id + ':' + st + '">' + I('file') + 'View in Sources</button>' + (st === 'Processed' ? '' : '<button type="button" class="btn btn-sm btn-g" data-gojobs="' + g.k.id + ':' + (st === 'Failed' ? 'history' : 'running') + '">' + I('layers') + 'View jobs</button>') + '</div></section>';
    }).join('') : '<div class="empty"><b>No ' + st.toLowerCase() + ' documents</b><span class="sm">Nothing to show right now.</span></div>',
      mount: function (sc) {
        sc.addEventListener('click', function (e) {
          var b = e.target.closest('[data-godocs]'), j = e.target.closest('[data-gojobs]');
          if (b) { var p = b.getAttribute('data-godocs').split(':'); window.L2U.srcFilter(p[1] === 'Processed' ? 'Published' : p[1]); location.hash = 'kb-' + p[0] + '-sources'; }
          if (j) { var q = j.getAttribute('data-gojobs').split(':'); window.L2U.cTab(q[1]); location.hash = 'kb-' + q[0] + '-construction'; }
        });
      } });
  }
  function dayDrawer(b) {
    var kbs = D.KBS.filter(function (k) { return k.docs; }), share = [], left = b.p;
    /* split the bucket's processed documents over the KBs with sources, largest first */
    ['credit', 'kyc', 'core', 'digital', 'deposit', 'hr'].forEach(function (id, i) { var n = i === 5 ? left : Math.min(left, Math.ceil(left / 2)); if (n > 0) { share.push([id, n]); left -= n; } });
    var fails = b.f ? D.KBS.map(function (k) { return (D.DOCS[k.id] || []).filter(function (d) { return d.status === 'Failed' && new Date(d.updated) >= new Date(+b.from - DAY) && new Date(d.updated) <= new Date(+b.to + DAY); }).map(function (d) { return [k, d]; }); }).reduce(function (a, x) { return a.concat(x); }, []) : [];
    U.modal({ drawer: true, title: blabel(b, true), sub: b.p + ' processed · ' + b.f + ' failed', body: (b.p ? '<h3 class="sub" style="margin-bottom:6px">Processed by Knowledge Base</h3><div class="list" style="border:1px solid var(--line);border-radius:10px">' + share.map(function (s) { var k = APP.kb(s[0]); return '<a class="li" style="padding:9px 12px" href="#kb-' + k.id + '-construction" data-hist><span class="grow sm trunc">' + esc(k.name) + '</span><span class="sm">' + s[1] + '</span><span class="faint">' + I('chevr') + '</span></a>'; }).join('') + '</div>' : '<p class="muted sm">No documents were processed in this period.</p>') +
      (b.f ? '<h3 class="sub" style="margin:16px 0 6px">Failed</h3><div class="list" style="border:1px solid var(--line);border-radius:10px">' + (fails.length ? fails.map(function (x) { return '<a class="li" style="padding:9px 12px;align-items:flex-start" href="#kb-' + x[0].id + '-construction" data-hist><span class="st err"></span><div class="grow"><div class="sm trunc">' + esc(x[1].name) + '</div><div class="xs faint">' + esc(x[0].name) + '</div></div></a>'; }).join('') : '<div class="li sm muted" style="padding:9px 12px">' + b.f + ' document' + (b.f > 1 ? 's' : '') + ' failed and ' + (b.f > 1 ? 'were' : 'was') + ' later reprocessed.</div>') + '</div>' : ''),
      mount: function (sc) { sc.addEventListener('click', function (e) { if (e.target.closest('[data-hist]')) window.L2U.cTab('history'); }); } });
  }
  function overview() {
    var S = stats(), total = S.docs.length;
    if (!S.kbs.length) return { title: 'Overview', crumbs: [['Overview']], html: '<div class="page-h"><div><h1>Overview</h1></div></div><div class="panel empty" style="padding:48px"><span class="ico-sq acc" style="width:40px;height:40px">' + I('db') + '</span><b>No Knowledge Bases yet</b><span class="sm">Create a Knowledge Base or ask a colleague to share one with you.</span><button type="button" class="btn btn-p btn-sm" data-create style="margin-top:6px">' + I('plus') + 'Create Knowledge Base</button></div>', mount: function (root) { root.querySelector('[data-create]').onclick = KBACT.create; } };
    var ser = D.SERIES.slice(0, PER), addP = sum(ser, function (x) { return x.p; }), newKb = S.kbs.filter(function (k) { return (D.NOW - new Date(k.created)) / DAY <= PER; }).length, per = 'in last ' + PER + ' days';
    function kpi(icon, label, val, trend, href) { return '<a class="panel kpi" href="#' + href + '"><span class="ico-sq acc">' + I(icon) + '</span><span class="l">' + label + '</span><span class="v">' + U.num(val) + '</span><span class="s">' + trend + '</span></a>'; }
    var up = function (n, w) { return n ? '<b class="up">+' + U.num(n) + '</b> ' + w + ' ' + per : '<span class="faint">No change ' + per + '</span>'; };
    var h = '<div class="page-h"><div><h1>Overview</h1><p>Knowledge you can access across ' + S.kbs.length + ' Knowledge Bases.</p></div><div class="acts"><div class="seg" role="group" aria-label="Period">' + [7, 30, 90].map(function (n) { return '<button type="button" data-per="' + n + '" aria-pressed="' + (PER === n) + '">' + n + ' days</button>'; }).join('') + '</div></div></div>' +
      '<div class="kpis">' + kpi('db', 'Knowledge Bases', S.kbs.length, newKb ? up(newKb, 'new') : '<span class="faint">' + S.kbs.filter(function (k) { return k.role === 'Owner'; }).length + ' owned by you</span>', 'knowledge-bases') + kpi('file', 'Documents', total, up(addP, 'processed'), 'knowledge-bases') + kpi('graph', 'Entities', S.ents, up(Math.round(addP * 5.4), 'extracted'), 'knowledge-bases') + kpi('link', 'Relationships', S.rels, up(Math.round(addP * 3.1), 'extracted'), 'knowledge-bases') + '</div>' +
      '<div class="grid-32">' +
        '<section class="panel"><div class="panel-h"><div class="grow"><h2 class="sec">Document processing</h2><div class="xs faint">Current status of all ' + U.num(total) + ' documents</div></div></div><div class="panel-b" style="display:flex;flex-direction:column;gap:16px">' +
          '<div class="segbar" role="img" aria-label="' + Object.keys(S.c).map(function (k) { return S.c[k] + ' ' + k.toLowerCase(); }).join(', ') + '">' + Object.keys(S.c).map(function (k) { return S.c[k] ? '<i style="flex:' + S.c[k] + ';background:' + STC[k][1] + '"></i>' : ''; }).join('') + '</div>' +
          '<div class="stcells">' + Object.keys(S.c).map(function (k) { return '<button type="button" class="stcell" data-pst="' + k + '"><span class="st ' + STC[k][0] + '">' + k + '</span><span class="v">' + U.num(S.c[k]) + '</span><span class="xs faint">' + (total ? Math.round(S.c[k] / total * 1000) / 10 : 0) + '%</span></button>'; }).join('') + '</div>' +
          '<div><div class="row" style="margin-bottom:6px"><h3 class="sub grow">Processed ' + (PER === 90 ? 'per week' : 'per day') + ' · last ' + PER + ' days</h3><span class="glegend"><span><i style="background:var(--ok);border-color:var(--ok)"></i>Processed ' + addP + '</span><span><i style="background:var(--err);border-color:var(--err)"></i>Failed ' + sum(ser, function (x) { return x.f; }) + '</span></span></div>' +
          (addP + sum(ser, function (x) { return x.f; }) ? '<div class="chart" data-chart>' + chart(buckets(PER)) + '<div class="ctip" data-ctip hidden></div></div>' : '<div class="empty sm">No documents were processed in this period.</div>') + '</div></div></section>' +
        '<section class="panel"><div class="panel-h"><h2 class="sec grow">Knowledge quality</h2></div>' + quality(S) + '</section>' +
      '</div>' +
      '<div class="grid-32"><section class="panel"><div class="panel-h"><h2 class="sec grow">Recent activities</h2><a class="btn btn-g btn-sm" href="#activities">View all</a></div><div class="list">' + feed() + '</div></section>' +
        '<section class="panel" style="align-self:start"><div class="panel-h"><h2 class="sec grow">Quick actions</h2></div><div class="list">' +
          '<button type="button" class="li" data-create><span class="faint">' + I('plus') + '</span><span class="grow">Create Knowledge Base</span><span class="faint">' + I('chevr') + '</span></button>' +
          '<a class="li" href="#knowledge-bases"><span class="faint">' + I('db') + '</span><span class="grow">View Knowledge Base list</span><span class="faint">' + I('chevr') + '</span></a>' +
          '<button type="button" class="li" data-pst="Failed"><span class="faint">' + I('alert') + '</span><span class="grow">View failed jobs</span>' + (S.c.Failed ? '<span class="pill err">' + S.c.Failed + '</span>' : '') + '<span class="faint">' + I('chevr') + '</span></button>' +
        '</div></section></div>';
    return { title: 'Overview', crumbs: [['Overview']], html: h, mount: function (root) {
      var bs = buckets(PER), tip = root.querySelector('[data-ctip]'), ch = root.querySelector('[data-chart]');
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-per]'))) { PER = +b.getAttribute('data-per'); APP.rerender(); return; }
        if (e.target.closest('[data-create]')) return KBACT.create();
        if ((b = e.target.closest('[data-pst]'))) return statusDrawer(b.getAttribute('data-pst'));
        if ((b = e.target.closest('[data-bk]'))) return dayDrawer(bs[+b.getAttribute('data-bk')]);
      });
      if (ch) {
        ch.addEventListener('mousemove', function (e) {
          var r = e.target.closest('[data-bk]'); if (!r) { tip.hidden = true; return; }
          var b = bs[+r.getAttribute('data-bk')], box = ch.getBoundingClientRect(), rr = r.getBoundingClientRect();
          tip.innerHTML = '<b>' + esc(blabel(b, true)) + '</b><span><i style="background:var(--ok)"></i>Processed <b>' + b.p + '</b></span><span><i style="background:var(--err)"></i>Failed <b>' + b.f + '</b></span>';
          tip.hidden = false; tip.style.left = Math.min(box.width - tip.offsetWidth, Math.max(0, rr.left - box.left + rr.width / 2 - tip.offsetWidth / 2)) + 'px';
        });
        ch.addEventListener('mouseleave', function () { tip.hidden = true; });
      }
    } };
  }
  function quality(S) {
    var open = sum(S.iss, function (x) { return x.n; }), sev = [0, 1, 2].map(function (i) { return sum(S.iss, function (x) { return x.a[i]; }); });
    var ep = sum(S.ev, function (x) { return x.e.pass; }), et = sum(S.ev, function (x) { return x.e.total; }), rate = et ? Math.round(ep / et * 100) : null;
    var a = '<div class="qblock"><div class="row"><span class="ico-sq ' + (sev[0] ? 'err' : open ? 'warn' : 'ok') + '">' + I('shieldc') + '</span><div class="grow"><div class="muted sm">Open quality issues</div><div class="v">' + open + '</div></div></div>' +
      (open ? '<div class="segbar sm">' + sev.map(function (n, i) { return n ? '<i style="flex:' + n + ';background:' + ['var(--err)', '#E39B1A', 'var(--line-2)'][i] + '"></i>' : ''; }).join('') + '</div><div class="row wrap xs muted" style="gap:12px"><span class="sev high">' + sev[0] + ' high</span><span class="sev medium">' + sev[1] + ' medium</span><span class="sev low">' + sev[2] + ' low</span></div>' +
        '<div class="list qlist">' + S.iss.slice(0, 3).map(function (x) { return '<a class="li" href="#kb-' + x.k.id + '-issues"><span class="grow sm trunc">' + esc(x.k.name) + '</span>' + (x.a[0] ? '<span class="sev high xs">' + x.a[0] + '</span>' : '') + '<span class="sm" style="min-width:20px;text-align:right">' + x.n + '</span><span class="faint">' + I('chevr') + '</span></a>'; }).join('') + '</div>' + (S.iss.length > 3 ? '<span class="xs faint">+ ' + (S.iss.length - 3) + ' more Knowledge Bases</span>' : '')
      : '<p class="sm muted">No unresolved issues in your Knowledge Bases.</p>') + '</div>';
    var b = '<div class="qblock"><div class="row"><span class="ico-sq ' + (rate == null ? '' : rate >= 70 ? 'ok' : 'warn') + '">' + I('flask') + '</span><div class="grow"><div class="muted sm">Evaluation pass rate</div><div class="v">' + (rate == null ? '<span style="font-size:17px">Not evaluated</span>' : rate + '%') + '</div></div></div>' +
      (rate == null ? '<p class="sm muted">None of your Knowledge Bases has been evaluated yet. Run an evaluation from a KB\'s Evaluation module.</p>' :
        '<div class="bar ' + (rate >= 70 ? 'ok' : '') + '" style="height:8px"><i style="width:' + rate + '%"></i></div><div class="xs muted">' + ep + ' of ' + et + ' questions passed in the latest run · ' + S.ev.length + ' of ' + S.kbs.length + ' KBs evaluated</div>' +
        '<div class="list qlist">' + S.ev.map(function (x) { return '<a class="li" href="#kb-' + x.k.id + '-results"><span class="grow sm trunc">' + esc(x.k.name) + '</span><span class="xs faint">' + x.e.run + '</span><span class="sm" style="min-width:42px;text-align:right">' + x.e.pass + '/' + x.e.total + '</span><span class="faint">' + I('chevr') + '</span></a>'; }).join('') + '</div>') + '</div>';
    return '<div class="panel-b" style="display:flex;flex-direction:column;gap:18px">' + a + '<hr style="border:0;border-top:1px solid var(--line);margin:0">' + b + '</div>';
  }
  var FICON = { 'Job failed': 'alert', 'Job completed': 'layers', 'Document uploaded': 'upload', 'Issue detected': 'shieldc', 'Issue resolved': 'check', 'Evaluation completed': 'flask', 'KB updated': 'edit', 'KB created': 'db' };
  function feed() {
    var ids = {}; D.KBS.forEach(function (k) { ids[k.id] = 1; });
    var list = D.FEED.filter(function (a) { return ids[a.kb]; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 8);
    if (!list.length) return '<div class="empty sm"><b>No recent activity</b><span>Activity in your Knowledge Bases will appear here.</span></div>';
    return list.map(function (a) {
      return '<a class="li" href="#kb-' + a.kb + '-' + a.go + '"' + (a.go === 'construction' ? ' data-hist' : '') + '><span class="ico-sq ' + a.st + '">' + I(FICON[a.type] || 'activity') + '</span><div class="grow"><div class="sm trunc">' + esc(a.t) + '</div><div class="xs faint trunc">' + esc(kbName(a.kb)) + ' · ' + a.type + '</div></div><span class="when" style="min-width:92px;text-align:right">' + U.rel(a.at) + '</span></a>';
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
    return '<article class="kbc" data-open="' + k.id + '" tabindex="0" aria-label="' + esc(k.name) + '"><div class="kbc-top"><span class="kb-ico lg ' + k.tone + '">' + I(k.icon) + '</span><div class="grow"><h3>' + esc(k.name) + '</h3><div style="margin-top:3px">' + U.st(k.status) + '</div></div><button type="button" class="btn btn-g btn-i btn-sm" data-kbm="' + k.id + '" aria-label="More actions for ' + esc(k.name) + '">' + I('more') + '</button></div>' +
      '<p class="desc">' + esc(k.desc) + '</p><div class="tags">' + k.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="foot">' + U.av(k.owner, true) + '<span class="trunc" style="color:var(--fg-2)">' + esc(U.user(k.owner).name) + '</span><span>·</span><span class="trunc">' + U.rel(k.updated) + '</span><span class="grow"></span><span class="ver">' + k.ver + '</span></div></article>';
  }
  function kbList(list) {
    return '<div class="panel"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Name</th><th>Status</th><th>Version</th><th>Owner</th><th>Your role</th><th class="n">Documents</th><th>Updated</th><th><span class="sr">Actions</span></th></tr></thead><tbody>' + list.map(function (k) {
      return '<tr class="click" data-open="' + k.id + '"><td style="min-width:280px"><div class="row" style="gap:10px"><span class="kb-ico ' + k.tone + '">' + I(k.icon) + '</span><div class="grow"><div class="ttl trunc">' + esc(k.name) + '</div><div class="xs faint trunc" style="max-width:380px">' + esc(k.desc) + '</div></div></div></td><td>' + U.st(k.status) + '</td><td><span class="ver">' + k.ver + '</span></td><td>' + U.who(k.owner) + '</td><td class="muted">' + k.role + '</td><td class="n">' + U.num(k.docs) + '</td><td class="muted" style="white-space:nowrap">' + U.rel(k.updated) + '</td><td class="act"><button type="button" class="btn btn-g btn-i btn-sm" data-kbm="' + k.id + '" aria-label="More actions">' + I('more') + '</button></td></tr>';
    }).join('') + '</tbody></table></div></div>';
  }
  function owners() { var s = {}; D.KBS.forEach(function (k) { s[k.owner] = 1; }); return Object.keys(s); }
  function kbs() {
    var h = '<div class="page-h"><div><h1>Knowledge Bases</h1><p>Manage and explore the knowledge bases you own or have access to.</p></div><div class="acts"><button type="button" class="btn btn-p" data-create>' + I('plus') + 'Create Knowledge Base</button></div></div>' +
      '<div class="toolbar"><label class="search"><span class="sr">Search</span>' + I('search') + '<input class="inp" id="kb-q" placeholder="Search Knowledge Bases" value="' + esc(F.q) + '"></label>' +
      '<select class="sel" id="kb-st" aria-label="Status"><option value="">All statuses</option>' + ['Active', 'Inactive', 'Draft'].map(function (s) { return '<option' + (F.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
      '<select class="sel" id="kb-ow" aria-label="Owner"><option value="">Any owner</option><option value="me"' + (F.owner === 'me' ? ' selected' : '') + '>Owned by me</option><option value="shared"' + (F.owner === 'shared' ? ' selected' : '') + '>Shared with me</option><option disabled>──────</option>' + owners().map(function (o) { return '<option value="' + o + '"' + (F.owner === o ? ' selected' : '') + '>' + esc(U.user(o).name) + '</option>'; }).join('') + '</select>' +
      '<select class="sel" id="kb-up" aria-label="Last updated"><option value="">Updated any time</option><option value="d1"' + (F.upd === 'd1' ? ' selected' : '') + '>Last 24 hours</option><option value="d7"' + (F.upd === 'd7' ? ' selected' : '') + '>Last 7 days</option><option value="d30"' + (F.upd === 'd30' ? ' selected' : '') + '>Last 30 days</option></select>' +
      '<span class="grow"></span><span class="muted sm" data-kb-count></span><div class="seg ico" role="group" aria-label="View"><button type="button" data-view="grid" aria-pressed="' + (F.view === 'grid') + '" aria-label="Grid view">' + I('grid') + '</button><button type="button" data-view="list" aria-pressed="' + (F.view === 'list') + '" aria-label="List view">' + I('listv') + '</button></div></div>' +
      '<div data-kb-res></div>';
    return { title: 'Knowledge Bases', crumbs: [['Knowledge Bases']], html: h, mount: function (root) {
      var box = root.querySelector('[data-kb-res]');
      function draw() {
        var list = filtered();
        root.querySelector('[data-kb-count]').textContent = list.length + ' of ' + D.KBS.length;
        if (!list.length) { box.innerHTML = '<div class="panel empty"><b>No Knowledge Bases match these filters</b><span class="sm">Try another keyword or clear the filters.</span><button type="button" class="btn btn-sm" data-clear style="margin-top:6px">Clear filters</button></div>'; return; }
        box.innerHTML = F.view === 'grid' ? '<div class="kb-grid">' + list.map(kbCard).join('') + '<button type="button" class="kbc kbc-new" data-create><span class="plus">' + I('plus') + '</span><b style="color:var(--fg)">Create Knowledge Base</b><span class="sm">Start a new knowledge space</span></button></div>' : kbList(list);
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
  var NF = { tab: 'all', type: '' };
  var NTYPES = { processing: 'Processing', share: 'Sharing', permission: 'Permissions', approval: 'Approvals', publish: 'Publishing' };
  var NICON = { processing: 'layers', share: 'share', permission: 'lock', approval: 'users', publish: 'send' };
  function notifications() {
    var h = '<div class="page-h"><div><h1>Notifications</h1><p>Processing results, sharing, permissions, approvals and publishing events.</p></div><div class="acts"><button type="button" class="btn" data-allread>' + I('check') + 'Mark all as read</button><a class="btn btn-g" href="#account" data-gonotiset>' + I('gear') + 'Preferences</a></div></div>' +
      '<div class="row wrap" style="gap:12px"><div class="tabs grow" role="tablist" data-ntabs></div><select class="sel sel-sm" id="nt-t" aria-label="Type"><option value="">All types</option>' + Object.keys(NTYPES).map(function (k) { return '<option value="' + k + '"' + (NF.type === k ? ' selected' : '') + '>' + NTYPES[k] + '</option>'; }).join('') + '</select></div>' +
      '<div class="panel" data-nt-res></div>';
    return { title: 'Notifications', crumbs: [['Notifications']], html: h, mount: function (root) {
      var box = root.querySelector('[data-nt-res]');
      function draw() {
        var un = D.NOTI.filter(function (n) { return n.unread; }).length;
        root.querySelector('[data-ntabs]').innerHTML = [['all', 'All', D.NOTI.length], ['unread', 'Unread', un]].map(function (t) { return '<button type="button" role="tab" data-nt="' + t[0] + '" aria-selected="' + (NF.tab === t[0]) + '">' + t[1] + ' <span class="cnt-chip">' + t[2] + '</span></button>'; }).join('');
        var list = D.NOTI.filter(function (n) { return (NF.tab === 'all' || n.unread) && (!NF.type || n.type === NF.type); });
        box.innerHTML = list.length ? list.map(function (n) {
          return '<div class="nt' + (n.unread ? ' is-unread' : '') + '"><span class="ico ' + n.ic + '">' + I(NICON[n.type]) + '</span><button type="button" style="border:0;background:none;text-align:left;padding:0;cursor:pointer;min-width:0" data-nopen="' + n.id + '"><div class="t" style="font-weight:' + (n.unread ? 600 : 500) + '">' + esc(n.t) + (n.unread ? '<span class="udot" aria-label="Unread"></span>' : '') + '</div><div class="sm muted">' + esc(n.d) + '</div><div class="xs faint" style="margin-top:2px">' + NTYPES[n.type] + ' · ' + U.rel(n.at) + '</div></button><button type="button" class="btn btn-g btn-i btn-sm" data-nm="' + n.id + '" aria-label="Notification actions">' + I('more') + '</button></div>';
        }).join('') : '<div class="empty"><b>' + (NF.tab === 'unread' ? 'No unread notifications' : 'No notifications') + '</b><span class="sm">You are all caught up.</span></div>';
      }
      function find(id) { return D.NOTI.filter(function (n) { return n.id === +id; })[0]; }
      draw();
      root.querySelector('#nt-t').onchange = function (e) { NF.type = e.target.value; draw(); };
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
  var PREF = { lang: 'English', tz: 'Asia/Ho_Chi_Minh', nt: { processing: [true, true], share: [true, true], permission: [true, false], approval: [true, true], publish: [true, false] } };
  var SESS = [['Chrome · Windows', 'Hà Nội, VN', 'This device', true], ['Safari · iPhone', 'Hà Nội, VN', '2 hours ago'], ['Edge · Windows', 'TP. Hồ Chí Minh, VN', '3 days ago']];
  function account() {
    var u = U.user(D.ME), th = APP.theme();
    var h = '<div class="page-h"><div><h1>Settings</h1><p>Your profile, security and preferences. Knowledge Base settings live inside each KB.</p></div></div>' +
      '<div class="set"><nav class="set-nav" aria-label="Settings sections"><a href="#account" data-sec="s-profile" class="is-on">Personal information</a><a href="#account" data-sec="s-security">Account &amp; security</a><a href="#account" data-sec="s-prefs">Preferences</a><a href="#account" data-sec="s-notif">Notifications</a></nav><div style="display:flex;flex-direction:column;gap:16px;min-width:0">' +
      '<section class="panel" id="s-profile"><div class="panel-h"><h2 class="sec grow">Personal information</h2></div><div class="panel-b form">' +
        '<div class="row" style="gap:14px"><span class="avatar" data-avimg style="width:56px;height:56px;font-size:18px;background-size:cover;background-position:center">' + U.initials(u.name) + '</span><div class="row wrap"><label class="btn btn-sm" for="av-file">' + I('upload') + 'Change photo</label><input type="file" id="av-file" accept="image/*" class="sr"><button type="button" class="btn btn-g btn-sm" data-avrm>Remove</button></div><span class="xs faint">JPG or PNG, up to 2 MB</span></div>' +
        '<div class="form-2"><label class="fld">Full name<input class="inp" id="pf-n" value="' + esc(u.name) + '"></label><label class="fld">Email<input class="inp" id="pf-e" value="' + esc(u.email) + '" disabled><span class="hint">Managed by MSB single sign-on</span></label>' +
        '<label class="fld">Phone number<input class="inp" id="pf-p" value="+84 912 345 678"></label><label class="fld">Department<input class="inp" id="pf-d" value="' + esc(u.dept) + '"></label></div>' +
        '<div class="row"><span class="grow"></span><button type="button" class="btn btn-p" data-save="Profile">Save changes</button></div></div></section>' +
      '<section class="panel" id="s-security"><div class="panel-h"><h2 class="sec grow">Account &amp; security</h2></div><div class="panel-b"><div class="set-row"><div class="grow"><div class="t" style="font-weight:500">Password</div><div class="sm muted">Last changed 64 days ago</div></div><button type="button" class="btn" data-pw>Change password</button></div>' +
        '<div class="set-row" style="align-items:flex-start"><div class="grow"><div style="font-weight:500">Active sessions</div><div class="sm muted">Devices signed in to your account</div></div><button type="button" class="btn btn-g btn-d" data-signall>Sign out other sessions</button></div><div class="list" data-sess style="border:1px solid var(--line);border-radius:10px"></div></div></section>' +
      '<section class="panel" id="s-prefs"><div class="panel-h"><h2 class="sec grow">Preferences</h2></div><div class="panel-b form"><div class="form-2"><label class="fld">Language<select class="sel" id="pr-l"><option' + (PREF.lang === 'English' ? ' selected' : '') + '>English</option><option' + (PREF.lang === 'Tiếng Việt' ? ' selected' : '') + '>Tiếng Việt</option></select></label>' +
        '<label class="fld">Time zone<select class="sel" id="pr-tz"><option value="Asia/Ho_Chi_Minh">(GMT+07:00) Hà Nội, Bangkok</option><option value="Asia/Singapore">(GMT+08:00) Singapore</option><option value="UTC">(GMT+00:00) UTC</option></select></label></div>' +
        '<div class="fld" style="font-weight:500">Theme<div class="seg" role="group" aria-label="Theme" style="align-self:flex-start;margin-top:6px">' + [['system', 'System', 'monitor'], ['light', 'Light', 'sun'], ['dark', 'Dark', 'moon']].map(function (t) { return '<button type="button" data-theme-set="' + t[0] + '" aria-pressed="' + (th === t[0]) + '">' + I(t[2]) + t[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="row"><span class="grow"></span><button type="button" class="btn btn-p" data-save="Preferences">Save preferences</button></div></div></section>' +
      '<section class="panel" id="s-notif"><div class="panel-h"><h2 class="sec grow">Notifications</h2></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Event</th><th style="width:90px">In-app</th><th style="width:90px">Email</th></tr></thead><tbody>' +
        [['processing', 'Document processing completed or failed'], ['share', 'A Knowledge Base is shared with me'], ['permission', 'My permissions change'], ['approval', 'Approval requests and results'], ['publish', 'Versions published in my Knowledge Bases']].map(function (r) {
          return '<tr><td>' + r[1] + '</td>' + [0, 1].map(function (i) { return '<td><button type="button" class="switch" role="switch" aria-checked="' + PREF.nt[r[0]][i] + '" data-nsw="' + r[0] + ':' + i + '" aria-label="' + (i ? 'Email' : 'In-app') + ': ' + r[1] + '"></button></td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div></section>' +
      '</div></div>';
    return { title: 'Settings', crumbs: [['Settings']], html: h, mount: function (root) {
      root.querySelector('#pr-tz').value = PREF.tz;
      function sess() { root.querySelector('[data-sess]').innerHTML = SESS.map(function (s, i) { return '<div class="li" style="padding:10px 12px"><span class="faint">' + I(/iPhone/.test(s[0]) ? 'phone' : 'monitor') + '</span><div class="grow"><div class="t">' + s[0] + '</div><div class="xs faint">' + s[1] + ' · ' + s[2] + '</div></div>' + (s[3] ? '<span class="pill ok">Current</span>' : '<button type="button" class="btn btn-sm" data-sout="' + i + '">Sign out</button>') + '</div>'; }).join(''); }
      sess();
      root.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-sec]'))) { e.preventDefault(); root.querySelectorAll('[data-sec]').forEach(function (x) { x.classList.toggle('is-on', x === b); }); root.querySelector('#' + b.getAttribute('data-sec')).scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
        if ((b = e.target.closest('[data-save]'))) {
          if (b.getAttribute('data-save') === 'Profile') { var n = root.querySelector('#pf-n').value.trim(); if (!n) return U.toast('Full name is required'); D.USERS[D.ME].name = n; D.USERS[D.ME].dept = root.querySelector('#pf-d').value.trim(); APP.refreshChrome(); document.querySelector('[data-me]').textContent = U.initials(n); }
          else { PREF.lang = root.querySelector('#pr-l').value; PREF.tz = root.querySelector('#pr-tz').value; }
          U.toast(b.getAttribute('data-save') + ' saved'); return;
        }
        if ((b = e.target.closest('[data-theme-set]'))) { APP.setTheme(b.getAttribute('data-theme-set')); root.querySelectorAll('[data-theme-set]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); return; }
        if ((b = e.target.closest('[data-nsw]'))) { var p = b.getAttribute('data-nsw').split(':'), v = !PREF.nt[p[0]][+p[1]]; PREF.nt[p[0]][+p[1]] = v; b.setAttribute('aria-checked', v); U.toast('Notification preference saved'); return; }
        if ((b = e.target.closest('[data-sout]'))) { SESS.splice(+b.getAttribute('data-sout'), 1); sess(); U.toast('Session signed out'); return; }
        if (e.target.closest('[data-signall]')) { U.confirm({ title: 'Sign out other sessions?', text: 'All devices except this one will be signed out.', ok: 'Sign out', danger: true, fn: function () { SESS.splice(1); sess(); U.toast('Other sessions signed out'); } }); return; }
        if (e.target.closest('[data-avrm]')) { var a = root.querySelector('[data-avimg]'); a.style.backgroundImage = ''; a.textContent = U.initials(U.user(D.ME).name); return; }
        if (e.target.closest('[data-pw]')) {
          U.modal({ title: 'Change password', body: '<div class="form"><label class="fld">Current password<input class="inp" type="password" id="pw-c" autocomplete="current-password"></label><label class="fld">New password<span class="hint">At least 12 characters, with a number and a symbol</span><input class="inp" type="password" id="pw-n" autocomplete="new-password"></label><label class="fld">Confirm new password<input class="inp" type="password" id="pw-r" autocomplete="new-password"></label></div>',
            buttons: [{ label: 'Cancel' }, { label: 'Update password', cls: 'btn-p', fn: function (sc) {
              if (!U.need(sc, '#pw-c', 'Enter your current password.')) return false;
              var n = sc.querySelector('#pw-n').value;
              if (n.length < 12 || !/\d/.test(n) || !/[^\w]/.test(n)) { sc.querySelector('#pw-n').value = ''; return U.need(sc, '#pw-n', 'Use at least 12 characters with a number and a symbol.'); }
              if (n !== sc.querySelector('#pw-r').value) { sc.querySelector('#pw-r').value = ''; return U.need(sc, '#pw-r', 'Passwords do not match.'); }
              U.toast('Password updated');
            } }] });
        }
      });
      root.querySelector('#av-file').onchange = function (e) {
        var f = e.target.files[0]; if (!f) return; if (f.size > 2e6) return U.toast('Choose an image under 2 MB');
        var r = new FileReader(); r.onload = function () { var a = root.querySelector('[data-avimg]'); a.textContent = ''; a.style.backgroundImage = 'url(' + r.result + ')'; U.toast('Photo updated'); }; r.readAsDataURL(f);
      };
    } };
  }

  /* ---------- Help & Support ---------- */
  var GUIDES = [
    ['book', 't1', 'Getting started', 'Create a Knowledge Base, add documents and invite your team.', ['Open Knowledge Bases and choose Create Knowledge Base.', 'Name the KB, pick an ontology and where documents come from.', 'Upload documents in Sources. Processing runs automatically in Construction.', 'Invite people in Settings › People access.']],
    ['file', 't2', 'Managing documents', 'Upload, sync, preview and version the documents in a KB.', ['Sources lists every document with its status and version.', 'Open a document to see its preview, chunks, graph, metadata and history.', 'Edits create a draft. Publish Version makes it the version used for search.']],
    ['shieldc', 't3', 'Correcting knowledge', 'Review AI Issues and fix entities, relationships and types.', ['AI Issues lists problems by severity. Open one to see the source passage.', 'Knowledge Correction › Instance lets you edit triples or draw new relationships.', 'Publish creates a new KB version with your corrections.']],
    ['flask', 't4', 'Evaluating quality', 'Build test questions and measure retrieval and answers.', ['Add questions in Dataset & Test Cases, or let ECP suggest them from documents.', 'Choose criteria and passing thresholds in Criteria & Results.', 'Run the evaluation and inspect each question that failed.']]
  ];
  var FAQ = [
    ['Who can see a Knowledge Base I create?', 'Only you, until you invite people in the KB\'s Settings › People access. Roles are Owner, Editor, Reviewer and Viewer.'],
    ['Why is my document stuck in Processing?', 'Large or scanned files take longer. Check Construction › Running for its current step. Scanned PDFs without a text layer fail and need OCR before reprocessing.'],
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

  window.L1P = { overview: overview, 'knowledge-bases': kbs, activities: activities, notifications: notifications, account: account, help: help };
})();
