// Cookieless page statistics (Umami Cloud, EU region). Loaded only on the
// production host, so local builds, previews and tests send nothing. Skipped
// when the visitor switched statistics off in Settings ("umami.disabled", the
// flag Umami itself also honours) or the browser sends Do Not Track.
(function () {
  var host = location.hostname;
  if (host !== 'celexstrategy.com' && host !== 'www.celexstrategy.com') return;
  try { if (localStorage.getItem('umami.disabled')) return; } catch (e) { /* storage blocked: still respect DNT below */ }
  var s = document.createElement('script');
  s.defer = true;
  s.src = 'https://cloud.umami.is/script.js';
  s.setAttribute('data-website-id', '308a608b-f579-4ecd-a8e7-89eee431fa92');
  s.setAttribute('data-domains', 'celexstrategy.com,www.celexstrategy.com');
  s.setAttribute('data-do-not-track', 'true');
  document.head.appendChild(s);
})();
