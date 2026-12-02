/* KB workspace › Settings tab (kb-workspace.html?kb=<id>&tab=settings&s=meta|people|agents).
   Metadata Definition: the KB's document metadata fields (kb-setup.js, also step 2 of the optional setup wizard).
   People access: read-only summary of human access (changed with the Share button in the header, share.js).
   Agent Access: AI Agents the KB Owner authorizes to retrieve (read-only) from this KB. Two identity types:
   User-bound (Agent ID + its registered user, verified against the CI agent registry) and Anonymous (Agent ID only,
   registered with a trusted credential; not public). Agents never get write permissions.
   State: localStorage ecp-agents-v1 (reset with ?mock=reset). */
(function () {
  var W = window.KBWS, SH = window.ECP_Share, KB = window.ECP_KB;
  if (!W || !SH) return;
  var kb = W.kb, esc = W.esc, $ = W.$, $$ = W.$$;
  var qs = new URLSearchParams(location.search);
  var fmtD = function (iso) { return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso)); };
  var norm = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase(); };
  var uid = function (p) { return p.email.split('@')[0]; };

  /* CI agent registry (mock). User-bound agents belong to one user; anonymous agents authenticate with a trusted credential. */
  var USER_AGENTS = {
    th: [['AGT-001', 'Credit Assistant'], ['AGT-011', 'Credit Memo Drafter']],
    nh: [['AGT-002', 'Loan Advisory Agent']],
    tt: [['AGT-004', 'Internal Support Agent'], ['AGT-012', 'Collateral Checker']],
    nl: [['AGT-021', 'KB Q&A Copilot']],
    la: [['AGT-015', 'SME Pricing Helper']],
    nva: [['AGT-031', 'Relationship Manager Copilot']],
    ttb: [['AGT-032', 'Branch Operations Assistant']]
  };
  var SERVICE = {
    'AGT-003': ['Banking FAQ Agent', 'mTLS client certificate · svc-mbank-faq'],
    'AGT-SVC-101': ['Contact Center Voicebot', 'OAuth client credentials · cc-voicebot'],
    'AGT-SVC-102': ['MSB mBank Chatbot', 'mTLS client certificate · svc-mbank-chat'],
    'AGT-SVC-205': ['Compliance Screening Service', 'OAuth client credentials · aml-screening']
  };
  function ownerOf(agentId) { for (var u in USER_AGENTS) if (USER_AGENTS[u].some(function (a) { return a[0] === agentId; })) return u; return null; }
  function agentName(agentId) { var u = ownerOf(agentId); if (u) return USER_AGENTS[u].filter(function (a) { return a[0] === agentId; })[0][1]; return SERVICE[agentId] ? SERVICE[agentId][0] : agentId; }

  var KEY = 'ecp-agents-v1';
  function seed() {
    return { 'credit-corp': [
      { id: 'AGT-001', name: 'Credit Assistant', type: 'user', user: 'th', by: 'nl', at: '2026-11-20T09:15', status: 'active' },
      { id: 'AGT-002', name: 'Loan Advisory Agent', type: 'user', user: 'nh', by: 'nl', at: '2026-11-18T14:02', status: 'active' },
      { id: 'AGT-003', name: 'Banking FAQ Agent', type: 'anon', user: null, by: 'nl', at: '2026-11-15T10:40', status: 'active' },
      { id: 'AGT-004', name: 'Internal Support Agent', type: 'user', user: 'tt', by: 'nl', at: '2026-11-10T16:20', status: 'revoked', revokedBy: 'nl', revokedAt: '2026-11-28T11:05' }
    ], 'kyc-aml': [
      { id: 'AGT-SVC-205', name: 'Compliance Screening Service', type: 'anon', user: null, by: 'hv', at: '2026-11-08T08:30', status: 'active' }
    ] };
  }
  var DB;
  function load() {
    try { if (qs.get('mock') === 'reset') localStorage.removeItem(KEY); DB = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { DB = null; }
    if (!DB) DB = seed();
    if (!DB[kb.id]) DB[kb.id] = [];
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} }
  function list() { return DB[kb.id]; }

  var ICO = {
    bot: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9 16.5h6"/></svg>',
    ok: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>',
    no: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/></svg>',
    shield: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/></svg>',
    info: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/></svg>',
    x: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    ws: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/></svg>',
    tag: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/></svg>',
    lock: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    plus: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    search: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
  };
  var TYPE = { user: 'User-bound', anon: 'Anonymous' };
  var owner, root, sub, f = { q: '', type: '', status: '' };

  function settings(pane) {
    load(); root = pane; owner = true;   /* v3: every user of the KB may manage Agent Access */
    sub = ['people', 'agents'].indexOf(qs.get('s')) !== -1 ? qs.get('s') : 'meta';
    pane.classList.add('ks-settings');
    paint();
    document.addEventListener('ecp-share-changed', function () { if (sub === 'people') paint(); });
  }
  function paint() {
    var item = function (s) { return '<li><a href="kb-workspace.html?kb=' + encodeURIComponent(kb.id) + '&amp;tab=settings&amp;s=' + s[0] + '" data-sub="' + s[0] + '"' + (s[0] === sub ? ' aria-current="page"' : '') + '>' + s[2] + s[1] + '</a></li>'; };
    root.innerHTML = '<div class="kset"><nav class="card kset-nav" aria-label="Knowledge Base settings"><p class="kset-nh">Knowledge Base</p><ul>' + item(['meta', 'Metadata Definition', ICO.tag]) + '</ul>' +
      '<p class="kset-nh">Access</p><ul>' + [['people', 'People access', ICO.ws], ['agents', 'Agent Access', ICO.bot]].map(item).join('') + '</ul></nav><div class="kset-body" data-kset-body></div></div>';
    $$('[data-sub]', root).forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault(); sub = a.getAttribute('data-sub');
        try { history.replaceState(null, '', a.getAttribute('href')); } catch (err) {}
        paint();
      });
    });
    if (sub === 'meta') window.KBSetup.metadataPanel($('[data-kset-body]', root)); else if (sub === 'people') people(); else agents();
  }

  /* ---------- People access (summary; changes go through Share) ---------- */
  function people() {
    var body = $('[data-kset-body]', root), a = SH.kbAccess(kb.id), ws = SH.workspaceOf(kb.id), isWs = a.general === 'workspace';
    body.innerHTML = '<div class="kset-head"><div><h2 class="kset-t">People access</h2><p class="muted">Who in the Workspace can open and work in this Knowledge Base. Use <b>Share</b> in the page header to change it.</p></div></div>' +
      '<section class="card kset-card"><dl class="kset-kv">' +
      '<dt>Workspace</dt><dd>' + esc(ws.name) + ' <span class="muted">· managed in CI · ' + ws.members.length + ' members</span></dd>' +
      '<dt>General access</dt><dd><span class="kset-ga">' + (isWs ? ICO.ws : ICO.lock) + '<b>' + (isWs ? 'Workspace' : 'Restricted') + '</b></span> <span class="muted">' + (isWs ? 'Anyone in the Workspace has full access' : 'Only the Owner and specific people have access') + '</span></dd>' +
      '<dt>Owner</dt><dd>' + kb.owners.map(function (id) { return esc(SH.person(id).name); }).join(', ') + '</dd>' +
      '<dt>Specific people</dt><dd>' + (a.people.length ? a.people.map(function (g) { return esc(SH.person(g.id).name); }).join(', ') + ' <span class="muted">· full access</span>' : '<span class="muted">None</span>') + '</dd>' +
      '<dt>Permission</dt><dd>Full Knowledge Base access, including all documents</dd></dl></section>' +
      '<p class="kset-foot muted">' + ICO.info + '<span>AI Agents are not part of people access. They are authorized separately in <a class="link" href="kb-workspace.html?kb=' + encodeURIComponent(kb.id) + '&amp;tab=settings&amp;s=agents" data-goto-agents>Agent Access</a> and can only retrieve.</span></p>';
    $('[data-goto-agents]', body).addEventListener('click', function (e) { e.preventDefault(); $('[data-sub="agents"]', root).click(); });
  }

  /* ---------- Agent Access ---------- */
  function agents() {
    var body = $('[data-kset-body]', root), L = list();
    var n = { all: L.length, on: L.filter(function (a) { return a.status === 'active'; }).length };
    body.innerHTML = '<div class="kset-head"><div><h2 class="kset-t">Agent Access</h2><p class="muted">Manage AI Agents that are allowed to retrieve knowledge from this Knowledge Base.</p></div>' +
      (owner ? '<button type="button" class="btn btn-primary" data-add-agent>' + ICO.plus + 'Add Agent</button>' : '') + '</div>' +
      (owner ? '' : '<div class="sh-note is-warn kset-ro" role="note">' + ICO.lock + '<span>Only the Owner of this Knowledge Base can add or revoke Agents.</span></div>') +
      '<div class="kset-stats">' +
        stat('Total Agents', n.all, ICO.bot, 'is-info') + stat('Active Agents', n.on, ICO.ok, 'is-ok') + stat('Revoked Agents', n.all - n.on, ICO.no, 'is-err') + '</div>' +
      '<div class="page-toolbar kset-tool"><span class="kset-search">' + ICO.search + '<label class="sr-only" for="ag-q">Search agents</label><input class="input" id="ag-q" type="search" placeholder="Search agent name, Agent ID or user…" value="' + esc(f.q) + '" autocomplete="off"></span>' +
        '<label class="sr-only" for="ag-t">Identity type</label><select class="input kset-sel" id="ag-t"><option value="">All identity types</option><option value="user">User-bound</option><option value="anon">Anonymous</option></select>' +
        '<label class="sr-only" for="ag-s">Status</label><select class="input kset-sel" id="ag-s"><option value="">All statuses</option><option value="active">Active</option><option value="revoked">Revoked</option></select></div>' +
      '<div class="card kset-tcard"><div class="kset-scroll"><table class="table kset-table"><caption class="sr-only">Agents with access to ' + esc(kb.name) + '</caption><thead><tr><th scope="col">Agent Name</th><th scope="col">Agent ID</th><th scope="col">Identity Type</th><th scope="col">User ID / Owner</th><th scope="col">Granted At</th><th scope="col">Status</th><th scope="col" class="kset-act"><span class="sr-only">Actions</span></th></tr></thead><tbody data-rows></tbody></table></div>' +
      '<div class="kset-empty" data-empty hidden></div></div>';
    $('#ag-t', body).value = f.type; $('#ag-s', body).value = f.status;
    $('#ag-q', body).addEventListener('input', function () { f.q = this.value; rows(); });
    $('#ag-t', body).addEventListener('change', function () { f.type = this.value; rows(); });
    $('#ag-s', body).addEventListener('change', function () { f.status = this.value; rows(); });
    var add = $('[data-add-agent]', body); if (add) add.addEventListener('click', grant);
    $('[data-rows]', body).addEventListener('click', function (e) {
      var b = e.target.closest('[data-menu]'); if (b) { e.stopPropagation(); menu(b); return; }
      var tr = e.target.closest('tr[data-agent]'); if (tr) detail(tr.getAttribute('data-agent'));
    });
    $('[data-rows]', body).addEventListener('keydown', function (e) {
      var tr = e.target.closest('tr[data-agent]'); if (tr && e.target === tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); detail(tr.getAttribute('data-agent')); }
    });
    rows();
  }
  function stat(l, v, ico, cls) { return '<div class="card kset-stat"><span class="kset-sico ' + cls + '">' + ico + '</span><span><span class="muted">' + l + '</span><b>' + v + '</b></span></div>'; }
  function userCell(a) {
    if (a.type !== 'user') return '<span class="muted">—</span>';
    var p = SH.person(a.user); return '<span class="kset-u"><b>' + esc(p.name) + '</b><span class="mono muted">' + esc(uid(p)) + '</span></span>';
  }
  function chip(a) { return a.status === 'active' ? '<span class="chip chip-success">Active</span>' : '<span class="chip chip-error">Revoked</span>'; }
  function rows() {
    var body = $('[data-kset-body]', root), q = norm(f.q.trim());
    var L = list().filter(function (a) {
      var who = a.user ? SH.person(a.user).name + ' ' + uid(SH.person(a.user)) : '';
      return (!q || norm(a.name + ' ' + a.id + ' ' + who).indexOf(q) !== -1) && (!f.type || a.type === f.type) && (!f.status || a.status === f.status);
    });
    $('[data-rows]', body).innerHTML = L.map(function (a) {
      return '<tr data-agent="' + esc(a.id) + '" tabindex="0" aria-label="' + esc(a.name) + ', view details"><td><span class="kset-an"><span class="kset-aico">' + ICO.bot + '</span><b>' + esc(a.name) + '</b></span></td><td class="mono">' + esc(a.id) + '</td><td>' + TYPE[a.type] + '</td><td>' + userCell(a) + '</td><td class="tnum nowrap">' + fmtD(a.at) + '</td><td>' + chip(a) + '</td>' +
        '<td class="kset-act"><button type="button" class="btn btn-ghost btn-sm" data-menu="' + esc(a.id) + '" aria-haspopup="menu" aria-label="Actions for ' + esc(a.name) + '">⋯</button></td></tr>';
    }).join('');
    var empty = $('[data-empty]', body), none = !list().length;
    empty.hidden = !!L.length; $('.kset-scroll', body).hidden = !L.length;
    empty.innerHTML = none ? '<span class="kset-eico">' + ICO.bot + '</span><b>No Agents have access yet</b><span class="muted">Add an Agent to let it retrieve knowledge from this Knowledge Base.</span>' + (owner ? '<button type="button" class="btn btn-primary" data-add-agent2>' + ICO.plus + 'Add Agent</button>' : '')
      : '<b>No Agents match your filters</b><span class="muted">Try another name or clear the filters.</span><button type="button" class="btn btn-secondary" data-clear>Clear filters</button>';
    var a2 = $('[data-add-agent2]', empty); if (a2) a2.addEventListener('click', grant);
    var cl = $('[data-clear]', empty); if (cl) cl.addEventListener('click', function () { f = { q: '', type: '', status: '' }; agents(); });
  }
  function find(id) { return list().filter(function (a) { return a.id === id; })[0]; }

  var menuEl;
  function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } }
  function menu(btn) {
    var id = btn.getAttribute('data-menu'), a = find(id); closeMenu();
    menuEl = document.createElement('div'); menuEl.className = 'menu kset-menu'; menuEl.setAttribute('role', 'menu'); menuEl.setAttribute('data-i18n-skip', '');
    menuEl.innerHTML = '<button type="button" role="menuitem" class="menu-item" data-m="view">View details</button>' + (owner && a.status === 'active' ? '<button type="button" role="menuitem" class="menu-item is-danger" data-m="revoke">Revoke access</button>' : '');
    document.body.appendChild(menuEl);
    var r = btn.getBoundingClientRect();
    menuEl.style.top = (r.bottom + window.scrollY + 4) + 'px'; menuEl.style.left = (r.right + window.scrollX - menuEl.offsetWidth) + 'px';
    menuEl.addEventListener('click', function (e) {
      var m = e.target.closest('[data-m]'); if (!m) return; closeMenu();
      if (m.getAttribute('data-m') === 'view') detail(id); else revoke(a);
    });
    menuEl.querySelector('button').focus();
  }
  document.addEventListener('click', function (e) { if (menuEl && !e.target.closest('.kset-menu')) closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuEl) closeMenu(); });

  /* ---------- detail drawer ---------- */
  function detail(id) {
    var a = find(id); if (!a) return;
    var p = a.user && SH.person(a.user), d = document.createElement('dialog');
    d.className = 'kset-drawer'; d.setAttribute('data-i18n-skip', ''); d.setAttribute('aria-labelledby', 'ag-dt');
    d.innerHTML = '<div class="kset-dh"><span class="kset-aico is-lg">' + ICO.bot + '</span><div><h2 id="ag-dt">' + esc(a.name) + '</h2><p class="muted mono">' + esc(a.id) + '</p></div><button type="button" class="icon-btn" data-x aria-label="Close">' + ICO.x + '</button></div>' +
      '<div class="kset-db"><dl class="kset-kv">' +
      '<dt>Agent Name</dt><dd>' + esc(a.name) + '</dd><dt>Agent ID</dt><dd class="mono">' + esc(a.id) + '</dd>' +
      '<dt>Identity Type</dt><dd>' + TYPE[a.type] + '</dd>' +
      (a.type === 'user' ? '<dt>Associated User ID</dt><dd><span class="mono">' + esc(uid(p)) + '</span> <span class="muted">· ' + esc(p.name) + '</span></dd>' : '<dt>Credential</dt><dd>' + esc((SERVICE[a.id] || ['', 'Trusted agent credential'])[1]) + '</dd>') +
      '<dt>Granted By</dt><dd>' + esc(SH.person(a.by).name) + '</dd><dt>Granted At</dt><dd class="tnum">' + fmtD(a.at) + '</dd>' +
      '<dt>Permission</dt><dd><span class="kset-perm">' + ICO.shield + 'Retrieve <span class="muted">(read-only)</span></span></dd>' +
      '<dt>Status</dt><dd>' + chip(a) + (a.status === 'revoked' ? ' <span class="muted">by ' + esc(SH.person(a.revokedBy).name) + ' on ' + fmtD(a.revokedAt) + '</span>' : '') + '</dd></dl>' +
      '<div class="sh-note" role="note">' + ICO.info + '<span>' + (a.type === 'user'
        ? 'Before each retrieval, ECP checks that this Agent is registered to ' + esc(p.name) + ' and is still authorized for this Knowledge Base.'
        : 'This Agent is identified by its Agent ID and authenticates with a trusted credential issued in CI. A client-supplied Agent ID alone is not accepted.') + '</span></div>' +
      '<p class="muted kset-dnote">Agents can only retrieve. They cannot upload, edit or delete content in this Knowledge Base.</p></div>' +
      '<div class="kset-df">' + (owner && a.status === 'active' ? '<button type="button" class="btn btn-danger-outline" data-revoke>Revoke Access</button>' : '') + '<span class="spacer"></span><button type="button" class="btn btn-secondary" data-x>Close</button></div>';
    document.body.appendChild(d);
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) {
      if (e.target === d || e.target.closest('[data-x]')) d.close();
      else if (e.target.closest('[data-revoke]')) { d.close(); revoke(a); }
    });
    d.showModal();
  }
  function revoke(a) {
    SH.confirm({ title: 'Revoke Agent Access?', danger: true, ok: 'Revoke Access',
      body: '<p>Agent <b>' + esc(a.name) + ' (' + esc(a.id) + ')</b> will no longer be able to retrieve knowledge from this Knowledge Base.</p><p class="muted">This action does not delete the Agent or affect its access to other Knowledge Bases.</p>',
      fn: function () {
        a.status = 'revoked'; a.revokedBy = SH.ME; a.revokedAt = SH.TODAY + 'T12:00'; persist(); agents();
        KB.toast('Access revoked for ' + a.name + ' (' + a.id + ').');
      } });
  }

  /* ---------- Grant Agent Access ---------- */
  function grant() {
    var d = document.createElement('dialog'), dirIds = Object.keys(USER_AGENTS);
    d.className = 'q-dialog kset-grant'; d.setAttribute('data-i18n-skip', ''); d.setAttribute('aria-labelledby', 'ag-gt');
    d.innerHTML = '<div class="kset-gh"><div><h2 id="ag-gt">Grant Agent Access</h2><p class="muted">Select an Agent identity type to grant retrieval access to ' + esc(kb.name) + '.</p></div><button type="button" class="icon-btn" data-x aria-label="Close">' + ICO.x + '</button></div>' +
      '<div class="kset-gb"><fieldset class="kset-types"><legend class="sr-only">Identity type</legend>' +
        '<label class="kset-type"><input type="radio" name="ag-type" value="user" checked><span><b>User-bound Agent</b><span class="muted">An Agent associated with a specific user.</span></span></label>' +
        '<label class="kset-type"><input type="radio" name="ag-type" value="anon"><span><b>Anonymous Agent</b><span class="muted">An Agent that operates without an associated end-user identity.</span></span></label></fieldset>' +
      '<div class="kset-gf">' +
        '<div data-f="user"><div class="field"><label class="field-label" for="ag-u">User ID <span class="req">*</span></label><select class="input" id="ag-u"><option value="">Search and select a user…</option>' +
          dirIds.map(function (id) { var p = SH.person(id); return '<option value="' + id + '">' + esc(uid(p)) + ' · ' + esc(p.name) + '</option>'; }).join('') + '</select><span class="field-err" data-e="u" hidden>Select a user.</span></div>' +
          '<div class="field"><label class="field-label" for="ag-a">Agent <span class="req">*</span></label><select class="input" id="ag-a" disabled><option value="">Select a user first</option></select><span class="field-hint">Only Agents registered to the selected user are listed.</span><span class="field-err" data-e="a" hidden>Select an Agent.</span></div>' +
          '<div class="kset-sel-card" data-selcard hidden></div></div>' +
        '<div data-f="anon" hidden><div class="field"><label class="field-label" for="ag-id">Agent ID <span class="req">*</span></label><input class="input mono" id="ag-id" placeholder="e.g. AGT-SVC-102" autocomplete="off"><span class="field-hint">Demo: AGT-SVC-101 or AGT-SVC-102 are registered; AGT-999 is not.</span><span class="field-err" data-e="id" hidden></span></div>' +
          '<div class="field"><label class="field-label" for="ag-n">Agent Name <span class="muted">(optional)</span></label><input class="input" id="ag-n" placeholder="Enter agent name…" autocomplete="off"></div>' +
          '<div class="kset-reg" data-reg hidden></div>' +
          '<div class="sh-note" role="note">' + ICO.info + '<span>Only explicitly authorized Agent IDs can retrieve this Knowledge Base. Anonymous access does not mean public access.</span></div></div>' +
        '<div class="kset-perm-box">' + ICO.shield + '<span><span class="muted">Permission</span><b>Retrieve (read-only)</b></span></div>' +
      '</div></div>' +
      '<div class="qd-foot"><button type="button" class="btn btn-secondary" data-x>Cancel</button><button type="button" class="btn btn-primary" data-grant>Grant Access</button></div>';
    document.body.appendChild(d);
    d.addEventListener('close', function () { d.remove(); });
    var type = function () { return $('input[name="ag-type"]:checked', d).value; };
    var U = $('#ag-u', d), A = $('#ag-a', d), ID = $('#ag-id', d), N = $('#ag-n', d);
    function active(agentId) { var x = find(agentId); return x && x.status === 'active'; }
    d.addEventListener('change', function (e) {
      if (e.target.name === 'ag-type') { $('[data-f="user"]', d).hidden = type() !== 'user'; $('[data-f="anon"]', d).hidden = type() !== 'anon'; (type() === 'user' ? U : ID).focus(); }
      if (e.target === U) {
        var ag = USER_AGENTS[U.value] || [];
        A.disabled = !U.value;
        A.innerHTML = U.value ? '<option value="">Select agent…</option>' + ag.map(function (x) { return '<option value="' + x[0] + '"' + (active(x[0]) ? ' disabled' : '') + '>' + esc(x[1]) + ' · ' + x[0] + (active(x[0]) ? ' (already has access)' : '') + '</option>'; }).join('') : '<option value="">Select a user first</option>';
        $('[data-e="u"]', d).hidden = true; card();
      }
      if (e.target === A) { $('[data-e="a"]', d).hidden = true; card(); }
    });
    function card() {
      var c = $('[data-selcard]', d); if (!A.value) { c.hidden = true; return; }
      var p = SH.person(U.value);
      c.hidden = false;
      c.innerHTML = '<dl class="kset-kv is-sm"><dt>Agent Name</dt><dd>' + esc(agentName(A.value)) + '</dd><dt>Agent ID</dt><dd class="mono">' + A.value + '</dd><dt>User ID</dt><dd class="mono">' + esc(uid(p)) + '</dd><dt>User Name</dt><dd>' + esc(p.name) + '</dd></dl>' +
        '<p class="kset-ok">' + ICO.ok + 'Verified: this Agent is registered to ' + esc(p.name) + ' in CI.</p>';
    }
    function checkId(show) {
      var v = ID.value.trim().toUpperCase(), reg = $('[data-reg]', d), e = $('[data-e="id"]', d), msg = '';
      if (!v) msg = 'Enter the Agent ID.';
      else if (ownerOf(v)) msg = v + ' is a User-bound Agent. Select User-bound Agent to grant it.';
      else if (!SERVICE[v]) msg = 'This Agent ID is not registered. Register the Agent and its trusted credential in CI first.';
      else if (active(v)) msg = v + ' already has access to this Knowledge Base.';
      reg.hidden = !SERVICE[v] || !!msg;
      if (SERVICE[v] && !msg) { reg.innerHTML = ICO.ok + '<span><b>Registered Agent:</b> ' + esc(SERVICE[v][0]) + '<br><span class="muted">Authenticates with ' + esc(SERVICE[v][1]) + '</span></span>'; N.placeholder = SERVICE[v][0]; }
      if (show) { e.textContent = msg; e.hidden = !msg; ID.setAttribute('aria-invalid', String(!!msg)); }
      return !msg && v;
    }
    ID.addEventListener('input', function () { checkId(false); $('[data-e="id"]', d).hidden = true; ID.removeAttribute('aria-invalid'); });
    ID.addEventListener('blur', function () { if (ID.value.trim()) checkId(true); });
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-x]')) { d.close(); return; }
      if (!e.target.closest('[data-grant]')) return;
      var rec;
      if (type() === 'user') {
        $('[data-e="u"]', d).hidden = !!U.value; $('[data-e="a"]', d).hidden = !U.value || !!A.value;
        if (!U.value) { U.focus(); return; } if (!A.value) { A.focus(); return; }
        rec = { id: A.value, name: agentName(A.value), type: 'user', user: U.value };
      } else {
        var v = checkId(true); if (!v) { ID.focus(); return; }
        rec = { id: v, name: N.value.trim() || SERVICE[v][0], type: 'anon', user: null };
      }
      var old = find(rec.id);
      rec.by = SH.ME; rec.at = SH.TODAY + 'T' + new Date().toTimeString().slice(0, 5); rec.status = 'active';
      if (old) { Object.keys(rec).forEach(function (k) { old[k] = rec[k]; }); delete old.revokedBy; delete old.revokedAt; } else list().unshift(rec);
      persist(); d.close(); f = { q: '', type: '', status: '' }; agents();
      KB.toast(rec.name + ' (' + rec.id + ') can now retrieve from ' + kb.name + '.');
    });
    d.showModal(); U.focus();
  }

  W.settings = settings;
})();
