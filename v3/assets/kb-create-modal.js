/* "Tạo Knowledge Base" modal, opened by every [data-ek-create] link on Knowledge Base (list + grid).
   Replaces the old step wizard for create (kb-create.html stays as the fallback page and for ?edit=).
   One form (kb-form.js), footer Hủy / Tạo KB. Tạo KB saves info, Owner (the signed-in user), Steward and metadata in one call
   (ECP_KB.create, mock of POST /knowledge-bases); on success it opens the new KB on its Overview tab, on error the modal stays
   open with what was typed and shows the error inside. An empty KB starts no processing job. */
(function () {
  var KB = window.ECP_KB;
  function open() {
    var d = document.createElement('dialog');
    d.className = 'q-dialog kf-dlg'; d.setAttribute('aria-labelledby', 'kf-t'); d.setAttribute('data-i18n-skip', '');
    d.innerHTML = '<div class="kf-head"><h2 id="kf-t">Tạo Knowledge Base</h2><button class="icon-btn" type="button" data-kf-close aria-label="Đóng"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
      '<div class="kf-body">' + KBF.html(null, 'create') + '</div>' +
      '<div class="qd-foot kf-foot"><button class="btn btn-secondary" type="button" data-kf-close>Hủy</button><button class="btn btn-primary" type="button" data-kf-ok>Tạo KB</button></div>';
    document.body.appendChild(d);
    var F = KBF.mount(d, null, 'create'), ok = d.querySelector('[data-kf-ok]'), busy = false;
    d.addEventListener('close', function () { d.remove(); });
    d.addEventListener('cancel', function (e) { if (busy) e.preventDefault(); });
    Array.prototype.forEach.call(d.querySelectorAll('[data-kf-close]'), function (b) { b.addEventListener('click', function () { if (!busy) d.close(); }); });
    ok.addEventListener('click', function () {
      if (busy || !F.check()) return;
      busy = true; ok.disabled = true; ok.textContent = 'Đang tạo…';
      setTimeout(function () {   /* mock network round trip */
        var r = KB.create(F.values());
        busy = false; ok.disabled = false; ok.textContent = 'Tạo KB';
        if (r.err) { F.error(r.err, r.field === 'name' ? 'name' : 'form'); if (r.field === 'name') d.querySelector('#kf-name').focus(); return; }
        /* v3: the metadata fields of the popup become the KB's Metadata Definition; General access as chosen */
        var v = F.values(), st = KBMD.blank(r.kb); st.meta = v.defs; KBMD.write(r.kb.id, st);
        if (window.ECP_Share && ECP_Share.setGeneral) ECP_Share.setGeneral(r.kb.id, v.general);
        location.href = 'kb-workspace.html?kb=' + encodeURIComponent(r.kb.id) + '&tab=overview&created=1';   /* v3: KB Overview with its Setup Checklist; the wizard stays optional */
      }, 400);
    });
    d.showModal();
    d.querySelector('#kf-name').focus();
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-ek-create]'); if (!a) return;
    e.preventDefault(); open();
  });
  /* sample data toggle on the empty state (v3) */
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-ek-sample]')) return;
    KB.setSample(true); location.href = 'ek-overview-grid.html';
  });
  /* ?create=1 opens the modal (deep link to the Create Knowledge Base popup) */
  document.addEventListener('DOMContentLoaded', function () {
    var u = new URLSearchParams(location.search); if (u.get('sample') === '1') { KB.setSample(true); location.replace('ek-overview-grid.html'); return; } if (u.get('create') !== '1') return;
    u.delete('create'); try { history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : '')); } catch (e) {}
    setTimeout(open, 0);
  });
  window.KBCreate = { open: open };
})();
