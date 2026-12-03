/* Knowledge Base form, shared by the "Tạo Knowledge Base" modal (kb-create-modal.js) and "Chỉnh sửa Knowledge Base" (kb-ws.js).
   One screen, no steps: Tên KB*, Knowledge Domain, Mô tả, Tags (typed in, free text), Owner (read-only), General access (Workspace by default),
   Metadata: the KB's Metadata Definition (kb-metadef.js: Tên trường, Key, Kiểu dữ liệu, Bắt buộc, Giá trị của KB), the same table as
   Quality › Metadata Definition, saved there when the KB is created. Data and saving: ECP_KB (kb-data.js); taxonomy: ECP_TAXONOMY.
   KBF.html(kb, mode) → markup; KBF.mount(root, kb, mode) → { values(), check(), error(msg, field) }. mode: 'create' | 'edit'. */
(function () {
  var KB = window.ECP_KB, esc = KB.esc;
  var ICO = {
    caret: '<svg class="ico kf-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    layers: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/></svg>',
    people: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21 20a6 6 0 0 0-3.5-5.5"/></svg>',
    meta: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></svg>',
    trash: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    lock: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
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
      '<div class="field"><label for="kf-desc">Mô tả</label><textarea id="kf-desc" class="textarea input" rows="3" maxlength="500" placeholder="Phạm vi tri thức, đối tượng sử dụng…">' + esc(kb ? kb.desc : '') + '</textarea></div>' +
      '<div class="field"><label for="kf-tags">Tags</label><div class="input kf-msel-box kf-tagbox" data-tagbox><span class="kf-chips" data-tag-chips></span>' +
        '<input id="kf-tags" class="kf-msel-q" autocomplete="off" maxlength="40" aria-describedby="kf-tags-h"></div><span class="field-hint" id="kf-tags-h">Gõ tag rồi nhấn Enter hoặc dấu phẩy để thêm.</span></div></div>' +
      '<section class="kf-sec"><h3>' + ICO.people + 'Người phụ trách</h3><div class="kf-grid">' +
        '<div class="field"><span class="kf-lbl">Owner</span><div class="kf-owner" aria-readonly="true">' + av(owner) + '<span class="chip chip-success">' + (create ? 'Người tạo KB' : 'Owner') + '</span></div>' +
          (create ? '' : '<span class="field-hint">Chuyển quyền sở hữu ở Overview › Owner.</span>') + '</div>' +
        '<div class="field"><span class="kf-lbl" id="kf-ga-l">Quyền truy cập chung</span>' + (create ? '<div class="kf-ga" role="radiogroup" aria-labelledby="kf-ga-l">' +
          [['workspace', 'Workspace', 'Mọi thành viên Workspace có toàn quyền truy cập Knowledge Base này, gồm tất cả tài liệu.'], ['restricted', 'Restricted', 'Chỉ Owner và những người được thêm trực tiếp qua nút Share mới truy cập được.']].map(function (g, i) {
            return '<button type="button" role="radio" class="kf-dom-opt kf-ga-opt" data-ga="' + g[0] + '" aria-checked="' + (i === 0) + '">' + (i ? ICO.lock : ICO.people) + '<span>' + g[1] + '</span><span class="kf-info" data-ecp-tip tabindex="0" title="' + g[2] + '" aria-label="' + g[2] + '">' + ICO.info + '</span></button>';
          }).join('') + '</div><span class="field-hint">Có thể đổi sau bằng nút Share.</span>'
          : '<div class="kf-owner" aria-readonly="true"><b>' + (window.ECP_Share && ECP_Share.kbAccess(kb.id).general === 'restricted' ? 'Restricted' : 'Workspace') + '</b></div><span class="field-hint">Đổi bằng nút Share ở trang Knowledge Base.</span>') + '</div></div></section>' +
      '<section class="kf-sec"><div class="kf-sechead"><div><h3>' + ICO.meta + 'Metadata</h3><p class="muted text-sm">Các trường metadata của KB: kiểu dữ liệu, bắt buộc với tài liệu và giá trị của KB (tài liệu tự kế thừa). KB mới có sẵn các trường mặc định: trường có biểu tượng khóa là bắt buộc, các trường còn lại có thể xóa. Bấm "+ Thêm trường" để thêm dòng mới. Lưu vào Quality › Metadata Definition khi ' + (create ? 'tạo' : 'lưu') + ' KB.</p></div></div>' +
        '<div data-md-box></div></section>' +
      '<p class="kf-alert" role="alert" data-kf-err="form" hidden></p>';
  }

  function mount(root, kb, mode) {
    var create = mode === 'create', owner = create ? KB.me() || 'nl' : (kb.owners || [])[0], n = 0;
    var tags = tagInput(root.querySelector('[data-tagbox]'), ((kb && kb.tags) || []).map(function (t) { return typeof t === 'string' ? t : t[1]; }));
    /* Metadata Definition: a working copy, saved by the caller (create: new KB state; edit: the KB's state) */
    var defs = kb ? JSON.parse(JSON.stringify(KBMD.state(kb).meta)) : KBMD.defaults(), ed = KBMD.editor(root.querySelector('[data-md-box]'), defs);
    var ga = 'workspace';
    root.addEventListener('click', function (e) {
      var o = e.target.closest('[data-ga]'); if (!o) return;
      ga = o.getAttribute('data-ga');
      Array.prototype.forEach.call(root.querySelectorAll('[data-ga]'), function (x) { x.setAttribute('aria-checked', String(x === o)); });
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

    function error(msg, field) {
      var el = root.querySelector('[data-kf-err="' + (field || 'form') + '"]'); if (!el) return; el.textContent = msg; el.hidden = !msg;
      if (field === 'name') root.querySelector('#kf-name').setAttribute('aria-invalid', String(!!msg));
    }
    function meta() { return KBMD.pairs(defs); }
    function check() {
      ['name', 'meta', 'form'].forEach(function (f) { error('', f); });
      var ok = true;
      if (!root.querySelector('#kf-name').value.trim()) { error('Nhập tên Knowledge Base.', 'name'); ok = false; }
      if (ed.check()) ok = false;   /* shown under the metadata table, on the row */
      if (!ok) { var f = root.querySelector('[aria-invalid="true"], [data-kf-err]:not([hidden])'); if (f && f.id === 'kf-name') f.focus(); }
      return ok;
    }
    return {
      check: check, error: error,
      values: function () {
        ed.sync();
        return { name: root.querySelector('#kf-name').value.trim(), desc: root.querySelector('#kf-desc').value.trim(), domain: dom, ontology: kb ? kb.ontology : 'kb',
          tags: tags.get(), meta: meta(), defs: defs, general: ga };
      }
    };
  }
  window.KBF = { html: html, mount: mount };
})();
