// STL2LEČO — hlášení chyb (klient) — POST na api/formular-api.php
(function () {
  const form = document.getElementById('hlaseni-form');
  if (!form) return;
  const status = document.getElementById('hlaseni-status');
  form.addEventListener('submit', async function (ev) {
    ev.preventDefault();
    if (status) status.textContent = 'Odesílám…';
    // timing guard: token/ts0 jsou v PHP vykreslené
    const fd = new FormData(form);
    const body = new URLSearchParams();
    for (const [k, v] of fd.entries()) body.append(k, v);
    const bInp = form.querySelector('input[name=build]');
    let buildVal = (bInp && bInp.value) ? bInp.value.trim() : '';
    if (!buildVal || buildVal.indexOf('__LECO_BUILD_') === 0) {
      const ft = ((document.querySelector('.build-info, .build-meta') || {}).textContent || '').trim();
      buildVal = (ft && ft.indexOf('__LECO_BUILD_') !== 0) ? ft : '';
    }
    if (buildVal) body.set('build', buildVal);
    // minimální čekání — server odmítá <4 s od načtení
    const elapsed = Date.now() - (window.__hlaseniLoadedAt || Date.now());
    if (elapsed < 4200) await new Promise((r) => setTimeout(r, 4200 - elapsed));
    try {
      const r = await fetch(form.action, { method: 'POST', body, headers: { 'Accept': 'application/json' } });
      const j = await r.json();
      if (j.status === 'ok') {
        if (status) status.textContent = '✓ Děkujeme! Hlášení č. ' + j.n + ' uloženo. (Přehled: chyby.php)';
        form.reset();
        if (window.__hlaseniToken) window.__hlaseniToken();
      } else {
        if (status) status.textContent = '✗ ' + (j.msg || 'odeslání selhalo') + ' — načti stránku znovu a zkus to znovu.';
      }
    } catch (e) {
      if (status) status.textContent = '✗ Síťová chyba — zkus to prosím znovu.';
    }
  });
  window.__hlaseniLoadedAt = Date.now();
})();
