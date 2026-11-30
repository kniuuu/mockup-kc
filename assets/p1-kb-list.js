/* P1 · Knowledge Base List: search, filter (domain, status), sort, paging, row actions, delete. */
(function () {
  var PAGE = 10;
  var st = { q: '', domain: '', status: '', sort: 'updated', dir: -1, page: 1 };
  var data = P1.KBS.slice();
  if (new URLSearchParams(location.search).get('state') === 'empty') data = [];
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var esc = P1.esc;
  var menuKb = null;

  function norm(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase(); }

  function filtered() {
    var q = norm(st.q.trim());
    var rows = data.filter(function (k) {
      return (!q || norm(k.name + ' ' + k.desc).indexOf(q) !== -1) &&
        (!st.domain || k.domain === st.domain) && (!st.status || k.status === st.status);
    });
    rows.sort(function (a, b) {
      var x = a[st.sort], y = b[st.sort];
      return (typeof x === 'string' ? x.localeCompare(y, 'vi') : x - y) * st.dir;
    });
    return rows;
  }

  function row(k) {
    var s = P1.STATUS[k.status];
    var href = 'p1-kb-overview.html?kb=' + encodeURIComponent(k.id);
    var num = function (n) { return k.status === 'empty' ? '<span class="muted">—</span>' : P1.fmtNum(n); };
    return '<tr data-href="' + href + '">' +
      '<td><a class="p1-kb-link" href="' + href + '">' + esc(k.name) + '</a><div class="p1-desc">' + esc(k.desc) + '</div></td>' +
      '<td class="nowrap">' + esc(k.domain) + '</td>' +
      '<td class="right tnum">' + (k.status === 'empty' ? '0' : P1.fmtNum(k.docs)) + '</td>' +
      '<td class="right tnum">' + num(k.ents) + '</td>' +
      '<td class="right tnum">' + num(k.rels) + '</td>' +
      '<td><span class="chip ' + s.chip + '">' + s.label + '</span></td>' +
      '<td class="nowrap tnum">' + P1.fmtDate(k.updated) + '</td>' +
      '<td class="p1-act"><button class="btn btn-ghost btn-sm p1-kebab" type="button" aria-haspopup="menu" aria-label="Hành động cho ' + esc(k.name) + '" data-kb="' + k.id + '">⋯</button></td></tr>';
  }

  function render() {
    var rows = filtered(), pages = Math.max(1, Math.ceil(rows.length / PAGE));
    if (st.page > pages) st.page = pages;
    var start = (st.page - 1) * PAGE, view = rows.slice(start, start + PAGE);
    var hasFilter = st.q || st.domain || st.status;
    $('[data-empty]').hidden = data.length !== 0;
    $('[data-list]').hidden = !rows.length;
    $('[data-noresult]').hidden = !data.length || rows.length !== 0;
    $('.page-toolbar').hidden = !data.length;
    $$('[data-clear]').forEach(function (b) { if (b.closest('.page-toolbar')) b.hidden = !hasFilter; });
    $('[data-count]').textContent = rows.length + ' Knowledge Base';
    $('[data-rows]').innerHTML = view.map(row).join('');
    $('[data-range]').textContent = rows.length ? 'Hiển thị ' + (start + 1) + '–' + (start + view.length) + ' / ' + rows.length : '';
    var p = '';
    for (var i = 1; i <= pages; i++) p += '<button type="button" data-page="' + i + '"' + (i === st.page ? ' aria-current="page"' : '') + '>' + i + '</button>';
    $('[data-pager]').innerHTML = pages > 1 ? p : '';
    $$('th').forEach(function (th) {
      var b = th.querySelector('[data-sort]'); if (!b) return;
      var on = b.getAttribute('data-sort') === st.sort;
      th.setAttribute('aria-sort', on ? (st.dir > 0 ? 'ascending' : 'descending') : 'none');
      b.querySelector('[data-arrow]').textContent = on ? (st.dir > 0 ? '↑' : '↓') : '';
    });
  }

  function closeMenu() { $('[data-menu]').hidden = true; menuKb = null; }
  function openMenu(btn) {
    var m = $('[data-menu]'), r = btn.getBoundingClientRect();
    menuKb = P1.kb(btn.getAttribute('data-kb'));
    m.querySelector('[data-m-open]').href = 'p1-kb-overview.html?kb=' + menuKb.id;
    m.hidden = false;
    m.style.top = (r.bottom + window.scrollY + 4) + 'px';
    m.style.left = (r.right + window.scrollX - m.offsetWidth) + 'px';
    m.querySelector('.menu-item').focus();
  }

  var delKb = null;
  function openDel(kb) {
    delKb = kb;
    $('[data-del-name]').textContent = kb.name;
    $('[data-del-stats]').innerHTML = '<li>' + P1.fmtNum(kb.docs) + ' tài liệu</li><li>' + P1.fmtNum(kb.ents) + ' entities</li><li>' + P1.fmtNum(kb.rels) + ' relationships</li>';
    $('#del-confirm').value = ''; $('[data-del-ok]').disabled = true;
    $('[data-scrim]').hidden = false; $('[data-del]').hidden = false; $('#del-confirm').focus();
  }
  function closeDel() { $('[data-scrim]').hidden = true; $('[data-del]').hidden = true; delKb = null; }

  document.addEventListener('DOMContentLoaded', function () {
    P1.DOMAINS.forEach(function (d) { $('#f-domain').insertAdjacentHTML('beforeend', '<option>' + esc(d) + '</option>'); });
    Object.keys(P1.STATUS).forEach(function (k) { $('#f-status').insertAdjacentHTML('beforeend', '<option value="' + k + '">' + P1.STATUS[k].label + '</option>'); });
    $('#q').addEventListener('input', function (e) { st.q = e.target.value; st.page = 1; render(); });
    $('#f-domain').addEventListener('change', function (e) { st.domain = e.target.value; st.page = 1; render(); });
    $('#f-status').addEventListener('change', function (e) { st.status = e.target.value; st.page = 1; render(); });
    $$('[data-clear]').forEach(function (b) { b.addEventListener('click', function () {
      st.q = st.domain = st.status = ''; st.page = 1; $('#q').value = ''; $('#f-domain').value = ''; $('#f-status').value = ''; render();
    }); });
    $$('[data-sort]').forEach(function (b) { b.addEventListener('click', function () {
      var k = b.getAttribute('data-sort');
      if (st.sort === k) st.dir = -st.dir; else { st.sort = k; st.dir = k === 'name' ? 1 : -1; }
      render();
    }); });
    $('[data-pager]').addEventListener('click', function (e) { var b = e.target.closest('[data-page]'); if (b) { st.page = +b.getAttribute('data-page'); render(); } });
    $$('[data-create]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); P1.toast('Màn Tạo Knowledge Base sẽ dựng ở bước tiếp theo.'); }); });

    $('[data-rows]').addEventListener('click', function (e) {
      var k = e.target.closest('.p1-kebab');
      if (k) { e.stopPropagation(); if (menuKb && menuKb.id === k.getAttribute('data-kb')) closeMenu(); else openMenu(k); return; }
      var tr = e.target.closest('tr[data-href]');
      if (tr && !e.target.closest('a')) location.href = tr.getAttribute('data-href');
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('[data-menu]')) closeMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); closeDel(); } });
    $('[data-m-edit]').addEventListener('click', function () { closeMenu(); P1.toast('Sửa thông tin dùng chung form với màn Tạo Knowledge Base (bước tiếp theo).'); });
    $('[data-m-del]').addEventListener('click', function () { var kb = menuKb; closeMenu(); openDel(kb); });
    $('#del-confirm').addEventListener('input', function (e) { $('[data-del-ok]').disabled = e.target.value.trim() !== delKb.name; });
    $('[data-del-cancel]').addEventListener('click', closeDel);
    $('[data-scrim]').addEventListener('click', closeDel);
    $('[data-del-ok]').addEventListener('click', function () {
      var name = delKb.name, id = delKb.id;
      data = data.filter(function (k) { return k.id !== id; });
      closeDel(); render(); P1.toast('Đã xóa Knowledge Base "' + name + '".');
    });
    render();
  });
})();
