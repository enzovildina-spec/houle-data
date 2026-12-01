/* Houle - niveaux de marée par port (SHOM, Références altimétriques maritimes, Licence Ouverte 2.0).
   Toutes les hauteurs sont en mètres au-dessus du zéro hydrographique, comme sur marée.info.
   Pour un point : port le plus proche -> plus basse mer (PBMA), plus haute mer (PHMA), vives-eaux, mortes-eaux, niveau moyen (NM). */
(function () {
  const H = globalThis.Houle = globalThis.Houle || {};
  const rad = (d) => (d * Math.PI) / 180;
  const km = (la1, lo1, la2, lo2) => {
    const a = Math.sin(rad(la2 - la1) / 2) ** 2 + Math.cos(rad(la1)) * Math.cos(rad(la2)) * Math.sin(rad(lo2 - lo1) / 2) ** 2;
    return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
  };
  const MAX_KM = 250;
  /* [nom, lat, lon, PHMA, PMVE, PMME, NM, BMME, BMVE, PBMA] ; PMME et BMME peuvent manquer (null) */
  const mk = (r, d) => ({ name: r[0], lat: r[1], lon: r[2], km: d, phma: r[3], pmve: r[4], pmme: r[5], nm: r[6], bmme: r[7], bmve: r[8], pbma: r[9] });
  function nearest(lat, lon, list, maxKm) {
    const L = list || H.ramData || [];
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    let best = null, bd = Infinity;
    L.forEach((r) => { const d = km(lat, lon, r[1], r[2]); if (d < bd) { bd = d; best = r; } });
    return best && bd <= (maxKm || MAX_KM) ? mk(best, bd) : null;
  }
  /* hauteur d'eau (m, zéro hydrographique) = niveau moyen du port + niveau du modèle par rapport au niveau moyen */
  const waterAt = (port, modelLevel) => (port && Number.isFinite(modelLevel) ? Math.round((port.nm + modelLevel) * 100) / 100 : null);
  const fmt = (v) => (v == null ? '–' : (Math.round(v * 100) / 100).toString().replace('.', ',') + ' m');

  /* ---------- amplitude du modèle recalée sur le port, et coefficient (valable partout) ----------
     Marnage moyen du port sur un cycle vive-eau / morte-eau = moyenne de (PMVE-BMVE) et (PMME-BMME) (sans mortes-eaux connues : 74 % des vives-eaux).
     k = marnage moyen du port / marnage moyen du modèle sur ~2 mois : il corrige l'amplitude du modèle mondial sur celle du port.
     Coefficient = 95 × marnage du jour / marnage de vive-eau moyenne du port (95 = vive-eau moyenne, comme le coefficient français). */
  const springRange = (p) => (p && p.pmve != null && p.bmve != null && p.pmve > p.bmve ? p.pmve - p.bmve : null);
  function meanRangePort(p) {
    const sp = springRange(p);
    if (!sp) return null;
    const np = p.pmme != null && p.bmme != null && p.pmme > p.bmme ? p.pmme - p.bmme : sp * 0.74;
    return (sp + np) / 2;
  }
  /* marnage par jour (UTC) d'une série horaire : t en secondes, niveaux en m ; jours avec moins de 20 valeurs écartés */
  function dailyRanges(t, v) {
    const by = {};
    (t || []).forEach((s, i) => {
      if (v[i] == null || !Number.isFinite(+v[i])) return;
      const d = new Date(s * 1000).toISOString().slice(0, 10), o = by[d] || (by[d] = { n: 0, lo: Infinity, hi: -Infinity });
      o.n++; o.lo = Math.min(o.lo, +v[i]); o.hi = Math.max(o.hi, +v[i]);
    });
    return Object.keys(by).sort().filter((d) => by[d].n >= 20).map((d) => ({ date: d, range: by[d].hi - by[d].lo }));
  }
  function calibK(ranges, port) {
    const pm = meanRangePort(port), r = (ranges || []).filter((x) => x.range != null);
    if (!pm || r.length < 10) return null;
    const mean = r.reduce((s, x) => s + x.range, 0) / r.length;
    if (!(mean > 0.03)) return null;
    return { k: Math.max(0.4, Math.min(2.5, pm / mean)), modelMean: mean, portMean: pm, days: r.length };
  }
  const coefScale = (port, k) => { const sp = springRange(port); return sp ? (95 * (k || 1)) / sp : null; };
  const CACHE_DAYS = 12;
  /* série du modèle autour d'aujourd'hui : 60 jours passés + 8 jours à venir (mis en cache sur l'appareil) */
  async function fetchModel(lat, lon, opts) {
    const f = (opts && opts.fetch) || globalThis.fetch.bind(globalThis);
    const key = 'houle.tm.1.' + lat.toFixed(2) + ',' + lon.toFixed(2);
    try { const c = JSON.parse(globalThis.localStorage.getItem(key) || 'null'); if (c && Date.now() - c.at < 3 * 3600e3) return c; } catch (e) { /* pas de cache */ }
    const q = 'latitude=' + lat.toFixed(4) + '&longitude=' + lon.toFixed(4) + '&hourly=sea_level_height_msl&cell_selection=sea&past_days=60&forecast_days=8&timezone=auto&timeformat=unixtime';
    const res = await f('https://marine-api.open-meteo.com/v1/marine?' + q);
    if (!res.ok) throw new Error('Marée du modèle indisponible (' + res.status + ')');
    const j = await res.json(), h = j.hourly || {};
    if (!h.time || !h.sea_level_height_msl || h.sea_level_height_msl.every((x) => x == null)) throw new Error('Pas de marée du modèle ici');
    const out = { at: Date.now(), t: h.time, v: h.sea_level_height_msl, off: j.utc_offset_seconds || 0 };
    try { globalThis.localStorage.setItem(key, JSON.stringify(out)); } catch (e) { /* plein */ }
    return out;
  }
  H.tidelevels = { nearest, waterAt, fmt, km, MAX_KM, springRange, meanRangePort, dailyRanges, calibK, coefScale, fetchModel, CACHE_DAYS };
})();
