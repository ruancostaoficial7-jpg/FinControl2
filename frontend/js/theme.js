// Carregado no <head> para a página não "piscar" na cor errada
function applyTheme(theme) {
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
}
function savedTheme() {
  try { return localStorage.getItem('theme') || 'auto'; } catch { return 'auto'; }
}
applyTheme(savedTheme());
