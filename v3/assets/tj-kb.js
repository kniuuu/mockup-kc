/* Per-KB Transformation Job (transformation-job-kb.html, as kb-jobs-screen.tsx): the runs of one Knowledge Base in
 * Running | History tabs (opens on Running while a run is active); a run expands to its documents. Mock data: ECP_TJ.
 * Also the Construction tab of kb-workspace.html: there the markup sits in [data-kbj-root] and the page title is left alone. */
(function () {
  function boot() {
  var TJ = window.ECP_TJ, I = window.ECP_I18N; if (!TJ) return;
  var host = document.querySelector('[data-kbj-root]'), root = host || document;
  if (!root.querySelector('[data-kbj-body]')) return;
  var E = TJ.esc, T = TJ.T;
  var D = I && I.dict;
  var add = {
    'web.tj.kbNoJobs': ['Tri thức này chưa có lượt chạy nào.', 'This knowledge base has no runs yet.'],
    'web.tj.noneRunning': ['Không có lượt chạy nào đang thực hiện.', 'No run is in progress.'],
    'web.tj.noneFinished': ['Chưa có lượt chạy nào kết thúc.', 'No run has finished yet.'],
    'web.tj.noMatch': ['Không có lượt chạy nào khớp bộ lọc.', 'No run matches the filters.'],
    'web.tj.searchJob': ['Tìm theo Job ID…', 'Search by Job ID…'],
    'web.tj.allStatus': ['Tất cả trạng thái', 'All statuses'],
    'web.tj.runDate': ['Thời gian chạy', 'Run date'],
    'web.tj.clearFilters': ['Xóa lọc', 'Clear filters']
  };
  if (D) Object.keys(add).forEach(function (k) { if (!D.vi[k]) { D.vi[k] = add[k][0]; D.en[k] = add[k][1]; } });
  var kb = new URLSearchParams(location.search).get('kb') || 'credit-corp';
  var jobs = TJ.JOBS.filter(function (j) { return j.kb === kb; });
  var name = jobs.length ? jobs[0].kbName : kb;
  var ACTIVE = ['running', 'queued'];
  var tabOf = function (j) { return ACTIVE.indexOf(j.status) >= 0 ? 'running' : 'history'; };
  var counts = { running: 0, history: 0 };
  jobs.forEach(function (j) { counts[tabOf(j)]++; });
  var tab = counts.running ? 'running' : 'history', open = null;
  var body = root.querySelector('[data-kbj-body]');

  // toolbar: search by Job ID, status (the URD statuses), run date (the shared date-range calendar)
  var F = { q: '', st: '', from: '', to: '' }, datePick = null;
  var ST_OPTS = ['running', 'queued', 'failed', 'partial', 'done'];
  var bar = document.createElement('div');
  bar.className = 'page-toolbar kbj-tools';
  bar.innerHTML = '<label class="sr-only" for="kbj-q">Job ID</label><input id="kbj-q" class="input kbj-search" type="search" autocomplete="off" placeholder="' + E(T('web.tj.searchJob', add['web.tj.searchJob'][0])) + '">' +
    '<label class="sr-only" for="kbj-st">' + E(T('common.status', 'Trạng thái')) + '</label><select id="kbj-st" class="input kbj-sel"><option value="">' + E(T('web.tj.allStatus', add['web.tj.allStatus'][0])) + '</option>' +
    ST_OPTS.map(function (k) { var x = TJ.JOB_ST[k]; return '<option value="' + k + '">' + E(T(x[0], x[1])) + '</option>'; }).join('') + '</select>' +
    '<span data-kbj-date></span><button class="btn btn-ghost" type="button" data-kbj-clear hidden>' + E(T('web.tj.clearFilters', 'Xóa lọc')) + '</button>';
  root.querySelector('.art-panel').before(bar);
  var qIn = bar.querySelector('#kbj-q'), stSel = bar.querySelector('#kbj-st'), clr = bar.querySelector('[data-kbj-clear]');
  var runDate = function (j) { return new Date(2026, 9, 21 + (j.day || 0), j.start[0], j.start[1]); };
  var stOf = function (j) { return j.status === 'skipped' ? 'done' : j.status; };
  function match(j) {
    var q = F.q.replace(/^#/, '').toLowerCase();
    return (!q || String(j.id).toLowerCase().indexOf(q) >= 0) && (!F.st || stOf(j) === F.st) && (!window.ECP_DateRange || ECP_DateRange.inRange(runDate(j), F.from, F.to));
  }
  function filtered() { return !!(F.q || F.st || F.from); }
  qIn.addEventListener('input', function () { F.q = qIn.value.trim(); open = null; render(); });
  stSel.addEventListener('change', function () {
    F.st = stSel.value; open = null;
    if (F.st) tab = ACTIVE.indexOf(F.st) >= 0 ? 'running' : 'history';   // the chosen status lives in one tab: go there
    render();
  });
  if (window.ECP_DateRange) datePick = ECP_DateRange.mount(bar.querySelector('[data-kbj-date]'), { now: new Date(2026, 9, 21), label: T('web.tj.runDate', add['web.tj.runDate'][0]), onChange: function (f, t) { F.from = f; F.to = t; open = null; render(); } });
  clr.addEventListener('click', function () { F.q = ''; F.st = ''; qIn.value = ''; stSel.value = ''; if (datePick) datePick.clear(); F.from = F.to = ''; render(); });
  root.querySelectorAll('[data-kb-name]').forEach(function (n) { n.textContent = name; });
  var up = root.querySelector('[data-kbj-upload]'); if (up) up.href = 'kb-upload.html?kb=' + encodeURIComponent(kb);
  if (!host) { var h1 = document.querySelector('#main h1'); if (h1) h1.textContent = 'Transformation Job · ' + name; document.title = name + ' · Transformation Job'; }

  function docs(j) {
    var rows = TJ.docs(j).slice(0, 100).map(function (d) {
      return '<tr class="kbj-doc"><td><span class="kbj-doc-name">' + TJ.fileIco(d.name) + ' <span class="job-ell" data-i18n-skip>' + E(d.name) + '</span></span></td>' +
        '<td class="muted text-sm">' + E(T(d.change === 'new' ? 'jd.change.new' : 'jd.change.modified', d.change === 'new' ? 'Mới' : 'Sửa')) + '</td>' +
        '<td class="kbj-doc-prog">' + TJ.docProgressHtml(d) + '</td><td class="job-st-cell">' + TJ.docStatusHtml(d) + '</td><td class="nowrap job-act">' + TJ.docActHtml(d) + '</td></tr>';
    }).join('');
    return '<tr class="job-sub-docs"><td colspan="' + cols + '"><table class="table"><caption class="sr-only">' + E(T('web.tj.runDocs', 'Tài liệu của lượt chạy')) + '</caption><tbody>' + rows + '</tbody></table></td></tr>';
  }
  var cols = 7;
  function render() {
    var shown = jobs.filter(match);
    counts = { running: 0, history: 0 };
    shown.forEach(function (j) { counts[tabOf(j)]++; });
    clr.hidden = !filtered();
    var other = tab === 'running' ? 'history' : 'running';
    if (filtered() && !counts[tab] && counts[other]) tab = other;   // every match sits in the other tab: show it
    ['running', 'history'].forEach(function (k) {
      var b = document.getElementById('kbj-tab-' + k);
      b.setAttribute('aria-selected', String(k === tab)); b.tabIndex = k === tab ? 0 : -1;
      var c = b.querySelector('.tab-count'); if (k === 'running' && !c) { c = document.createElement('span'); c.className = 'tab-count'; b.appendChild(c); }
      if (c) c.textContent = counts.running;
    });
    document.getElementById('kbj-panel').setAttribute('aria-labelledby', 'kbj-tab-' + tab);
    var list = shown.filter(function (j) { return tabOf(j) === tab; });
    if (!list.length) {
      var k0 = !jobs.length ? 'web.tj.kbNoJobs' : filtered() ? 'web.tj.noMatch' : tab === 'running' ? 'web.tj.noneRunning' : 'web.tj.noneFinished';
      body.innerHTML = '<p class="muted text-sm" role="status" data-i18n="' + k0 + '"></p>';
      body.firstChild.textContent = T(k0, add[k0][0]);
      return;
    }
    // Runs (chevron + #code) / Run info / Progress (bar) / Status (label + note) / Volume / Time; the actions column only while a run offers one
    var withAct = list.some(function (j) { return TJ.jobAct(j); });
    cols = withAct ? 7 : 6;
    body.innerHTML = '<table class="table doc-table job-table"><caption data-i18n="tj.runs" class="sr-only">Lượt chạy</caption><colgroup><col><col class="kbj-c-info"><col class="kbj-c-prog"><col class="kbj-c-st"><col class="jc-files"><col class="kbj-c-time">' + (withAct ? '<col class="jc-act">' : '') + '</colgroup>' +
      '<thead><tr><th data-i18n="tj.runs" scope="col">Lượt chạy</th><th data-i18n="web.tj.runInfo" scope="col">Thông tin lượt chạy</th><th data-i18n="tj.progress" scope="col">Tiến độ</th><th data-i18n="common.status" scope="col">Trạng thái</th><th data-i18n="web.tj.volume" scope="col">Khối lượng</th><th data-i18n="web.tj.time" scope="col">Thời gian</th>' + (withAct ? '<th scope="col"><span data-i18n="common.actions" class="sr-only">Hành động</span></th>' : '') + '</tr></thead><tbody>' +
      list.map(function (j) {
        var files = j.status === 'skipped' ? T('tj.n0Changes', '0 thay đổi') : j.total == null ? '–' : T('web.tj.filesOf', '{a} / {b} file', { a: TJ.fmtInt(j.ok + j.err), b: TJ.fmtInt(j.total) });
        var info = j.trigger[0] === 'tj.manualUpload' ? T('web.tj.uploadJob', 'Tải lên') : j.trigger[0] === 'tj.approvedEdit' ? T('web.tj.editJob', 'Chỉnh sửa') : T('web.tj.syncJob', 'Đồng bộ');
        var isOpen = open === j.id;
        return '<tr class="job-sub" data-run="' + E(j.id) + '" tabindex="0" aria-expanded="' + isOpen + '"><td class="job-kb"><button class="icon-btn kbj-toggle" type="button" aria-expanded="' + isOpen + '" aria-label="' + E(T('web.tj.runDocs', 'Tài liệu của lượt chạy #{code}', { code: j.id })) + '"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button><a class="mono bold link" href="' + E(TJ.detailHref(j)) + '">#' + E(j.id) + '</a></td>' +
          '<td class="job-ell" title="' + E(info) + '">' + E(info) + '</td><td>' + TJ.jobProgressHtml(j) + '</td><td class="job-st-cell">' + TJ.jobStatusHtml(j) + '</td>' +
          '<td class="nowrap text-sm">' + E(files) + '</td><td class="nowrap text-sm"><span title="' + E(T('web.tj.submittedAt', 'Thời điểm gửi')) + '">' + E(TJ.fmtClock(j)) + '</span><div class="muted text-xs" title="' + E(T('web.tj.processingTime', 'Thời gian xử lý')) + '">' + E(TJ.fmtDur(j.dur)) + '</div></td>' +
          (withAct ? '<td class="nowrap job-act">' + TJ.jobActHtml(j) + '</td>' : '') + '</tr>' + (isOpen ? docs(j) : '');
      }).join('') + '</tbody></table>';
    if (I) I.apply(body);
  }
  root.querySelector('[role=tablist]').addEventListener('click', function (e) {
    var b = e.target.closest('[role=tab]'); if (!b) return;
    tab = b.id.replace('kbj-tab-', ''); open = null; render();
  });
  function toast(m) { var f = (window.KBWS && window.KBWS.toast) || window.ECP_toast; if (f) f(m); }
  // Hủy (Chờ xử lý / Đang chạy) and Chạy lại (Lỗi / Lỗi một phần), on a run or on one of its documents
  body.addEventListener('click', function (e) {
    var b = e.target.closest('[data-job-act],[data-doc-act]'); if (!b || b.disabled) return;
    e.stopPropagation();
    var id = b.getAttribute('data-id');
    if (b.hasAttribute('data-job-act')) {
      var j = jobs.filter(function (x) { return x.id === id; })[0]; if (!j) return;
      if (b.getAttribute('data-job-act') === 'cancel') { jobs.splice(jobs.indexOf(j), 1); if (open === id) open = null; toast(T('web.tj.toastCancelJob', 'Đã hủy lượt chạy #{id}.', { id: id })); }
      else { TJ.rerunJob(j); tab = 'running'; toast(T('web.tj.toastRerunJob', 'Đã xếp lại lượt chạy #{id}, trạng thái Chờ xử lý.', { id: id })); }
    } else {
      var oj = jobs.filter(function (x) { return x.id === open; })[0]; if (!oj) return;
      var d = TJ.docs(oj).filter(function (x) { return x.id === id; })[0]; if (!d) return;
      if (b.getAttribute('data-doc-act') === 'cancel') { TJ.cancelDoc(oj, d); toast(T('web.tj.toastCancelDoc', 'Đã hủy xử lý {name}.', { name: d.name })); }
      else { TJ.rerunDoc(oj, d); toast(T('jd.toastRerunDoc', 'Đã xếp lại {id}', { id: d.name })); }
    }
    render();
  }, true);
  body.addEventListener('click', function (e) {
    var r = e.target.closest('tr.job-sub'); if (!r || e.target.closest('a,button:not(.kbj-toggle)')) return;
    var id = r.getAttribute('data-run'); open = open === id ? null : id; render();
  });
  body.addEventListener('keydown', function (e) {
    var r = e.target.closest && e.target.closest('tr.job-sub');
    if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); r.click(); }
  });
  if (I && I.onChange) I.onChange(render);
  render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
