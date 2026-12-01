/* Houle - fiche du spot : « hauteur d'eau » comme sur marée.info.
   Le port de marée le plus proche donne la plus basse et la plus haute mer possibles ; on règle la hauteur d'eau à partir de laquelle ça surfe et la hauteur max.
   Les curseurs remplissent les champs « Mètres d'eau min / max » et « Eau au niveau moyen » (= niveau moyen du port) du formulaire. */
(function () {
  const H = globalThis.Houle, A = H.app, U = H.util, TL = H.tidelevels;
  const $ = (q) => document.querySelector(q);
  const fm = (v) => TL.fmt(v);
  const num = (id) => { const e = document.getElementById(id), v = parseFloat(String(e && e.value || '').replace(',', '.')); return isFinite(v) ? v : null; };
  const round2 = (v) => Math.round(v * 20) / 20;   // pas de 5 cm

  function scaleHtml(p, lo, hi) {
    const span = p.phma - p.pbma || 1, pos = (v) => Math.max(0, Math.min(100, ((v - p.pbma) / span) * 100));
    const marks = [['basse mer, plus basse', p.pbma], ['basse mer de vive-eau', p.bmve], ['basse mer de morte-eau', p.bmme], ['niveau moyen', p.nm], ['haute mer de morte-eau', p.pmme], ['haute mer de vive-eau', p.pmve], ['haute mer, plus haute', p.phma]]
      .filter((m) => m[1] != null);
    return '<div class="tg-bar" aria-hidden="true"><span class="tg-sel" style="left:' + pos(lo) + '%;width:' + Math.max(1, pos(hi) - pos(lo)) + '%"></span>' +
      marks.map((m) => '<i style="left:' + pos(m[1]) + '%"></i>').join('') + '</div>' +
      '<table class="tg-tab"><tbody>' + marks.map((m) => '<tr><th scope="row">' + m[0] + '</th><td>' + fm(m[1]) + '</td></tr>').join('') + '</tbody></table>';
  }

  function render(keep) {
    const box = document.getElementById('tideGauge');
    if (!box) return;
    const c = U.parseCoords((document.getElementById('f_coords') || {}).value || '');
    if (!c) { box.innerHTML = '<p class="fine">Place d\'abord le spot : Houle trouvera le port de marée le plus proche.</p>'; return; }
    const p = TL.nearest(c.lat, c.lon);
    if (!p) { box.innerHTML = '<p class="fine">Aucun port de marée connu à moins de ' + TL.MAX_KM + ' km : saisis les mètres d\'eau à la main ci-dessous.</p>'; return; }
    const d = p.km < 1 ? 'moins de 1 km' : Math.round(p.km) + ' km';
    let lo = num('f_waterMin'), hi = num('f_waterMax');
    if (lo == null) lo = p.pbma; if (hi == null) hi = p.phma;
    lo = Math.max(p.pbma, Math.min(lo, p.phma)); hi = Math.max(lo, Math.min(hi, p.phma));
    const free = lo <= p.pbma && hi >= p.phma && num('f_waterMin') == null;
    box.innerHTML = '<p class="fine"><b>Port de ' + U.esc(p.name) + '</b>, à ' + d + '. Hauteurs d\'eau comme sur marée.info (au-dessus du zéro des cartes) : de ' + fm(p.pbma) + ' à ' + fm(p.phma) + '. Source : SHOM.</p>' +
      '<label class="fld">Ça surfe à partir de <b id="tg_minv">' + (free ? 'pas de limite' : fm(lo)) + '</b><input id="tg_min" type="range" min="' + p.pbma + '" max="' + p.phma + '" step="0.05" value="' + lo + '"></label>' +
      '<label class="fld">et jusqu\'à <b id="tg_maxv">' + (free ? 'pas de limite' : fm(hi)) + '</b><input id="tg_max" type="range" min="' + p.pbma + '" max="' + p.phma + '" step="0.05" value="' + hi + '"></label>' +
      '<div id="tg_scale">' + scaleHtml(p, lo, hi) + '</div>' +
      '<p class="fine"><button type="button" class="btn btn-small" data-act="tgClear">Pas de limite de hauteur d\'eau</button></p>';
    box.__port = p;
  }

  function apply() {
    const box = document.getElementById('tideGauge'), p = box && box.__port;
    if (!p) return;
    let lo = round2(parseFloat($('#tg_min').value)), hi = round2(parseFloat($('#tg_max').value));
    if (lo > hi) { const t = lo; lo = hi; hi = t; }
    const set = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
    set('f_waterMin', lo); set('f_waterMax', hi);
    if (num('f_waterRef') == null || box.__autoRef) { set('f_waterRef', p.nm); box.__autoRef = true; }
    $('#tg_minv').textContent = fm(lo); $('#tg_maxv').textContent = fm(hi);
    const sc = $('#tg_scale'); if (sc) sc.innerHTML = scaleHtml(p, lo, hi);
  }

  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (!t) return;
    if (t.id === 'tg_min' || t.id === 'tg_max') apply();
    else if (t.id === 'f_coords') { const box = document.getElementById('tideGauge'); if (box) render(); }
  });
  A.waterGauge = render;
  Object.assign(A.actions, {
    tgClear() {
      ['f_waterMin', 'f_waterMax', 'f_waterRef'].forEach((id) => { const e = document.getElementById(id); if (e) e.value = ''; });
      render();
    },
  });
})();
