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

  /* « à 18 h 05 », avec le jour si ce n'est pas aujourd'hui ; '' si l'heure est inconnue */
  function atText(at, now) {
    if (!Number.isFinite(at)) return '';
    const d = new Date(at), n = new Date(now);
    const hm = d.getHours() + ' h ' + String(d.getMinutes()).padStart(2, '0');
    return (d.toDateString() === n.toDateString() ? '' : 'le ' + d.getDate() + '/' + (d.getMonth() + 1) + ' ') + 'à ' + hm;
  }
  const whenText = (at, now) => { const t = atText(at, now); return t && 'téléchargée ' + t; };
  /* actualisation impossible : on montre la prévision gardée et on le dit */
  const staleText = (at, now) => 'Pas actualisée (réseau ou service en panne) : prévision gardée sur cet appareil' + (Number.isFinite(at) ? ', ' + whenText(at, now || Date.now()) : '') + '.';
  const ageText = (ms) => Math.floor(ms / 3600000) + ' h';
  const isFar = (km) => Number.isFinite(km) && km > FAR_KM;
  const isOld = (at, now) => Number.isFinite(at) && now - at > OLD_MS;

  /* Niveau de confiance (une seule source pour l'instant : le modèle mondial ; jamais « mesure » tant qu'aucune bouée n'est branchée)
     info = { lat, lon, src: { wave }, noWave } -> { level: 'near' | 'far' | 'unknown' | 'none', label, why } */
  const TRUST_WHY = 'La précision baisse près des îles, des caps et des baies : le modèle ne les voit pas bien.';
  function trust(info) {
    if (info.noWave) return { level: 'none', label: 'Pas de prévision de houle ici', why: TRUST_WHY };
    const w = offset(info.lat, info.lon, (info.src || {}).wave);
    if (!w) return { level: 'unknown', label: 'Modèle mondial · ordre de grandeur', why: TRUST_WHY };
    if (isFar(w.km)) return { level: 'far', label: 'Modèle mondial, point éloigné · ordre de grandeur seulement', why: TRUST_WHY };
    return { level: 'near', label: 'Modèle mondial · point proche, bon ordre de grandeur', why: TRUST_WHY };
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
    lines.push(TRUST_WHY);
    const warn = [];
    if (info.stale) warn.push(staleText(info.fetchedAt, now));
    if (wave && isFar(wave.km)) warn.push(FAR_WARN);
    if (isOld(info.fetchedAt, now)) warn.push('Prévision vieille de ' + ageText(now - info.fetchedAt) + ' : actualise-la avant de partir.');
    return { summary: parts.join(' · '), lines, warn };
  }
  const FAR_WARN = 'Le point de houle est loin d\'ici : prends les chiffres comme un ordre de grandeur.';

  /* conditions d'un jour passé (« J'ai surfé ») ; info = { lat, lon, src, fetchedAt, now, recent (7 jours ou moins), unfinished (heures pas encore passées) } */
  function describePast(info) {
    const now = info.now || Date.now(), src = info.src || {};
    const wave = offset(info.lat, info.lon, src.wave), wind = offset(info.lat, info.lon, src.wind);
    const when = atText(info.fetchedAt, now);
    const parts = ['Calculé par un modèle, pas une mesure'];
    if (wave) parts.push('point de houle à ' + shortDist(wave));
    if (when) parts.push('téléchargé ' + when);
    const lines = [
      'Houle et marée : modèle Open-Meteo, point de houle ' + distText(wave) + '. C\'est la houle au large, pas sur le pic.',
      'Vent : ' + (info.recent ? 'service de prévision Open-Meteo (jour récent)' : 'archive météo Open-Meteo') + ', point calculé ' + distText(wind) + '.',
      'Si tu as senti autre chose sur place, c\'est toi qui as raison : colorie d\'après ta session.',
      TRUST_WHY,
    ];
    const warn = [];
    if (wave && isFar(wave.km)) warn.push(FAR_WARN);
    if (info.unfinished) warn.push('Certaines de ces heures ne sont pas encore passées : pour elles, c\'est une prévision.');
    return { summary: parts.join(' · '), lines, warn };
  }

  /* Alertes : étiquette courte sur une session annoncée, '' si rien à signaler */
  function tag(info) {
    const now = info.now || Date.now(), wave = offset(info.lat, info.lon, (info.src || {}).wave), out = [];
    if (wave && isFar(wave.km)) out.push('houle calculée à ' + shortDist(wave) + ' d\'ici');
    if (isOld(info.fetchedAt, now)) out.push('prévision vieille de ' + ageText(now - info.fetchedAt));
    else if (info.stale) out.push('prévision pas actualisée');
    return out.join(' · ');
  }

  /* Alertes : d'où viennent toutes les prévisions affichées. times = heures de téléchargement, failed = noms des spots sans prévision */
  function overview(times, failed, now, stale) {
    const t = (times || []).filter(Number.isFinite), warn = [];
    let line = '';
    if (t.length) {
      const first = Math.min.apply(null, t), last = Math.max.apply(null, t);
      line = 'Prévisions calculées (modèle Open-Meteo), pas des mesures · ' + (last - first > 10 * 60000 ? 'la plus ancienne téléchargée ' : 'téléchargées ') + atText(first, now) + '.';
      if (stale) warn.push('Actualisation impossible pour ' + stale + ' spot' + (stale > 1 ? 's' : '') + ' (réseau ou service en panne) : c\'est la prévision gardée sur cet appareil, sans nouvelle notification.');
      if (isOld(first, now)) warn.push('Prévision vieille de ' + ageText(now - first) + ' : touche « Actualiser » avant de partir.');
    }
    const f = failed || [];
    if (f.length) warn.push('Pas de prévision pour ' + f.slice(0, 5).join(', ') + (f.length > 5 ? ' et ' + (f.length - 5) + ' autres' : '') + ' : aucune alerte possible tant qu\'elle manque. Touche « Actualiser ».');
    return { line, warn };
  }

  /* « Avant de partir » : âge des prévisions gardées sur l'appareil (on prend la plus ancienne des spots suivis).
     times = heures de téléchargement ; stale = une actualisation a échoué -> { level: 'none' | 'fresh' | 'old', text } */
  function keptAge(times, now, stale) {
    const t = (times || []).filter(Number.isFinite);
    if (!t.length) return { level: 'none', text: 'Aucune prévision gardée sur cet appareil : ouvre l\'appli avec du réseau avant de partir.' };
    const oldest = Math.min.apply(null, t), age = Math.max(0, now - oldest);
    const ago = age < 3600000 ? 'il y a moins d\'1 h' : 'il y a ' + ageText(age);
    const head = 'Prévisions ' + whenText(oldest, now).replace('téléchargée', 'téléchargées') + ' (' + ago + ')';
    if (stale || isOld(oldest, now)) return { level: 'old', text: head + ' : vieilles' + (stale ? ' (actualisation impossible)' : '') + ', actualise-les avant de partir.' };
    return { level: 'fresh', text: head + ' : récentes, tu peux partir avec.' };
  }

  /* bloc affiché : une ligne toujours visible, le détail au toucher, les mises en garde jamais cachées */
  function block(info, extra) {
    const d = info.past ? describePast(info) : describe(info), esc = H.util.esc;
    const tr = trust(info);
    return '<div class="srcs"><p class="srcs-trust srcs-trust-' + tr.level + '">' + esc(tr.label) + '</p><details><summary>' + esc(d.summary) + '</summary><ul>' +
      d.lines.concat(extra || []).map((l) => '<li>' + esc(l) + '</li>').join('') + '</ul></details>' +
      d.warn.map((w) => '<p class="srcs-warn">⚠️ ' + esc(w) + '</p>').join('') + '</div>';
  }

  H.sources = { FAR_KM, OLD_MS, isFar, isOld, trust, gridPoint, offset, whenText, staleText, describe, describePast, tag, overview, block, keptAge };
})();
