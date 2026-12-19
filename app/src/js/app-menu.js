/* Houle - menu à trois traits (☰) : au départ sur téléphone, seule la carte est visible ;
   le menu ouvre une petite page avec tous les éléments (Conditions, Mes spots, Alertes, Marées, J'ai surfé, Aide…). */
(function () {
  const H = globalThis.Houle, A = H.app, S = A.S;
  const entry = (act, extra, ico, label, hint, n, big) => '<li><button type="button" class="menu-item' + (big ? ' menu-item--big' : '') + '" data-act="' + act + '" ' + extra + '><span class="menu-ico" aria-hidden="true">' + ico + '</span><span class="menu-txt"><b>' + label + '</b><small>' + hint + '</small></span>' + (n ? '<span class="badge">' + n + '</span>' : '') + '</button></li>';
  const group = (title, items) => '<h3 class="menu-group">' + title + '</h3><ul class="menu-list">' + items + '</ul>';

  /* A2 : trois gros choix d'abord, le reste rangé par famille. Sur téléphone on démarre carte seule (onglets cachés) :
     les pastilles (alertes d'aujourd'hui et demain, messages) sont donc reprises ici. */
  /* âge des prévisions gardées des spots suivis (bloc vide s'il n'y a aucun spot) */
  function freshness() {
    const fol = (S.spots || []).filter((x) => H.spotclass.isFollowed(x));
    if (!fol.length) return '';
    const fs = fol.map((x) => S.fc[x.id]).filter((f) => f && f.days);
    const k = H.sources.keptAge(fs.map((f) => f.fetchedAt), Date.now(), fs.some((f) => f.stale));
    return '<p class="menu-fresh menu-fresh-' + k.level + '" role="status">' + (k.level === 'fresh' ? '✅ ' : '⚠️ ') + H.util.esc(k.text) + '</p>';
  }

  function html() {
    const social = !!(S.store && S.store.social), b = A.badges();
    let out = '<ul class="menu-list">' +
      entry('menuGo', 'data-go="cond"', '🌊', 'Voir les conditions', 'La houle et le vent sur la carte', 0, true) +
      entry('menuGo', 'data-go="spots"', '📍', 'Mes spots', 'Ma liste et leurs prévisions', 0, true) +
      entry('menuSurf', '', '🏄', 'J\'ai surfé', 'Noter une session et retrouver les conditions', 0, true) + '</ul>' + freshness() +
      group('Préparer ma sortie',
        entry('menuGo', 'data-go="alerts"', '🔔', 'Alertes', b.alerts ? b.alerts + (b.alerts > 1 ? ' créneaux' : ' créneau') + ' aujourd\'hui ou demain' : 'Les bons créneaux à venir', b.alerts) +
        entry('menuGo', 'data-go="tides"', '🌙', 'Marées', 'Heures de pleine et basse mer'));
    if (social) out += group('Avec mes amis',
      entry('menuGo', 'data-go="friends"', '👥', 'Amis', 'Mes amis', b.friends) +
      entry('menuGo', 'data-go="maps"', '🗺️', 'Cartes', 'Cartes partagées', b.maps) +
      entry('menuGo', 'data-go="inbox"', '✉️', 'Reçu', 'Invitations et messages', b.inbox));
    out += group('Réglages et aide',
      entry('a11y', '', '♿', 'Accessibilité', 'Texte plus gros, contraste, voix') + entry('tour', '', '❓', 'Aide', 'Comment ça marche'));
    return '<div class="dlg menu"><div class="menu-head"><h2>Menu</h2><button class="btn btn-small" data-act="closeDlg" aria-label="Fermer le menu">Fermer</button></div>' + out + '</div>';
  }

  Object.assign(A.actions, {
    menuOpen: () => A.dialog.open(html()),
    menuSurf: () => { A.dialog.close(); A.actions.seOpen(); },
    menuGo(el) {
      const go = el.dataset.go;
      A.dialog.close();
      if (go === 'cond') { A.actions.mode({ dataset: { m: 'cond' } }); A.panelFull && A.panelFull(false); return; }
      if (A.cond && A.cond.active) A.actions.mode({ dataset: { m: 'normal' } });
      A.actions.tab({ dataset: { tab: go } });
      A.panelFull && A.panelFull(false);
    },
  });

  /* téléphone en vertical : on démarre sur la carte seule */
  try { if (globalThis.matchMedia && matchMedia('(max-width: 820px)').matches) A.panelFull && A.panelFull(true); } catch (e) { /* ignoré */ }
})();
