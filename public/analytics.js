// Page statistics (Umami Cloud, EU region), only after the visitor has agreed
// (§ 25 TDDDG: the script reads browser, screen size and language). Loaded
// only on the production host, so local builds, previews and tests send
// nothing. Skipped without consent, after "Decline" or the Settings switch
// ("umami.disabled", the flag Umami itself also honours) and on Do Not Track.
// The app calls window.cxStats.load() when consent is given mid-visit.
(function () {
  var host = location.hostname;
  var prod = host === 'celexstrategy.com' || host === 'www.celexstrategy.com';
  function granted() {
    try {
      return localStorage.getItem('celex_stats_consent_v1') === 'granted' && !localStorage.getItem('umami.disabled');
    } catch (e) { return false; }
  }
  function dnt() {
    var d = navigator.doNotTrack || window.doNotTrack;
    return d === '1' || d === 'yes';
  }
  function load() {
    if (!prod || dnt() || !granted() || document.getElementById('cx-umami')) return;
    var s = document.createElement('script');
    s.id = 'cx-umami';
    s.defer = true;
    s.src = 'https://cloud.umami.is/script.js';
    s.setAttribute('data-website-id', '308a608b-f579-4ecd-a8e7-89eee431fa92');
    s.setAttribute('data-domains', 'celexstrategy.com,www.celexstrategy.com');
    s.setAttribute('data-do-not-track', 'true');
    document.head.appendChild(s);
  }
  window.cxStats = { load: load };
  load();
})();
