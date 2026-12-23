// Läuft vor dem ersten Zeichnen, damit nichts in der falschen Farbe aufblitzt.
window.applyTheme = function (choice) {
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = choice === 'system' ? (dark ? 'dunkel' : 'hell') : choice;
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = { hell: '#f9f9f9', dunkel: '#222222', schwarz: '#000000' }[theme];
};
try {
  window.applyTheme(JSON.parse(localStorage.getItem('taschenrechner.einstellungen'))?.thema ?? 'system');
} catch {
  window.applyTheme('system');
}
