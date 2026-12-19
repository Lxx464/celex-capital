/* Celex boot: runs before the first paint (classic script right after
   #cx-boot, external so the CSP needs no 'unsafe-inline').
   1. Preloads the chunk of the visitor's language (lib/i18n.js), so it
      downloads alongside the app instead of after it.
   2. On the start page of a visitor without a saved portfolio, shows the
      static hero copy (scripts/boot-hero.mjs) in place of the logo splash.
   Language and layout follow the same rules as lib/settings.js (and
   lib/langPath.js: /en is always English) and
   SculptureHero.jsx; tests/boot-hero.spec.js checks they still agree.
   Reads localStorage only; writes nothing. */
(function () {
  var LANGS = ['de', 'en', 'zh'];
  var store = function (key) { try { return localStorage.getItem(key); } catch (e) { return null; } };

  // The English start page (lib/langPath.js) shows English whatever is saved.
  var path = location.pathname.replace(/\/+$/, '') || '/';
  function lang() {
    if (path === '/en') return 'en';
    var raw = store('app_settings_v2') || store('app_settings_v1');
    if (raw) {
      try {
        var saved = JSON.parse(raw).lang;
        if (saved === undefined) saved = 'en';
        return LANGS.indexOf(saved) >= 0 ? saved : 'de';
      } catch (e) {}
    }
    var tags = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language];
    for (var i = 0; i < tags.length; i++) {
      var base = String(tags[i] || '').toLowerCase().split('-')[0];
      if (LANGS.indexOf(base) >= 0) return base;
    }
    return 'en';
  }

  var l = lang();
  var meta = document.querySelector('meta[name="cx-lang-chunks"]');
  if (meta) {
    try {
      var href = JSON.parse(meta.content)[l];
      if (href) {
        var link = document.createElement('link');
        link.rel = 'modulepreload';
        link.href = href;
        document.head.appendChild(link);
      }
    } catch (e) {}
  }

  var boot = document.getElementById('cx-boot');
  if (!boot) return;
  var hasData = false;
  try { var h = JSON.parse(store('port_v2') || 'null'); hasData = !!(h && h.length); } catch (e) {}
  var tpl = boot.querySelector('template[data-boot-lang="' + l + '"]');
  // Reduced motion shows the still hero (legend in the intro): keep the splash.
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ((path !== '/' && path !== '/en') || hasData || still || !tpl) { boot.remove(); return; }

  var stage = boot.querySelector('[data-boot-copy]');
  stage.insertBefore(tpl.content.cloneNode(true), stage.firstChild);
  boot.hidden = false;
  document.documentElement.lang = l;
  document.documentElement.setAttribute('data-boot', 'hero');

  // SculptureHero: the scroller's size decides the layout and the stage height.
  var scroller = boot.querySelector('.app-shell__scroll');
  var w = scroller.clientWidth, ht = scroller.clientHeight || window.innerHeight;
  var section = boot.querySelector('.sculpture');
  section.className = 'sculpture sculpture--' + (w < 900 || ht > w * 1.15 ? 'stack' : 'side');
  section.style.setProperty('--stage-h', Math.round(ht) + 'px');

  // The splash stays on top until the three faces are in: text that first
  // paints in a fallback font would reflow when they swap in.
  var splash = document.getElementById('cx-apple-splash');
  if (!splash || !document.fonts || !document.fonts.load) return;
  Promise.all(['400 40px "Instrument Serif"', '400 13px "Instrument Sans"', '500 11px "Martian Mono"']
    .map(function (f) { return document.fonts.load(f); }))
    .then(function () {
      if (!splash.isConnected) return;
      splash.style.opacity = '0';
      setTimeout(function () { splash.remove(); }, 160);
    }, function () {});
})();
