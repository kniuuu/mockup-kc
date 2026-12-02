/* KB workspace (v3) · upload to Sources, then the Construction job of that upload.
   Tải tài liệu lên (header or Sources): a KB created here uses the upload dialog of kb-setup.js (files + document metadata);
   the sample KBs keep the simple dialog below. Pressing Tải lên (when nothing fails validation) creates a Construction job
   and starts it right away: no "Chạy Construction" button. The job is listed in the Construction tab's job table (tj-kb.js)
   with its documents. When it finishes: a new KB becomes ready; the uploaded documents are built and AI suggests metadata
   for their empty fields (kb-setup.js finishRun), to review in Sources › Document Detail › Metadata.
   A KB created here whose ontology is not valid yet: the documents are uploaded and the job waits ("Chờ ontology"), then
   starts on its own as soon as the ontology is valid (KBSetup saves call KBWS.resumeRuns).
   Mock: jobs are kept in localStorage ecp-v3-runs-<kb> and finish with the clock (RUN_MS). */
(function () {
  var W, KB = window.ECP_KB, KEY;
  var RUN_MS = 12000;
  var MORE_FILES = ['Quy định cấp tín dụng đối với KHDN (sửa đổi 2026).pdf', 'Chinh_sach_KHDN_lon_final.pdf'];

  function runs() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function store(r) { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) {} }
  function fresh() { return KB.isEmpty(W.kb); }
  function ontReady() { return !(W.kb.created && window.KBSetup) || KBSetup.ontReady(W.kb.id); }

  /* a new job, started now; returns its id */
  function startRun(names, ids) {
    var list = runs(), id = String(4900 + list.length * 3 + Math.floor(Math.random() * 3)), now = new Date();
    var wait = !ontReady();
    list.unshift({ id: id, t0: wait ? null : Date.now(), wait: wait, at: now.toISOString().slice(0, 16), h: now.getHours(), m: now.getMinutes(), files: names, ids: ids || null, fresh: fresh(), done: false });
    store(list);
    if (fresh() && !wait) KB.save(W.kb.id, { proc: { at: list[0].at, n: names.length } });
    if (wait) KB.addLog(W.kb.id, { k: 'doc', t: 'Construction #' + id + ' chờ ontology', d: 'Job tự chạy khi ontology hợp lệ' });
    later();
    return id;
  }
  /* the ontology became valid: waiting jobs start now */
  function resume() {
    if (!ontReady()) return;
    var list = runs(), go = list.filter(function (r) { return r.wait; }); if (!go.length) return;
    var now = new Date();
    go.forEach(function (r) { r.wait = false; r.t0 = Date.now(); r.at = now.toISOString().slice(0, 16); r.h = now.getHours(); r.m = now.getMinutes(); KB.addLog(W.kb.id, { k: 'doc', t: 'Construction #' + r.id + ' bắt đầu chạy', d: 'Ontology đã hợp lệ' }); });
    store(list);
    if (fresh()) KB.save(W.kb.id, { proc: { at: go[0].at, n: go[0].files.length } });
    W.toast('Ontology đã hợp lệ: job Construction #' + go[0].id + ' bắt đầu xử lý ' + go[0].files.length + ' tài liệu.');
    later();
  }
  function finish(run) {
    run.done = true;
    var n = W.kb.created && window.KBSetup ? KBSetup.finishRun(W.kb.id, run.ids) : 0;
    if (run.fresh) {
      KB.save(W.kb.id, { ready: true, proc: null, ontology: W.kb.ontology === 'global' ? 'tin-dung-dn' : W.kb.ontology, docsN: run.files.length });
      try { localStorage.removeItem('ecp-kb-graph-' + W.kb.id); } catch (e) {}
    }
    KB.addLog(W.kb.id, { k: 'doc', t: 'Construction #' + run.id + ' hoàn tất', d: 'Xử lý xong ' + run.files.length + ' tài liệu' + (n ? ' · AI gợi ý ' + n + ' giá trị metadata, chờ duyệt ở Sources' : '') });
    return n;
  }
  /* jobs that ran out their time finish now; the page reloads when one finishes while it is open */
  var timer = null;
  function settle() {
    var list = runs(), done = [];
    list.forEach(function (r) { if (!r.done && !r.wait && Date.now() - r.t0 >= RUN_MS) { r.sugg = finish(r); done.push(r); } });
    if (done.length) store(list);
    return done;
  }
  function later() {
    clearTimeout(timer);
    var open = runs().filter(function (r) { return !r.done && !r.wait; }); if (!open.length) return;
    var wait = Math.max(300, Math.min.apply(null, open.map(function (r) { return r.t0 + RUN_MS - Date.now(); })) + 100);
    timer = setTimeout(function () {
      var d = settle(); if (!d.length) return later();
      var n = d.reduce(function (a, r) { return a + (r.sugg || 0); }, 0);
      try { sessionStorage.setItem('ecp-v3-flash', 'Construction #' + d[0].id + ' hoàn tất: ' + d[0].files.length + ' tài liệu đã xử lý' + (n ? '; AI gợi ý ' + n + ' giá trị metadata, duyệt ở Sources › Document Detail.' : '.')); } catch (e) {}
      if (['construction', 'sources', 'overview'].indexOf(W.tab) !== -1) location.reload(); else later();
    }, wait);
  }

  /* the upload jobs, shown in the Construction job table (tj-kb.js) next to the sample runs */
  function toJobs() {
    var TJ = window.ECP_TJ; if (!TJ || !TJ.JOBS) return;
    runs().forEach(function (r) {
      var el = r.wait ? 0 : Math.min(1, (Date.now() - r.t0) / RUN_MS), n = r.files.length, ok = r.done ? n : Math.floor(n * el);
      TJ.JOBS.unshift({ id: r.id, trigger: ['tj.manualUpload', 'Tải lên'], sourceName: 'Tải lên thủ công', kb: W.kb.id, kbName: W.kb.name, source: 'upload', status: r.done ? 'done' : r.wait ? 'queued' : 'running', note: r.wait ? ['tj.waitOntology', 'Chờ ontology hợp lệ'] : null, total: n, ok: ok, err: 0, day: 0, start: [r.h, r.m], dur: r.wait ? null : Math.round(RUN_MS / 1000) });
      if (TJ.NAMED) TJ.NAMED[r.id] = r.files.map(function (f, i) {
        var st = r.done || i < ok ? 'done' : i === ok && !r.wait ? 'processing' : 'waiting';
        return { id: 'DOC-' + String(800000 + (+r.id) * 10 + i).slice(1), name: f, mb: 1.2 + i * 0.4, change: 'new', st: st, pct: st === 'processing' ? 50 : null, stage: st === 'done' ? TJ.STAGES.length : st === 'processing' ? 2 : 0, at: [r.h, r.m, i * 2], info: {} };
      });
    });
  }

  /* sample KBs: the simple upload dialog (sample files, KB metadata shown as inherited) */
  function upload() {
    if (W.kb.created && window.KBSetup) return KBSetup.upload();
    var files = MORE_FILES, meta = W.kb.meta || [], d = document.createElement('dialog');
    d.className = 'q-dialog up-dlg'; d.setAttribute('aria-labelledby', 'up-t'); d.setAttribute('data-i18n-skip', '');
    d.innerHTML = '<div class="kf-head"><h2 id="up-t">Tải tài liệu lên · ' + W.esc(W.kb.name) + '</h2><button class="icon-btn" type="button" data-x aria-label="Đóng">✕</button></div>' +
      '<div class="up-body">' +
      '<div class="up-drop"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg><b>Kéo thả tệp vào đây</b><span class="muted text-sm">PDF, Word, PowerPoint, Excel, ảnh scan · tối đa 200 MB mỗi tệp</span><button type="button" class="btn btn-secondary btn-sm" data-pick>Chọn tệp</button></div>' +
      '<h3 class="up-h">Tệp đã chọn <span class="muted text-sm">(bản mẫu: tài liệu mới cập nhật)</span></h3>' +
      '<ul class="up-files">' + files.map(function (f, i) { return '<li><label class="check"><input type="checkbox" data-f="' + i + '" checked> <span>' + W.esc(f) + '</span></label><span class="muted text-xs tnum">' + (1.2 + i * 0.7).toFixed(1) + ' MB</span></li>'; }).join('') + '</ul>' +
      '<h3 class="up-h">Metadata</h3><p class="muted text-sm">Tài liệu kế thừa metadata của Knowledge Base; sửa metadata từng tài liệu ở Sources › Document Detail.</p>' +
      '<div class="up-inherit">' + (meta.length ? meta.map(function (r) { return '<span class="chip chip-neutral">' + W.esc(r[0]) + ': ' + W.esc(String(r[1])) + '</span>'; }).join('') : '<span class="muted text-sm">KB chưa có metadata.</span>') + '</div>' +
      '<p class="muted text-sm">Tải lên xong, hệ thống tự tạo job Construction để xử lý.</p></div><div class="qd-foot"><button class="btn btn-secondary" type="button" data-x>Hủy</button><button class="btn btn-primary" type="button" data-ok></button></div>';
    document.body.appendChild(d);
    var ok = d.querySelector('[data-ok]');
    function count() { var n = d.querySelectorAll('[data-f]:checked').length; ok.textContent = 'Tải lên ' + n + ' tài liệu'; ok.disabled = !n; return n; }
    d.addEventListener('change', count);
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-x')) return d.close();
      if (b.hasAttribute('data-pick')) return W.toast('Bản mẫu: đã chọn sẵn tệp trong thư mục mẫu.');
      if (b.hasAttribute('data-ok')) {
        var picked = Array.prototype.map.call(d.querySelectorAll('[data-f]:checked'), function (c) { return files[+c.getAttribute('data-f')]; });
        var id = startRun(picked); d.close();
        W.toast('Đã tải lên ' + picked.length + ' tài liệu. Job Construction #' + id + ' đang xử lý, theo dõi ở tab Construction.');
      }
    });
    count(); d.showModal();
  }

  window.KBWS.upload = function () { upload(); };
  window.KBWS.startRun = function (names, ids) { return startRun(names, ids); };
  window.KBWS.resumeRuns = function () { resume(); };
  W = window.KBWS; KEY = 'ecp-v3-runs-' + W.kb.id;
  document.addEventListener('DOMContentLoaded', function () {
    if (new URLSearchParams(location.search).get('mock') === 'reset') store([]);
    var d = settle();
    if (d.length) { try { sessionStorage.setItem('ecp-v3-flash', 'Construction #' + d[0].id + ' hoàn tất: ' + d[0].files.length + ' tài liệu đã xử lý.'); } catch (e) {} location.reload(); return; }
    resume(); toJobs(); later();
  });
})();
