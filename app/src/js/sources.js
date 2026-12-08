/* Houle - d'où vient la prévision (D1) : source, distance du point calculé, heure du téléchargement — logique pure */
(function () {
  const H = (globalThis.Houle = globalThis.Houle || {});

  const FAR_KM = 10;                  // au-delà, on prévient que le point calculé est loin
  const OLD_MS = 3 * 60 * 60 * 1000;  // au-delà, on propose d'actualiser

  /* point réellement calculé, tel que le service le renvoie avec sa réponse ; null si absent ou incohérent */
  function gridPoint(json) {
    const lat = json && json.latitude, lon = json && json.longitude;
    if (typeof lat !== 'number' || typeof lon !== 'number' || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 360)) return null;
    return { lat, lon };
  }

  /* distance et direction du point calculé, vues depuis le lieu : { km, dir } ou null */
  function offset(lat, lon, p) {
    if (!p || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    const r = Math.PI / 180, dl = (p.lon - lon) * r;
    const y = Math.sin(dl) * Math.cos(p.lat * r);
    const x = Math.cos(lat * r) * Math.sin(p.lat * r) - Math.sin(lat * r) * Math.cos(p.lat * r) * Math.cos(dl);
    const km = H.ports.km(lat, lon, p.lat, p.lon);
    return { km, dir: H.util.compass(((Math.atan2(y, x) / r) + 360) % 360) };
  }

  const distText = (o) => (!o ? 'distance non connue' : o.km < 1 ? 'à moins de 1 km' : 'à ' + Math.round(o.km) + ' km (direction ' + o.dir + ')');
  const shortDist = (o) => (o.km < 1 ? 'moins de 1 km' : Math.round(o.km) + ' km');

  /* « téléchargée à 18 h 05 », avec le jour si ce n'est pas aujourd'hui ; '' si l'heure est inconnue */
  function whenText(at, now) {
    if (!Number.isFinite(at)) return '';
    const d = new Date(at), n = new Date(now);
    const hm = d.getHours() + ' h ' + String(d.getMinutes()).padStart(2, '0');
    return 'téléchargée ' + (d.toDateString() === n.toDateString() ? '' : 'le ' + d.getDate() + '/' + (d.getMonth() + 1) + ' ') + 'à ' + hm;
  }

  /* info = { lat, lon (du lieu), src: { wave, wind }, fetchedAt, now, noWave }
     -> { summary, lines: [texte], warn: [texte] } */
  function describe(info) {
    const now = info.now || Date.now(), src = info.src || {};
    const wave = info.noWave ? null : offset(info.lat, info.lon, src.wave), wind = offset(info.lat, info.lon, src.wind);
    const when = whenText(info.fetchedAt, now);
    const parts = ['Prévision calculée, pas une mesure'];
    if (wave) parts.push('point de houle à ' + shortDist(wave));
    if (when) parts.push(when);
    const lines = [];
    lines.push(info.noWave ? 'Houle : pas de donnée à cet endroit.' : 'Houle : modèle Open-Meteo, point calculé ' + distText(wave) + '. C\'est la houle au large, pas sur le pic.');
    lines.push('Vent : modèle Open-Meteo, point calculé ' + distText(wind) + '.');
    lines.push('Une mesure en direct (bouée, station de vent) est plus sûre qu\'une prévision. Houle n\'en recopie aucune pour l\'instant.');
    const warn = [];
    if (wave && wave.km > FAR_KM) warn.push('Le point de houle est loin d\'ici : prends les chiffres comme un ordre de grandeur.');
    if (Number.isFinite(info.fetchedAt) && now - info.fetchedAt > OLD_MS) warn.push('Prévision vieille de ' + Math.floor((now - info.fetchedAt) / 3600000) + ' h : actualise-la avant de partir.');
    return { summary: parts.join(' · '), lines, warn };
  }

  /* bloc affiché : une ligne toujours visible, le détail au toucher, les mises en garde jamais cachées */
  function block(info, extra) {
    const d = describe(info), esc = H.util.esc;
    return '<div class="srcs"><details><summary>' + esc(d.summary) + '</summary><ul>' +
      d.lines.concat(extra || []).map((l) => '<li>' + esc(l) + '</li>').join('') + '</ul></details>' +
      d.warn.map((w) => '<p class="srcs-warn">⚠️ ' + esc(w) + '</p>').join('') + '</div>';
  }

  H.sources = { FAR_KM, OLD_MS, gridPoint, offset, whenText, describe, block };
})();
