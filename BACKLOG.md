# Liste des chantiers Houle
Le rapport du lundi et la tâche planifiée prennent les chantiers non cochés dans l'ordre. Coche (`[x]`) ce qui est fait, ajoute tes idées en bas, change l'ordre pour changer les priorités.

## Fait
- [x] Marée préférée par spot
- [x] Onglet « Week-end » : classement des spots autour de moi
- [x] Lien de partage d'un spot ou d'une session, sans compte
- [x] Appli installable sur l'écran d'accueil et utilisable hors connexion

## PRIORITÉ ABSOLUE — demandes d'Enzo du 21/11 (à traiter dans cet ordre, avant tout le reste)
**Principe : pour chaque point (spot, session « j'ai surfé »), toujours prendre la donnée la plus précise et la plus proche, et dire d'où elle vient.**

### A. Simplifier l'appli (elle n'est pas claire quand on arrive dessus)
- [~] **A1. Carnet « J'ai surfé » bien visible** (21/11 : bouton « + J'ai surfé » dans la barre d'onglets, fait et testé en simulation, À VÉRIFIER sur téléphone ; 24/11 : recherche par nom + point sur la carte + spots connus dans « J'ai surfé », fait et testé en simulation, À VÉRIFIER sur téléphone) : bouton principal toujours accessible (onglet ou gros bouton « + J'ai surfé » dans la barre du bas), pas caché dans Mes spots. Parcours en 3 gestes : où (spot ou point sur la carte) → quand → l'appli cherche les conditions toute seule.
- [~] **A2. Écran d'accueil clair** (22/11 : menu ☰ avec une phrase par entrée et carte seule au départ sur téléphone, fait ; 14/12 : 3 gros choix en tête du menu, le reste rangé par famille, pastille des alertes dans le menu, onglet renommé « Mes spots », testé en simulation, À VÉRIFIER sur téléphone ; reste seulement : retirer la barre d'onglets une fois le menu validé par Enzo) : 3 gros choix (Voir les conditions · Mes spots · J'ai surfé), une phrase d'explication chacun ; revoir les noms des onglets (Conditions, Marées, Week-end, Spots, Alertes…) et regrouper ce qui se ressemble.
- [x] **A3. Mode simple par défaut** (22/11 : fait dans Mes spots — phrase de verdict par spot, tableau replié, bascule simple/détaillé gardée sur l'appareil ; testé en simulation, À VÉRIFIER sur téléphone ; 24/11 : phrase aussi dans Alertes (« Tes spots en une phrase ») et pourquoi d'un « Pas la peine », testé en simulation ; 29/11 : phrase aussi dans la fiche d'un spot connu, et ligne « en mots simples » dans le détail Conditions, testé en simulation, À VÉRIFIER sur téléphone ; 20/12 : phrase aussi dans la bulle de la carte des spots connus (une fois leur prévision chargée ; étiquette fixe en une ligne, seulement « ça vaut le coup » ou « peut-être »), testé en simulation, À VÉRIFIER sur téléphone ; 21/12 : il n'y a pas de bulle sur la carte Conditions (un toucher ouvre la fiche du point) : la phrase simple est maintenant tout en haut de cette fiche, et à moins de 5 km d'un de mes spots surveillés elle dit « ça vaut le coup / pas la peine » d'après ses réglages ; testé en simulation, À VÉRIFIER sur téléphone) : moins de chiffres, une phrase par spot (« ça vaut le coup / pas la peine »), détails sur demande.
- [ ] **A4. Test avec Enzo sur téléphone** : refaire le parcours « je trouve où faire X » pour 5 actions (ajouter un spot, noter une session, voir la marée, voir une bouée, voir les alertes) et corriger ce qui bloque.

### B. Marée toujours du port le plus proche
- [x] **B1. Port le plus proche automatique** (23/11 : fait pour la liste des 25 ports de France ; indiqué dans Marées pour un spot ou le centre de la carte, avec bouton « Voir ce port », et dans « J'ai surfé » ; testé en simulation, À VÉRIFIER sur téléphone ; 26/11 : choix manuel d'un autre port dans « J'ai surfé » (bouton « Changer de port »), fait et testé en simulation, À VÉRIFIER sur téléphone ; 27/11 : port mémorisé et affiché dans le carnet ; 4/12 : port et bouton « Voir la marée ici » sur mes spots, les spots connus et un point de la carte Conditions, testé en simulation, À VÉRIFIER sur téléphone ; plus de ports = B3) **Version d'origine :** pour tout point (spot, session, point sur la carte) ; afficher « Marée : port de X, à N km » ; choix manuel d'un autre port possible.
- [~] **B2. Utiliser ce port dans la session « J'ai surfé »** et dans le critère marée des spots (au lieu du modèle mondial seul). Garder Open-Meteo en secours et le dire. (3/12 : hauteur d'eau et coefficient estimé dans « J'ai surfé » et le carnet, amplitude recalée sur les niveaux SHOM ; fourchette de hauteur d'eau proposée pour le spot ; secours sur le modèle et c'est écrit ; testé en simulation, À VÉRIFIER sur téléphone avec le vrai service. Reste : les HEURES de marée viennent toujours du modèle (B3) ; l'ancien critère « Marée : hauteur min / max » reste en niveau du modèle)
- [ ] **B3. Plus de ports** (Bretagne détaillée, Atlantique, Méditerranée, monde) avec une source libre de droits (voir chantier Marées : constantes harmoniques libres, pas de copie des prédictions SHOM). (4/12 : bloqué depuis la tâche planifiée. Piste : paquet npm @neaps/tide-database, qui contiendrait des constantes TICON-4 ; l'accès au registre npm a été refusé (403), pas contourné ; licence NON vérifiée. À faire avec Enzo : confirmer qu'on peut le télécharger par une action GitHub après lecture de la licence.)

### C. Bouées en direct (Pierres Noires, Belle-Île, etc.)
- [ ] **C1. Répertorier les bouées** avec une source libre et légale (candidats à vérifier : NDBC/NOAA pour le monde, CANDHIS/CEREMA pour la France, Copernicus In Situ, EMODnet Physics, Puertos del Estado en Espagne). Vérifier les licences et l'accès sans compte ; ne jamais contourner un blocage. Fichier de bouées construit par une action GitHub (nom, position, source, dernier relevé). (5/12, vérifié, rien codé : **CANDHIS** (CEREMA : bouées côtières françaises) a une API avec clé à demander par écrit, licence non précisée dans sa notice https://candhis.cerema.fr/doc/04_Candhis_API_v1_Utilisateur.pdf → Enzo doit écrire à l'équipe Candhis en demandant la clé ET le droit de réafficher les données. **NOAA/NDBC** https://www.ndbc.noaa.gov/data/latest_obs/latest_obs.txt : domaine public pour ses propres données, mais les données de partenaires (dont les bouées européennes 62xxx) restent sous la licence du fournisseur https://www.weather.gov/disclaimer ; et au relevé du 5/12 16 h, près de la France : surtout vent/pression, aucune houle en Bretagne ni dans le golfe de Gascogne.)
- [ ] **C2. Bouées sur la carte** : pastilles cliquables ; fiche avec hauteur, période, direction de houle, vent, température de l'eau, heure du dernier relevé, courbe des dernières 24 h.
- [ ] **C3. Bouée la plus proche d'un spot** : « Bouée de référence » affichée dans la fiche (à N km), choix manuel possible ; comparaison « prévision vs bouée maintenant » pour juger la fiabilité.
- [ ] **C4. Bouées dans la session « J'ai surfé »** : si une bouée proche a des relevés pour ces heures, les utiliser à la place du modèle (mesure réelle), et le dire.
- [ ] **C5. Alertes / carnet** : utiliser la bouée pour vérifier qu'une houle annoncée arrive vraiment.

### D. Précision par point
- [~] **D1. Hiérarchie des sources, affichée à l'écran** (10/12 : fait aussi dans Alertes (heure des prévisions, avertissement sur la session, spot sans prévision signalé) et dans « J'ai surfé » (source, distance, heure, gardé dans le carnet si le point est loin), testé en simulation, À VÉRIFIER sur téléphone ; 8/12 : source, distance du point calculé et heure du téléchargement écrits dans la fiche d'un spot, d'un spot connu et d'un point de la carte Conditions ; mise en garde si le point de houle est à plus de 10 km ou la prévision vieille de plus de 3 h ; testé en simulation, À VÉRIFIER sur téléphone avec le vrai service Open-Meteo. Reste : niveau « mesure » quand les bouées existeront (C1) ; « modèle côtier / mondial » non affiché car l'appli ne sait pas quel modèle Open-Meteo a utilisé) : bouée proche (mesure) > modèle côtier > modèle mondial ; toujours écrire la source et la distance.
- [~] **D2. Fiche d'un point : « Mes sources »** (12/12 : fait pour mes spots — port de marée au choix (gardé avec le spot et repris par Marées, « J'ai surfé » et les curseurs de hauteur d'eau), lien de bouée, modèle affiché ; testé en simulation, À VÉRIFIER sur téléphone. Reste : spots connus et points de la carte ; le modèle n'est pas modifiable, il n'y en a qu'un) : port de marée, bouée, modèle utilisé, avec possibilité de les changer.

### E. Demandes d'Enzo du 21/11 (suite)
- [~] **E1. Marée exacte : surcote et décote** (24/11 : case + courbe pointillée + « ? » dans Marées, estimation par la pression seule ; reste : effet du vent, validation REFMAR, surcote dans J'ai surfé et les spots)  : corriger la marée prévue avec la pression atmosphérique (environ 1 hPa en moins = 1 cm d'eau en plus) et le vent (poussée vers la côte), à partir des prévisions météo ; afficher « marée prévue + surcote/décote = hauteur attendue » avec un petit point « ? » qui explique en français simple ce que sont la surcote (l'eau monte plus haut que prévu : basse pression, vent vers la côte) et la décote (l'inverse). À valider contre les relevés de marégraphes (REFMAR en France, si accès libre) ; dire que c'est une estimation.
- [ ] **E2. Anémomètres / stations de vent en direct** près du spot (stations météo, sémaphores, bouées avec vent) : vent mesuré, rafales, heure du relevé, à côté de la prévision ; même logique que les bouées (source libre, la plus proche, distance affichée).
- [x] **E3. Webcams de spots** (5/12 : lien choisi à la main par spot ; bouton dans la fiche, repère 📹 sur la carte (on touche le spot puis le bouton), lien sur l'alerte du jour, « Chercher une webcam » ; aucune image copiée ; testé en simulation, À VÉRIFIER sur téléphone. Pas fait : proposer toute seule une webcam proche) : lien ou image de webcams gratuites près du spot, cliquables depuis la fiche et la carte. À vérifier d'abord : conditions d'utilisation de chaque site (ne pas copier les images ni contourner un blocage ; un simple lien qui ouvre le site de la webcam est le plus sûr). Webcam « de référence » par spot, choisie à la main.
- [~] **E4. Tout ce qui rend les données plus claires et plus sûres** (13/12 : sans réseau ou service en panne, la dernière prévision gardée (48 h maximum) reste affichée avec son heure, sur le spot, dans Alertes et sur les spots connus ; pas de notification sur une prévision non actualisée ; actualisation toute seule au retour sur l'appli ou du réseau ; testé en simulation, À VÉRIFIER sur téléphone en mode avion. Reste : indicateur de confiance, code couleur commun, onglet Marées hors connexion) : pour chaque chiffre, la source, l'heure et la distance ; un indicateur de confiance simple (mesure en direct / modèle côtier / modèle mondial) ; code couleur identique partout.
- [~] **E5. « Autour de moi » avec mes spots** (9/12 : tri du plus proche au plus loin et distance sur chaque ligne de Mes spots, testé en simulation, À VÉRIFIER sur téléphone ; reste : rayon sur les pastilles de la carte, choix du tri) : le rayon s'applique aussi à mes spots et au classement, trié du plus proche au plus loin (ou choix du tri) ; rayon aussi sur les pastilles de la carte.
- [~] **E6. Spots « à classer » : pouvoir les mettre de côté** (7/12 : bouton « Plus tard » dans « Classer », bandeau « N spots mis de côté · Les reprendre », bandeau et « Classer » limités au rayon « Autour de moi » ; testé en simulation, À VÉRIFIER sur téléphone, surtout les 3 boutons en bas de la fiche sur petit écran. Reste : groupe/filtre par pays, « Classer ceux d'autour de moi d'abord ») : bouton « Passer / plus tard » qui les range hors de la liste principale (ex. les spots d'Indonésie), filtre ou groupe par pays/région, « Classer ceux d'autour de moi d'abord » ; le bandeau « N spots à classer » ne compte que ceux du rayon choisi.
- [x] **E7. Onglet Week-end : DÉCIDÉ le 21/11 avec Enzo, on l'oublie.** À faire : le masquer de la barre d'onglets (sans supprimer le code ni les tests, au cas où), et ne plus le mentionner dans l'accueil. Ne rien investir de plus dessus.
- [ ] **E8. Suite de la demande d'Enzo (message coupé après « Ce que j'aimerais bien aussi, ça serait que… ») : à redemander.**

## Idées ajoutées le 21/11 (simplification)
- [x] (fait le 24/11) Dans « J'ai surfé », recherche par nom ou point de la carte à la place du spot (point temporaire, pas ajouté aux spots) ; reste : bouton « Ma position »
- [x] Mémoriser le dernier spot et les dernières heures dans « J'ai surfé » pour aller en 2 touches (25/11 : fait et testé en simulation, À VÉRIFIER sur téléphone)
- [ ] Marée : quand une source de hauteurs par port existe (B3), remplacer le modèle Open-Meteo par le port de référence dans la session et le critère marée des spots (B2)
- [ ] Marée : si le point est à plus de 250 km d'un port de la liste (Bali, Maroc…), proposer d'ajouter un port à la main
- [ ] Comparer sur Brest, Quiberon et Biarritz l'écart d'heure entre le modèle et le port de référence affiché, et l'écrire dans la fiche
- [x] Mettre « Spots » et « Alertes » avant « Marées » et renommer « Spots » en « Mes spots » (A2) (fait le 14/12, l'ordre était déjà le bon)

## Idées ajoutées le 22/11 (clarté et confiance)
- [~] (Alertes : fait le 24/11) Phrase de verdict aussi dans la fiche d'un spot connu ; la lire à voix haute en mode voix (reprendre spotSpeech)
- [x] (fait le 24/11, À VÉRIFIER sur téléphone) Dans la phrase simple, ajouter le pourquoi d'un « Pas la peine » (« houle trop petite », « vent trop fort ») à partir de failText
- [x] Trier Mes spots par verdict (« ça vaut le coup » d'abord) avec un choix de tri (fait le 30/11 : bouton « Tri » dans Mes spots, section Alertes toujours triée ; reste : replier au-delà de 5 spots, À VÉRIFIER sur téléphone)
- [~] Bandeau de confiance sur chaque prévision (16/12 : fait pour « modèle mondial » — pastille verte « point proche, bon ordre de grandeur » / orange « point éloigné, ordre de grandeur seulement » / grise sans position, et phrase « la précision baisse près des îles, des caps et des baies », dans la source de chaque prévision et de « J'ai surfé » ; testé en simulation, À VÉRIFIER sur téléphone. Reste : « modèle côtier » et « mesure en direct » quand le modèle IBI et les bouées existeront (C1-C4), bandeau aussi dans Alertes)
- [ ] Mémoriser la dernière entrée du menu ouverte ; garder le choix « carte seule / liste » entre deux ouvertures
- [x] Rendre stable le test vocal de smoke.py (échoue 1 fois sur 3 même avant le menu : attente de `__said`) (fait le 3/12 : le navigateur de test perdait sa mémoire avec un fichier local ; 12 lancements verts de suite)

## Idées ajoutées le 26/11
- [x] Gros texte (accessibilité « très gros ») : le bouton « Fermer » de la fenêtre « J'ai surfé » sort de l'écran sur petit téléphone (zoom 1,45 + hauteur de fenêtre) ; revoir la hauteur max / la barre collante (fait le 14/12 pour toutes les fenêtres, en « plus gros » et « très gros », testé en simulation, À VÉRIFIER sur iPhone)
- [x] Rendre stable le test smoke.py « réglages retrouvés au lancement suivant » (la classe d'accessibilité arrive parfois après l'attente ; échec ~2 fois sur 3 aujourd'hui, avant tout lien avec les ports) (fait le 3/12 : le navigateur de test perdait sa mémoire avec un fichier local ; 12 lancements verts de suite)
- [x] Enregistrer le port de marée choisi dans la session du carnet (et l'afficher dans le carnet) (27/11 : fait et testé en simulation, À VÉRIFIER sur téléphone)

## Idées ajoutées le 29/11
- [ ] B2 est bloqué tant qu'on n'a pas de source libre de hauteurs de marée par port (B3) : prochaine session utile = vérifier la licence de constantes harmoniques (TICON, FES, REFMAR) AVANT de coder ; ne rien inventer
- [x] (fait le 21/12, voir A3) Conditions : dans « en mots simples », comparer avec les réglages du spot le plus proche (« près de Hossegor : dans tes conditions ») quand il y en a un à moins de 5 km
- [ ] Spots connus : trier ou filtrer la liste par verdict (« ça vaut le coup » d'abord) une fois la prévision chargée
- [x] Stabiliser les 2 tests smoke.py instables (voix, réglages d'accessibilité) en attendant un signal explicite plutôt qu'un délai (fait le 3/12 : le navigateur de test perdait sa mémoire avec un fichier local ; 12 lancements verts de suite)

## Idées ajoutées le 20/12
- [ ] Spots connus : charger la prévision de ceux qui sont à l'écran (rayon « Autour de moi », 10 au plus) pour que la bulle de la carte affiche la phrase sans avoir ouvert la fiche
- [x] (21/12 : pas de bulle ajoutée, pour ne pas ajouter un toucher ; la phrase est en tête de la fiche du point) Bulle d'un point touché sur la carte Conditions : phrase en mots simples
- [x] Test smoke.py « annuler l'import retire seulement les spots importés » : échouait selon la vitesse de la machine (fait le 21/12 : dates fixées par le test, et contrôle qu'un spot modifié depuis l'import est bien gardé)

## Idées ajoutées le 21/12
- [ ] Verdict d'un point de la carte : le donner aussi près d'un spot connu (conditions conseillées), en disant que ce ne sont pas tes réglages
- [x] (23/12 : fait et testé en simulation, À VÉRIFIER sur téléphone) Fiche d'un point près d'un de tes spots : bouton « Ouvrir La Torche » pour passer directement à sa fiche
- [x] (22/12 : fait et testé en simulation, À VÉRIFIER sur téléphone en fin de journée) Verdict « aujourd'hui » le soir : ignorer les heures déjà passées (heure locale du spot, via le décalage UTC de la prévision). Reste : Week-end et fiche d'un point de la carte Conditions n'utilisent pas encore ce filtre

## Idées ajoutées le 23/12
- [x] (26/12 : fait ; fonction testée, pas de test d'écran à une heure précise, À VÉRIFIER sur téléphone en soirée) Fiche d'un point de la carte Conditions et onglet Week-end : heures déjà passées ignorées ; « Journée terminée : regarde demain » quand il ne reste rien
- [ ] Bouton « Ouvrir » aussi depuis la bulle des spots connus déjà ajoutés à Mes spots (éviter le doublon d'ajout)
- [ ] Après « Ouvrir », garder la carte Conditions en mémoire pour revenir d'un toucher au point regardé

## À faire, dans cet ordre (décidé avec Enzo le 13/11)
- [x] **Importer mes spots depuis Google Maps** : fichier KML / CSV / GeoJSON (export « Mes cartes » ou Google Takeout), ajoutés en spots PRIVÉS sur l'appareil. Aperçu avant import, doublons repérés.
- [x] **Exposition automatique de chaque spot** (code et tests faits ; il reste à lancer l'action « Exposition des spots » une fois sur GitHub pour remplir les données, voir LISEZ-MOI) : à partir du trait de côte, calculer vers où le spot est ouvert sur le large (fenêtre de houle) et la direction du vent offshore. Remplit les conditions des ~197 spots sans conditions, et sert d'atténuation simple de la houle quand elle vient d'une direction masquée (île, cap), façon Ifremer. Dire clairement que c'est une estimation.
- [x] **Côte beaucoup plus précise** (fait le 14/11 : tuiles OSM ~30 m par case de 1°, chargées au zoom ≥ 8, côte monde en secours ; zones : Europe de l'Ouest 36–55°N / 11°O–10°E, Guadeloupe, Sumatra sud-ouest). Reste : vérifier sur téléphone que la pointe de Crozon n'est plus sous la houle ; ajouter d'autres zones (Maroc, Canaries, Bali/Java, Hossegor déjà couvert, Réunion, Hawaï, Australie…) en éditant REGIONS dans scripts/build_coast.py puis lancer l'action « Côte précise » ; recalculer l'exposition des spots avec la côte précise.
- [x] **Houle animée comme le vent** (fait le 14/11, À VÉRIFIER sur téléphone : non testé avec de vraies données) : filets qui coulent dans le sens de la houle, plus lents pour les longues périodes, colorés par hauteur, arrêtés à la côte ; nouvelle palette façon Ifremer (bleu→vert→jaune→rouge→violet) pour plus de contraste. Reste : ajuster vitesse/longueur des filets selon le retour d'Enzo ; mode « mouvement réduit » garde les flèches.
- [x] **Onglet « Marées »** (fait le 14/11, testé avec données simulées ; demande d'Enzo : pouvoir lire les marées) : choix d'un port (25 ports de France) ou d'un de ses spots, courbe sur 4 jours, pleines/basses mers sur 7 jours avec heures et hauteurs, repère « marée forte/moyenne/faible », lien vers l'annuaire officiel du SHOM. Source Open-Meteo (modèle mondial, ordre de grandeur, dit dans l'écran). Reste, par ordre : (1) comparer avec les horaires officiels sur 3 ports (Brest, Quiberon, Biarritz) et mesurer l'écart ; (2) coefficient de marée estimé (à partir du marnage de Brest, à valider) ; (3) plus de ports (Bretagne détaillée, Atlantique, Méditerranée, monde) ; (4) vraie annuaire : chercher une source libre et réutilisable (le SHOM interdit la réutilisation de ses prédictions sans licence ; XTide / TICON donne des constantes harmoniques libres, à étudier) ; (5) bouton « Marée » depuis la fiche d'un spot.
- [x] **Prévisions de vent plus rapides à arriver sur la carte monde** (fait le 14/11, testé avec de faux fichiers ; À MESURER sur téléphone réel, je n'ai pas pu joindre GitHub Pages depuis ici) : le vent s'affiche dès qu'il est téléchargé, sans attendre la houle ni les isobares ; téléchargement lancé en tâche de fond au démarrage de l'appli (sauf mode économie de données ou connexion 2G) ; nouvel essai automatique à chaque ouverture de Conditions si le premier a échoué. Reste : garder les derniers fichiers en mémoire de l'appareil pour un démarrage instantané et hors connexion ; fichiers plus petits (vent seul à 1° en premier, détail ensuite).
- [x] **Tableau de prévision** (fait le 14/11, testé avec données simulées) : « Hauteur (mètres) », « Période (secondes) », option mètres/pieds (gardée sur l'appareil), définition au toucher de Puissance / Énergie / Mer de vent / 2e houle (avec le calcul et l'explication des mers croisées), direction de la 2e houle, nouvelle ligne Énergie (kJ) additionnée sur toutes les houles : 0,98·H²·T² par train. Surf-Forecast ne publie pas sa formule (seulement les repères : ~100 kJ surfable, 200–1000 plus puissant, >1000 très lourd) : notre estimation tombe dans ces repères mais peut différer ; à comparer avec quelques spots réels quand Enzo aura des valeurs Surf-Forecast à donner. Reste : unités pieds aussi sur la carte.
- [x] **Accessibilité par spot (personnes à mobilité réduite)** (fait le 15/11, testé avec de fausses réponses OpenStreetMap ; À VÉRIFIER avec le vrai service Overpass et sur téléphone) : cases parking < 100 m, sable sans marche, chemin fauteuil, sanitaires, distance à pied ; « non précisé » par défaut, jamais d'invention ; bouton « Chercher dans OpenStreetMap » (tags wheelchair, capacity:disabled, escaliers) qui ne remplit que les cases vides et le dit ; fiche d'un spot et fiche d'un spot connu ; filtre « Accessibles seulement » (parking, sable et chemin tous à « oui »). Reste : filtre aussi sur la carte et pour les spots connus, pictogramme sur les pastilles de la carte, lancer la recherche OSM sur les ~296 spots connus par une action GitHub (fichier de pistes, plutôt que des appels dans l'appli). : cases parking < 100 m, accès au sable sans marche, chemin praticable en fauteuil, sanitaires accessibles, distance à pied jusqu'à l'eau ; filtre ; « non précisé » si inconnu ; pour les spots connus, piste OpenStreetMap (wheelchair=*), jamais d'invention.
- [x] **Atténuation derrière îles et caps** (fait le 16/11, testé sur côtes fictives, À COMPARER sur de vrais spots abrités) : diffraction simplifiée, ombre adoucie et dépendante de la période (houle longue contourne mieux). Reste : vraie physique via Copernicus IBI (voir chantier « Houle plus précise en Europe »).
- [~] **Réglage des spots, 2e série (Enzo a confirmé le 17/11 ; code fait, À VÉRIFIER sur téléphone, surtout l'éditeur de secteurs sur la carte)** :
  1. [x] **Secteurs de houle et de vent vert / orange / rouge, directement sur la carte** : une « part de camembert » autour du spot ; milieu = houle parfaite (vert) ; de chaque côté une bande orange (ça rentre mais spot moyen) ; au-delà rouge (mort). Poignées à déplacer sur la carte pour élargir/rétrécir le vert et pour ouvrir ou fermer séparément le côté gauche et le côté droit de l'orange (un spot peut ne marcher que d'un côté). Même outil pour la houle et pour le vent (vent parfait = offshore). Statuts existants : vert = bon créneau, orange = créneau limite, rouge = rien.
  2. [x] **Marée en hauteur d'eau** : en plus de basse/mi/haute, « mètres d'eau minimum et maximum » (ses notes disent « 4 m d'eau minimum »). Il faut un calage par spot (profondeur à marée basse, ou « tel jour à telle heure il y avait X m ») car le modèle donne le niveau par rapport au niveau moyen, pas la profondeur du spot.
  3. [x] **Période minimum ET maximum** (fait le 17/11, testé ; maximum facultatif, vide = pas de limite ; À VÉRIFIER sur téléphone).
  4. [x] Photos : déjà dans la fiche (max 6, réduites, gardées sur le téléphone, pas de lien). Reste : synchro entre appareils (plus tard).
  4b. [x] (17/11 soir) Le camembert vert/orange/rouge s'affiche directement sur la carte dans la fiche « Classer » (proposé d'après la côte, Houle/Vent, poignées à tirer, côtés orange ouvrables) ; À VÉRIFIER au doigt sur téléphone.
  5. [x] (fait le 18/11, testé en simulation, À VÉRIFIER sur téléphone) Orange : pas d'alerte par défaut ; case « Me prévenir aussi des créneaux limites » dans la fiche du spot ; Week-end : conditions parfaites d'abord + bouton « Afficher aussi les conditions douteuses ». Reste : même bouton pour « Autour de moi » et les classements de Mes spots ; case aussi dans l'écran « Classer ».
  6. [~] (19/11 : carnet « J'ai surfé » fait, voir LISEZ-MOI ; À VÉRIFIER sur téléphone avec le vrai service) Retour de session : retour de session « j'ai surfé, c'était moyen (orange à cause du vent) » pour ajuster les secteurs.
  7. [ ] Fiche « Classer et régler » : ajout période max (fait), secteurs d'après la côte (fait) ; reste mètres d'eau + « Régler sur la carte ».
- [x] **Import Google : lieux sans coordonnées** (fait le 20/11, testé avec un faux service OpenStreetMap, À VÉRIFIER avec le vrai Nominatim et sur téléphone) : dans l'aperçu, bouton « Chercher leur position par le nom » (40 max par lancement, 1 demande/seconde, arrêt net si le service répond 429/403, jamais de nouvel essai forcé) ; positions trouvées décochées et marquées « à vérifier », note ajoutée au spot ; lieux introuvables signalés. Reste : placer à la main sur la carte un lieu introuvable ; relancer pour les 40 suivants (possible : bouton réapparaît).
- [x] **Marée visible dans l'appli** (fait le 14/11, testé avec données simulées, À COMPARER avec les horaires officiels SHOM) : ligne Niveau de la mer dans le tableau (▲ pleine / ▼ basse) + « Marée du jour » avec heures, source Open-Meteo sea_level_height_msl (modèle mondial, ordre de grandeur, dit dans la définition). Reste : coefficient de marée (France), courbe sur la fiche des spots, utiliser la vraie marée pour le critère « marée » des spots, éventuellement données SHOM/officielles si une source libre existe.
- [x] **Vue « Profondeur »** (devenue une OPTION masquée par défaut le 14/11, Enzo : « on s'en fiche, option en plus ») (fait le 14/11, À VÉRIFIER sur téléphone : la couche WMS GEBCO n'a pas pu être testée depuis le serveur de travail) : nouveau bouton Profondeur dans le panneau Conditions, couche GEBCO « gebco_latest_2 » (carte en couleurs), légende foncé = profond, avertissement « pas pour naviguer ». Reste : clic = profondeur au point (demande un service avec accès autorisé, GetFeatureInfo ou tuiles de valeurs), courbes de niveau, EMODnet (plus précis en Europe, ~100 m) en plus de GEBCO sur les zones couvertes, profondeur superposée à la houle pour repérer bancs et fonds.
- [ ] **Spots du monde par pays** : script GitHub Actions qui construit un fichier par pays (spots-FR.json, spots-PT.json…) à partir d'OpenStreetMap (sport=surfing, surf breaks) et d'autres sources libres de droits ; l'appli télécharge les pays choisis et les garde hors connexion. Marquer « à confirmer » les positions peu sûres. Ne copier aucune base commerciale ou protégée.
- [ ] **Alertes quand l'appli est fermée** : notifications Web Push (iPhone : appli installée sur l'écran d'accueil). Demande un petit serveur gratuit (Supabase) + clés VAPID + une action GitHub qui évalue les spots toutes les 6 h. Étapes pour Enzo à lui donner en français simple.
- [ ] **Houle plus précise en Europe** : essayer le modèle côtier IBI du service Copernicus Marine (compte gratuit à créer par Enzo, mailles d'environ 3 km, tient compte des îles et des caps) via l'action GitHub. Garder Open-Meteo en secours.
- [ ] **Tableau de prévision** : puissance par houle (principale, 2e houle, mer de vent), note globale quand plusieurs houles se croisent, façon Surf-Forecast.
- [ ] Compléter les conditions (vent, houle, marée) des spots connus avec des sources lisibles librement (sans contourner aucun blocage)
- [ ] Essai sur téléphone réel : défilement, boutons, lisibilité en plein soleil (à faire par Enzo, corriger ensuite)
- [ ] Synchroniser mes spots entre téléphone et ordinateur (compte, Supabase) — toujours privés
- [ ] Publier l'appli sur les magasins (Android / iPhone)

## Idées ajoutées le 13/11 (exposition)
- [ ] Vérifier l'exposition calculée sur 10 spots que tu connais bien (Hossegor, La Torche, Lacanau, Belharra…) et signaler ceux où la fenêtre de houle est fausse ; régler les seuils (80 km ouvert, 15 km fermé) ensuite
- [ ] Étendre l'exposition à tes spots perso (calcul dans l'appli avec un trait de côte léger, ou action GitHub à la demande)
- [ ] Afficher la fenêtre de houle et le vent offshore sur la carte (petit éventail autour du spot sélectionné)

## Idées ajoutées le 14/11 (carte monde)
- [ ] Garder la dernière carte mondiale (vent, houle) dans la mémoire de l'appareil : démarrage instantané et carte visible hors connexion, avec la mention « données du … » si elles ont plus de 12 h
- [ ] Afficher la fraîcheur des prévisions (« modèle de 06 h, il y a 3 h ») et un bouton « actualiser » sur la carte
- [ ] Mesurer sur téléphone réel le temps d'affichage du vent monde (4G) et réduire la taille des fichiers si besoin

## Idées ajoutées le 15/11 (accessibilité)
- [ ] Action GitHub « Accessibilité des spots connus » : interroger OpenStreetMap une fois pour les ~296 spots connus et enregistrer un fichier de pistes (avec la date), pour afficher le ♿ sur la carte sans appel réseau et filtrer les spots connus
- [ ] Ajouter dans la fiche d'un spot un lien « Corriger dans OpenStreetMap » (ouvre la page OSM du point) pour que les infos vérifiées sur place profitent à tout le monde
- [ ] Réparer le test test/ui_local.py (il attend un bouton « condLayer » qui n'existe plus : échec déjà présent avant ce chantier)

## Demandes d'Enzo le 15/11 (carte sur téléphone) : faites, À VÉRIFIER sur téléphone
- [x] Poignée en haut du panneau (semi-transparente, avec la mention « Glisser vers le bas : carte seule ») : un clic ou un glissement replie la liste, la carte prend tout l'écran ; refaire le geste la remonte. Téléphone en vertical seulement (écran ≤ 820 px).
- [x] Boutons + et − : retirés sur téléphone (pincer), gardés sur ordinateur et déplacés en bas à droite au-dessus de la mention OpenStreetMap ; sur ordinateur, les boutons Ma position / Satellite / Spots connus sont remontés d'un cran pour ne pas les chevaucher ; sur téléphone ils ne bougent pas.
- [ ] Reste : retenir l'état (carte seule ou non) d'une ouverture à l'autre ; rouvrir la liste toute seule quand on touche un spot sur la carte ; version paysage ; réparer test/ui_local.py

## Demandes d'Enzo le 15/11 (spots, rayon, alertes)
- [x] **Spots à classer** (fait, testé avec de faux spots, À VÉRIFIER sur téléphone) : à l'import, nouvelle option par défaut « À classer plus tard » ; bandeau « N spots à classer » en haut de Mes spots ; écran « Classer ce spot » un par un (Surf, Bodyboard, Longboard, Autre, plusieurs possibles, Passer, Arrêter, reprise possible) ; pastille grise en pointillés tant qu'un spot n'est pas classé ; la fiche d'un spot propose maintenant des cases à cocher au lieu d'une seule discipline. ATTENTION : tous les spots déjà importés (qui ont un numéro d'import) comptent « à classer », même si l'ancien import leur avait mis « Surf » par défaut.
- [x] **Rayon « Autour de moi »** (fait, testé avec position simulée, À VÉRIFIER sur téléphone avec la vraie localisation) : sur Mes spots et Alertes, bouton + rayons 20 / 50 / 100 / 200 km (rayon retenu) ; les spots hors rayon disparaissent de la liste et des alertes ; les alertes plus lointaines restent annoncées (« + 3 alertes plus loin ») avec « Tout afficher ». Désactivé au départ : rien ne change tant qu'on ne l'active pas.
- [ ] Reste : appliquer aussi le rayon aux pastilles de la carte ; couleur/forme des pastilles de mes spots selon la discipline (aujourd'hui seulement dans la liste) ; filtrer Mes spots par discipline ; « Tout classer en surf » pour les gros imports (à confirmer avec Enzo) ; retenir le centre du rayon.
- [ ] **À VOIR ENSEMBLE : toucher un spot le met « en alerte » et envoie une notification, sans retour possible** (Enzo, 15/11). Pistes : « Suivre (alertes) » est un bouton séparé, mais ouvrir un spot importé charge sa prévision (et peut déclencher des alertes) ; à reproduire sur téléphone et décider : ouvrir un spot ne doit jamais activer d'alerte ; ajouter « Ne plus suivre » ; distinguer « spot suivi » et « spot juste consulté ». Non traité, il me faut le détail de ce qui se passe.

## Demandes d'Enzo le 15/11 (accessibilité, validation des spots, alertes automatiques)
- [x] **Écran d'accueil « Es-tu en situation de handicap ? »** (fait, testé dans un navigateur de test, À VÉRIFIER sur téléphone, idéalement avec un vrai lecteur d'écran) : avant le tutoriel, cases pour la vue (texte plus gros / très gros, contraste fort, lecture à voix haute), la mobilité (spots accessibles d'abord, grands boutons), l'audition (rappel : aucun son dans l'appli), le mouvement (moins d'animations) ; réglages gardés sur l'appareil ; bouton ♿ en haut pour les changer. Voix : bouton « Écouter » (spot et alertes) + lecture automatique à l'ouverture d'un spot ; utilise la voix du téléphone (fr-FR).
- [x] **Spot validé = surveillé tout seul** (fait, testé) : un spot est validé s'il a un nom, une discipline, la taille de houle (min et max), la puissance de la houle (période min), l'orientation de la houle, l'orientation du vent, la force du vent (max) et la hauteur de marée (min et max) ; la fiche dit « Spot validé » ou liste ce qui manque avec un bouton « Compléter » ; Mes spots affiche « N spots validés · N à compléter ». Un spot validé donne ses alertes sans rien activer. HYPOTHÈSE À CONFIRMER : « puissance » = période minimale pour la houle, vitesse maximale pour le vent ; la vitesse minimale du vent n'existe pas (tu as dit que tu t'en fichais).
- [x] **Hauteur de marée dans les conditions** : fourchette min/max par spot, comparée à la marée prévue (modèle mondial Open-Meteo, ordre de grandeur) ; sans donnée de marée à cet endroit, on ne bloque pas.
- [x] **Bug « toucher un spot le met en alerte »** : cause probable trouvée et corrigée (un spot simplement ouvert chargeait sa prévision et entrait dans les alertes et les notifications ; maintenant seuls les spots validés ou suivis à la main comptent ; le repère vert de la carte suit la même règle). À VÉRIFIER sur téléphone. Pas de bouton « Ne plus suivre » pour l'instant.
- [ ] **Idée : affichage simplifié** (moins de chiffres, une phrase par spot, « ça vaut le coup / pas la peine »), pour ne pas tout avoir à comprendre.
- [ ] **Idée : version entièrement vocalisée / lecteur d'écran** : audit avec VoiceOver (iPhone) et TalkBack (Android) sur chaque écran (carte, onglets, formulaires) ; étiquettes manquantes ; commandes vocales ; savoir si un public aveugle utilise vraiment l'appli (à demander).
- [ ] Idée : choix « handicap » aussi pour les spots connus (accessibilité OSM sur la carte), sous-titrage/animations réduites dans la carte Conditions à tester ; texte agrandi : vérifier la carte Conditions et la poignée.
- [ ] Idée : « Ne plus suivre » / mettre un spot validé en pause (vacances, voyage) ; groupes de spots (Indonésie en pause).

## Idées ajoutées le 16/11 (atténuation)
- [ ] Vérifier l'atténuation sur 5 spots abrités que tu connais (derrière Ouessant, Groix, Noirmoutier, côte sud de la Corse…) et dire si la houle affichée est trop forte ou trop faible ; ajuster le réglage de diffraction (fonction spread dans exposure.js)
- [ ] Afficher « houle réduite par l'abri : -40 % » dans la fiche d'un spot connu pour que l'écart avec le large soit visible
- [ ] Appliquer l'atténuation aussi aux spots perso (position libre) avec un trait de côte léger calculé dans l'appli

## Idées ajoutées le 17/11 (période)
- [x] Afficher dans la fiche d'un spot la période voulue (info-bulle « 10–16 s ») et colorer en orange « limite » quand la période prévue est à 1 s d'une limite (fait le 17/12, testé en simulation, À VÉRIFIER sur téléphone ; reste : le même repère dans Alertes et sur la carte)
- [ ] Exiger la période max pour « spot validé » seulement si Enzo le souhaite (aujourd'hui facultatif pour ne pas dé-valider les spots existants)
- [ ] Pour la 2e série : commencer par les secteurs vert/orange/rouge sur la carte (point 1) une fois la maquette validée par Enzo ; la marée en mètres d'eau (point 2) demande le calage par spot

## Demande d'Enzo le 17/11 (validation des spots) : faite, À VÉRIFIER sur téléphone
- [x] Spot en cours de validation : sélectionné + repère vert ; carte centrée sur le point GPS (partie visible, fiche déduite) ; zoom 14 au lieu de 16
- [ ] Même centrage quand on touche un spot dans la liste (zoom 15 aujourd'hui) et quand la fiche « Compléter » est ouverte ; recentrer si la fiche change de hauteur (cases cochées) ; régler le zoom (14) selon ton retour

## Idées ajoutées le 18/11 (créneaux limites)
- [x] Dans la liste des alertes, distinguer visuellement un créneau limite (pastille orange) d'un créneau parfait (vert) (fait le 19/11, À VÉRIFIER sur téléphone)
- [ ] Réglage global « alerter les créneaux limites » pour tous les spots d'un coup, en plus de la case par spot
- [ ] Dans le classement Week-end, expliquer en une phrase pourquoi un spot est douteux (ex. « vent un peu de travers »)
- [x] (19/11 : test vocal stabilisé, smoke 0 échec) Stabiliser deux tests de test/smoke.py qui échouent de temps en temps (marée préférée, mémorisation des réglages d'accessibilité) : attentes trop courtes

## Idées ajoutées le 19/11 (alertes)
- [ ] Notification « créneau limite » avec un son/vibration différent d'un créneau parfait (ou sans vibration), pour ne pas déranger pour un spot moyen
- [ ] Trier la liste « À ne pas rater » : parfaits d'abord, puis limites, puis par délai
- [ ] Même pastille Parfait / Limite sur « Autres sessions à venir » et dans la fiche d'un spot (bandeau des 8 jours avec légende)

## Demande d'Enzo le 19/11 (carnet de sessions) : fait, À VÉRIFIER sur téléphone
- [x] Carnet « J'ai surfé » : spot + jour passé + heures, conditions réelles de l'archive Open-Meteo, frise heure par heure vert / orange / rouge, réglages proposés (jamais appliqués tout seuls)
- [ ] Inclure les sessions dans « Exporter une sauvegarde » / « Restaurer » (aujourd'hui elles ne sont que sur l'appareil)
- [ ] Mettre à jour une session déjà enregistrée (aujourd'hui : supprimer puis refaire) et la voir sur la fiche du spot
- [ ] Comparer l'heure de marée du modèle avec une vraie marée (SHOM) pour que « mètres d'eau » colle au ressenti ; proposer aussi le calage waterRef d'après les sessions
- [ ] Importer une session depuis un fichier GPX (montre, appli de suivi) pour remplir jour et heures tout seul
- [ ] Après plusieurs sessions : montrer la dispersion (ex. « tes heures vertes vont de 1,2 à 2,1 m ») et signaler les sessions qui contredisent les autres

## Idées ajoutées le 20/11 (import)
- [ ] Après l'import, proposer « Placer à la main » pour les lieux introuvables : toucher la carte pour poser le spot
- [ ] Afficher sur la carte les spots importés à position « à vérifier » avec une pastille spéciale jusqu'à confirmation
- [ ] Mémoriser les lieux déjà cherchés par nom (appareil) pour ne pas redemander au service quand on réimporte le même fichier

## Idées ajoutées le 24/11 (verdict)
- [ ] Phrase de verdict : donner aussi le meilleur créneau « presque bon » quand c'est « Pas la peine » (ex. « mercredi, il manquerait 0,3 m de houle »)
- [x] Trier « Tes spots en une phrase » (Alertes) : ça vaut le coup d'abord, puis peut-être, puis le reste ; replier au-delà de 5 spots (fait le 30/11 : bouton « Tri » dans Mes spots, section Alertes toujours triée ; reste : replier au-delà de 5 spots, À VÉRIFIER sur téléphone)
- [ ] Lire la section « Tes spots en une phrase » à voix haute avec le bouton Écouter des alertes

## Idées ajoutées le 24/11 (demande d'Enzo : marée façon Marée.info)
- [ ] Marées : vrai calendrier jour par jour (coefficient, hauteurs d'eau, lever/coucher du soleil) construit avec des constantes harmoniques libres (B3) — NE PAS copier maree.info/SHOM (protégés)
- [ ] Marées : ajouter le vent à la surcote (poussée vers la côte) et comparer à un marégraphe libre (REFMAR) sur Brest/Saint-Nazaire
- [ ] J'ai surfé : afficher la hauteur d'eau (+ surcote) à chaque heure de la frise ; bouton « Ma position »

## Idées ajoutées le 25/11
- [ ] J'ai surfé : boutons « Mêmes heures qu'hier » / « Mon dernier lieu » visibles au-dessus du formulaire, et liste des 3 derniers lieux utilisés (pas seulement le dernier)
- [x] Rendre stable le test smoke.py « réglages retrouvés au lancement suivant, question non reposée » (échoue environ 1 fois sur 4 : le tutoriel ou la question d'accessibilité revient en retard) (fait le 3/12 : le navigateur de test perdait sa mémoire avec un fichier local ; 12 lancements verts de suite)
- [x] Carnet : afficher le lieu et les heures gardés dans le bouton « + J'ai surfé » (28/11 : fait et testé en simulation, À VÉRIFIER sur téléphone)

## Idées ajoutées le 27/11
- [ ] Carnet : pouvoir corriger le port d'une session déjà enregistrée, et l'utiliser dans « Proposer des réglages » (les sessions du même port se comparent mieux)
- [ ] B2/B3 : choisir une source libre de constantes harmoniques (ex. TICON/FES ou données REFMAR en licence ouverte) et vérifier sa licence AVANT de coder ; sans elle, B2 reste impossible honnêtement
- [ ] Carnet : regrouper ou filtrer les sessions par port, et afficher l'écart d'heure modèle/port quand B2 existera

## Idées ajoutées le 28/11
- [ ] Bouton « + J'ai surfé » : appui long ou petite flèche pour choisir parmi les 3 derniers lieux ; vérifier le libellé en « très gros texte » sur petit écran
- [x] Trier « Tes spots en une phrase » et Mes spots par verdict (ça vaut le coup d'abord) avec un choix de tri (fait le 30/11 : bouton « Tri » dans Mes spots, section Alertes toujours triée ; reste : replier au-delà de 5 spots, À VÉRIFIER sur téléphone)
- [ ] C1 (bouées) : vérifier depuis GitHub Actions l'accès libre à NDBC (NOAA) et CANDHIS avant de coder ; commencer par un fichier de bouées avec position et source

## Idées ajoutées le 30/11
- [x] Alertes : replier « Tes spots en une phrase » au-delà de 5 spots (« Voir les autres ») (fait le 1/12, testé en simulation, À VÉRIFIER sur téléphone)
- [ ] Spots connus : afficher le tri par verdict dans la liste des spots connus de la carte (voir ligne du 29/11)
- [ ] C1 (bouées) : l'accès à NDBC/NOAA est refusé depuis cet environnement (proxy) ; à tester depuis GitHub Actions, sans contourner le blocage

## Idées ajoutées le 1/12
- [ ] Mes spots : même repli « Voir les autres » au-delà de 8 spots quand le tri par verdict est actif
- [x] Bulle rapide de la carte : y mettre la phrase de verdict (fait le 2/12 pour mes spots, en mode simple, testé en simulation, À VÉRIFIER sur téléphone : au toucher, la bulle apparaît-elle avant l'ouverture de la fiche ?)
- [ ] Alertes : mémoriser « liste dépliée » entre deux ouvertures (aujourd'hui elle se replie au rechargement)

## Idées ajoutées le 2/12
- [ ] Bulle rapide : la même phrase de verdict pour les spots connus de la carte (une fois leur prévision chargée) et sur téléphone, un appui court qui ouvre la bulle avant la fiche
- [ ] Carte : colorer le contour de la pastille selon le verdict (vert / orange / gris) pour voir d'un coup d'œil où ça vaut le coup
- [ ] Mettre un seul fichier de bulle sur toutes les cartes (Conditions, Week-end) : même texte, même couleurs

## Idées ajoutées le 3/12
- [ ] Comparer 3 sessions réelles avec marée.info (Brest, Quiberon, Biarritz) : écart de hauteur et d'heure de la hauteur d'eau du carnet (à faire avec Enzo)
- [x] J'ai surfé : à chaque heure, une flèche « ça monte / ça descend » et l'heure de la pleine et de la basse mer du jour (fait le 4/12, testé en simulation, À VÉRIFIER sur téléphone et à comparer avec marée.info)
- [ ] Fiche d'un spot et prévisions : afficher la hauteur d'eau (calage du spot ou port) à la place du niveau « modèle » quand elle existe, et ranger l'ancien critère « Marée : hauteur min / max » dans les réglages avancés

## Idées ajoutées le 4/12
- [x] Petits téléphones (moins de 400 px) : le haut de l'écran élargissait la page et coupait le bouton « ? » (corrigé le 4/12, testé à 320 / 360 / 390 px, À VÉRIFIER sur téléphone)
- [ ] Marée « en ce moment » en tête de la fiche d'un spot : « ça monte, pleine mer dans 2 h 10 » (modèle, dit comme tel)
- [ ] Carnet : garder « montante / descendante » avec la session et le reprendre dans « Proposer des réglages » (beaucoup de spots marchent à la montante)
- [ ] Vérifier sur petit téléphone les autres écrans (fenêtres « J'ai surfé » et « Classer ») en gros texte, avec le même contrôle « rien ne dépasse »

## Idées ajoutées le 5/12
- [ ] Téléphone, carte + liste : les boutons ronds de la carte (position, satellite, spots connus) remontent par-dessus l'en-tête et cachent en partie « ? » (vu sur un écran simulé 360×740) ; les ranger autrement et ajouter un contrôle dans smoke.py
- [x] Bouées sans copier de données, en attendant la clé Candhis : sur chaque spot, un lien « bouée de référence » choisi à la main, comme la webcam (fait le 6/12, testé en simulation, À VÉRIFIER sur téléphone)
- [ ] Webcam aussi pour les spots connus (lien gardé sur l'appareil, sans devoir les ajouter à mes spots) et dans le lien de partage d'un spot (aujourd'hui elle n'y est pas)

## Idées ajoutées le 6/12
- [ ] Bouée de référence : l'afficher aussi sur la carte (repère 🛟) et dans l'alerte du jour, comme la webcam
- [ ] Bouée et webcam : les inclure dans le « Lien » de partage sans compte
- [ ] Bouée : proposer une liste de pages de bouées publiques déjà vérifiées à la main (après contrôle de la licence), à choisir d'un geste

## Idées ajoutées le 7/12
- [ ] Spots mis de côté : les masquer aussi de la carte (ou les griser) et afficher leur pays pour les reprendre par groupe (« Indonésie »)
- [x] E5 : trier Mes spots du plus proche au plus loin quand « Autour de moi » est actif, avec la distance affichée sur chaque ligne (fait le 9/12, testé en simulation, À VÉRIFIER sur téléphone)
- [ ] Fiche « Classer » : vérifier sur petit téléphone en gros texte que « Passer / Plus tard / Valider » ne dépassent pas (ajouter le contrôle dans smoke.py)

## Idées ajoutées le 8/12
- [x] (fait le 13/12, voir E4) Hors connexion ou service en panne : montrer la dernière prévision gardée sur l'appareil, avec « prévision d'hier à 18 h » bien visible, au lieu du seul message d'erreur
- [x] Alertes : une ligne « d'après une prévision téléchargée à … » et l'avertissement « point de houle loin » sur le spot concerné (fait le 10/12, testé en simulation, À VÉRIFIER sur téléphone)
- [ ] Après essai réel : vérifier sur 10 spots à quelle distance tombe le point de houle, régler le seuil de 10 km, et signaler les spots abrités où ce point est de l'autre côté d'un cap ou d'une île

## Idées ajoutées le 9/12
- [ ] Carte : griser ou masquer les pastilles de mes spots hors du rayon « Autour de moi » (fin de E5)
- [ ] Alertes : même tri par distance et même distance affichée quand « Autour de moi » est actif
- [ ] Bouton « Tri : distance » à part (utilisable aussi sans activer le rayon, avec demande de position)

## Idées ajoutées le 10/12
- [x] Très gros texte + grands boutons : les onglets se superposaient et « + J'ai surfé » sortait de l'écran (corrigé le 10/12 : ils passent à la ligne, À VÉRIFIER sur téléphone)
- [ ] Notifications : ajouter « houle calculée à N km » au message quand le point calculé est loin
- [x] (fait le 13/12) Alertes : actualiser tout seul les prévisions de plus de 3 h quand on revient sur l'appli (retour au premier plan)
- [ ] J'ai surfé : prévenir aussi quand l'heure est celle d'un autre fuseau (session notée depuis la France pour un spot lointain)

## Idées ajoutées le 12/12
- [ ] « Mes sources » : après avoir changé de port, proposer un bouton « Recaler mes mètres d'eau sur ce port » (avec confirmation, jamais tout seul)
- [ ] Lien de partage d'un spot : y joindre le port de marée choisi
- [ ] Lire à voix haute le port de marée du spot avec le bouton « Écouter »

## Idées ajoutées le 13/12
- [ ] Marées hors connexion : garder la dernière courbe du port choisi et l'afficher avec sa date (aujourd'hui seules les prévisions de houle et de vent sont gardées)
- [x] Appli ouverte sans réseau : Leaflet (JS + CSS) gardé par le service worker (15/12, testé en simulation, À VÉRIFIER en mode avion sur téléphone ; reste : fonds de carte de la dernière zone vue)
- [ ] Avant de partir : bouton « Garder les prévisions de mes spots » qui rafraîchit tout et confirme « prêt pour la plage sans réseau »

## Idées ajoutées le 14/12
- [ ] Menu ☰ : sous « Mes spots », écrire le meilleur spot du moment (« La Torche : ça vaut le coup aujourd'hui ») pour avoir la réponse sans ouvrir la liste
- [ ] Carte seule (téléphone) : une petite pastille sur le bouton ☰ quand un créneau tombe aujourd'hui ou demain (aujourd'hui il faut ouvrir le menu pour le voir)
- [ ] Menu ☰ : afficher les heures de la prochaine pleine et basse mer du port le plus proche sous « Marées » (dites comme venant du modèle)

## Idées ajoutées le 15/12
- [ ] Garder les dernières tuiles de carte vues (zone du dernier spot ouvert, zoom 10-13, plafonnées à ~30 Mo) pour voir le fond de carte en mode avion à la plage
- [x] Afficher un petit bandeau « Hors connexion » dans l'appli (et le retirer au retour du réseau) pour expliquer pourquoi la carte reste grise (18/12 : fait, testé en simulation, À VÉRIFIER sur téléphone en mode avion)
- [ ] Service worker : afficher « Nouvelle version disponible, relancer » quand houle.html change, au lieu de la voir seulement à la 2e ouverture

## Idées ajoutées le 16/12
- [ ] Bandeau de confiance : le montrer aussi sur chaque ligne d'Alertes (aujourd'hui seulement l'étiquette « houle calculée à N km »)
- [ ] Repérer les spots près d'une île, d'un cap ou d'une baie (à partir de l'exposition déjà calculée) et afficher « précision réduite ici » plus fort que pour les autres
- [ ] Mémoriser la dernière ligne « Mes sources » ouverte ou fermée entre deux ouvertures, pour que le détail reste visible si Enzo le préfère

## Idées ajoutées le 17/12
- [ ] Alertes et bulle de la carte : reprendre le repère « limite » de période (comme dans la fiche d'un spot)
- [ ] Spots connus : après chargement d'une prévision, garder le verdict et l'afficher dans la liste de recherche (pas de chargement en masse des 296 spots)
- [ ] Enzo : écrire à l'équipe Candhis (clé + droit de réafficher) et décider pour la licence des constantes de marée : ce sont les deux blocages de B3 et C1

## Idées ajoutées le 18/12
- [~] Bandeau « Hors connexion » : bouton « Réessayer » fait le 19/12 (testé en simulation, À VÉRIFIER sur téléphone). Reste : masquer le bandeau quand la carte seule est plein écran, et vérifier qu'il ne gêne pas le bouton ☰ sur petit téléphone en gros texte
- [ ] Fiabilité : détecter un réseau « connecté mais sans internet » (Wi-Fi de camping, 4G faible) après 2 échecs de téléchargement, et afficher le même bandeau avec le mot « réseau lent »
- [x] Menu ☰ : âge des dernières prévisions gardées (fait le 19/12 : ligne « Prévisions téléchargées à … (il y a N h) », ⚠️ au-delà de 3 h ou après un échec ; testé en simulation, À VÉRIFIER sur téléphone)

## Idées ajoutées le 19/12
- [ ] Menu ☰ : rendre la ligne « âge des prévisions » touchable pour lancer « Actualiser » tout de suite quand elle est en ⚠️
- [ ] Notification ou pastille sur ☰ quand les prévisions gardées ont plus de 6 h et qu'un créneau est annoncé demain (« actualise avant de partir »)
- [ ] Mode avion à la plage : une page « Ma sortie » qui regroupe, hors connexion, le verdict du jour, la marée gardée et l'âge des données pour les 3 spots les plus proches

## Idées ajoutées le 22/12
- [ ] Conditions (carte) : appliquer aussi le filtre « heures passées » à la fiche d'un point et au classement Week-end quand le jour touché est aujourd'hui
- [x] Rafraîchir les verdicts toutes seuls quand l'heure change (25/12 : vérifié chaque minute et au retour sur l'appli, refait sans réseau avec les données déjà chargées ; testé en simulation, À VÉRIFIER sur téléphone : laisser l'appli ouverte et voir le créneau du jour raccourcir à l'heure pile ; reste : spots connus de la carte et classement Week-end)
- [x] Verdict : « encore N h » quand le créneau du jour est commencé et bientôt fini (24/12 : fait dans Mes spots, Alertes, bulle ; testé en simulation, À VÉRIFIER sur téléphone)

## Idées ajoutées le 24/12
- [x] Verdict : quand le créneau du jour n'est pas encore commencé, dire « dans 2 h » (« ça vaut le coup, à partir de 15h, dans 2 h ») (27/12 : fait dans Mes spots, Alertes et bulle, jusqu'à 6 h avant le début ; testé en simulation, À VÉRIFIER sur téléphone)
- [ ] « encore N h » aussi dans la notification d'alerte du jour et dans la fiche d'un point de la carte Conditions
- [ ] Prévenir (pastille) quand il reste moins d'1 h de créneau, pour ne pas partir pour rien

## Idées ajoutées le 25/12
- [ ] Spots connus de la carte (bulle, tri par verdict) : même réévaluation à l'heure pile que pour mes spots
- [x] (fait le 27/12, voir ligne du 24/12) Verdict « dans N h » ; reste la pastille « moins d'1 h »
- [ ] Quand la réévaluation change un verdict de « ça vaut le coup » à « pas la peine » (créneau fini), le dire d'un toast discret une seule fois

## Idées ajoutées le 26/12
- [ ] Fiche d'un point de la carte Conditions : les jours sont découpés à l'heure de l'appareil, pas à celle du spot (écart à l'étranger) ; utiliser le décalage UTC du point
- [ ] Test smoke.py à heure simulée (soirée) pour la phrase « Journée terminée » de la fiche d'un point
- [x] Onglet Week-end : dire « dans N h » / « encore N h » quand le samedi ou le dimanche est déjà commencé (29/12 : fait, mêmes règles que Alertes ; testé en simulation, À VÉRIFIER sur téléphone ; l'onglet est masqué (E7), le code est gardé)

## Idées ajoutées le 27/12
- [~] « dans N h » aussi dans la notification d'alerte du jour (28/12 : fait, « dans N h » ou « encore N h » dans le texte de l'alerte d'aujourd'hui ; testé en simulation, À VÉRIFIER sur téléphone avec une vraie notification) ; reste : la fiche d'un point de la carte Conditions et le classement Week-end
- [ ] Verdict : quand le créneau commence dans plus de 6 h, écrire l'heure de début seule (déjà le cas) et tester sur téléphone la lisibilité de « · dans 2 h » en très gros texte
- [ ] Test smoke.py à heure simulée (matin) pour vérifier « dans N h » à l'écran d'Alertes

## Idées ajoutées le 28/12
- [ ] Alerte du jour : si la notification est déjà vue mais que le créneau se rapproche (moins d'1 h avant le début), ne pas la renvoyer, mais l'afficher en tête d'Alertes
- [ ] Notification : tester avec un vrai téléphone installé sur l'écran d'accueil que le texte « dans 2 h » n'est pas coupé sur l'écran verrouillé
- [x] Fiche d'un point de la carte Conditions : « dans N h » / « encore N h » comme dans Alertes (29/12 : c'était déjà le cas près d'un de mes spots, via la même fonction ; test ajouté. Loin de mes spots il n'y a pas de créneau, donc rien à dire ; testé en simulation, À VÉRIFIER sur téléphone)

## Idées ajoutées le 29/12
- [ ] Alertes : la ligne « dans N h » pourrait passer en gras ou en couleur quand il reste moins d'1 h avant le début, pour être vue d'un coup d'œil sur téléphone
- [ ] Test smoke.py à heure simulée (horloge fixée) pour « dans N h » / « encore N h » : aujourd'hui les tests posent les valeurs à la main et ne vérifient pas le calcul de bout en bout depuis l'horloge
- [ ] Fiche d'un point (carte Conditions) loin de mes spots : proposer « Ajouter un spot ici » avec les réglages conseillés du spot connu le plus proche, pour avoir un verdict tout de suite
