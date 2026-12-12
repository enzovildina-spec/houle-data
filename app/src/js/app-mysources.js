/* Houle - « Mes sources » dans la fiche d'un de mes spots (D2) : port de marée (au choix), bouée de référence, modèle utilisé.
   Le port choisi est gardé dans rules.tidePort (son nom) et repris par la marée, « J'ai surfé » et les curseurs de hauteur d'eau. */
(function () {
  const H = globalThis.Houle, A = H.app, S = A.S, U = H.util;
  const esc = U.esc;
  const kmTxt = (d) => (d < 1 ? '< 1 km' : Math.round(d) + ' km');

  /* mètres d'eau réglés avec un autre port : on le signale, on ne touche à rien */
  function waterWarn(s) {
    const R = s.rules || {}, idx = H.ports.prefIndex(R);
    if (idx === '' || typeof R.waterRef !== 'number' || !H.sessions) return '';
    const p = H.sessions.levelsPort(s.lat, s.lon, idx);
    if (!p || Math.abs(R.waterRef - p.nm) <= 0.15) return '';
    return '<p class="srcs-warn src-water">⚠️ Tes mètres d\'eau sont calés sur un niveau moyen de ' + U.num(R.waterRef) + ' m, celui de ce port est ' + U.num(p.nm) + ' m. Normal si tu as calé le spot toi-même ; sinon vérifie avec «\u00a0Modifier\u00a0».</p>';
  }

  A.mySources = (s) => {
    const idx = H.ports.prefIndex(s.rules), near = H.ports.nearest(s.lat, s.lon);
    const opts = H.ports.byDistance(s.lat, s.lon).map((p) => '<option value="' + esc(p.name) + '"' + (String(p.index) === idx ? ' selected' : '') + '>' + esc(p.name) + ' (' + kmTxt(p.km) + ')</option>').join('');
    const b = U.buoy(s.rules && s.rules.buoy);
    return '<div class="mysrc">' + A.tide.refBlock(s.lat, s.lon, s.name, idx) + waterWarn(s) +
      '<details class="mysrc-more" data-id="' + esc(s.id) + '"' + (S.srcOpen === s.id ? ' open' : '') + '><summary>Mes sources : port de marée, bouée, modèle</summary>' +
      '<label class="fld">Port de marée de ce spot<select class="src-port" data-id="' + esc(s.id) + '"><option value="">Automatique' + (near ? ' : ' + esc(near.name) : ' (aucun port proche)') + '</option>' + opts + '</select></label>' +
      '<p class="fine">Sert à la marée de ce spot, à « J\'ai surfé » et aux curseurs de hauteur d\'eau. Les heures de marée viennent toujours du modèle, pas des horaires du port.</p>' +
      '<p class="fine src-buoy">Bouée de référence : ' + (b ? esc(b.host) + ' (lien choisi par toi). ' : 'aucune. ') + '<button type="button" class="btn btn-small" data-act="srcBuoy" data-id="' + esc(s.id) + '">' + (b ? 'Changer la bouée' : 'Ajouter un lien de bouée') + '</button></p>' +
      '<p class="fine">Houle, vent et heures de marée : modèle Open-Meteo. C\'est le seul modèle de l\'appli pour l\'instant, il ne se change pas.</p></details></div>';
  };

  async function setPort(id, name) {
    const s = S.spots.find((x) => x.id === id);
    if (!s) return;
    const rules = Object.assign({}, s.rules);
    if (H.ports.indexByName(name) === '') delete rules.tidePort; else rules.tidePort = name;
    try {
      await S.store.saveSpot(Object.assign({}, s, { rules }));
      S.spots = await S.store.listSpots();
      A.toast(rules.tidePort ? 'Port de marée gardé pour ce spot : ' + rules.tidePort : 'Port de marée automatique pour ce spot');
    } catch (e) { A.toast('Port non enregistré : ' + ((e && e.message) || 'erreur'), 'error'); }
    A.render();
  }

  document.addEventListener('change', (ev) => {
    const el = ev.target;
    if (el && el.classList && el.classList.contains('src-port')) setPort(el.dataset.id, el.value);
  });
  /* le détail reste ouvert quand l'écran se redessine ; « toggle » ne remonte pas, d'où la capture */
  document.addEventListener('toggle', (ev) => {
    const el = ev.target;
    if (!el || !el.classList || !el.classList.contains('mysrc-more') || !el.isConnected) return;
    if (el.open) S.srcOpen = el.dataset.id; else if (S.srcOpen === el.dataset.id) S.srcOpen = '';
  }, true);

  Object.assign(A.actions, {
    srcBuoy(el) {
      const s = S.spots.find((x) => x.id === el.dataset.id);
      if (!s) return;
      A.openSpotDialog(s);
      const f = document.getElementById('f_buoy');
      if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); }
    },
  });
})();
