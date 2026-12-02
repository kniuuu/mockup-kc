/* Knowledge Base form, shared by the "Tạo Knowledge Base" modal (kb-create-modal.js) and "Chỉnh sửa Knowledge Base" (kb-ws.js).
   One screen, no steps: Tên KB*, Knowledge Domain, Mô tả, Tags (typed in, free text), Owner (read-only), General access (Workspace by default),
   Metadata của KB (editable Trường / Giá trị rows). Data and saving: ECP_KB (kb-data.js); taxonomy: ECP_TAXONOMY.
   KBF.html(kb, mode) → markup; KBF.mount(root, kb, mode) → { values(), check(), error(msg, field) }. mode: 'create' | 'edit'. */
(function () {
  var KB = window.ECP_KB, TAXO = window.ECP_TAXONOMY, esc = KB.esc;
  var ICO = {
    caret: '<svg class="ico kf-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    layers: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/></svg>',
    people: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21 20a6 6 0 0 0-3.5-5.5"/></svg>',
    meta: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></svg>',
    trash: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    info: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>'
  };
  function av(id) { var p = KB.person(id); return p ? '<span class="av" aria-hidden="true">' + esc(p.ini) + '</span><span class="kf-pname">' + esc(p.name) + '</span>' : esc(id); }

  /* ---------- free-text tags: type, Enter or "," adds a chip; × or Backspace removes; no duplicates ---------- */
  function tagInput(box, init) {
    var list = init.slice(), inp = box.querySelector('input'), chips = box.querySelector('[data-tag-chips]');
    function draw() {
      chips.innerHTML = list.map(function (t, i) { return '<span class="chip chip-pick" data-tag-i="' + i + '">' + esc(t) + '<button type="button" class="chip-x" aria-label="Bỏ tag ' + esc(t) + '">×</button></span>'; }).join('');
      inp.placeholder = list.length ? '' : 'VD: Vay tiêu dùng tín chấp';
    }
    function add() {
      inp.value.split(',').map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean).forEach(function (t) {
        if (!list.some(function (x) { return x.toLowerCase() === t.toLowerCase(); })) list.push(t);
      });
      inp.value = ''; draw();
    }
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); }
      else if (e.key === 'Backspace' && !inp.value && list.length) { list.pop(); draw(); }
    });
    inp.addEventListener('blur', add);
    box.addEventListener('click', function (e) {
      var x = e.target.closest('.chip-x');
      if (x) { list.splice(+x.closest('[data-tag-i]').getAttribute('data-tag-i'), 1); draw(); }
      inp.focus();
    });
    draw();
    return { get: function () { add(); return list.slice(); } };
  }


  /* ---------- metadata rows ---------- */
  var SUGGEST = null;
  function suggestions() { if (!SUGGEST) SUGGEST = TAXO.values().map(function (v) { return v.name; }).filter(function (v, i, a) { return a.indexOf(v) === i; }); return SUGGEST; }
  /* KB metadata keys come from Metadata Management (ECP_META, active fields); the value input follows the key's type (ECP_MI, meta-input.js).
     A key the KB already has but that is no longer offered (Ngừng dùng) stays selectable for this KB. */
  function valueInput(label, v, i) {
    var f = window.ECP_META.byLabel(label);
    if (f) return window.ECP_MI.control(f, v, 'kf-mv' + i);
    return '<input id="kf-mv' + i + '" class="input input-sm" data-mv value="' + esc(v) + '" list="kf-mvals" placeholder="Nhập giá trị" maxlength="120">';
  }
  function metaRow(r, i) {
    var keys = window.ECP_META.forKb().map(function (f) { return f.label; });
    if (r[0] && keys.indexOf(r[0]) < 0) keys.push(r[0]);
    /* v3: pick a catalog key or type a new one directly in the popup (a new key is created as a text field of this KB) */
    return '<tr data-mrow><td><label class="sr-only" for="kf-mk' + i + '">Trường</label><input id="kf-mk' + i + '" class="input input-sm" data-mk list="kf-mkeys" value="' + esc(r[0] || '') + '" placeholder="Chọn hoặc gõ tên trường" maxlength="60" autocomplete="off"></td>' +
      '<td><label class="sr-only" for="kf-mv' + i + '">Giá trị</label>' + valueInput(r[0], r[1], i) + '</td>' +
      '<td class="kf-mdel"><button class="icon-btn" type="button" data-mdel aria-label="Xóa dòng metadata' + (r[0] ? ' ' + esc(r[0]) : '') + '" title="Xóa">' + ICO.trash + '</button></td></tr>';
  }

  /* the preset's scope; on edit, a different preset warns that the KB graph is rebuilt */
  function ontHint(id, kb) {
    var p = KB.ONT_PRESETS.filter(function (x) { return x.id === id; })[0], d = p ? p.desc : '';
    return kb && kb.ontology !== id ? d + '. Lưu sẽ chạy lại enrichment cho toàn bộ KB theo preset mới; Knowledge Graph hiện tại được dựng lại.' : d;
  }
  function html(kb, mode) {
    var create = mode === 'create', owner = create ? KB.me() || 'nl' : (kb.owners || [])[0], d = KB.DOMAINS;
    var dom = create ? d[0] : d.filter(function (x) { return x.id === kb.domain; })[0] || d[0];
    return '<div class="kf-grid">' +
      (create ? '' : '<div class="field"><label for="kf-code">KB ID</label><input id="kf-code" class="input mono" readonly value="' + esc(kb.code) + '" aria-describedby="kf-code-h"><span class="field-hint" id="kf-code-h">Hệ thống tự sinh khi tạo KB, không sửa được.</span></div>') +
      '<div class="field"><label for="kf-name">Tên KB <span class="kf-req" aria-hidden="true">*</span></label><input id="kf-name" class="input" maxlength="120" required aria-required="true" value="' + esc(kb ? kb.name : '') + '" placeholder="VD: Tín dụng không TSBĐ kênh số"><span class="field-err" data-kf-err="name" hidden></span></div>' +
      '<div class="field"><span class="kf-lbl" id="kf-dom-l">Knowledge Domain <span class="kf-info" tabindex="0" title="Miền tri thức của KB. P1 chỉ hỗ trợ Enterprise Knowledge Graph." aria-label="Miền tri thức của KB. P1 chỉ hỗ trợ Enterprise Knowledge Graph.">' + ICO.info + '</span></span>' +
        (create ? '<div class="kf-dom" role="radiogroup" aria-labelledby="kf-dom-l">' + d.filter(function (x) { return !x.soon; }).map(function (x) {
          return '<button type="button" role="radio" class="kf-dom-opt' + (x.soon ? ' is-soon' : '') + '" data-dom="' + x.id + '" aria-checked="' + (x.id === dom.id) + '"' + (x.soon ? ' aria-disabled="true" title="Sắp có: chưa chọn được"' : '') + '>' + ICO.layers + '<span>' + esc(x.name) + '</span>' + (x.soon ? '<span class="chip chip-neutral">Sắp có</span>' : '') + '</button>';
        }).join('') + '</div>' : '<div class="kf-dom"><span class="kf-dom-opt is-ro">' + ICO.layers + '<span>' + esc(dom.name) + '</span></span></div><span class="field-hint">Knowledge Domain không đổi sau khi tạo.</span>') + '</div>' +
      /* ontology preset: the entity / relationship types the KB graph uses; changing it on edit re-runs enrichment for the whole KB */
      '<div class="field"><label class="kf-lbl" for="kf-ont">Ontology preset <span class="kf-info" tabindex="0" title="Loại entity và quan hệ mà Knowledge Graph của KB sử dụng. Quản lý preset ở Ontology Studio." aria-label="Loại entity và quan hệ mà Knowledge Graph của KB sử dụng.">' + ICO.info + '</span></label>' +
        '<select id="kf-ont" class="input" aria-describedby="kf-ont-h">' + KB.ONT_PRESETS.map(function (p) { return '<option value="' + p.id + '"' + (p.id === (create ? 'global' : kb.ontology) ? ' selected' : '') + '>' + esc(p.name + ' · v' + p.version) + '</option>'; }).join('') + '</select>' +
        '<span class="field-hint" id="kf-ont-h" data-kf-ont-h>' + esc(ontHint(create ? 'global' : kb.ontology, kb)) + '</span></div>' +
      '<div class="field"><label for="kf-desc">Mô tả</label><textarea id="kf-desc" class="textarea input" rows="3" maxlength="500" placeholder="Phạm vi tri thức, đối tượng sử dụng…">' + esc(kb ? kb.desc : '') + '</textarea></div>' +
      '<div class="field"><label for="kf-tags">Tags</label><div class="input kf-msel-box kf-tagbox" data-tagbox><span class="kf-chips" data-tag-chips></span>' +
        '<input id="kf-tags" class="kf-msel-q" autocomplete="off" maxlength="40" aria-describedby="kf-tags-h"></div><span class="field-hint" id="kf-tags-h">Gõ tag rồi nhấn Enter hoặc dấu phẩy để thêm.</span></div></div>' +
      '<section class="kf-sec"><h3>' + ICO.people + 'Người phụ trách</h3><div class="kf-grid">' +
        '<div class="field"><span class="kf-lbl">Owner</span><div class="kf-owner" aria-readonly="true">' + av(owner) + '<span class="chip chip-success">' + (create ? 'Người tạo KB' : 'Owner') + '</span></div>' +
          (create ? '' : '<span class="field-hint">Chuyển quyền sở hữu ở Overview › Owner.</span>') + '</div>' +
        '<div class="field"><span class="kf-lbl">Quyền truy cập chung</span><div class="kf-owner" aria-readonly="true"><b>' + (create ? 'Workspace' : (window.ECP_Share && ECP_Share.kbAccess(kb.id).general === 'restricted' ? 'Restricted' : 'Workspace')) + '</b></div><span class="field-hint">' + (create ? 'Mặc định: mọi thành viên Workspace có toàn quyền. Sau khi tạo, Owner đổi sang Restricted bằng nút Share.' : 'Đổi bằng nút Share ở trang Knowledge Base.') + '</span></div></div></section>' +
      '<section class="kf-sec"><div class="kf-sechead"><div><h3>' + ICO.meta + 'Metadata của KB</h3><p class="muted text-sm">Tài liệu kế thừa giá trị metadata từ KB và có thể bổ sung metadata riêng ở Sources. Chọn trường có sẵn hoặc gõ tên trường mới.</p></div><button class="btn btn-secondary btn-sm" type="button" data-madd>+ Thêm metadata</button></div>' +
        '<table class="table kf-meta"><caption class="sr-only">Metadata của KB</caption><thead><tr><th scope="col">Trường</th><th scope="col">Giá trị</th><th scope="col"><span class="sr-only">Xóa</span></th></tr></thead><tbody data-mrows></tbody></table>' +
        '<p class="muted text-sm kf-mempty" data-mempty>Chưa có metadata. Bấm "+ Thêm metadata" để thêm trường.</p><span class="field-err" data-kf-err="meta" hidden></span>' +
        '<datalist id="kf-mkeys">' + window.ECP_META.forKb().map(function (f) { return '<option value="' + esc(f.label) + '">'; }).join('') + '</datalist>' +
        '<datalist id="kf-mvals">' + suggestions().map(function (v) { return '<option value="' + esc(v) + '">'; }).join('') + '</datalist></section>' +
      '<p class="kf-alert" role="alert" data-kf-err="form" hidden></p>';
  }

  function mount(root, kb, mode) {
    var create = mode === 'create', owner = create ? KB.me() || 'nl' : (kb.owners || [])[0], n = 0;
    var tags = tagInput(root.querySelector('[data-tagbox]'), ((kb && kb.tags) || []).map(function (t) { return typeof t === 'string' ? t : t[1]; }));
    var body = root.querySelector('[data-mrows]');
    function syncEmpty() { var none = !body.children.length; root.querySelector('[data-mempty]').hidden = !none; root.querySelector('.kf-meta').hidden = none; }
    ((kb && kb.meta) || []).forEach(function (r) { body.insertAdjacentHTML('beforeend', metaRow(r, n++)); });
    syncEmpty();
    root.querySelector('[data-madd]').addEventListener('click', function () { body.insertAdjacentHTML('beforeend', metaRow(['', ''], n++)); syncEmpty(); body.lastElementChild.querySelector('[data-mk]').focus(); });
    body.addEventListener('change', function (e) {
      if (!e.target.matches('[data-mk]')) return;
      var td = e.target.closest('tr').children[1], i = e.target.id.slice(5);
      td.innerHTML = '<label class="sr-only" for="kf-mv' + i + '">Giá trị</label>' + valueInput(e.target.value, '', i);
    });
    body.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mdel]'); if (!b) return;
      var tr = b.closest('tr'), next = tr.nextElementSibling || tr.previousElementSibling; tr.remove(); syncEmpty();
      (next ? next.querySelector('[data-mk]') : root.querySelector('[data-madd]')).focus();
    });
    /* Knowledge Domain: "Sắp có" options cannot be chosen */
    var dom = 'ekg';
    root.addEventListener('click', function (e) {
      var o = e.target.closest('[data-dom]'); if (!o) return;
      if (o.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
      dom = o.getAttribute('data-dom');
      Array.prototype.forEach.call(root.querySelectorAll('[data-dom]'), function (x) { x.setAttribute('aria-checked', String(x === o)); });
    });
    root.querySelector('#kf-name').addEventListener('input', function () { error('', 'name'); });
    var ont = root.querySelector('#kf-ont');
    ont.addEventListener('change', function () { root.querySelector('[data-kf-ont-h]').textContent = ontHint(ont.value, kb); });

    function error(msg, field) {
      var el = root.querySelector('[data-kf-err="' + (field || 'form') + '"]'); el.textContent = msg; el.hidden = !msg;
      if (field === 'name') root.querySelector('#kf-name').setAttribute('aria-invalid', String(!!msg));
    }
    function meta() {
      return Array.prototype.map.call(body.querySelectorAll('[data-mrow]'), function (tr) {
        var w = tr.querySelector('[data-mi]'); return [tr.querySelector('[data-mk]').value.trim(), w ? window.ECP_MI.read(w) : tr.querySelector('[data-mv]').value.trim()];
      }).filter(function (r) { return r[0] || r[1]; });
    }
    function check() {
      ['name', 'meta', 'form'].forEach(function (f) { error('', f); });
      var ok = true, bad = false, m = meta(), seen = {};
      if (!root.querySelector('#kf-name').value.trim()) { error('Nhập tên Knowledge Base.', 'name'); ok = false; }
      /* a value of the wrong type is flagged on its own row (VD: "Vui lòng nhập số nguyên") */
      Array.prototype.forEach.call(body.querySelectorAll('[data-mi]'), function (w) {
        var f = window.ECP_META.byLabel(w.closest('tr').querySelector('[data-mk]').value), e = f ? window.ECP_MI.check(f, window.ECP_MI.read(w)) : '';
        window.ECP_MI.showErr(w, e); if (e) bad = true;
      });
      if (bad) { error('Sửa giá trị metadata không hợp lệ.', 'meta'); ok = false; }
      /* Có / Không may stay empty: that row is saved as Chưa gán */
      for (var i = 0; !bad && i < m.length; i++) {
        var bf = window.ECP_META.byLabel(m[i][0]);
        if (!m[i][0] || (!m[i][1] && !(bf && bf.type === 'boolean'))) { error('Mỗi dòng metadata cần đủ Trường và Giá trị (hoặc xóa dòng đó).', 'meta'); ok = false; break; }
        var k = m[i][0].toLowerCase(); if (seen[k]) { error('Trường "' + m[i][0] + '" bị trùng.', 'meta'); ok = false; break; } seen[k] = 1;
      }
      if (!ok) { var f = root.querySelector('[aria-invalid="true"], [data-kf-err]:not([hidden])'); if (f && f.id === 'kf-name') f.focus(); }
      return ok;
    }
    return {
      check: check, error: error,
      values: function () {
        return { name: root.querySelector('#kf-name').value.trim(), desc: root.querySelector('#kf-desc').value.trim(), domain: dom, ontology: ont.value,
          tags: tags.get(), meta: meta() };
      }
    };
  }
  window.KBF = { html: html, mount: mount };
})();
