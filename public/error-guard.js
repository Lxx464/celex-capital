// Crash guard: shows the first uncaught error on the page instead of a
// blank screen. External file so the CSP can stay free of 'unsafe-inline'.
window.onerror = function(msg, src, line, col, err) {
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
