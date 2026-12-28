/* Houle - prévisions Open-Meteo, évaluation des conditions, alertes */
(function () {
  const H = (globalThis.Houle = globalThis.Houle || {});
  const U = H.util;

  const DEFAULT_RULES = {
    waveMin: 0.8, waveMax: 2.5, periodMin: 8, windMax: 25,
    dirOn: false, dirFrom: 0, dirTo: 360, dirOrL: 0, dirOrR: 0, // vent : vert = de dirFrom à dirTo ; orange = bande en plus de chaque côté (0 = fermée)
    swellOn: false, swellFrom: 0, swellTo: 360, swellOrL: 0, swellOrR: 0, // direction d'où vient la houle, même principe
    hourFrom: 7, hourTo: 20, minHours: 2,
    alertLimit: false, // alerter aussi les créneaux limites (orange) ; par défaut seulement les créneaux parfaits
    leads: [3, 1], // jours avant : 7, 3, 1 (la veille), 0 (le matin même)
  };
  const withDefaults = (r) => {
    const o = Object.assign({}, DEFAULT_RULES, r || {});
    o.leads = Array.isArray(o.leads) ? o.leads.map(Number) : DEFAULT_RULES.leads.slice();
    return o;
  };

  /* ---------- récupération ---------- */
  const qs = (o) => Object.keys(o).map((k) => k + '=' + encodeURIComponent(o[k])).join('&');

  const TIMEOUT_MS = 20 * 1000; // réseau faible sur la plage : on n'attend pas sans fin
  const NO_NET = 'Pas de réseau, ou service de prévision injoignable.';

  async function fetchJson(f, url) {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctl && setTimeout(() => ctl.abort(), TIMEOUT_MS);
    try { return await readJson(f, url, ctl); } finally { clearTimeout(timer); }
  }

  async function readJson(f, url, ctl) {
    let res;
    try { res = await f(url, ctl ? { signal: ctl.signal } : undefined); } catch (e) { throw new Error(NO_NET); }
    let body = null;
    try { body = await res.json(); } catch (e) { /* ignore */ }
    if (!res.ok) throw new Error((body && body.reason) || 'Service de prévision indisponible (' + res.status + ')');
    return body;
  }

  async function fetchForecast(lat, lon, opts) {
    const f = (opts && opts.fetch) || globalThis.fetch.bind(globalThis);
    const pos = { latitude: lat.toFixed(4), longitude: lon.toFixed(4), forecast_days: 8, timezone: 'auto' };
    const [marine, wind] = await Promise.all([
      fetchJson(f, 'https://marine-api.open-meteo.com/v1/marine?' + qs(Object.assign({ hourly: 'wave_height,wave_period,wave_direction,sea_level_height_msl', cell_selection: 'sea' }, pos))),
      fetchJson(f, 'https://api.open-meteo.com/v1/forecast?' + qs(Object.assign({ hourly: 'wind_speed_10m,wind_direction_10m', wind_speed_unit: 'kmh' }, pos))),
    ]);
    const mh = marine.hourly || {}, wh = wind.hourly || {};
    if (!mh.time || !mh.wave_height || mh.wave_height.every((v) => v == null)) throw new Error('Pas de données de houle ici (trop loin de la mer ?)');
    const wIndex = {};
    (wh.time || []).forEach((t, i) => { wIndex[t] = i; });
    const hours = mh.time.map((t, i) => {
      const j = wIndex[t];
      return {
        t, date: t.slice(0, 10), h: parseInt(t.slice(11, 13), 10),
        wave: mh.wave_height[i], tide: mh.sea_level_height_msl ? mh.sea_level_height_msl[i] : null, period: mh.wave_period ? mh.wave_period[i] : null, waveDir: mh.wave_direction ? mh.wave_direction[i] : null,
        wind: j == null ? null : wh.wind_speed_10m[j], windDir: j == null ? null : wh.wind_direction_10m[j],
      };
    });
    // point réellement calculé par chaque modèle (affiché dans « d'où vient la prévision »)
    const src = H.sources ? { wave: H.sources.gridPoint(marine), wind: H.sources.gridPoint(wind) } : null;
    const out = { hours, src, fetchedAt: Date.now() };
    if (typeof marine.utc_offset_seconds === 'number') out.utcOffset = marine.utc_offset_seconds; // pour savoir quel jour on est sur le spot
    return out;
  }

  const CACHE_MS = 45 * 60 * 1000;
  const KEEP_MS = 48 * 60 * 60 * 1000; // au-delà, une prévision gardée n'est plus montrée

  /* une prévision gardée de la veille commence hier : on retire les jours passés (date du lieu), sinon « demain » serait faux */
  function fromToday(data, now) {
    if (!data || !Array.isArray(data.hours)) return null;
    const today = typeof data.utcOffset === 'number' ? new Date(now + data.utcOffset * 1000).toISOString().slice(0, 10) : U.ymd(new Date(now));
    const hours = data.hours.filter((x) => x.date >= today);
    return hours.length ? Object.assign({}, data, { hours }) : null;
  }

  /* prévision récente gardée sur l'appareil, sinon téléchargement ; si le téléchargement échoue,
     la dernière prévision gardée est rendue avec stale: true (l'écran doit le dire) */
  async function getForecast(lat, lon, opts) {
    const key = 'houle.fc.2.' + lat.toFixed(2) + ',' + lon.toFixed(2);
    const force = opts && opts.force, now = (opts && opts.now) || Date.now();
    let kept = null;
    try { kept = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { /* cache indisponible */ }
    if (kept && !(now - kept.fetchedAt < KEEP_MS)) kept = null;
    const usable = fromToday(kept, now);
    if (!force && usable && now - usable.fetchedAt < CACHE_MS) return usable;
    let data;
    try { data = await fetchForecast(lat, lon, opts); } catch (e) {
      if (!usable) throw e;
      return Object.assign({}, usable, { stale: true });
    }
    try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { /* plein ou bloqué */ }
    return data;
  }

  /* ---------- évaluation ---------- */
  function inArc(d, from, to) {
    if (d == null) return false;
    const f = ((from % 360) + 360) % 360, t = ((to % 360) + 360) % 360;
    if (f === t) return true;
    return f < t ? d >= f && d <= t : d >= f || d <= t;
  }
  const dirOk = (d, R) => !R.dirOn || inArc(d, R.dirFrom, R.dirTo) || arcClass(d, R.dirFrom, R.dirTo, R.dirOrL, R.dirOrR) === 'orange';
  const mod360 = (a) => ((a % 360) + 360) % 360;
  /* secteur vert / orange / rouge : vert = dans l'arc ; orange = jusqu'à orL degrés avant le début ou orR après la fin ; sinon rouge */
  function arcClass(d, from, to, orL, orR) {
    if (d == null) return null;
    if (inArc(d, from, to)) return 'green';
    if (orL > 0 && mod360(from - d) <= orL) return 'orange';
    if (orR > 0 && mod360(d - to) <= orR) return 'orange';
    return 'red';
  }
  /* un créneau « vert » exige houle ET vent dans le vert ; dans l'orange il reste jouable (créneau limite) */
  const isOrange = (x, R) => (R.swellOn && x.waveDir != null && arcClass(x.waveDir, R.swellFrom, R.swellTo, R.swellOrL, R.swellOrR) === 'orange') || (R.dirOn && x.windDir != null && arcClass(x.windDir, R.dirFrom, R.dirTo, R.dirOrL, R.dirOrR) === 'orange');

  /* période de houle par rapport à la plage voulue du spot : 'edge' = dans la plage mais à 1 s ou moins d'une limite
     (créneau limite), 'out' = hors plage, '' = rien à signaler (pas de période, ou pas de limite posée). */
  function periodTag(period, R) {
    if (period == null || !isFinite(period) || !R) return '';
    const mn = R.periodMin > 0 ? R.periodMin : 0, mx = R.periodMax > 0 ? R.periodMax : 0;
    if ((mn && period < mn) || (mx && period > mx)) return 'out';
    if ((mx && period >= mx - 1) || (mn && period <= mn + 1)) return 'edge';
    return '';
  }
  /* « 10–16 s » ou « ≥ 10 s » : la plage voulue, pour l'écrire à côté de la période prévue */
  function periodRange(R) {
    if (!R) return '';
    const mn = R.periodMin > 0 ? R.periodMin : 0, mx = R.periodMax > 0 ? R.periodMax : 0;
    if (mn && mx) return mn + '–' + mx + ' s';
    if (mx) return '≤ ' + mx + ' s';
    if (mn) return '≥ ' + mn + ' s';
    return '';
  }

  function verdict(x, R) {
    if (x.wave == null || x.wind == null) return 'nodata';
    if (x.wave < R.waveMin) return 'small';
    if (x.wave > R.waveMax) return 'big';
    if (R.swellOn && x.waveDir != null && arcClass(x.waveDir, R.swellFrom, R.swellTo, R.swellOrL, R.swellOrR) === 'red') return 'swelldir';
    if (x.period != null && x.period < R.periodMin) return 'short';
    if (x.period != null && R.periodMax > 0 && x.period > R.periodMax) return 'long';
    if (x.wind > R.windMax) return 'wind';
    if (R.dirOn && x.windDir != null && arcClass(x.windDir, R.dirFrom, R.dirTo, R.dirOrL, R.dirOrR) === 'red') return 'dir';
    // hauteur de marée (modèle mondial, ordre de grandeur) : seulement si le spot a une fourchette ET que la donnée existe
    if (x.tide != null && R.tideMin != null && R.tideMax != null && (x.tide < R.tideMin || x.tide > R.tideMax)) return 'tide';
    // mètres d'eau sur le spot = calage du spot (eau au niveau moyen) + niveau de marée du modèle
    // coefficient du jour (marnage du jour / marnage de vive-eau moyenne du port × 95, partout dans le monde)
    if (R.dayCoef != null && ((typeof R.coefMin === 'number' && R.dayCoef < R.coefMin) || (typeof R.coefMax === 'number' && R.dayCoef > R.coefMax))) return 'coef';
    if (x.tide != null && typeof R.waterRef === 'number' && typeof R.waterMin === 'number' && typeof R.waterMax === 'number') { const w = R.waterRef + (R.tideK > 0 ? R.tideK : 1) * x.tide; if (w < R.waterMin || w > R.waterMax) return 'water'; }
    return null;
  }

  const avg = (a) => { const v = a.filter((n) => n != null); return v.length ? v.reduce((s, n) => s + n, 0) / v.length : null; };

  function evaluateDay(date, hours, rules, minHour) {
    const R = withDefaults(rules);
    if (R.coefScale > 0 && (typeof R.coefMin === 'number' || typeof R.coefMax === 'number')) {
      const lv = hours.map((x) => x.tide).filter((v) => v != null);
      if (lv.length >= 20) R.dayCoef = R.coefScale * (Math.max.apply(null, lv) - Math.min.apply(null, lv));
    }
    const allSlots = hours.filter((x) => x.h >= R.hourFrom && x.h < R.hourTo).sort((a, b) => a.h - b.h);
    // aujourd'hui : on ignore les heures déjà passées (minHour = heure locale du spot) ; la 1re heure restante est celle en cours
    const slots = typeof minHour === 'number' ? allSlots.filter((x) => x.h >= minHour) : allSlots;
    let best = [], cur = [], bestG = [], curG = [];
    const fails = {};
    slots.forEach((x) => {
      const v = verdict(x, R);
      if (v === null) {
        if (cur.length && x.h === cur[cur.length - 1].h + 1) cur.push(x); else cur = [x];
        if (cur.length > best.length) best = cur.slice();
        if (isOrange(x, R)) curG = [];
        else { if (curG.length && x.h === curG[curG.length - 1].h + 1) curG.push(x); else curG = [x]; if (curG.length > bestG.length) bestG = curG.slice(); }
      } else {
        cur = []; curG = [];
        fails[v] = (fails[v] || 0) + 1;
      }
    });
    // vert = tout dans le vert ; si seul le jouable (avec de l'orange) tient assez longtemps : créneau limite
    const limit = bestG.length < R.minHours && best.length >= R.minHours && best.length > bestG.length;
    const win = limit ? best : bestG.length ? bestG : best;
    const status = win.length >= R.minHours ? (limit ? 'maybe' : 'good') : win.length >= 1 ? 'maybe' : 'no';
    best = win;
    const over = typeof minHour === 'number' && !slots.length && allSlots.length > 0;
    const basis = best.length ? best : (slots.length ? slots : allSlots);
    let fail = null;
    if (over) fail = 'past';
    else if (status === 'no') {
      const order = Object.keys(fails).filter((k) => k !== 'nodata').sort((a, b) => fails[b] - fails[a]);
      fail = order[0] || (fails.nodata ? 'nodata' : null);
    }
    return {
      date, status, fail, limit, coef: R.dayCoef == null ? null : Math.round(R.dayCoef),
      window: best.length ? { from: best[0].h, to: best[best.length - 1].h + 1, len: best.length } : null,
      // aujourd'hui, créneau déjà commencé : nombre d'heures qu'il reste (sinon null)
      left: typeof minHour === 'number' && best.length && best[0].h <= minHour ? best[best.length - 1].h + 1 - minHour : null,
      // aujourd'hui, créneau pas encore commencé : nombre d'heures avant son début (sinon null)
      startsIn: typeof minHour === 'number' && best.length && best[0].h > minHour ? best[0].h - minHour : null,
      stats: {
        wave: avg(basis.map((x) => x.wave)), period: avg(basis.map((x) => x.period)),
        wind: avg(basis.map((x) => x.wind)), windDir: U.circMean(basis.map((x) => x.windDir)), waveDir: U.circMean(basis.map((x) => x.waveDir)),
      },
      waveMax: slots.length ? Math.max.apply(null, slots.map((x) => (x.wave == null ? 0 : x.wave))) : null,
    };
  }

  /* heure locale du spot { date: 'AAAA-MM-JJ', h } d'après le décalage UTC de la prévision ; null si inconnu */
  function localNow(utcOffset, now) {
    if (typeof utcOffset !== 'number') return null;
    const d = new Date((now == null ? Date.now() : +now) + utcOffset * 1000);
    if (isNaN(d)) return null;
    const p = (n) => (n < 10 ? '0' : '') + n;
    return { date: d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()), h: d.getUTCHours() };
  }

  /* clé « date heure » locale du spot : change quand l'heure tourne (sert à savoir quand réévaluer les verdicts) ; '' si inconnu */
  function hourKey(utcOffset, now) {
    const ln = localNow(utcOffset, now);
    return ln ? ln.date + ' ' + ln.h : '';
  }

  /* now (facultatif, ms ou Date) : sert à ignorer les heures déjà passées du jour d'aujourd'hui sur le spot */
  function evaluateSpot(forecast, rules, now) {
    const byDate = {}, ln = localNow(forecast.utcOffset, now);
    forecast.hours.forEach((x) => { (byDate[x.date] = byDate[x.date] || []).push(x); });
    return Object.keys(byDate).sort().slice(0, 8).map((d) => evaluateDay(d, byDate[d], rules, ln && ln.date === d ? ln.h : undefined));
  }

  const FAIL_TEXT = {
    small: (d) => 'houle trop petite (' + U.num(d.stats.wave) + ' m)',
    big: (d) => 'houle trop forte (' + U.num(d.stats.wave) + ' m)',
    long: (d) => 'période trop longue (' + U.num(d.stats.period, 0) + ' s)',
    short: (d) => 'période trop courte (' + U.num(d.stats.period, 0) + ' s)',
    wind: (d) => 'vent trop fort (' + U.num(d.stats.wind, 0) + ' km/h)',
    swelldir: (d) => 'houle mal orientée (' + U.compass(d.stats.waveDir) + ')',
    dir: (d) => 'vent mal orienté (' + U.compass(d.stats.windDir) + ')',
    tide: (d) => 'marée hors de ta fourchette',
    water: () => 'hauteur d\'eau hors de ta fourchette',
    coef: (d) => 'coefficient ' + (d.coef != null ? d.coef + ' ' : '') + 'hors de ta fourchette',
    nodata: () => 'pas de données',
    past: () => 'journée terminée',
  };
  const failText = (d) => (d.fail && FAIL_TEXT[d.fail] ? FAIL_TEXT[d.fail](d) : '');

  /* ---------- alertes ---------- */
  function alertsFor(spot, days) {
    if (!days.length) return [];
    const R = withDefaults(spot.rules);
    const today = days[0].date; // la prévision commence à minuit, heure locale du spot
    const out = [];
    days.forEach((d) => {
      const lim = d.status === 'maybe' && d.limit === true;
      if (d.status !== 'good' && !(lim && R.alertLimit === true)) return;
      const n = U.daysBetween(today, d.date);
      if (R.leads.indexOf(n) !== -1) {
        out.push({ key: spot.id + '|' + d.date + '|' + n, spotId: spot.id, spotName: spot.name, date: d.date, lead: n, window: d.window, stats: d.stats, limit: lim, left: d.left, startsIn: d.startsIn });
      }
    });
    return out;
  }

  const windowText = (w) => (w ? w.from + 'h–' + w.to + 'h' : '');
  /* « · dans 2 h » / « · encore 2 h » seulement pour une alerte d'aujourd'hui (même règle que le verdict) */
  const alertTiming = (a) => (a.lead === 0 && H.simple && H.simple.leftText ? H.simple.leftText(a) : '');
  const alertText = (a) =>
    a.spotName + ' : ' + (a.limit ? 'créneau limite ' : 'session ') + U.leadLabel(a.lead) + ' ' + windowText(a.window) + alertTiming(a) + ', houle ' + U.num(a.stats.wave) + ' m à ' + U.num(a.stats.period, 0) + ' s, vent ' + U.num(a.stats.wind, 0) + ' km/h';

  /* petit emoji : la plus grosse houle attendue dans les 3 prochains jours */
  const SWELL_EMOJI = [
    { max: 0.5, e: '💤', t: 'Plat' }, { max: 1, e: '〰️', t: 'Petite houle' }, { max: 1.8, e: '🌊', t: 'Bonne houle' },
    { max: 2.8, e: '🔥', t: 'Grosse houle' }, { max: Infinity, e: '⚠️', t: 'Houle énorme' },
  ];
  function swellEmoji(days) {
    const w = (days || []).slice(0, 3).reduce((m, d) => Math.max(m, d.waveMax || 0), 0);
    const r = SWELL_EMOJI.find((x) => w < x.max);
    return { emoji: r.e, label: r.t, wave: w };
  }

  H.forecast = { arcClass, swellEmoji, SWELL_EMOJI, inArc, DEFAULT_RULES, withDefaults, fetchForecast, getForecast, evaluateDay, evaluateSpot, localNow, hourKey, periodTag, periodRange, verdict, isOrange, alertsFor, failText, windowText, alertText };
})();
