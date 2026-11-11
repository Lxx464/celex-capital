// Crash guard: shows the first uncaught error on the page instead of a
// blank screen. External file so the CSP can stay free of 'unsafe-inline'.
// Not crashes: the browser reports a ResizeObserver that needed one more
// layout pass (the page keeps working), and a cross-origin script hides its
// error as "Script error." with no details. Neither may cover the page.
var BENIGN = /^ResizeObserver loop|^Script error\.?$/;
window.onerror = function(msg, src, line, col, err) {
  if (BENIGN.test(String(msg))) return true;
  var el = document.getElementById('js-error');
  if (el) {
    el.style.display = 'block';
    el.textContent = 'JS-FEHLER / JS ERROR\n\n' + msg + '\n\nFile: ' + src + '\nLine: ' + line + ':' + col + '\n\nStack:\n' + (err ? err.stack : 'kein Stack');
  }
};
window.addEventListener('unhandledrejection', function(e) {
  var el = document.getElementById('js-error');
  if (el) {
    el.style.display = 'block';
    el.textContent = (el.textContent || '') + '\n\nPromise Rejection:\n' + String(e.reason);
  }
});
