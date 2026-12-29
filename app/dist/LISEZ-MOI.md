# Houle : mode d'emploi

Houle est un carnet de spots de surf : une carte, des points GPS précis avec notes et photos, les prévisions de houle et de vent, et des alertes quand les conditions que tu as choisies arrivent. Avec un compte, tu peux aussi avoir des amis, leur partager un spot ou une session, et construire des cartes communes.

Ce dossier contient trois fichiers :

- `houle.html` : toute l'appli, en un seul fichier.
- `schema.sql` : la base de données des comptes (seulement pour l'étape 2).
- `LISEZ-MOI.md` : ce guide.

## Étape 1. Utiliser l'appli tout de suite, sans compte

Sur ordinateur, fais un double-clic sur `houle.html`. Il s'ouvre dans ton navigateur (il faut une connexion internet pour la carte et les prévisions).

Au premier lancement, un tutoriel en 6 étapes s'affiche. Tu peux le relire avec le bouton « ? » en haut à droite.

Ce qui fonctionne déjà :

- La carte (fond Esri en fichier local, OpenStreetMap une fois l'appli en ligne), avec une vue satellite pour repérer les bancs de sable.
- Les spots connus : 296 spots français (Bretagne, Normandie, Pays de la Loire, Charentes, Gironde, Landes, Pays Basque, Méditerranée, Corse, outre-mer) sont déjà sur la carte. Chaque discipline a sa forme et sa couleur : rond bleu pour le surf, losange rose pour le bodyboard, triangle jaune pour le longboard. Les boutons en bas de la carte filtrent par discipline. Les noms s'affichent quand tu zoomes. Touche un spot pour voir ses conditions conseillées (direction de la houle, vent, marée) et la houle prévue sur 8 jours, puis « Ajouter à mes spots » : tes critères sont pré-remplis. La recherche les trouve par leur nom.
- La carte Conditions : le bouton « Conditions » en haut de la carte affiche la météo de toute la zone visible. Le vent est un champ coloré avec des flèches (km/h), la houle un halo coloré en mer avec hauteur, période et direction, et la marée une flèche montante ou descendante avec sa hauteur. Les données se recalculent quand tu déplaces ou zoomes la carte. Le curseur change l'heure (environ 2 jours). Un clic sur un point ouvre un tableau heure par heure. Les trois couches s'activent séparément.
- Carte monde plus rapide (14/11) : quand tu dézoomes, le vent s'affiche dès qu'il est téléchargé ; la houle et la pression arrivent juste après, en arrière-plan. L'appli commence à télécharger ces données dès son ouverture (pas en mode économie de données ni en connexion très lente). Si le téléchargement a échoué, il est retenté quand tu rouvres Conditions.
- Les emojis de houle : sur chaque spot dont la prévision est chargée, un emoji donne la plus grosse houle attendue dans les 3 jours : 💤 plat, 〰️ petite, 🌊 bonne, 🔥 grosse, ⚠️ énorme.
- Limites des spots connus : positions précises à 300-500 m environ (souvent le parking ou la plage, pas le pic), à confirmer en vue satellite. L'exposition estimée d'après la côte (voir plus bas) complète la houle et le vent offshore des spots sans conditions publiées. Les conditions conseillées ont été lues sur des sites de spots pour environ 100 spots sur 296 seulement : pour les autres, la discipline est estimée d'après le type de spot (reef : bodyboard possible, point break : longboard possible) et aucune condition n'est proposée. Les disciplines sont indicatives. Le fichier `spots-connus.json` donne les sources et le détail.
- Accessibilité de l'appli (15/11) : au premier lancement, une page demande « Es-tu en situation de handicap ? » avec des cases : texte plus gros ou très gros, contraste fort, lecture à voix haute, spots accessibles d'abord, grands boutons, moins d'animations. Le bouton ♿ en haut permet de les changer. La lecture à voix haute ajoute un bouton « Écouter » (un spot ou les alertes) et lit un spot quand on l'ouvre. Pour un usage complet sans voir l'écran, active aussi VoiceOver (iPhone) ou TalkBack (Android).
- Spot validé (15/11) : un spot est « validé » quand il a un nom, une discipline, la taille et la puissance de la houle, son orientation, l'orientation et la force du vent, et une fourchette de hauteur de marée. Un spot validé est surveillé tout seul : Houle donne l'alerte sans que tu aies rien à activer. La fiche indique ce qui manque, avec un bouton « Compléter ». Un spot simplement ouvert ne déclenche plus d'alerte.
- Classer ses spots (15/11) : à l'import d'un fichier Google, laisse « À classer plus tard ». Un bandeau « N spots à classer » apparaît dans Mes spots ; « Classer » te montre les spots un par un : touche Surf, Bodyboard, Longboard et/ou Autre (plusieurs possibles), puis « Valider » (ou « Passer »). Tu peux t'arrêter et reprendre. « Plus tard » (7/12) range le spot hors de la liste (ex. les spots d'Indonésie) : le bandeau indique « N spots mis de côté » avec « Les reprendre ». Avec « Autour de moi » actif, le bandeau et « Classer » ne comptent que les spots du rayon choisi. Un spot pas encore classé a une pastille grise en pointillés.
- Autour de moi (15/11) : dans Mes spots et Alertes, touche « Autour de moi » et choisis un rayon (20, 50, 100 ou 200 km) : seuls les spots (et alertes) proches s'affichent. Les alertes plus lointaines sont signalées en bas (« + 3 alertes plus loin ») et « Tout afficher » rétablit tout. Rien n'est filtré tant que tu n'actives pas le bouton.
- Carte seule sur téléphone (15/11) : en vertical, la poignée grise en haut de la liste se touche ou se tire vers le bas pour voir la carte en plein écran, et se tire vers le haut pour revenir à la liste. Les boutons + et − n'existent plus sur téléphone (on pince avec deux doigts) ; sur ordinateur ils sont en bas à droite.
- Accessibilité (15/11) : dans la fiche d'un spot, « Modifier » puis « ♿ Accessibilité » : parking à moins de 100 m, accès au sable sans marche, chemin praticable en fauteuil, sanitaires, distance à pied jusqu'à l'eau. Chaque case reste sur « Non précisé » tant que tu ne la remplis pas : rien n'est inventé. Le bouton « Chercher dans OpenStreetMap » propose des réponses d'après les données de bénévoles (places PMR, escaliers, toilettes accessibles) ; il ne remplit que les cases vides et il faut vérifier sur place. Le même bouton existe dans la fiche d'un spot connu. Dans Mes spots, « ♿ Accessibles seulement » ne garde que les spots où parking, sable et chemin sont tous à « oui ».
- Les spots : touche « Ajouter un spot », puis touche la carte. Tu peux glisser le repère pour être précis, coller des coordonnées GPS (« 43.48123, -1.55678 ») ou utiliser ta position.
- Pour chaque spot : notes, jusqu'à 6 photos, ton lien de prévision (Windguru, Windy, Ifremer ou autre) et un lien Windy automatique sur le point.
- Les prévisions sur 8 jours (houle, période, vent) venues d'Open-Meteo, et un bandeau de 8 cases par spot : vert quand une session est possible, ambre pour un créneau court, gris sinon.
- Tes critères par spot : houle min et max, période minimum et maximum (le maximum est facultatif), vent maximum, direction du vent, direction de la houle, plage horaire, et ta discipline (surf, bodyboard ou longboard).
- Créneaux limites (18/11) : par défaut, seuls les créneaux parfaits (vert) déclenchent une alerte. Dans la fiche d'un spot, la case « Me prévenir aussi des créneaux limites (orange) » ajoute les créneaux orange, signalés « créneau limite » dans le message. Dans l'onglet Week-end, les spots aux conditions parfaites sont classés d'abord et les spots douteux sont masqués ; le bouton « Afficher aussi les conditions douteuses » les ajoute à la suite.
- Les alertes : 7 jours avant, 3 jours avant, la veille, le matin même, au choix pour chaque spot. Les notifications du navigateur partent quand l'appli est ouverte.
- L'export et l'import d'une sauvegarde de tes spots.
- Verdict sur la carte Conditions (21/12) : touche un point de la carte, la phrase simple est maintenant tout en haut de la fiche. Si ce point est à moins de 5 km d'un de tes spots surveillés, elle dit « ça vaut le coup », « peut-être » ou « pas la peine » pour le jour choisi. Ce verdict vient de la prévision et des réglages de ton spot (c'est écrit, avec la distance), pas du point touché. Testé seulement avec des données simulées : à vérifier sur ton téléphone.
- « Encore N h » (24/12) : quand le créneau d'aujourd'hui est déjà commencé et qu'il reste 3 h ou moins, le verdict le dit (« ça vaut le coup · 15h–18h · encore 2 h »), pour décider d'y aller ou non. Même heure du spot que le verdict du soir. Testé avec des données simulées : à vérifier sur ton téléphone en fin de journée.
- Verdict du soir (22/12) : « aujourd'hui » ne compte plus les heures déjà passées sur le spot. À 19 h, « ça vaut le coup 7h–20h » devient « 19h–20h » (ou « pas la peine » si le créneau est trop court), et après la dernière heure de ta plage, le verdict passe à demain. Cela vaut pour Mes spots, les Alertes et la bulle des spots connus. L'heure est celle du spot (pas celle de ton téléphone). Testé avec des données simulées : à vérifier sur ton téléphone en fin de journée.
- Heures passées aussi sur la carte Conditions et Week-end (26/12) : la phrase « en mots simples » de la fiche d'un point ne regarde plus les heures déjà passées d'aujourd'hui (le soir, elle ne décrit plus la houle du matin), et dit « Journée terminée : regarde demain » quand il ne reste rien. L'onglet Week-end fait de même si le samedi ou le dimanche est aujourd'hui. Testé en simulation (la fonction, pas l'écran à une heure précise) : à vérifier sur ton téléphone en soirée.
- Bouton « Ouvrir » (23/12) : dans la fiche d'un point de la carte Conditions, quand un de tes spots surveillés est à moins de 5 km, un bouton « Ouvrir <nom du spot> » ferme la fiche et t'amène directement à ce spot. Testé seulement avec des données simulées : à vérifier sur ton téléphone (le bouton se touche facilement et le spot s'ouvre).
- Bandeau « Hors connexion » (18/12) : quand le téléphone perd le réseau, une bande sombre sous l'en-tête dit « Hors connexion : tu vois les dernières données gardées sur ton appareil » ; elle disparaît toute seule au retour du réseau. Testé seulement avec des événements simulés : essaie en mode avion.
- Sans réseau (13/12) : si la mise à jour échoue (pas de réseau à la plage, service en panne), Houle montre la dernière prévision gardée sur ton téléphone, avec l'heure de son téléchargement et un bouton « Réessayer ». Les jours passés sont retirés ; au-delà de 48 h elle n'est plus montrée. Aucune notification n'est envoyée d'après une prévision non actualisée. Quand tu reviens sur l'appli ou que le réseau revient, les prévisions de plus de 3 h se mettent à jour toutes seules. Il faut avoir chargé le spot au moins une fois avec du réseau. Les marées ne sont pas concernées. Testé seulement avec un réseau simulé : essaie en mode avion sur ton téléphone.
- Mes sources (12/12) : dans la fiche d'un de tes spots, ouvre « Mes sources : port de marée, bouée, modèle ». Tu peux choisir un autre port de marée que le plus proche (utile derrière un cap) : il est gardé avec le spot et repris par l'onglet Marées, « J'ai surfé » et les curseurs de hauteur d'eau. Il ne change ni les heures de marée (elles viennent du modèle Open-Meteo) ni tes alertes. Si tes mètres d'eau étaient calés sur un autre niveau moyen, l'appli le signale sans rien modifier. Le lien de bouée se change au même endroit. Testé seulement avec des données simulées : à vérifier sur ton téléphone.
- Hauteur d'eau dans « J'ai surfé » (3/12) : sous la frise, chaque heure indique « eau 3,4 m », comptée comme sur marée.info, avec un coefficient estimé pour la journée. La hauteur moyenne et l'amplitude viennent du port le plus proche (niveaux SHOM, Licence Ouverte) ; les heures de marée viennent toujours du modèle mondial : c'est une estimation, pas l'annuaire officiel. Si la correction est impossible (pas de port proche, pas de réseau), l'appli l'écrit et affiche la marée du modèle. Le carnet garde la hauteur d'eau, et « Proposer des réglages » propose aussi une fourchette de hauteur d'eau (rien ne change tant que tu n'appliques pas ; si tu avais calé le spot à la main, ton calage est gardé). Si tu changes le jour ou les heures après la recherche, il faut relancer « Chercher les conditions » avant d'enregistrer. À vérifier : compare 2 ou 3 sessions avec marée.info.

Tes spots sont enregistrés dans le navigateur de l'appareil. Si tu vides les données du navigateur, ils disparaissent : exporte une sauvegarde de temps en temps.

Sur téléphone, un fichier ouvert depuis l'appli Fichiers fonctionne mal (pas de position, stockage fragile). Mets plutôt l'appli en ligne (étape 3), ouvre son adresse sur le téléphone, puis « Ajouter à l'écran d'accueil ».

## Étape 2. Activer les comptes, les amis et les cartes communes

Les onglets Amis, Cartes et Reçu n'apparaissent qu'une fois cette étape faite. Il faut un petit serveur. Supabase en offre un gratuit, suffisant pour démarrer.

1. Crée un compte sur supabase.com, puis « New project ». Choisis une région en Europe et note le mot de passe de la base.
2. Dans le projet, ouvre « SQL Editor », « New query », colle tout le contenu de `schema.sql` et clique « Run ». Tu dois voir « Success ». Si un message d'erreur apparaît, copie-le-moi tel quel.
3. Va dans « Project Settings », « API ». Copie l'adresse du projet (Project URL) et la clé publique (appelée « anon » ou « publishable »).
4. Ouvre `houle.html` avec le Bloc-notes (pas Word). Au début du fichier, colle l'adresse et la clé entre les guillemets de `supabaseUrl` et `supabaseAnonKey`. Enregistre.
5. Dans « Authentication », laisse la confirmation par e-mail activée. Dans « URL Configuration », mets comme « Site URL » l'adresse où tu auras mis l'appli en ligne (étape 3), sinon le lien de confirmation renvoie au mauvais endroit.

Ne colle jamais la clé « service_role » ou « secret » dans le fichier. Seule la clé publique y va.

Au premier lancement, chacun crée son compte (e-mail, mot de passe, pseudo). Pour devenir amis, on s'ajoute par pseudo et l'autre doit accepter.

## Étape 3. Mettre l'appli en ligne

Renomme `houle.html` en `index.html`, ouvre app.netlify.com/drop et glisse-dépose le fichier. Tu obtiens une adresse en https à donner à tes amis. Pour mettre à jour l'appli, dépose à nouveau le fichier.

## Ce qui est protégé

- Les mots de passe sont gérés par Supabase. Ils ne sont jamais dans ton fichier.
- Chaque spot n'est lisible que par son propriétaire. Cette règle est appliquée par la base de données elle-même, pas seulement par l'écran : même quelqu'un qui lit le code de la page ne peut pas lire les spots des autres.
- Seuls des amis acceptés peuvent recevoir un spot ou une session. Si tu masques la description, elle n'est pas envoyée du tout.
- Une carte commune n'est lisible que par ses membres. On y entre sur invitation acceptée, ou en demandant avec le code de la carte, le créateur devant valider.
- Si quelqu'un trouve ton mot de passe, il voit tes spots. Utilise un mot de passe long et unique. La double authentification n'est pas encore dans l'appli.
- Le plan gratuit de Supabase ne fait pas de sauvegarde automatique : utilise le bouton « Exporter une sauvegarde ».
- Les pseudos sont visibles par les autres comptes, c'est ce qui permet de s'ajouter entre amis.

## Limites à connaître

- Les prévisions viennent du modèle de houle d'Open-Meteo : c'est la houle au large, sur 8 jours au plus, et celle à 7 jours reste peu fiable. La marée et l'orientation exacte du spot ne sont pas prises en compte dans les alertes ; la marée n'apparaît que sur la carte Conditions. Windguru n'a pas d'accès public pour les programmes : on garde donc un lien cliquable vers sa page.
- Open-Meteo est gratuit pour un usage personnel non commercial. Les fonds de carte (OpenStreetMap, Esri) sont prévus pour un usage léger : si l'appli grossit, il faudra un fournisseur de cartes.
- Les notifications partent seulement quand l'appli est ouverte. Les prévenir même appli fermée demande un petit programme serveur, c'est l'étape suivante.
- Un projet Supabase gratuit inactif plusieurs jours est mis en pause. Il se réveille depuis le tableau de bord.
- Pour l'App Store et Google Play, il faudra emballer l'appli (avec Capacitor, par exemple) et ouvrir un compte développeur chez Apple (99 $ par an) et chez Google (25 $, une fois).

## Limites de la carte Conditions

- Les données viennent d'Open-Meteo, gratuit sans clé, mais limité : environ 10 000 appels par jour, et chaque mise à jour de la carte en consomme une quarantaine pour la houle et autant pour le vent. Si tu déplaces beaucoup la carte, tu peux atteindre la limite : un message te le dit et il suffit d'attendre.
- « En direct » veut dire que la carte se recalcule à chaque déplacement avec les dernières prévisions du modèle, mises à jour environ toutes les heures. Ce ne sont pas des mesures de bouées.
- La marée vient d'un modèle global d'environ 8 km de résolution. Elle est fiable au large et imprécise près des côtes découpées (estuaires, caps, golfes). Pour une marée exacte, utilise les horaires officiels du SHOM.
- La houle est la houle principale du modèle, au large. Elle ne tient pas compte de l'orientation du spot, ni des bancs de sable.
- Le vent est coloré et fléché, pas animé comme sur Windy.
- Cette carte n'a été testée qu'avec des réponses simulées, pas avec le vrai service.

## Ce qui a été vérifié

La logique des alertes et les écrans ont été testés dans un navigateur de test, avec une carte, une météo et un serveur simulés. L'appli n'a pas encore tourné avec le vrai Supabase ni sur un vrai téléphone. Au premier essai réel, si quelque chose coince (surtout à l'étape 2), envoie-moi le message affiché.

## Nouveautés de novembre
- **Affichage simple (22/11)** : dans Mes spots, chaque spot affiche une phrase : « Ça vaut le coup » (jour, heures, houle, vent), « Peut-être, créneau limite » ou « Pas la peine pour le moment ». Le tableau jour par jour est replié (« Voir les chiffres »). Le bouton « Affichage : simple / détaillé » change ça ; le choix est gardé sur l'appareil, simple par défaut. Ce n'est qu'un résumé de la prévision du modèle Open-Meteo avec tes réglages ; la source reste le modèle mondial (ordre de grandeur). À vérifier sur téléphone.
- **Pourquoi « Pas la peine » (24/11)** : la phrase donne maintenant la raison la plus fréquente sur les jours à venir (« surtout houle trop petite (0,6 m) », « vent trop fort… »). Dans l'onglet Alertes, une section « Tes spots en une phrase » reprend le même verdict pour chaque spot suivi (dans ton rayon si activé). Même source : modèle mondial, ordre de grandeur. Testé en simulation, à vérifier sur téléphone.
- **Marée préférée** : dans la fiche d'un spot, « Marée qui marche bien » (basse, mi-marée, haute, toutes). Elle s'affiche sous le nom du spot et est pré-remplie pour les spots connus qui la précisent. Pour mémoire seulement : les alertes ne l'utilisent pas encore.
- **Onglet Week-end** (masqué depuis le 21/11, décision d'Enzo ; code et tests gardés) : classe les spots autour de ta position (ou du centre de la carte), dans un rayon de 50, 100 ou 200 km, pour samedi et dimanche, selon tes critères. Les 24 spots les plus proches sont analysés.
- **Lien de partage** : le bouton « Lien » d'un spot crée une adresse qui s'ouvre sans compte et propose d'ajouter le spot. Tu peux y joindre tes notes et la prochaine bonne session. Les photos ne sont pas envoyées.
- **Installable et hors connexion** : ouverte depuis `https://enzovildina-spec.github.io/houle-data/houle.html`, l'appli peut être ajoutée à l'écran d'accueil (menu du navigateur, « Installer » ou « Sur l'écran d'accueil ») et s'ouvre ensuite sans connexion avec tes spots. Depuis le 15/12, la bibliothèque de la carte (Leaflet) est aussi gardée sur l'appareil : l'appli s'ouvre en mode avion sans erreur et tes spots restent visibles. Les fonds de carte (images de la mer et de la côte) et les prévisions jamais chargées ont encore besoin d'Internet. Il faut ouvrir l'appli une fois en ligne après cette mise à jour pour que la bibliothèque soit gardée ; testé seulement avec un service worker simulé, à vérifier en mode avion sur un vrai téléphone.
- **Importer mes lieux (Google Maps)** : bouton en bas de l'onglet Spots. Tu exportes d'abord un fichier chez Google (carte « Mes cartes » en KML/KMZ, ou Takeout en .json/.csv) : l'appli lit ce fichier, montre un aperçu (doublons décochés, tracés ignorés) et ajoute les lieux comme spots **privés**. Elle ne modifie rien chez Google ni dans tes spots existants, et « Annuler cet import » retire seulement les spots ajoutés non modifiés. Les spots importés sont « au repos » (pas de prévision ni d'alertes tant que tu ne touches pas « Suivre »), pour ne pas saturer le quota gratuit. L'ancien bouton « Importer » d'une sauvegarde s'appelle maintenant « Restaurer ».

## Exposition des spots (estimation d'après la côte)

Pour les spots connus sans conditions publiées, l'appli peut proposer une fenêtre de houle (d'où la houle peut arriver) et un vent offshore, calculés d'après le trait de côte (Natural Earth, domaine public). Quand la houle prévue vient d'une direction masquée par la terre (île, cap), la hauteur affichée est réduite. C'est une estimation simple : elle ignore les fonds, les courants et la houle qui contourne les caps. Ces valeurs sont toujours marquées « estimation d'après la côte ».

Pour remplir les données (une seule fois, puis quand tu veux) : sur GitHub, ouvre le dépôt, onglet « Actions », choisis « Exposition des spots (trait de côte) », clique « Run workflow ». Quelques minutes plus tard l'appli publiée est mise à jour. Tant que ce n'est pas fait, rien ne change dans l'appli.

**Mise à jour du 16/11 : atténuation plus douce derrière îles et caps.** Avant, une direction masquée coupait la houle d'un coup. Maintenant la zone d'ombre reçoit encore une partie de la houle des directions ouvertes voisines (diffraction simplifiée), et une houle longue (période élevée) contourne mieux qu'une houle courte : à 16 s l'ombre est plus étroite qu'à 6 s. Le côté terre reste fermé. C'est une estimation simple, pas de la vraie physique : seule la vraie modélisation (Copernicus IBI, voir BACKLOG) tiendra compte de la réfraction et de la bathymétrie. Testé sur des côtes fictives ; à comparer sur de vrais spots abrités (ex. derrière Ouessant ou Groix).

**Mise à jour du 17/11 : période maximum.** Dans la fiche d'un spot, nouveau champ « Période max (s) » (vide = pas de limite, comme avant : tes anciens spots ne changent pas). Si la houle prévue dépasse ce maximum, le créneau est refusé avec la raison « période trop longue ». Le maximum passe aussi dans les liens de partage. Testé par les tests automatiques ; à essayer sur téléphone. Les autres points de la « 2e série » (secteurs vert/orange/rouge sur la carte, marée en mètres d'eau, photos par spot) ne sont pas commencés : ils attendent ta confirmation.

**Mise à jour du 17/11 : validation des spots, carte mieux centrée.** Quand tu classes / valides les spots un par un, le spot affiché est maintenant sélectionné et son repère devient vert (plus gros, avec un halo). La carte se centre exactement sur son point GPS, dans la partie de la carte que la fiche ne cache pas (téléphone : au-dessus de la fiche ; ordinateur : à gauche de la fiche), avec un zoom moins serré qu'avant (14 au lieu de 16) pour voir les alentours. Testé avec une fausse carte ; le centrage réel est À VÉRIFIER sur téléphone.

**Mise à jour du 19/11 : alertes plus lisibles.** Dans la liste « À ne pas rater », chaque alerte porte une pastille verte « Parfait » ou orange « Limite » (texte + couleur, lisible aussi en contraste fort). Le test vocal de réglage a été rendu moins capricieux (attente plus longue). Testé par les tests automatiques ; à vérifier sur téléphone (lisibilité en plein soleil).

**Mise à jour du 19/11 : carnet de sessions « J'ai surfé ».** Dans Mes spots, bouton « 🏄 J'ai surfé » (et « J'ai surfé ici » dans la fiche d'un spot) : tu choisis le spot, le jour (Aujourd'hui, Hier ou n'importe quelle date passée) et les heures (par ex. 13 h à 16 h). Houle va chercher la houle, la période, le vent et la marée de ces heures-là (Open-Meteo : archive pour les jours anciens, service de prévision pour les 7 derniers jours ; modèle mondial, ordre de grandeur, pas une mesure sur le spot). Tu colories ensuite chaque heure : vert = parfait, orange = moyen, rouge = mauvais (touche une couleur puis touche ou glisse sur la colonne des couleurs ; « Pré-remplir d'après les réglages du spot » propose un départ). La session est gardée sur ton appareil dans le « Carnet de sessions », avec les chiffres de chaque heure. Dans le carnet, « Proposer des réglages pour ce spot » calcule d'après tes heures vertes : taille de houle, période minimum, direction de la houle et du vent (avec la bande orange d'après tes heures moyennes), vent maximum, marée. RIEN n'est modifié tant que tu ne touches pas « Appliquer à ce spot ». Testé avec de fausses réponses du service ; pas testé avec le vrai Open-Meteo ni au doigt sur un vrai téléphone. Les sessions ne sont pas encore dans la sauvegarde exportée ni synchronisées entre appareils.

**Mise à jour du 20/11 : import Google, lieux sans coordonnées.** Quand ton fichier contient des lieux sans position (liste Google avec seulement un lien « maps/place » ou juste un nom), l'aperçu de l'import les compte et propose « Chercher leur position par le nom ». L'appli interroge OpenStreetMap (service Nominatim) : seulement le nom du lieu et son adresse, 40 lieux au maximum à la fois, environ un par seconde. Si le service dit « trop de demandes », elle s'arrête et te dit de réessayer plus tard (aucun contournement). Les positions trouvées arrivent **décochées** et marquées « position à vérifier » : regarde-les avant de cocher ; un spot importé ainsi garde une note « position trouvée par le nom, à vérifier ». Les introuvables sont signalés et restent à placer à la main. Testé avec un faux service ; pas testé avec le vrai Nominatim ni sur téléphone.

- Bouton « + J'ai surfé » (21/11) : toujours visible à droite de la barre d'onglets, ouvre directement le carnet de sessions (spot, jour, heures). L'onglet Week-end n'apparaît plus. Non testé sur un vrai téléphone : vérifier que la barre défile bien et que le bouton reste facile à toucher.
- Menu à trois traits ☰ (22/11, demande d'Enzo) : bouton en haut à gauche. Sur téléphone en vertical, l'appli s'ouvre maintenant sur la carte seule ; le menu ouvre une petite page avec Conditions, Mes spots, Alertes, Marées, J'ai surfé, Accessibilité, Aide (et Amis/Cartes/Reçu si les comptes sont activés). Choisir une entrée ouvre la liste sur le bon onglet. Testé en simulation seulement : à essayer sur un vrai téléphone.

**Mise à jour du 23/11 : marée du port le plus proche (chantier B1).** Dans l'onglet Marées, quand tu choisis un de tes spots (ou le centre de la carte), Houle indique « Marée de référence : Port de Brest, à 12 km » avec un bouton « Voir ce port ». La même ligne apparaît dans « J'ai surfé » et change quand tu changes de spot. Attention : les heures et hauteurs affichées viennent toujours du modèle mondial Open-Meteo au point du spot, pas des horaires du port (c'est écrit à l'écran). La liste couvre seulement 25 ports de France ; au-delà de 250 km, Houle dit « aucun port à proximité » au lieu d'en inventer un. Testé par les tests automatiques ; à essayer sur un vrai téléphone.

## Mise à jour du 24/11 : « J'ai surfé » n'importe où, et surcote / décote dans Marées
- **J'ai surfé** : le premier choix « Où ? » propose tes spots et « Un autre endroit… ». Là : recherche par nom (tes spots, spots connus, puis OpenStreetMap/Nominatim, une demande par clic, arrêt net si le service répond 429) ou « Toucher la carte » pour donner le point GPS exact. Rien n'est ajouté à tes spots ; la session est gardée dans le carnet avec son nom et ses coordonnées. Tu ne rentres aucune condition : jour + heures, et Houle cherche houle, vent et marée tout seul (modèle mondial, ordre de grandeur). Le port de marée le plus proche est indiqué.
- **Marées** : case « Afficher la surcote et la décote » (décochée au départ, choix gardé sur l'appareil) avec un « ? » qui explique en mots simples. Quand elle est cochée : courbe pointillée marée + surcote, et pour chaque pleine/basse mer « +20 cm surcote → ≈ hauteur attendue ». **Estimation avec la pression seule** (1 cm par hPa sous 1013 hPa, source Open-Meteo) ; le vent n'est pas compté ; pas de comparaison avec de vraies mesures de marégraphes pour l'instant.
- **Ce qui n'est PAS fait** : copier la page de maree.info. Son contenu et ses horaires (issus du SHOM) sont protégés, donc je n'en reprends ni la page ni les données. J'ai gardé l'esprit (courbe + heures + hauteurs par jour + surcote en option) avec des données libres, mais les hauteurs viennent d'un modèle mondial, moins exactes que le SHOM. Pour des hauteurs d'eau « comme Marée.info », il faut une source libre par port (chantier B3, constantes harmoniques). Testé en simulation seulement ; à vérifier sur téléphone avec les vrais services.


## Mise à jour du 25/11 : « J'ai surfé » en 2 touches
- Après avoir enregistré une session, Houle garde sur ton appareil (pas de compte, rien n'est envoyé) le dernier lieu (un de tes spots, ou le point cherché/posé sur la carte) et les dernières heures. La fois suivante, « J'ai surfé » s'ouvre déjà sur ce lieu et ces heures : il reste à choisir le jour (« Aujourd'hui » / « Hier ») puis « Chercher les conditions ». Si le spot gardé a été supprimé, c'est le premier de tes spots qui est proposé.
- Testé par les tests automatiques (données abîmées ou stockage absent : ignorés sans erreur). À vérifier sur un vrai téléphone : que le formulaire se rouvre bien sur le bon lieu après avoir fermé puis rouvert l'appli.

## Mise à jour du 26/11 : choisir son port de marée dans « J'ai surfé »
Sous la ligne « Marée : Port de … », un bouton « Changer de port » ouvre la liste des 25 ports : tu peux prendre un autre port que le plus proche (la ligne ajoute alors « choisi par toi » et la distance). Revenir à « Le plus proche (automatique) » remet le choix d'origine ; changer d'endroit remet aussi l'automatique. Pour l'instant c'est seulement un repère affiché : les hauteurs viennent toujours du modèle Open-Meteo (chantier B2/B3), et le choix n'est pas gardé dans le carnet. Testé par les tests automatiques ; à essayer sur un vrai téléphone.

## Mise à jour du 27/11 : le port de marée est gardé dans le carnet
Quand tu enregistres une session « J'ai surfé », Houle note aussi le port de marée retenu (le plus proche, ou celui que tu as choisi avec « Changer de port »). Dans le Carnet de sessions, chaque ligne affiche par exemple « Port de Biarritz (12 km) » ou « Port de Biarritz (choisi) ». Les anciennes sessions, enregistrées avant, n'affichent rien de plus. Attention : c'est seulement une étiquette ; les hauteurs de marée restent celles du modèle Open-Meteo (les vraies heures de marée par port demandent une source libre, chantiers B2 et B3). Testé par les tests automatiques ; à vérifier sur un vrai téléphone (la ligne du carnet reste lisible en gros texte).

## Mise à jour du 28/11 : le bouton « + J'ai surfé » rappelle ton dernier lieu
Sous « + J'ai surfé » dans la barre du bas, Houle écrit en petit le dernier lieu et les dernières heures utilisés (par ex. « La Torche 13h–16h »). Un toucher ouvre le formulaire déjà prérempli : il ne reste qu'à choisir le jour. Rien n'apparaît tant que tu n'as pas noté une session. Testé en simulation (tests automatiques) ; à vérifier sur un vrai téléphone : le texte doit rester lisible et le bouton facile à toucher, y compris en texte « très gros ».

- **Phrase simple aussi dans Conditions et les spots connus (29/11)** : la fiche d'un spot connu (« Voir la houle prévue ») affiche maintenant la même phrase « Ça vaut le coup / Peut-être / Pas la peine » que Mes spots (d'après les réglages conseillés pour ce spot). Dans le détail d'un point de la carte Conditions, une ligne « en mots simples » décrit le jour affiché (« Houle moyenne (1,5 m à 12 s), longue, de la puissance, vent faible ») ; sans spot, l'appli ne peut pas dire si ça vaut le coup, elle décrit seulement, et propose d'ajouter un spot. Elle suit la bascule simple / détaillé. Source : modèle mondial Open-Meteo, ordre de grandeur. Testé en simulation, à vérifier sur téléphone.

- **Tri par verdict (30/11)** : dans Mes spots (affichage simple, à partir de 2 spots), le bouton « Tri : ordre habituel / ça vaut le coup d'abord » met en haut les spots dont une bonne session est prévue (la plus proche d'abord), puis « peut-être », puis « pas la peine ». Le choix est gardé sur l'appareil. La section « Tes spots en une phrase » (Alertes) est toujours triée ainsi. Même source : modèle mondial, ordre de grandeur. Testé en simulation, à vérifier sur téléphone.
- **Alertes repliées (1/12)** : « Tes spots en une phrase » montre les 5 premiers spots (les meilleurs d'abord) ; s'il y en a plus, un bouton « Voir les N autres spots » déplie le reste, et « Replier » le range. Pas de repli pour un seul spot de plus. Testé en simulation, à vérifier sur téléphone.

## 2/12 — Bulle de la carte
En affichage simple, quand on survole ou touche un de mes spots sur la carte, la bulle montre le nom et une phrase courte (« Ça vaut le coup · demain », « Peut-être · aujourd'hui », « Pas la peine pour le moment »), dès que sa prévision est chargée. Testé en simulation seulement, pas encore sur un vrai téléphone.

## 4/12 — La marée depuis n'importe quel point, et petits téléphones
- **Port de marée partout** : la fiche d'un de tes spots, la fiche d'un spot connu et la fenêtre « Prévisions » d'un point (Conditions) indiquent « Marée : Port de X, à N km », avec un bouton « 🌙 Voir la marée ici ». Il ouvre l'onglet Marées sur ce point précis. Les heures viennent du modèle mondial au point choisi, pas des horaires officiels du port. La liste couvre 25 ports de France.
- **J'ai surfé** : au-dessus de la frise, « Marée ce jour-là : pleine mer vers … · basse mer vers … » ; à chaque heure, « ↗ monte », « ↘ descend », « pleine mer » ou « basse mer ». Heures approchées (modèle mondial).
- **Petits téléphones** : le haut de l'écran dépassait (le bouton « ? » était coupé sous environ 400 px de large). Corrigé ; le badge « Sur cet appareil » est masqué sur téléphone.
- Testé en simulation (faux services, navigateur de test) seulement : à vérifier sur un vrai téléphone, et les heures de marée à comparer avec marée.info.

## 5/12 — Une webcam par spot
- Dans la fiche d'un de tes spots, « Modifier » puis « Webcam du spot (lien) » : colle l'adresse de la page de la webcam. Un bouton « 📹 Voir la webcam » apparaît en haut de la fiche et ouvre le site. Le nom du site est écrit à côté.
- Sur la carte, un petit 📹 marque les spots qui ont une webcam : touche le spot, puis le bouton. Quand une alerte concerne aujourd'hui, un lien « Vérifier à la webcam » est proposé.
- Pas de lien ? « Chercher une webcam » ouvre une recherche sur internet (DuckDuckGo) avec le nom du spot. Houle ne choisit aucune webcam et ne copie aucune image.
- La webcam suit le spot dans la sauvegarde et le partage entre amis, mais pas dans le « Lien » de partage sans compte.
- Testé en simulation (faux liens) seulement : à vérifier sur un vrai téléphone, avec une vraie webcam, surtout depuis l'appli installée sur l'écran d'accueil.
- Bouées en direct : pas encore dans l'appli. Pour les bouées françaises (CEREMA, réseau Candhis), il faut leur écrire pour obtenir une clé d'accès et le droit de réafficher les données.


## 6/12 — Une bouée de référence par spot
- Dans « Modifier » un de tes spots, nouveau champ « Bouée de référence (lien) » : colle l'adresse de la page d'une bouée proche qui mesure la houle en direct.
- Un bouton « 🛟 Voir la bouée de référence » apparaît en haut de la fiche et ouvre ce site (lien choisi par toi) : tu compares la mesure avec la prévision.
- Pas de lien ? « Chercher une bouée » lance une recherche internet avec le nom du spot. Houle ne copie aucune mesure.
- Testé en simulation (faux liens) seulement : à vérifier sur un vrai téléphone avec une vraie page de bouée.

## 8/12 — D'où vient la prévision
- Dans la fiche d'un de tes spots, d'un spot connu (après « Voir la houle prévue ») et d'un point de la carte « Conditions », une ligne indique : « Prévision calculée, pas une mesure · point de houle à N km · téléchargée à … ».
- Bandeau de confiance (16/12) : juste au-dessus de cette ligne, une pastille dit si la prévision est un bon ordre de grandeur (vert, point calculé à 10 km ou moins), un ordre de grandeur seulement (orange, point éloigné) ou sans position connue (gris). Le détail rappelle que la précision baisse près des îles, des caps et des baies. Aujourd'hui il n'y a qu'une source, le modèle mondial Open-Meteo : aucune mesure en direct n'est affichée. Testé avec des données simulées : à vérifier sur ton téléphone.
- Touche cette ligne pour le détail : distance et direction du point calculé pour la houle et pour le vent.
- Un avertissement orange apparaît si le point de houle est à plus de 10 km (prends alors les chiffres comme un ordre de grandeur) ou si la prévision a plus de 3 heures.
- Juste après la mise à jour, une prévision déjà gardée sur l'appareil peut ne pas avoir de distance : elle apparaît après « Actualiser » (ou au bout de 45 minutes).
- La distance dit où le calcul a été fait, pas si la prévision est juste : un point proche peut quand même se tromper près d'un cap, d'une île ou dans une baie.
- Testé avec de fausses réponses seulement. À vérifier sur un vrai téléphone, avec le vrai service Open-Meteo : que les distances affichées sont plausibles.


## 9/12 — Mes spots du plus proche au plus loin
- Quand « Autour de moi » est actif, Mes spots passe en ordre de distance (le plus proche en haut) et chaque ligne commence par la distance à toi : « 350 m », « 4,2 km », « 38 km ».
- Si tu as choisi « Tri : ça vaut le coup d'abord », ce tri reste prioritaire. « Tout afficher » rétablit l'ordre habituel et enlève les distances.
- Testé avec de fausses positions seulement. À vérifier sur un vrai téléphone : que la position donnée par le téléphone donne des distances plausibles, et que la ligne ne déborde pas sur petit écran.

## 10/12 — D'où viennent les alertes et « J'ai surfé »
- **Alertes** : une ligne dit que les prévisions sont calculées (modèle Open-Meteo, pas des mesures) et à quelle heure elles ont été téléchargées. Sur une session annoncée, « ⚠️ houle calculée à 15 km d'ici » ou « prévision vieille de 5 h » s'affiche quand c'est le cas.
- **Prévision manquante** : si le service ne répond pas pour un spot, l'onglet le dit (« Pas de prévision pour… »), au lieu d'afficher seulement « aucune alerte ». La lecture à voix haute le dit aussi.
- **J'ai surfé** : au-dessus des heures, la source, la distance du point calculé et l'heure du téléchargement ; le détail au toucher. Si des heures choisies ne sont pas encore passées, c'est écrit. Le carnet signale « houle calculée à N km d'ici » quand le point est à plus de 10 km (sessions enregistrées à partir d'aujourd'hui).
- **Très gros texte** : les onglets du bas passent à la ligne au lieu de se chevaucher.
- Testé avec un faux service et des écrans simulés seulement. À vérifier sur un vrai téléphone, avec le vrai Open-Meteo.

## 14/12 — Un menu plus clair
- Le menu ☰ commence par **trois gros choix** : « Voir les conditions », « Mes spots », « J'ai surfé ». Le reste est rangé dessous : « Préparer ma sortie » (Alertes, Marées), puis « Réglages et aide » (et « Avec mes amis » si les comptes sont activés).
- Dans le menu, **Alertes** porte une pastille quand un créneau tombe aujourd'hui ou demain.
- L'onglet « Spots » s'appelle maintenant **« Mes spots »**, comme dans le menu.
- **Gros texte** : les fenêtres ne dépassent plus de l'écran, le bouton « Fermer » reste accessible.
- Testé avec des écrans simulés (Chrome) seulement. À vérifier sur un vrai téléphone, surtout un iPhone avec « très gros texte » : la fenêtre du menu et « J'ai surfé » (bouton « Fermer » visible, défilement jusqu'en bas).

## 17/12 — La période de houle, mise en regard de ton spot
- Dans la fiche d'un spot (tableau jour par jour), la période prévue (ex. « 14 s ») affiche en info-bulle la plage que tu as choisie (« Période voulue : 10–16 s »).
- Quand la période est à 1 seconde ou moins d'une de tes limites, elle passe en orange avec la mention **« limite »** : le créneau est juste, à surveiller.
- Rien ne change pour les créneaux refusés ni pour les anciens spots. Testé par les tests automatiques et des écrans simulés seulement ; à vérifier sur un vrai téléphone (lisibilité de l'orange en plein soleil).

## 19/12 — Avant de partir : les prévisions sont-elles à jour ? Bouton « Réessayer »
- Dans le menu ☰, sous les trois gros choix, une ligne dit **de quand sont les prévisions gardées** sur ton téléphone : « Prévisions téléchargées à 6 h 12 (il y a 3 h) : récentes, tu peux partir avec. » Elle compte la plus ancienne de tes spots suivis. Au-delà de 3 h, ou si la dernière actualisation a échoué, elle passe en ⚠️ « actualise-les avant de partir ». Sans aucune prévision gardée, elle te demande d'ouvrir l'appli avec du réseau. Pas de ligne si tu n'as aucun spot.
- Le bandeau **« Hors connexion »** a un bouton **« Réessayer »** : il retente tout de suite, sans attendre. Sans réseau, il répond « Toujours pas de réseau ».
- Testé avec des écrans simulés (Chrome) et les tests automatiques seulement. À vérifier sur un vrai téléphone : en mode avion, la ligne du menu est lisible et le bouton « Réessayer » se touche facilement avec le pouce (surtout en « très gros texte »).


- **Bulle des spots connus sur la carte (20/12)** : une fois la prévision d'un spot connu chargée (bouton « Voir la houle prévue » dans sa fiche), sa bulle sur la carte affiche aussi la phrase simple (« Ça vaut le coup · demain »). Quand le nom est écrit en permanence sur la carte (zoom proche), la phrase n'est ajoutée que si ça vaut le coup ou si c'est limite, sur la même ligne, pour ne pas surcharger. Elle suit la bascule simple / détaillé. Même source : modèle mondial Open-Meteo, ordre de grandeur. Testé en simulation seulement, à vérifier sur téléphone.
- Verdicts à jour toute la journée (25/12) : appli laissée ouverte, le créneau du jour se raccourcit tout seul à chaque heure pile (« 7h–20h » devient « 15h–20h »), sans réseau ni rechargement. Testé en simulation, à vérifier sur téléphone.
- « Dans N h » (27/12) : quand le créneau d'aujourd'hui n'a pas encore commencé et démarre dans 6 h ou moins, le verdict le dit (« ça vaut le coup · 15h–18h · dans 2 h »), dans Mes spots, Alertes et la bulle. Testé avec les tests automatiques seulement ; à vérifier sur téléphone (lisibilité en très gros texte).
- Notification d'alerte du jour (28/12) : le texte dit aussi « dans N h » ou « encore N h » (mêmes règles que le verdict : 6 h avant le début, 3 h avant la fin). Pour les alertes de demain ou plus tard, rien ne change. Testé en simulation ; À VÉRIFIER sur téléphone avec une vraie notification.
- « Dans N h » partout (29/12) : l'onglet Week-end (code gardé, onglet masqué) et la fiche d'un point de la carte Conditions près d'un de mes spots disent maintenant, comme Alertes, « dans 2 h » ou « encore 2 h » quand le créneau est celui d'aujourd'hui. Testé en simulation (tests automatiques) ; À VÉRIFIER sur un vrai téléphone.
