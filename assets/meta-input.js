/* Metadata value controls, shared by the KB form (kb-form.js), the document Metadata tab (kb-doc-meta.js), KB Overview and the
   review page metadata-types.html. One control per catalog type (ECP_META.TYPES); values are kept as strings in canonical form:
     string    as typed (leading zeros kept: "00125")
     integer   "5"                    decimal  "85.5" (typed with the locale separator: 85,5)
     date      "2026-12-15"           datetime "2026-12-01T09:00" (shown dd/mm/yyyy, dd/mm/yyyy hh:mm)
     boolean   "Có" | "Không" | ""   ("" = Chưa gán, which is not the same as Không)
     enum      one value; with multi, values joined by "; "
   control(f, v, id) → HTML (a [data-mi] wrapper); read(wrap) → canonical value; check(f, v) → error text or "";
   showErr(wrap, msg); fmt(f, v) → display HTML; text(f, v) → plain text. Behaviour (calendar, chips, inline checks) is delegated
   on document, so a control works wherever its HTML is inserted. */
(function () {
  var LANG = document.documentElement.lang || 'vi';
  var NUM = new Intl.NumberFormat(LANG, { maximumFractionDigits: 6 });
  var DEC = (NUM.formatToParts(1.5).filter(function (p) { return p.type === 'decimal'; })[0] || { value: '.' }).value;
  var DF = new Intl.DateTimeFormat(LANG, { day: '2-digit', month: '2-digit', year: 'numeric' });
  var TF = new Intl.DateTimeFormat(LANG, { hour: '2-digit', minute: '2-digit', hour12: false });
  var SEP = '; ';
  var CAL = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/></svg>';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function p2(n) { return ('0' + n).slice(-2); }

  /* ---------- canonical ⇄ display ---------- */
  function isoDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null; var d = new Date(+m[1], m[2] - 1, +m[3]); return d.getMonth() === m[2] - 1 ? d : null; }
  function isoDT(s) { var m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(s || ''); if (!m || +m[2] > 23 || +m[3] > 59) return null; var d = isoDate(m[1]); if (d) d.setHours(+m[2], +m[3]); return d; }
  function showDate(v) { var d = isoDate(v); return d ? DF.format(d) : v || ''; }
  function showDT(v) { var d = isoDT(v); return d ? DF.format(d) + ' ' + TF.format(d) : v || ''; }
  function showNum(v) { return v === '' || v == null || isNaN(v) ? v || '' : String(v).replace('.', DEC); }
  /* typed dd/mm/yyyy (and hh:mm) → canonical; anything else is returned as typed and fails check() */
  function parseDate(t) {
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t); if (!m) return t;
    var iso = m[3] + '-' + p2(m[2]) + '-' + p2(m[1]); return isoDate(iso) ? iso : t;
  }
  function parseDT(t) {
    var m = /^(\S+)\s+(\d{1,2}):(\d{2})$/.exec(t); if (!m) return t;
    var d = parseDate(m[1]), iso = d + 'T' + p2(m[2]) + ':' + m[3]; return isoDT(iso) ? iso : t;
  }
  function list(v) { return String(v || '').split(';').map(function (x) { return x.trim(); }).filter(Boolean); }

  /* ---------- controls ---------- */
  function unit(f, html) { return f.unit ? '<span class="mi-affix">' + html + '<span class="mi-unit">' + esc(f.unit) + '</span></span>' : html; }
  function control(f, v, id) {
    v = v == null ? '' : String(v);
    var t = f.type, a = ' id="' + id + '" class="input input-sm" data-mi-v', body;
    if (t === 'integer') body = unit(f, '<input' + a + ' type="text" inputmode="numeric" value="' + esc(v) + '" placeholder="VD: 5" autocomplete="off">');
    else if (t === 'decimal') body = unit(f, '<input' + a + ' type="text" inputmode="decimal" value="' + esc(showNum(v)) + '" placeholder="VD: 85' + DEC + '5" autocomplete="off">');
    else if (t === 'date' || t === 'datetime') {
      var dt = t === 'datetime';
      body = '<span class="mi-pick' + (dt ? ' is-dt' : '') + '"><input' + a + ' type="text" value="' + esc(dt ? showDT(v) : showDate(v)) + '" placeholder="' + (dt ? 'dd/mm/yyyy hh:mm' : 'dd/mm/yyyy') + '" autocomplete="off">' +
        '<button class="mi-cal" type="button" data-mi-cal aria-label="' + (dt ? 'Chọn ngày và giờ' : 'Chọn ngày') + '">' + CAL + '</button>' +
        '<input class="mi-native" type="' + (dt ? 'datetime-local' : 'date') + '" tabindex="-1" aria-hidden="true" value="' + esc(v) + '"></span>';
    } else if (t === 'boolean') {
      body = '<span class="mi-bool"><span class="mi-seg" role="radiogroup" aria-label="' + esc(f.label || 'Giá trị') + '">' + ['Có', 'Không'].map(function (o, i) {
        return '<label class="mi-segopt"><input type="radio" name="' + id + '" value="' + o + '"' + (i ? '' : ' id="' + id + '"') + (o === v ? ' checked' : '') + ' data-mi-b><span>' + o + '</span></label>';
      }).join('') + '</span><span class="muted text-sm" data-mi-none' + (v ? ' hidden' : '') + '>Chưa gán</span>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-mi-clear' + (v ? '' : ' hidden') + '>Bỏ chọn</button></span>';
    } else if (t === 'enum' && f.multi) {
      var sel = list(v);
      body = '<span class="mi-multi"><span class="mi-chips" data-mi-chips>' + sel.map(chip).join('') + '</span>' +
        '<select id="' + id + '" class="input input-sm mi-madd" data-mi-add aria-label="Thêm giá trị ' + esc(f.label || '') + '">' + addOpts(f, sel) + '</select></span>';
    } else if (t === 'enum') {
      body = '<select' + a + '><option value="">Chọn giá trị</option>' + (f.opts || []).concat(v && (f.opts || []).indexOf(v) < 0 ? [v] : []).map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
    } else body = '<input' + a + ' type="text" value="' + esc(v) + '" placeholder="Nhập văn bản" maxlength="120" autocomplete="off">';
    return '<div class="mi" data-mi="' + t + '"' + (f.multi ? ' data-mi-multi' : '') + ' data-mi-opts="' + esc(JSON.stringify(f.opts || [])) + '">' + body + '<span class="field-err mi-err" data-mi-err role="alert" hidden></span></div>';
  }
  function chip(o) { return '<span class="chip chip-pick" data-mi-chip="' + esc(o) + '">' + esc(o) + '<button type="button" class="chip-x" aria-label="Bỏ ' + esc(o) + '">×</button></span>'; }
  function addOpts(f, sel) {
    var left = (f.opts || []).filter(function (o) { return sel.indexOf(o) < 0; });
    return '<option value="">' + (left.length ? '+ Thêm giá trị' : 'Đã chọn hết') + '</option>' + left.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('');
  }
  function read(w) {
    var t = w.getAttribute('data-mi'), inp = w.querySelector('[data-mi-v]');
    if (t === 'boolean') { var c = w.querySelector('[data-mi-b]:checked'); return c ? c.value : ''; }
    if (t === 'enum' && w.hasAttribute('data-mi-multi')) return Array.prototype.map.call(w.querySelectorAll('[data-mi-chip]'), function (c) { return c.getAttribute('data-mi-chip'); }).join(SEP);
    var s = inp.value.trim();
    if (t === 'decimal') return s.replace(DEC, '.').replace(',', '.');
    if (t === 'date') return s && parseDate(s);
    if (t === 'datetime') return s && parseDT(s.replace(/\s+/g, ' '));
    return s;
  }
  function check(f, v) {
    if (v === '' || v == null) return '';
    if (f.type === 'integer' && !/^[+-]?\d+$/.test(v)) return 'Vui lòng nhập số nguyên';
    if (f.type === 'decimal' && !/^[+-]?\d+(\.\d+)?$/.test(v)) return 'Vui lòng nhập số';
    if (f.type === 'date' && !isoDate(v)) return 'Nhập ngày theo định dạng dd/mm/yyyy';
    if (f.type === 'datetime' && !isoDT(v)) return 'Nhập ngày giờ theo định dạng dd/mm/yyyy hh:mm';
    return '';
  }
  function showErr(w, msg) {
    var e = w.querySelector('[data-mi-err]'), inp = w.querySelector('[data-mi-v]');
    e.textContent = msg || ''; e.hidden = !msg; if (inp) inp.setAttribute('aria-invalid', String(!!msg));
  }
  function wrapType(w) { return { type: w.getAttribute('data-mi') }; }

  /* ---------- display ---------- */
  function text(f, v) {
    if (!f) return v == null ? '' : String(v);
    if (f.type === 'boolean' && !v) return 'Chưa gán';
    if (v === '' || v == null) return '';
    if (f.type === 'date') return showDate(v);
    if (f.type === 'datetime') return showDT(v);
    if (f.type === 'integer' || f.type === 'decimal') return (isNaN(v) ? v : NUM.format(+v)) + (f.unit ? ' ' + f.unit : '');
    if (f.type === 'enum' && f.multi) return list(v).join(', ');
    return String(v);
  }
  function fmt(f, v) {
    if (f && f.type === 'boolean' && !v) return '<span class="muted">Chưa gán</span>';
    if (v === '' || v == null) return '<span class="muted">—</span>';
    if (f && f.type === 'enum' && f.multi) return '<span class="mi-vchips">' + list(v).map(function (o) { return '<span class="chip chip-neutral">' + esc(o) + '</span>'; }).join('') + '</span>';
    return esc(text(f, v));
  }

  /* ---------- behaviour (delegated) ---------- */
  function W(el) { return el.closest && el.closest('[data-mi]'); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mi-cal]'), w;
    if (b) {
      var n = b.nextElementSibling; w = W(b);
      var cur = read(w); n.value = check(wrapType(w), cur) ? '' : cur;
      try { n.showPicker(); } catch (x) { n.focus(); n.click(); }
      return;
    }
    if ((b = e.target.closest('[data-mi-clear]'))) {
      w = W(b); Array.prototype.forEach.call(w.querySelectorAll('[data-mi-b]'), function (r) { r.checked = false; }); boolSync(w); w.querySelector('[data-mi-b]').focus(); return;
    }
    if ((b = e.target.closest('[data-mi-chip] .chip-x'))) {
      w = W(b); b.parentNode.remove(); multiSync(w); w.querySelector('[data-mi-add]').focus();
    }
  });
  document.addEventListener('change', function (e) {
    var t = e.target, w = W(t); if (!w) return;
    if (t.classList.contains('mi-native')) {
      var inp = w.querySelector('[data-mi-v]');
      inp.value = w.getAttribute('data-mi') === 'datetime' ? showDT(t.value) : showDate(t.value); showErr(w, ''); inp.focus(); return;
    }
    if (t.matches('[data-mi-b]')) return boolSync(w);
    if (t.matches('[data-mi-add]') && t.value) {
      w.querySelector('[data-mi-chips]').insertAdjacentHTML('beforeend', chip(t.value)); multiSync(w); t.focus(); return;
    }
    if (t.matches('[data-mi-v]')) showErr(w, check(wrapType(w), read(w)));
  });
  /* numbers are checked while typing, so "5.5" shows "Vui lòng nhập số nguyên" at once */
  document.addEventListener('input', function (e) {
    var w = W(e.target), t = w && w.getAttribute('data-mi');
    if (w && (t === 'integer' || t === 'decimal') && e.target.matches('[data-mi-v]')) showErr(w, check({ type: t }, read(w)));
  });
  function boolSync(w) { var on = !!w.querySelector('[data-mi-b]:checked'); w.querySelector('[data-mi-none]').hidden = on; w.querySelector('[data-mi-clear]').hidden = !on; }
  function multiSync(w) {
    var sel = read(w).split(SEP).filter(Boolean), s = w.querySelector('[data-mi-add]');
    s.innerHTML = addOpts({ opts: JSON.parse(w.getAttribute('data-mi-opts') || '[]') }, sel);
  }

  window.ECP_MI = { control: control, read: read, check: check, showErr: showErr, fmt: fmt, text: text,
    /* by catalog label (KB metadata is kept as [label, value]) */
    fmtLabel: function (label, v) { return fmt(window.ECP_META && ECP_META.byLabel(label), v); },
    textLabel: function (label, v) { return text(window.ECP_META && ECP_META.byLabel(label), v); } };
})();
