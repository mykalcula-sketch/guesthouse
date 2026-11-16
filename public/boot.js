// Runs before the page is drawn: enables animations and applies the saved light/dark choice.
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  try {
    var saved = window.localStorage.getItem('gh-theme');
    if (saved === 'dark' || saved === 'light') root.setAttribute('data-theme', saved);
  } catch (_err) { /* storage blocked: follow the device setting */ }
})();
