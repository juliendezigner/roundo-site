/* =============================================================================
   Le compteur de visites de roundo.fr
   =============================================================================
   Une ligne par page ouverte, et une par clic vers l'App Store ou Google Play.
   Le tableau de bord (roundo.fr/tableau) les lit.

   RIEN N'EST GARDÉ SUR LE TÉLÉPHONE DU VISITEUR : ni cookie, ni identifiant.
   Rien non plus côté serveur qui permette de le reconnaître : la fonction
   noter_visite ne reçoit que la page, une provenance classée ici dans une
   liste fermée, le seul nom de domaine d'origine et le type d'appareil.

   LA SEULE EXCEPTION EST JULIEN : ouvrir le tableau de bord pose une marque
   sur SON navigateur (roundo.site.moi), et ce navigateur-là ne compte plus.
   Sans ça, ses propres passages fausseraient de petits chiffres.

   La provenance se lit de trois façons, dans cet ordre :
   1. un paramètre utm_source dans l'adresse — le seul moyen SÛR. Mettre
      roundo.fr/?utm_source=instagram dans la bio Instagram, et
      ?utm_source=linkedin dans un post LinkedIn ;
   2. le navigateur intégré d'Instagram, de LinkedIn ou de Facebook, qui se
      présente sous son nom ;
   3. la page d'où l'on vient (document.referrer), quand le navigateur la
      donne. Beaucoup ne la donnent pas : tout ce qui reste se range en
      « direct », qui veut donc dire « on ne sait pas d'où ».
   ============================================================================= */
(function () {
  try {
    if (localStorage.getItem('roundo.site.moi') === '1') return;
  } catch (e) {}
  var ua = navigator.userAgent || '';
  if (navigator.webdriver || /bot|crawl|spider|slurp|preview|lighthouse|headless/i.test(ua)) return;

  // Sur roundo.fr, la vraie base ; partout ailleurs (essai sur le Mac), la dev.
  var enLigne = /(^|\.)roundo\.fr$/.test(location.hostname);
  var BASE = enLigne
    ? { url: 'https://joedxunxnrovbdnhdrwf.supabase.co', cle: 'sb_publishable_jP7Pt94KJ1q_fW2_iBlqOQ_XMDEwizZ' }
    : { url: 'https://nonoxmwquouvmqqhzoms.supabase.co', cle: 'sb_publishable_iYEZW2JJEl01Zeuj2ckQCw_dJyQ2g-H' };

  var appareil = /iPhone|iPad|iPod/.test(ua) ? 'iphone' : /Android/.test(ua) ? 'android' : 'ordinateur';
  var page = (location.pathname || '/').slice(0, 60);

  function provenance() {
    var utm = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase();
    if (/^(instagram|ig)$/.test(utm)) return ['instagram', null];
    if (/^(linkedin|li)$/.test(utm)) return ['linkedin', null];
    if (/^(facebook|fb)$/.test(utm)) return ['facebook', null];
    if (/^(x|twitter)$/.test(utm)) return ['x', null];
    if (utm) return ['autre_site', utm.replace(/[^a-z0-9.\-_]/g, '').slice(0, 80)];

    if (/Instagram/.test(ua)) return ['instagram', null];
    if (/LinkedInApp/.test(ua)) return ['linkedin', null];
    if (/FBAN|FBAV|FB_IAB/.test(ua)) return ['facebook', null];

    var hote = '';
    try { hote = new URL(document.referrer).hostname.toLowerCase(); } catch (e) {}
    if (!hote) return ['direct', null];
    if (hote === location.hostname || /(^|\.)roundo\.fr$/.test(hote)) return ['interne', null];
    hote = hote.replace(/^www\./, '');
    if (/(^|\.)instagram\.com$/.test(hote)) return ['instagram', null];
    if (/(^|\.)linkedin\.com$|^lnkd\.in$/.test(hote)) return ['linkedin', null];
    if (/(^|\.)facebook\.com$|^fb\.me$/.test(hote)) return ['facebook', null];
    if (/^(t\.co|x\.com|twitter\.com)$/.test(hote)) return ['x', null];
    if (/(^|\.)(google|bing|duckduckgo|qwant|ecosia|yahoo|yandex|startpage|search\.brave)\.[a-z.]+$/.test(hote) ||
        /^search\.brave\.com$/.test(hote)) return ['recherche', hote];
    return ['autre_site', hote];
  }
  var p = provenance();

  function noter(genre) {
    try {
      fetch(BASE.url + '/rest/v1/rpc/noter_visite', {
        method: 'POST',
        keepalive: true, // le clic vers un magasin quitte la page : l'envoi doit survivre
        headers: { 'Content-Type': 'application/json', apikey: BASE.cle, Authorization: 'Bearer ' + BASE.cle },
        body: JSON.stringify({
          genre_saisi: genre, page_saisie: page, source_saisie: p[0],
          domaine_saisi: p[1] || '', appareil_saisi: appareil
        })
      }).catch(function () {});
    } catch (e) {}
  }

  noter('page');

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    if (/apps\.apple\.com/.test(a.href)) noter('clic_app_store');
    else if (/play\.google\.com/.test(a.href)) noter('clic_google_play');
  }, true);
})();
