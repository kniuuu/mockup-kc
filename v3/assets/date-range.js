/* Date-range filter: one field; its popover calendar takes two clicks (from, then to), then Áp dụng / Xóa.
   ECP_DateRange.mount(host, { now: Date, label: 'Ngày cập nhật', onChange: function (from, to) {} })
   from / to are 'YYYY-MM-DD' strings or '' (no filter). Returns { clear() }. Used by kb-workspace.html and ek-overview-*.html. */
(function () {
  var n = 0;
  var lang = function () { return document.documentElement.lang || 'vi'; };
  var ymd = function (y, m, d) { return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); };
  var dmy = function (v) { return new Intl.DateTimeFormat(lang(), { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(v + 'T00:00')); };

  function mount(host, o) {
    var id = 'dr-pop-' + (++n), now = o.now || new Date(), label = o.label || 'Ngày cập nhật';
    var today = ymd(now.getFullYear(), now.getMonth(), now.getDate());
    var cur = { from: '', to: '' }, dp = { y: now.getFullYear(), m: now.getMonth(), from: '', to: '' };
    host.classList.add('dr');
    host.innerHTML = '<button class="input dr-btn" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="' + id + '">' +
      '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg><span class="dr-lbl"></span></button>' +
      '<div id="' + id + '" class="popover dr-pop" role="dialog" aria-label="Chọn khoảng ' + label.toLowerCase() + '" hidden>' +
      '<div class="dr-head"><button class="icon-btn is-sm" type="button" data-dr-prev aria-label="Tháng trước">‹</button><b class="dr-month"></b><button class="icon-btn is-sm" type="button" data-dr-next aria-label="Tháng sau">›</button></div>' +
      '<div class="dr-grid"></div><p class="dr-hint"></p>' +
      '<div class="dr-foot"><button class="btn btn-sm btn-ghost" type="button" data-dr-clear>Xóa</button><button class="btn btn-sm btn-primary" type="button" data-dr-apply>Áp dụng</button></div></div>';
    var btn = host.querySelector('.dr-btn'), pop = host.querySelector('.dr-pop');

    function setLabel() {
      host.querySelector('.dr-lbl').textContent = cur.from ? dmy(cur.from) + ' – ' + dmy(cur.to) : label;
      btn.classList.toggle('is-set', !!cur.from);
    }
    function draw() {
      var first = new Date(dp.y, dp.m, 1), days = new Date(dp.y, dp.m + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
      pop.querySelector('.dr-month').textContent = new Intl.DateTimeFormat(lang(), { month: 'long', year: 'numeric' }).format(first);
      var h = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(function (d) { return '<span class="dr-dow">' + d + '</span>'; }).join('');
      for (var i = 0; i < lead; i++) h += '<span></span>';
      for (var d = 1; d <= days; d++) {
        var v = ymd(dp.y, dp.m, d), end = dp.to || dp.from;
        var cls = (v === dp.from || v === dp.to ? ' is-end' : '') + (dp.from && v > dp.from && v < end ? ' in-range' : '') + (v === today ? ' is-today' : '');
        h += '<button type="button" class="dr-day' + cls + '" data-day="' + v + '"' + (v > today ? ' disabled' : '') + '>' + d + '</button>';
      }
      pop.querySelector('.dr-grid').innerHTML = h;
      pop.querySelector('.dr-hint').textContent = !dp.from ? 'Chọn ngày bắt đầu' : !dp.to ? 'Chọn ngày kết thúc' : dmy(dp.from) + ' – ' + dmy(dp.to);
    }
    function close() { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    function set(from, to) { cur.from = from; cur.to = to; setLabel(); close(); o.onChange(from, to); }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!pop.hidden) { close(); return; }
      dp.from = cur.from; dp.to = cur.to;
      var base = cur.from ? new Date(cur.from + 'T00:00') : now; dp.y = base.getFullYear(); dp.m = base.getMonth();
      pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); draw();
    });
    pop.addEventListener('click', function (e) {
      e.stopPropagation();
      var day = e.target.closest('[data-day]');
      if (day) {
        var v = day.getAttribute('data-day');
        if (!dp.from || dp.to) { dp.from = v; dp.to = ''; } else if (v < dp.from) { dp.to = dp.from; dp.from = v; } else dp.to = v;
        draw(); return;
      }
      if (e.target.closest('[data-dr-prev]')) { if (--dp.m < 0) { dp.m = 11; dp.y--; } draw(); }
      if (e.target.closest('[data-dr-next]')) { if (++dp.m > 11) { dp.m = 0; dp.y++; } draw(); }
      if (e.target.closest('[data-dr-clear]')) set('', '');
      if (e.target.closest('[data-dr-apply]')) set(dp.from, dp.to || dp.from);
    });
    document.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    setLabel();
    return { clear: function () { cur.from = cur.to = ''; setLabel(); } };
  }
  /* true when an ISO date-time falls inside [from, to] (whole days); empty bounds match everything */
  function inRange(iso, from, to) {
    var t = new Date(iso);
    return (!from || t >= new Date(from + 'T00:00')) && (!to || t <= new Date(to + 'T23:59:59'));
  }
  window.ECP_DateRange = { mount: mount, inRange: inRange };
})();
