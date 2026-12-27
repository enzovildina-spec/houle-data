/* Houle - affichage simple : une phrase par spot (« ça vaut le coup / pas la peine ») — logique pure */
(function () {
  const H = (globalThis.Houle = globalThis.Houle || {});

  /* quand : « aujourd'hui », « demain » ou « samedi » (jour de la semaine) */
  function whenWord(days, d) {
    const U = H.util, n = U.daysBetween(days[0].date, d.date);
    if (n === 0) return "aujourd'hui";
    if (n === 1) return 'demain';
    return U.dayDate(d.date).toLocaleDateString('fr-FR', { weekday: 'long' });
  }

  /* raison la plus fréquente d'un « non » sur les jours (ex. « houle trop petite (0,6 m) »), '' si inconnue */
  function mainWhy(days) {
    const F = H.forecast;
    if (!F || !F.failText) return '';
    const count = {}, first = {};
    days.forEach((d) => { if (d.fail && d.fail !== 'nodata' && d.fail !== 'past' && d.stats) { count[d.fail] = (count[d.fail] || 0) + 1; if (!first[d.fail]) first[d.fail] = d; } });
    const keys = Object.keys(count).sort((a, b) => count[b] - count[a]);
    return keys.length ? F.failText(first[keys[0]]) : '';
  }

  /* « encore 2 h » quand le créneau d'aujourd'hui est déjà commencé et bientôt fini (3 h ou moins), sinon '' */
  const LEFT_MAX = 3;
  /* « dans 2 h » quand le créneau d'aujourd'hui n'a pas commencé et démarre dans 6 h ou moins */
  const START_MAX = 6;
  function leftText(d) {
    if (!d) return '';
    if (typeof d.startsIn === 'number' && d.startsIn >= 1 && d.startsIn <= START_MAX) return ' · dans ' + d.startsIn + ' h';
    if (typeof d.left !== 'number' || d.left < 1 || d.left > LEFT_MAX) return '';
    return ' · encore ' + d.left + ' h';
  }

  /* verdict d'un spot à partir de ses jours évalués.
     niveau : go (ça vaut le coup) · maybe (limite) · no (pas la peine) · unknown (pas de prévision) */
  function verdict(days) {
    const U = H.util, F = H.forecast;
    if (!days || !days.length) return { level: 'unknown', title: 'Prévision pas encore chargée', detail: '', day: null };
    const good = days.find((d) => d.status === 'good');
    const maybe = days.find((d) => d.status === 'maybe');
    const info = (d) => (d.stats ? 'houle ' + U.num(d.stats.wave) + ' m à ' + U.num(d.stats.period, 0) + ' s, vent ' + U.num(d.stats.wind, 0) + ' km/h' : '');
    if (good) return { level: 'go', title: 'Ça vaut le coup', detail: whenWord(days, good) + ' ' + F.windowText(good.window) + leftText(good) + ' · ' + info(good), day: good };
    if (maybe) return { level: 'maybe', title: 'Peut-être, créneau limite', detail: whenWord(days, maybe) + (maybe.window ? ' ' + F.windowText(maybe.window) : '') + leftText(maybe) + ' · ' + info(maybe), day: maybe };
    const why = mainWhy(days);
    return { level: 'no', title: 'Pas la peine pour le moment', detail: 'Aucune bonne session sur les ' + days.length + ' prochains jours' + (why ? ' : surtout ' + why : '') + '.', day: null, why };
  }

  /* verdict d'un seul jour (déjà évalué avec les réglages d'un spot) : { level, title, detail } ou null sans données */
  function dayVerdict(day) {
    const F = H.forecast;
    if (!day || day.fail === 'nodata') return null;
    const when = day.window ? F.windowText(day.window) + leftText(day) : '';
    if (day.status === 'good') return { level: 'go', title: 'Ça vaut le coup', detail: when };
    if (day.status === 'maybe') return { level: 'maybe', title: 'Peut-être, créneau limite', detail: when };
    return { level: 'no', title: 'Pas la peine', detail: day.fail && F.failText ? F.failText(day) : '' };
  }

  /* mon spot surveillé le plus proche d'un point (à NEAR_KM au plus) dont la prévision est chargée : { spot, km } ou null */
  const NEAR_KM = 5;
  function nearSpot(lat, lon, spots, daysOf, maxKm) {
    const S = H.spotclass, max = maxKm || NEAR_KM;
    let best = null;
    (spots || []).forEach((s) => {
      if (!S.isFollowed(s) || !daysOf(s)) return;
      const km = S.distKm({ lat, lon }, s);
      if (km <= max && (!best || km < best.km)) best = { spot: s, km };
    });
    return best;
  }

  /* texte court de la bulle d'un spot sur la carte : { title, detail, level } ou null si pas de prévision.
     title = nom ; detail = « Ça vaut le coup · demain » (une ligne, sans chiffres) */
  function tip(name, days) {
    if (!days || !days.length) return { title: name, detail: '', level: 'unknown' };
    const v = verdict(days);
    let when = '';
    if (v.day) when = whenWord(days, v.day);
    const short = v.level === 'go' ? 'Ça vaut le coup' : v.level === 'maybe' ? 'Peut-être' : 'Pas la peine pour le moment';
    return { title: name, detail: short + (when ? ' · ' + when : ''), level: v.level };
  }

  /* mots simples pour une journée brute (sans réglages de spot) : taille de houle, vent.
     wave m, period s, wind km/h (valeurs nulles acceptées) -> { wave, wind, text } */
  function describe(wave, period, wind) {
    const U = H.util;
    let w = '', v = '';
    if (wave != null) w = wave < 0.5 ? 'quasi plat' : wave < 1 ? 'petite houle' : wave < 2 ? 'houle moyenne' : wave < 3.5 ? 'belle houle' : 'grosse houle';
    if (wind != null) v = wind < 10 ? 'vent faible' : wind < 25 ? 'vent modéré' : wind < 40 ? 'vent fort' : 'vent très fort';
    let t = '';
    if (w) t = w.charAt(0).toUpperCase() + w.slice(1) + ' (' + U.num(wave) + ' m' + (period != null ? ' à ' + U.num(period, 0) + ' s' : '') + ')' + (period != null && period < 7 && wave >= 0.5 ? ', courte, plutôt du clapot' : period != null && period >= 12 ? ', longue, de la puissance' : '');
    if (v) t += (t ? ', ' : '') + (t ? v : v.charAt(0).toUpperCase() + v.slice(1)) + ' (' + U.num(wind, 0) + ' km/h)';
    return { wave: w, wind: v, text: t ? t + '.' : '' };
  }

  /* tri par verdict : ça vaut le coup d'abord (le plus proche dans le temps en premier), puis peut-être, puis pas la peine,
     puis prévision pas chargée. Tri stable : à verdict égal, l'ordre d'origine est gardé. daysOf(item) -> jours évalués */
  const LEVEL_RANK = { go: 0, maybe: 1, no: 2, unknown: 3 };
  function sortByVerdict(items, daysOf) {
    return items.map((it, i) => {
      const v = verdict(daysOf(it));
      return { it, i, r: LEVEL_RANK[v.level], d: v.day ? v.day.date : '9999' };
    }).sort((a, b) => a.r - b.r || (a.d < b.d ? -1 : a.d > b.d ? 1 : 0) || a.i - b.i).map((x) => x.it);
  }
  /* heures d'aujourd'hui encore utiles : indices de idx dont l'heure (secondes UTC dans ts) n'est pas déjà passée.
     hourMs = début de l'heure en cours (ms). Pour un autre jour que aujourd'hui, ne pas appeler : tout reste. */
  const remainingIdx = (ts, idx, hourMs) => idx.filter((i) => ts[i] * 1000 >= hourMs);
  /* réglage du tri (appareil) : 'verdict' ou '' (ordre d'origine) */
  const parseSort = (raw) => (raw === 'verdict' ? 'verdict' : '');

  /* réglage (appareil) : simple par défaut */
  const parse = (raw) => raw !== 'detail';

  /* replie une longue liste : { shown, hidden } ; on ne replie jamais pour 1 ou 2 éléments seulement */
  function foldList(items, max, open) {
    const n = Math.max(1, max || 5);
    if (open || items.length <= n + 1) return { shown: items.slice(), hidden: 0 };
    return { shown: items.slice(0, n), hidden: items.length - n };
  }
  H.simple = { verdict, dayVerdict, leftText, nearSpot, NEAR_KM, tip, mainWhy, whenWord, describe, parse, sortByVerdict, parseSort, remainingIdx, foldList, LEVEL_RANK };
})();
