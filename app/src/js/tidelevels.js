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
  H.tidelevels = { nearest, waterAt, fmt, km, MAX_KM };
})();
