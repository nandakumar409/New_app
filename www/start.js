/* Startup. Loaded last. */
(async function init() {
  applyFont();
  drawNav();
  if (S.settings.pinHash) showLock();
  go('home');
  if (!S.settings.lang) {
    modal('<h3>மொழியை தேர்வு செய்யவும்<br>Choose language</h3>' +
      '<button class="btn big" onclick="pickLang(\'ta\')">தமிழ்</button><button class="btn big alt" onclick="pickLang(\'en\')">English</button>');
  }
  save(); // writes the upgraded data once, right after the untouched backup was kept
  try {
    const LN = plug().LocalNotifications;
    if (LN) { const p = await LN.checkPermissions(); if (p.display !== 'granted') await LN.requestPermissions(); }
  } catch (e) { /* permission prompt not available */ }
  scheduleAlerts();
})();
