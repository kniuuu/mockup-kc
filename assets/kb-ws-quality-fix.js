/* KB workspace · Quality: the "Hiệu chỉnh" forms, one per issue group (P1).
   KBWS.qaFix(issue, groupName, done) opens the form for the issue's group; done(summary) is called only after the save succeeds,
   and only then does the Quality tab change the issue status.
   Mock only: ontology rules, entity candidates, attributes and scopes are fixtures below; saving is simulated (no API yet). */
(function () {
  /* approved ontology (read-only here): relationship → allowed source / target entity types */
  var ONT = { name: 'Tín dụng kênh số v3', rels: {
    'YÊU CẦU': { from: ['Sản phẩm tín dụng'], to: ['Tài sản bảo đảm', 'Hồ sơ'] },
    'ÁP DỤNG CHO': { from: ['Sản phẩm tín dụng', 'Văn bản'], to: ['Phân khúc KH'] },
    'PHÊ DUYỆT BỞI': { from: ['Sản phẩm tín dụng'], to: ['Cấp phê duyệt'] },
    'THỜI HẠN TỐI ĐA': { from: ['Sản phẩm tín dụng'], to: ['Chỉ tiêu tài chính'] },
    'QUY ĐỊNH BỞI': { from: ['Sản phẩm tín dụng'], to: ['Văn bản'] }
  } };
  var ENTS = [
    ['Khoản vay số', 'Sản phẩm tín dụng'], ['Khoản vay tại quầy', 'Sản phẩm tín dụng'], ['Vay tiêu dùng tín chấp', 'Sản phẩm tín dụng'],
    ['Tài sản bảo đảm', 'Tài sản bảo đảm'], ['Hồ sơ chứng minh thu nhập', 'Hồ sơ'], ['Khách hàng cá nhân', 'Phân khúc KH'],
    ['Giám đốc Trung tâm', 'Cấp phê duyệt'], ['Hội đồng tín dụng', 'Cấp phê duyệt'], ['Quyết định 1520/2024/QĐ-TGĐ', 'Văn bản'],
    ['Quy định cấp tín dụng kênh số', 'Văn bản'], ['36 tháng', 'Chỉ tiêu tài chính'], ['60 tháng', 'Chỉ tiêu tài chính']
  ];
  var ENT_TYPES = ['Sản phẩm tín dụng', 'Chỉ tiêu tài chính', 'Phân khúc KH', 'Cấp phê duyệt', 'Tài sản bảo đảm', 'Hồ sơ', 'Văn bản'];
  var EXTRA_DOCS = ['Quy định cấp tín dụng kênh số', 'Biểu lãi suất vay tiêu dùng kênh số', 'Quyết định sửa đổi 2025/QĐ-KCDS'];
  /* per-issue data the forms need */
  var DATA = {
    'ENT-045': { suggest: 'Lãi suất 1,8%/tháng' },
    'ENT-052': { suggest: 'Vay tiêu dùng tín chấp' },
    'ENT-031': { cands: [
      { name: 'Khoản vay số', type: 'Sản phẩm tín dụng', desc: 'Khoản vay đăng ký và giải ngân qua kênh số (MSB mBank)', score: 0.91 },
      { name: 'Khoản vay tại quầy', type: 'Sản phẩm tín dụng', desc: 'Khoản vay đăng ký tại chi nhánh', score: 0.62 },
      { name: 'Vay tiêu dùng tín chấp', type: 'Sản phẩm tín dụng', desc: 'Sản phẩm vay không tài sản bảo đảm', score: 0.48 }] },
    'ENT-011': { a: { name: 'Khách hàng cá nhân', alias: '', desc: 'Cá nhân có tài khoản thanh toán tại MSB', code: 'KHCN-01' },
      b: { name: 'KHCN', alias: 'Khách hàng cá nhân', desc: '', code: 'KHCN-01' },
      links: [['a', 'Vay tiêu dùng tín chấp — ÁP DỤNG CHO → Khách hàng cá nhân'], ['a', 'Khoản vay số — ÁP DỤNG CHO → Khách hàng cá nhân'], ['b', 'Quy định cấp tín dụng kênh số — ÁP DỤNG CHO → KHCN']] },
    'ENT-058': { a: { name: 'Hội đồng tín dụng', alias: '', desc: 'Cấp phê duyệt khoản vay vượt hạn mức', code: 'HDTD' },
      b: { name: 'Hội Đồng Tín Dụng', alias: '', desc: 'Hội đồng xét duyệt tín dụng', code: 'HDTD' },
      links: [['a', 'Khoản vay tại quầy — PHÊ DUYỆT BỞI → Hội đồng tín dụng'], ['b', 'Khoản vay số — PHÊ DUYỆT BỞI → Hội Đồng Tín Dụng']] },
    'REL-030': { st: [
      { v: '36 tháng', doc: 'Quy định cấp tín dụng kênh số', loc: 'Điều 5, trang 7', q: 'Thời hạn cho vay tối đa 36 tháng.', eff: '2025-03-01', scope: 'Khoản vay kênh số, mọi KHCN' },
      { v: '60 tháng', doc: 'Quyết định sửa đổi 2025/QĐ-KCDS', loc: 'Điều 1, trang 1', q: 'Sửa đổi thời hạn cho vay tối đa thành 60 tháng kể từ ngày 01/01/2026.', eff: '2026-01-01', scope: 'Khoản vay kênh số, mọi KHCN' }] }
  };
  var W, esc;
  function typeOf(n) { var e = ENTS.filter(function (x) { return x[0] === n; })[0]; return e ? e[1] : ''; }
  function entOpts(sel) { return ENTS.map(function (e) { return '<option value="' + esc(e[0]) + '"' + (e[0] === sel ? ' selected' : '') + '>' + esc(e[0]) + ' · ' + esc(e[1]) + '</option>'; }).join(''); }
  function relOpts(sel) { return Object.keys(ONT.rels).map(function (r) { return '<option' + (r === sel ? ' selected' : '') + '>' + r + '</option>'; }).join(''); }
  function rule(r) { var x = ONT.rels[r]; return x ? x.from.join(' / ') + ' — ' + r + ' → ' + x.to.join(' / ') : ''; }
  function ruleErr(from, r, to) {
    var x = ONT.rels[r]; if (!x) return 'Ontology ' + ONT.name + ' không có quan hệ "' + r + '".';
    if (from === to) return 'Hai đầu mút phải là hai thực thể khác nhau.';
    var bad = [];
    if (x.from.indexOf(typeOf(from)) === -1) bad.push('nguồn phải là ' + x.from.join(' / ') + ', "' + from + '" là ' + typeOf(from));
    if (x.to.indexOf(typeOf(to)) === -1) bad.push('đích phải là ' + x.to.join(' / ') + ', "' + to + '" là ' + typeOf(to));
    return bad.length ? 'Vi phạm quy tắc: ' + bad.join('; ') + '.' : '';
  }
  function evHtml(ev) { return ev.map(function (e) { return '<div class="qa-ev"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/></svg><div><div class="text-sm">' + esc(e.doc) + ' · ' + esc(e.loc) + '</div><q>' + esc(e.q) + '</q></div></div>'; }).join(''); }
  function relHtml(o) { return '<div class="qa-rel"><span class="qa-node">' + esc(o.from) + '</span><span class="qa-edge"><span>' + esc(o.type) + '</span></span><span class="qa-node">' + esc(o.to) + '</span></div>'; }
  function modes(list) { return '<div class="qf-modes" role="radiogroup" aria-label="Cách hiệu chỉnh">' + list.map(function (m, i) { return '<label><input type="radio" name="qm" value="' + m[0] + '"' + (i ? '' : ' checked') + '> ' + m[1] + '</label>'; }).join('') + '</div>'; }
  function sec(k, html, on) { return '<div data-sec="' + k + '"' + (on ? '' : ' hidden') + '>' + html + '</div>'; }
  function fld(id, lbl, input, hint) { return '<div class="field"><label for="' + id + '">' + lbl + '</label>' + input + (hint ? '<span class="field-hint">' + hint + '</span>' : '') + '</div>'; }
  function v(d, s) { var e = d.querySelector(s); return e ? e.value.trim() : ''; }
  function mode(d) { var m = d.querySelector('input[name="qm"]:checked'); return m ? m.value : ''; }
  function fmtD(iso) { return new Intl.DateTimeFormat(document.documentElement.lang || 'vi', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso)); }

  /* ---------- one builder per group: { body, label(d), save(d) → { err } | { msg }, mount?(d) } ---------- */
  var FORMS = {
    extraction: function (x) {
      var o = x.obj, s = DATA[x.id] || {};
      return {
        body: '<h4>Bằng chứng nguồn</h4>' + evHtml(x.ev) +
          '<h4>Kết quả trích xuất</h4><div class="qa-ent"><span class="qa-node">' + esc(o.name) + '</span><span class="muted text-sm">' + esc(o.type) + '</span></div>' +
          modes([['fix', 'Sửa giá trị sai'], ['add', 'Bổ sung phần bị bỏ sót']]) +
          sec('fix', fld('qf-val', 'Giá trị đúng theo nguồn', '<input id="qf-val" class="input" value="' + esc(s.suggest || o.name) + '">', s.suggest ? 'Gợi ý từ đoạn trích nguồn. Kiểm tra lại trước khi lưu.' : ''), true) +
          sec('add', '<div class="qf-kind"><label class="check"><input type="radio" name="qf-k" value="ent" checked> Thực thể</label><label class="check"><input type="radio" name="qf-k" value="rel"> Quan hệ</label></div>' +
            '<div data-k="ent">' + fld('qf-en', 'Tên thực thể', '<input id="qf-en" class="input" placeholder="VD: Lãi suất phạt chậm trả">') + fld('qf-et', 'Loại thực thể', '<select id="qf-et" class="input">' + ENT_TYPES.map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select>') + '</div>' +
            '<div data-k="rel" hidden>' + fld('qf-rf', 'Entity nguồn', '<select id="qf-rf" class="input">' + entOpts('Vay tiêu dùng tín chấp') + '</select>') + fld('qf-rr', 'Loại quan hệ', '<select id="qf-rr" class="input">' + relOpts('QUY ĐỊNH BỞI') + '</select>') + fld('qf-rt', 'Entity đích', '<select id="qf-rt" class="input">' + entOpts('Quy định cấp tín dụng kênh số') + '</select>') + '</div>'),
        mount: function (d) { d.addEventListener('change', function (e) { if (e.target.name === 'qf-k') { d.querySelector('[data-k="ent"]').hidden = e.target.value !== 'ent'; d.querySelector('[data-k="rel"]').hidden = e.target.value !== 'rel'; } }); },
        label: function (d) { return mode(d) === 'add' ? 'Bổ sung vào graph' : 'Lưu giá trị'; },
        save: function (d) {
          if (mode(d) === 'fix') { var nv = v(d, '#qf-val'); if (!nv) return { err: 'Nhập giá trị đúng.' }; if (nv === o.name) return { err: 'Giá trị chưa thay đổi so với kết quả trích xuất.' }; var old = o.name; o.name = nv; return { msg: 'Sửa "' + old + '" thành "' + nv + '"' }; }
          if (d.querySelector('input[name="qf-k"]:checked').value === 'ent') { var n = v(d, '#qf-en'); if (!n) return { err: 'Nhập tên thực thể bị bỏ sót.' }; return { msg: 'Bổ sung thực thể "' + n + '" (' + v(d, '#qf-et') + ')' }; }
          var f = v(d, '#qf-rf'), r = v(d, '#qf-rr'), t = v(d, '#qf-rt'), e = ruleErr(f, r, t); if (e) return { err: e };
          return { msg: 'Bổ sung quan hệ ' + f + ' — ' + r + ' → ' + t };
        }
      };
    },
    resolution: function (x) {
      var o = x.obj, c = DATA[x.id].cands;
      return {
        body: '<h4>Cụm từ trong tài liệu</h4>' + evHtml(x.ev) + '<p class="text-sm">Đang gán: <b>' + esc(o.name) + '</b> <span class="muted">· ' + esc(o.type) + '</span></p>' +
          '<h4>Chọn thực thể đúng cho lần gán này</h4><div class="qf-cands">' + c.map(function (k) {
            var cur = k.name === o.name;
            return '<label class="qf-cand' + (cur ? ' is-cur' : '') + '"><input type="radio" name="qf-c" value="' + esc(k.name) + '"' + (cur ? ' checked' : '') + '><span><b>' + esc(k.name) + '</b>' + (cur ? ' <span class="chip chip-neutral">Đang gán</span>' : '') + '<span class="muted text-sm">' + esc(k.type) + ' · ' + esc(k.desc) + '</span></span><span class="qf-score tnum" title="Độ tương đồng">' + Math.round(k.score * 100) + '%</span></label>';
          }).join('') + '</div><p class="muted text-sm">Chỉ đổi gán cho cụm từ này; các lần nhắc khác của "' + esc(o.name) + '" giữ nguyên.</p>',
        label: function () { return 'Gán lại thực thể'; },
        save: function (d) { var k = d.querySelector('input[name="qf-c"]:checked').value; if (k === o.name) return { err: 'Hãy chọn một thực thể khác với thực thể đang gán.' }; var old = o.name; o.name = k; return { msg: 'Gán lại "' + (o.mention || '') + '" từ ' + old + ' sang ' + k }; }
      };
    },
    wrongrel: function (x) {
      var o = x.obj, neg = !ONT.rels['KHÔNG YÊU CẦU'];
      return {
        body: '<h4>Quan hệ hiện tại</h4>' + relHtml(o) + '<h4>Bằng chứng</h4>' + evHtml(x.ev) +
          modes([['edit', 'Sửa quan hệ'], ['invalid', 'Đánh dấu không hợp lệ']]) +
          sec('edit', '<div class="qf-relrow">' + fld('qf-f', 'Entity nguồn', '<select id="qf-f" class="input">' + entOpts(o.from) + '</select>') +
            '<button type="button" class="btn btn-ghost btn-sm qf-swap" data-qf-swap title="Đảo chiều quan hệ" aria-label="Đảo chiều quan hệ">⇄</button>' +
            fld('qf-t', 'Entity đích', '<select id="qf-t" class="input">' + entOpts(o.to) + '</select>') + '</div>' + fld('qf-r', 'Loại quan hệ', '<select id="qf-r" class="input">' + relOpts(o.type) + '</select>') + '<p class="qf-check" data-qf-check></p>', true) +
          sec('invalid', (neg ? '<p class="qf-warn">Ontology ' + ONT.name + ' chưa có quan hệ thể hiện điều kiện phủ định (ví dụ "KHÔNG YÊU CẦU"), nên không thể sửa thành quan hệ đúng. Đánh dấu quan hệ này không hợp lệ để gỡ khỏi graph khi publish.</p>' : '') +
            fld('qf-why', 'Lý do', '<textarea id="qf-why" class="textarea input" rows="2">Tài liệu ghi khoản vay qua kênh số không yêu cầu tài sản bảo đảm.</textarea>')),
        mount: function (d) {
          function chk() { var e = ruleErr(v(d, '#qf-f'), v(d, '#qf-r'), v(d, '#qf-t')), p = d.querySelector('[data-qf-check]'); p.className = 'qf-check ' + (e ? 'is-err' : 'is-ok'); p.textContent = e || '✓ Hợp lệ theo ontology ' + ONT.name + '.'; }
          d.addEventListener('change', chk);
          d.querySelector('[data-qf-swap]').onclick = function () { var f = d.querySelector('#qf-f'), t = d.querySelector('#qf-t'), a = f.value; f.value = t.value; t.value = a; chk(); };
          chk();
        },
        label: function (d) { return mode(d) === 'invalid' ? 'Đánh dấu không hợp lệ' : 'Lưu quan hệ'; },
        save: function (d) {
          if (mode(d) === 'invalid') { if (!v(d, '#qf-why')) return { err: 'Ghi lý do đánh dấu không hợp lệ.' }; o.invalid = true; return { msg: 'Đánh dấu không hợp lệ: ' + o.from + ' — ' + o.type + ' → ' + o.to + '. Lý do: ' + v(d, '#qf-why') }; }
          var f = v(d, '#qf-f'), r = v(d, '#qf-r'), t = v(d, '#qf-t');
          if (f === o.from && r === o.type && t === o.to) return { err: 'Quan hệ chưa thay đổi. Sửa loại, chiều hoặc đầu mút, hoặc chọn "Đánh dấu không hợp lệ".' };
          var e = ruleErr(f, r, t); if (e) return { err: e };
          o.from = f; o.type = r; o.to = t; return { msg: f + ' — ' + r + ' → ' + t };
        }
      };
    },
    ontology: function (x) {
      var o = x.obj;
      return {
        body: '<h4>Quan hệ hiện tại</h4>' + relHtml(o) +
          '<h4>Quy tắc bị vi phạm</h4><div class="qf-rule"><b>' + esc(rule(o.type)) + '</b><span class="qf-check is-err">' + esc(ruleErr(o.from, o.type, o.to)) + '</span></div>' +
          '<h4>Sửa theo lựa chọn hợp lệ</h4>' + fld('qf-r', 'Loại quan hệ', '<select id="qf-r" class="input">' + relOpts(o.type) + '</select>', '<span data-qf-rule></span>') +
          '<div class="qf-relrow">' + fld('qf-f', 'Entity nguồn', '<select id="qf-f" class="input">' + entOpts(o.from) + '</select>') + fld('qf-t', 'Entity đích', '<select id="qf-t" class="input"></select>') + '</div>' +
          '<div class="qf-checkrow"><button type="button" class="btn btn-secondary btn-sm" data-qf-recheck>Kiểm tra lại quy tắc</button><p class="qf-check" data-qf-check></p></div>' +
          '<p class="muted text-sm">Quy tắc sai? <a class="link" href="kb-workspace.html?kb=' + W.kb.id + '&amp;tab=ontology" target="_blank" rel="noopener">Mở màn Ontology</a> để đề xuất sửa quy tắc (cần duyệt ở Thay đổi &amp; Phê duyệt).</p>',
        mount: function (d) {
          var t = d.querySelector('#qf-t'), ok = d.querySelector('[data-qf-ok]');
          function targets() { /* valid targets first for the chosen relationship */
            var r = ONT.rels[v(d, '#qf-r')], cur = t.value || o.to;
            var good = ENTS.filter(function (e) { return r.to.indexOf(e[1]) !== -1; }), rest = ENTS.filter(function (e) { return r.to.indexOf(e[1]) === -1; });
            t.innerHTML = '<optgroup label="Hợp lệ theo quy tắc">' + good.map(function (e) { return '<option value="' + esc(e[0]) + '">' + esc(e[0]) + ' · ' + esc(e[1]) + '</option>'; }).join('') + '</optgroup><optgroup label="Không hợp lệ">' + rest.map(function (e) { return '<option value="' + esc(e[0]) + '">' + esc(e[0]) + ' · ' + esc(e[1]) + '</option>'; }).join('') + '</optgroup>';
            t.value = cur; d.querySelector('[data-qf-rule]').textContent = 'Quy tắc: ' + rule(v(d, '#qf-r'));
          }
          function chk() { var e = ruleErr(v(d, '#qf-f'), v(d, '#qf-r'), v(d, '#qf-t')), p = d.querySelector('[data-qf-check]'); p.className = 'qf-check ' + (e ? 'is-err' : 'is-ok'); p.textContent = e || '✓ Đạt quy tắc ontology ' + ONT.name + '.'; ok.disabled = !!e; }
          d.addEventListener('change', function (e) { if (e.target.id === 'qf-r') targets(); chk(); });
          d.querySelector('[data-qf-recheck]').onclick = chk;
          targets(); chk();
        },
        label: function () { return 'Lưu quan hệ'; },
        save: function (d) { var f = v(d, '#qf-f'), r = v(d, '#qf-r'), t = v(d, '#qf-t'), e = ruleErr(f, r, t); if (e) return { err: e }; o.from = f; o.type = r; o.to = t; return { msg: f + ' — ' + r + ' → ' + t + ' (đạt quy tắc ontology)' }; }
      };
    },
    duplicate: function (x) {
      var s = DATA[x.id], A = s.a, B = s.b, keys = [['name', 'Tên'], ['alias', 'Tên gọi khác'], ['desc', 'Mô tả'], ['code', 'Mã']];
      var cnt = function (k) { return s.links.filter(function (l) { return l[0] === k; }).length; };
      return {
        body: modes([['merge', 'Gộp thành một thực thể'], ['separate', 'Đây là hai thực thể riêng']]) +
          sec('merge', '<table class="table qf-cmp"><thead><tr><th scope="col">Thuộc tính</th><th scope="col"><label class="check"><input type="radio" name="qf-keep" value="a" checked> Giữ A</label></th><th scope="col"><label class="check"><input type="radio" name="qf-keep" value="b"> Giữ B</label></th></tr></thead><tbody>' +
            keys.map(function (k) {
              var a = A[k[0]] || '', b = B[k[0]] || '', diff = a !== b && a && b;
              return '<tr' + (diff ? ' class="is-diff"' : '') + '><th scope="row">' + k[1] + (diff ? ' <span class="chip chip-warning">Khác nhau</span>' : '') + '</th>' +
                ['a', 'b'].map(function (w) { var val = w === 'a' ? a : b; return '<td>' + (diff ? '<label class="check"><input type="radio" name="qf-v-' + k[0] + '" value="' + w + '"' + (w === 'a' ? ' checked' : '') + '> ' + esc(val) + '</label>' : esc(val) || '<span class="muted">—</span>') + '</td>'; }).join('') + '</tr>';
            }).join('') + '<tr><th scope="row">Liên kết</th><td class="tnum">' + cnt('a') + '</td><td class="tnum">' + cnt('b') + '</td></tr></tbody></table>' +
            '<h4>Liên kết bị ảnh hưởng</h4><ul class="qf-links" data-qf-links></ul>', true) +
          sec('separate', fld('qf-sep', 'Lý do (giúp hệ thống không gợi ý gộp lại)', '<textarea id="qf-sep" class="textarea input" rows="2" placeholder="VD: KHCN trong văn bản này chỉ khách hàng cá nhân có tài khoản lương"></textarea>')),
        mount: function (d) {
          function prev() {
            var keep = d.querySelector('input[name="qf-keep"]:checked').value, kn = keep === 'a' ? A.name : B.name, gone = keep === 'a' ? 'b' : 'a';
            Array.prototype.forEach.call(d.querySelectorAll('input[name^="qf-v-"][value="' + keep + '"]'), function (r) { r.checked = true; });   /* differing attributes default to the kept record */
            d.querySelector('[data-qf-links]').innerHTML = s.links.map(function (l) { return '<li>' + (l[0] === gone ? '<span class="chip chip-info">Chuyển sang ' + esc(kn) + '</span> ' : '<span class="chip chip-neutral">Giữ nguyên</span> ') + esc(l[1]) + '</li>'; }).join('');
          }
          d.addEventListener('change', function (e) { if (e.target.name === 'qf-keep') prev(); }); prev();
        },
        label: function (d) { return mode(d) === 'separate' ? 'Xác nhận hai thực thể riêng' : 'Gộp thực thể'; },
        save: function (d) {
          if (mode(d) === 'separate') return { msg: 'Xác nhận "' + A.name + '" và "' + B.name + '" là hai thực thể riêng' + (v(d, '#qf-sep') ? '. Lý do: ' + v(d, '#qf-sep') : '') };
          var keep = d.querySelector('input[name="qf-keep"]:checked').value, K = keep === 'a' ? A : B, O = keep === 'a' ? B : A, moved = s.links.filter(function (l) { return l[0] !== keep; }).length;
          var kOrig = K.name, oOrig = O.name;
          keys.forEach(function (k) { var r = d.querySelector('input[name="qf-v-' + k[0] + '"]:checked'); if (r) K[k[0]] = (r.value === 'a' ? A : B)[k[0]]; });
          x.obj.names = [K.name];
          return { msg: 'Gộp "' + oOrig + '" vào "' + kOrig + '"' + (K.name !== kOrig ? ' (đổi tên thành "' + K.name + '")' : '') + ', chuyển ' + moved + ' liên kết' };
        }
      };
    },
    noevidence: function (x) {
      var docs = EXTRA_DOCS.concat(W.docs().map(function (d) { return d.name; }));
      return {
        body: '<h4>Đối tượng cần bằng chứng</h4><div class="qa-ent"><span class="qa-node">' + esc(x.obj.name) + '</span><span class="muted text-sm">' + esc(x.obj.type) + '</span></div>' +
          fld('qf-doc', 'Tài liệu', '<select id="qf-doc" class="input"><option value="">Chọn tài liệu trong KB…</option>' + docs.map(function (n) { return '<option>' + esc(n) + '</option>'; }).join('') + '</select>') +
          '<div class="qf-relrow">' + fld('qf-pg', 'Trang', '<input id="qf-pg" class="input" type="number" min="1" placeholder="VD: 5">') + fld('qf-cl', 'Điều / khoản', '<input id="qf-cl" class="input" placeholder="VD: Điều 3, khoản 2">') + '</div>' +
          fld('qf-q', 'Đoạn trích', '<textarea id="qf-q" class="textarea input" rows="3" placeholder="Dán nguyên văn đoạn trong tài liệu chứng minh đối tượng này"></textarea>') +
          '<p class="muted text-sm">Chưa tìm được bằng chứng? Bấm Hủy: vấn đề vẫn ở trạng thái mở.</p>',
        label: function () { return 'Gắn bằng chứng'; },
        save: function (d) {
          var doc = v(d, '#qf-doc'), q = v(d, '#qf-q'), loc = [v(d, '#qf-cl'), v(d, '#qf-pg') ? 'trang ' + v(d, '#qf-pg') : ''].filter(Boolean).join(', ');
          if (!doc || !loc || !q) return { err: 'Chọn tài liệu, nhập trang hoặc điều khoản và đoạn trích. Vấn đề vẫn mở cho đến khi gắn được bằng chứng.' };
          x.ev.push({ doc: doc, loc: loc, q: q }); return { msg: 'Gắn bằng chứng: ' + doc + ' · ' + loc };
        }
      };
    },
    conflict: function (x) {
      var s = DATA[x.id].st;
      return {
        body: '<div class="qf-conf">' + s.map(function (a, i) {
          return '<div class="qf-stmt"><span class="chip chip-neutral">Phát biểu ' + 'AB'[i] + '</span><b>' + esc(a.v) + '</b><q>' + esc(a.q) + '</q><dl class="qf-kv"><dt>Nguồn</dt><dd>' + esc(a.doc) + ' · ' + esc(a.loc) + '</dd><dt>Ngày hiệu lực</dt><dd>' + fmtD(a.eff) + '</dd><dt>Phạm vi</dt><dd>' + esc(a.scope) + '</dd></dl></div>';
        }).join('') + '</div>' +
          modes([['pick', 'Xác định quy định áp dụng'], ['scope', 'Cả hai đúng: bổ sung phạm vi']]) +
          sec('pick', '<div class="qf-kind">' + s.map(function (a, i) { return '<label class="check"><input type="radio" name="qf-p" value="' + i + '"' + (i === 1 ? ' checked' : '') + '> Áp dụng ' + 'AB'[i] + ': ' + esc(a.v) + '</label>'; }).join('') + '</div>' +
            fld('qf-why', 'Lý do', '<textarea id="qf-why" class="textarea input" rows="2">Quyết định sửa đổi có hiệu lực sau và thay thế quy định gốc.</textarea>'), true) +
          sec('scope', s.map(function (a, i) { return fld('qf-s' + i, 'Phạm vi áp dụng của ' + 'AB'[i] + ' (' + esc(a.v) + ')', '<input id="qf-s' + i + '" class="input" value="' + esc(a.scope) + '">'); }).join('') + '<p class="muted text-sm">Phạm vi hai phát biểu phải khác nhau để không còn mâu thuẫn.</p>'),
        label: function (d) { return mode(d) === 'scope' ? 'Lưu phạm vi' : 'Lưu quy định áp dụng'; },
        save: function (d) {
          if (mode(d) === 'pick') { var i = +d.querySelector('input[name="qf-p"]:checked').value; if (!v(d, '#qf-why')) return { err: 'Ghi lý do chọn quy định áp dụng.' }; x.obj.to = s[i].v; return { msg: 'Áp dụng ' + s[i].v + ' theo ' + s[i].doc + '. Lý do: ' + v(d, '#qf-why') }; }
          var a = v(d, '#qf-s0'), b = v(d, '#qf-s1'); if (!a || !b) return { err: 'Nhập phạm vi cho cả hai phát biểu.' }; if (a === b) return { err: 'Hai phạm vi đang giống nhau, nên vẫn mâu thuẫn. Hãy phân biệt phạm vi áp dụng.' };
          s[0].scope = a; s[1].scope = b; return { msg: s[0].v + ' cho ' + a + '; ' + s[1].v + ' cho ' + b };
        }
      };
    }
  };

  /* shared form frame: header, mode switching, error line, confirm label, simulated save */
  window.KBWS.qaFix = function (x, groupName, done) {
    W = window.KBWS; esc = W.esc;
    var F = FORMS[x.g](x), d = document.createElement('dialog');
    d.className = 'q-dialog qa-dlg'; d.setAttribute('aria-labelledby', 'qa-dt');
    d.innerHTML = '<h2 id="qa-dt">Hiệu chỉnh · <span class="mono">' + x.id + '</span></h2><p class="muted text-sm qf-sub">' + esc(groupName) + ' · ' + esc(x.t) + '</p>' +
      '<div class="qf-body">' + F.body + '</div><p class="field-err" data-qf-err role="alert" hidden></p>' +
      '<div class="qd-foot"><button class="btn btn-secondary" type="button" data-qf-cancel>Hủy</button><button class="btn btn-primary" type="button" data-qf-ok></button></div>';
    document.body.appendChild(d);
    var ok = d.querySelector('[data-qf-ok]'), err = d.querySelector('[data-qf-err]');
    function label() { ok.textContent = F.label(d); }
    d.addEventListener('change', function (e) {
      if (e.target.name === 'qm') { Array.prototype.forEach.call(d.querySelectorAll('[data-sec]'), function (s) { s.hidden = s.getAttribute('data-sec') !== e.target.value; }); err.hidden = true; }
      label();
    });
    if (F.mount) F.mount(d);
    label(); d.showModal();
    var saving = false;
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('cancel', function (e) { if (saving) e.preventDefault(); });
    d.querySelector('[data-qf-cancel]').onclick = function () { if (!saving) d.close(); };
    ok.onclick = function () {
      err.hidden = true;
      var r = F.save(d);
      if (r.err) { err.textContent = r.err; err.hidden = false; return; }
      saving = true; ok.disabled = true; ok.textContent = 'Đang lưu…';
      setTimeout(function () { d.close(); done(r.msg); }, 500);   /* mock save; the issue status changes only after this succeeds */
    };
  };
})();
