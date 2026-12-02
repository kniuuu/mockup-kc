/* Document Detail (v3, Sources › a document of a KB created here: ?sid=<setup doc id>) · tab Metadata.
   The fields are the KB's Metadata Definition (kb-metadef.js). Each field shows where its value comes from:
   Người dùng nhập (typed at upload or here), AI · đã chấp nhận, Kế thừa từ KB (the KB value, while the document has none).
   AI suggestions from Construction are kept apart with status "Gợi ý": Chấp nhận makes the value official, Sửa lets the user
   change it first, Từ chối hides it (and it is not suggested again). AI never overwrites a value a user entered or confirmed.
   Values can be added, edited or removed at any time; removing falls back to the KB value, if any. */
(function () {
  var qs = new URLSearchParams(location.search), sid = qs.get('sid'), kbId = qs.get('kb'), MD = window.KBMD, MI = window.ECP_MI;
  if (!sid || !MD || !window.KD) return;
  var S = MD.read(kbId), doc = S && S.docs.filter(function (d) { return d.id === sid; })[0];
  if (!doc) return;
  var KB = window.ECP_KB, esc = MD.esc, edit = null;
  var SRC = { user: ['Người dùng nhập', 'dm3-user'], ai: ['AI · đã chấp nhận', 'dm3-ai'], kb: ['Kế thừa từ KB', 'dm3-kb'] };
  function save() { MD.write(kbId, S); }
  function toast(m) { if (KB && KB.toast) KB.toast(m); }
  function row(f, i) {
    var src = MD.source(doc, f), v = MD.value(doc, f), a = doc.ai && doc.ai[f.key], sug = a && a.st === 'suggested' && MD.blank_(doc.meta[f.key]);
    var miss = f.req && MD.blank_(v);
    var head = '<div class="dm3-lbl"><b>' + esc(f.n) + (f.req ? ' <span class="kf-req" title="Bắt buộc">*</span>' : '') + '</b><span class="muted text-xs">' + esc(MD.TYPES[f.t]) + ' · <code class="mono">' + esc(f.key) + '</code></span></div>';
    if (edit === i) {
      return '<div class="dm3-row is-editing" data-i="' + i + '">' + head + '<div class="dm3-val" data-dm3-w>' + MD.control(f, edit === i && sug && !doc.meta[f.key] ? a.v : doc.meta[f.key], 'dm3-v' + i) +
        (MD.blank_(f.kbv) ? '' : '<span class="field-hint">Để trống thì dùng giá trị kế thừa từ KB: ' + esc(MI.text(MD.cat(f), f.kbv)) + '</span>') + '</div>' +
        '<div class="dm3-acts"><button type="button" class="btn btn-ghost btn-sm" data-dm3-cancel>Hủy</button><button type="button" class="btn btn-primary btn-sm" data-dm3-save="' + i + '">Lưu</button></div></div>';
    }
    return '<div class="dm3-row' + (miss ? ' is-miss' : '') + '" data-i="' + i + '">' + head +
      '<div class="dm3-val">' + (MD.blank_(v) ? '<span class="muted">' + (miss ? 'Chưa có giá trị (bắt buộc)' : 'Chưa có giá trị') + '</span>' : MD.fmt(f, v)) + (src ? ' <span class="dm3-tag ' + SRC[src][1] + '">' + SRC[src][0] + '</span>' : '') +
        (sug ? '<div class="dm3-sug" role="group" aria-label="Gợi ý của AI cho ' + esc(f.n) + '"><span class="chip chip-info">Gợi ý</span><span>AI đề xuất <b>' + MD.fmt(f, a.v) + '</b></span><span class="muted text-xs">độ tin cậy ' + a.conf + '% · từ trang ' + a.page + ' của tài liệu</span><span class="grow"></span>' +
          '<button type="button" class="btn btn-primary btn-sm" data-dm3-acc="' + i + '">Chấp nhận</button><button type="button" class="btn btn-secondary btn-sm" data-dm3-edit="' + i + '">Sửa</button><button type="button" class="btn btn-ghost btn-sm" data-dm3-rej="' + i + '">Từ chối</button></div>' : '') + '</div>' +
      '<div class="dm3-acts">' + (sug ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-dm3-edit="' + i + '">' + (MD.blank_(doc.meta[f.key]) ? 'Thêm giá trị' : 'Sửa') + '</button>' + (MD.blank_(doc.meta[f.key]) ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-dm3-del="' + i + '">Xóa</button>')) + '</div></div>';
  }
  function render() {
    var pane = document.querySelector('[data-kd-pane="metadata"]'); if (!pane) return;
    var sugs = MD.suggestions(S.meta, doc), miss = MD.missing(S.meta, doc), q = 'kb-workspace.html?kb=' + encodeURIComponent(kbId);
    pane.innerHTML = '<section class="card kd-mdcard dm3"><div class="kd-mdhead"><b>Metadata tài liệu</b><span class="muted text-sm">' + S.meta.length + ' trường theo Metadata Definition của KB' + (miss.length ? ' · <span class="dm3-warn">' + miss.length + ' trường bắt buộc chưa có giá trị</span>' : '') + '</span><span class="grow"></span>' +
      '<a class="btn btn-ghost btn-sm" href="' + q + '&amp;tab=quality&amp;qv=meta">Sửa Metadata Definition</a></div>' +
      (sugs.length ? '<div class="dm3-sbar"><span><b>' + sugs.length + ' gợi ý metadata từ AI</b> chờ duyệt. Gợi ý chưa phải metadata chính thức cho tới khi bạn chấp nhận.</span><span class="grow"></span><button type="button" class="btn btn-secondary btn-sm" data-dm3-accall>Chấp nhận tất cả</button><button type="button" class="btn btn-ghost btn-sm" data-dm3-rejall>Từ chối tất cả</button></div>' :
        !doc.built ? '<p class="muted text-sm dm3-note">Tài liệu đang được Construction xử lý. Xử lý xong, AI phân tích nội dung và gợi ý giá trị cho các trường còn trống.</p>' : '') +
      '<div class="dm3-list">' + (S.meta.map(row).join('') || '<p class="muted">KB chưa có trường metadata. Thêm ở Quality › Metadata Definition.</p>') + '</div>' +
      '<p class="muted text-xs dm3-rule">Thứ tự ưu tiên: giá trị người dùng nhập hoặc đã xác nhận → giá trị kế thừa từ KB. Gợi ý của AI không bao giờ tự ghi đè giá trị do người dùng nhập.</p></section>';
    var w = pane.querySelector('[data-dm3-w] input:not(.mi-native), [data-dm3-w] select'); if (w) w.focus();
  }
  function set(f, v, src) { doc.meta[f.key] = v; doc.src[f.key] = src; if (doc.ai) delete doc.ai[f.key]; }
  function log(t) { KB.addLog(kbId, { k: 'doc', t: t, d: doc.name }); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-kd-pane="metadata"] button'); if (!b) return;
    var at = function (k) { return b.hasAttribute(k) ? +b.getAttribute(k) : null; }, i;
    if ((i = at('data-dm3-edit')) !== null) { edit = i; return render(); }
    if (b.hasAttribute('data-dm3-cancel')) { edit = null; return render(); }
    if ((i = at('data-dm3-save')) !== null) {
      var f = S.meta[i], wr = document.querySelector('[data-dm3-w] [data-mi]'), v = wr ? MI.read(wr) : '', er = MD.blank_(v) ? '' : MI.check(MD.cat(f), v);
      if (er) { MI.showErr(wr, er); return; }
      if (MD.blank_(v)) { delete doc.meta[f.key]; delete doc.src[f.key]; } else set(f, v, 'user');
      edit = null; save(); render(); toast('Đã lưu "' + f.n + '".'); return log('Sửa metadata "' + f.n + '"');
    }
    if ((i = at('data-dm3-del')) !== null) { var fd = S.meta[i]; delete doc.meta[fd.key]; delete doc.src[fd.key]; save(); render(); toast('Đã xóa giá trị "' + fd.n + '"' + (MD.blank_(fd.kbv) ? '.' : '; tài liệu dùng lại giá trị kế thừa từ KB.')); return; }
    if ((i = at('data-dm3-acc')) !== null) { var fa = S.meta[i]; set(fa, doc.ai[fa.key].v, 'ai'); save(); render(); toast('Đã chấp nhận gợi ý cho "' + fa.n + '": giá trị trở thành metadata chính thức.'); return log('Chấp nhận gợi ý AI "' + fa.n + '"'); }
    if ((i = at('data-dm3-rej')) !== null) { var fr = S.meta[i]; doc.ai[fr.key].st = 'rejected'; save(); render(); toast('Đã từ chối gợi ý cho "' + fr.n + '". AI không gợi ý lại giá trị này.'); return; }
    if (b.hasAttribute('data-dm3-accall') || b.hasAttribute('data-dm3-rejall')) {
      var acc = b.hasAttribute('data-dm3-accall'), list = MD.suggestions(S.meta, doc);
      list.forEach(function (x) { if (acc) set(x, doc.ai[x.key].v, 'ai'); else doc.ai[x.key].st = 'rejected'; });
      save(); render(); toast((acc ? 'Đã chấp nhận ' : 'Đã từ chối ') + list.length + ' gợi ý của AI.'); if (acc) log('Chấp nhận ' + list.length + ' gợi ý AI');
    }
  });
  KD.pane('metadata', render);
  /* header: the uploaded document's own name and processing state */
  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () {
      var nm = doc.name.replace(/\.[^.]+$/, '');
      ['[data-kd-name]', '[data-kd-crumb]'].forEach(function (s) { var el = document.querySelector(s); if (el) el.textContent = nm; });
      document.title = nm + ' · MSB Context Platform';
      if (!doc.built) { var wt = false; try { wt = JSON.parse(localStorage.getItem('ecp-v3-runs-' + kbId) || '[]').some(function (r) { return r.wait && r.ids && r.ids.indexOf(doc.id) !== -1; }); } catch (e) {}
        var st = document.querySelector('.kdv3-status .chip'); if (st) { st.className = 'chip ' + (wt ? 'chip-warning' : 'chip-info'); st.textContent = wt ? 'Chờ ontology hợp lệ' : 'Đang xử lý ở Construction'; } }
      var t = document.querySelector('[data-kd-tabs] [data-tab="metadata"]'), n = MD.suggestions(S.meta, doc).length;
      if (t && n) t.insertAdjacentHTML('beforeend', ' <span class="chip chip-info">' + n + ' gợi ý</span>');
    }, 0);
  });
})();
