import { api } from './api.js';

const form = document.querySelector('#auth-form');
const message = document.querySelector('#message');
const submit = document.querySelector('#submit');
let registering = false;

function setMode(register) {
  registering = register;
  document.querySelector('#name-field').hidden = !register;
  document.querySelector('#password-hint').hidden = !register;
  form.elements.name.disabled = !register;
  form.elements.name.required = register;
  form.elements.password.minLength = register ? 10 : 0;
  form.elements.password.autocomplete = register ? 'new-password' : 'current-password';
  submit.textContent = register ? 'Criar conta' : 'Entrar';
  message.textContent = '';
  for (const [id, active] of [['#tab-login', !register], ['#tab-register', register]]) {
    const tab = document.querySelector(id);
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-pressed', active);
  }
}

document.querySelector('#tab-login').addEventListener('click', () => setMode(false));
document.querySelector('#tab-register').addEventListener('click', () => setMode(true));

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  submit.disabled = true;
  message.textContent = '';
  try {
    const data = Object.fromEntries(new FormData(form));
    await api(registering ? '/auth/register' : '/auth/login', 'POST', data);
    location.href = 'app.html';
  } catch (error) {
    message.textContent = error.message;
    submit.disabled = false;
  }
});
