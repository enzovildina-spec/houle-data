/* Houle - onglets Spots et Alertes, fiche d'un spot, recherche, sauvegarde */
(function () {
  const H = (globalThis.Houle = globalThis.Houle || {});
  const A = H.app, U = H.util, F = H.forecast, S = A.S, $ = A.$;
  const esc = U.esc;

  const photoCache = {}; // id -> tableau de photos (chargées à la demande)
  const photoLoading = {};

  const windyUrl = (s) => {
    const la = s.lat.toFixed(3), lo = s.lon.toFixed(3);
    return 'https://www.windy.com/' + la + '/' + lo + '?waves,' + la + ',' + lo + ',10';
  };

  /* ---------- bandeau de 8 jours ---------- */
  function dayLabel(d, days) {
    const n = A.daysAhead(days, d);
    return U.fmtDay(d.date) + (n === 0 ? " (aujourd'hui)" : n === 1 ? ' (demain)' : '');
  }
  function dayHead(d, days) {
    const n = A.daysAhead(days, d);
    return esc(U.fmtDay(d.date)) + (n === 0 ? '<small>aujourd\'hui</small>' : n === 1 ? '<small>demain</small>' : '');
  }
  function cell(d, days, i) {
    const h = Math.max(10, Math.min(100, Math.round(((d.waveMax || 0) / 4) * 100)));
    const status = d.status === 'good' ? 'session possible' : d.status === 'maybe' ? 'créneau court' : 'pas de session';
    return '<div class="cell cell--' + d.status + '" role="img" aria-label="' + esc(dayLabel(d, days) + ' : ' + status + ', houle ' + U.num(d.stats.wave) + ' m') + '" title="' + esc(dayLabel(d, days) + ' : ' + status) + '">' +
      '<span class="cd">' + (i === 0 ? 'auj.' : esc(U.weekdayShort(d.date))) + '</span><span class="cb"><i style="height:' + h + '%"></i></span><span class="cv">' + U.num(d.stats.wave) + '</span></div>';
  }
  /* mode simple : une phrase par spot (réglage gardé sur l'appareil, simple par défaut) */
  const SKEY = 'houle.simple.v1';
  try { S.simple = H.simple.parse(localStorage.getItem(SKEY)); } catch (e) { S.simple = true; }
  const SORTKEY = 'houle.sort.v1';
  try { S.sortVerdict = H.simple.parseSort(localStorage.getItem(SORTKEY)) === 'verdict'; } catch (e) { S.sortVerdict = false; }
  const daysOfSpot = (x) => (S.fc[x.id] && S.fc[x.id].days) || null;
  A.toggleSortVerdict = () => {
    S.sortVerdict = !S.sortVerdict;
    try { localStorage.setItem(SORTKEY, S.sortVerdict ? 'verdict' : ''); } catch (e) { /* tri non gardé */ }
    A.scheduleRender();
  };
  function verdictLine(s) {
    const f = S.fc[s.id];
    if (!S.simple || !f || !f.days) return '';
    const v = H.simple.verdict(f.days);
    return '<p class="vd vd--' + v.level + '"><b>' + esc(v.title) + '</b>' + (v.detail ? '<span>' + esc(v.detail) + '</span>' : '') + '</p>';
  }
  /* Alertes : une phrase par spot suivi (mode simple), même verdict que sous chaque spot */
  function verdictList() {
    if (!S.simple) return '';
    const all = H.simple.sortByVerdict(S.spots.filter((x) => H.spotclass.isFollowed(x) && A.inNear(x) && S.fc[x.id] && S.fc[x.id].days), daysOfSpot).slice(0, 12);
    if (!all.length) return '';
    const fold = H.simple.foldList(all, 5, S.vlistOpen);
    const li = (x) => {
      const v = H.simple.verdict(S.fc[x.id].days);
      return '<li class="vd vd--' + v.level + '"><b>' + esc(x.name) + ' : ' + esc(v.title) + '</b>' + (v.detail ? '<span>' + esc(v.detail) + '</span>' : '') + '</li>';
    };
    const more = fold.hidden ? '<button class="btn btn-small" data-act="vlistMore" aria-expanded="false">Voir les ' + fold.hidden + ' autres spots</button>'
      : (S.vlistOpen && all.length > 6 ? '<button class="btn btn-small" data-act="vlistMore" aria-expanded="true">Replier</button>' : '');
    return '<h3>Tes spots en une phrase</h3><ul class="vlist">' + fold.shown.map(li).join('') + '</ul>' + more;
  }
  function strip(s) {
    const f = S.fc[s.id];
    if (!f || f.status === 'loading' && !f.days) return '<div class="strip is-loading" aria-label="Chargement de la prévision">' + '<div class="cell"></div>'.repeat(8) + '</div>';
    if (f.status === 'error') return '<div class="fc-error"><span>' + esc(f.error) + '</span><button class="btn btn-small" data-act="retry" data-id="' + esc(s.id) + '">Réessayer</button></div>';
    const old = f.stale ? '<div class="fc-old" role="status"><span>⚠️ ' + esc(H.sources.staleText(f.fetchedAt)) + '</span><button class="btn btn-small" data-act="retry" data-id="' + esc(s.id) + '">Réessayer</button></div>' : '';
    return old + '<div class="strip' + (f.status === 'loading' ? ' is-stale' : '') + '">' + f.days.map((d, i) => cell(d, f.days, i)).join('') + '</div>';
  }

  const DISC = { s: ['Surf', 'surf'], b: ['Bodyboard', 'body'], l: ['Longboard', 'long'] };
  const TIDE = { low: 'marée basse', mid: 'mi-marée', high: 'marée haute', all: 'toutes marées', unknown: 'marée : je ne sais pas' };
  const tideTxt = (s) => (s.rules && TIDE[s.rules.tide] ? ' · ' + TIDE[s.rules.tide] : '');
  const discChip = (s) => {
    const ds = H.spotclass.discsOf(s.rules);
    if (!ds.length) return '<i class="dchip dchip--none" title="À classer"></i>';
    return ds.map((k) => { const d = H.spotclass.DISCS.find((x) => x.k === k); return '<i class="dchip dchip--' + d.cls + '" title="' + d.label + '"></i>'; }).join('');
  };
  const emojiOf = (s) => { const f = S.fc[s.id]; if (!f || !f.days) return ''; const e = F.swellEmoji(f.days); return ' <span class="swe" title="' + esc(e.label + ' (' + U.num(e.wave) + ' m)') + '">' + e.emoji + '</span>'; };
  A.emojiForSpot = (id) => { const f = S.fc[id]; return f && f.days ? F.swellEmoji(f.days).emoji : ''; };

  const AC = H.access;
  const N_ON = () => !!(A.near && A.near.on);
  const ACC_CLS = { ok: 'ok', part: 'part', no: 'no', unknown: 'unk' };
  /* bloc d'accessibilité en lecture seule (fiche d'un spot, fiche d'un spot connu) */
  A.accessBlock = (a, osmNote) => {
    const lv = AC.level(a);
    let out = '<div class="acc acc--' + ACC_CLS[lv] + '"><h4><span aria-hidden="true">♿</span> ' + AC.LEVEL_TXT[lv] + '</h4>';
    if (lv !== 'unknown') {
      out += '<ul class="acc-list">' + AC.lines(a).map((l) => '<li><span>' + esc(l.label) + '</span><b>' + esc(l.value) + '</b></li>').join('') + '</ul>';
      out += '<p class="fine">' + (AC.normalize(a).osm || osmNote ? 'Piste tirée d\'OpenStreetMap (contributeurs bénévoles) : à vérifier sur place. ' : '') + '« Non précisé » veut dire qu\'on ne sait pas, pas que c\'est inaccessible.</p>';
    } else out += '<p class="fine">Rien n\'est renseigné pour ce spot. Tu peux le compléter avec « Modifier ».</p>';
    return out + '</div>';
  };

  /* état du spot : validé (surveillé tout seul) ou liste de ce qui manque */
  const validBlock = (s) => {
    const m = H.spotclass.missing(s);
    if (!m.length) return '<div class="valid valid--ok"><b>✔ Spot validé</b><p class="fine">Houle surveille ce spot toute seule et te prévient quand tes conditions arrivent. Rien à activer.</p></div>';
    return '<div class="valid valid--todo"><b>À compléter pour être surveillé</b><p class="fine">Il manque : ' + esc(m.join(', ')) + '.</p><button class="btn btn-small btn-primary" data-act="edit" data-id="' + esc(s.id) + '">Compléter</button></div>';
  };

  const camLink = (cam, label) => '<a class="btn btn-small cam-link" href="' + esc(cam.url) + '" target="_blank" rel="noopener noreferrer">📹 ' + label + '</a>';
  const camOf = (s) => U.webcam(s && s.rules && s.rules.webcam);
  const camBlock = (s) => {
    const cam = camOf(s);
    return cam ? '<div class="cam">' + camLink(cam, 'Voir la webcam') + '<span class="fine">Ouvre le site ' + esc(cam.host) + ' (lien choisi par toi).</span></div>' : '';
  };

  const buoyOf = (s) => U.buoy(s && s.rules && s.rules.buoy);
  const buoyBlock = (s) => {
    const b = buoyOf(s);
    return b ? '<div class="cam"><a class="btn btn-small buoy-link" href="' + esc(b.url) + '" target="_blank" rel="noopener noreferrer">🛟 Voir la bouée de référence</a><span class="fine">Mesure en direct sur ' + esc(b.host) + ' (lien choisi par toi) : compare avec la prévision.</span></div>' : '';
  };

  /* période prévue ; orange avec « limite » quand elle frôle la plage voulue du spot, plage rappelée dans l'info-bulle */
  function periodCell(d, s) {
    const R = F.withDefaults(s.rules), tag = F.periodTag(d.stats.period, R), rg = F.periodRange(R);
    const txt = U.num(d.stats.period, 0) + ' s';
    if (tag === 'edge') return '<span class="per per--edge" title="Période voulue : ' + esc(rg) + '">' + txt + ' <small>limite</small></span>';
    return rg ? '<span class="per" title="Période voulue : ' + esc(rg) + '">' + txt + '</span>' : txt;
  }

  function detail(s) {
    const f = S.fc[s.id];
    let out = '<div class="detail">';
    out += camBlock(s);
    out += buoyBlock(s);
    if (f && f.days) {
      if (S.simple) out += '<details class="nums"><summary>Voir les chiffres jour par jour</summary>';
      out += '<table class="days"><tbody>' + f.days.map((d) => {
        const lab = dayHead(d, f.days);
        if (d.status === 'no') return '<tr class="d--no"><th scope="row">' + lab + '</th><td colspan="3" class="why">' + esc(F.failText(d) || 'Conditions non réunies') + '</td></tr>';
        return '<tr class="d--' + d.status + '"><th scope="row">' + lab + '</th><td class="win">' + esc(F.windowText(d.window)) + '</td><td>' + U.num(d.stats.wave) + ' m · ' + periodCell(d, s) + (d.stats.waveDir != null ? ' <small>' + esc(U.compass(d.stats.waveDir)) + ' ' + Math.round(d.stats.waveDir) + '°</small>' : '') + '</td><td class="wnd">' + A.windArrow(d.stats.windDir) + U.num(d.stats.wind, 0) + ' km/h ' + esc(U.compass(d.stats.windDir)) + (d.stats.windDir != null ? ' ' + Math.round(d.stats.windDir) + '°' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
      if (S.simple) out += '</details>';
      const extra = ['Les vagues réelles dépendent aussi de la marée et de l\'exposition du spot.'];
      if (buoyOf(s)) extra.push('Pour une mesure en direct : bouton « Voir la bouée de référence » en haut de la fiche.');
      out += H.sources.block({ lat: s.lat, lon: s.lon, src: f.src, fetchedAt: f.fetchedAt }, extra);
    }
    out += A.mySources(s);
    out += validBlock(s);
    out += A.accessBlock(s.rules && s.rules.access);
    if (s.notes) out += '<p class="notes">' + esc(s.notes).replace(/\n/g, '<br>') + '</p>';
    const ph = photoCache[s.id];
    if (s.photoCount && !ph) out += '<p class="fine">Chargement des photos…</p>';
    if (ph && ph.length) out += '<div class="photos">' + ph.map((p) => (U.safeImg(p) ? '<img src="' + U.safeImg(p) + '" alt="Photo du spot ' + esc(s.name) + '">' : '')).join('') + '</div>';
    const links = [];
    const own = U.safeUrl(s.linkUrl);
    if (own) links.push('<a href="' + esc(own) + '" target="_blank" rel="noopener noreferrer">' + A.icon('link') + 'Ma prévision</a>');
    links.push('<a href="' + esc(windyUrl(s)) + '" target="_blank" rel="noopener noreferrer">' + A.icon('link') + 'Windy sur ce point</a>');
    if (!camOf(s)) links.push('<a href="' + esc(U.webcamSearchUrl(s.name)) + '" target="_blank" rel="noopener noreferrer">' + A.icon('link') + 'Chercher une webcam</a>');
    if (!buoyOf(s)) links.push('<a href="' + esc(U.buoySearchUrl(s.name)) + '" target="_blank" rel="noopener noreferrer">' + A.icon('link') + 'Chercher une bouée</a>');
    out += '<div class="links">' + links.join('') + '</div>';
    out += '<div class="actions">' +
      '<button class="btn btn-small" data-act="edit" data-id="' + esc(s.id) + '">' + A.icon('edit') + 'Modifier</button>' +
      (s.quiet && !H.spotclass.isValidated(s) ? '<button class="btn btn-small btn-primary" data-act="followSpot" data-id="' + esc(s.id) + '">Suivre (alertes)</button>' : '') +
      '<button class="btn btn-small" data-act="linkSpot" data-id="' + esc(s.id) + '">' + A.icon('link') + 'Lien</button>' +
      (S.store.social ? '<button class="btn btn-small" data-act="shareSpot" data-id="' + esc(s.id) + '">' + A.icon('share') + 'Partager</button>' : '') +
      (S.store.social ? '<button class="btn btn-small" data-act="toMap" data-id="' + esc(s.id) + '">Ajouter à une carte</button>' : '') +
      '<button class="btn btn-small" data-act="sessionOpen" data-id="' + esc(s.id) + '">🏄 J\'ai surfé ici</button><button class="btn btn-small" data-act="retry" data-id="' + esc(s.id) + '">Actualiser</button>' + A.voiceButtons('spot', s.id) + '</div>';
    return out + '</div>';
  }

  A.renderers.spots = () => {
    let out = '<div class="head"><h2>Mes spots<span class="count">' + S.spots.length + '</span></h2>' +
      '<button class="btn btn-primary" id="btnAdd" data-act="add" aria-pressed="' + S.adding + '">' + A.icon('plus') + 'Ajouter un spot</button></div>' +
      '<div class="actions"><button class="btn btn-small" data-act="sessionOpen">🏄 J\'ai surfé</button><button class="btn btn-small" data-act="seBook">Carnet de sessions</button><button class="btn btn-small" data-act="simpleToggle" aria-pressed="' + !!S.simple + '">' + (S.simple ? 'Affichage : simple' : 'Affichage : détaillé') + '</button>' +
      (S.simple && S.spots.length > 1 ? '<button class="btn btn-small" data-act="sortVerdict" aria-pressed="' + !!S.sortVerdict + '">' + (S.sortVerdict ? 'Tri : ça vaut le coup d\'abord' : 'Tri : ordre habituel') + '</button>' : '') + '</div>';
    out += A.classBanner();
    out += A.validBanner();
    if (S.spots.length) out += A.nearBlock(S.spots.length, S.spots.filter(A.inNear).length, 'spots');
    if (S.spots.length) out += '<div class="actions"><button class="btn btn-small" data-act="accFilter" aria-pressed="' + !!S.accessOnly + '">♿ Accessibles seulement</button></div>';
    if (!S.spots.length) {
      out += '<div class="empty"><h2>Place ton premier spot</h2><ol class="howto"><li>Appuie sur <b>« Ajouter un spot »</b> ci-dessus.</li><li><b>Touche la carte</b> à l\'endroit exact (tu pourras déplacer le repère), ou colle des coordonnées GPS dans la barre de recherche.</li><li>Donne-lui un nom et règle tes conditions idéales : Houle te prévient quand elles arrivent.</li></ol><button class="btn btn-small" data-act="tour">Voir le tutoriel</button></div>';
    }
    let shown = S.spots.filter(A.inNear).filter((s) => !S.accessOnly || AC.level(s.rules && s.rules.access) === 'ok');
    if (S.simple && S.sortVerdict) shown = H.simple.sortByVerdict(shown, daysOfSpot);
    else if (A.near.on && A.near.center) shown = H.spotclass.sortByDistance(shown, A.near.center);
    if (S.spots.length && !shown.length && !S.accessOnly) out += '<div class="empty"><p>Aucun de tes spots dans ce rayon. Agrandis le rayon ou touche « Tout afficher ».</p></div>';
    if (S.accessOnly && !shown.length && S.spots.length) out += '<div class="empty"><p>Aucun de tes spots n\'est marqué « accessible » (parking, sable et chemin tous à « oui »). Complète la fiche avec « Modifier », ou désactive le filtre.</p></div>';
    shown.forEach((s) => {
      const sel = s.id === S.selectedId;
      if (sel && s.photoCount && !photoCache[s.id] && !photoLoading[s.id]) {
        photoLoading[s.id] = true;
        S.store.getPhotos(s.id).then((p) => { photoCache[s.id] = p; }).catch(() => { photoCache[s.id] = []; }).then(() => { photoLoading[s.id] = false; A.scheduleRender(); });
      }
      out += '<article class="spot' + (sel ? ' is-selected' : '') + '" data-spot="' + esc(s.id) + '">' +
        '<button class="spot-main" data-act="select" data-id="' + esc(s.id) + '" aria-expanded="' + sel + '"><span class="spot-name">' + discChip(s) + esc(s.name) + emojiOf(s) + '</span><span class="spot-coords">' + esc((A.near.on && A.near.center ? H.spotclass.fmtKm(H.spotclass.distKm(A.near.center, s)) + ' · ' : '') + U.fmtCoords(s.lat, s.lon) + tideTxt(s)) + '</span></button>' +
        verdictLine(s) + strip(s) + (sel ? detail(s) : '') + '</article>';
    });
    out += '<div class="foot"><p class="fine">' + (S.mode === 'local' ? 'Tes spots sont enregistrés sur cet appareil, dans ce navigateur. Exporte une sauvegarde de temps en temps.' : 'Tes spots sont privés : toi seul peux les voir.') + '</p>' +
      '<div class="actions"><button class="btn btn-small" data-act="export">Exporter une sauvegarde</button><button class="btn btn-small" data-act="import">Restaurer</button></div><div class="actions"><button class="btn btn-small btn-primary" data-act="importPlaces">Importer mes lieux (Google Maps…)</button></div></div>';
    return out;
  };

  /* ---------- onglet Alertes ---------- */
  const notifBlock = () => {
    if (!('Notification' in globalThis)) return '<p class="fine">Ce navigateur ne gère pas les notifications. Les alertes restent visibles ici.</p>';
    const p = Notification.permission;
    if (p === 'granted') return '<p class="fine">Notifications activées. Elles partent quand l\'appli est ouverte (onglet ouvert ou appli installée sur l\'écran d\'accueil).</p>';
    if (p === 'denied') return '<p class="fine">Les notifications sont bloquées dans ce navigateur. Autorise-les dans les réglages du site pour les recevoir.</p>';
    return '<div class="notice"><span>Reçois une notification quand une alerte se déclenche.</span><button class="btn btn-small" data-act="notif">' + A.icon('bell') + 'Activer</button></div>';
  };

  const sessionLine = (spotName, day, lead) =>
    '<span class="al-name">' + esc(spotName) + '</span><span class="al-when">' + esc(U.fmtDay(day.date)) + ' · ' + esc(U.leadLabel(lead)) + '</span>' +
    '<span class="al-data"><b>' + esc(F.windowText(day.window)) + '</b> · ' + U.num(day.stats.wave) + ' m à ' + U.num(day.stats.period, 0) + ' s · vent ' + U.num(day.stats.wind, 0) + ' km/h ' + esc(U.compass(day.stats.windDir)) + '</span>';

  /* origine des prévisions (D1) : une ligne en tête, une étiquette sur la session concernée */
  const sourcesOverview = () => {
    const fol = S.spots.filter((x) => H.spotclass.isFollowed(x) && A.inNear(x) && S.fc[x.id]);
    return H.sources.overview(fol.filter((x) => S.fc[x.id].days).map((x) => S.fc[x.id].fetchedAt), fol.filter((x) => S.fc[x.id].status === 'error').map((x) => x.name), Date.now(), fol.filter((x) => S.fc[x.id].days && S.fc[x.id].stale).length);
  };
  A.sourcesWarnings = () => sourcesOverview().warn;
  const sourcesHead = () => {
    const o = sourcesOverview();
    return (o.line ? '<p class="fine al-sources">' + esc(o.line) + '</p>' : '') + o.warn.map((w) => '<p class="srcs-warn al-warn" role="status">⚠️ ' + esc(w) + '</p>').join('');
  };
  const sourceTag = (sp) => {
    const f = sp && S.fc[sp.id];
    const t = f ? H.sources.tag({ lat: sp.lat, lon: sp.lon, src: f.src, fetchedAt: f.fetchedAt, stale: f.stale }) : '';
    return t ? '<span class="al-src">⚠️ ' + esc(t) + '</span>' : '';
  };

  A.renderers.alerts = () => {
    let out = '<div class="head"><h2>Alertes</h2><span class="actions"><button class="btn btn-small" data-act="refreshAll">Actualiser</button>' + A.voiceButtons('alerts') + '</span></div>' + notifBlock();
    if (!S.spots.length) return out + '<div class="empty"><p>Ajoute un spot et ses conditions idéales : les alertes apparaîtront ici.</p></div>';
    const loading = S.spots.some((s) => !S.fc[s.id] || (S.fc[s.id].status === 'loading' && !S.fc[s.id].days));
    const spotOf = (id) => S.spots.find((s) => s.id === id);
    const aNear = (id) => { const sp = spotOf(id); return !sp || A.inNear(sp); };
    const alertsShown = S.alerts.filter((a) => aNear(a.spotId));
    const farAlerts = S.alerts.length - alertsShown.length;
    out += A.nearBlock(S.spots.length, S.spots.filter(A.inNear).length, 'spots');
    {
      const fol = S.spots.filter((x) => H.spotclass.isFollowed(x)).length, cls = H.spotclass.toClassify(S.spots, A.inNear).length;
      out += '<p class="fine valid-sum"><b>' + fol + ' spot' + (fol > 1 ? 's' : '') + ' en alerte</b> sur ' + S.spots.length + (cls ? ' · ' + cls + ' à classer et régler : <button type="button" class="btn btn-small btn-primary" data-act="classStart">Classer et régler les alertes</button>' : '') + '.</p>';
    }
    out += sourcesHead() + verdictList() + '<h3>À ne pas rater</h3>';
    if (alertsShown.length) {
      out += '<ul class="alist">' + alertsShown.map((a) => {
        const sp = S.spots.find((s) => s.id === a.spotId);
        const day = S.fc[a.spotId].days.find((d) => d.date === a.date);
        return '<li class="al al--lead' + Math.min(a.lead, 3) + (a.limit ? ' al--limit' : ' al--good') + '"><span class="al-tag ' + (a.limit ? 'al-tag--limit' : 'al-tag--good') + '">' + (a.limit ? '● Limite' : '● Parfait') + '</span> ' + sessionLine(a.spotName, day, a.lead) + sourceTag(sp) +
          (a.lead === 0 && camOf(sp) ? camLink(camOf(sp), 'Vérifier à la webcam') : '') +
          (S.store.social && sp ? '<button class="btn btn-small" data-act="shareSession" data-id="' + esc(a.spotId) + '" data-date="' + esc(a.date) + '">' + A.icon('share') + 'Partager la session</button>' : '') + '</li>';
      }).join('') + '</ul>';
    } else {
      out += '<p class="muted">' + (loading ? 'Calcul en cours…' : S.spots.some((x) => H.spotclass.isFollowed(x) && A.inNear(x) && S.fc[x.id] && S.fc[x.id].status === 'error') ? 'Aucune alerte parmi les prévisions reçues. Il en manque : voir plus haut.' : N_ON() ? 'Aucune alerte dans ce rayon.' : 'Aucune alerte aujourd\'hui. Elles se déclenchent selon les délais choisis pour chaque spot (7 jours, 3 jours, la veille, le matin même).') + '</p>';
    }
    if (farAlerts) out += '<p class="fine far">+ ' + farAlerts + ' alerte' + (farAlerts > 1 ? 's' : '') + ' plus loin, hors de ton rayon. <button type="button" class="btn btn-small" data-act="nearOff">Tout afficher</button></p>';
    const shown = new Set(S.alerts.map((a) => a.spotId + '|' + a.date));
    const others = S.upcoming.filter((u) => !shown.has(u.spot.id + '|' + u.day.date) && A.inNear(u.spot));
    const farOthers = S.upcoming.filter((u) => !shown.has(u.spot.id + '|' + u.day.date)).length - others.length;
    out += '<h3>' + (S.alerts.length ? 'Autres sessions à venir' : 'Prochaines bonnes sessions') + '</h3>';
    if (others.length) {
      out += '<ul class="alist">' + others.map((u) =>
        '<li class="al">' + sessionLine(u.spot.name, u.day, u.lead) + sourceTag(u.spot) +
        (S.store.social ? '<button class="btn btn-small" data-act="shareSession" data-id="' + esc(u.spot.id) + '" data-date="' + esc(u.day.date) + '">' + A.icon('share') + 'Partager la session</button>' : '') + '</li>').join('') + '</ul>';
    } else {
      out += '<p class="muted">' + (loading ? 'Calcul en cours…' : S.alerts.length ? 'Pas d\'autre session sur les 8 prochains jours.' : 'Aucune session ne correspond à tes critères sur les 8 prochains jours. Tu peux élargir les seuils dans la fiche de chaque spot.') + '</p>';
    }
    if (farOthers > 0) out += '<p class="fine far">+ ' + farOthers + ' session' + (farOthers > 1 ? 's' : '') + ' plus loin, hors de ton rayon. <button type="button" class="btn btn-small" data-act="nearOff">Tout afficher</button></p>';
    out += '<p class="fine">Les prévisions à 7 jours sont moins fiables que celles du jour même. Les alertes se calculent quand l\'appli est ouverte.</p>';
    return out;
  };

  /* ---------- actions ---------- */
  Object.assign(A.actions, {
    simpleToggle() {
      S.simple = !S.simple;
      try { localStorage.setItem(SKEY, S.simple ? 'simple' : 'detail'); } catch (e) { /* ignoré */ }
      A.render();
      if (A.refreshKnownTips) A.refreshKnownTips();
      A.toast(S.simple ? 'Affichage simple : une phrase par spot' : 'Affichage détaillé : tous les chiffres');
    },
    vlistMore() { S.vlistOpen = !S.vlistOpen; A.scheduleRender(); },
    sortVerdict() { A.toggleSortVerdict(); A.toast(S.sortVerdict ? 'Tri : les spots qui valent le coup en premier' : 'Tri : ordre habituel'); },
    add() { if (S.adding) { A.stopAdd(); } else { A.startAdd(); A.toast('Touche la carte pour placer le spot'); } },
    select(el) { const id = el.dataset.id; if (S.selectedId === id) { S.selectedId = null; A.render(); } else A.selectSpot(id, true); },
    edit(el) { A.openSpotDialog(S.spots.find((s) => s.id === el.dataset.id)); },
    async retry(el) { const s = S.spots.find((x) => x.id === el.dataset.id); if (s) { await A.refreshForecasts(true, s); } },
    async refreshAll() {
      A.toast('Mise à jour des prévisions…');
      await A.refreshForecasts(true);
      const bad = S.spots.some((x) => H.spotclass.isFollowed(x) && S.fc[x.id] && (S.fc[x.id].stale || S.fc[x.id].status === 'error'));
      A.toast(bad ? 'Certaines prévisions n\'ont pas pu être actualisées' : 'Prévisions à jour', bad ? 'error' : undefined);
    },
    async notif() { const r = await Notification.requestPermission(); A.toast(r === 'granted' ? 'Notifications activées' : 'Notifications non activées'); A.render(); },
    async export() {
      const data = await S.store.exportAll();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url; a.download = 'houle-sauvegarde-' + U.ymd(new Date()) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      A.toast('Sauvegarde exportée');
    },
    import() { $('#importFile').click(); },
  });

  $('#importFile').addEventListener('change', async (ev) => {
    const file = ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    try {
      const n = await S.store.importAll(JSON.parse(await file.text()));
      S.spots = await S.store.listSpots();
      A.render();
      if (S.mapObj.ready) S.mapObj.fitAll(S.spots);
      A.refreshForecasts(false);
      A.toast(n + ' spot(s) importé(s)');
    } catch (e) { A.fail(e.message === 'Fichier non reconnu' ? e : new Error('Fichier non reconnu')); }
  });

  /* ---------- fiche d'un spot (création / modification) ---------- */
  const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
  let D = null; // état de la fiche ouverte

  A.onTempMove = (lat, lon) => {
    if (!D) return;
    D.lat = lat; D.lon = lon;
    const i = $('#f_coords');
    if (i) i.value = U.fmtCoords(lat, lon);
  };

  const photosHtml = () => {
    if (D.photos === null) return '<span class="fine">Chargement des photos…</span>';
    return D.photos.map((p, i) => (U.safeImg(p) ? '<span class="thumb"><img src="' + U.safeImg(p) + '" alt="Photo ' + (i + 1) + '"><button type="button" data-act="rmPhoto" data-i="' + i + '" aria-label="Retirer la photo ' + (i + 1) + '">' + A.icon('x') + '</button></span>' : '')).join('');
  };

  const accessFieldset = (a) => {
    const n = AC.normalize(a);
    const sel = (f) => '<label class="fld">' + esc(f.label) + '<select id="f_acc_' + f.k + '">' + [['', 'Non précisé'], ['yes', 'Oui'], ['part', 'Difficile'], ['no', 'Non']].map((o) => '<option value="' + o[0] + '"' + ((n[f.k] || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>';
    return '<fieldset class="grp" id="accGrp"' + (n.osm ? ' data-osm="1"' : '') + '><legend>♿ Accessibilité (mobilité réduite)</legend>' + AC.FIELDS.map(sel).join('') +
      '<label class="fld">Distance à pied jusqu\'à l\'eau (m)<input id="f_acc_walk" type="number" inputmode="numeric" min="0" max="20000" step="10" value="' + (n.walk != null ? n.walk : '') + '" placeholder="Non précisée"></label>' +
      '<div class="row"><button type="button" class="btn btn-small" data-act="accOsm">Chercher dans OpenStreetMap</button></div>' +
      '<small id="accMsg">Laisse « Non précisé » si tu ne sais pas : rien n\'est inventé. La recherche OpenStreetMap ne remplit que les cases encore vides, à vérifier sur place.</small></fieldset>';
  };
  const readAccess = () => {
    const a = {};
    AC.FIELDS.forEach((f) => { a[f.k] = $('#f_acc_' + f.k).value; });
    a.walk = $('#f_acc_walk').value;
    if ($('#accGrp').dataset.osm) a.osm = true;
    return AC.normalize(a);
  };

  A.openSpotDialog = (spot, coords) => {
    const isNew = !spot;
    const R = F.withDefaults(spot ? spot.rules : (coords && coords.rules) || null);
    const rawRules = spot ? spot.rules : (coords && coords.rules) || null;
    const discSel = spot ? (H.spotclass.needsClass(spot) ? [] : H.spotclass.discsOf(rawRules)) : (coords && coords.rules && (coords.rules.disc || coords.rules.discs)) ? H.spotclass.discsOf(rawRules) : ['s'];
    D = { id: spot ? spot.id : null, lat: spot ? spot.lat : coords.lat, lon: spot ? spot.lon : coords.lon, photos: [] };
    if (spot && spot.photoCount) {
      D.photos = photoCache[spot.id] || null;
      if (D.photos === null) S.store.getPhotos(spot.id).then((p) => { photoCache[spot.id] = p; if (D && D.id === spot.id) { D.photos = p.slice(); $('#photoList').innerHTML = photosHtml(); } }).catch(() => { if (D) { D.photos = []; $('#photoList').innerHTML = photosHtml(); } });
      else D.photos = D.photos.slice();
    }
    const lead = (n, label) => '<label class="chk"><input type="checkbox" name="lead" value="' + n + '"' + (R.leads.indexOf(n) !== -1 ? ' checked' : '') + '> ' + label + '</label>';
    const html =
      '<form class="dlg" id="spotForm" novalidate>' +
      '<h2>' + (isNew ? 'Nouveau spot' : 'Modifier le spot') + '</h2>' +
      '<label class="fld">Nom<input id="f_name" type="text" maxlength="80"' + (isNew ? ' autofocus' : '') + ' value="' + esc(spot ? spot.name : (coords && coords.name) || '') + '" placeholder="Ex. La Gravière" autocomplete="off" required></label>' +
      '<label class="fld">Coordonnées GPS<input id="f_coords" type="text" inputmode="text" value="' + esc(U.fmtCoords(D.lat, D.lon)) + '" autocomplete="off"><small>Déplace le repère sur la carte, ou colle ici « latitude, longitude ».</small></label>' +
      '<div class="row"><button type="button" class="btn btn-small" data-act="useMyPos">' + A.icon('locate') + 'Ma position</button></div>' +
      '<label class="fld">Notes<textarea id="f_notes" rows="3" maxlength="4000" placeholder="Accès, type de vague, marée, dangers…">' + esc(spot ? spot.notes : (coords && coords.notes) || '') + '</textarea></label>' +
      '<div class="fld"><span class="lbl">Photos</span><div class="thumbs" id="photoList">' + photosHtml() + '</div><input id="f_photos" type="file" accept="image/*" multiple><small>Réduites automatiquement. 6 photos maximum.</small></div>' +
      '<label class="fld">Lien de prévision (Windguru, Windy, Ifremer…)<input id="f_link" type="url" inputmode="url" value="' + esc(spot ? spot.linkUrl : '') + '" placeholder="https://"></label>' +
      '<label class="fld">Webcam du spot (lien)<input id="f_webcam" type="url" inputmode="url" maxlength="500" value="' + esc((rawRules && rawRules.webcam) || '') + '" placeholder="https://"><small>Colle l\'adresse de la page de la webcam. Sans idée : enregistre, puis « Chercher une webcam » dans la fiche. Houle ouvre seulement le site, sans copier les images.</small></label>' +
      '<label class="fld">Bouée de référence (lien)<input id="f_buoy" type="url" inputmode="url" maxlength="500" value="' + esc((rawRules && rawRules.buoy) || '') + '" placeholder="https://"><small>Page d\'une bouée proche qui mesure la houle en direct. Houle ouvre seulement le site, sans copier les mesures.</small></label>' +
      '<fieldset class="grp"><legend>Discipline(s) sur ce spot</legend><div class="chks">' + H.spotclass.DISCS.map((d) => '<label class="chk"><input type="checkbox" name="disc" value="' + d.k + '"' + (discSel.indexOf(d.k) !== -1 ? ' checked' : '') + '> ' + d.label + '</label>').join('') + '</div><small>Plusieurs possibles. Laisse tout décoché si tu ne sais pas encore : le spot restera « à classer ».</small></fieldset>' +
      '<label class="fld">Marée qui marche bien<select id="f_tide"><option value="">Non précisée</option>' + Object.keys(TIDE).map((k) => '<option value="' + k + '"' + (R.tide === k ? ' selected' : '') + '>' + TIDE[k][0].toUpperCase() + TIDE[k].slice(1) + '</option>').join('') + '</select><span class="fine">Pour mémoire : elle s\'affiche sur la fiche du spot. « Je ne sais pas » valide quand même le spot, sans limiter la marée ; tu pourras préciser plus tard.</span></label>' +
      accessFieldset(R.access) +
      '<fieldset class="grp"><legend>Quand ça marche pour toi</legend>' +
      '<div class="grid2"><label class="fld">Houle min (m)<input id="f_waveMin" type="number" step="0.1" min="0" value="' + R.waveMin + '"></label><label class="fld">Houle max (m)<input id="f_waveMax" type="number" step="0.1" min="0" value="' + R.waveMax + '"></label>' +
      '<label class="fld">Puissance : période min (s)<input id="f_period" type="number" step="1" min="0" value="' + R.periodMin + '"></label><label class="fld">Période max (s), vide = pas de limite<input id="f_periodMax" type="number" step="1" min="0" value="' + (R.periodMax > 0 ? R.periodMax : '') + '" placeholder="ex. 16"></label><label class="fld">Vent max (km/h)<input id="f_wind" type="number" step="1" min="0" value="' + R.windMax + '"></label>' +
      '<label class="fld">Surf à partir de (h)<input id="f_hFrom" type="number" step="1" min="0" max="23" value="' + R.hourFrom + '"></label><label class="fld">jusqu\'à (h)<input id="f_hTo" type="number" step="1" min="1" max="24" value="' + R.hourTo + '"></label></div>' +
      '<div class="grid2"><label class="fld">Marée : hauteur min (m)<input id="f_tideMin" type="number" step="0.1" value="' + (typeof R.tideMin === 'number' ? R.tideMin : '') + '" placeholder="ex. -1"></label><label class="fld">Marée : hauteur max (m)<input id="f_tideMax" type="number" step="0.1" value="' + (typeof R.tideMax === 'number' ? R.tideMax : '') + '" placeholder="ex. 1,5"></label></div>' +
      '<small>Niveau de la mer d\'après le modèle mondial : 0 = niveau moyen, positif = marée haute, négatif = basse. Ordre de grandeur, pas les annuaires officiels.</small>' +
      '<fieldset class="grp"><legend>Hauteur d\'eau (comme marée.info)</legend><div id="tideGauge"></div><input id="f_tidePort" type="hidden" value="' + esc((rawRules && rawRules.tidePort) || '') + '"><input id="f_tideK" type="hidden" value="' + (typeof R.tideK === 'number' ? R.tideK : '') + '"><input id="f_coefMin" type="hidden" value="' + (typeof R.coefMin === 'number' ? R.coefMin : '') + '"><input id="f_coefMax" type="hidden" value="' + (typeof R.coefMax === 'number' ? R.coefMax : '') + '"><input id="f_coefScale" type="hidden" value="' + (typeof R.coefScale === 'number' ? R.coefScale : '') + '"></fieldset>' +
      '<div class="grid2"><label class="fld">Mètres d\'eau min<input id="f_waterMin" type="number" step="0.1" min="0" value="' + (typeof R.waterMin === 'number' ? R.waterMin : '') + '" placeholder="ex. 2"></label><label class="fld">Mètres d\'eau max<input id="f_waterMax" type="number" step="0.1" min="0" value="' + (typeof R.waterMax === 'number' ? R.waterMax : '') + '" placeholder="ex. 4"></label>' +
      '<label class="fld">Eau au niveau moyen (m)<input id="f_waterRef" type="number" step="0.1" value="' + (typeof R.waterRef === 'number' ? R.waterRef : '') + '" placeholder="calage du spot"></label></div>' +
      '<details class="cal"><summary>Caler les mètres d\'eau du spot</summary><p class="fine">Un jour où tu y étais : à quelle heure et combien de mètres d\'eau il y avait (environ). Houle en déduit combien il y a d\'eau sur ce spot au niveau moyen de la mer.</p><div class="grid2"><label class="fld">Jour<input id="cal_date" type="date"></label><label class="fld">Heure<input id="cal_hour" type="number" min="0" max="23" step="1" placeholder="ex. 15"></label><label class="fld">Mètres d\'eau ce jour-là<input id="cal_m" type="number" step="0.1" min="0" placeholder="ex. 3"></label></div><button type="button" class="btn btn-small" data-act="calWater">Caler</button> <span class="fine" id="calMsg" aria-live="polite"></span></details>' +
      '<p class="fine">Pour que le spot soit <b>validé</b> (et surveillé tout seul), il lui faut : un nom, une discipline, la taille et la puissance de la houle, son orientation, l\'orientation et la force du vent, et la fourchette de marée. Coche donc les deux limites de direction ci-dessous.</p>' +
      '<label class="chk"><input id="f_dirOn" type="checkbox"' + (R.dirOn ? ' checked' : '') + '> Limiter la direction du vent</label>' +
      '<div class="grid2" id="dirRow"><label class="fld">Vent venant de (°)<input id="f_dirFrom" type="number" step="5" min="0" max="360" value="' + R.dirFrom + '"></label><label class="fld">à (°)<input id="f_dirTo" type="number" step="5" min="0" max="360" value="' + R.dirTo + '"></label><label class="fld">Orange avant (°)<input id="f_dirOrL" type="number" step="5" min="0" max="180" value="' + (R.dirOrL || 0) + '"></label><label class="fld">Orange après (°)<input id="f_dirOrR" type="number" step="5" min="0" max="180" value="' + (R.dirOrR || 0) + '"></label></div>' +
      '<small>0° = nord, 90° = est, 180° = sud, 270° = ouest. Le vent de terre (offshore) vient de l\'intérieur des terres.</small>' +
      '<label class="chk"><input id="f_swOn" type="checkbox"' + (R.swellOn ? ' checked' : '') + '> Limiter la direction de la houle</label>' +
      '<div class="grid2" id="swRow"><label class="fld">Houle venant de (°)<input id="f_swFrom" type="number" step="5" min="0" max="360" value="' + R.swellFrom + '"></label><label class="fld">à (°)<input id="f_swTo" type="number" step="5" min="0" max="360" value="' + R.swellTo + '"></label><label class="fld">Orange avant (°)<input id="f_swOrL" type="number" step="5" min="0" max="180" value="' + (R.swellOrL || 0) + '"></label><label class="fld">Orange après (°)<input id="f_swOrR" type="number" step="5" min="0" max="180" value="' + (R.swellOrR || 0) + '"></label></div>' +
      '<small>Vert = de « venant de » à « à ». Orange = la bande en plus, avant le vert et après le vert : ça rentre mais le spot est moyen (créneau limite, pas d\'alerte). 0 = pas d\'orange de ce côté. Au-delà : rouge, pas de vagues.</small>' +
      '<div class="row"><button type="button" class="btn btn-small" data-act="sectors">Régler les secteurs sur la carte</button><button type="button" class="btn btn-small" data-act="sectorsAuto">Proposer un vert d\'après la côte</button></div>' +
      '<small>Direction d\'où arrive la houle : ouest = 270°, nord-ouest = 315°. Les jours où elle arrive d\'ailleurs sont écartés.</small></fieldset>' +
      '<fieldset class="grp"><legend>Me prévenir</legend><div class="chks">' + lead(7, '7 jours avant') + lead(3, '3 jours avant') + lead(1, 'la veille') + lead(0, 'le matin même') + '</div><label class="chk"><input id="f_alertLimit" type="checkbox"' + (R.alertLimit ? ' checked' : '') + '> Me prévenir aussi des créneaux limites (orange)</label><small>Par défaut, seuls les créneaux parfaits (vert) déclenchent une alerte.</small></fieldset>' +
      '<p class="form-err" id="spotErr" role="alert" hidden></p>' +
      '<div class="dlg-actions">' + (isNew ? '' : '<button type="button" class="btn btn-danger" data-act="delSpot">Supprimer</button>') + '<span class="sp"></span><button type="button" class="btn" data-act="closeDlg">Annuler</button><button type="submit" class="btn btn-primary">Enregistrer</button></div></form>';

    A.dialog.open(html, (d) => {
      if (A.waterGauge) A.waterGauge();
      const dirRow = $('#dirRow', d), dirOn = $('#f_dirOn', d);
      const syncDir = () => {
        dirRow.style.opacity = dirOn.checked ? '1' : '.45';
        dirRow.querySelectorAll('input').forEach((i) => { i.disabled = !dirOn.checked; });
      };
      dirOn.addEventListener('change', syncDir);
      syncDir();
      const swRow = $('#swRow', d), swOn = $('#f_swOn', d);
      const syncSw = () => {
        swRow.style.opacity = swOn.checked ? '1' : '.45';
        swRow.querySelectorAll('input').forEach((i) => { i.disabled = !swOn.checked; });
      };
      swOn.addEventListener('change', syncSw);
      syncSw();
      $('#f_coords', d).addEventListener('input', (e) => {
        const c = U.parseCoords(e.target.value);
        e.target.classList.toggle('is-bad', !c && e.target.value.trim() !== '');
        if (c) { D.lat = c.lat; D.lon = c.lon; S.mapObj.setTempPin(c.lat, c.lon); }
      });
      $('#f_photos', d).addEventListener('change', async (e) => {
        const files = Array.from(e.target.files); e.target.value = '';
        if (D.photos === null) return;
        for (const f of files) {
          if (D.photos.length >= 6) { A.toast('6 photos maximum'); break; }
          try { D.photos.push(await U.compressImage(f)); } catch (err) { A.toast('Photo illisible', 'error'); }
        }
        $('#photoList').innerHTML = photosHtml();
      });
      $('#spotForm', d).addEventListener('submit', (e) => { e.preventDefault(); saveSpot().catch((err) => showErr(err.message)); });
    }, { onclose: () => { D = null; if (S.mapObj) S.mapObj.setTempPin(null); A.stopAdd(); } });

    S.mapObj.setTempPin(D.lat, D.lon);
    if (S.mapObj.ready) S.mapObj.flyTo(D.lat, D.lon, 14);
  };

  const showErr = (m) => { const e = $('#spotErr'); if (e) { e.textContent = m; e.hidden = false; } };

  async function saveSpot() {
    const name = $('#f_name').value.trim();
    if (!name) return showErr('Donne un nom au spot.');
    const c = U.parseCoords($('#f_coords').value);
    if (!c) return showErr('Coordonnées non reconnues. Exemple : 43.48123, -1.55678');
    const linkRaw = $('#f_link').value.trim();
    const link = linkRaw ? U.safeUrl(linkRaw) : '';
    if (linkRaw && !link) return showErr('Le lien doit commencer par https://');
    const camRaw = $('#f_webcam').value.trim(), cam = U.webcam(camRaw);
    if (camRaw && !cam) return showErr('Webcam : colle une adresse web, par exemple https://…');
    const buoyRaw = $('#f_buoy').value.trim(), buoy = U.buoy(buoyRaw);
    if (buoyRaw && !buoy) return showErr('Bouée : colle une adresse web, par exemple https://…');
    const waveMin = num($('#f_waveMin').value, 0), waveMax = num($('#f_waveMax').value, 99);
    if (waveMin > waveMax) return showErr('La houle minimale doit être inférieure à la houle maximale.');
    const pMin = num($('#f_period').value, 0), pMax = num($('#f_periodMax').value, 0);
    if (pMax > 0 && pMax < pMin) return showErr('La période maximale doit être supérieure à la période minimale.');
    const hourFrom = Math.round(num($('#f_hFrom').value, 7)), hourTo = Math.round(num($('#f_hTo').value, 20));
    if (hourFrom >= hourTo) return showErr("L'heure de début doit être avant l'heure de fin.");
    const tMinRaw = $('#f_tideMin').value.trim(), tMaxRaw = $('#f_tideMax').value.trim();
    const tMin = tMinRaw === '' ? null : parseFloat(tMinRaw.replace(',', '.')), tMax = tMaxRaw === '' ? null : parseFloat(tMaxRaw.replace(',', '.'));
    if ((tMin === null) !== (tMax === null)) return showErr('Marée : renseigne les deux hauteurs (min et max), ou aucune.');
    if (tMin !== null && (!isFinite(tMin) || !isFinite(tMax) || tMin > tMax)) return showErr('Marée : la hauteur minimale doit être inférieure à la hauteur maximale.');
    const rules = {
      waveMin, waveMax, periodMin: num($('#f_period').value, 0), periodMax: num($('#f_periodMax').value, 0), windMax: num($('#f_wind').value, 99), hourFrom, hourTo, minHours: 2,
      dirOn: $('#f_dirOn').checked, dirFrom: num($('#f_dirFrom').value, 0), dirTo: num($('#f_dirTo').value, 360),
      dirOrL: Math.max(0, num($('#f_dirOrL').value, 0)), dirOrR: Math.max(0, num($('#f_dirOrR').value, 0)), swellOrL: Math.max(0, num($('#f_swOrL').value, 0)), swellOrR: Math.max(0, num($('#f_swOrR').value, 0)),
      swellOn: $('#f_swOn').checked, swellFrom: num($('#f_swFrom').value, 0), swellTo: num($('#f_swTo').value, 360), tide: $('#f_tide').value, access: readAccess(),
      alertLimit: !!($('#f_alertLimit') && $('#f_alertLimit').checked),
      leads: Array.from(document.querySelectorAll('input[name="lead"]:checked')).map((i) => parseInt(i.value, 10)),
    };
    if (cam) rules.webcam = cam.url;
    if (buoy) rules.buoy = buoy.url;
    const tidePort = $('#f_tidePort') && $('#f_tidePort').value;   // choisi dans « Mes sources », à ne pas perdre en modifiant
    if (tidePort) rules.tidePort = tidePort;
    const discs = Array.from(document.querySelectorAll('input[name="disc"]:checked')).map((i) => i.value);
    if (discs.length) Object.assign(rules, H.spotclass.classify({}, discs)); else rules.unclassified = true;
    if (tMin !== null) { rules.tideMin = tMin; rules.tideMax = tMax; }
    else if (rules.tide === 'unknown') { rules.tideMin = -9; rules.tideMax = 9; }   // « je ne sais pas » : pas de limite, mais le spot peut être validé
    const wMinRaw = $('#f_waterMin').value.trim(), wMaxRaw = $('#f_waterMax').value.trim(), wRefRaw = $('#f_waterRef').value.trim();
    if (wMinRaw !== '' || wMaxRaw !== '') {
      const wMin = parseFloat(wMinRaw.replace(',', '.')), wMax = parseFloat(wMaxRaw.replace(',', '.')), wRef = parseFloat(wRefRaw.replace(',', '.'));
      if (!isFinite(wMin) || !isFinite(wMax) || wMin > wMax) return showErr('Mètres d\'eau : renseigne le minimum et le maximum (minimum plus petit que maximum).');
      if (!isFinite(wRef)) return showErr('Mètres d\'eau : il faut caler le spot (eau au niveau moyen, ou « Caler les mètres d\'eau »).');
      Object.assign(rules, { waterMin: wMin, waterMax: wMax, waterRef: wRef });
    }
    // marée : amplitude recalée sur le port (k) et coefficient min / max (valable partout) ; effacés si on n'a plus de limite
    const hv = (id) => { const e = document.getElementById(id), v = parseFloat(String(e && e.value || '').replace(',', '.')); return isFinite(v) ? v : null; };
    ['tideK', 'coefMin', 'coefMax', 'coefScale'].forEach((k) => { delete rules[k]; });
    if (hv('f_tideK') != null) rules.tideK = hv('f_tideK');
    if (hv('f_coefMin') != null && hv('f_coefMax') != null && hv('f_coefScale') != null) Object.assign(rules, { coefMin: hv('f_coefMin'), coefMax: hv('f_coefMax'), coefScale: hv('f_coefScale') });
    const spot = { id: D.id || U.uid(), name, lat: c.lat, lon: c.lon, notes: $('#f_notes').value.trim(), linkUrl: link, rules };
    if (D.photos !== null) spot.photos = D.photos;
    const isNew = !D.id;
    const saved = await S.store.saveSpot(spot);
    if (spot.photos) photoCache[saved.id] = spot.photos;
    const i = S.spots.findIndex((s) => s.id === saved.id);
    if (i >= 0) S.spots[i] = saved; else S.spots.push(saved);
    S.selectedId = saved.id;
    S.tab = 'spots';
    A.dialog.close();
    A.render();
    const miss = H.spotclass.missing(saved);
    A.toast(!miss.length ? 'Spot validé : Houle le surveille et t\'alertera' : (isNew ? 'Spot ajouté' : 'Spot enregistré') + ' · à compléter : ' + miss.length + ' point(s)');
    A.refreshForecasts(false, saved);
  }

  Object.assign(A.actions, {
    closeDlg() { A.dialog.close(); },
    accFilter() { S.accessOnly = !S.accessOnly; A.render(); },
    async accOsm(el) {
      if (!D) return;
      const msg = $('#accMsg');
      el.disabled = true; msg.textContent = 'Recherche en cours…';
      try {
        const sug = await AC.lookupOsm(D.lat, D.lon);
        if (AC.isEmpty(sug)) { msg.textContent = 'OpenStreetMap ne donne rien sur l\'accessibilité autour de ce point. Ça ne veut pas dire que c\'est inaccessible : laisse « Non précisé » ou renseigne-le toi-même.'; return; }
        const merged = AC.merge(readAccess(), sug);
        AC.FIELDS.forEach((f) => { $('#f_acc_' + f.k).value = merged[f.k] || ''; });
        $('#f_acc_walk').value = merged.walk != null ? merged.walk : '';
        $('#accGrp').dataset.osm = '1';
        msg.textContent = 'Cases vides remplies d\'après OpenStreetMap (contributeurs bénévoles). À vérifier sur place avant de compter dessus.';
      } catch (e) { msg.textContent = e.message || 'OpenStreetMap indisponible pour le moment.'; } finally { el.disabled = false; }
    },
    rmPhoto(el) { if (D && D.photos) { D.photos.splice(parseInt(el.dataset.i, 10), 1); $('#photoList').innerHTML = photosHtml(); } },
    async useMyPos() {
      const p = await S.mapObj.locate();
      D.lat = p.lat; D.lon = p.lon;
      $('#f_coords').value = U.fmtCoords(p.lat, p.lon);
      S.mapObj.setTempPin(p.lat, p.lon); S.mapObj.flyTo(p.lat, p.lon, 16);
    },
    async delSpot() {
      const s = S.spots.find((x) => x.id === D.id);
      if (!s || !confirm('Supprimer « ' + s.name + ' » ? Cette action est définitive.')) return;
      await S.store.deleteSpot(s.id);
      S.spots = S.spots.filter((x) => x.id !== s.id);
      delete S.fc[s.id]; delete photoCache[s.id];
      if (S.selectedId === s.id) S.selectedId = null;
      A.dialog.close();
      A.recompute();
      A.toast('Spot supprimé');
    },
  });

  /* ---------- barre de recherche de la carte ---------- */
  const results = $('#searchResults');
  $('#searchForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const q = $('#searchInput').value.trim();
    results.hidden = true;
    if (!q) return;
    const c = U.parseCoords(q);
    if (c) { S.mapObj.flyTo(c.lat, c.lon, 15); A.openSpotDialog(null, c); return; }
    const known = A.searchKnown ? A.searchKnown(q) : [];
    const knownHtml = known.map((k) => '<li><button type="button" data-act="goKnown" data-i="' + k.i + '"><b>' + esc(k.name) + '</b> <span class="fine">spot connu · ' + esc(k.region) + '</span></button></li>').join('');
    try {
      const res = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=fr&q=' + encodeURIComponent(q));
      if (!res.ok) throw new Error('Recherche indisponible');
      const list = await res.json();
      results.innerHTML = knownHtml + (list.length
        ? list.map((r) => '<li><button type="button" data-act="goPlace" data-lat="' + esc(r.lat) + '" data-lon="' + esc(r.lon) + '">' + esc(r.display_name) + '</button></li>').join('')
        : (knownHtml ? '' : '<li class="none">Aucun résultat</li>'));
      results.hidden = false;
    } catch (e) {
      if (knownHtml) { results.innerHTML = knownHtml; results.hidden = false; } else A.toast('Recherche indisponible pour le moment', 'error');
    }
  });
  A.actions.goPlace = (el) => {
    results.hidden = true;
    S.mapObj.flyTo(parseFloat(el.dataset.lat), parseFloat(el.dataset.lon), 13);
  };
  $('#btnLocate').addEventListener('click', () => {
    S.mapObj.locate().then((p) => S.mapObj.flyTo(p.lat, p.lon, 14)).catch(A.fail);
  });
  $('#btnSat').addEventListener('click', (ev) => {
    const on = S.mapObj.toggleSatellite();
    ev.currentTarget.setAttribute('aria-pressed', String(!!on));
  });
  $('#btnCancelAdd').addEventListener('click', () => A.stopAdd());
  $('#dlg').addEventListener('cancel', (ev) => { if ($('#dlg').dataset.locked) ev.preventDefault(); });
})();
