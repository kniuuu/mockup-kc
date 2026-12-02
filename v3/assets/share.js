/* ECP mockups: one Share modal for Knowledge Base and Document (Confluence-style). The scope comes from the page:
   kb-workspace.html?kb=<id> shares the Knowledge Base (full access), kb-document.html?kb=<id>&doc=<id> shares that one
   document (read-only). Human access only: AI Agents are managed in KB Settings › Agent Access (kb-agents.js).
   Access model: every KB belongs to a CI Workspace. General access = Workspace (default: every member has full access)
   or Restricted (Owner + people with direct KB access). Direct document access is a separate, read-only grant: revoking it
   never touches KB / Workspace access, and revoking KB access never touches document grants.
   State: localStorage ecp-share-v1 (reset with ?mock=reset). */
(function () {
  var KB = window.ECP_KB;
  if (!KB) return;
  var esc = KB.esc;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ME = 'nl';
  var TODAY = '2026-12-02';
  var fmtD = function (iso) { return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso)); };

  /* Workspace directory from CI (mock). People outside ECP_KB.PEOPLE are added here. */
  var EXTRA = {
    nmb: ['Nguyễn Minh Bảo', 'bao.nguyen@msb.com.vn'], htt: ['Hoàng Thị Thanh', 'thanh.hoang@msb.com.vn'],
    nva: ['Nguyễn Văn An', 'an.nguyen@msb.com.vn'], ttb: ['Trần Thị Bích', 'bich.tran@msb.com.vn'],
    lh: ['Lê Hoàng', 'hoang.le@msb.com.vn'], vtn: ['Võ Thị Ngọc', 'ngoc.vo@msb.com.vn'], pqh: ['Phạm Quốc Huy', 'huy.pham@msb.com.vn']
  };
  function person(id) {
    var p = KB.person(id); if (p) return p;
    var e = EXTRA[id]; if (!e) return null;
    var w = e[0].split(/\s+/);
    return { id: id, name: e[0], email: e[1], ini: (w[0][0] + w[w.length - 1][0]).toUpperCase() };
  }
  var WORKSPACES = {
    'ws-credit': { name: 'Credit & Lending', members: ['nl', 'th', 'nh', 'tt', 'pm', 'la', 'nmb', 'htt', 'nva', 'ttb', 'lh'] },
    'ws-retail': { name: 'Retail & Digital Banking', members: ['pm', 'la', 'dh', 'tm', 'hv', 'nl', 'nva', 'ttb', 'vtn'] },
    'ws-ops': { name: 'Operations & Compliance', members: ['vd', 'pl', 'tm', 'hv', 'dk', 'nq', 'bt', 'nl', 'pm', 'pqh', 'lh'] }
  };
  var WS_OF = { 'credit-corp': 'ws-credit', 'unsecured-digital': 'ws-credit', card: 'ws-retail', 'deposit-khcn': 'ws-retail',
    'faq-digital': 'ws-retail', 'core-banking': 'ws-ops', 'kyc-aml': 'ws-ops', hr: 'ws-ops' };
  function workspaceOf(kbId) { var id = WS_OF[kbId] || 'ws-credit'; return { id: id, name: WORKSPACES[id].name, members: WORKSPACES[id].members }; }

  /* ---------- store ---------- */
  var KEY = 'ecp-share-v1';
  function seed() {
    return {
      kb: {
        'credit-corp': { general: 'workspace', people: [] },
        'kyc-aml': { general: 'restricted', people: [{ id: 'dk', by: 'hv', at: '2026-11-12' }, { id: 'nq', by: 'hv', at: '2026-11-12' }, { id: 'pqh', by: 'nl', at: '2026-11-20' }] }
      },
      doc: {
        'credit-corp/d1': [{ id: 'nmb', by: 'nl', at: '2026-11-24' }, { id: 'htt', by: 'nl', at: '2026-11-26' }],
        'kyc-aml/d1': [{ id: 'lh', by: 'hv', at: '2026-11-18' }]
      }
    };
  }
  var S;
  function load() {
    if (S) return S;
    try { if (new URLSearchParams(location.search).get('mock') === 'reset') localStorage.removeItem(KEY); S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
    if (!S || !S.kb) S = seed();
    return S;
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function kbAccess(kbId) { var s = load(); return s.kb[kbId] || { general: 'workspace', people: [] }; }
  /* v3: General access chosen in the Tạo Knowledge Base popup */
  function setGeneral(kbId, g) { var s = load(); s.kb[kbId] = { general: g, people: (s.kb[kbId] || { people: [] }).people }; persist(); }
  function docAccess(kbId, docId) { return load().doc[kbId + '/' + docId] || []; }
  function docOnlyStats(kbId) {
    var s = load(), ppl = {}, docs = 0;
    Object.keys(s.doc).forEach(function (k) { if (k.indexOf(kbId + '/') === 0 && s.doc[k].length) { docs++; s.doc[k].forEach(function (g) { ppl[g.id] = 1; }); } });
    return { people: Object.keys(ppl).length, docs: docs };
  }

  /* ---------- page context: the page decides what is shared ---------- */
  function context() {
    var qs = new URLSearchParams(location.search), page = location.pathname.split('/').pop();
    var kb = KB.get(qs.get('kb') || 'credit-corp') || KB.get('credit-corp');
    if (page === 'kb-document.html') {
      var nameEl = $('[data-kd-name]');
      return { type: 'doc', kb: kb, docId: qs.get('doc') || 'd1', name: (nameEl && nameEl.textContent.trim()) || 'Document' };
    }
    return { type: 'kb', kb: kb, name: kb.name };
  }
  /* v3: every user has the same permissions, so anyone can change sharing */
  function isOwner() { return true; }

  /* ---------- small dialog helpers ---------- */
  function confirmDlg(o) {
    var d = document.createElement('dialog');
    d.className = 'q-dialog sh-confirm'; d.setAttribute('data-i18n-skip', ''); d.setAttribute('aria-label', o.title);
    d.innerHTML = '<div class="sh-cf-row"><span class="sh-cf-ico' + (o.danger ? ' is-danger' : '') + '" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24"><path d="M12 3 2 21h20zM12 10v5M12 18h.01"/></svg></span><div><h2>' + esc(o.title) + '</h2><div class="qd-body">' + o.body + '</div></div></div>' +
      '<div class="qd-foot"><button type="button" class="btn btn-secondary" data-no>Cancel</button><button type="button" class="btn ' + (o.danger ? 'btn-danger' : 'btn-primary') + '" data-yes>' + esc(o.ok) + '</button></div>';
    document.body.appendChild(d);
    d.addEventListener('close', function () { d.remove(); });
    $('[data-no]', d).addEventListener('click', function () { d.close(); });
    $('[data-yes]', d).addEventListener('click', function () { d.close(); o.fn(); });
    d.showModal(); $('[data-no]', d).focus();
  }
  function av(p, sm) { return '<span class="avatar sh-av' + (sm ? ' is-sm' : '') + '" aria-hidden="true">' + esc(p.ini) + '</span>'; }
  var ICO = {
    kb: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/></svg>',
    doc: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
    ws: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/></svg>',
    lock: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    x: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    search: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    link: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    info: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/></svg>'
  };

  /* ---------- the Share modal ---------- */
  function open(kbId) {
    /* v3: the Knowledge Base List shares a KB picked there (kbId); other pages take the scope from the URL */
    var c = typeof kbId === 'string' && KB.get(kbId) ? { type: 'kb', kb: KB.get(kbId), name: KB.get(kbId).name } : context(), kb = c.kb, ws = workspaceOf(kb.id), owner = isOwner(kb), isDoc = c.type === 'doc';
    var kbA = kbAccess(kb.id);
    /* working copy: nothing is saved before Done */
    var st = { general: kbA.general, direct: (isDoc ? docAccess(kb.id, c.docId) : kbA.people).map(function (g) { return { id: g.id, by: g.by, at: g.at }; }), picked: [], q: '' };
    var origIds = st.direct.map(function (g) { return g.id; });
    var d = document.createElement('dialog');
    d.className = 'q-dialog sh-dlg'; d.setAttribute('data-i18n-skip', ''); d.setAttribute('aria-labelledby', 'sh-title');
    d.innerHTML =
      '<div class="sh-head"><span class="sh-rico' + (isDoc ? ' is-doc' : '') + '">' + (isDoc ? ICO.doc : ICO.kb) + '</span><div class="sh-htxt">' +
        '<h2 id="sh-title">Share ' + esc(c.name) + '</h2>' +
        '<p class="sh-sub"><span class="chip ' + (isDoc ? 'chip-neutral' : 'chip-info') + '">' + (isDoc ? 'Document' : 'Knowledge Base') + '</span>' +
        '<span>' + (isDoc ? 'Read-only access to this document only' : 'Full Knowledge Base access') + '</span>' +
        '</p><p class="sh-ctx muted">' + (isDoc ? 'In Knowledge Base: ' + esc(kb.name) : 'Workspace: ' + esc(ws.name)) + '</p></div>' +
        '<button type="button" class="icon-btn sh-x" data-close aria-label="Close">' + ICO.x + '</button></div>' +
      '<div class="sh-body">' +
        (isDoc ? '<div class="sh-note" role="note">' + ICO.info + '<span>Recipients will only have access to this document unless they already have access to its parent Knowledge Base.</span></div>' : '') +
        (owner ? '' : '<div class="sh-note is-warn" role="note">' + ICO.lock + '<span>Only the Owner of this Knowledge Base can change who has access. You can view access here.</span></div>') +
        (owner ? '<section class="sh-sec" aria-labelledby="sh-add-l"><h3 class="sh-h" id="sh-add-l">Add people</h3>' +
          '<div class="sh-addrow"><div class="sh-combo"><div class="sh-pick" data-pick>' + ICO.search + '<span data-pills></span>' +
            '<input type="text" class="sh-q" data-q placeholder="Search people in ' + esc(ws.name) + '…" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="sh-res" aria-label="Search people in this Workspace"></div>' +
            '<ul class="sh-res" id="sh-res" role="listbox" data-res hidden></ul></div>' +
            '<button type="button" class="btn btn-primary" data-add disabled>Add</button></div>' +
          '<p class="sh-hint muted">Only members of the ' + esc(ws.name) + ' Workspace can be added. ' + (isDoc ? 'They get read-only access to this document.' : 'They get full access to the Knowledge Base and all its documents.') + '</p>' +
          '<div class="sh-sugg" data-sugg></div></section>' : '') +
        (isDoc ? '' : '<section class="sh-sec" aria-labelledby="sh-ga-l"><h3 class="sh-h" id="sh-ga-l">General access</h3><div class="sh-ga" data-ga></div></section>') +
        '<section class="sh-sec" aria-labelledby="sh-pp-l"><h3 class="sh-h" id="sh-pp-l">' + (isDoc ? 'People with access' : 'Specific people') + '</h3><div data-people></div></section>' +
      '</div>' +
      '<div class="sh-foot"><button type="button" class="btn btn-ghost sh-copy" data-copy>' + ICO.link + 'Copy link</button><span class="spacer"></span>' +
        (owner ? '<button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="button" class="btn btn-primary" data-done>Done</button>' : '<button type="button" class="btn btn-secondary" data-close>Close</button>') + '</div>';
    document.body.appendChild(d);
    d.addEventListener('close', function () { d.remove(); });

    function directIds() { return st.direct.map(function (g) { return g.id; }); }
    function hasKb(id) { return kb.owners.indexOf(id) !== -1 || kbA.people.some(function (g) { return g.id === id; }) || (kbA.general === 'workspace' && ws.members.indexOf(id) !== -1); }
    function taken(id) { return directIds().indexOf(id) !== -1 || kb.owners.indexOf(id) !== -1; }
    function candidates() {
      var q = KBnorm(st.q.trim());
      return ws.members.filter(function (id) { return !taken(id) && st.picked.indexOf(id) === -1; })
        .map(person).filter(function (p) { return p && (!q || KBnorm(p.name + ' ' + p.email).indexOf(q) !== -1); });
    }
    function renderPick() {
      if (!owner) return;
      $('[data-pills]', d).innerHTML = st.picked.map(function (id) { var p = person(id); return '<span class="sh-pill">' + av(p, true) + esc(p.name) + '<button type="button" data-unpick="' + id + '" aria-label="Remove ' + esc(p.name) + '">' + ICO.x + '</button></span>'; }).join('');
      $('[data-add]', d).disabled = !st.picked.length;
      $('[data-add]', d).textContent = st.picked.length > 1 ? 'Add ' + st.picked.length : 'Add';
      var sug = ws.members.filter(function (id) { return !taken(id) && st.picked.indexOf(id) === -1 && id !== ME; }).slice(0, 3);
      $('[data-sugg]', d).innerHTML = sug.length ? '<span class="sh-sl muted">Suggested</span>' + sug.map(function (id) { var p = person(id); return '<button type="button" class="sh-chip" data-pickid="' + id + '">' + av(p, true) + esc(p.name) + '</button>'; }).join('') : '';
    }
    function renderRes(show) {
      if (!owner) return;
      var res = $('[data-res]', d), list = candidates();
      res.innerHTML = list.length ? list.slice(0, 6).map(function (p, i) {
        var note = isDoc && hasKb(p.id) ? '<span class="chip chip-neutral sh-mini">Has KB access</span>' : '';
        return '<li role="option" id="sh-o-' + i + '" data-pickid="' + p.id + '" tabindex="-1">' + av(p, true) + '<span class="sh-who"><b>' + esc(p.name) + '</b><span class="muted">' + esc(p.email) + '</span></span>' + note + '</li>';
      }).join('') : '<li class="sh-none muted">No one in ' + esc(ws.name) + ' matches "' + esc(st.q) + '".</li>';
      res.hidden = !show; $('[data-q]', d).setAttribute('aria-expanded', String(!!show));
    }
    function renderGa() {
      if (isDoc) return;
      var ga = $('[data-ga]', d), isWs = st.general === 'workspace';
      ga.innerHTML = '<span class="sh-gico' + (isWs ? ' is-ws' : '') + '">' + (isWs ? ICO.ws : ICO.lock) + '</span><div class="sh-gtxt">' +
        (owner ? '<label class="sr-only" for="sh-gsel">General access</label><select class="input sh-gsel" id="sh-gsel" data-gsel><option value="workspace"' + (isWs ? ' selected' : '') + '>Workspace</option><option value="restricted"' + (!isWs ? ' selected' : '') + '>Restricted</option></select>' : '<b>' + (isWs ? 'Workspace' : 'Restricted') + '</b>') +
        '<span class="muted">' + (isWs ? 'Anyone in ' + esc(ws.name) + ' (' + ws.members.length + ' members) has full access' : 'Only the Owner and specific people below can open this Knowledge Base') + '</span></div>' +
        (isWs ? '<span class="chip chip-success">Full access</span>' : '<span class="chip chip-neutral">Restricted</span>');
    }
    function prow(p, right, sub) {
      return '<li class="sh-row">' + av(p) + '<span class="sh-who"><b>' + esc(p.name) + (p.id === ME ? ' <span class="muted">(you)</span>' : '') + '</b><span class="muted">' + esc(p.email) + '</span>' + (sub ? '<span class="sh-rsub">' + sub + '</span>' : '') + '</span>' + right + '</li>';
    }
    function rm(id, name) { return owner ? '<button type="button" class="icon-btn sh-rm" data-rm="' + id + '" aria-label="Remove access for ' + esc(name) + '" title="Remove access">' + ICO.x + '</button>' : '<span class="sh-rm-sp"></span>'; }
    function renderPeople() {
      var box = $('[data-people]', d), h = '';
      if (!isDoc) {
        h += '<ul class="sh-list">' + kb.owners.map(function (id) { return prow(person(id), '<span class="chip chip-info">Owner</span><span class="sh-rm-sp"></span>'); }).join('') +
          st.direct.map(function (g) { var p = person(g.id); return prow(p, '<span class="chip chip-success">Full access</span>' + rm(g.id, p.name), origIds.indexOf(g.id) === -1 ? 'New · added now' : 'KB access · added ' + fmtD(g.at)); }).join('') + '</ul>';
        if (!st.direct.length) h += '<p class="sh-empty muted">' + (st.general === 'workspace' ? 'No one has direct access yet. Everyone in the Workspace already has full access.' : 'No one else has access. Add people above to give them full access.') + '</p>';
        var ds = docOnlyStats(kb.id);
        if (ds.people) h += '<p class="sh-docnote">' + ICO.doc + '<span><b>Document access</b> is separate: ' + ds.people + (ds.people > 1 ? ' people have' : ' person has') + ' read-only access to ' + ds.docs + (ds.docs > 1 ? ' documents' : ' document') + ' in this KB. Removing KB access here does not change it; manage it from each document.</span></p>';
      } else {
        h += '<h4 class="sh-sh">Document access <span class="muted">· read-only, this document only</span></h4><ul class="sh-list">' +
          st.direct.map(function (g) { var p = person(g.id); return prow(p, '<span class="chip chip-neutral">Read only</span>' + rm(g.id, p.name), (origIds.indexOf(g.id) === -1 ? 'New · added now' : 'Added ' + fmtD(g.at) + ' by ' + esc(person(g.by).name)) + (hasKb(g.id) ? ' · also has KB access' : '')); }).join('') + '</ul>';
        if (!st.direct.length) h += '<p class="sh-empty muted">No one has document-only access.</p>';
        h += '<h4 class="sh-sh">Inherited from Knowledge Base <span class="muted">· managed in ' + esc(kb.name) + '</span></h4><ul class="sh-list">' +
          kb.owners.map(function (id) { return prow(person(id), '<span class="chip chip-info">Owner</span><span class="sh-rm-sp"></span>'); }).join('') +
          (kbA.general === 'workspace' ? '<li class="sh-row"><span class="avatar sh-av sh-wsav" aria-hidden="true">' + ICO.ws + '</span><span class="sh-who"><b>Everyone in ' + esc(ws.name) + '</b><span class="muted">Workspace · ' + ws.members.length + ' members</span></span><span class="chip chip-success">KB access</span><span class="sh-rm-sp"></span></li>' : '') +
          kbA.people.map(function (g) { return prow(person(g.id), '<span class="chip chip-success">KB access</span><span class="sh-rm-sp"></span>'); }).join('') + '</ul>' +
          '<a class="link sh-kblink" href="kb-workspace.html?kb=' + encodeURIComponent(kb.id) + '&amp;tab=overview&amp;share=1">Manage Knowledge Base access</a>';
      }
      box.innerHTML = h;
    }
    function all() { renderPick(); renderGa(); renderPeople(); }
    function pick(id) { if (st.picked.indexOf(id) === -1) st.picked.push(id); st.q = ''; var q = $('[data-q]', d); if (q) { q.value = ''; q.focus(); } renderPick(); renderRes(false); }

    d.addEventListener('click', function (e) {
      var t = e.target.closest('button, li[data-pickid], a'); if (!t) { if (owner && !e.target.closest('.sh-combo')) renderRes(false); return; }
      if (t.hasAttribute('data-close')) d.close();
      else if (t.hasAttribute('data-pickid')) pick(t.getAttribute('data-pickid'));
      else if (t.hasAttribute('data-unpick')) { st.picked = st.picked.filter(function (x) { return x !== t.getAttribute('data-unpick'); }); renderPick(); }
      else if (t.hasAttribute('data-add')) {
        st.picked.forEach(function (id) { st.direct.push({ id: id, by: ME, at: TODAY }); });
        var n = st.picked.length; st.picked = []; all();
        live(n + (n > 1 ? ' people' : ' person') + ' added. Select Done to save.');
      } else if (t.hasAttribute('data-rm')) {
        var id = t.getAttribute('data-rm'); st.direct = st.direct.filter(function (g) { return g.id !== id; }); all();
        live(person(id).name + ' will lose ' + (isDoc ? 'document' : 'Knowledge Base') + ' access when you select Done.');
      } else if (t.hasAttribute('data-copy')) {
        var url = location.href.split('#')[0];
        try { navigator.clipboard.writeText(url); } catch (err) {}
        KB.toast('Link copied. Only people with access can open it.');
      } else if (t.hasAttribute('data-done')) done();
    });
    d.addEventListener('change', function (e) { if (e.target.hasAttribute('data-gsel')) { st.general = e.target.value; renderGa(); renderPeople(); } });
    var q = $('[data-q]', d);
    if (q) {
      q.addEventListener('input', function () { st.q = q.value; renderRes(true); });
      q.addEventListener('click', function () { renderRes(true); });
      q.addEventListener('keydown', function (e) {
        var opts = $$('[data-res] li[data-pickid]', d), cur = opts.indexOf(document.activeElement);
        if (e.key === 'ArrowDown' && opts.length) { e.preventDefault(); renderRes(true); opts = $$('[data-res] li[data-pickid]', d); opts[0].focus(); }
        else if (e.key === 'Enter' && opts.length && st.q) { e.preventDefault(); pick(opts[0].getAttribute('data-pickid')); }
        else if (e.key === 'Backspace' && !q.value && st.picked.length) { st.picked.pop(); renderPick(); }
        else if (e.key === 'Escape' && !$('[data-res]', d).hidden) { e.preventDefault(); e.stopPropagation(); renderRes(false); }
      });
      $('[data-res]', d).addEventListener('keydown', function (e) {
        var opts = $$('li[data-pickid]', this), i = opts.indexOf(document.activeElement);
        if (e.key === 'ArrowDown' && i < opts.length - 1) { e.preventDefault(); opts[i + 1].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? opts[i - 1] : q).focus(); }
        else if (e.key === 'Enter' && i >= 0) { e.preventDefault(); pick(opts[i].getAttribute('data-pickid')); }
      });
    }
    function live(m) { var l = $('.sh-live', d); if (!l) { l = document.createElement('p'); l.className = 'sr-only sh-live'; l.setAttribute('aria-live', 'polite'); d.appendChild(l); } l.textContent = m; }

    function done() {
      var now = directIds(), added = now.filter(function (id) { return origIds.indexOf(id) === -1; }), removed = origIds.filter(function (id) { return now.indexOf(id) === -1; });
      var gaChanged = !isDoc && st.general !== kbA.general;
      if (st.picked.length) { added = added.concat(st.picked); st.picked.forEach(function (id) { st.direct.push({ id: id, by: ME, at: TODAY }); }); st.picked = []; }
      if (!added.length && !removed.length && !gaChanged) { d.close(); return; }
      function save() {
        var s = load();
        if (isDoc) s.doc[kb.id + '/' + c.docId] = st.direct;
        else s.kb[kb.id] = { general: st.general, people: st.direct };
        persist(); d.close();
        var parts = [];
        if (added.length) parts.push((isDoc ? 'Read-only access to this document' : 'Full access') + ' given to ' + added.map(function (id) { return person(id).name; }).join(', '));
        if (removed.length) parts.push('access removed for ' + removed.map(function (id) { return person(id).name; }).join(', '));
        if (gaChanged) parts.push('general access set to ' + (st.general === 'workspace' ? 'Workspace' : 'Restricted'));
        var m = parts.join('; '); KB.toast(m.charAt(0).toUpperCase() + m.slice(1) + '.');
        document.dispatchEvent(new CustomEvent('ecp-share-changed', { detail: { kb: kb.id, type: c.type } }));
      }
      /* narrowing access is security-sensitive: confirm it */
      if (removed.length || (gaChanged && st.general === 'restricted')) {
        var li = [];
        if (gaChanged && st.general === 'restricted') li.push('<li>General access changes to <b>Restricted</b>. ' + ws.members.length + ' Workspace members lose access unless they are the Owner or listed under Specific people. Document-level access is kept.</li>');
        if (gaChanged && st.general === 'workspace') li.push('<li>General access changes to <b>Workspace</b>: everyone in ' + esc(ws.name) + ' gets full access.</li>');
        removed.forEach(function (id) {
          li.push('<li><b>' + esc(person(id).name) + '</b> loses ' + (isDoc ? 'read-only access to this document' : 'direct Knowledge Base access') + '.' +
            (isDoc && hasKb(id) ? ' They keep access through the Knowledge Base.' : '') +
            (!isDoc && kbA.general === 'workspace' && st.general === 'workspace' && ws.members.indexOf(id) !== -1 ? ' They keep access as a Workspace member.' : '') + '</li>');
        });
        if (added.length) li.push('<li>' + added.length + (added.length > 1 ? ' people get ' : ' person gets ') + (isDoc ? 'read-only access to this document' : 'full access') + '.</li>');
        confirmDlg({ title: 'Apply access changes?', body: '<ul class="sh-cf-list">' + li.join('') + '</ul>', ok: 'Apply changes', danger: true, fn: save });
      } else save();
    }

    all();
    d.showModal();
    (q || $('[data-close]', d)).focus();
  }
  function KBnorm(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase(); }

  window.ECP_Share = { open: open, setGeneral: setGeneral, context: context, workspaceOf: workspaceOf, kbAccess: kbAccess, person: person, isOwner: isOwner, confirm: confirmDlg, ME: ME, TODAY: TODAY };
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-share]'); if (b) { e.preventDefault(); open(); } });
  document.addEventListener('DOMContentLoaded', function () {
    if (new URLSearchParams(location.search).get('share') === '1') setTimeout(open, 50);
  });
})();
