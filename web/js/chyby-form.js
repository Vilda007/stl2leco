// STL2LEČO — hlášení chyb (klient) — POST na api/formular-api.php
(function () {
  const form = document.getElementById('hlaseni-form');
  if (!form) return;
  const status = document.getElementById('hlaseni-status');

  // Předvyplnění „co“ identifikací Releasu, Buildu a použitého leco-core
  const coTa = form.querySelector('textarea[name=co]');
  let prefillDone = false;
  if (coTa) {
    coTa.addEventListener('focus', function () {
      if (prefillDone || coTa.value.trim()) return;
      prefillDone = true;
      const buildText = ((document.querySelector('.build-info, .build-meta') || {}).textContent || '').trim();
      const verLine = (buildText && buildText !== '__LECO_BUILD_INFO__')
        ? (buildText.replace(/\s*·\s*nasazeno\s+.*$/, '') + '\n')
        : '';
      if (verLine) {
        coTa.value = verLine + 'Chyba: ';
        if (typeof coTa.setSelectionRange === 'function') {
          const pos = coTa.value.length;
          try { coTa.setSelectionRange(pos, pos); } catch (e) {}
        }
      }
    });
  }

  form.addEventListener('submit', async function (ev) {
    ev.preventDefault();
    if (status) status.textContent = 'Odesílám…';
    // timing guard: token/ts0 jsou v PHP vykreslené
    const fd = new FormData(form);
    const body = new URLSearchParams();
    for (const [k, v] of fd.entries()) body.append(k, v);
    // minimální čekání — server odmítá <4 s od načtení
    const elapsed = Date.now() - (window.__hlaseniLoadedAt || Date.now());
    if (elapsed < 4200) await new Promise((r) => setTimeout(r, 4200 - elapsed));
    try {
      const r = await fetch(form.action, { method: 'POST', body, headers: { 'Accept': 'application/json' } });
      const j = await r.json();
      if (j.status === 'ok') {
        if (status) status.textContent = '✓ Děkujeme! Hlášení č. ' + j.n + ' uloženo. (Přehled: chyby.php)';
        form.reset();
        prefillDone = false;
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
