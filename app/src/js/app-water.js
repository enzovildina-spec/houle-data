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
    const chosen = H.ports.indexByName((document.getElementById('f_tidePort') || {}).value);
    const p = H.sessions.levelsPort(c.lat, c.lon, chosen);
    if (!p) { box.innerHTML = '<p class="fine">' + (chosen === '' ? 'Aucun port de marée connu à moins de ' + TL.MAX_KM + ' km' : 'Pas de niveaux SHOM pour le port choisi dans « Mes sources »') + ' : saisis les mètres d\'eau à la main ci-dessous.</p>'; return; }
    const d = p.km < 1 ? 'moins de 1 km' : Math.round(p.km) + ' km';
    let lo = num('f_waterMin'), hi = num('f_waterMax');
    if (lo == null) lo = p.pbma; if (hi == null) hi = p.phma;
    lo = Math.max(p.pbma, Math.min(lo, p.phma)); hi = Math.max(lo, Math.min(hi, p.phma));
    const free = lo <= p.pbma && hi >= p.phma && num('f_waterMin') == null;
    box.innerHTML = '<p class="fine"><b>Port de ' + U.esc(p.name) + '</b>, à ' + d + '. Hauteurs d\'eau comme sur marée.info (au-dessus du zéro des cartes) : de ' + fm(p.pbma) + ' à ' + fm(p.phma) + '. Source : SHOM.</p>' +
      '<label class="fld">Ça surfe à partir de <b id="tg_minv">' + (free ? 'pas de limite' : fm(lo)) + '</b><input id="tg_min" type="range" min="' + p.pbma + '" max="' + p.phma + '" step="0.05" value="' + lo + '"></label>' +
      '<label class="fld">et jusqu\'à <b id="tg_maxv">' + (free ? 'pas de limite' : fm(hi)) + '</b><input id="tg_max" type="range" min="' + p.pbma + '" max="' + p.phma + '" step="0.05" value="' + hi + '"></label>' +
      '<div id="tg_scale">' + scaleHtml(p, lo, hi) + '</div>' +
      '<p class="fine"><button type="button" class="btn btn-small" data-act="tgClear">Pas de limite de hauteur d\'eau</button></p>' +
      '<div id="tg_model"><p class="fine">Contrôle de la marée du modèle…</p></div>';
    box.__port = p;
    loadModel(c, p);
  }

  /* ---------- modèle mondial recalé sur le port : amplitude, coefficient, marées des jours à venir (à comparer avec marée.info) ---------- */
  const hm = (sec, off) => { const d = new Date((sec + off) * 1000); return String(d.getUTCHours()).padStart(2, '0') + 'h' + String(d.getUTCMinutes()).padStart(2, '0'); };
  const dayName = (sec, off) => U.fmtDay ? U.fmtDay(new Date((sec + off) * 1000).toISOString().slice(0, 10)) : new Date((sec + off) * 1000).toISOString().slice(0, 10);
  const setv = (id, v) => { const e = document.getElementById(id); if (e) e.value = v == null ? '' : v; };
  async function loadModel(c, p) {
    const box = document.getElementById('tideGauge'), tgt = () => document.getElementById('tg_model');
    try {
      const m = await TL.fetchModel(c.lat, c.lon);
      if (!tgt() || box.__port !== p) return;
      const cal = TL.calibK(TL.dailyRanges(m.t.map((s) => s + m.off), m.v), p);
      const k = cal ? cal.k : 1, scale = TL.coefScale(p, k);
      box.__k = k; box.__scale = scale; box.__model = m;
      setv('f_tideK', cal ? Math.round(k * 100) / 100 : '');
      setv('f_coefScale', scale == null ? '' : Math.round(scale * 1000) / 1000);
      // jours à venir
      const today = new Date(Date.now() + m.off * 1000).toISOString().slice(0, 10);
      const rg = TL.dailyRanges(m.t.map((s) => s + m.off), m.v).filter((x) => x.date >= today).slice(0, 4);
      const ex = H.cond && H.cond.tideExtremes ? H.cond.tideExtremes(m.t, m.v).filter((e) => new Date((e.t + m.off) * 1000).toISOString().slice(0, 10) >= today) : [];
      let h = '';
      if (cal) {
        const pc = Math.round((k - 1) * 100);
        h += '<p class="fine"><b>Contrôle du modèle :</b> marnage moyen du modèle ici ' + fm(cal.modelMean) + ', marnage moyen du port (SHOM) ' + fm(cal.portMean) + ' → amplitude du modèle corrigée de ' + (pc >= 0 ? '+' : '') + pc + ' %.' + (Math.abs(pc) > 30 ? ' <b>Écart important : fie-toi plutôt à marée.info pour ce spot.</b>' : '') + '</p>';
      } else h += '<p class="fine">Le modèle donne une marée trop faible ou absente ici : pas de correction possible, coefficient indisponible.</p>';
      if (rg.length && scale) {
        h += '<p class="fine"><b>Coefficient estimé :</b> ' + rg.map((x) => 'jour ' + x.date.slice(8) + ' : ' + Math.round(scale * x.range)).join(' · ') + ' <small>(95 = vive-eau moyenne ; en France c\'est le coefficient habituel)</small></p>';
      }
      const byDay = {};
      ex.forEach((e) => { const d = new Date((e.t + m.off) * 1000).toISOString().slice(0, 10); (byDay[d] = byDay[d] || []).push(e); });
      const days = Object.keys(byDay).sort().slice(0, 3);
      if (days.length) h += '<details class="cal"><summary>Marées prévues, à comparer avec marée.info</summary>' + days.map((d) => '<p class="fine"><b>' + U.esc(dayName(Date.parse(d + 'T12:00:00Z') / 1000, 0)) + '</b> : ' + byDay[d].map((e) => (e.type === 'high' ? 'pleine mer ' : 'basse mer ') + hm(e.t, m.off) + ' ' + fm(Math.round((p.nm + k * e.h) * 100) / 100)).join(' · ') + '</p>').join('') + '<p class="fine">Heures locales du spot. Si l\'écart avec marée.info dépasse 30 minutes ou 30 cm, dis-le-moi avec le nom du port.</p></details>';
      if (scale) {
        const cmin = num('f_coefMin'), cmax = num('f_coefMax'), set = cmin != null && cmax != null;
        h += '<label class="fld">Ça marche avec un coefficient d\'au moins <b id="tg_cminv">' + (set ? Math.round(cmin) : 'pas de limite') + '</b><input id="tg_cmin" type="range" min="20" max="120" step="1" value="' + (set ? cmin : 20) + '"></label>' +
          '<label class="fld">et d\'au plus <b id="tg_cmaxv">' + (set ? Math.round(cmax) : 'pas de limite') + '</b><input id="tg_cmax" type="range" min="20" max="120" step="1" value="' + (set ? cmax : 120) + '"></label>' +
          '<p class="fine"><button type="button" class="btn btn-small" data-act="tgCoefClear">Pas de limite de coefficient</button></p>';
      }
      tgt().innerHTML = h;
    } catch (e) {
      if (tgt()) tgt().innerHTML = '<p class="fine">Contrôle de la marée du modèle indisponible (' + U.esc((e && e.message) || 'réseau') + ').</p>';
    }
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
    else if (t.id === 'tg_cmin' || t.id === 'tg_cmax') {
      let a = parseFloat($('#tg_cmin').value), b = parseFloat($('#tg_cmax').value);
      if (a > b) { const x = a; a = b; b = x; }
      setv('f_coefMin', a); setv('f_coefMax', b); $('#tg_cminv').textContent = Math.round(a); $('#tg_cmaxv').textContent = Math.round(b);
    }
    else if (t.id === 'f_coords') { const box = document.getElementById('tideGauge'); if (box) render(); }
  });
  A.waterGauge = render;
  Object.assign(A.actions, {
    tgCoefClear() { setv('f_coefMin', ''); setv('f_coefMax', ''); const a = $('#tg_cmin'), b = $('#tg_cmax'); if (a) a.value = 20; if (b) b.value = 120; ['tg_cminv', 'tg_cmaxv'].forEach((i) => { const e = document.getElementById(i); if (e) e.textContent = 'pas de limite'; }); },
    tgClear() {
      ['f_waterMin', 'f_waterMax', 'f_waterRef'].forEach((id) => { const e = document.getElementById(id); if (e) e.value = ''; });
      render();
    },
  });
})();
