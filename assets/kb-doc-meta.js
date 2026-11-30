/* Document Detail · tab Metadata.
   Cards per group; each card has its own Sửa → Lưu / Hủy. "Lưu" writes straight into the document draft (vX.Y+1),
   so there is no separate unsaved state here. Empty optional fields are hidden in view mode.
   Custom fields must have a schema: this document only, or the KB's Custom Metadata Schema (registered on publish). */
(function () {
  var KD = window.KD, S = KD.S, DATA = KD.DATA, $ = KD.$, $$ = KD.$$, esc = KD.esc, same = KD.same;
  var MD = { edit: null, tag: false };
  var CT = { Text: 'Văn bản', Number: 'Số', Date: 'Ngày', Boolean: 'Có / Không', Dropdown: 'Danh sách chọn' };
  function grp(id) { return DATA.metaGroups.filter(function (g) { return g.id === id; })[0]; }
  function val(f) { if (f.k === '_updated') return KD.fmtDT(S.updated); if (f.k === '_updatedBy') return S.updatedBy; return S.W.meta[f.k]; }
  function empty(v) { return v == null || v === '' || (Array.isArray(v) && !v.length); }
  function fmt(f, v) {
    if (f.k === 'docStatus') return '<span class="chip ' + (v === 'Có hiệu lực' ? 'chip-success' : 'chip-neutral') + '">' + esc(v) + '</span>';
    if (f.type === 'date') return KD.fmtD(v);
    if (f.type === 'list') return v.map(function (x) { return '<span class="chip chip-neutral">' + esc(x) + '</span>'; }).join(' ');
    return esc(v);
  }
  function commit(msg) { KD.saveDocDraft(true); KD.toast(msg || 'Đã lưu vào bản nháp ' + KD.nextVer(S.docVer) + '.'); }

  function card(g) {
    var ed = MD.edit === g.id, P = S.P.meta, ch = g.fields.filter(function (f) { return !f.calc && !same(S.W.meta[f.k], P[f.k]); }).length, hidden = 0;
    var rows = g.fields.map(function (f) {
      var v = val(f), mod = !f.calc && !same(S.W.meta[f.k], P[f.k]), id = 'md-' + f.k, input;
      if (!ed || f.ro) {
        if (!ed && empty(v)) { hidden++; return ''; }
        return '<dt>' + f.l + '</dt><dd class="' + (f.wide ? 'is-wide ' : '') + (mod ? 'is-mod' : '') + '">' + (empty(v) ? '<span class="muted">—</span>' : fmt(f, v)) + (mod ? ' <span class="kd-modtag-s" title="Giá trị đang dùng: ' + esc(KD.metaVal(P[f.k])) + '">Draft</span>' : '') + (f.ro && ed ? ' <span class="muted text-sm">(hệ thống)</span>' : '') + '</dd>';
      }
      if (f.type === 'select') input = '<select id="' + id + '" class="input input-sm" data-mf="' + f.k + '">' + f.opts.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>';
      else if (f.type === 'textarea') input = '<textarea id="' + id + '" class="textarea input" rows="3" data-mf="' + f.k + '" placeholder="Chưa có">' + esc(v) + '</textarea>';
      else if (f.type === 'date') input = '<input id="' + id + '" type="date" class="input input-sm" data-mf="' + f.k + '" value="' + esc(v) + '">';
      else if (f.type === 'list') input = '<input id="' + id + '" class="input input-sm" data-mf="' + f.k + '" data-list value="' + esc((v || []).join(', ')) + '" placeholder="Cách nhau bởi dấu phẩy">';
      else input = '<input id="' + id + '" class="input input-sm" data-mf="' + f.k + '" value="' + esc(v) + '">';
      return '<dt><label for="' + id + '">' + f.l + '</label></dt><dd class="' + (f.wide ? 'is-wide' : '') + '">' + input + '</dd>';
    }).join('');
    return '<section class="card kd-mdcard' + (ed ? ' is-editing' : '') + '" data-md-card="' + g.id + '"><div class="kd-mdhead"><b>' + g.title + '</b>' + (ch ? '<span class="chip chip-warning">' + ch + ' thay đổi trong Draft</span>' : '') + (ed ? '<span class="chip chip-info">Đang chỉnh sửa</span>' : '') + '<span class="grow"></span>' +
      (ed ? '<button class="btn btn-ghost btn-sm" type="button" data-md-cancel>Hủy</button><button class="btn btn-primary btn-sm" type="button" data-md-save>Lưu</button>' : '<button class="btn btn-ghost btn-sm" type="button" data-md-edit="' + g.id + '">Sửa</button>') + '</div>' +
      '<dl class="kd-kv kd-mdkv">' + rows + '</dl>' + (hidden ? '<p class="muted text-sm kd-mdhid">' + hidden + ' trường chưa có giá trị được ẩn. Bấm Sửa để nhập.</p>' : '') + (ed ? '<p class="field-err" data-md-err hidden></p>' : '') + '</section>';
  }
  function tagsCard() {
    var t = S.W.meta.tags || [], P = S.P.meta.tags || [];
    return '<section class="card kd-mdcard"><div class="kd-mdhead"><b>Tags</b>' + (same(t, P) ? '' : '<span class="chip chip-warning">Thay đổi trong Draft</span>') + '</div><div class="kd-tags">' +
      t.map(function (x) { return '<span class="kd-tag' + (P.indexOf(x) === -1 ? ' is-new' : '') + '">' + esc(x) + '<button type="button" data-tag-del="' + esc(x) + '" aria-label="Xóa tag ' + esc(x) + '">×</button></span>'; }).join('') +
      (MD.tag ? '<span class="kd-tagin"><input class="input input-sm" data-tag-in placeholder="Tên tag, Enter để thêm" maxlength="40"></span>' : '<button class="btn btn-ghost btn-sm" type="button" data-tag-add>+ Thêm tag</button>') + '</div>' +
      (P.filter(function (x) { return t.indexOf(x) === -1; }).length ? '<p class="muted text-sm">Sẽ gỡ khi publish: ' + P.filter(function (x) { return t.indexOf(x) === -1; }).map(esc).join(', ') + '</p>' : '') + '</section>';
  }
  function versionsCard() {
    var dr = KD.hasDocDraft();
    var rows = (dr ? [{ v: KD.nextVer(S.docVer), st: 'Draft', at: S.draftAt, by: S.draftBy, snap: 'draft' }] : []).concat(S.docVersions.map(function (v, i) { return { v: v.v, st: i === 0 ? 'Đang dùng' : 'Published', at: v.at, by: v.by, snap: S.snap[v.v] ? v.v : null }; }));
    return '<section class="card kd-mdcard"><div class="kd-mdhead"><b>Phiên bản liên quan</b><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-md-hist>Xem lịch sử</button></div><ul class="kd-vlist">' +
      rows.map(function (r) { return '<li><span class="kd-vdot is-' + (r.st === 'Draft' ? 'draft' : r.st === 'Đang dùng' ? 'cur' : 'pub') + '"></span><b>' + r.v + '</b><span class="chip ' + (r.st === 'Draft' ? 'chip-warning' : r.st === 'Đang dùng' ? 'chip-success' : 'chip-neutral') + '">' + r.st + '</span><span class="muted text-sm grow">' + (r.at ? KD.fmtDT(r.at) : '') + '</span>' + (r.snap ? '<button class="kd-linkbtn" type="button" data-md-snap="' + r.snap + '">Xem</button>' : '') + '</li>'; }).join('') +
      '<li><span class="kd-vdot is-graph"></span><b>Graph ' + S.graphVer + '</b><span class="muted text-sm grow">sinh từ tài liệu ' + S.graphVersions[0].docV + '</span><button class="kd-linkbtn" type="button" data-md-graph>Mở</button></li></ul></section>';
  }
  function customCard() {
    var W = S.W.meta, P = S.P.meta, defs = S.kbSchema.filter(function (d) { return W.custom[d.k] !== undefined; }).concat(W._kbNew, W._docSchema);
    return '<section class="card kd-mdcard"><div class="kd-mdhead"><b>Trường tùy chỉnh</b><span class="grow"></span><button class="btn btn-ghost btn-sm" type="button" data-md-add>+ Thêm trường</button></div>' +
      (defs.length ? '<table class="table kd-mini"><thead><tr><th>Trường</th><th>Kiểu</th><th>Phạm vi</th><th>Giá trị</th><th></th></tr></thead><tbody>' + defs.map(function (d) {
        var isNew = KD.byId2(W._kbNew, d.k), isDoc = KD.byId2(W._docSchema, d.k), mod = !same(W.custom[d.k], P.custom[d.k]);
        return '<tr' + (mod ? ' class="is-mod"' : '') + '><td><b>' + esc(d.l) + '</b>' + (d.desc ? '<div class="muted text-sm">' + esc(d.desc) + '</div>' : '') + '</td><td class="nowrap">' + CT[d.type] + '</td><td>' + (isDoc ? 'Chỉ tài liệu này' : 'Toàn KB' + (isNew ? ' <span class="chip chip-warning">Đăng ký khi publish</span>' : '')) + '</td>' +
          '<td>' + customInput(d, W.custom[d.k]) + '</td><td class="right"><button class="btn btn-ghost btn-sm kd-danger" type="button" data-md-del="' + d.k + '">' + (isDoc || isNew ? 'Xóa' : 'Gỡ') + '</button></td></tr>';
      }).join('') + '</tbody></table>' : '<p class="muted">Chưa có trường tùy chỉnh.</p>') +
      '<p class="muted text-sm">Mọi trường phải có schema: riêng tài liệu này hoặc Custom Metadata Schema của KB (hiện có ' + S.kbSchema.length + ' trường).</p></section>';
  }
  function customInput(d, v) {
    var a = ' class="input input-sm kd-cin" data-cv="' + d.k + '"';
    if (d.type === 'Date') return '<input type="date"' + a + ' value="' + esc(v || '') + '">';
    if (d.type === 'Number') return '<input type="number"' + a + ' value="' + esc(v == null ? '' : v) + '">';
    if (d.type === 'Boolean') return '<label class="check"><input type="checkbox" data-cv="' + d.k + '"' + (v ? ' checked' : '') + '> Có</label>';
    if (d.type === 'Dropdown') return '<select' + a + '><option value="">—</option>' + d.opts.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
    return '<input' + a + ' value="' + esc(v || '') + '">';
  }
  function render() {
    var pane = $('[data-kd-pane="metadata"]');
    pane.innerHTML = '<div class="kd-mdgrid"><div class="kd-mdcol">' + card(grp('general')) + card(grp('business')) + card(grp('lifecycle')) + card(grp('access')) + customCard() + '</div>' +
      '<div class="kd-mdcol">' + card(grp('describe')) + tagsCard() + versionsCard() + '</div></div>';
    bind(pane);
    var ti = $('[data-tag-in]', pane); if (ti) ti.focus();
  }
  function bind(pane) {
    pane.onclick = function (e) {
      var b;
      if ((b = e.target.closest('[data-md-edit]'))) { if (MD.edit) return KD.toast('Lưu hoặc hủy nhóm đang sửa trước.'); edit(b.getAttribute('data-md-edit')); return; }
      if (e.target.closest('[data-md-cancel]')) { MD.edit = null; render(); return; }
      if (e.target.closest('[data-md-save]')) return saveGroup(pane);
      if (e.target.closest('[data-tag-add]')) { MD.tag = true; render(); return; }
      if ((b = e.target.closest('[data-tag-del]'))) { var x = b.getAttribute('data-tag-del'); S.W.meta.tags = S.W.meta.tags.filter(function (t) { return t !== x; }); commit('Đã gỡ tag "' + x + '" trong bản nháp ' + KD.nextVer(S.docVer) + '.'); return; }
      if ((b = e.target.closest('[data-md-snap]'))) return KD.snapDialog(b.getAttribute('data-md-snap'));
      if (e.target.closest('[data-md-hist]')) return KD.go('history');
      if (e.target.closest('[data-md-graph]')) return KD.go('graph');
      if (e.target.closest('[data-md-add]')) return addFieldDialog();
      if ((b = e.target.closest('[data-md-del]'))) return delField(b.getAttribute('data-md-del'));
    };
    var ti = $('[data-tag-in]', pane);
    if (ti) {
      ti.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { MD.tag = false; render(); return; }
        if (e.key !== 'Enter') return;
        var v = ti.value.trim(); MD.tag = false;
        if (!v) { render(); return; }
        if (S.W.meta.tags.some(function (t) { return t.toLowerCase() === v.toLowerCase(); })) { KD.toast('Tag "' + v + '" đã có.'); render(); return; }
        S.W.meta.tags = S.W.meta.tags.concat([v]); commit('Đã thêm tag "' + v + '" vào bản nháp ' + KD.nextVer(S.docVer) + '.');
      });
      ti.addEventListener('blur', function () { if (MD.tag) { MD.tag = false; setTimeout(render, 0); } });
    }
    $$('[data-cv]', pane).forEach(function (i) { i.addEventListener('change', function () {
      var k = i.getAttribute('data-cv'), d = KD.customDef(k, S.W.meta), v = i.type === 'checkbox' ? i.checked : i.value;
      if (d.type === 'Number' && v !== '' && isNaN(+v)) { KD.toast('Giá trị phải là số.'); return; }
      S.W.meta.custom[k] = d.type === 'Number' && v !== '' ? +v : v; commit('Đã lưu "' + d.l + '" vào bản nháp ' + KD.nextVer(S.docVer) + '.');
    }); });
  }
  function edit(id) { MD.edit = id; render(); var f = $('[data-md-card="' + id + '"] [data-mf]'); if (f) f.focus(); }
  function saveGroup(pane) {
    var vals = {}, err = '';
    $$('[data-mf]', pane).forEach(function (i) { var k = i.getAttribute('data-mf'); vals[k] = i.hasAttribute('data-list') ? i.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean) : i.value.trim(); });
    if (vals.name !== undefined && !vals.name) err = 'Tên tài liệu không được để trống.';
    var eff = vals.effective !== undefined ? vals.effective : S.W.meta.effective, exp = vals.expiry !== undefined ? vals.expiry : S.W.meta.expiry;
    if (eff && exp && exp < eff) err = 'Ngày hết hiệu lực phải sau ngày hiệu lực.';
    if (err) { var e = $('[data-md-err]', pane); e.textContent = err; e.hidden = false; return; }
    var changed = Object.keys(vals).some(function (k) { return !same(S.W.meta[k], vals[k]); });
    for (var k in vals) S.W.meta[k] = vals[k];
    MD.edit = null;
    if (changed) commit(); else render();
  }
  function delField(k) {
    var d = KD.customDef(k, S.W.meta), own = KD.byId2(S.W.meta._docSchema, k) || KD.byId2(S.W.meta._kbNew, k);
    KD.confirmDlg(own ? 'Xóa trường "' + d.l + '"?' : 'Gỡ "' + d.l + '" khỏi tài liệu?', own ? '<p>Trường và giá trị sẽ bị xóa khỏi bản nháp.</p>' : '<p>Chỉ gỡ giá trị khỏi tài liệu này. Trường vẫn nằm trong schema KB cho các tài liệu khác.</p>', own ? 'Xóa trường' : 'Gỡ', function () {
      delete S.W.meta.custom[k];
      S.W.meta._docSchema = S.W.meta._docSchema.filter(function (x) { return x.k !== k; });
      S.W.meta._kbNew = S.W.meta._kbNew.filter(function (x) { return x.k !== k; });
      commit('Đã gỡ "' + d.l + '" trong bản nháp ' + KD.nextVer(S.docVer) + '.');
    }, true);
  }
  function slug(s) { return KD.norm(s).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }
  function addFieldDialog() {
    var W = S.W.meta, reuse = S.kbSchema.filter(function (d) { return W.custom[d.k] === undefined; });
    var html = '<div class="segmented kd-seg" role="group"><button type="button" aria-pressed="true" data-mode="new">Tạo trường mới</button><button type="button" aria-pressed="false" data-mode="reuse"' + (reuse.length ? '' : ' disabled') + '>Dùng trường có sẵn của KB (' + reuse.length + ')</button></div>' +
      '<div data-m="reuse" hidden><div class="field"><label for="af-r">Trường trong schema KB</label><select id="af-r" class="input">' + reuse.map(function (d) { return '<option value="' + d.k + '">' + esc(d.l) + ' · ' + CT[d.type] + '</option>'; }).join('') + '</select></div></div>' +
      '<div data-m="new"><div class="field"><label for="af-n">Tên trường</label><input id="af-n" class="input" placeholder="VD: Mã quy trình nội bộ"></div>' +
      '<div class="field"><label for="af-t">Kiểu dữ liệu</label><select id="af-t" class="input">' + Object.keys(CT).map(function (k) { return '<option value="' + k + '">' + CT[k] + ' (' + k + ')</option>'; }).join('') + '</select></div>' +
      '<div class="field" data-opts hidden><label for="af-o">Các lựa chọn</label><input id="af-o" class="input" placeholder="Cách nhau bởi dấu phẩy"></div>' +
      '<div class="field"><label for="af-d">Mô tả</label><input id="af-d" class="input"></div>' +
      '<fieldset class="field kd-scope"><legend class="field-label">Phạm vi</legend><label class="check"><input type="radio" name="af-s" value="doc" checked> Chỉ tài liệu này <span class="muted text-sm">· không dùng được ở tài liệu khác</span></label><label class="check"><input type="radio" name="af-s" value="kb"> Toàn KB <span class="muted text-sm">· đăng ký vào Custom Metadata Schema của KB khi publish</span></label></fieldset></div>' +
      '<div class="field"><label>Giá trị cho tài liệu này</label><div data-val></div></div><p class="field-err" data-err hidden></p>';
    KD.dlg({ title: 'Thêm trường metadata', size: 'md', html: html, mount: function (d) {
      var mode = 'new';
      function valInput() {
        var t = mode === 'reuse' ? KD.customDef($('#af-r', d).value, W).type : $('#af-t', d).value;
        var opts = mode === 'reuse' ? (KD.customDef($('#af-r', d).value, W).opts || []) : $('#af-o', d).value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
        $('[data-opts]', d).hidden = mode === 'reuse' || t !== 'Dropdown';
        $('[data-val]', d).innerHTML = customInput({ k: '__new', type: t, opts: opts }, t === 'Boolean' ? false : '').replace('kd-cin', 'kd-cin is-full');
      }
      $$('[data-mode]', d).forEach(function (b) { b.addEventListener('click', function () { mode = b.getAttribute('data-mode'); $$('[data-mode]', d).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); $('[data-m="new"]', d).hidden = mode !== 'new'; $('[data-m="reuse"]', d).hidden = mode !== 'reuse'; valInput(); }); });
      ['#af-t', '#af-r', '#af-o'].forEach(function (s) { var e = $(s, d); if (e) e.addEventListener('change', valInput); });
      valInput(); d.__mode = function () { return mode; };
    }, actions: [{ l: 'Hủy' }, { l: 'Thêm vào bản nháp', cls: 'btn-primary', fn: function (d) {
      var err = $('[data-err]', d), mode = d.__mode(), vi = $('[data-cv="__new"]', d), v = vi.type === 'checkbox' ? vi.checked : vi.value.trim();
      function fail(m) { err.textContent = m; err.hidden = false; return false; }
      if (mode === 'reuse') {
        var k = $('#af-r', d).value, def = KD.customDef(k, W);
        if (def.type === 'Number' && v !== '' && isNaN(+v)) return fail('Giá trị phải là số.');
        W.custom[k] = def.type === 'Number' && v !== '' ? +v : v; commit('Đã thêm "' + def.l + '" vào bản nháp ' + KD.nextVer(S.docVer) + '.'); return;
      }
      var name = $('#af-n', d).value.trim(), type = $('#af-t', d).value, key = slug(name), scope = $('input[name="af-s"]:checked', d).value;
      if (!name) return fail('Nhập tên trường.');
      if (!key) return fail('Tên trường không hợp lệ.');
      if (KD.customDef(key, W) || KD.fieldDef(key)) return fail('Đã có trường "' + name + '" trong schema. Dùng trường có sẵn thay vì tạo mới.');
      var opts = $('#af-o', d).value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      if (type === 'Dropdown' && opts.length < 2) return fail('Danh sách chọn cần ít nhất 2 lựa chọn.');
      if (type === 'Number' && v !== '' && isNaN(+v)) return fail('Giá trị phải là số.');
      var nd = { k: key, l: name, type: type, desc: $('#af-d', d).value.trim(), scope: scope }; if (type === 'Dropdown') nd.opts = opts;
      (scope === 'kb' ? W._kbNew : W._docSchema).push(nd);
      W.custom[key] = type === 'Number' && v !== '' ? +v : v;
      commit('Đã thêm trường "' + name + '" (' + (scope === 'kb' ? 'toàn KB, đăng ký khi publish' : 'chỉ tài liệu này') + ') vào bản nháp.');
    } }] });
  }
  KD.meta = { edit: function (id) { if (!MD.edit) edit(id); } };
  KD.pane('metadata', render);
})();
