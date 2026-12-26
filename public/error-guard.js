// Crash guard: shows the first uncaught error on the page instead of a
// blank screen. External file so the CSP can stay free of 'unsafe-inline'.
// Not crashes: the browser reports a ResizeObserver that needed one more
// layout pass (the page keeps working), and a cross-origin script hides its
// error as "Script error." with no details. Neither may cover the page.
// A listener, never window.onerror: the build runs the app before this file,
// and assigning onerror here replaced the handler Sentry had just installed.
var BENIGN = /^ResizeObserver loop|^Script error\.?$/;
window.addEventListener('error', function(e) {
  if (BENIGN.test(String(e.message))) { e.preventDefault(); return; }
  var el = document.getElementById('js-error');
  if (el) {
    el.style.display = 'block';
    el.textContent = 'JS-FEHLER / JS ERROR\n\n' + e.message + '\n\nFile: ' + e.filename + '\nLine: ' + e.lineno + ':' + e.colno + '\n\nStack:\n' + (e.error ? e.error.stack : 'kein Stack');
  }
});
window.addEventListener('unhandledrejection', function(e) {
  var el = document.getElementById('js-error');
  if (el) {
    el.style.display = 'block';
    el.textContent = (el.textContent || '') + '\n\nPromise Rejection:\n' + String(e.reason);
  }
});
