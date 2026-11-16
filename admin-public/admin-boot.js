// Applies the saved light / dark choice before the page is drawn (no white flash).
(function () {
  try {
    var t = localStorage.getItem('gh-admin-theme');
    if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t);
  } catch (e) { /* storage blocked: follow the device setting */ }
})();
