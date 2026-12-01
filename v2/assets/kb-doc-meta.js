/* Document Detail · tab Metadata.
   One flat list of the document's metadata (no groups). Each field is edited in place (Sửa → Lưu / Hủy) and saved straight
   into the document draft (vX.Y+1), so there is no separate unsaved state here. Fields without a value are not listed;
   "+ Thêm metadata" picks one from the Metadata Management catalog (standard fields + the KB's Custom Metadata Schema).
   KB metadata (ECP_KB kb.meta, set in Tạo / Chỉnh sửa Knowledge Base) is inherited: a KB field the document has no value for is listed
   with "Kế thừa từ KB" and follows the KB when it changes; a document value for the same field (same label) wins over the KB value.
   Every Metadata Management field is inherited; a document value of its own wins.
   Catalog fields (f.cat) are entered and shown with the shared per-type controls (ECP_MI, meta-input.js). */
(function () {
  var KD = window.KD, S = KD.S, DATA = KD.DATA, $ = KD.$, $$ = KD.$$, esc = KD.esc, same = KD.same;
  var MD = { edit: null };
  var CT = { Text: 'text', Number: 'number', Date: 'date', Boolean: 'bool', Dropdown: 'select' };
  var REQ = ['name', 'docType', 'docStatus'];

  /* every metadata field of the document, standard and custom, as one list: { k, l, type, opts, ro, custom } */
  function fields() {
    var W = S.W.meta, std = [];
    DATA.metaGroups.forEach(function (g) { g.fields.forEach(function (f) { std.push({ k: f.k, l: f.l, type: f.type || 'text', opts: f.opts, ro: f.ro, calc: f.calc }); }); });
    std.splice(std.map(function (f) { return f.k; }).indexOf('desc') + 1, 0, { k: 'tags', l: 'Tags', type: 'list' });
    var cus = S.kbSchema.concat(W._kbNew, W._docSchema).map(function (d) { return { k: d.k, l: d.l, type: d.cat ? 'cat' : CT[d.type], cat: d.cat, opts: d.opts, custom: true, desc: d.desc, off: d.off }; });
    return std.concat(cus);
  }
  function get(f, M) { M = M || S.W.meta; if (f.k === '_updated') return KD.fmtDT(S.updated); if (f.k === '_updatedBy') return S.updatedBy; return f.custom ? M.custom[f.k] : M[f.k]; }
  function empty(v) { return v == null || v === '' || (Array.isArray(v) && !v.length); }
  function present(f) { return f.custom ? S.W.meta.custom[f.k] !== undefined : !empty(get(f)); }
  function fmt(f, v) {
    if (f.k === 'docStatus') return '<span class="chip ' + (v === 'Có hiệu lực' ? 'chip-success' : 'chip-neutral') + '">' + esc(v) + '</span>';
    if (f.cat) return ECP_MI.fmt(f.cat, v);
    if (empty(v) && f.type !== 'bool') return '<span class="muted">—</span>';
    if (f.type === 'date') return KD.fmtD(v);
    if (f.type === 'bool') return v ? 'Có' : 'Không';
    if (f.type === 'list') return v.map(function (x) { return '<span class="chip chip-neutral">' + esc(x) + '</span>'; }).join(' ');
    return esc(v);
  }
  function input(f, v, id) {
    var a = ' id="' + id + '" class="input input-sm" data-mf';
    if (f.cat) return '<div data-mf>' + ECP_MI.control(f.cat, v, id) + '</div>';
    if (f.type === 'select') return '<select' + a + '>' + (REQ.indexOf(f.k) === -1 ? '<option value="">—</option>' : '') + f.opts.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
    if (f.type === 'textarea') return '<textarea' + a.replace('input input-sm', 'textarea input') + ' rows="3">' + esc(v || '') + '</textarea>';
    if (f.type === 'date') return '<input type="date"' + a + ' value="' + esc(v || '') + '">';
    if (f.type === 'number') return '<input type="number"' + a + ' value="' + esc(v == null ? '' : v) + '">';
    if (f.type === 'bool') return '<label class="check"><input type="checkbox" id="' + id + '" data-mf' + (v ? ' checked' : '') + '> Có</label>';
    if (f.type === 'list') return '<input' + a + ' value="' + esc((v || []).join(', ')) + '" placeholder="Cách nhau bởi dấu phẩy">';
    return '<input' + a + ' value="' + esc(v || '') + '">';
  }
  function read(f, el) {
    if (f.cat) return ECP_MI.read(el.querySelector('[data-mi]'));
    if (f.type === 'bool') return el.checked;
    if (f.type === 'list') return el.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    if (f.type === 'number') return el.value.trim() === '' ? '' : +el.value;
    return el.value.trim();
  }
  function commit(msg) { KD.saveDocDraft(true); KD.toast(msg || 'Đã lưu vào bản nháp ' + KD.nextVer(S.docVer) + '.'); }

  function row(f) {
    var v = get(f), ed = MD.edit === f.k, mod = !f.calc && !same(get(f, S.W.meta), get(f, S.P.meta)), id = 'md-' + f.k;
    var acts = f.ro ? '<span class="muted text-sm" title="Do hệ thống quản lý">Hệ thống</span>'
      : ed ? '<button class="btn btn-ghost btn-sm" type="button" data-md-cancel>Hủy</button><button class="btn btn-primary btn-sm" type="button" data-md-save>Lưu</button>'
      : '<button class="btn btn-ghost btn-sm" type="button" data-md-edit="' + f.k + '">Sửa</button>' + (REQ.indexOf(f.k) === -1 ? '<button class="btn btn-ghost btn-sm kd-danger" type="button" data-md-del="' + f.k + '" aria-label="Gỡ ' + esc(f.l) + '">Gỡ</button>' : '');
    return '<div class="kd-mrow' + (ed ? ' is-editing' : '') + (mod ? ' is-mod' : '') + '" data-md-row="' + f.k + '">' +
      '<div class="kd-mlbl">' + (ed ? '<label for="' + id + '">' + esc(f.l) + '</label>' : esc(f.l)) + (f.custom ? ' <span class="kd-mtag" title="' + esc(f.desc || 'Trường tùy chỉnh') + '">Tùy chỉnh</span>' : '') + '</div>' +
      '<div class="kd-mval">' + (ed ? input(f, v, id) + '<p class="field-err" data-md-err hidden></p>' : fmt(f, v) + (mod ? ' <span class="kd-modtag-s" title="Giá trị đang dùng: ' + esc(KD.metaVal(get(f, S.P.meta)) || '—') + '">Draft</span>' : '')) + '</div>' +
      '<div class="kd-macts">' + acts + '</div></div>';
  }
  function kbMeta() { var kb = window.ECP_KB && ECP_KB.get(DATA.doc.kb); return (kb && kb.meta) || []; }
  function low(x) { return String(x).trim().toLowerCase(); }
  function inhRow(r) {
    return '<div class="kd-mrow is-inh" data-md-inh="' + esc(r[0]) + '"><div class="kd-mlbl">' + esc(r[0]) + ' <span class="kd-mtag kd-inh" title="Giá trị lấy từ metadata của Knowledge Base">Kế thừa từ KB</span></div>' +
      '<div class="kd-mval">' + ECP_MI.fmtLabel(r[0], r[1]) + '</div><div class="kd-macts"><a class="btn btn-ghost btn-sm" href="kb-workspace.html?kb=' + encodeURIComponent(DATA.doc.kb) + '&amp;tab=overview" title="Metadata kế thừa được sửa ở Knowledge Base">Sửa ở KB</a></div></div>';
  }
  function render() {
    var pane = $('[data-kd-pane="metadata"]'), list = fields().filter(present);
    list = list.filter(function (f) { return !f.ro; }).concat(list.filter(function (f) { return f.ro; }));   /* system-managed fields last */
    var own = list.map(function (f) { return low(f.l); }), kbm = kbMeta();
    /* inherited for any Metadata Management field */
    var inh = kbm.filter(function (r) { return own.indexOf(low(r[0])) === -1 && ECP_META.inherits(r[0]); });
    var KBV = {}; kbm.forEach(function (r) { KBV[low(r[0])] = ECP_MI.textLabel(r[0], r[1]); });
    var gone = fields().filter(function (f) { return !f.calc && !present(f) && !empty(get(f, S.P.meta)); });
    pane.innerHTML = '<section class="card kd-mdcard"><div class="kd-mdhead"><b>Metadata văn bản</b><span class="muted text-sm">' + (list.length + inh.length) + ' trường' + (inh.length ? ' · ' + inh.length + ' kế thừa từ KB' : '') + '</span><span class="grow"></span><button class="btn btn-secondary btn-sm" type="button" data-md-add>+ Thêm metadata</button></div>' +
      '<div class="kd-mlist">' + list.filter(function (f) { return !f.ro; }).map(function (f) { return ovr(row(f), f, KBV); }).join('') + inh.map(inhRow).join('') + list.filter(function (f) { return f.ro; }).map(row).join('') + '</div>' +
      (gone.length ? '<p class="muted text-sm kd-mdhid">Sẽ gỡ khi publish: ' + gone.map(function (f) { return esc(f.l); }).join(', ') + '</p>' : '') + '</section>';
    bind(pane);
    var i = $('[data-mf]', pane); if (i && i.tagName === 'DIV') i = i.querySelector('input:not(.mi-native), select'); if (i) i.focus();
  }
  /* the document's own value for a field the KB also sets: the document value is used, the KB value is shown on hover */
  function ovr(html, f, KBV) {
    var kv = KBV[low(f.l)]; if (kv === undefined) return html;
    return html.replace('</div><div class="kd-mval">', ' <span class="kd-mtag kd-own" title="Giá trị KB: ' + esc(kv) + '. Giá trị riêng của tài liệu được ưu tiên.">Riêng tài liệu</span></div><div class="kd-mval">');
  }
  function byKey(k) { return fields().filter(function (f) { return f.k === k; })[0]; }
  function bind(pane) {
    pane.onclick = function (e) {
      var b;
      if ((b = e.target.closest('[data-md-edit]'))) { if (MD.edit) return KD.toast('Lưu hoặc hủy trường đang sửa trước.'); MD.edit = b.getAttribute('data-md-edit'); render(); return; }
      if (e.target.closest('[data-md-cancel]')) { MD.edit = null; render(); return; }
      if (e.target.closest('[data-md-save]')) return save(pane);
      if (e.target.closest('[data-md-add]')) { if (MD.edit) return KD.toast('Lưu hoặc hủy trường đang sửa trước.'); return addDialog(); }
      if ((b = e.target.closest('[data-md-del]'))) return remove(byKey(b.getAttribute('data-md-del')));
    };
    pane.onkeydown = function (e) {
      if (!e.target.closest('[data-mf]')) return;
      if (e.key === 'Escape') { MD.edit = null; render(); }
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !e.target.classList.contains('mi-native')) { e.preventDefault(); save(pane); }
    };
  }
  function check(f, v) {
    if (REQ.indexOf(f.k) !== -1 && empty(v)) return '"' + f.l + '" không được để trống.';
    if (f.cat) return ECP_MI.check(f.cat, v);
    if (f.type === 'number' && v !== '' && isNaN(v)) return 'Giá trị phải là số.';
    var M = S.W.meta, eff = f.k === 'effective' ? v : M.effective, exp = f.k === 'expiry' ? v : M.expiry;
    if (eff && exp && exp < eff) return 'Ngày hết hiệu lực phải sau ngày hiệu lực.';
    return '';
  }
  function set(f, v) { if (f.custom) S.W.meta.custom[f.k] = v; else S.W.meta[f.k] = v; }
  function save(pane) {
    var f = byKey(MD.edit), v = read(f, $('[data-mf]', pane)), err = check(f, v);
    if (err && f.cat) { ECP_MI.showErr($('[data-mi]', pane), err); return; }
    if (err) { var e = $('[data-md-err]', pane); e.textContent = err; e.hidden = false; return; }
    var changed = !same(get(f), v);
    set(f, v); MD.edit = null;
    if (changed) commit('Đã lưu "' + f.l + '" vào bản nháp ' + KD.nextVer(S.docVer) + '.'); else render();
  }
  function remove(f) {
    var W = S.W.meta, own = f.custom && (KD.byId2(W._docSchema, f.k) || KD.byId2(W._kbNew, f.k));
    KD.confirmDlg('Gỡ "' + f.l + '" khỏi tài liệu?', own ? '<p>Trường chưa publish nên được xóa hẳn khỏi bản nháp.</p>' : '<p>Giá trị được gỡ trong bản nháp. Trường vẫn có trong Metadata Management và có thể thêm lại.</p>', 'Gỡ', function () {
      if (f.custom) {
        delete W.custom[f.k];
        W._docSchema = W._docSchema.filter(function (x) { return x.k !== f.k; });
        W._kbNew = W._kbNew.filter(function (x) { return x.k !== f.k; });
      } else W[f.k] = f.type === 'list' ? [] : '';
      commit('Đã gỡ "' + f.l + '" trong bản nháp ' + KD.nextVer(S.docVer) + '.');
    }, true);
  }
  /* pick a field from the Metadata Management catalog (fields this document does not have yet), then give it a value */
  function addDialog() {
    var avail = fields().filter(function (f) { return !f.ro && !f.off && !present(f); });
    var opt = function (f) { return '<option value="' + f.k + '">' + esc(f.l) + '</option>'; };
    var html = (avail.length ? '<div class="field"><label for="am-f">Trường metadata</label><select id="am-f" class="input">' + avail.filter(function (f) { return !f.custom; }).map(opt).join('') +
        (avail.some(function (f) { return f.custom; }) ? '<optgroup label="Metadata Management">' + avail.filter(function (f) { return f.custom; }).map(opt).join('') + '</optgroup>' : '') + '</select><span class="field-hint" data-am-desc></span></div>' +
        '<div class="field"><label for="md-__new">Giá trị</label><div data-am-val></div></div><p class="field-err" data-err hidden></p>'
      : '<p class="muted">Tài liệu đã có đủ các trường trong Metadata Management.</p>');
    KD.dlg({ title: 'Thêm metadata', size: 'md', html: html, mount: function (d) {
      var s = $('#am-f', d); if (!s) return;
      function upd() { var f = byKey(s.value); $('[data-am-val]', d).innerHTML = input(f, f.type === 'list' ? [] : '', 'md-__new'); $('[data-am-desc]', d).textContent = f.desc || ''; }
      s.addEventListener('change', upd); upd();
    }, actions: [{ l: 'Hủy' }].concat(avail.length ? [{ l: 'Thêm vào bản nháp', cls: 'btn-primary', fn: function (d) {
      var f = byKey($('#am-f', d).value), v = read(f, $('[data-mf]', d)), err = (empty(v) && f.type !== 'bool' && !(f.cat && f.cat.type === 'boolean') ? 'Nhập giá trị cho "' + f.l + '".' : '') || check(f, v);
      if (err && f.cat && !empty(v)) { ECP_MI.showErr($('[data-mi]', d), err); return false; }
      if (err) { var e = $('[data-err]', d); e.textContent = err; e.hidden = false; return false; }
      set(f, v); commit('Đã thêm "' + f.l + '" vào bản nháp ' + KD.nextVer(S.docVer) + '.');
    } }] : []) });
  }
  KD.pane('metadata', render);
})();
