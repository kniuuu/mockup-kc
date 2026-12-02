/* Metadata Definition of a Knowledge Base (v3), shared by the Tạo / Chỉnh sửa Knowledge Base popup (kb-form.js),
   Quality › Metadata Definition and the setup wizard (kb-setup.js), the upload dialog and Document Detail › Metadata (kb-doc-meta-v3.js).
   Field: { n: Tên trường, key (snake_case, suggested from the name), t: type (the 7 catalog types of ECP_META.TYPES), req,
            vals (Danh sách chọn), multi, unit, hint, kbv: the KB's own value, inherited by every document that has none }
   The add / edit dialog reuses the Metadata Management field form (ECP_MF) and the per-type value controls (ECP_MI).
   Document metadata: d.meta[key] = the document's own value (d.src[key] 'user' | 'ai' = typed by a user / AI suggestion accepted);
   d.ai[key] = { v, conf, st: 'suggested' | 'rejected' }: AI suggestions from Construction, never official until accepted,
   and never offered over a value a user entered or confirmed. State: localStorage ecp-v3-setup-<kb> (with the ontology and docs). */
(function () {
  var M = window.ECP_META, MI = window.ECP_MI, TYPES = M.TYPES;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function slug(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^[^a-z]+/, '').slice(0, 40); }
  function F(n, t, req, vals, hint) { return { n: n, key: slug(n), t: t, req: !!req, vals: vals || [], multi: false, unit: '', hint: hint || '', kbv: '' }; }
  var SUGGESTED = [F('Loại văn bản', 'enum', 1, ['Quy định', 'Hướng dẫn', 'Quy trình', 'Biểu mẫu', 'Tài liệu đào tạo'], 'Loại văn bản; agent ưu tiên Quy định khi hỏi về điều kiện.'),
    F('Đơn vị ban hành', 'string', 1, [], 'Khối / phòng ban ban hành văn bản.'), F('Ngày hiệu lực', 'date', 0, [], 'Ngày văn bản bắt đầu có hiệu lực.'),
    F('Mức độ bảo mật', 'enum', 1, ['Công khai', 'Nội bộ', 'Mật'], 'Mức độ bảo mật của tài liệu.')];

  /* ---------- state ---------- */
  function key(id) { return 'ecp-v3-setup-' + id; }
  function norm(f) {
    if (!f.key) f.key = slug(f.n); if (f.t === 'number') f.t = 'decimal'; if (!TYPES[f.t]) f.t = 'string';
    f.vals = f.vals || []; if (f.kbv == null) f.kbv = ''; f.hint = f.hint || ''; f.unit = f.unit || ''; return f;
  }
  function fromPair(r) {
    var c = M.byLabel(r[0]);
    return norm({ n: r[0], key: c ? c.key : slug(r[0]), t: c ? c.type : 'string', vals: c ? (c.opts || []).slice() : [], multi: !!(c && c.multi), unit: (c && c.unit) || '', hint: (c && c.hint) || '', req: false, kbv: String(r[1] == null ? '' : r[1]) });
  }
  /* sample KBs (not created here) already have the suggested fields plus their KB metadata */
  function blank(kb) {
    var meta = kb && !kb.created ? clone(SUGGESTED).concat((kb.meta || []).map(fromPair)) : [];
    return { ont: { mode: '', triples: [['', '', '']], ents: [], rels: [], from: null }, meta: meta, docs: [], visited: {}, finished: false };
  }
  function read(id) {
    var s = null; try { s = JSON.parse(localStorage.getItem(key(id)) || 'null'); } catch (e) {}
    if (s) { s.meta.forEach(norm); s.docs.forEach(function (d) { d.meta = d.meta || {}; d.src = d.src || {}; d.ai = d.ai || {}; if (d.sub === undefined) d.sub = true; }); }
    return s;
  }
  function state(kb) { return read(kb.id) || blank(kb); }
  function write(id, s) { try { localStorage.setItem(key(id), JSON.stringify(s)); return true; } catch (e) { return false; } }
  /* KB metadata as [label, value] pairs (kb.meta), kept for the Overview, history and Metadata Management counts */
  function pairs(meta) { return meta.filter(function (f) { return String(f.kbv).trim(); }).map(function (f) { return [f.n, f.kbv]; }); }

  /* ---------- values ---------- */
  function cat(f) { return { key: f.key, label: f.n, type: f.t, opts: f.vals, multi: f.multi, unit: f.unit, hint: f.hint }; }
  function blankV(v) { return v == null || !String(v).trim(); }
  function own(d, f) { return d.meta[f.key]; }
  function value(d, f) { return !blankV(own(d, f)) ? own(d, f) : f.kbv; }
  function source(d, f) { return !blankV(own(d, f)) ? (d.src[f.key] || 'user') : !blankV(f.kbv) ? 'kb' : ''; }
  function missing(meta, d) { return meta.filter(function (f) { return f.req && blankV(value(d, f)); }); }
  function suggestions(meta, d) { return meta.filter(function (f) { var a = d.ai && d.ai[f.key]; return a && a.st === 'suggested' && blankV(own(d, f)); }); }
  function fmt(f, v) { return blankV(v) && f.t !== 'boolean' ? '<span class="muted">—</span>' : MI.fmt(cat(f), v); }
  function control(f, v, id) { return MI.control(cat(f), v == null ? '' : v, id); }

  /* AI metadata extraction after Construction (mock): only fields without a value, never over a user's value or a rejected suggestion */
  var KIND = [['quy định', 'Quy định'], ['qđ-', 'Quy định'], ['hướng dẫn', 'Hướng dẫn'], ['quy trình', 'Quy trình'], ['mẫu', 'Biểu mẫu'], ['biểu', 'Biểu mẫu'], ['đào tạo', 'Tài liệu đào tạo']];
  function guess(f, d, i) {
    var name = d.name.toLowerCase();
    if (f.t === 'enum') {
      if (!f.vals.length) return '';
      var hit = KIND.filter(function (k) { return name.indexOf(k[0]) !== -1 && f.vals.indexOf(k[1]) !== -1; })[0];
      return hit ? hit[1] : f.vals[(i + f.key.length) % f.vals.length];
    }
    if (f.t === 'date') { var m = /(\d{1,2})-(20\d\d)/.exec(name); return m ? m[2] + '-' + ('0' + m[1]).slice(-2) + '-01' : '2026-' + ('0' + (8 + i % 4)).slice(-2) + '-01'; }
    if (f.t === 'datetime') return '2026-11-' + ('0' + (10 + i)).slice(-2) + 'T08:00';
    if (f.t === 'integer') return String(15 + i * 5);
    if (f.t === 'decimal') return String(70 + i * 2.5);
    if (f.t === 'boolean') return name.indexOf('thế chấp') !== -1 || name.indexOf('tsbđ') !== -1 ? 'Có' : '';
    return /đơn vị|phòng|khối/i.test(f.n) ? (name.indexOf('đào tạo') !== -1 ? 'Trung tâm Đào tạo' : name.indexOf('định giá') !== -1 ? 'Trung tâm Định giá' : 'Khối Ngân hàng bán lẻ') : '';
  }
  function suggest(meta, docs) {
    var n = 0;
    docs.forEach(function (d, i) {
      d.ai = d.ai || {};
      meta.forEach(function (f) {
        if (!blankV(own(d, f)) || (d.ai[f.key] && d.ai[f.key].st === 'rejected')) return;
        var v = guess(f, d, i); if (!v) return;
        d.ai[f.key] = { v: v, conf: 72 + (i * 7 + f.key.length) % 24, st: 'suggested', page: 1 + (i + f.key.length) % 6 }; n++;
      });
    });
    return n;
  }

  /* ---------- validation ---------- */
  function fieldErr(meta, f, self) {
    if (!f.n) return { field: 'label', err: 'Nhập tên trường.' };
    if (!/^[a-z][a-z0-9_]{1,39}$/.test(f.key)) return { field: 'key', err: 'Key gồm chữ thường không dấu, số, dấu gạch dưới; bắt đầu bằng chữ, 2–40 ký tự.' };
    var others = meta.filter(function (x) { return x !== self; });
    if (others.some(function (x) { return x.n.toLowerCase() === f.n.toLowerCase(); })) return { field: 'label', err: 'Đã có trường tên "' + f.n + '".' };
    if (others.some(function (x) { return x.key === f.key; })) return { field: 'key', err: 'Key "' + f.key + '" đã được dùng.' };
    if (f.t === 'enum' && !f.vals.length) return { field: 'opts', err: 'Danh sách chọn cần ít nhất một giá trị.' };
    if (f.t === 'enum' && f.vals.some(function (o) { return !o; })) return { field: 'opts', err: 'Giá trị hợp lệ không được để trống.' };
    if (!blankV(f.kbv)) { var e = MI.check(cat(f), f.kbv); if (e) return { field: 'kbv', err: e }; }
    return null;
  }
  function metaErr(meta) {
    if (!meta.length) return 'Chưa có trường metadata nào.';
    for (var i = 0; i < meta.length; i++) { var e = fieldErr(meta, meta[i], meta[i]); if (e) return 'Trường "' + (meta[i].n || 'dòng ' + (i + 1)) + '": ' + e.err; }
    return '';
  }

  /* ---------- table ---------- */
  function table(meta, o) {
    o = o || {};
    var rows = meta.map(function (f, i) {
      var vals = f.t === 'enum' ? '<span class="muted text-xs md-vals" title="' + esc(f.vals.join(', ')) + '">' + (f.multi ? 'Chọn nhiều · ' : '') + f.vals.slice(0, 3).map(esc).join(', ') + (f.vals.length > 3 ? ' +' + (f.vals.length - 3) : '') + '</span>' : f.unit ? '<span class="muted text-xs">Đơn vị: ' + esc(f.unit) + '</span>' : '';
      return '<tr><td><b>' + esc(f.n) + '</b>' + (f.hint ? '<span class="muted text-xs md-hint">' + esc(f.hint) + '</span>' : '') + '</td><td><code class="mono md-key">' + esc(f.key) + '</code></td>' +
        '<td><span class="md-type">' + esc(TYPES[f.t]) + '</span>' + vals + '</td>' +
        '<td><label class="sw-req"><input type="checkbox" data-md-req="' + i + '"' + (f.req ? ' checked' : '') + '> ' + (f.req ? 'Bắt buộc' : 'Tùy chọn') + '</label></td>' +
        '<td>' + (blankV(f.kbv) ? '<span class="muted text-sm">Không có</span>' : MI.fmt(cat(f), f.kbv)) + '</td>' +
        '<td class="nowrap"><button type="button" class="btn btn-ghost btn-sm" data-md-edit="' + i + '">Sửa</button><button type="button" class="btn btn-ghost btn-sm" data-md-del="' + i + '">Xóa</button></td></tr>';
    }).join('');
    return '<div class="table-scroll"><table class="table md-table"><caption class="sr-only">Metadata Definition</caption><thead><tr><th scope="col">Tên trường</th><th scope="col">Key</th><th scope="col">Kiểu dữ liệu</th><th scope="col">Bắt buộc</th>' +
      '<th scope="col">Giá trị của KB <span class="kf-info" data-ecp-tip tabindex="0" title="Giá trị metadata của chính Knowledge Base. Tài liệu chưa có giá trị riêng cho trường này tự kế thừa giá trị của KB.">ⓘ</span></th><th scope="col"><span class="sr-only">Hành động</span></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="6" class="sw-none"><b>Chưa có trường metadata.</b> <span class="muted">Thêm từng trường, chọn từ danh mục Metadata Management, hoặc bắt đầu từ bộ trường gợi ý (Loại văn bản, Đơn vị ban hành, Ngày hiệu lực, Mức độ bảo mật) rồi chỉnh lại.</span></td></tr>') +
      '</tbody></table></div><div class="sw-tbar"><button type="button" class="btn btn-secondary btn-sm" data-md-add>+ Thêm trường</button>' + (meta.length ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-md-suggest>Dùng bộ trường gợi ý</button>') +
      '<span class="grow"></span><span class="muted text-sm">' + meta.length + ' trường · ' + meta.filter(function (f) { return f.req; }).length + ' bắt buộc · ' + meta.filter(function (f) { return !blankV(f.kbv); }).length + ' có giá trị KB</span></div>';
  }

  /* ---------- add / edit a field: the Metadata Management form + Bắt buộc + Giá trị của KB ---------- */
  function dialog(meta, i, done) {
    var old = i == null ? null : meta[i], v = old ? clone(old) : F('', 'string', false), d = document.createElement('dialog'), form;
    d.className = 'q-dialog kf-dlg mm-dlg md-dlg'; d.setAttribute('aria-labelledby', 'md-t'); d.setAttribute('data-i18n-skip', '');
    var catOpts = M.forKb().filter(function (c) { return !meta.some(function (x) { return x.key === c.key; }); });
    function body() {
      return (old ? '' : '<div class="field md-from"><label for="md-cat">Lấy từ danh mục Metadata Management <span class="muted">(tùy chọn)</span></label><select id="md-cat" class="input"><option value="">Tạo trường mới cho KB này</option>' +
          catOpts.map(function (c) { return '<option value="' + esc(c.key) + '">' + esc(c.label) + ' · ' + esc(TYPES[c.type]) + '</option>'; }).join('') + '</select></div>') +
        ECP_MF.html({ label: v.n, key: v.key, type: v.t, opts: v.vals, multi: v.multi, unit: v.unit, hint: v.hint }, { idp: 'md-' }) +
        '<div class="md-extra"><label class="check md-reqck"><input type="checkbox" data-md-r' + (v.req ? ' checked' : '') + '> <span><b>Bắt buộc với tài liệu</b> <span class="muted text-sm">· tài liệu phải có giá trị (riêng hoặc kế thừa từ KB) mới tải lên được</span></span></label>' +
        '<div class="field"><span class="field-label">Giá trị của KB <span class="muted">(tùy chọn)</span> <span class="kf-info" data-ecp-tip tabindex="0" title="Tài liệu chưa có giá trị riêng tự kế thừa giá trị này. Giá trị riêng của tài liệu luôn được ưu tiên.">ⓘ</span></span><div data-md-kbv>' + control(v, v.kbv, 'md-kbv') + '</div><span class="field-err" data-mf-err="kbv" hidden></span></div></div>';
    }
    d.innerHTML = '<div class="kf-head"><h2 id="md-t">' + (old ? 'Sửa trường metadata' : 'Thêm trường metadata') + '</h2><button class="icon-btn" type="button" data-md-x aria-label="Đóng">✕</button></div>' +
      '<div class="kf-body" data-md-body></div><div class="qd-foot kf-foot"><button class="btn btn-secondary" type="button" data-md-x>Hủy</button><button class="btn btn-primary" type="button" data-md-ok>' + (old ? 'Lưu' : 'Thêm') + '</button></div>';
    function mount() {
      var b = d.querySelector('[data-md-body]'); b.innerHTML = body();
      form = ECP_MF.mount(b, { key: v.key }, { idp: 'md-' });
      /* Mô tả cho agent is optional here */
      var hl = b.querySelector('label[for="md-hint"]'); if (hl) hl.innerHTML = 'Mô tả cho agent <span class="muted">(tùy chọn)</span>';
      var kh = b.querySelector('#md-key-h'); if (kh) kh.textContent = 'Hệ thống tự gợi ý khi nhập tên trường. Chữ thường không dấu, số, dấu gạch dưới.';
      b.querySelector('#md-key').removeAttribute('readonly');
      if (!old) { var lb = b.querySelector('#md-label'), kk = b.querySelector('#md-key'), touched = !!v.key; kk.addEventListener('input', function () { touched = true; }); lb.addEventListener('input', function () { if (!touched) kk.value = slug(lb.value); }); }
      var sync = function () { var x = form.values(); var t = { n: x.label, t: x.type, vals: x.opts, multi: x.multi, unit: x.unit }; b.querySelector('[data-md-kbv]').innerHTML = control(norm(Object.assign({ key: 'tmp', kbv: '' }, t)), '', 'md-kbv'); };
      b.querySelector('[data-mf-type]').addEventListener('change', sync);
      b.addEventListener('click', function (e) { if (e.target.closest('[data-optadd],[data-optdel]')) setTimeout(sync, 0); });
      var cs = b.querySelector('#md-cat');
      if (cs) cs.addEventListener('change', function () {
        var c = M.get(cs.value); if (!c) return;
        var req = b.querySelector('[data-md-r]').checked; v = norm({ n: c.label, key: c.key, t: c.type, vals: (c.opts || []).slice(), multi: !!c.multi, unit: c.unit || '', hint: c.hint || '', req: req, kbv: '' });
        mount(); d.querySelector('#md-cat').value = c.key;
      });
    }
    document.body.appendChild(d); mount();
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-md-x]')) return d.close();
      if (!e.target.closest('[data-md-ok]')) return;
      form.clear(); var x = form.values(), w = d.querySelector('[data-md-kbv] [data-mi]');
      var f = norm({ n: x.label, key: x.key, t: x.type, vals: x.opts, multi: x.multi, unit: x.unit, hint: x.hint, req: d.querySelector('[data-md-r]').checked, kbv: w ? MI.read(w) : '' });
      var e2 = fieldErr(meta, f, old); if (e2) { form.showErr(e2.field, e2.err); var el = d.querySelector('[data-mf-err="' + e2.field + '"]'); if (el) el.scrollIntoView({ block: 'nearest' }); return; }
      d.close(); done(f);
    });
    d.showModal(); d.querySelector('#md-label').focus();
  }
  /* table events; get() returns the live list, changed(msg) persists and re-renders */
  function bind(root, get, changed) {
    if (root.__md) return; root.__md = 1;
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      var meta = get();
      if (b.hasAttribute('data-md-add')) return dialog(meta, null, function (f) { meta.push(f); changed('Đã thêm trường "' + f.n + '".'); });
      if (b.hasAttribute('data-md-edit')) { var i = +b.getAttribute('data-md-edit'); return dialog(meta, i, function (f) { meta[i] = f; changed('Đã lưu trường "' + f.n + '".'); }); }
      if (b.hasAttribute('data-md-del')) { var j = +b.getAttribute('data-md-del'), n = meta[j].n; meta.splice(j, 1); return changed('Đã xóa trường "' + n + '". Giá trị của trường này ở các tài liệu không còn hiển thị.'); }
      if (b.hasAttribute('data-md-suggest')) { clone(SUGGESTED).forEach(function (f) { meta.push(f); }); return changed('Đã thêm ' + SUGGESTED.length + ' trường gợi ý. Có thể sửa, xóa hoặc thêm trường.'); }
    });
    root.addEventListener('change', function (e) {
      var t = e.target; if (!t.hasAttribute('data-md-req')) return;
      get()[+t.getAttribute('data-md-req')].req = t.checked; changed();
    });
  }

  window.KBMD = { TYPES: TYPES, SUGGESTED: SUGGESTED, slug: slug, norm: norm, key: key, read: read, state: state, blank: blank, write: write, pairs: pairs,
    cat: cat, blank_: blankV, value: value, source: source, missing: missing, suggestions: suggestions, suggest: suggest, fmt: fmt, control: control,
    metaErr: metaErr, table: table, dialog: dialog, bind: bind, esc: esc };
})();
