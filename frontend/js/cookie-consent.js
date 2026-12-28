const CONSENT_KEY = 'fincontrol-cookie-consent-v1';

function renderCookieConsent() {
  if (localStorage.getItem(CONSENT_KEY)) return;

  const banner = document.createElement('section');
  banner.className = 'cookie-banner';
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-label', 'Preferências de cookies');
  banner.innerHTML = `
    <div class="cookie-copy">
      <strong>Privacidade e cookies</strong>
      <p>Usamos apenas o armazenamento necessário para manter sua sessão e lembrar esta escolha. Não usamos cookies de publicidade ou ferramentas de análise neste momento. Leia nossa <a href="privacy.html">Política de Privacidade</a> e os <a href="terms.html">Termos de Uso</a>.</p>
    </div>
    <div class="cookie-actions">
      <button type="button" data-cookie-choice="essential">Aceitar essenciais</button>
      <button type="button" class="primary" data-cookie-choice="all">Entendi</button>
    </div>`;

  banner.addEventListener('click', (event) => {
    const button = event.target.closest('[data-cookie-choice]');
    if (!button) return;
    localStorage.setItem(CONSENT_KEY, JSON.stringify({
      choice: button.dataset.cookieChoice,
      savedAt: new Date().toISOString()
    }));
    banner.remove();
  });
  document.body.append(banner);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', renderCookieConsent);
} else {
  renderCookieConsent();
}
