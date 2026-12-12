/* Houle - écrans du carnet de sessions : « J'ai surfé » (spot, jour, heures) -> conditions de ce moment -> frise vert / orange / rouge */
(function () {
  const H = globalThis.Houle, A = H.app, S = A.S, U = H.util, SE = H.sessions;
  const esc = U.esc;
  const $ = (q) => document.querySelector(q);
  const ST = { spotId: '', date: '', from: 13, to: 16, hours: null, marks: {}, brush: 'green', note: '', error: '', loading: false, editId: '', place: null, found: [], q: '', searching: false, searchMsg: '', port: '', portEdit: false, day: null, model: null, cal: null, fetched: '' };
  const LBL = { green: 'Parfait', orange: 'Moyen', red: 'Mauvais' };
  const COL = { green: 'var(--ok, #1b9a4b)', orange: '#e08a00', red: '#c4402f' };
  const todayStr = () => U.ymd(new Date());
  const hourOpts = (sel, min, max) => { let o = ''; for (let h = min; h <= max; h++) o += '<option value="' + h + '"' + (h === sel ? ' selected' : '') + '>' + h + ' h</option>'; return o; };
  const dirTxt = (d) => (d == null ? '–' : U.compass(d) + ' ' + Math.round(d) + '°');
  const spotOf = (id) => S.spots.find((s) => s.id === id);
  const OTHER = '__other';
  /* première ouverture après le démarrage : reprendre le dernier lieu et les dernières heures */
  (function restore() {
    const l = SE.lastChoice && SE.lastChoice.load();
    if (!l) return;
    ST.from = l.from; ST.to = l.to;
    if (l.place) { ST.place = l.place; ST.spotId = OTHER; }
    if (l.spotId) ST.spotId = l.spotId;
  })();
  /* le lieu de la session : un de mes spots, ou un autre endroit (recherche par nom, spot connu, point de la carte) */
  const where = () => {
    if (ST.spotId && ST.spotId !== OTHER) { const sp = spotOf(ST.spotId); return sp ? { id: sp.id, name: sp.name, lat: sp.lat, lon: sp.lon, rules: sp.rules, spot: sp } : null; }
    return ST.place ? { id: '', name: ST.place.name, lat: ST.place.lat, lon: ST.place.lon, rules: null, spot: null } : null;
  };
  /* port retenu : celui choisi dans cet écran, sinon le port préféré du spot (« Mes sources »), sinon automatique */
  const prefPort = (w) => (H.ports ? H.ports.prefIndex(w && w.rules) : '');
  const portOf = (w) => (ST.port !== '' ? ST.port : prefPort(w));
  const tideLine = (w) => (w && H.ports ? 'Marée : ' + H.ports.label(H.ports.choose(w.lat, w.lon, portOf(w))) + '. Heures de marée : modèle Open-Meteo au point choisi (pas les horaires du port).' : '');
  /* calage de la hauteur d'eau pour le lieu et le port actuellement choisis */
  const applyWater = () => {
    const w = where();
    ST.cal = w && ST.model ? SE.waterCalib(SE.levelsPort(w.lat, w.lon, portOf(w)), ST.model, ST.day) : null;
    if (ST.hours) ST.hours = SE.withWater(ST.hours, ST.cal);
  };
  const waterNote = () => {
    const c = ST.cal;
    if (!c) {
      const w = where(), p = w && SE.levelsPort(w.lat, w.lon, portOf(w));
      return '<p class="fine" id="seWater">Hauteur d\'eau indisponible (' + (p ? 'la correction par le port n\'a pas pu être calculée' : 'pas de port connu assez près') + '). « Marée » = niveau du modèle mondial : 0 = niveau moyen, positif = plutôt haute, négatif = plutôt basse.</p>';
    }
    const pc = Math.round((c.k - 1) * 100);
    return '<p class="fine" id="seWater"><b>Hauteur d\'eau estimée</b>, comptée comme sur marée.info : port de ' + esc(c.port) + ', à ' + (c.km < 1 ? 'moins de 1' : c.km) + ' km (niveaux SHOM). Amplitude du modèle corrigée de ' + (pc >= 0 ? '+' : '') + pc + ' % ; les heures de marée restent celles du modèle.' +
      (c.coef != null ? ' <b>Coefficient estimé ce jour-là : ' + c.coef + '.</b>' : '') + (Math.abs(pc) > 30 ? ' <b>Écart important : vérifie sur marée.info.</b>' : '') + '</p>';
  };
  const tideCell = (x) => (x.water != null ? 'eau ' + U.num(x.water, 1) + ' m' : 'marée ' + (x.tide == null ? '–' : U.num(x.tide, 1) + ' m'));
  const TREND = { up: '↗ monte', down: '↘ descend', high: 'pleine mer', low: 'basse mer' };
  const trendCell = (x) => { const t = SE.tideTrend(ST.day, x.h); return t ? ' <small class="se-trend">' + TREND[t] + '</small>' : ''; };
  const dayTideLine = () => { const t = SE.dayTidesText(ST.day); return t ? '<p class="fine" id="seDayTides"><b>Marée ce jour-là :</b> ' + esc(t) + '. Heures approchées (modèle mondial, pas les horaires du port).</p>' : ''; };
  /* d'où viennent les conditions affichées (D1) */
  const originBlock = () => {
    const o = ST.day && ST.day.origin;
    if (!o) return '';
    const end = new Date(ST.fetched.split('|')[0] + 'T00:00:00').getTime() + (+ST.fetched.split('|')[2]) * 3600000;
    return H.sources.block(Object.assign({ past: true, unfinished: end > Date.now() }, o));
  };
  const waveKm = () => {
    const o = ST.day && ST.day.origin, d = o && o.src && H.sources.offset(o.lat, o.lon, o.src.wave);
    return d ? Math.round(d.km * 10) / 10 : null;
  };
  /* ce qui a été demandé au service : si le jour ou les heures changent ensuite, les conditions affichées ne vont plus */
  const asked = () => ST.date + '|' + ST.from + '|' + ST.to;

  /* recherche par nom : secondaire, sous le choix sur la carte */
  const searchHtml = () => {
    let o = '<div class="se-other"><label class="fld">Nom de l\'endroit<input id="se_q" type="search" autocomplete="off" placeholder="ex. La Torche, Hossegor, Uluwatu" value="' + esc(ST.q) + '"></label>' +
      '<div class="actions"><button type="button" class="btn btn-primary btn-small" data-act="seSearch"' + (ST.searching ? ' disabled' : '') + '>' + (ST.searching ? 'Recherche…' : 'Chercher ce nom') + '</button></div>';
    if (ST.searchMsg) o += '<p class="fine" role="status">' + esc(ST.searchMsg) + '</p>';
    if (ST.found.length) o += '<ul class="se-found">' + ST.found.map((r, i) => '<li><button type="button" class="btn btn-small" data-act="sePlace" data-i="' + i + '"><b>' + esc(r.name) + '</b>' + (r.sub ? ' <small>' + esc(r.sub) + '</small>' : '') + '</button></li>').join('') + '</ul>';
    return o + '</div>';
  };
  /* « Où ? » : on touche la carte (ou un spot déjà posé dessus) ; si c'est un nouveau point, on lui donne un titre */
  const whereHtml = () => {
    const w = where();
    let o = '<div class="se-where"><b>Où ?</b>';
    if (w) o += '<p class="se-place"><b>' + esc(w.name || 'Point de la carte') + '</b> <small>' + (w.spot ? '(un de tes spots)' : '(' + U.fmtCoords(w.lat, w.lon) + ')') + '</small></p>';
    else o += '<p class="fine">Touche l\'endroit exact sur la carte, ou un de tes spots déjà posés dessus.</p>';
    if (ST.spotId === OTHER && ST.place) o += '<label class="fld">Titre de ce lieu<input id="se_pname" type="text" maxlength="60" placeholder="ex. Le pic derrière la jetée" value="' + esc(ST.place.name === 'Point de la carte' ? '' : ST.place.name) + '"></label>';
    o += '<div class="actions"><button type="button" class="btn ' + (w ? '' : 'btn-primary ') + 'btn-small" data-act="sePickMap">' + (w ? 'Changer sur la carte' : 'Toucher la carte') + '</button><button type="button" class="btn btn-small" data-act="seSearchToggle">Chercher un nom</button></div>';
    if (ST.showSearch) o += searchHtml();
    return o + '</div>';
  };

  function formHtml() {
    let out = '<div class="dlg ses"><h2>J\'ai surfé</h2><p class="fine">Dis-moi où, quel jour et de quelle heure à quelle heure. Houle va chercher toute seule la houle, le vent et la marée de ce moment-là. C\'est un modèle mondial : un bon ordre de grandeur, pas une mesure sur le spot.</p>' +
      whereHtml() +
      '<div class="grid2"><label class="fld">Jour<input id="se_date" type="date" max="' + todayStr() + '" value="' + esc(ST.date) + '"></label><span></span></div>' +
      '<div class="grid2"><label class="fld">De<select id="se_from">' + hourOpts(ST.from, 0, 23) + '</select></label><label class="fld">À<select id="se_to">' + hourOpts(ST.to, 1, 24) + '</select></label></div>' +
      '<div class="actions"><button class="btn btn-small" data-act="seToday">Aujourd\'hui</button><button class="btn btn-small" data-act="seYesterday">Hier</button><button class="btn btn-primary" data-act="seFetch"' + (ST.loading ? ' disabled' : '') + '>' + (ST.loading ? 'Recherche…' : 'Chercher les conditions') + '</button></div>';
    const w = where();
    if (w) {
      const edit = H.ports && !(ST.portEdit || ST.port !== '');
      out += '<p class="fine"><span id="seTideSrc">' + esc(tideLine(w)) + '</span>' + (edit ? ' <button type="button" class="btn btn-small" data-act="sePortEdit">Changer de port</button>' : '') + '</p>';
      if (H.ports) {
        if (ST.portEdit || ST.port !== '') out += '<label class="fld">Port de marée<select id="se_port"><option value="' + (prefPort(w) === '' ? '' : 'auto') + '">Le plus proche (automatique)</option>' + H.ports.LIST.map((p, i) => '<option value="' + i + '"' + (String(i) === String(portOf(w)) ? ' selected' : '') + '>' + esc(p[0]) + '</option>').join('') + '</select></label>';
      }
    }
    if (ST.error) out += '<p class="knote" role="alert">' + esc(ST.error) + '</p>';
    if (ST.hours) out += friseHtml();
    out += '<div class="dlg-actions"><button class="btn" data-act="closeDlg">Fermer</button><span class="sp"></span><button class="btn" data-act="seBook">Carnet</button>' + (ST.hours ? '<button class="btn btn-primary" data-act="seSave">Enregistrer la session</button>' : '') + '</div></div>';
    return out;
  }

  function friseHtml() {
    const br = (k) => '<button type="button" class="se-brush" data-act="seBrush" data-b="' + k + '" aria-pressed="' + (ST.brush === k) + '" style="--c:' + COL[k] + '">' + LBL[k] + '</button>';
    let out = '<h3>Comment c\'était, heure par heure ?</h3><p class="fine">Choisis une couleur, puis touche (ou glisse sur) les heures. <b>Vert</b> = parfait, <b>orange</b> = moyen, <b>rouge</b> = mauvais.</p>' +
      '<div class="se-brushes">' + br('green') + br('orange') + br('red') + '</div>' +
      '<div class="se-tools"><button class="btn btn-small" data-act="seAuto">Pré-remplir d\'après les réglages du spot</button><button class="btn btn-small" data-act="seAll" data-b="green">Tout en vert</button></div>' +
      originBlock() + dayTideLine() + waterNote() +
      '<div class="se-frise" id="seFrise" role="group" aria-label="Heures de la session">';
    ST.hours.forEach((x) => {
      const m = ST.marks[x.h] || '';
      out += '<div class="se-row" data-h="' + x.h + '" style="--c:' + (m ? COL[m] : 'transparent') + '"><span class="se-h">' + x.h + ' h</span><span class="se-bar" aria-label="' + (m ? LBL[m] : 'non coloré') + '">' + (m ? LBL[m] : '—') + '</span>' +
        '<span class="se-v">' + U.num(x.wave) + ' m · ' + U.num(x.period, 0) + ' s <small>' + dirTxt(x.waveDir) + '</small></span>' +
        '<span class="se-v">vent ' + U.num(x.wind, 0) + ' km/h <small>' + dirTxt(x.windDir) + '</small></span>' +
        '<span class="se-v">' + tideCell(x) + trendCell(x) + '</span></div>';
    });
    return out + '</div><label class="fld">Note (facultatif)<input id="se_note" type="text" maxlength="200" value="' + esc(ST.note) + '" placeholder="ex. un peu de courant, monde à l\'eau"></label>';
  }

  const reflect = () => { const d = $('#dlg'); if (d) { const y = d.scrollTop; d.innerHTML = formHtml(); mountFrise(); d.scrollTop = y; } };
  function readForm() {
    const g = (q) => { const e = $(q); return e ? e.value : ''; };
    if ($('#se_q')) ST.q = g('#se_q');
    if ($('#se_pname') && ST.place) ST.place.name = g('#se_pname').trim() || 'Point de la carte';
    if ($('#se_date')) { ST.date = g('#se_date'); ST.from = +g('#se_from'); ST.to = +g('#se_to'); }
    if ($('#se_note')) ST.note = g('#se_note');
  }
  function mountFrise() {
    const fr = $('#seFrise');
    if (!fr) return;
    let down = false;
    const paint = (x, y) => {
      const row = document.elementFromPoint(x, y);
      const r = row && row.closest && row.closest('.se-row');
      if (!r || !fr.contains(r)) return;
      const h = +r.dataset.h;
      if (ST.marks[h] === ST.brush) return;
      ST.marks[h] = ST.brush;
      r.style.setProperty('--c', COL[ST.brush]);
      const bar = r.querySelector('.se-bar'); bar.textContent = LBL[ST.brush]; bar.setAttribute('aria-label', LBL[ST.brush]);
    };
    fr.addEventListener('pointerdown', (e) => { down = true; paint(e.clientX, e.clientY); });
    fr.addEventListener('pointermove', (e) => { if (down) { e.preventDefault(); paint(e.clientX, e.clientY); } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => fr.addEventListener(n, () => { down = false; }));
  }
  function openForm(spotId) {
    ST.spotId = spotId || ''; ST.place = null;
    if (!ST.date) ST.date = U.ymd(new Date(Date.now() - 86400000));
    ST.hours = null; ST.marks = {}; ST.error = ''; ST.editId = ''; ST.note = ''; ST.found = []; ST.searchMsg = ''; ST.showSearch = false; ST.port = ''; ST.portEdit = false;
    if (spotId) A.dialog.open(formHtml(), mountFrise);
    else A.actions.sePickMap();   // « J'ai surfé » : on va direct sur la carte pour dire où
  }

  /* ---------- carnet + réglages proposés ---------- */
  async function bookHtml() {
    const list = await SE.book.list();
    let out = '<div class="dlg ses"><h2>Carnet de sessions</h2>';
    if (!list.length) out += '<p class="muted">Aucune session notée pour l\'instant. Touche « J\'ai surfé » pour en ajouter une.</p>';
    const bySpot = {};
    list.forEach((s) => { const k = s.spotId || 'pt:' + s.spotName; (bySpot[k] = bySpot[k] || []).push(s); });
    Object.keys(bySpot).forEach((id) => {
      const arr = bySpot[id], sp = arr[0].spotId ? spotOf(id) : null, name = sp ? sp.name : arr[0].spotName;
      const green = arr.reduce((n, s) => n + Object.keys(s.marks || {}).filter((h) => s.marks[h] === 'green').length, 0);
      out += '<section class="se-spot"><h3>' + esc(name) + ' <small>' + arr.length + ' session' + (arr.length > 1 ? 's' : '') + ' · ' + green + ' h parfaites</small></h3><ul class="se-list">';
      arr.forEach((s) => {
        const bar = Object.keys(s.marks || {}).sort((a, b) => a - b).map((h) => '<i style="background:' + COL[s.marks[h]] + '" title="' + h + ' h : ' + LBL[s.marks[h]] + '"></i>').join('');
        out += '<li><b>' + esc(U.fmtDay(s.date)) + '</b> ' + s.from + 'h–' + s.to + 'h <span class="se-mini">' + bar + '</span>' + (s.note ? ' <small>' + esc(s.note) + '</small>' : '') +
          (s.port && H.ports && H.ports.summaryLabel(s.port) ? ' <small class="se-port">' + esc(H.ports.summaryLabel(s.port)) + '</small>' : '') +
          (SE.waterSummary(s) ? ' <small class="se-water">' + esc(SE.waterSummary(s)) + '</small>' : '') +
          (H.sources.isFar(s.waveKm) ? ' <small class="se-far">⚠️ houle calculée à ' + Math.round(s.waveKm) + ' km d\'ici</small>' : '') +
          ' <button class="btn btn-small" data-act="seDel" data-id="' + esc(s.id) + '">Supprimer</button></li>';
      });
      out += '</ul>' + (sp && green ? '<button class="btn btn-small btn-primary" data-act="seSuggest" data-id="' + esc(id) + '">Proposer des réglages pour ce spot</button>' : '') + '</section>';
    });
    return out + '<div class="dlg-actions"><button class="btn" data-act="closeDlg">Fermer</button><span class="sp"></span><button class="btn btn-primary" data-act="seOpen">J\'ai surfé</button></div></div>';
  }
  const arcTxt = (f, t, l, r) => U.compass(f) + ' ' + f + '° → ' + U.compass(t) + ' ' + t + '°' + (l || r ? ' (orange : ' + l + '° avant, ' + r + '° après)' : '');
  async function suggestHtml(id) {
    const sp = spotOf(id), list = (await SE.book.list()).filter((s) => s.spotId === id), sg = SE.suggest(list, sp && sp.rules);
    if (!sp || !sg) return '<div class="dlg"><h2>Réglages proposés</h2><p>Il faut au moins une heure notée « parfait » pour ce spot.</p><div class="dlg-actions"><button class="btn" data-act="seBook">Retour</button></div></div>';
    const R = sg.rules, rows = [];
    if (R.waveMin != null) rows.push(['Taille de la houle', U.num(R.waveMin) + ' à ' + U.num(R.waveMax) + ' m']);
    if (R.periodMin != null) rows.push(['Période minimum', R.periodMin + ' s']);
    if (R.swellOn) rows.push(['Direction de la houle', arcTxt(R.swellFrom, R.swellTo, R.swellOrL, R.swellOrR)]);
    if (R.windMax != null) rows.push(['Vent maximum', R.windMax + ' km/h']);
    if (R.dirOn) rows.push(['Direction du vent', arcTxt(R.dirFrom, R.dirTo, R.dirOrL, R.dirOrR)]);
    if (R.tideMin != null) rows.push(['Marée (modèle)', U.num(R.tideMin) + ' à ' + U.num(R.tideMax) + ' m']);
    if (sg.water) rows.push(['Hauteur d\'eau (' + (sg.water.own ? 'avec ton calage du spot' : 'comme marée.info, port de ' + sg.water.port) + ')', U.num(R.waterMin) + ' à ' + U.num(R.waterMax) + ' m']);
    ST.sug = { id, rules: R };
    return '<div class="dlg ses"><h2>Réglages proposés : ' + esc(sp.name) + '</h2><p class="fine">D\'après ' + sg.hoursGreen + ' heure(s) parfaite(s) sur ' + sg.sessions + ' session(s) et ' + sg.hoursOrange + ' heure(s) moyenne(s). C\'est une proposition : rien ne change tant que tu n\'appliques pas.</p>' +
      '<table class="se-sug">' + rows.map((r) => '<tr><th scope="row">' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>').join('') + '</table>' +
      sg.notes.map((n) => '<p class="fine">' + esc(n) + '</p>').join('') +
      '<div class="dlg-actions"><button class="btn" data-act="seBook">Retour</button><span class="sp"></span><button class="btn btn-primary" data-act="seApply">Appliquer à ce spot</button></div></div>';
  }

  Object.assign(A.actions, {
    sessionOpen: (el) => openForm(el && el.dataset && el.dataset.id),
    seOpen: () => openForm(),
    seToday: () => { readForm(); ST.date = todayStr(); reflect(); },
    seYesterday: () => { readForm(); ST.date = U.ymd(new Date(Date.now() - 86400000)); reflect(); },
    async seFetch() {
      readForm();
      const sp = where();
      if (!sp) { ST.error = 'Choisis l\'endroit : touche la carte.'; return reflect(); }
      if (!ST.date) { ST.error = 'Choisis le jour.'; return reflect(); }
      if (ST.to <= ST.from) { ST.error = 'L\'heure de fin doit être après le début.'; return reflect(); }
      ST.error = ''; ST.loading = true; reflect();
      const key = asked();
      try {
        // la marée sur 2 mois ne sert qu'à caler le port : si elle manque ou tarde, on garde la marée du modèle
        const model = H.tidelevels && SE.levelsPort(sp.lat, sp.lon, portOf(sp)) ? Promise.race([H.tidelevels.fetchModel(sp.lat, sp.lon).catch(() => null), new Promise((ok) => setTimeout(() => ok(null), 12000))]) : null;
        const [all, md] = await Promise.all([SE.fetchPast(sp.lat, sp.lon, ST.date), model]);
        const hrs = SE.sessionHours(all, ST.from, ST.to);
        if (!hrs.length) throw new Error('Pas de données pour ces heures.');
        ST.hours = hrs; ST.day = all; ST.model = md; ST.fetched = key; applyWater();
        ST.marks = sp.spot ? SE.autoMarks(hrs, sp.rules, all) : {};
      } catch (e) { ST.error = e.message || 'Conditions indisponibles'; ST.hours = null; }
      ST.loading = false; reflect();
    },
    async seSearch() {
      readForm();
      const q = ST.q.trim();
      if (q.length < 2) { ST.searchMsg = 'Écris au moins 2 lettres.'; return reflect(); }
      const c = U.parseCoords(q);
      if (c) { ST.spotId = OTHER; ST.place = { name: 'Point GPS', lat: c.lat, lon: c.lon }; ST.found = []; ST.searchMsg = ''; ST.hours = null; return reflect(); }
      const found = [];
      (A.searchKnown ? A.searchKnown(q) : []).forEach((k) => found.push({ name: k.name, sub: 'spot connu · ' + k.region, lat: k.lat, lon: k.lon }));
      S.spots.filter((x) => x.name.toLowerCase().indexOf(q.toLowerCase()) !== -1).slice(0, 4).forEach((x) => found.unshift({ name: x.name, sub: 'mon spot', lat: x.lat, lon: x.lon }));
      ST.searching = true; ST.searchMsg = ''; reflect();
      try {
        const res = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=fr&q=' + encodeURIComponent(q));
        if (res.status === 429 || res.status === 403) throw new Error('Le service de recherche demande d\'attendre : réessaie dans une minute, ou touche la carte.');
        if (!res.ok) throw new Error('Recherche indisponible pour le moment.');
        (await res.json()).forEach((r) => found.push({ name: String(r.display_name).split(',').slice(0, 2).join(','), sub: String(r.display_name).split(',').slice(2, 4).join(','), lat: parseFloat(r.lat), lon: parseFloat(r.lon) }));
      } catch (e) { ST.searchMsg = (e && e.message) || 'Recherche indisponible.'; }
      ST.searching = false;
      ST.found = found.filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lon));
      if (!ST.found.length && !ST.searchMsg) ST.searchMsg = 'Aucun résultat : essaie un autre nom, ou touche la carte.';
      reflect();
    },
    sePlace(el) { readForm(); const r = ST.found[+el.dataset.i]; if (!r) return; ST.spotId = OTHER; ST.place = { name: r.name, lat: r.lat, lon: r.lon }; ST.port = ''; ST.found = []; ST.searchMsg = ''; ST.hours = null; reflect(); },
    sePickMap() {
      readForm();
      A.dialog.close();
      const ban = $('#addBanner span');
      if (ban) ban.textContent = 'J\'ai surfé : touche la carte à l\'endroit exact (ou un de tes spots)';
      A.startAdd(); S.adding = false;   // bandeau seulement : le toucher est capté par sessionPick
      A.sessionPick = (lat, lon, hit) => {
        A.stopAdd(); if (ban) ban.textContent = 'Touche la carte pour placer le spot';
        ST.found = []; ST.searchMsg = ''; ST.hours = null; ST.port = '';
        if (hit && hit.id) { ST.spotId = hit.id; ST.place = null; }
        else if (hit && hit.name) { ST.spotId = OTHER; ST.place = { name: hit.name, lat, lon }; }
        else {
          // un de mes spots tout près du point touché (moins de 250 m) : c'est lui
          const near = S.spots.map((x) => ({ x, d: H.spotclass.distKm({ lat, lon }, x) })).filter((r) => r.d < 0.25).sort((a, b) => a.d - b.d)[0];
          if (near) { ST.spotId = near.x.id; ST.place = null; }
          else { ST.spotId = OTHER; ST.place = { name: 'Point de la carte', lat, lon }; }
        }
        A.dialog.open(formHtml(), mountFrise);
      };
    },
    seSearchToggle() { readForm(); ST.showSearch = !ST.showSearch; reflect(); },
    sePortEdit() { readForm(); ST.portEdit = true; reflect(); },
    seBrush: (el) => { readForm(); ST.brush = el.dataset.b; reflect(); },
    seAuto: () => { readForm(); const sp = where(); ST.marks = SE.autoMarks(ST.hours, sp && sp.rules, ST.day); reflect(); },
    seAll: (el) => { readForm(); ST.hours.forEach((x) => { ST.marks[x.h] = el.dataset.b; }); reflect(); },
    async seSave() {
      readForm();
      const sp = where();
      if (!sp || !ST.hours) return;
      if (asked() !== ST.fetched) { ST.error = 'Tu as changé le jour ou les heures : touche à nouveau « Chercher les conditions » avant d\'enregistrer.'; return reflect(); }
      if (!ST.hours.some((x) => ST.marks[x.h])) { ST.error = 'Colorie au moins une heure.'; return reflect(); }
      const marks = {};
      ST.hours.forEach((x) => { if (ST.marks[x.h]) marks[x.h] = ST.marks[x.h]; });
      await SE.book.save({
        id: U.uid(), spotId: sp.id || '', spotName: sp.name, lat: sp.lat, lon: sp.lon, date: ST.date, from: ST.from, to: ST.to, marks, note: ST.note.trim(),
        port: H.ports ? H.ports.summary(H.ports.choose(sp.lat, sp.lon, portOf(sp))) : null,
        water: ST.cal,
        waveKm: waveKm(),
        hours: ST.hours.map((x) => ({ h: x.h, wave: x.wave, period: x.period, waveDir: x.waveDir, wind: x.wind, windDir: x.windDir, tide: x.tide, water: x.water })),
      });
      if (SE.lastChoice) SE.lastChoice.save({ spotId: sp.id || '', place: sp.id ? null : { name: sp.name, lat: sp.lat, lon: sp.lon }, from: ST.from, to: ST.to });
      A.toast('Session enregistrée dans le carnet.');
      ST.hours = null;
      A.dialog.open(await bookHtml());
    },
    async seBook() { A.dialog.open(await bookHtml()); },
    async seDel(el) { await SE.book.remove(el.dataset.id); A.dialog.open(await bookHtml()); },
    async seSuggest(el) { A.dialog.open(await suggestHtml(el.dataset.id)); },
    async seApply() {
      const g = ST.sug, sp = g && spotOf(g.id);
      if (!sp) return;
      const rules = Object.assign({}, sp.rules, g.rules);
      const saved = await S.store.saveSpot(Object.assign({}, sp, { rules }));
      S.spots = await S.store.listSpots();
      A.dialog.close(); A.render();
      A.toast('Réglages appliqués à « ' + (saved && saved.name || sp.name) + ' ».');
    },
  });
  /* changer de spot met à jour la ligne « Marée : port de … » sans effacer le reste */
  document.addEventListener('change', (ev) => {
    const el = ev.target;
    if (el && el.id === 'se_port') { readForm(); ST.port = el.value; if (ST.hours) applyWater(); reflect(); return; }
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target && ev.target.id === 'se_q') { ev.preventDefault(); A.actions.seSearch(); } });
  A.sessionState = ST;
})();
