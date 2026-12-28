const assert = require('assert');
globalThis.Houle = {};
require('../src/js/util.js');
require('../src/js/forecast.js');
require('../src/js/access.js');
require('../src/js/spotclass.js');
require('../src/js/a11y.js');
const { util: U, forecast: F, access: AX, spotclass: SC, a11y: AY } = globalThis.Houle;

let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };

t('parseCoords formats', () => {
  assert.deepStrictEqual(U.parseCoords('43.48123, -1.55678'), { lat: 43.48123, lon: -1.55678 });
  assert.deepStrictEqual(U.parseCoords('43,48123 -1,55678'), { lat: 43.48123, lon: -1.55678 });
  assert.deepStrictEqual(U.parseCoords('43.48 N 1.55 W'), { lat: 43.48, lon: -1.55 });
  assert.deepStrictEqual(U.parseCoords('-33.9;18.4'), { lat: -33.9, lon: 18.4 });
  assert.deepStrictEqual(U.parseCoords('43,-1'), { lat: 43, lon: -1 });
  assert.strictEqual(U.parseCoords('95, 10'), null);
  assert.strictEqual(U.parseCoords('hello'), null);
  assert.strictEqual(U.parseCoords(''), null);
});

t('compass, dates, esc, safeUrl', () => {
  assert.strictEqual(U.compass(0), 'N');
  assert.strictEqual(U.compass(270), 'O');
  assert.strictEqual(U.compass(95), 'E');
  assert.strictEqual(U.daysBetween('2026-10-06', '2026-10-13'), 7);
  assert.strictEqual(U.daysBetween('2026-10-30', '2026-11-02'), 3);
  assert.strictEqual(U.num(1.46), '1,5');
  assert.strictEqual(U.esc('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
  assert.strictEqual(U.safeUrl('javascript:alert(1)'), '');
  assert.strictEqual(U.safeUrl('https://www.windguru.cz/48552'), 'https://www.windguru.cz/48552');
  assert.ok(Math.abs(U.circMean([350, 10]) - 0) < 1e-6 || Math.abs(U.circMean([350, 10]) - 360) < 1e-6);
  assert.strictEqual(U.safeImg('data:image/jpeg;base64,AAAA'), 'data:image/jpeg;base64,AAAA');
  assert.strictEqual(U.safeImg('data:text/html;base64,AAAA'), '');
});

const mkHours = (date, f) => Array.from({ length: 24 }, (_, h) => Object.assign({ t: date + 'T' + String(h).padStart(2, '0') + ':00', date, h }, f(h)));

t('evaluateDay good window and bounds', () => {
  // houle ok de 8h a 11h (4 creneaux), vent ok partout
  const hrs = mkHours('2026-10-07', (h) => ({ wave: h >= 8 && h <= 11 ? 1.4 : 0.4, period: 11, waveDir: 290, wind: 10, windDir: 90 }));
  const d = F.evaluateDay('2026-10-07', hrs, {});
  assert.strictEqual(d.status, 'good');
  assert.deepStrictEqual(d.window, { from: 8, to: 12, len: 4 });
  assert.ok(Math.abs(d.stats.wave - 1.4) < 1e-9);
});

t('evaluateDay ignore les heures déjà passées (minHour)', () => {
  const hrs = mkHours('2026-10-07', (h) => ({ wave: h >= 7 && h <= 19 ? 1.4 : 0.4, period: 11, waveDir: 290, wind: 10, windDir: 90 }));
  assert.deepStrictEqual(F.evaluateDay('2026-10-07', hrs, {}).window, { from: 7, to: 20, len: 13 });
  const d17 = F.evaluateDay('2026-10-07', hrs, {}, 17); // 17 h : il reste 17, 18, 19
  assert.strictEqual(d17.status, 'good');
  assert.deepStrictEqual(d17.window, { from: 17, to: 20, len: 3 });
  const d19 = F.evaluateDay('2026-10-07', hrs, { minHours: 3 }, 19); // 1 heure restante : limite, plus « bon »
  assert.strictEqual(d19.status, 'maybe');
  const late = F.evaluateDay('2026-10-07', hrs, {}, 23); // plus rien dans la plage horaire
  assert.strictEqual(late.status, 'no');
  assert.strictEqual(late.fail, 'past');
  assert.strictEqual(late.window, null);
  assert.ok(late.stats && late.stats.wave > 1);
  assert.strictEqual(F.failText(late), 'journée terminée');
});

t('localNow et evaluateSpot : seul aujourd\'hui est coupé, selon l\'heure du spot', () => {
  // 2026-10-07 17:30 UTC ; spot à UTC+2 -> 19 h 30 le 7 octobre
  const now = Date.UTC(2026, 9, 7, 17, 30);
  assert.deepStrictEqual(F.localNow(7200, now), { date: '2026-10-07', h: 19 });
  assert.deepStrictEqual(F.localNow(-36000, now), { date: '2026-10-07', h: 7 }); // Hawaï
  assert.deepStrictEqual(F.localNow(36000, now), { date: '2026-10-08', h: 3 }); // Australie : déjà le lendemain
  assert.strictEqual(F.localNow(undefined, now), null);
  const good = (h) => ({ wave: h >= 7 && h <= 19 ? 1.4 : 0.4, period: 11, waveDir: 290, wind: 10, windDir: 90 });
  const hours = mkHours('2026-10-07', good).concat(mkHours('2026-10-08', good));
  const days = F.evaluateSpot({ hours, utcOffset: 7200 }, {}, now);
  assert.strictEqual(days[0].window.from, 19); // aujourd'hui : à partir de l'heure en cours
  assert.strictEqual(days[1].window.from, 7);  // demain : entier
  // sans décalage connu ou sans « now » : rien n'est coupé (comportement d'avant)
  assert.strictEqual(F.evaluateSpot({ hours }, {}, now)[0].window.from, 7);
  assert.strictEqual(F.evaluateSpot({ hours, utcOffset: 7200 }, {})[0].window.from >= 7, true);
  // le soir tard, « aujourd'hui » n'est plus un créneau : le verdict passe à demain
  require('../src/js/simple.js'); const SI = globalThis.Houle.simple;
  const night = F.evaluateSpot({ hours, utcOffset: 7200 }, {}, Date.UTC(2026, 9, 7, 21, 30)); // 23 h 30 sur place
  assert.strictEqual(night[0].fail, 'past');
  const v = SI.verdict(night);
  assert.strictEqual(v.level, 'go');
  assert.ok(v.detail.startsWith('demain'));
});

t('remainingIdx : heures d\'aujourd\'hui déjà passées ignorées (fiche d\'un point)', () => {
  require('../src/js/simple.js'); const SI = globalThis.Houle.simple;
  const t0 = Date.UTC(2026, 11, 26, 0, 0) / 1000, ts = Array.from({ length: 24 }, (_, i) => t0 + i * 3600), idx = ts.map((_, i) => i);
  const at = (h) => Date.UTC(2026, 11, 26, h, 0);
  assert.deepStrictEqual(SI.remainingIdx(ts, idx, at(20)), [20, 21, 22, 23]);
  assert.strictEqual(SI.remainingIdx(ts, idx, at(0)).length, 24, 'minuit : tout reste');
  assert.deepStrictEqual(SI.remainingIdx(ts, idx, at(23)), [23], 'l\'heure en cours reste');
  assert.deepStrictEqual(SI.remainingIdx(ts, idx, Date.UTC(2026, 11, 27, 0, 0)), [], 'journée terminée');
  assert.deepStrictEqual(SI.remainingIdx(ts, [3, 22], at(10)), [22], 'sous-ensemble d\'indices respecté');
});

t('evaluateDay maybe / no with reasons', () => {
  const one = mkHours('2026-10-07', (h) => ({ wave: h === 9 ? 1.2 : 0.3, period: 10, wind: 8, windDir: 90 }));
  assert.strictEqual(F.evaluateDay('2026-10-07', one, {}).status, 'maybe');
  const small = mkHours('2026-10-07', () => ({ wave: 0.3, period: 10, wind: 8, windDir: 90 }));
  const ds = F.evaluateDay('2026-10-07', small, {});
  assert.strictEqual(ds.status, 'no');
  assert.strictEqual(ds.fail, 'small');
  assert.ok(F.failText(ds).includes('trop petite'));
  const windy = mkHours('2026-10-07', () => ({ wave: 1.5, period: 10, wind: 40, windDir: 90 }));
  assert.strictEqual(F.evaluateDay('2026-10-07', windy, {}).fail, 'wind');
  const short = mkHours('2026-10-07', () => ({ wave: 1.5, period: 5, wind: 10, windDir: 90 }));
  assert.strictEqual(F.evaluateDay('2026-10-07', short, {}).fail, 'short');
});

t('evaluateDay wind direction window (circular)', () => {
  const hrs = mkHours('2026-10-07', () => ({ wave: 1.5, period: 10, wind: 10, windDir: 350 }));
  assert.strictEqual(F.evaluateDay('2026-10-07', hrs, { dirOn: true, dirFrom: 300, dirTo: 40 }).status, 'good');
  assert.strictEqual(F.evaluateDay('2026-10-07', hrs, { dirOn: true, dirFrom: 45, dirTo: 135 }).fail, 'dir');
});

t('evaluateDay respects hour range and minHours', () => {
  const hrs = mkHours('2026-10-07', (h) => ({ wave: h === 7 || h === 8 ? 1.5 : 0.2, period: 10, wind: 5, windDir: 0 }));
  assert.strictEqual(F.evaluateDay('2026-10-07', hrs, { hourFrom: 9 }).status, 'no');
  assert.strictEqual(F.evaluateDay('2026-10-07', hrs, { minHours: 3 }).status, 'maybe');
  assert.strictEqual(F.evaluateDay('2026-10-07', hrs, {}).status, 'good');
});

t('null data is not a match', () => {
  const hrs = mkHours('2026-10-07', () => ({ wave: null, period: null, wind: 5, windDir: 0 }));
  const d = F.evaluateDay('2026-10-07', hrs, {});
  assert.strictEqual(d.status, 'no');
  assert.strictEqual(d.fail, 'nodata');
});

t('alerts follow lead times', () => {
  const days = [];
  for (let i = 0; i < 8; i++) {
    const date = '2026-10-' + String(6 + i).padStart(2, '0');
    days.push({ date, status: i === 1 || i === 3 || i === 7 ? 'good' : 'no', window: { from: 8, to: 11, len: 3 }, stats: { wave: 1.4, period: 11, wind: 12, windDir: 90 } });

t('alerts: créneau limite seulement si l\'option est cochée', () => {
  const mk = (i, status, limit) => ({ date: '2026-10-' + String(6 + i).padStart(2, '0'), status, limit, window: { from: 8, to: 10, len: 2 }, stats: { wave: 1.2, period: 10, wind: 15, windDir: 90 } });
  const days = [mk(0, 'no'), mk(1, 'maybe', true), mk(2, 'maybe', false), mk(3, 'good', false)];
  const off = F.alertsFor({ id: 'a', name: 'Spot', rules: { leads: [1, 3] } }, days);
  assert.deepStrictEqual(off.map((x) => x.lead), [3]);
  const on = F.alertsFor({ id: 'a', name: 'Spot', rules: { leads: [1, 3], alertLimit: true } }, days);
  assert.deepStrictEqual(on.map((x) => x.lead).sort(), [1, 3]);
  const lim = on.find((x) => x.lead === 1);
  assert.strictEqual(lim.limit, true);
  assert.ok(F.alertText(lim).includes('créneau limite'));
  assert.ok(!F.alertText(on.find((x) => x.lead === 3)).includes('limite'));
  assert.strictEqual(F.alertsFor({ id: 'a', name: 'Spot', rules: { leads: [2], alertLimit: true } }, days).length, 0); // maybe sans orange : jamais d'alerte
});
  }
  const spot = { id: 's1', name: 'La Gravière', rules: { leads: [7, 3, 1, 0] } };
  const a = F.alertsFor(spot, days);
  assert.deepStrictEqual(a.map((x) => x.lead).sort(), [1, 3, 7]);
  assert.strictEqual(F.alertsFor({ id: 's2', name: 'x', rules: { leads: [0] } }, days).length, 0);
  assert.strictEqual(F.alertsFor({ id: 's3', name: 'x', rules: { leads: [1] } }, days).length, 1);
  assert.ok(F.alertText(a[0]).includes('La Gravière'));
});

t('withDefaults keeps leads array', () => {
  assert.deepStrictEqual(F.withDefaults({}).leads, [3, 1]);
  assert.deepStrictEqual(F.withDefaults({ leads: ['7', 0] }).leads, [7, 0]);
  assert.deepStrictEqual(F.withDefaults({ leads: [] }).leads, []);
});

t('accessibilité : nettoyage, niveau, jamais d\'invention', () => {
  assert.deepStrictEqual(AX.normalize({ pk: 'yes', sand: 'oui?', wc: '', walk: '120', x: 1 }), { pk: 'yes', walk: 120 });
  assert.deepStrictEqual(AX.normalize(null), {});
  assert.ok(!('walk' in AX.normalize({ walk: '' })) && !('walk' in AX.normalize({ walk: -5 })) && !('walk' in AX.normalize({ walk: 'abc' })));
  assert.strictEqual(AX.level(undefined), 'unknown');
  assert.strictEqual(AX.level({ pk: 'yes', sand: 'yes', path: 'yes' }), 'ok');
  assert.strictEqual(AX.level({ pk: 'yes' }), 'part', 'incomplet = pas « accessible »');
  assert.strictEqual(AX.level({ pk: 'yes', sand: 'part', path: 'yes' }), 'part');
  assert.strictEqual(AX.level({ pk: 'yes', sand: 'yes', path: 'no' }), 'no');
  assert.strictEqual(AX.level({ wc: 'yes' }), 'part');
  assert.strictEqual(AX.lines({}).find((l) => l.k === 'walk').value, 'non précisée');
  assert.strictEqual(AX.lines({ walk: 1500 }).find((l) => l.k === 'walk').value, '1,5 km');
});

t('accessibilité : lecture des données OpenStreetMap', () => {
  const lat = 48.5, lon = -4.6;
  const el = (tags, dlat = 0, dlon = 0) => ({ type: 'node', lat: lat + dlat, lon: lon + dlon, tags });
  assert.deepStrictEqual(AX.fromOsm([], lat, lon), {}, 'rien trouvé = rien inventé');
  assert.deepStrictEqual(AX.fromOsm(null, lat, lon), {});
  // parking PMR à 20 m : oui ; parking sans place PMR : pas de « non »
  assert.strictEqual(AX.fromOsm([el({ amenity: 'parking', 'capacity:disabled': '2' }, 0.0002)], lat, lon).pk, 'yes');
  assert.ok(!('pk' in AX.fromOsm([el({ amenity: 'parking' }, 0.0002)], lat, lon)));
  assert.ok(!('pk' in AX.fromOsm([el({ amenity: 'parking', 'capacity:disabled': '2' }, 0.01)], lat, lon)), 'parking trop loin (> 100 m)');
  // sanitaires, plage
  assert.strictEqual(AX.fromOsm([el({ amenity: 'toilets', wheelchair: 'yes' }, 0.002)], lat, lon).wc, 'yes');
  assert.strictEqual(AX.fromOsm([el({ amenity: 'toilets', wheelchair: 'no' }, 0.002)], lat, lon).wc, 'no');
  assert.ok(!('wc' in AX.fromOsm([el({ amenity: 'toilets' }, 0.002)], lat, lon)), 'toilettes sans tag wheelchair : inconnu');
  assert.strictEqual(AX.fromOsm([el({ natural: 'beach', wheelchair: 'limited' }, 0.001)], lat, lon).sand, 'part');
  // chemins : le plus prudent l'emporte ; escalier sans rampe = non
  const r = AX.fromOsm([{ type: 'way', center: { lat, lon }, tags: { highway: 'footway', wheelchair: 'yes' } }, { type: 'way', center: { lat: lat + 0.0003, lon }, tags: { highway: 'steps' } }], lat, lon);
  assert.strictEqual(r.path, 'no'); assert.strictEqual(r.osm, true);
  assert.ok(!('path' in AX.fromOsm([{ type: 'way', center: { lat, lon }, tags: { highway: 'steps', ramp: 'yes' } }], lat, lon)));
  assert.ok(!('osm' in AX.fromOsm([], lat, lon)));
  assert.ok(AX.buildQuery(lat, lon).indexOf('around:100,48.50000,-4.60000') !== -1);
});

t('classement des spots : disciplines multiples, à classer', () => {
  assert.deepStrictEqual(SC.discsOf({ disc: 'b' }), ['b']);
  {
    const c = { lat: 48.0, lon: -4.0 }, a = { id: 'a', lat: 48.5, lon: -4.0 }, b = { id: 'b', lat: 48.01, lon: -4.0 }, d = { id: 'd', lat: 47.0, lon: -4.0 };
    const src = [a, d, b];
    assert.deepStrictEqual(SC.sortByDistance(src, c).map((x) => x.id), ['b', 'a', 'd'], 'du plus proche au plus loin');
    assert.deepStrictEqual(src.map((x) => x.id), ['a', 'd', 'b'], 'liste d\'origine intacte');
    assert.deepStrictEqual(SC.sortByDistance(src, null).map((x) => x.id), ['a', 'd', 'b'], 'sans position : ordre inchangé');
    assert.deepStrictEqual(SC.sortByDistance([{ id: 'x', lat: 48, lon: -4.1 }, { id: 'y', lat: 48, lon: -4.1 }], c).map((x) => x.id), ['x', 'y'], 'égalité : ordre stable');
    assert.strictEqual(SC.fmtKm(0.35), '350 m'); assert.strictEqual(SC.fmtKm(0.001), '10 m');
    assert.strictEqual(SC.fmtKm(4.24), '4,2 km'); assert.strictEqual(SC.fmtKm(38.4), '38 km'); assert.strictEqual(SC.fmtKm(NaN), '');
  }
  assert.deepStrictEqual(SC.discsOf({ discs: ['l', 's', 'x'] }), ['s', 'l']);
  assert.deepStrictEqual(SC.discsOf({}), []);
  assert.strictEqual(SC.needsClass({ batch: 'imp-1', rules: { disc: 's' } }), true, 'importé, jamais classé : à classer même avec l\'ancien disc par défaut');
  assert.strictEqual(SC.needsClass({ rules: { disc: 's' } }), false, 'spot créé à la main');
  assert.strictEqual(SC.needsClass({ rules: { unclassified: true } }), true);
  assert.strictEqual(SC.needsClass({ batch: 'x', rules: { discs: ['b'] } }), false);
  const r = SC.classify({ unclassified: true, tide: 'low' }, ['l', 's']);
  assert.deepStrictEqual(r, { tide: 'low', discs: ['s', 'l'], disc: 's' });
  assert.throws(() => SC.classify({}, []), /au moins une/);
  assert.strictEqual(SC.toClassify([{ batch: 'a', rules: {} }, { rules: { disc: 's' } }]).length, 1);
});

t('spots à classer : mettre de côté (plus tard) et filtre par rayon', () => {
  const a = { id: 1, lat: 48, lon: -4, batch: 'x', rules: {} }, b = { id: 2, lat: -8, lon: 115, batch: 'x', rules: {} }, c = { id: 3, rules: { disc: 's' } };
  assert.strictEqual(SC.toClassify([a, b, c]).length, 2);
  const b2 = Object.assign({}, b, { rules: SC.setLater(b.rules, true) });
  assert.strictEqual(SC.isLater(b2), true);
  assert.strictEqual(SC.needsClass(b2), true, 'un spot mis de côté reste à classer pour la validation');
  assert.deepStrictEqual(SC.toClassify([a, b2, c]).map((s) => s.id), [1], 'mis de côté : hors de la liste à classer');
  assert.deepStrictEqual(SC.postponed([a, b2, c]).map((s) => s.id), [2]);
  assert.deepStrictEqual(SC.toClassify([a, b], (s) => SC.inRadius({ lat: 48.1, lon: -4.1 }, 50, s)).map((s) => s.id), [1], 'le rayon ne compte que les spots proches');
  assert.strictEqual(SC.isLater(c), false, 'un spot déjà classé n\'est jamais « de côté »');
  assert.strictEqual(SC.setLater(b2.rules, false).later, undefined);
  const cl = SC.classify(b2.rules, ['s']);
  assert.strictEqual(cl.later, undefined, 'classer un spot enlève « plus tard »');
  assert.strictEqual(SC.needsClass(Object.assign({}, b2, { rules: cl })), false);
});

t('rayon autour de moi', () => {
  const brest = { lat: 48.39, lon: -4.49 }, quimper = { lat: 47.99, lon: -4.1 }, bali = { lat: -8.7, lon: 115.1 };
  const d = SC.distKm(brest, quimper);
  assert.ok(d > 50 && d < 60, 'Brest-Quimper ~55 km : ' + d);
  assert.strictEqual(SC.inRadius(brest, 50, quimper), false);
  assert.strictEqual(SC.inRadius(brest, 100, quimper), true);
  assert.strictEqual(SC.inRadius(brest, 200, bali), false);
  assert.strictEqual(SC.inRadius(null, 50, bali), true, 'filtre éteint : tout passe');
});

const full = { disc: 's', discs: ['s'], waveMin: 1, waveMax: 2.5, periodMin: 9, windMax: 25, dirOn: true, dirFrom: 45, dirTo: 135, swellOn: true, swellFrom: 240, swellTo: 300, tideMin: -1, tideMax: 1.5 };
t('spot validé : nom, discipline, houle, vent, marée', () => {
  assert.deepStrictEqual(SC.missing({ name: 'Hossegor', rules: full }), []);
  assert.ok(SC.isValidated({ name: 'Hossegor', rules: full }));
  const m = SC.missing({ name: ' ', batch: 'b', rules: { disc: 's' } });
  assert.ok(m.indexOf('un nom') !== -1 && m.indexOf('la discipline') !== -1 && m.indexOf('la hauteur de marée (min et max)') !== -1 && m.indexOf('l\'orientation du vent') !== -1, m.join('|'));
  assert.ok(SC.missing({ name: 'x', rules: Object.assign({}, full, { dirOn: false }) }).indexOf('l\'orientation du vent') !== -1);
  assert.ok(SC.missing({ name: 'x', rules: Object.assign({}, full, { tideMin: 2, tideMax: 1 }) }).length === 1, 'marée min > max');
  assert.ok(SC.missing({ name: 'x', rules: Object.assign({}, full, { waveMin: 3 }) }).length === 1, 'houle min > max');
  assert.ok(!SC.missing({ name: 'x', rules: { disc: 's' } }).some((x) => x === 'un nom'));
});

t('suivi automatique : un spot juste consulté ne déclenche rien', () => {
  assert.strictEqual(SC.isFollowed({ name: 'x', quiet: true, rules: { disc: 's' } }), false, 'importé au repos, non validé');
  assert.strictEqual(SC.isFollowed({ name: 'x', quiet: true, rules: full }), true, 'validé : surveillé tout seul');
  assert.strictEqual(SC.isFollowed({ name: 'x', rules: { disc: 's' } }), true, 'spot créé à la main : comme avant');
});

t('marée : hauteur min et max dans l\'évaluation', () => {
  const hours = [];
  for (let h = 0; h < 24; h++) hours.push({ t: '2026-11-16T' + String(h).padStart(2, '0') + ':00', date: '2026-11-16', h, wave: 1.5, period: 11, waveDir: 270, wind: 10, windDir: 90, tide: h < 12 ? 0.5 : 3 });
  const base = { waveMin: 1, waveMax: 2.5, periodMin: 8, windMax: 25, hourFrom: 0, hourTo: 24 };
  const day = (r) => F.evaluateSpot({ hours }, Object.assign({}, base, r))[0];
  assert.strictEqual(day({}).status, 'good', 'sans fourchette de marée : pas de contrôle');
  const d = day({ tideMin: 0, tideMax: 1 });
  assert.strictEqual(d.status, 'good'); assert.ok(d.window && d.window.to <= 12, 'seule la marée basse convient');
  assert.strictEqual(day({ tideMin: 4, tideMax: 5 }).status, 'no');
  const noTide = hours.map((x) => Object.assign({}, x, { tide: null }));
  assert.strictEqual(F.evaluateSpot({ hours: noTide }, Object.assign({}, base, { tideMin: 4, tideMax: 5 }))[0].status, 'good', 'pas de donnée de marée : on ne bloque pas');
});

t('carte : centrage sur la partie visible', () => {
  const map = { left: 0, top: 0, right: 400, bottom: 300 };
  assert.deepStrictEqual(U.visibleShift(map, null), { dx: 0, dy: 0 });
  assert.deepStrictEqual(U.visibleShift(map, { left: 0, top: 400, right: 400, bottom: 700 }), { dx: 0, dy: 0 }, 'fiche hors de la carte');
  // téléphone : fiche pleine largeur qui mange le bas de la carte (à partir de y = 200) -> centre visible à y = 100, centre carte à 150
  assert.deepStrictEqual(U.visibleShift(map, { left: 8, top: 200, right: 392, bottom: 700 }), { dx: 0, dy: -50 });
  // ordinateur : fiche étroite à droite (à partir de x = 240) -> centre visible à x = 120, centre carte à 200
  assert.deepStrictEqual(U.visibleShift({ left: 0, top: 0, right: 800, bottom: 600 }, { left: 360, top: 100, right: 800, bottom: 600 }), { dx: -220, dy: 0 });
  // fiche à gauche
  assert.deepStrictEqual(U.visibleShift({ left: 0, top: 0, right: 800, bottom: 600 }, { left: 0, top: 100, right: 300, bottom: 600 }), { dx: 150, dy: 0 });
});

t('période : minimum ET maximum', () => {
  const hours = [];
  for (let h = 0; h < 24; h++) hours.push({ t: '2026-11-16T' + String(h).padStart(2, '0') + ':00', date: '2026-11-16', h, wave: 1.5, period: 18, waveDir: 270, wind: 10, windDir: 90 });
  const base = { waveMin: 1, waveMax: 2.5, periodMin: 8, windMax: 25, hourFrom: 0, hourTo: 24 };
  const day = (r) => F.evaluateSpot({ hours }, Object.assign({}, base, r))[0];
  assert.strictEqual(day({}).status, 'good', 'sans maximum : pas de limite (anciens spots inchangés)');
  assert.strictEqual(day({ periodMax: 0 }).status, 'good', '0 = pas de limite');
  assert.strictEqual(day({ periodMax: 16 }).status, 'no', 'période 18 s > max 16 s');
  assert.strictEqual(day({ periodMax: 16 }).fail, 'long');
  assert.strictEqual(day({ periodMax: 20 }).status, 'good');
  assert.ok(/trop longue/.test(F.failText(day({ periodMax: 16 }))));
  /* période proche de la plage voulue (fiche d'un spot) */
  assert.strictEqual(F.periodTag(15.5, { periodMin: 10, periodMax: 16 }), 'edge', 'à 0,5 s du max : limite');
  assert.strictEqual(F.periodTag(13, { periodMin: 10, periodMax: 16 }), '', 'au milieu : rien');
  assert.strictEqual(F.periodTag(17, { periodMin: 10, periodMax: 16 }), 'out', 'au-dessus du max');
  assert.strictEqual(F.periodTag(7, { periodMin: 10, periodMax: 16 }), 'out', 'sous le min');
  assert.strictEqual(F.periodTag(12, { periodMin: 8, periodMax: 0 }), '', 'sans max : pas de limite haute');
  assert.strictEqual(F.periodTag(null, { periodMin: 8, periodMax: 16 }), '', 'pas de période : rien');
  assert.strictEqual(F.periodTag(NaN, { periodMin: 8, periodMax: 16 }), '');
  assert.strictEqual(F.periodRange({ periodMin: 10, periodMax: 16 }), '10–16 s');
  assert.strictEqual(F.periodRange({ periodMin: 8, periodMax: 0 }), '≥ 8 s');
  assert.strictEqual(F.periodRange({ periodMin: 0, periodMax: 14 }), '≤ 14 s');
  assert.strictEqual(F.periodRange({ periodMin: 0, periodMax: 0 }), '');
});

t('accessibilité de l\'appli : réglages et texte parlé', () => {
  assert.deepStrictEqual(AY.normalize(null), AY.DEFAULTS);
  assert.strictEqual(AY.normalize({ text: 7 }).text, 0);
  assert.strictEqual(AY.normalize({ text: 2, voice: 'oui' }).voice, false);
  assert.strictEqual(AY.anyOn(AY.normalize({ voice: true })), true);
  assert.strictEqual(AY.compassWords('NNE'), 'nord-nord-est');
  assert.strictEqual(AY.compassWords('O'), 'ouest');
  assert.strictEqual(AY.metres(1.5), '1,5 mètre'); assert.strictEqual(AY.metres(2), '2,0 mètres');
  const spot = { name: 'La Torche', rules: full };
  const days = [{ date: '2026-11-18', status: 'good', window: { from: 8, to: 12, len: 4 }, stats: { wave: 1.6, period: 11.2, wind: 12, windDir: 67 } }];
  const txt = AY.spotSpeech(spot, days);
  assert.ok(/La Torche\./.test(txt) && /Discipline : surf/.test(txt) && /Spot validé/.test(txt) && /kilomètres par heure/.test(txt) && /Accessibilité non précisée/.test(txt), txt);
  assert.ok(/pas encore validé/.test(AY.spotSpeech({ name: 'Z', batch: 'b', rules: {} }, [])) && /Prévision pas encore chargée/.test(AY.spotSpeech(spot, null)));
  assert.strictEqual(AY.alertsSpeech([]), 'Aucune alerte pour le moment.');
  assert.ok(/^1 alerte\./.test(AY.alertsSpeech([{ spotName: 'A', date: '2026-11-18', window: { from: 8, to: 12 }, stats: { wave: 1.6 } }])));
});

(async () => {
  assert.deepStrictEqual(AX.merge({ pk: 'no' }, { pk: 'yes', wc: 'yes', osm: true }), { pk: 'no', wc: 'yes' });
  const ok = await AX.lookupOsm(48.5, -4.6, async () => ({ ok: true, status: 200, json: async () => ({ elements: [{ type: 'node', lat: 48.5, lon: -4.6, tags: { amenity: 'toilets', wheelchair: 'yes' } }] }) }));
  assert.strictEqual(ok.wc, 'yes');
  await assert.rejects(AX.lookupOsm(48.5, -4.6, async () => ({ ok: false, status: 429 })), /sollicité/);
  await assert.rejects(AX.lookupOsm(48.5, -4.6, async () => ({ ok: false, status: 500 })), /indisponible/);
  console.log('ok  accessibilité : fusion et appel réseau simulé');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });

(async () => {
  const calls = [];
  const mkTimes = () => { const a = []; for (let d = 0; d < 8; d++) for (let h = 0; h < 24; h++) a.push('2026-10-' + String(6 + d).padStart(2, '0') + 'T' + String(h).padStart(2, '0') + ':00'); return a; };
  const times = mkTimes();
  const fake = async (url) => {
    calls.push(url);
    if (url.includes('marine-api')) return { ok: true, json: async () => ({ hourly: { time: times, wave_height: times.map(() => 1.3), wave_period: times.map(() => 10), wave_direction: times.map(() => 280) } }) };
    return { ok: true, json: async () => ({ hourly: { time: times, wind_speed_10m: times.map(() => 12), wind_direction_10m: times.map(() => 90) } }) };
  };
  const fc = await F.fetchForecast(43.4812, -1.5568, { fetch: fake });
  assert.strictEqual(fc.hours.length, 192);
  assert.strictEqual(fc.hours[30].date, '2026-10-07');
  assert.strictEqual(fc.hours[30].h, 6);
  assert.ok(calls[0].includes('marine-api.open-meteo.com') && calls[0].includes('wave_height%2Cwave_period%2Cwave_direction') && calls[0].includes('forecast_days=8') && calls[0].includes('cell_selection=sea'));
  assert.ok(calls[1].includes('wind_speed_unit=kmh') && calls[1].includes('wind_speed_10m%2Cwind_direction_10m'));
  const days = F.evaluateSpot(fc, {});
  assert.strictEqual(days.length, 8);
  assert.ok(days.every((d) => d.status === 'good'));
  n++; console.log('ok  fetchForecast + evaluateSpot with fake API');

  const nodata = async (url) => ({ ok: true, json: async () => ({ hourly: { time: times, wave_height: times.map(() => null), wind_speed_10m: times.map(() => 5) } }) });
  await assert.rejects(() => F.fetchForecast(48, 2, { fetch: nodata }), /Pas de données de houle/);
  const bad = async () => ({ ok: false, status: 400, json: async () => ({ reason: 'Latitude must be in range' }) });
  await assert.rejects(() => F.fetchForecast(48, 2, { fetch: bad }), /Latitude must be/);
  n++; console.log('ok  error handling');
  // direction de la houle + emoji
  const mk = (dir) => { const hs = []; for (let h = 8; h < 18; h++) hs.push({ h, wave: 1.5, period: 11, wind: 10, windDir: 90, waveDir: dir }); return hs; };
  assert.strictEqual(F.evaluateDay('2026-10-14', mk(280), { swellOn: true, swellFrom: 240, swellTo: 320 }).status, 'good');
  const wrong = F.evaluateDay('2026-10-14', mk(100), { swellOn: true, swellFrom: 240, swellTo: 320 });
  assert.strictEqual(wrong.status, 'no'); assert.strictEqual(wrong.fail, 'swelldir');
  assert.ok(F.failText(wrong).includes('houle mal orientée'));
  assert.strictEqual(F.evaluateDay('2026-10-14', mk(10), { swellOn: true, swellFrom: 330, swellTo: 40 }).status, 'good'); // plage qui passe par le nord
  assert.strictEqual(F.evaluateDay('2026-10-14', mk(100), {}).status, 'good'); // sans limite : toutes directions
  assert.strictEqual(F.swellEmoji([{ waveMax: 0.3 }]).emoji, '💤');
  assert.strictEqual(F.swellEmoji([{ waveMax: 0.7 }]).emoji, '〰️');
  assert.strictEqual(F.swellEmoji([{ waveMax: 1.2 }]).emoji, '🌊');
  assert.strictEqual(F.swellEmoji([{ waveMax: 2.2 }]).emoji, '🔥');
  assert.strictEqual(F.swellEmoji([{ waveMax: 3.4 }]).emoji, '⚠️');
  assert.strictEqual(F.swellEmoji([{ waveMax: 0.2 }, { waveMax: 0.2 }, { waveMax: 1.9 }, { waveMax: 5 }]).emoji, '🔥'); // seulement 3 jours
  n++; console.log('ok  swell direction + emoji');
  // mode Conditions : grille, requête groupée, masque terre/mer, marée
  require('../src/js/conditions.js');
  const Cd = Houle.cond;
  const g1 = Cd.gridFor({ south: 43, west: -2.5, north: 44.5, east: -0.5 }, 8, 48);
  assert.ok(g1.lats.length * g1.lons.length <= 48 && g1.lats.length >= 2 && g1.lons.length >= 2);
  const g1b = Cd.gridFor({ south: 43.1, west: -2.4, north: 44.4, east: -0.6 }, 8, 48);
  assert.strictEqual(g1b.step, g1.step); // des zones voisines partagent le même réseau (cache réutilisable)
  const gw = Cd.gridFor({ south: -60, west: -170, north: 70, east: 170 }, 8, 48);
  assert.ok(gw.lats.length * gw.lons.length <= 48 || gw.step === 10);
  assert.ok(gw.lats.every((y) => y >= -85 && y <= 85));
  assert.strictEqual(Cd.normLon(190), -170); assert.strictEqual(Cd.normLon(-181), 179);
  const T0 = 1760400000, ts = Array.from({ length: 72 }, (_, i) => T0 + i * 3600);
  const urls = [];
  const multi = async (url) => {
    urls.push(url);
    const lats = decodeURIComponent(url.match(/latitude=([^&]+)/)[1]).split(',').map(Number);
    const marine = url.includes('marine-api');
    const out = lats.map((la, k) => marine
      ? { latitude: la, longitude: k === 1 ? 5 : -1.6, hourly: { time: ts, wave_height: ts.map(() => 1.4), wave_period: ts.map(() => 9), wave_direction: ts.map(() => 280), swell_wave_height: ts.map(() => null), swell_wave_period: ts.map(() => null), swell_wave_direction: ts.map(() => null), sea_level_height_msl: ts.map((_, i) => Math.sin(i / 12.42 * 2 * Math.PI)) } }
      : { latitude: la, longitude: -1.6, hourly: { time: ts, wind_speed_10m: ts.map(() => 20), wind_direction_10m: ts.map(() => 90) } });
    return { ok: true, status: 200, json: async () => (out.length === 1 ? out[0] : out) };
  };
  const recs = await Cd.fetchPoints([{ lat: 43.5, lon: -1.6, step: 0.5 }, { lat: 43.5, lon: -1.0, step: 0.5 }, { lat: 44, lon: -1.6, step: 0.5 }], { fetch: multi });
  assert.strictEqual(urls.length, 2); // une requête houle + une requête vent pour tous les points
  assert.ok(urls[0].includes('43.500%2C43.500%2C44.000') || urls[0].includes('43.500,43.500,44.000'));
  assert.ok(urls[0].includes('timeformat=unixtime') && urls[0].includes('cell_selection=sea'));
  assert.strictEqual(recs[0].sea, true); assert.strictEqual(recs[1].sea, false); // case de houle trop loin : c'est la terre
  const a0 = Cd.at(recs[0], (T0 + 5 * 3600) * 1000);
  assert.strictEqual(a0.height, 1.4); assert.strictEqual(a0.wind, 20); assert.strictEqual(a0.swell, false);
  assert.strictEqual(Cd.at(recs[0], (T0 - 7200) * 1000), null);
  const ti = Cd.tideInfo(recs[0], 2);
  assert.strictEqual(ti.rising, true); assert.strictEqual(ti.ext.type, 'high');
  assert.ok(Math.abs(ti.ext.i - 3) <= 1); // pleine mer vers 3,1 h
  const ti2 = Cd.tideInfo(recs[0], 5); assert.strictEqual(ti2.rising, false); assert.strictEqual(ti2.ext.type, 'low');
  // la houle principale (swell) est préférée à la houle totale quand elle existe
  const rs = Cd.buildRecord({ lat: 1, lon: 1 }, { latitude: 1, longitude: 1, hourly: { time: ts, wave_height: ts.map(() => 2), swell_wave_height: ts.map(() => 1.1), swell_wave_period: ts.map(() => 13), swell_wave_direction: ts.map(() => 300) } }, null);
  assert.strictEqual(Cd.at(rs, T0 * 1000).height, 1.1); assert.strictEqual(Cd.at(rs, T0 * 1000).period, 13);
  assert.deepStrictEqual(Cd.windColor(0), Cd.WIND_STOPS[0][1]); assert.deepStrictEqual(Cd.windColor(500), Cd.WIND_STOPS[Cd.WIND_STOPS.length - 1][1]);
  // un échec de la houle n'empêche pas d'afficher le vent
  const half = async (url) => (url.includes('marine-api') ? { ok: false, status: 429, json: async () => ({}) } : multi(url));
  const rh = await Cd.fetchPoints([{ lat: 43.5, lon: -1.6, step: 0.5 }], { fetch: half });
  assert.strictEqual(rh[0].sea, false); assert.strictEqual(Cd.at(rh[0], T0 * 1000).wind, 20);
  const bothFail = async () => ({ ok: false, status: 429, json: async () => ({}) });
  await assert.rejects(() => Cd.fetchPoints([{ lat: 1, lon: 1 }], { fetch: bothFail }), /Trop de requêtes/);
  n++; console.log('ok  conditions grid / batch fetch / tide');
  // import de lieux Google Maps : KML, GeoJSON (Takeout), CSV, KMZ, doublons
  require('../src/js/import-parse.js');
  const Im = Houle.importer;
  const kml = '<?xml version="1.0"?><kml><Document><Placemark><name>La Gravière</name><description><![CDATA[Beach <b>break</b><br>Parking &amp; accès]]></description><Point><coordinates>-1.4488,43.5512,0</coordinates></Point></Placemark><Placemark><name>Un tracé</name><LineString><coordinates>1,2,0 3,4,0</coordinates></LineString></Placemark><Placemark><name>Sans nom</name><Point><coordinates> 2.5 , 48.1 </coordinates></Point></Placemark><Placemark><name>Hors limites</name><Point><coordinates>400,95,0</coordinates></Point></Placemark></Document></kml>';
  const rk = Im.parseKml(kml);
  assert.strictEqual(rk.total, 4); assert.strictEqual(rk.items.length, 2); assert.strictEqual(rk.notPoint, 1); assert.strictEqual(rk.noCoords, 1);
  assert.strictEqual(rk.items[0].name, 'La Gravière'); assert.strictEqual(rk.items[0].lat, 43.5512); assert.strictEqual(rk.items[0].lon, -1.4488);
  assert.strictEqual(rk.items[0].notes, 'Beach break\nParking & accès');
  const takeout = { type: 'FeatureCollection', features: [
    { type: 'Feature', geometry: { type: 'Point', coordinates: [-1.5, 43.6] }, properties: { Title: 'Spot A', Location: { Address: '64200 Biarritz' } } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [0, 0] }, properties: { Title: 'Spot B', 'Google Maps URL': 'https://www.google.com/maps/place/B/@47.5,-3.1,17z/data=!3m1!4b1!4m5!3m4!1s0x0:0x0!8m2!3d47.51234!4d-3.12345' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [0, 0] }, properties: { Title: 'Perdu', 'Google Maps URL': 'https://maps.google.com/?cid=123456' } } ] };
  const rg = Im.parseGeoJson(takeout);
  assert.strictEqual(rg.items.length, 2); assert.strictEqual(rg.noCoords, 1); assert.strictEqual(rg.items[1].lat, 47.51234); assert.strictEqual(rg.items[1].lon, -3.12345);
  assert.ok(rg.items[0].notes.includes('Biarritz'));
  const csv = 'Title,Note,URL,Comment\n"Spot, avec virgule","ma note","https://www.google.com/maps/place/x/@44.1,-1.2,15z",\nSans lien,,,\n';
  const rc = Im.parseCsv(csv); assert.strictEqual(rc.items.length, 1); assert.strictEqual(rc.items[0].name, 'Spot, avec virgule'); assert.strictEqual(rc.items[0].lat, 44.1); assert.strictEqual(rc.noCoords, 1);
  const rc2 = Im.parseCsv('nom;latitude;longitude\nAnse;47,25;-2,5\n'); assert.strictEqual(rc2.items[0].lat, 47.25); assert.strictEqual(rc2.items[0].lon, -2.5);
  // KMZ : zip fabriqué à la main (méthode deflate)
  const zlib = require('zlib');
  const raw = Buffer.from(kml), def = zlib.deflateRawSync(raw), nm = Buffer.from('doc.kml');
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(def.length, 18); lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(nm.length, 26);
  const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(8, 10); cd.writeUInt32LE(def.length, 20); cd.writeUInt32LE(raw.length, 24); cd.writeUInt16LE(nm.length, 28); cd.writeUInt32LE(0, 42);
  const cdOff = lh.length + nm.length + def.length;
  const eo = Buffer.alloc(22); eo.writeUInt32LE(0x06054b50, 0); eo.writeUInt16LE(1, 8); eo.writeUInt16LE(1, 10); eo.writeUInt32LE(cd.length + nm.length, 12); eo.writeUInt32LE(cdOff, 16);
  const kmz = Buffer.concat([lh, nm, def, cd, nm, eo]);
  const rz = await Im.parseFile(kmz.buffer.slice(kmz.byteOffset, kmz.byteOffset + kmz.length), 'carte.kmz');
  assert.strictEqual(rz.format, 'KML'); assert.strictEqual(rz.items.length, 2);
  const ab = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  const rj = await Im.parseFile(ab(Buffer.from(JSON.stringify(takeout))), 'Lieux.json'); assert.strictEqual(rj.format, 'GeoJSON');
  await assert.rejects(() => Im.parseFile(ab(Buffer.from('{ pas du json')), 'x.json'), /JSON/);
  // doublons
  const dd = Im.markDuplicates([{ name: 'La Gravière', lat: 43.55121, lon: -1.44881 }, { name: 'Autre', lat: 10, lon: 10 }, { name: 'Autre', lat: 10.0001, lon: 10 }], [{ name: 'Gravière', lat: 43.5512, lon: -1.4488 }]);
  assert.ok(dd[0].dup && /Déjà/.test(dd[0].dup)); assert.ok(!dd[1].dup); assert.ok(/Doublon/.test(dd[2].dup));
  n++; console.log('ok  import KML / GeoJSON / CSV / KMZ / duplicates');
  // import : lieux sans coordonnées retrouvés par leur nom (service simulé, jamais le vrai)
  {
    assert.strictEqual(Im.nameFromUrl('https://www.google.com/maps/place/Plage+de+la+Gu%C3%A9rite/data=!4m2'), 'Plage de la Guérite');
    assert.strictEqual(Im.nameFromUrl('https://www.google.com/maps/place/43.5,-1.4/'), '');
    const rp = Im.parseCsv('Title,Note,URL\nLa Torche,ok,\n,,https://www.google.com/maps/place/Pointe+de+la+Torche/data=!4m2\nPerdu,,\n');
    assert.strictEqual(rp.items.length, 0); assert.strictEqual(rp.noCoords, 3); assert.strictEqual(rp.pending.length, 3);
    assert.strictEqual(rp.pending[1].name, 'Pointe de la Torche');
    const calls = [];
    const fake = async (u) => { calls.push(u); const q = decodeURIComponent(u.split('q=')[1]); return { ok: true, status: 200, json: async () => (/Perdu/.test(q) ? [] : [{ lat: '47.8', lon: '-4.35', display_name: 'Pointe, Finistère' }]) }; };
    let slept = 0;
    const ro = await Im.resolvePending(rp.pending, { fetch: fake, sleep: async (ms) => { slept += ms; } });
    assert.strictEqual(ro.found.length, 2); assert.strictEqual(ro.notFound, 1); assert.strictEqual(calls.length, 3); assert.ok(slept >= 2200, 'au moins 1,1 s entre deux demandes');
    assert.strictEqual(ro.found[0].lat, 47.8); assert.ok(/trouvée par le nom/.test(ro.found[0].guessed));
    assert.ok(rp.pending.every((p) => p.tried), 'lieux déjà cherchés non redemandés');
    // limite 429 : on s'arrête tout de suite, sans nouvel essai
    const rp2 = Im.parseCsv('Title\nA\nB\nC\n'); let c2 = 0;
    const lim = async () => { c2++; return { ok: false, status: 429, json: async () => ({}) }; };
    const r429 = await Im.resolvePending(rp2.pending, { fetch: lim, sleep: async () => {} });
    assert.strictEqual(r429.stoppedBy, 'blocked'); assert.strictEqual(c2, 1); assert.strictEqual(r429.found.length, 0);
    const rm = await Im.resolvePending(Im.parseCsv('Title\n' + Array.from({ length: 60 }, (_, i) => 'L' + i).join('\n') + '\n').pending, { fetch: fake, sleep: async () => {} });
    assert.strictEqual(rm.total, 40, 'maximum 40 par lancement');
    n++; console.log('ok  import : lieux sans coordonnées (recherche par nom, limite 429)');
  }
  // ---- exposition d'un spot d'après un trait de côte (côte fictive)
  {
    const X = require('../tools/exposure-core.js');
    require('../src/js/exposure.js');
    const E = globalThis.Houle.exposure;
    const rect = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]];
    // terre à l'est du méridien 0 : plage face à l'ouest ; 
    const gj = { type: 'FeatureCollection', features: [
      { type: 'Feature', geometry: { type: 'Polygon', coordinates: [rect(0, 40, 5, 50)] } },
    ] };
    const seg = X.segmentsOf(X.ringsFromGeoJSON(gj));
    const r = X.computeExposure(seg, 45, -0.0005); // plage à l'ouest de la côte (terre en x > 0)
    assert.ok(r.o, 'fenêtre trouvée');
    const arc = (d) => F.inArc(d, r.o[0], r.o[1]);
    assert.ok(arc(270) && arc(240) && arc(300), 'ouest ouvert');
    assert.ok(!arc(90) && !arc(60), 'est (terre) fermé');
    assert.ok(r.width >= 150 && r.width <= 200, 'ouverture d\'environ 180° : ' + r.width);
    assert.ok(r.w && F.inArc(90, r.w[0], r.w[1]), 'vent offshore = venant de la terre (est)');
    assert.strictEqual(r.f.length, 36);
    assert.ok(r.f[27] >= 80 && r.f[9] < 15);
    // une île juste au large masque une partie de l'ouest
    const gj2 = { type: 'Polygon', coordinates: [rect(0, 40, 5, 50), rect(-0.35, 44.9, -0.2, 45.1)] };
    const seg2 = X.segmentsOf(X.ringsFromGeoJSON(gj2));
    // (anneau 2 = trou en parité : on teste plutôt une vraie île séparée)
    const gj3 = { type: 'MultiPolygon', coordinates: [[rect(0, 40, 5, 50)], [rect(-0.35, 44.9, -0.2, 45.1)]] };
    const r3 = X.computeExposure(X.segmentsOf(X.ringsFromGeoJSON(gj3)), 45, -0.0005);
    assert.ok(r3.f[27] < 20, 'île à 20 km plein ouest : houle masquée (' + r3.f[27] + ' km)');
    assert.ok(r3.f[22] >= 80, 'houle d\'ouest-sud-ouest passe');
    // spot sur une île entière : ouvert de tous côtés
    const isl = X.computeExposure(X.segmentsOf(X.ringsFromGeoJSON({ type: 'Polygon', coordinates: [rect(10, 10, 10.02, 10.02)] })), 10.01, 10.01);
    assert.deepStrictEqual(isl.o, [0, 360]);
    // spot dans un lac / baie fermée : rien d'ouvert
    const ring = { type: 'Polygon', coordinates: [rect(-3, 42, 3, 48), rect(-0.3, 44.8, 0.3, 45.2)] };
    assert.strictEqual(X.computeExposure(X.segmentsOf(X.ringsFromGeoJSON(ring)), 45, 0.28).o, null);
    // côté appli : atténuation
    const ex = { o: r.o, w: r.w, f: r.f };
    assert.strictEqual(E.factor(ex, 270), 1);
    assert.ok(E.factor(ex, 90) <= 0.2 && E.factor(ex, 90) >= 0.15);
    assert.strictEqual(E.factor(null, 90), 1);
    const hrs = [{ wave: 2, waveDir: 270 }, { wave: 2, waveDir: 90 }, { wave: null, waveDir: 90 }];
    const at = E.attenuate(hrs, ex);
    assert.strictEqual(at[0].wave, 2); assert.ok(at[1].wave < 0.5 && at[1].shelter < 1); assert.strictEqual(at[2].wave, null);
    assert.strictEqual(hrs[1].wave, 2, 'copie, pas de modification');
    assert.strictEqual(E.attenuate(hrs, null), hrs);
    assert.strictEqual(E.lookup(45, 0.001, { '45.0000,0.0010': ex }), ex);
    assert.strictEqual(E.lookup(1, 1, {}), null);
    // diffraction : derrière l'île (ouest), la houle longue passe mieux que la courte ; loin de l'ombre, rien ne change
    const ex3 = { o: r3.o, w: r3.w, f: r3.f };
    const fShort = E.factor(ex3, 275, 6), fLong = E.factor(ex3, 275, 16);
    assert.ok(fLong > fShort, 'houle longue contourne mieux : ' + fLong + ' > ' + fShort);
    assert.ok(fShort < 0.8 && fShort >= 0.15, 'ombre de l\'île : atténuée mais pas annulée (' + fShort + ')');
    assert.strictEqual(E.factor(ex3, 225, 12), 1, 'direction bien ouverte : 100 %');
    assert.ok(E.factor(ex3, 245, 12) > E.factor(ex3, 275, 12), 'plus près de l\'ouverture = plus de houle');
    assert.ok(E.factor(ex3, 90, 16) <= 0.2, 'côté terre : toujours fermé, même en houle longue');
    assert.strictEqual(E.factor(ex3, 275), E.factor(ex3, 275, 10), 'période inconnue = 10 s');
    const at3 = E.attenuate([{ wave: 2, waveDir: 275, period: 16 }, { wave: 2, waveDir: 275, period: 6 }], ex3);
    assert.ok(at3[0].wave > at3[1].wave, 'attenuate tient compte de la période');
    n++; console.log('ok  exposition : fenêtre, île, lac, atténuation');
  }
  {
    // énergie (kJ) : ρ·g²·H²·T²/(32π) par train de vagues, additive
    require('../src/js/conditions.js');
  const K = globalThis.Houle.cond;
    assert.ok(Math.abs(K.energy(1, 10) - 98.1) < 1, 'énergie 1 m 10 s ≈ 98 kJ');
    assert.ok(Math.abs(K.energy(2, 12) - 565) < 3, 'énergie 2 m 12 s ≈ 565 kJ');
    assert.strictEqual(K.energy(null, 10), null);
    assert.ok(Math.abs(K.power(2, 12) - 23.52) < 0.01, 'puissance 0,49·H²·T inchangée');
    n++; console.log('ok  énergie en kJ');
  }
  {
    // marée : extrema d'une onde de 12,42 h, heure affinée à la minute près
    const K = globalThis.Houle.cond, T = 12.42 * 3600, t = Array.from({ length: 48 }, (_, i) => 1000000 + i * 3600);
    const tide = t.map((x) => 2 * Math.cos(((x - 1000000 - 3.3 * 3600) * 2 * Math.PI) / T));
    const ex = K.tideExtremes(t, tide);
    assert.strictEqual(ex[0].type, 'high');
    assert.ok(Math.abs(ex[0].t - (1000000 + 3.3 * 3600)) < 600, 'pleine mer à ~10 min près : ' + (ex[0].t - 1000000 - 3.3 * 3600));
    assert.ok(Math.abs(ex[0].h - 2) < 0.05);
    assert.ok(ex.some((e) => e.type === 'low') && ex.length >= 6);
    assert.deepStrictEqual(K.tideExtremes(t, null), []);
    n++; console.log('ok  marée : pleines et basses mers');
  }
  {
    // données mondiales : le vent suffit pour démarrer, la houle arrive ensuite sans bloquer
    require('../src/js/global.js');
    const G = globalThis.Houle.global, zlib = require('zlib');
    const gz = (arr) => zlib.gzipSync(Buffer.from(new Int16Array(arr).buffer));
    const grid = (nv, fill) => new Array(2 * nv * 2 * 2).fill(fill); // 2 pas x 3 variables x 2 x 2
    const info = { hours: [0, 3], la0: 40, dla: 1, lo0: 0, dlo: 1, ny: 2, nx: 2, scale: [10, 10, 10] };
    const meta = { cycle: '2026-11-14T00:00:00Z', t0: 1800000000, nodata: -32768, wind: Object.assign({ file: 'w.bin.gz' }, info), wave: Object.assign({ file: 'v.bin.gz' }, info), pres: { file: 'p.json' } };
    let releaseWave; const waveGate = new Promise((r) => { releaseWave = r; });
    const files = { 'meta.json': () => new Response(JSON.stringify(meta)), 'w.bin.gz': () => new Response(gz(grid(3, 50))), 'v.bin.gz': async () => { await waveGate; return new Response(gz(grid(3, 20))); }, 'p.json': () => new Response(JSON.stringify({ hours: [0], steps: [] })) };
    const fake = async (u) => { const k = u.replace(/^.*\//, '').replace(/\?.*$/, ''); return files[k](); };
    let updates = 0; G.onUpdate = () => { updates++; };
    const ok = await G.load({ fetch: fake, url: 'http://x/' });
    assert.strictEqual(ok, true, 'vent prêt sans attendre la houle');
    assert.strictEqual(G.waveReady, false);
    const r0 = G.records([{ lat: 40.5, lon: 0.5 }])[0];
    assert.ok(r0.wind[0] > 0 && r0.sea === false, 'vent seul : pas de mer, pas de plantage');
    releaseWave(); await new Promise((r) => setTimeout(r, 50));
    assert.strictEqual(G.waveReady, true); assert.strictEqual(updates, 1, 'notification quand la houle arrive');
    const r1 = G.records([{ lat: 40.5, lon: 0.5 }])[0];
    assert.ok(r1.sea && r1.wave[0] > 1.9 && r1.wave[0] < 2.1, 'houle ensuite : ' + r1.wave[0]);
    n++; console.log('ok  carte mondiale : vent d\'abord, houle ensuite');
  }
  {
    // secteurs vert / orange / rouge
    require('../src/js/sectors.js');
    const SE = globalThis.Houle.sectors;
    const seg = SE.segments({ from: 200, to: 260, orL: 20, orR: 0 });
    assert.deepStrictEqual(seg.map((x) => x.cls), ['green', 'orange', 'red']);
    assert.deepStrictEqual([seg[0].a, seg[0].b, seg[1].a, seg[1].b], [200, 260, 180, 200]);
    assert.strictEqual(seg[2].b - seg[2].a, 360 - 60 - 20);
    assert.deepStrictEqual(SE.segments({ from: 0, to: 0, orL: 30, orR: 30 }).map((x) => x.cls), ['green'], 'from = to : tout vert');
    // poignées
    let m = { from: 200, to: 260, orL: 0, orR: 0 };
    m = SE.drag(m, 'orL', 170); assert.strictEqual(m.orL, 30);
    m = SE.drag(m, 'orR', 290); assert.strictEqual(m.orR, 30);
    m = SE.drag(m, 'orL', 230); assert.strictEqual(m.orL, 0, 'poignée orange ramenée dans le vert : fermé');
    m = SE.drag(m, 'to', 280); assert.strictEqual(m.to, 280); assert.strictEqual(m.orR, 30);
    assert.strictEqual(SE.drag({ from: 200, to: 260, orL: 0, orR: 0 }, 'to', 202).to, 260, 'vert trop étroit refusé');
    // coherence avec l'évaluation
    const F = globalThis.Houle.forecast;
    [185, 195, 205, 255, 265, 290].forEach((d) => {
      const c = F.arcClass(d, 200, 260, 20, 10);
      const inSeg = SE.segments({ from: 200, to: 260, orL: 20, orR: 10 }).find((x) => { const dd = SE.mod(d - x.a); return dd <= x.b - x.a; });
      assert.strictEqual(inSeg.cls, c, 'même couleur pour ' + d);
    });
    // départ d'après la côte : fenêtre 100° -> vert central 60°, orange 20° de chaque côté
    const st = SE.starter([180, 280], [60, 160]);
    assert.deepStrictEqual(st.swell, { from: 200, to: 260, orL: 20, orR: 20 });
    assert.deepStrictEqual(st.wind, { from: 60, to: 160, orL: 30, orR: 30 });
    assert.strictEqual(SE.starter([0, 360], null).swell.to, 0);
    assert.ok(SE.describe({ from: 200, to: 260, orL: 20, orR: 0 }).indexOf('orange après : fermé') > 0);
    n++; console.log('ok  secteurs vert / orange / rouge');
  }
  {
    // eau en mètres : calage + niveau de marée du modèle
    const F = globalThis.Houle.forecast;
    const hrs = (tide) => Array.from({ length: 14 }, (_, i) => ({ h: 7 + i, wave: 1.5, period: 10, wind: 10, windDir: 90, waveDir: 230, tide }));
    const R = { waterRef: 3, waterMin: 2, waterMax: 5, minHours: 2, waveMin: 1, waveMax: 3 };
    assert.strictEqual(F.evaluateDay('2026-01-01', hrs(1), R).status, 'good');   // 3 + 1 = 4 m d'eau
    assert.strictEqual(F.evaluateDay('2026-01-01', hrs(-2), R).status, 'no');    // 3 - 2 = 1 m : trop peu
    assert.strictEqual(F.evaluateDay('2026-01-01', hrs(-2), R).fail, 'water');
    const SC = globalThis.Houle.spotclass;
    const base = { name: 'x', rules: { discs: ['s'], waveMin: 1, waveMax: 2, periodMin: 8, windMax: 20, swellOn: true, swellFrom: 200, swellTo: 260, dirOn: true, dirFrom: 0, dirTo: 90 } };
    assert.ok(SC.missing(base).some((t) => /marée/.test(t)));
    base.rules.waterMin = 2; base.rules.waterMax = 4; base.rules.waterRef = 3;
    assert.strictEqual(SC.missing(base).length, 0, 'mètres d\'eau suffisent pour valider la marée');
    // calage depuis un jour passé
    require('../src/js/conditions.js');
  const K = globalThis.Houle.cond;
    const fake = async () => ({ ok: true, json: async () => ({ hourly: { time: ['2026-11-10T14:00', '2026-11-10T15:00'], sea_level_height_msl: [1.2, 0.8] } }) });
    assert.strictEqual(await K.tideAt(48, -4, '2026-11-10', 15, { fetch: fake }), 0.8);
    n++; console.log('ok  mètres d\'eau : calage, évaluation, validation');
  }
  {
    require('../src/js/sessions.js');
    const SE = globalThis.Houle.sessions;
    const urls = [];
    const fake = async (u) => { urls.push(u); const h = u.includes('marine') ? { time: ['2026-09-19T13:00', '2026-09-19T14:00'], wave_height: [1.2, 1.4], wave_period: [11, 12], wave_direction: [280, 290], sea_level_height_msl: [0.1, -0.4] } : { time: ['2026-09-19T13:00', '2026-09-19T14:00'], wind_speed_10m: [8, 12], wind_direction_10m: [80, 100] }; return { ok: true, json: async () => ({ hourly: h }) }; };
    const hrs = await SE.fetchPast(43.5, -1.5, '2026-09-19', { fetch: fake, today: '2026-11-19' });
    assert.deepStrictEqual([hrs.origin.lat, hrs.origin.lon, hrs.origin.recent], [43.5, -1.5, false]);
    assert.strictEqual(hrs.length, 2); assert.strictEqual(hrs[0].h, 13); assert.strictEqual(hrs[1].tide, -0.4); assert.strictEqual(hrs[1].windDir, 100);
    assert.ok(urls.some((u) => u.includes('archive-api') && u.includes('start_date=2026-09-19')), 'jour ancien : archive');
    urls.length = 0; await SE.fetchPast(43.5, -1.5, '2026-11-17', { fetch: fake, today: '2026-11-19' });
    assert.ok(!urls.some((u) => u.includes('archive-api')), 'jour récent : service de prévision');
    await assert.rejects(() => SE.fetchPast(43.5, -1.5, '2026-12-01', { fetch: fake, today: '2026-11-19' }), /futur/);
    assert.deepStrictEqual(SE.sessionHours([{ h: 12 }, { h: 14 }, { h: 13 }, { h: 16 }], 13, 16).map((x) => x.h), [13, 14]);
    assert.deepStrictEqual(SE.minArc([350, 10, 20]), { from: 350, to: 20, width: 30 });
    // réglages proposés : heures vertes -> fourchettes ; orange -> bande de débordement
    const mk = (h, wave, period, waveDir, wind, windDir, tide) => ({ h, wave, period, waveDir, wind, windDir, tide });
    const ses = [{ marks: { 13: 'green', 14: 'green', 15: 'orange', 16: 'red' }, hours: [mk(13, 1.2, 11, 280, 8, 90, -0.4), mk(14, 1.6, 13, 290, 14, 100, 0.3), mk(15, 1.1, 9, 310, 20, 120, 0.9), mk(16, 3, 9, 200, 40, 270, 1.5)] }];
    const sg = SE.suggest(ses);
    assert.strictEqual(sg.rules.waveMin, 1.2); assert.strictEqual(sg.rules.waveMax, 1.6); assert.strictEqual(sg.rules.periodMin, 11); assert.strictEqual(sg.rules.windMax, 14);
    assert.strictEqual(sg.rules.swellFrom, 280); assert.strictEqual(sg.rules.swellTo, 290); assert.strictEqual(sg.rules.swellOrR, 20); assert.strictEqual(sg.rules.swellOrL, 0);
    assert.strictEqual(sg.rules.dirFrom, 90); assert.strictEqual(sg.rules.dirTo, 100); assert.strictEqual(sg.rules.dirOrR, 20);
    assert.strictEqual(sg.rules.tideMin, -0.4); assert.strictEqual(sg.rules.tideMax, 0.3);
    assert.strictEqual(SE.suggest([{ marks: { 13: 'red' }, hours: [mk(13, 1, 8, 200, 5, 90, 0)] }]), null);
    // pré-remplissage d'après les réglages : conditions dans le vert -> vert ; hors fourchette -> rouge
    const am = SE.autoMarks([mk(13, 1.2, 11, 285, 8, 90, 0), mk(14, 0.1, 11, 285, 8, 90, 0)], { waveMin: 1, waveMax: 3, periodMin: 8, windMax: 20, swellOn: true, swellFrom: 270, swellTo: 300, swellOrL: 0, swellOrR: 0, dirOn: true, dirFrom: 45, dirTo: 135, dirOrL: 0, dirOrR: 0 });
    assert.strictEqual(am[13], 'green'); assert.strictEqual(am[14], 'red');
    n++; console.log('ok  carnet de sessions : conditions passées, réglages proposés');
  }
  console.log('\n' + n + ' groups passed');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });

// pastille alerte : le champ limit distingue limite (orange) et parfait (vert)
{
  const src = require('fs').readFileSync(require('path').join(__dirname, '../src/js/app-spots.js'), 'utf8');
  assert.ok(src.includes("al-tag--limit") && src.includes("al-tag--good"), 'pastilles Parfait / Limite dans la liste des alertes');
  const css = require('fs').readFileSync(require('path').join(__dirname, '../src/styles.css'), 'utf8');
  assert.ok(css.includes('.al-tag--limit') && css.includes('.al-tag--good'));
  console.log('ok  pastilles Parfait / Limite des alertes');
}

// affichage simple : une phrase par spot
{
  require('../src/js/simple.js');
  const SI = globalThis.Houle.simple;
  const day = (date, status, o) => Object.assign({ date, status, window: { from: 9, to: 13 }, stats: { wave: 1.5, period: 12, wind: 10, windDir: 90 } }, o || {});
  assert.strictEqual(SI.verdict(null).level, 'unknown');
  assert.strictEqual(SI.verdict([]).level, 'unknown');
  const no = SI.verdict([day('2026-11-23', 'no'), day('2026-11-24', 'no')]);
  assert.strictEqual(no.level, 'no'); assert.ok(/Pas la peine/.test(no.title)); assert.ok(/2 prochains jours/.test(no.detail));
  const mb = SI.verdict([day('2026-11-23', 'no'), day('2026-11-24', 'maybe', { limit: true })]);
  assert.strictEqual(mb.level, 'maybe'); assert.ok(/demain/.test(mb.detail));
  const go = SI.verdict([day('2026-11-23', 'good'), day('2026-11-24', 'maybe')]);
  assert.strictEqual(go.level, 'go'); assert.ok(/aujourd'hui/.test(go.detail) && /9h–13h/.test(go.detail) && /1,5 m à 12 s/.test(go.detail));
  // bulle de la carte : nom + verdict court, sans chiffres
  assert.strictEqual(SI.tip('Hossegor', null).detail, ''); assert.strictEqual(SI.tip('Hossegor', null).level, 'unknown');
  const tg = SI.tip('Hossegor', [day('2026-11-23', 'good')]); assert.strictEqual(tg.level, 'go'); assert.ok(/^Ça vaut le coup · aujourd'hui/.test(tg.detail) && !/\d+ m/.test(tg.detail), tg.detail);
  assert.ok(/^Peut-être · demain/.test(SI.tip('X', [day('2026-11-23', 'no'), day('2026-11-24', 'maybe')]).detail));
  assert.ok(/^Pas la peine pour le moment$/.test(SI.tip('X', [day('2026-11-23', 'no')]).detail));
  // le pourquoi d'un « pas la peine » (raison la plus fréquente), 
  const whyDays = [day('2026-11-23', 'no', { fail: 'small', stats: { wave: 0.6, period: 9, wind: 10 } }), day('2026-11-24', 'no', { fail: 'wind', stats: { wave: 1.5, period: 12, wind: 40 } }), day('2026-11-25', 'no', { fail: 'small', stats: { wave: 0.5, period: 8, wind: 5 } }), day('2026-11-26', 'no', { fail: 'nodata' })];
  assert.ok(/houle trop petite \(0,6 m\)/.test(SI.mainWhy(whyDays)), SI.mainWhy(whyDays));
  assert.ok(/surtout houle trop petite/.test(SI.verdict(whyDays).detail));
  assert.ok(!/surtout/.test(SI.verdict([day('2026-11-23', 'no')]).detail), 'sans raison connue : pas de « surtout »');
  assert.strictEqual(SI.whenWord([day('2026-11-23', 'no')], day('2026-11-28', 'good')), 'samedi');
  // « encore N h » : créneau d'aujourd'hui commencé et bientôt fini
  assert.ok(/15h–18h · encore 2 h/.test(SI.verdict([day('2026-11-23', 'good', { window: { from: 15, to: 18 }, left: 2 })]).detail));
  assert.ok(/encore 1 h/.test(SI.verdict([day('2026-11-23', 'maybe', { window: { from: 17, to: 18 }, left: 1 })]).detail));
  assert.ok(!/encore/.test(SI.verdict([day('2026-11-23', 'good', { left: 5 })]).detail), 'plus de 3 h : rien');
  assert.ok(!/encore/.test(SI.verdict([day('2026-11-23', 'good', { left: null })]).detail), 'demain : rien');
  assert.ok(!/encore/.test(SI.verdict([day('2026-11-23', 'good', { left: 0 })]).detail));
  assert.ok(/encore 3 h/.test(SI.dayVerdict(day('2026-11-23', 'good', { left: 3 })).detail));
  // evaluateDay : heures restantes quand le créneau est en cours
  {
    const F = globalThis.Houle.forecast;
    const hrs = []; for (let h = 7; h < 20; h++) hrs.push({ h, wave: 1.5, period: 12, wind: 8, windDir: 90, waveDir: 270, tide: null });
    const r = { waveMin: 0.5, waveMax: 4, periodMin: 8, windMax: 30, minHours: 2, hourFrom: 7, hourTo: 20 };
    assert.strictEqual(F.evaluateDay('2026-11-23', hrs, r, 17).left, 3);
    assert.strictEqual(F.evaluateDay('2026-11-23', hrs, r, 19).left, 1);
    assert.strictEqual(F.evaluateDay('2026-11-23', hrs, r).left, null);
    assert.strictEqual(F.evaluateDay('2026-11-23', hrs, r, 3).left, null, 'créneau pas encore commencé');
  }
  // « dans N h » : créneau d'aujourd'hui pas encore commencé
  assert.ok(/15h–18h · dans 2 h/.test(SI.verdict([day('2026-11-23', 'good', { window: { from: 15, to: 18 }, startsIn: 2 })]).detail));
  assert.ok(/dans 1 h/.test(SI.dayVerdict(day('2026-11-23', 'maybe', { window: { from: 15, to: 18 }, startsIn: 1 })).detail));
  assert.ok(!/dans/.test(SI.verdict([day('2026-11-23', 'good', { startsIn: 7 })]).detail), 'plus de 6 h : rien');
  assert.ok(!/dans/.test(SI.verdict([day('2026-11-23', 'good', { startsIn: null })]).detail), 'demain : rien');
  assert.ok(!/dans \d/.test(SI.verdict([day('2026-11-23', 'good', { startsIn: 0 })]).detail));
  {
    const F = globalThis.Houle.forecast;
    const hrs = []; for (let h = 7; h < 20; h++) hrs.push({ h, wave: h >= 15 ? 1.5 : 0.2, period: 12, wind: 8, windDir: 90, waveDir: 270, tide: null });
    const r = { waveMin: 0.5, waveMax: 4, periodMin: 8, windMax: 30, minHours: 2, hourFrom: 7, hourTo: 20 };
    assert.strictEqual(F.evaluateDay('2026-11-23', hrs, r, 12).startsIn, 3, 'créneau à 15 h, il est 12 h');
    assert.strictEqual(F.evaluateDay('2026-11-23', hrs, r, 12).left, null);
    assert.strictEqual(F.evaluateDay('2026-11-23', hrs, r, 16).startsIn, null, 'déjà commencé');
    assert.strictEqual(F.evaluateDay('2026-11-23', hrs, r).startsIn, null, 'autre jour');
  }
  // notification d'alerte du jour : « dans N h » / « encore N h » (seulement lead 0)
  {
    const F = globalThis.Houle.forecast;
    const base = { spotName: 'La Torche', date: '2026-11-23', window: { from: 15, to: 18 }, stats: { wave: 1.5, period: 12, wind: 8 }, limit: false };
    assert.ok(/15h–18h · dans 2 h, houle/.test(F.alertText(Object.assign({ lead: 0, startsIn: 2 }, base))));
    assert.ok(/15h–18h · encore 2 h, houle/.test(F.alertText(Object.assign({ lead: 0, left: 2 }, base))));
    assert.ok(!/dans \d|encore \d/.test(F.alertText(Object.assign({ lead: 1, startsIn: 2, left: 2 }, base))), 'demain : rien');
    assert.ok(!/dans \d|encore \d/.test(F.alertText(Object.assign({ lead: 0, startsIn: 9 }, base))), 'plus de 6 h : rien');
    const al = F.alertsFor({ id: 's', name: 'x', rules: { leads: [0] } }, [{ date: F.localNow ? '' : '', status: 'good', window: { from: 15, to: 18, len: 3 }, stats: base.stats, startsIn: 2, left: null }]);
    if (al.length) assert.strictEqual(al[0].startsIn, 2, 'l\'alerte garde le délai');
  }
  console.log('ok  verdict : « encore N h » en fin de créneau');
  // l'heure tourne : clé d'heure locale du spot, et même prévision réévaluée sans réseau
  {
    const F = globalThis.Houle.forecast;
    const t1 = Date.UTC(2026, 10, 23, 8, 10), t2 = Date.UTC(2026, 10, 23, 8, 59), t3 = Date.UTC(2026, 10, 23, 9, 0);
    assert.strictEqual(F.hourKey(3600, t1), F.hourKey(3600, t2), 'même heure : même clé');
    assert.notStrictEqual(F.hourKey(3600, t2), F.hourKey(3600, t3), 'heure suivante : clé différente');
    assert.strictEqual(F.hourKey(null, t1), '', 'décalage inconnu : pas de clé');
    const hours = []; for (let h = 0; h < 24; h++) hours.push({ date: '2026-11-23', h, wave: 1.5, period: 12, wind: 8, windDir: 90, waveDir: 270, tide: null });
    const fc = { utcOffset: 0, hours };
    const r = { waveMin: 0.5, waveMax: 4, periodMin: 8, windMax: 30, minHours: 2, hourFrom: 7, hourTo: 20 };
    const morning = F.evaluateSpot(fc, r, Date.UTC(2026, 10, 23, 6, 0))[0];
    const afternoon = F.evaluateSpot(fc, r, Date.UTC(2026, 10, 23, 15, 0))[0];
    assert.strictEqual(morning.window.from, 7); assert.strictEqual(afternoon.window.from, 15);
    assert.strictEqual(afternoon.window.to, 20);
    assert.strictEqual(afternoon.left, 5);
    console.log('ok  verdict : réévalué quand l\'heure tourne');
  }
  assert.strictEqual(SI.parse(null), true); assert.strictEqual(SI.parse('simple'), true); assert.strictEqual(SI.parse('detail'), false);
  console.log('ok  affichage simple : verdict une phrase par spot');
  // mots simples pour une journée sans réglages de spot (Conditions, point de la carte)
  const D1 = SI.describe(1.4, 13, 8);
  assert.ok(/^Houle moyenne \(1,4 m à 13 s\), longue, de la puissance, vent faible \(8 km\/h\)\.$/.test(D1.text), D1.text);
  assert.ok(/clapot/.test(SI.describe(1.2, 5, 30).text) && /vent fort/.test(SI.describe(1.2, 5, 30).text));
  assert.ok(/Quasi plat/.test(SI.describe(0.2, 6, 5).text) && !/clapot/.test(SI.describe(0.2, 5, 5).text));
  assert.ok(/^Vent faible/.test(SI.describe(null, null, 4).text), 'à terre : seulement le vent');
  assert.strictEqual(SI.describe(null, null, null).text, '');
  assert.ok(/Grosse houle/.test(SI.describe(4.2, 15, 10).text) && /très fort/.test(SI.describe(1, 9, 55).text));
  console.log('ok  affichage simple : mots simples pour une journée brute');
  // tri par verdict : go (le plus proche d'abord) > maybe > no > unknown, stable à égalité
  const sp = { A: [day('2026-11-23', 'no')], B: [day('2026-11-23', 'no'), day('2026-11-25', 'good')], C: null, D: [day('2026-11-23', 'good')], E: [day('2026-11-24', 'maybe')], F: [day('2026-11-23', 'no')] };
  const order = SI.sortByVerdict(['A', 'B', 'C', 'D', 'E', 'F'], (k) => sp[k]);
  assert.deepStrictEqual(order, ['D', 'B', 'E', 'A', 'F', 'C'], order.join(''));
  assert.deepStrictEqual(SI.sortByVerdict([], () => null), []);
  const src = ['A', 'B']; SI.sortByVerdict(src, (k) => sp[k]); assert.deepStrictEqual(src, ['A', 'B'], 'la liste d\'origine n\'est pas modifiée');
  assert.strictEqual(SI.parseSort('verdict'), 'verdict'); assert.strictEqual(SI.parseSort(null), ''); assert.strictEqual(SI.parseSort('x'), '');
  console.log('ok  affichage simple : tri par verdict');
  // repli au-delà de 5 : jamais pour un seul élément de plus, et la liste d'origine est intacte
  const L = (n) => Array.from({ length: n }, (_, i) => i);
  assert.deepStrictEqual(SI.foldList(L(5), 5), { shown: L(5), hidden: 0 });
  assert.deepStrictEqual(SI.foldList(L(6), 5), { shown: L(6), hidden: 0 }, '6 = pas de repli pour 1 seul');
  const f7 = SI.foldList(L(7), 5); assert.strictEqual(f7.shown.length, 5); assert.strictEqual(f7.hidden, 2);
  assert.strictEqual(SI.foldList(L(12), 5, true).hidden, 0, 'ouvert : tout est montré');
  assert.strictEqual(SI.foldList(L(12), 5, true).shown.length, 12);
  assert.deepStrictEqual(SI.foldList([], 5), { shown: [], hidden: 0 });
  console.log('ok  affichage simple : repli au-delà de 5');
}

// B1 : port de marée le plus proche
{
  require('../src/js/ports.js');
  const P = globalThis.Houle.ports;
  const brest = P.nearest(48.4, -4.5);
  assert.strictEqual(brest.name, 'Brest'); assert.ok(brest.km < 5);
  const hossegor = P.nearest(43.67, -1.44);
  assert.strictEqual(hossegor.name, 'Capbreton'); assert.ok(hossegor.km < 5);
  assert.strictEqual(P.nearest(46.49, -1.79).name, "Les Sables-d'Olonne");
  assert.strictEqual(P.nearest(-8.8, 115.1), null, 'Bali : hors liste, pas de port inventé');
  assert.strictEqual(P.nearest(NaN, 1), null);
  assert.ok(/^Port de Brest, à \d+ km$|moins de 1 km/.test(P.label(P.nearest(48.39, -4.52))));
  assert.ok(/Aucun port/.test(P.label(null)));
  assert.ok(Math.abs(P.km(48.38, -4.49, 43.48, -1.56) - 590) < 30);
  assert.strictEqual(P.LIST.length, 25);
  // port gardé dans la session du carnet
  const sm = P.summary(P.nearest(48.39, -4.52));
  assert.strictEqual(sm.name, 'Brest'); assert.strictEqual(sm.manual, false); assert.ok(Number.isInteger(sm.km));
  assert.strictEqual(P.summary(null), null, 'hors zone : rien de gardé');
  assert.strictEqual(P.summaryLabel({ name: 'Brest', km: 12, manual: false }), 'Port de Brest (12 km)');
  assert.strictEqual(P.summaryLabel({ name: 'Biarritz', km: 590, manual: true }), 'Port de Biarritz (choisi)');
  assert.strictEqual(P.summaryLabel({ name: 'Brest', km: 0, manual: false }), 'Port de Brest (< 1 km)');
  assert.strictEqual(P.summaryLabel(null), '', 'ancienne session sans port : rien affiché');
  assert.strictEqual(P.summaryLabel({ km: 3 }), '');
  console.log('ok  marée : port le plus proche (distance, hors zone, libellé)');
  // B1 : choix manuel d'un autre port
  const bi = P.LIST.findIndex((x) => x[0] === 'Biarritz');
  const pk = P.choose(48.39, -4.52, String(bi));
  assert.strictEqual(pk.name, 'Biarritz', 'le choix manuel l\'emporte sur le plus proche');
  assert.ok(pk.manual && pk.km > 500, 'distance recalculée depuis le point');
  assert.ok(/Port de Biarritz, à \d+ km \(choisi par toi\)/.test(P.label(pk)));
  assert.strictEqual(P.choose(48.39, -4.52, '').name, 'Brest', 'vide = automatique');
  assert.strictEqual(P.choose(48.39, -4.52, '999').name, 'Brest', 'index invalide = automatique');
  assert.strictEqual(P.choose(-8.8, 115.1, ''), null, 'hors zone sans choix : aucun port');
  assert.strictEqual(P.choose(-8.8, 115.1, String(bi)).name, 'Biarritz', 'hors zone avec choix manuel : accepté, distance dite');
  n++; console.log('ok  marée : choix manuel du port');
}

// surcote / décote estimée par la pression
{
  require('../src/js/conditions.js');
  const K = globalThis.Houle.cond;
  assert.ok(Math.abs(K.surgeM(993.25) - 0.2) < 1e-9, 'basse pression : +20 cm');
  assert.ok(Math.abs(K.surgeM(1033.25) + 0.2) < 1e-9, 'haute pression : décote -20 cm');
  assert.strictEqual(K.surgeM(1013.25), 0);
  assert.strictEqual(K.surgeM(null), null); assert.strictEqual(K.surgeM(NaN), null);
  console.log('ok  surcote / décote : estimation par la pression');
}

// « J'ai surfé » : dernier lieu et dernières heures gardés sur l'appareil
{
  const store = {};
  globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  require('../src/js/sessions.js');
  const LC = globalThis.Houle.sessions.lastChoice;
  assert.strictEqual(LC.load(), null, 'rien de gardé au départ');
  assert.strictEqual(LC.save({ spotId: 'abc', from: 13, to: 16 }), true);
  assert.deepStrictEqual(LC.load(), { from: 13, to: 16, spotId: 'abc', place: null });
  assert.strictEqual(LC.save({ spotId: '', place: { name: 'La Torche', lat: 47.84, lon: -4.35 }, from: 9, to: 12 }), true);
  assert.strictEqual(LC.load().place.name, 'La Torche');
  assert.strictEqual(LC.save({ spotId: 'x', from: 16, to: 13 }), false, 'heures à l\'envers refusées');
  assert.strictEqual(LC.save({ from: 9, to: 12 }), false, 'sans lieu refusé');
  assert.strictEqual(LC.save({ place: { lat: 200, lon: 0 }, from: 9, to: 12 }), false, 'GPS impossible refusé');
  store['houle.session.last.v1'] = '{pas du json';
  assert.strictEqual(LC.load(), null, 'données abîmées : ignorées');
  delete globalThis.localStorage;
  assert.strictEqual(LC.save({ spotId: 'abc', from: 13, to: 16 }), false, 'pas de stockage : sans erreur');
  console.log('ok  J\'ai surfé : dernier lieu et dernières heures mémorisés');
}

// bouton « + J'ai surfé » : dernier lieu et heures en petit
{
  const L = globalThis.Houle.sessions.lastLabel;
  assert.strictEqual(L(null, []), '', 'rien de gardé : pas de texte');
  assert.strictEqual(L({ spotId: 'a', from: 13, to: 16 }, [{ id: 'a', name: 'La Torche' }]), 'La Torche 13h–16h');
  assert.strictEqual(L({ spotId: 'a', place: null, from: 9, to: 12 }, []), '', 'spot supprimé et pas de point : rien');
  assert.strictEqual(L({ place: { name: 'Uluwatu', lat: -8.8, lon: 115.1 }, from: 7, to: 10 }, []), 'Uluwatu 7h–10h');
  assert.ok(L({ spotId: 'a', from: 8, to: 9 }, [{ id: 'a', name: 'Un nom de spot vraiment très long' }]).includes('…'), 'nom long raccourci');
  assert.strictEqual(L({ spotId: 'a', from: 16, to: 13 }, [{ id: 'a', name: 'X' }]), '', 'heures à l\'envers : rien');
  console.log('ok  bouton « + J\'ai surfé » : libellé du dernier lieu');
}

// niveaux de marée par port (SHOM)
{
  const TL = globalThis.Houle.tidelevels;
  require('../src/js/tidelevels.js');
  const data = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../src/data/ram.json'), 'utf8'));
  assert.ok(data.length > 300, 'plus de 300 sites');
  const T2 = globalThis.Houle.tidelevels;
  const b = T2.nearest(48.39, -4.5, data);
  assert.strictEqual(b.name, 'Brest'); assert.ok(b.phma > 7 && b.pbma < 1 && b.nm > 4 && b.nm < 4.3, 'Brest : plus haute > 7 m, plus basse < 1 m, niveau moyen ~4,1 m');
  const g = T2.nearest(16.24, -61.53, data);
  assert.ok(g && /Pointe-à-Pitre/.test(g.name) && g.phma < 1.2, 'Guadeloupe : marée très faible');
  assert.strictEqual(T2.nearest(0, -30, data), null, 'plein océan : aucun port à moins de 250 km');
  assert.strictEqual(T2.waterAt(b, -1), Math.round((b.nm - 1) * 100) / 100);
  assert.strictEqual(T2.fmt(4.1), '4,1 m');
  assert.ok(data.every((r) => r.length === 10 && r[3] >= r[9]), 'chaque site : 10 valeurs, plus haute >= plus basse');
  console.log('ok  niveaux de marée par port (SHOM)');
}

// coefficient partout, amplitude du modèle recalée sur le port
{
  require('../src/js/tidelevels.js');
  const TL = globalThis.Houle.tidelevels;
  const brest = { name: 'Brest', nm: 4.14, phma: 7.93, pmve: 7.05, pmme: 5.5, bmme: 2.7, bmve: 1.15, pbma: 0.25 };
  assert.ok(Math.abs(TL.meanRangePort(brest) - 4.35) < 0.01, 'marnage moyen de Brest');
  // 20 jours de marée de 4 m de marnage, un point par heure
  const t = [], v = [];
  for (let i = 0; i < 24 * 20; i++) { t.push(1790000000 + i * 3600); v.push(2 * Math.sin((2 * Math.PI * i) / 12.42)); }
  const rg = TL.dailyRanges(t, v);
  assert.ok(rg.length >= 18 && rg.every((r) => r.range > 3.5 && r.range < 4.05), 'marnage par jour ~ 4 m');
  const cal = TL.calibK(rg, brest);
  assert.ok(cal.k > 1.05 && cal.k < 1.12, 'k ~ 4,35 / 4 (' + cal.k + ')');
  // jour de marnage 3,75 m à Brest sans correction : coefficient ~ 61 comme marée.info le 1/12/2026
  const c = TL.coefScale(brest, 1) * 3.75;
  assert.ok(c > 59 && c < 63, 'coefficient de Brest ' + c);
  assert.strictEqual(TL.calibK([{ range: 0.01 }], brest), null, 'marée trop faible ou trop peu de jours : pas de correction');
  // évaluation : le coefficient du jour écarte les jours hors fourchette
  const hours = [];
  for (let h = 0; h < 24; h++) hours.push({ date: '2026-12-01', h, wave: 1.5, period: 11, waveDir: 280, wind: 8, windDir: 90, tide: 1.875 * Math.sin((2 * Math.PI * h) / 12.42) });
  const base = { waveMin: 1, waveMax: 3, periodMin: 8, windMax: 25, swellOn: false, dirOn: false, hourFrom: 6, hourTo: 20, minHours: 2 };
  const F2 = globalThis.Houle.forecast;
  const ok = F2.evaluateDay('2026-12-01', hours, Object.assign({}, base, { coefMin: 50, coefMax: 80, coefScale: TL.coefScale(brest, 1) }));
  assert.strictEqual(ok.status, 'good'); assert.ok(ok.coef >= 59 && ok.coef <= 62, 'coef du jour ' + ok.coef);
  const no = F2.evaluateDay('2026-12-01', hours, Object.assign({}, base, { coefMin: 80, coefMax: 120, coefScale: TL.coefScale(brest, 1) }));
  assert.strictEqual(no.status, 'no'); assert.strictEqual(no.fail, 'coef'); assert.ok(/coefficient 6\d hors/.test(F2.failText(no)));
  // k agit sur les mètres d'eau : niveau modèle +1 m x k = 1,1 -> 1,1 m de plus au-dessus du niveau moyen
  const water = F2.evaluateDay('2026-12-01', [{ date: '2026-12-01', h: 10, wave: 1.5, period: 11, wind: 5, tide: 1 }], Object.assign({}, base, { waterRef: 4, waterMin: 5, waterMax: 5.2, tideK: 1.1, minHours: 1 }));
  assert.strictEqual(water.status, 'good', 'eau 4 + 1,1 x 1 = 5,1 m dans [5 ; 5,2]');
  console.log('ok  coefficient partout et amplitude recalée sur le port');
}


// « J'ai surfé » : hauteur d'eau calée sur le port (B2)
{
  const assert = require('assert');
  require('../src/js/ports.js'); require('../src/js/tidelevels.js'); require('../src/js/forecast.js'); require('../src/js/sessions.js');
  const H = globalThis.Houle, SE = H.sessions;
  const before = H.ramData;
  H.ramData = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../src/data/ram.json'), 'utf8'));
  const port = SE.levelsPort(48.39, -4.5, '');
  assert.strictEqual(port.name, 'Brest');
  const man = SE.levelsPort(48.39, -4.5, String(H.ports.LIST.findIndex((p) => p[0] === 'Biarritz')));
  assert.strictEqual(man.name, 'Boucau-Bayonne', 'port choisi à la main : niveaux SHOM les plus proches de ce port');
  assert.ok(man.km > 400, 'distance comptée depuis le lieu de la session');
  assert.strictEqual(SE.levelsPort(0, -30, ''), null);
  // modèle : 20 jours, marnage 3 m
  const t = [], v = [];
  for (let i = 0; i < 24 * 20; i++) { t.push(1790000000 + i * 3600); v.push(1.5 * Math.sin((2 * Math.PI * i) / 12.42)); }
  const day = Array.from({ length: 24 }, (_, h) => ({ h, wave: 1.5, period: 10, wind: 10, windDir: 90, waveDir: 230, tide: 1.5 * Math.sin((2 * Math.PI * h) / 12.42) }));
  const cal = SE.waterCalib(port, { t, v, off: 0 }, day);
  assert.strictEqual(cal.port, 'Brest');
  assert.ok(cal.k > 1.3 && cal.k < 1.6, 'amplitude du modèle agrandie pour coller à Brest : ' + cal.k);
  assert.ok(cal.coef > 55 && cal.coef < 75, 'coefficient du jour : ' + cal.coef);
  assert.strictEqual(SE.waterOf(cal, 1), Math.round((cal.nm + cal.k) * 100) / 100);
  assert.strictEqual(SE.waterOf(cal, null), null);
  assert.strictEqual(SE.waterOf(null, 1), null);
  assert.strictEqual(SE.waterCalib(port, null, day), null, 'modèle absent : rien d\'inventé');
  assert.strictEqual(SE.waterCalib(port, { t: t.slice(0, 48), v: v.slice(0, 48) }, day), null, 'trop peu de jours : pas de correction');
  const hrs = SE.withWater([{ h: 13, tide: -1 }, { h: 14, tide: null }], cal);
  assert.ok(hrs[0].water < cal.nm && hrs[1].water === null);
  // ligne du carnet
  assert.strictEqual(SE.waterSummary({ hours: [{ h: 13, tide: 1 }] }), '', 'ancienne session : rien');
  const txt = SE.waterSummary({ water: { port: 'Brest', coef: 78 }, hours: [{ water: 2.14 }, { water: 3.42 }] });
  assert.strictEqual(txt, 'eau 2,1 à 3,4 m (port de Brest) · coef ≈ 78');
  // réglages proposés en hauteur d'eau, cohérents avec le critère du spot
  const ses = { marks: { 13: 'green', 14: 'green' }, water: { port: 'Brest', nm: 4.14, k: 1.4, scale: 14 }, hours: [{ h: 13, wave: 1.5, period: 10, wind: 10, windDir: 90, waveDir: 230, tide: -0.5 }, { h: 14, wave: 1.5, period: 10, wind: 10, windDir: 90, waveDir: 230, tide: 0.5 }] };
  const sg = SE.suggest([ses], {});
  assert.strictEqual(sg.rules.waterRef, 4.14); assert.strictEqual(sg.rules.tideK, 1.4);
  assert.strictEqual(sg.rules.waterMin, 3.4); assert.strictEqual(sg.rules.waterMax, 4.9);
  ses.hours.forEach((x) => assert.notStrictEqual(H.forecast.verdict(x, H.forecast.withDefaults(Object.assign({}, sg.rules, { swellOn: false, dirOn: false }))), 'water', 'les heures vertes restent dans la fourchette proposée'));
  const own = SE.suggest([ses], { waterRef: 2, tideK: 1 });
  assert.strictEqual(own.rules.waterRef, 2, 'calage réglé à la main conservé'); assert.strictEqual(own.rules.waterMin, 1.5); assert.strictEqual(own.water.own, true);
  const mix = SE.suggest([ses, Object.assign({}, ses, { water: { port: 'Roscoff', nm: 5.3, k: 1 } })], {});
  assert.strictEqual(mix.rules.waterMin, undefined); assert.ok(mix.notes.some((n) => /ports de marée différents/.test(n)));
  assert.strictEqual(SE.suggest([{ marks: ses.marks, hours: ses.hours }], {}).rules.waterMin, undefined, 'sans port : seulement la marée du modèle');
  // le pré-remplissage tient compte du coefficient du jour
  const R = { coefScale: 20, coefMin: 90, coefMax: 120, waveMin: 1, waveMax: 3, periodMin: 8, windMax: 20 };
  assert.strictEqual(SE.autoMarks([day[13]], R, day)[13], 'red', 'coefficient ~60 : hors de 90–120');
  assert.strictEqual(SE.autoMarks([day[13]], Object.assign({}, R, { coefMin: 40 }), day)[13], 'green');
  H.ramData = before;
  console.log('ok  J\'ai surfé : hauteur d\'eau calée sur le port, réglages proposés, coefficient');
}

// « J'ai surfé » : sens de la marée et heures de pleine / basse mer du jour
{
  const assert = require('assert');
  require('../src/js/conditions.js'); require('../src/js/sessions.js');
  const SE = globalThis.Houle.sessions;
  // pleine mer à 6 h 12 et 18 h 37, basse mer à 0 h et 12 h 25 (onde de 12,42 h)
  const day = Array.from({ length: 24 }, (_, h) => ({ h, tide: -Math.cos((h * 2 * Math.PI) / 12.42) }));
  const ex = SE.dayTides(day);
  assert.deepStrictEqual(ex.map((e) => e.type), ['high', 'low', 'high']);
  assert.ok(Math.abs(ex[0].min - 373) <= 5 && Math.abs(ex[1].min - 745) <= 5, JSON.stringify(ex));
  assert.ok(/^pleine mer vers 6 h \d\d · basse mer vers 12 h \d\d · pleine mer vers 18 h \d\d$/.test(SE.dayTidesText(day)), SE.dayTidesText(day));
  assert.strictEqual(SE.tideTrend(day, 3), 'up');
  assert.strictEqual(SE.tideTrend(day, 9), 'down');
  assert.strictEqual(SE.tideTrend(day, 6), 'high', 'la marée se retourne pendant cette heure');
  assert.strictEqual(SE.tideTrend(day, 12), 'low');
  assert.strictEqual(SE.tideTrend(day, 23), 'down', 'dernière heure : comparée à la précédente');
  // rien d'inventé sans données
  const none = day.map((x) => ({ h: x.h, tide: null }));
  assert.deepStrictEqual(SE.dayTides(none), []);
  assert.strictEqual(SE.dayTidesText(none), '');
  assert.strictEqual(SE.tideTrend(none, 3), null);
  assert.strictEqual(SE.tideTrend([], 3), null);
  console.log('ok  J\'ai surfé : la marée monte / descend, heures du jour');
}

// bouée de référence : même règle que la webcam
{
  const U = globalThis.Houle.util;
  assert.deepStrictEqual(U.buoy(' www.exemple.fr/bouee '), { url: 'https://www.exemple.fr/bouee', host: 'exemple.fr' });
  ['', null, 'javascript:alert(1)', 'une bouée', 'https://moi:x@exemple.fr/'].forEach((v) => assert.strictEqual(U.buoy(v), null, String(v)));
  assert.strictEqual(U.buoySearchUrl('La Torche & co'), 'https://duckduckgo.com/?q=bou%C3%A9e%20houle%20temps%20r%C3%A9el%20La%20Torche%20%26%20co');
  console.log('ok  bouée de référence : lien accepté ou refusé, recherche');
}
// webcam d'un spot : un lien choisi à la main, jamais autre chose qu'une adresse web
{
  const assert = require('assert');
  require('../src/js/util.js'); require('../src/js/spotclass.js');
  const U = globalThis.Houle.util;
  assert.deepStrictEqual(U.webcam(' https://www.exemple.fr/cam?id=3 '), { url: 'https://www.exemple.fr/cam?id=3', host: 'exemple.fr' });
  assert.strictEqual(U.webcam('www.exemple.fr/plage').url, 'https://www.exemple.fr/plage', 'adresse sans https:// complétée');
  assert.strictEqual(U.webcam('http://exemple.fr/cam').url, 'http://exemple.fr/cam');
  ['', null, 'javascript:alert(1)', 'data:text/html,x', 'file:///etc/passwd', 'la plage', 'webcam', 'https://moi:secret@exemple.fr/', 'https://exemple.fr/' + 'a'.repeat(600)].forEach((bad) => assert.strictEqual(U.webcam(bad), null, String(bad).slice(0, 40)));
  assert.strictEqual(U.webcamSearchUrl('La Torche & co'), 'https://duckduckgo.com/?q=webcam%20surf%20La%20Torche%20%26%20co');
  assert.strictEqual(globalThis.Houle.spotclass.classify({ webcam: 'https://exemple.fr/' }, ['s']).webcam, 'https://exemple.fr/', 'classer un spot garde sa webcam');
  console.log('ok  webcam : lien accepté ou refusé, recherche, gardée au classement');
}

// d'où vient la prévision (D1) : point calculé, distance, heure, mises en garde
(async () => {
  require('../src/js/ports.js'); require('../src/js/sources.js');
  const SR = globalThis.Houle.sources, F = globalThis.Houle.forecast;
  assert.deepStrictEqual(SR.gridPoint({ latitude: 47.8, longitude: -4.4 }), { lat: 47.8, lon: -4.4 });
  [null, {}, { latitude: '47', longitude: -4 }, { latitude: 120, longitude: 0 }, { latitude: NaN, longitude: 0 }].forEach((j) => assert.strictEqual(SR.gridPoint(j), null, JSON.stringify(j)));
  const o = SR.offset(47.84, -4.35, { lat: 47.84, lon: -4.5 });
  assert.ok(o.km > 10 && o.km < 12.5 && o.dir === 'O', JSON.stringify(o));
  assert.ok(SR.offset(0, 179.95, { lat: 0, lon: -179.95 }).km < 12, 'de part et d\'autre de la ligne de date');
  assert.strictEqual(SR.offset(47, -4, null), null);

  const now = new Date(2026, 11, 8, 18, 30).getTime(), at = new Date(2026, 11, 8, 18, 5).getTime();
  const near = SR.describe({ lat: 47.84, lon: -4.35, src: { wave: { lat: 47.84, lon: -4.39 }, wind: { lat: 47.84, lon: -4.352 } }, fetchedAt: at, now });
  assert.strictEqual(near.summary, 'Prévision calculée, pas une mesure · point de houle à 3 km · téléchargée à 18 h 05');
  assert.ok(/Houle : .*à 3 km \(direction O\)/.test(near.lines[0]) && /Vent : .*à moins de 1 km/.test(near.lines[1]), near.lines.join('|'));
  assert.deepStrictEqual(near.warn, []);
  // point lointain et prévision ancienne : prévenu
  const bad = SR.describe({ lat: 47.84, lon: -4.35, src: { wave: { lat: 47.84, lon: -4.6 } }, fetchedAt: at - 24 * 3600000, now });
  assert.strictEqual(bad.warn.length, 2);
  assert.ok(/ordre de grandeur/.test(bad.warn[0]) && /24 h/.test(bad.warn[1]) && /le 7\/12 à 18 h 05/.test(bad.summary), JSON.stringify(bad));
  // rien d'inventé : ancienne prévision gardée sans position, ou point à terre
  const none = SR.describe({ lat: 47.84, lon: -4.35, now });
  assert.strictEqual(none.summary, 'Prévision calculée, pas une mesure');
  assert.ok(/distance non connue/.test(none.lines[0]) && none.warn.length === 0);
  assert.ok(/pas de donnée/.test(SR.describe({ lat: 47, lon: -4, noWave: true, src: { wave: { lat: 47, lon: -4 } }, now }).lines[0]));
  assert.ok(SR.block({ lat: 47, lon: -4 }, ['<img>']).indexOf('<img>') === -1, 'texte échappé');

  // la prévision garde le point calculé par chaque service
  const t = ['2026-12-08T00:00'];
  const fake = async (url) => ({ ok: true, json: async () => (url.indexOf('marine') >= 0
    ? { latitude: 47.8, longitude: -4.4, hourly: { time: t, wave_height: [1] } }
    : { latitude: 47.85, longitude: -4.36, hourly: { time: t, wind_speed_10m: [5], wind_direction_10m: [90] } }) });
  const fc = await F.fetchForecast(47.84, -4.35, { fetch: fake });
  assert.deepStrictEqual(fc.src, { wave: { lat: 47.8, lon: -4.4 }, wind: { lat: 47.85, lon: -4.36 } });
  // bandeau de confiance : jamais « mesure », dit la limite près des côtes découpées
  const trN = SR.trust({ lat: 47.84, lon: -4.35, src: { wave: { lat: 47.84, lon: -4.39 } } });
  assert.strictEqual(trN.level, 'near'); assert.ok(/îles, des caps et des baies/.test(trN.why));
  assert.strictEqual(SR.trust({ lat: 47.84, lon: -4.35, src: farSrc0() }).level, 'far');
  assert.strictEqual(SR.trust({ lat: 47.84, lon: -4.35 }).level, 'unknown');
  assert.strictEqual(SR.trust({ lat: 47, lon: -4, noWave: true }).level, 'none');
  [trN, SR.trust({ lat: 1, lon: 1 })].forEach((x) => assert.ok(!/mesure en direct/i.test(x.label), 'pas de fausse mesure'));
  assert.ok(/srcs-trust-far/.test(SR.block({ lat: 47.84, lon: -4.35, src: farSrc0(), now })) && SR.describe({ lat: 47, lon: -4, now }).lines.some((l) => /îles/.test(l)) && SR.describePast({ lat: 47, lon: -4, now }).lines.some((l) => /îles/.test(l)));
  function farSrc0() { return { wave: { lat: 47.84, lon: -4.6 } }; }
  console.log('ok  sources de la prévision : point calculé, distance, heure, mises en garde');

  // Alertes : étiquette sur la session et ligne d'ensemble
  const farSrc = { wave: { lat: 47.84, lon: -4.6 } };
  assert.strictEqual(SR.tag({ lat: 47.84, lon: -4.35, src: { wave: { lat: 47.84, lon: -4.36 } }, fetchedAt: at, now }), '');
  assert.strictEqual(SR.tag({ lat: 47.84, lon: -4.35, src: farSrc, fetchedAt: at - 5 * 3600000, now }), 'houle calculée à 19 km d\'ici · prévision vieille de 5 h');
  assert.strictEqual(SR.tag({ lat: 47.84, lon: -4.35, now }), '', 'rien d\'inventé sans position');
  const ov = SR.overview([at, at + 60000], [], now);
  assert.ok(/pas des mesures · téléchargées à 18 h 05\.$/.test(ov.line) && !ov.warn.length, ov.line);
  const ov2 = SR.overview([at, at - 6 * 3600000], ['A', 'B', 'C', 'D', 'E', 'F', 'G'], now);
  assert.ok(/la plus ancienne téléchargée à 12 h 05/.test(ov2.line) && /6 h/.test(ov2.warn[0]) && /A, B, C, D, E et 2 autres/.test(ov2.warn[1]), JSON.stringify(ov2));
  assert.deepStrictEqual(SR.overview([], [], now), { line: '', warn: [] });

  // « J'ai surfé » : conditions passées, origine dite
  const past = SR.describePast({ lat: 47.84, lon: -4.35, src: farSrc, fetchedAt: at, now, recent: true, unfinished: true });
  assert.strictEqual(past.summary, 'Calculé par un modèle, pas une mesure · point de houle à 19 km · téléchargé à 18 h 05');
  assert.ok(/service de prévision/.test(past.lines[1]) && past.warn.length === 2 && /prévision/.test(past.warn[1]), JSON.stringify(past));
  const old = SR.describePast({ lat: 47.84, lon: -4.35, fetchedAt: at - 48 * 3600000, now, recent: false });
  assert.ok(/archive/.test(old.lines[1]) && !old.warn.length, 'des conditions passées ne « vieillissent » pas');
  console.log('ok  sources : alertes et « J\'ai surfé »');

  // âge des prévisions gardées (menu ☰, « avant de partir »)
  const k0 = SR.keptAge([], now);
  assert.strictEqual(k0.level, 'none'); assert.ok(/Aucune prévision gardée/.test(k0.text));
  assert.strictEqual(SR.keptAge([NaN, undefined], now).level, 'none', 'heures inconnues = rien de gardé');
  const kf = SR.keptAge([now - 20 * 60000, now - 40 * 60000], now);
  assert.strictEqual(kf.level, 'fresh'); assert.ok(/moins d'1 h/.test(kf.text) && /téléchargées/.test(kf.text), kf.text);
  const ko = SR.keptAge([now - 3600000, now - 5 * 3600000], now);
  assert.strictEqual(ko.level, 'old', 'la plus ancienne décide'); assert.ok(/il y a 5 h/.test(ko.text) && /actualise-les/.test(ko.text), ko.text);
  const ks = SR.keptAge([now - 3600000], now, true);
  assert.strictEqual(ks.level, 'old'); assert.ok(/actualisation impossible/.test(ks.text), ks.text);
  assert.ok(/il y a 1 h/.test(SR.keptAge([now - 3600000], now).text));
  console.log('ok  sources : âge des prévisions gardées');
})().catch((e) => { console.error(e); process.exit(1); });

// Hors connexion : la dernière prévision gardée est rendue, signalée, sans les jours passés
(async () => {
  const F = globalThis.Houle.forecast, SR = globalThis.Houle.sources;
  const mem = {}, before = globalThis.localStorage;
  globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  const t0 = Date.parse('2026-12-10T17:00:00Z');
  const times = [];
  for (let d = 10; d < 18; d++) for (let h = 0; h < 24; h++) times.push('2026-12-' + d + 'T' + String(h).padStart(2, '0') + ':00');
  const col = (v) => times.map(() => v);
  let calls = 0;
  const up = async (u) => { calls++; return { ok: true, json: async () => ({ latitude: 47.8, longitude: -4.4, utc_offset_seconds: 3600, hourly: u.indexOf('marine') !== -1 ? { time: times, wave_height: col(1.4), wave_period: col(11), wave_direction: col(285) } : { time: times, wind_speed_10m: col(10), wind_direction_10m: col(90) } }) }; };
  const down = async () => { throw new TypeError('Failed to fetch'); };
  const realNow = Date.now;
  Date.now = () => t0;
  const first = await F.getForecast(47.84, -4.35, { fetch: up, now: t0 });
  Date.now = realNow;
  assert.ok(!first.stale && first.utcOffset === 3600);
  // moins de 45 min : gardée, sans nouvel appel ni mention
  assert.ok(!(await F.getForecast(47.84, -4.35, { fetch: down, now: t0 + 10 * 60000 })).stale);
  // le lendemain sans réseau : rendue, signalée, elle commence aujourd'hui
  const old = await F.getForecast(47.84, -4.35, { fetch: down, now: t0 + 20 * 3600000 });
  assert.ok(old.stale && old.fetchedAt === t0 && old.hours[0].date === '2026-12-11', JSON.stringify([old.stale, old.hours[0].date]));
  assert.strictEqual(F.evaluateSpot(old, {})[0].date, '2026-12-11');
  assert.ok(!JSON.parse(mem['houle.fc.2.47.84,-4.35']).stale, 'la mention n\'est pas enregistrée');
  // jour du lieu, pas de l'appareil : 23 h 30 UTC = déjà le 11 sur le spot (+1 h)
  const night = await F.getForecast(47.84, -4.35, { fetch: down, force: true, now: Date.parse('2026-12-10T23:30:00Z') });
  assert.strictEqual(night.hours[0].date, '2026-12-11');
  // plus de 48 h, ou jamais téléchargée : erreur en français, rien d'inventé
  await assert.rejects(F.getForecast(47.84, -4.35, { fetch: down, now: t0 + 49 * 3600000 }), /Pas de réseau/);
  await assert.rejects(F.getForecast(10, 10, { fetch: down, now: t0 }), /Pas de réseau/);
  // service en panne (503) : même repli ; réseau revenu : plus de mention
  assert.ok((await F.getForecast(47.84, -4.35, { fetch: async () => ({ ok: false, status: 503, json: async () => ({}) }), force: true, now: t0 + 3600000 })).stale);
  assert.ok(!(await F.getForecast(47.84, -4.35, { fetch: up, force: true, now: t0 + 3600000 })).stale);
  globalThis.localStorage = before;
  // textes
  const now = t0 + 20 * 3600000;
  assert.ok(/prévision gardée sur cet appareil, téléchargée le 10\/12 à/.test(SR.staleText(t0, now)), SR.staleText(t0, now));
  assert.ok(/Pas actualisée/.test(SR.describe({ lat: 47.84, lon: -4.35, fetchedAt: t0, now, stale: true }).warn[0]));
  assert.strictEqual(SR.tag({ lat: 47.84, lon: -4.35, fetchedAt: now - 3600000, now, stale: true }), 'prévision pas actualisée');
  assert.ok(/Actualisation impossible pour 2 spots/.test(SR.overview([now - 3600000], [], now, 2).warn[0]));
  console.log('ok  hors connexion : dernière prévision gardée, datée, sans les jours passés');
})().catch((e) => { console.error(e); process.exit(1); });

// Mes sources (D2) : port préféré d'un spot
{
  require('../src/js/ports.js');
  const P = globalThis.Houle.ports;
  const brest = P.indexByName('Brest');
  assert.strictEqual(P.LIST[+brest][0], 'Brest');
  assert.strictEqual(P.indexByName('Atlantide'), '');
  assert.strictEqual(P.indexByName(undefined), '');
  assert.strictEqual(P.prefIndex(null), '');
  assert.strictEqual(P.prefIndex({ tidePort: 'Brest' }), brest);
  assert.strictEqual(P.choose(48.36, -4.7, P.prefIndex({})).name, 'Camaret-sur-Mer', 'sans choix : le plus proche');
  const man = P.choose(48.36, -4.7, P.prefIndex({ tidePort: 'Brest' }));
  assert.ok(man.name === 'Brest' && man.manual && man.km > 10);
  const by = P.byDistance(48.36, -4.7);
  assert.strictEqual(by.length, P.LIST.length);
  assert.ok(by[0].name === 'Camaret-sur-Mer' && by.every((p, i) => !i || p.km >= by[i - 1].km));
  console.log('ok  mes sources : port préféré du spot');
}

t('service worker : Leaflet gardé pour le mode avion, météo jamais en cache', () => {
  const fs = require('fs'), vm = require('vm');
  const handlers = {}; const store = {};
  const cache = { addAll: async (l) => l.forEach((u) => { store[u] = 1; }), put: async (k, v) => { store[k] = v; }, match: async (k) => store[typeof k === 'string' ? k : k.url] };
  const ctx = { self: { addEventListener: (n, f) => { handlers[n] = f; }, location: { origin: 'https://x.github.io' }, skipWaiting() {}, clients: { claim() {} } }, caches: { open: async () => cache, keys: async () => [], delete: async () => {} }, URL, Response: class { constructor(b, o) { this.status = o && o.status; } }, Request: class { constructor(u) { this.url = u; } }, fetch: async () => ({ ok: true, clone() { return this; } }), module: { exports: {} } };
  vm.runInNewContext(fs.readFileSync(__dirname + '/../pwa/sw.js', 'utf8'), ctx);
  const sw = ctx.module.exports;
  assert.ok(sw.isLeaflet('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'));
  assert.ok(sw.isLeaflet('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'));
  assert.ok(!sw.isLeaflet('https://unpkg.com/evil@1/x.js'));
  const run = (url, mode) => { let r; handlers.fetch({ request: { method: 'GET', url, mode: mode || 'cors' }, respondWith: (p) => { r = p; } }); return r; };
  assert.ok(run('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'), 'Leaflet servi par le service worker');
  assert.strictEqual(run('https://api.open-meteo.com/v1/forecast'), undefined);
  assert.strictEqual(run('https://x.github.io/meta.json'), undefined);
  assert.ok(run('https://x.github.io/houle.html', 'navigate'));
});

// carte Conditions : verdict d'un jour, et mon spot surveillé le plus proche d'un point
{
  require('../src/js/forecast.js');
  require('../src/js/spotclass.js');
  require('../src/js/simple.js');
  const SI = globalThis.Houle.simple;
  const day = (o) => Object.assign({ status: 'good', window: { from: 9, to: 12 }, stats: { wave: 1.4, period: 11, wind: 10 } }, o);
  assert.strictEqual(SI.dayVerdict(day()).level, 'go');
  assert.ok(/9/.test(SI.dayVerdict(day()).detail));
  assert.strictEqual(SI.dayVerdict(day({ status: 'maybe' })).level, 'maybe');
  const no = SI.dayVerdict(day({ status: 'no', fail: 'small', window: null, stats: { wave: 0.4 } }));
  assert.ok(no.level === 'no' && /petite/.test(no.detail), no.detail);
  assert.strictEqual(SI.dayVerdict(day({ status: 'no', fail: 'nodata' })), null);
  assert.strictEqual(SI.dayVerdict(undefined), null);
  const spots = [{ id: 'a', lat: 48.52, lon: -4.6 }, { id: 'b', lat: 48.51, lon: -4.6 }, { id: 'c', lat: 48.5001, lon: -4.6, quiet: true }, { id: 'd', lat: 48.5002, lon: -4.6 }];
  const days = (s) => (s.id === 'd' ? null : [day()]);
  const near = SI.nearSpot(48.5, -4.6, spots, days);
  assert.strictEqual(near.spot.id, 'b', 'le plus proche, surveillé, avec prévision');
  assert.ok(near.km > 1 && near.km < 1.3);
  assert.strictEqual(SI.nearSpot(48.3, -4.6, spots, days), null, 'au-delà de 5 km : rien');
  assert.strictEqual(SI.nearSpot(48.5, -4.6, [], days), null);
  console.log('ok  carte Conditions : verdict du jour et spot proche');
}
