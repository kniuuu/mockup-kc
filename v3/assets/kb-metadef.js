/* Metadata Definition of a Knowledge Base (v3), shared by the Tạo / Chỉnh sửa Knowledge Base popup (kb-form.js),
   Quality › Metadata Definition and the setup wizard (kb-setup.js), the upload dialog and Document Detail › Metadata (kb-doc-meta-v3.js).
   Field: { n: Tên trường, key (snake_case, suggested from the name), t: type (the 7 catalog types of ECP_META.TYPES), req,
            vals (Danh sách chọn), multi, unit, hint, kbv: the KB's own value, inherited by every document that has none }
   Fields are added and edited inline, one row each (editor()), with the per-type value controls of ECP_MI.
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
  /* a new KB starts with these fields (from the bank's document metadata list): sys = required by the system, cannot be removed
     and its name, key, type and "Bắt buộc" are fixed; the others are optional and can be removed */
  function S0(n, k, t, vals, hint) { var f = F(n, t, 1, vals, hint); f.key = k; f.sys = true; return f; }
  function O0(n, k, t, vals, hint) { var f = F(n, t, 0, vals, hint); f.key = k; return f; }
  var DEFAULTS = [S0('Loại văn bản', 'loai_van_ban', 'enum', ['Quy chế', 'Quy định', 'Hướng dẫn', 'Quy trình', 'Thông báo', 'Biểu mẫu', 'Tài liệu đào tạo'], 'Quy chế, quy định, hướng dẫn, thông báo…'),
    S0('Số văn bản', 'so_van_ban', 'string', [], 'Số theo sổ văn thư hoặc mã ISO.'), S0('Đơn vị ban hành', 'don_vi_ban_hanh', 'string', [], 'Đơn vị đầu mối soạn thảo / ban hành văn bản.'),
    S0('Ngày ban hành', 'ngay_ban_hanh', 'date', [], 'Ngày ký ban hành văn bản.'), S0('Ngày có hiệu lực', 'ngay_hieu_luc', 'date', [], 'Ngày văn bản bắt đầu có hiệu lực.'),
    S0('Mức độ mật', 'muc_do_bao_mat', 'enum', ['Thường', 'Hạn chế truy cập', 'Mật', 'Tối mật', 'Tuyệt mật'], 'Mặc định Thường; chọn mức khác nếu văn bản cần hạn chế.'),
    O0('Lĩnh vực', 'linh_vuc', 'enum', ['Tín dụng', 'Thẻ', 'Huy động vốn', 'Thanh toán', 'Quản trị rủi ro', 'Nhân sự', 'Vận hành'], 'Lĩnh vực theo taxonomy thư viện văn bản.'),
    O0('Từ khóa', 'tu_khoa', 'string', [], 'Từ khóa quan trọng, phân tách bằng dấu phẩy, phục vụ tìm kiếm.'), O0('Ngày hết hiệu lực', 'ngay_het_hieu_luc', 'date', [], 'Điền nếu văn bản có nêu ngày hết hiệu lực.'),
    O0('Đơn vị thực hiện', 'don_vi_thuc_hien', 'string', [], 'Phòng, trung tâm có trách nhiệm được nêu trong văn bản.'), O0('Lần ban hành', 'lan_ban_hanh', 'integer', [], 'Số lần ban hành của văn bản.'),
    O0('Văn bản được căn cứ', 'van_ban_can_cu', 'string', [], 'Số / tên văn bản làm căn cứ ban hành.')];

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

  /* ---------- inline editor (Tạo / Chỉnh sửa Knowledge Base popup): "+ Thêm trường" adds a row under the last one, no dialog.
     Columns: Tên trường, Key (follows the name until edited), Mô tả, Kiểu dữ liệu (+ the choices of a Danh sách chọn),
     Bắt buộc, Giá trị của KB (typed or chosen in place, by type). The DOM is read back into meta on each input. ---------- */
  var LOCK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  function ieRow(f, i) {
    var L = f.sys ? ' disabled' : '', opts = Object.keys(TYPES).map(function (t) { return '<option value="' + t + '"' + (t === f.t ? ' selected' : '') + '>' + esc(TYPES[t]) + '</option>'; }).join('');
    return '<tr data-ie="' + i + '"' + (f.sys ? ' class="is-sys"' : '') + '><td><input class="input input-sm" data-ie-n value="' + esc(f.n) + '" placeholder="VD: Sản phẩm áp dụng" aria-label="Tên trường dòng ' + (i + 1) + '" maxlength="60"' + L + '></td>' +
      '<td><input class="input input-sm mono" data-ie-k value="' + esc(f.key) + '" placeholder="san_pham_ap_dung" aria-label="Key dòng ' + (i + 1) + '" maxlength="40"' + L + '></td>' +
      '<td><input class="input input-sm" data-ie-h value="' + esc(f.hint) + '" placeholder="Mô tả ngắn cho người dùng và agent" aria-label="Mô tả dòng ' + (i + 1) + '" maxlength="200"></td>' +
      '<td><select class="input input-sm" data-ie-t aria-label="Kiểu dữ liệu dòng ' + (i + 1) + '"' + L + '>' + opts + '</select>' +
        (f.t === 'enum' ? '<input class="input input-sm md-ievals" data-ie-v value="' + esc(f.vals.join(', ')) + '" placeholder="Các lựa chọn, cách nhau bởi dấu phẩy" aria-label="Các lựa chọn dòng ' + (i + 1) + '">' : '') + '</td>' +
      '<td class="md-iereq"><input type="checkbox" data-ie-r' + (f.req ? ' checked' : '') + L + ' aria-label="Bắt buộc dòng ' + (i + 1) + '"' + (f.sys ? ' title="Trường bắt buộc mặc định của hệ thống"' : '') + '></td>' +
      '<td data-ie-kbv>' + control(f, f.kbv, 'md-ie' + i) + '</td>' +
      '<td>' + (f.sys ? '<span class="md-ielock" title="Trường mặc định bắt buộc, không xóa được" aria-label="Trường mặc định bắt buộc, không xóa được">' + LOCK + '</span>' : '<button type="button" class="icon-btn is-sm" data-ie-del="' + i + '" aria-label="Xóa dòng ' + (i + 1) + '" title="Xóa trường">✕</button>') + '</td></tr>';
  }
  /* onChange(kind): called after each edit ('input' while typing, 'change' on leaving a cell, 'struct' when rows change);
     the Tạo / Chỉnh sửa popup saves on its own button, Quality › Metadata Definition and the wizard save on each change */
  function editor(box, meta, onChange, o) {
    o = o || {};   /* o.headAdd: the "+ Thêm trường" button sits in the caller's header (call add()) */
    var fire = function (k) { if (onChange) onChange(k); };
    function draw(focus) {
      box.innerHTML = '<div class="table-scroll"><table class="table md-table md-ie"><caption class="sr-only">Metadata của Knowledge Base</caption><thead><tr><th scope="col">Tên trường</th><th scope="col">Key <span class="kf-info" data-ecp-tip tabindex="0" title="Hệ thống tự gợi ý khi nhập tên trường. Chữ thường không dấu, số, dấu gạch dưới.">ⓘ</span></th><th scope="col">Mô tả</th><th scope="col">Kiểu dữ liệu</th><th scope="col">Bắt buộc</th>' +
        '<th scope="col">Giá trị của KB <span class="kf-info" data-ecp-tip tabindex="0" title="Giá trị metadata của chính Knowledge Base. Tài liệu chưa có giá trị riêng cho trường này tự kế thừa giá trị của KB.">ⓘ</span></th><th scope="col"><span class="sr-only">Xóa</span></th></tr></thead><tbody>' +
        (meta.map(ieRow).join('') || '<tr><td colspan="7" class="sw-none muted text-sm">Chưa có trường metadata. Bấm "+ Thêm trường" để thêm dòng.</td></tr>') + '</tbody></table></div>' +
        '<div class="sw-tbar">' + (o.headAdd ? '' : '<button type="button" class="btn btn-secondary btn-sm" data-ie-add>+ Thêm trường</button>') +
        (meta.some(function (f) { return f.sys; }) ? '<span class="muted text-xs md-ielegend">' + LOCK + ' Trường mặc định bắt buộc của hệ thống</span>' : '') +
        '<span class="grow"></span><span class="muted text-sm" data-ie-count></span></div><p class="field-err" data-ie-err role="alert" hidden></p>';
      count();
      if (focus != null) { var n = box.querySelector('[data-ie="' + focus + '"] [data-ie-n]'); if (n) n.focus(); }
    }
    function count() { var c = box.querySelector('[data-ie-count]'); if (c) c.textContent = meta.length + ' trường · ' + meta.filter(function (f) { return f.req; }).length + ' bắt buộc'; }
    function vals(s) { return s.split(',').map(function (x) { return x.trim(); }).filter(Boolean).filter(function (x, i, a) { return a.indexOf(x) === i; }); }
    /* DOM → meta, one row */
    function readRow(tr) {
      var f = meta[+tr.getAttribute('data-ie')], w = tr.querySelector('[data-ie-kbv] [data-mi]'), v = tr.querySelector('[data-ie-v]');
      if (!f.sys) { f.n = tr.querySelector('[data-ie-n]').value.trim(); f.key = tr.querySelector('[data-ie-k]').value.trim(); f.req = tr.querySelector('[data-ie-r]').checked; }
      f.hint = tr.querySelector('[data-ie-h]').value.trim(); if (v) f.vals = vals(v.value); if (w) f.kbv = MI.read(w);
      return f;
    }
    function sync() { Array.prototype.forEach.call(box.querySelectorAll('[data-ie]'), readRow); }
    function redrawKbv(tr, f) { tr.querySelector('[data-ie-kbv]').innerHTML = control(f, f.kbv, 'md-ie' + tr.getAttribute('data-ie')); }
    box.addEventListener('input', function (e) {
      var tr = e.target.closest('[data-ie]'); if (!tr) return;
      var f = meta[+tr.getAttribute('data-ie')], old = f.n;
      if (e.target.hasAttribute('data-ie-n')) { var k = tr.querySelector('[data-ie-k]'); if (!k.value || k.value === slug(old)) k.value = slug(e.target.value); }
      readRow(tr); clearErr(tr); fire('input');
    });
    box.addEventListener('change', function (e) {
      var t = e.target;
      var tr = t.closest('[data-ie]'); if (!tr) return;
      var f = readRow(tr);
      if (t.hasAttribute('data-ie-t')) { f.t = t.value; f.kbv = ''; f.multi = false; f.unit = ''; if (f.t !== 'enum') f.vals = []; var i = +tr.getAttribute('data-ie'); tr.outerHTML = ieRow(f, i); var ntr = box.querySelector('[data-ie="' + i + '"]'), vv = ntr.querySelector('[data-ie-v]'); (vv || ntr.querySelector('[data-ie-t]')).focus(); return fire('change'); }
      if (t.hasAttribute('data-ie-v')) { if (f.kbv && f.vals.indexOf(f.kbv) === -1) f.kbv = ''; redrawKbv(tr, f); }
      if (t.hasAttribute('data-ie-r')) count();
      fire('change');
    });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !box.contains(b)) return;
      if (b.hasAttribute('data-ie-add')) return add();
      if (b.hasAttribute('data-ie-del')) { sync(); if (meta[+b.getAttribute('data-ie-del')].sys) return; meta.splice(+b.getAttribute('data-ie-del'), 1); draw(); return fire('struct'); }
      /* boolean / multi-choice controls change without an input event */
      var tr = b.closest('[data-ie]'); if (tr) setTimeout(function () { readRow(tr); fire('change'); }, 0);
    });
    function clearErr(tr) { Array.prototype.forEach.call(tr.querySelectorAll('[aria-invalid]'), function (x) { x.removeAttribute('aria-invalid'); }); var e = box.querySelector('[data-ie-err]'); if (e) e.hidden = true; }
    /* drops rows left completely empty, then checks the rest; marks the first bad cell */
    function check() {
      sync();
      for (var j = meta.length - 1; j >= 0; j--) { var x = meta[j]; if (!x.n && !x.key && !x.hint && blankV(x.kbv) && !x.vals.length) meta.splice(j, 1); }
      draw();
      for (var i = 0; i < meta.length; i++) {
        var r = fieldErr(meta, meta[i], meta[i]); if (!r) continue;
        var tr = box.querySelector('[data-ie="' + i + '"]'), sel = { label: '[data-ie-n]', key: '[data-ie-k]', opts: '[data-ie-v]', kbv: '[data-ie-kbv] [data-mi-v]' }[r.field], el = tr && sel && tr.querySelector(sel);
        if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); }
        var m = 'Dòng ' + (i + 1) + (meta[i].n ? ' "' + meta[i].n + '"' : '') + ': ' + r.err, e = box.querySelector('[data-ie-err]'); e.textContent = m; e.hidden = false;
        return m;
      }
      return '';
    }
    /* marks the first invalid cell without redrawing (fields edited in place); rows still empty are skipped */
    function validate() {
      Array.prototype.forEach.call(box.querySelectorAll('[aria-invalid]'), function (x) { x.removeAttribute('aria-invalid'); });
      var e = box.querySelector('[data-ie-err]'); e.hidden = true;
      for (var i = 0; i < meta.length; i++) {
        var x = meta[i]; if (!x.n && !x.key && !x.hint && blankV(x.kbv)) continue;
        var r = fieldErr(meta, x, x); if (!r) continue;
        var tr = box.querySelector('[data-ie="' + i + '"]'), sel = { label: '[data-ie-n]', key: '[data-ie-k]', opts: '[data-ie-v]', kbv: '[data-ie-kbv] [data-mi-v]' }[r.field], el = tr && sel && tr.querySelector(sel);
        if (el) el.setAttribute('aria-invalid', 'true');
        e.textContent = 'Dòng ' + (i + 1) + (x.n ? ' "' + x.n + '"' : '') + ': ' + r.err; e.hidden = false; return e.textContent;
      }
      return '';
    }
    draw();
    function add() { sync(); meta.push(F('', 'string', false)); draw(meta.length - 1); fire('struct'); }
    return { check: check, sync: sync, validate: validate, add: add };
  }

  window.KBMD = { editor: editor, TYPES: TYPES, SUGGESTED: SUGGESTED, defaults: function () { return clone(DEFAULTS); }, slug: slug, norm: norm, key: key, read: read, state: state, blank: blank, write: write, pairs: pairs,
    cat: cat, blank_: blankV, value: value, source: source, missing: missing, suggestions: suggestions, suggest: suggest, fmt: fmt, control: control,
    metaErr: metaErr, esc: esc };
})();
