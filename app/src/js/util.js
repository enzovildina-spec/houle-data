/* Houle - utilitaires (texte, dates, coordonnées, images) */
(function () {
  const H = (globalThis.Houle = globalThis.Houle || {});

  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const safeUrl = (u) => {
    try {
      const x = new URL(String(u || '').trim());
      return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : '';
    } catch (e) {
      return '';
    }
  };

  /* webcam d'un spot : un simple lien choisi à la main. Accepte « www.site.fr/cam » ; refuse tout ce qui n'est pas une adresse web. */
  const webcam = (raw) => {
    let t = String(raw || '').trim();
    if (!t || t.length > 500 || /\s/.test(t)) return null;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(t)) t = 'https://' + t;
    const url = safeUrl(t);
    if (!url) return null;
    const x = new URL(url);
    if (x.username || x.password || x.hostname.indexOf('.') < 1) return null;
    return { url, host: x.hostname.replace(/^www\./, '') };
  };
  /* recherche sur internet : Houle ne choisit aucune webcam et ne copie aucune image */
  /* bouée de référence d'un spot : même principe, un lien choisi à la main (Houle ne copie aucune mesure) */
  const buoy = (raw) => webcam(raw);
  const buoySearchUrl = (name) => 'https://duckduckgo.com/?q=' + encodeURIComponent('bouée houle temps réel ' + String(name || '').trim());
  const webcamSearchUrl = (name) => 'https://duckduckgo.com/?q=' + encodeURIComponent('webcam surf ' + String(name || '').trim());

  const safeImg = (u) => (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u || '') ? u : '');

  const uid = () => {
    if (globalThis.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 3) | 8).toString(16);
    });
  };

  /* nombres au format français */
  const num = (n, d = 1) => (n == null || Number.isNaN(n) ? '–' : Number(n).toFixed(d).replace('.', ','));

  const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
  const compass = (deg) => (deg == null || Number.isNaN(deg) ? '' : COMPASS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16]);

  /* moyenne circulaire pour les directions */
  const circMean = (degs) => {
    const v = degs.filter((d) => d != null && !Number.isNaN(d));
    if (!v.length) return null;
    let x = 0, y = 0;
    v.forEach((d) => { x += Math.cos((d * Math.PI) / 180); y += Math.sin((d * Math.PI) / 180); });
    const a = (Math.atan2(y, x) * 180) / Math.PI;
    return (a + 360) % 360;
  };

  /* dates : on manipule des chaînes AAAA-MM-JJ */
  const ymd = (d) => {
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };
  const daysBetween = (a, b) => {
    const pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  };
  const dayDate = (s) => { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); };
  const fmtDay = (s) => dayDate(s).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const weekdayShort = (s) => dayDate(s).toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
  const leadLabel = (n) => (n === 0 ? "aujourd'hui" : n === 1 ? 'demain' : 'dans ' + n + ' jours');

  /* coordonnées collées : "43.48123, -1.55678", "43,48 -1,55", "43.48 N 1.55 W" */
  const parseCoords = (text) => {
    const t = String(text || '').replace(/°/g, '').trim();
    const m = t.match(/^(-?\d+(?:[.,]\d+)?)\s*([NSns])?\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)\s*([EWOewo])?$/);
    if (!m) return null;
    let lat = parseFloat(m[1].replace(',', '.'));
    let lon = parseFloat(m[3].replace(',', '.'));
    if (m[2] && /s/i.test(m[2])) lat = -Math.abs(lat);
    if (m[4] && /[wo]/i.test(m[4])) lon = -Math.abs(lon);
    if (!(lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180)) return null;
    return { lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(lon * 1e6) / 1e6 };
  };
  const fmtCoords = (lat, lon) => lat.toFixed(5) + ', ' + lon.toFixed(5);

  /* réduit une photo pour qu'elle reste légère à stocker */
  const compressImage = (file, maxSide = 720, quality = 0.68) =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image illisible')); };
      img.src = url;
    });

  const loadScript = (src) =>
    new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error('Chargement impossible : ' + src));
      document.head.appendChild(s);
    });

  // Décalage (en pixels) du centre de la zone VISIBLE de la carte par rapport au centre de la carte,
  // quand une fiche la recouvre en partie (fiche pleine largeur en bas sur téléphone, carte latérale sur ordinateur).
  // mapR et coverR : { left, top, right, bottom }. Sert à centrer le spot sur ce qu'on voit vraiment.
  const visibleShift = (mapR, coverR) => {
    const mw = mapR.right - mapR.left, mh = mapR.bottom - mapR.top;
    const zero = { dx: 0, dy: 0 };
    if (!coverR || mw <= 0 || mh <= 0) return zero;
    const L = Math.max(mapR.left, coverR.left), R = Math.min(mapR.right, coverR.right);
    const T = Math.max(mapR.top, coverR.top), B = Math.min(mapR.bottom, coverR.bottom);
    if (R <= L || B <= T) return zero; // la fiche ne recouvre pas la carte
    let free = { left: mapR.left, right: mapR.right, top: mapR.top, bottom: mapR.bottom };
    if (R - L >= mw * 0.6) { // fiche pleine largeur : elle mange le bas de la carte
      free.bottom = Math.max(mapR.top, T);
      if (free.bottom - free.top < 40) free.bottom = free.top + 40;
    } else if ((L + R) / 2 > (mapR.left + mapR.right) / 2) free.right = L; // fiche sur le côté droit
    else free.left = R; // fiche sur le côté gauche
    return { dx: (free.left + free.right) / 2 - (mapR.left + mapR.right) / 2, dy: (free.top + free.bottom) / 2 - (mapR.top + mapR.bottom) / 2 };
  };

  H.util = { visibleShift, webcam, webcamSearchUrl, buoy, buoySearchUrl, esc, safeUrl, safeImg, uid, num, compass, circMean, ymd, daysBetween, dayDate, fmtDay, weekdayShort, leadLabel, parseCoords, fmtCoords, compressImage, loadScript };
})();
