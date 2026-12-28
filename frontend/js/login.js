import { api } from './api.js';

const form = document.querySelector('#auth-form');
const message = document.querySelector('#message');
const submit = document.querySelector('#submit');
const password = form.elements.password;
const passwordToggle = document.querySelector('#password-toggle');
let registering = false;

function setMode(register) {
  registering = register;
  document.querySelector('#name-field').hidden = !register;
  document.querySelector('#password-hint').hidden = !register;
  form.elements.name.disabled = !register;
  form.elements.name.required = register;
  password.minLength = register ? 10 : 0;
  password.autocomplete = register ? 'new-password' : 'current-password';
  password.placeholder = register ? 'Crie uma senha segura' : 'Digite sua senha';
  submit.innerHTML = register
    ? 'Criar minha conta <span aria-hidden="true">→</span>'
    : 'Entrar na minha conta <span aria-hidden="true">→</span>';
  document.querySelector('#auth-title').textContent = register ? 'Crie sua conta' : 'Acesse sua conta';
  document.querySelector('#auth-description').textContent = register
    ? 'Comece a organizar suas finanças em poucos passos.'
    : 'Entre para continuar acompanhando suas finanças.';
  message.textContent = '';
  password.type = 'password';
  passwordToggle.textContent = 'Mostrar';
  passwordToggle.setAttribute('aria-label', 'Mostrar senha');
  passwordToggle.setAttribute('aria-pressed', 'false');

  for (const [id, active] of [['#tab-login', !register], ['#tab-register', register]]) {
    const tab = document.querySelector(id);
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  }
}

document.querySelector('#tab-login').addEventListener('click', () => setMode(false));
document.querySelector('#tab-register').addEventListener('click', () => setMode(true));

passwordToggle.addEventListener('click', () => {
  const visible = password.type === 'password';
  password.type = visible ? 'text' : 'password';
  passwordToggle.textContent = visible ? 'Ocultar' : 'Mostrar';
  passwordToggle.setAttribute('aria-label', visible ? 'Ocultar senha' : 'Mostrar senha');
  passwordToggle.setAttribute('aria-pressed', String(visible));
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.textContent = '';
  if (!form.reportValidity()) return;

  submit.disabled = true;
  submit.setAttribute('aria-busy', 'true');
  submit.textContent = registering ? 'Criando conta…' : 'Entrando…';

  try {
    const data = Object.fromEntries(new FormData(form));
    await api(registering ? '/auth/register' : '/auth/login', 'POST', data);
    location.href = 'app.html';
  } catch (error) {
    message.textContent = error.message;
    submit.disabled = false;
    submit.removeAttribute('aria-busy');
    submit.innerHTML = registering
      ? 'Criar minha conta <span aria-hidden="true">→</span>'
      : 'Entrar na minha conta <span aria-hidden="true">→</span>';
  }
});
