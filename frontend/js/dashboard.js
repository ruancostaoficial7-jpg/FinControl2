import { api } from './api.js';
import { drawCharts, money } from './charts.js';

const $ = (selector) => document.querySelector(selector);
const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

let month = today.slice(0, 7);
let user;
let summary;
let editingId = null;

const transactionForm = $('#transaction-form');
const profileForm = $('#profile-form');

function notify(text) {
  $('#message').textContent = text;
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => { $('#message').textContent = ''; }, 5000);
}

// Executa uma ação e trata erros num lugar só
async function run(action) {
  try {
    await action();
  } catch (error) {
    if (error.status === 401) location.href = 'index.html';
    else notify(error.message);
  }
}

// SEGURANÇA: dados do usuário entram com textContent, nunca innerHTML (evita XSS)
function cell(row, text, className) {
  const td = row.insertCell();
  td.textContent = text;
  if (className) td.className = className;
  return td;
}

function button(label, onClick) {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = label;
  el.addEventListener('click', onClick);
  return el;
}

function renderRows(transactions) {
  $('#rows').replaceChildren();
  $('#empty').hidden = transactions.length > 0;
  for (const t of transactions) {
    const row = $('#rows').insertRow();
    cell(row, t.date.split('-').reverse().join('/'));
    cell(row, t.category);
    cell(row, t.description);
    cell(row, `${t.type === 'income' ? '+' : '−'} ${money(t.amountCents)}`, `num ${t.type}`);
    cell(row, '', 'no-print').append(
      button('Editar', () => startEdit(t)),
      button('Apagar', () => run(async () => {
        if (!confirm('Apagar este lançamento?')) return;
        await api(`/transactions/${t.id}`, 'DELETE');
        resetForm();
        await refresh();
      })),
    );
  }
}

function renderSummary() {
  const { income, expense } = summary.current;
  const budget = user.monthlyBudgetCents;
  $('#income').textContent = money(income);
  $('#expense').textContent = money(expense);
  $('#balance').textContent = money(income - expense);
  $('#budget').textContent = budget ? money(budget) : 'Não definido';
  const used = budget ? Math.round((expense / budget) * 100) : 0;
  $('#budget-bar').hidden = !budget;
  $('#budget-bar').value = Math.min(used, 100);
  $('#budget-bar').classList.toggle('over', used > 100);
  $('#budget-note').textContent = !budget ? 'Defina em Ajustes'
    : used > 100 ? `⚠ Passou ${money(expense - budget)}` : `${used}% usado`;
  $('#no-categories').hidden = summary.categories.length > 0;
  $('#chart-categories').parentElement.hidden = summary.categories.length === 0;
  drawCharts(summary);
}

async function refresh() {
  const wanted = month;
  const [transactions, data] = await Promise.all([
    api(`/transactions?month=${wanted}`),
    api(`/summary?month=${wanted}`),
  ]);
  if (wanted !== month) return; // o usuário já mudou de mês
  summary = data;
  const label = new Date(`${month}-15`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  $('#month-label').textContent = label;
  renderRows(transactions);
  renderSummary();
}

function changeMonth(delta) {
  const [year, m] = month.split('-').map(Number);
  const date = new Date(year, m - 1 + delta, 1);
  if (date.getFullYear() < 2000 || date.getFullYear() > 2099) return;
  month = `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
  resetForm();
  run(refresh);
}

function startEdit(t) {
  editingId = t.id;
  const f = transactionForm.elements;
  f.type.value = t.type;
  f.amount.value = (t.amountCents / 100).toFixed(2);
  f.category.value = t.category;
  f.date.value = t.date;
  f.description.value = t.description;
  $('#form-title').textContent = 'Editar lançamento';
  $('#save').textContent = 'Salvar';
  $('#cancel').hidden = false;
  transactionForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function resetForm() {
  editingId = null;
  transactionForm.reset();
  transactionForm.elements.date.value = today.startsWith(month) ? today : `${month}-01`;
  $('#form-title').textContent = 'Novo lançamento';
  $('#save').textContent = 'Adicionar';
  $('#cancel').hidden = true;
}

function onSubmit(selector, action) {
  $(selector).addEventListener('submit', (event) => {
    event.preventDefault();
    const submit = event.target.querySelector('button:not([type="button"])');
    submit.disabled = true;
    run(() => action(event.target, Object.fromEntries(new FormData(event.target))))
      .finally(() => { submit.disabled = false; });
  });
}

onSubmit('#transaction-form', async (form, data) => {
  const body = {
    type: data.type,
    amountCents: Math.round(Number(data.amount) * 100),
    category: data.category,
    description: data.description,
    date: data.date,
  };
  if (editingId) await api(`/transactions/${editingId}`, 'PUT', body);
  else await api('/transactions', 'POST', body);
  month = data.date.slice(0, 7);
  resetForm();
  await refresh();
  notify('Lançamento salvo');
});

onSubmit('#profile-form', async (form, data) => {
  const body = { name: data.name, monthlyBudgetCents: Math.round(Number(data.budget) * 100) };
  await api('/me', 'PATCH', body);
  Object.assign(user, body);
  notify('Ajustes salvos');
});

onSubmit('#password-form', async (form, data) => {
  await api('/me/password', 'PUT', data);
  form.reset();
  notify('Senha alterada. Os outros aparelhos foram desconectados.');
});

onSubmit('#delete-form', async (form, data) => {
  if (!confirm('Excluir a conta e todos os dados?')) return;
  await api('/me', 'DELETE', data);
  location.href = 'index.html';
});

function showView() {
  const settings = location.hash === '#ajustes';
  $('#view-painel').hidden = settings;
  $('#view-ajustes').hidden = !settings;
  $('#nav-painel').classList.toggle('active', !settings);
  $('#nav-ajustes').classList.toggle('active', settings);
  if (!settings && summary) renderSummary();
}

$('#prev').addEventListener('click', () => changeMonth(-1));
$('#next').addEventListener('click', () => changeMonth(1));
$('#cancel').addEventListener('click', resetForm);
$('#print').addEventListener('click', () => print());
$('#logout').addEventListener('click', () => run(async () => {
  await api('/auth/logout', 'POST');
  location.href = 'index.html';
}));

$('#theme').value = savedTheme();
$('#theme').addEventListener('change', (event) => {
  try { localStorage.setItem('theme', event.target.value); } catch { /* sem armazenamento */ }
  applyTheme(event.target.value);
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => summary && renderSummary());
addEventListener('hashchange', showView);
// PDF sempre em cores claras, mesmo quem usa o tema escuro
addEventListener('beforeprint', () => { applyTheme('light'); if (summary) renderSummary(); });
addEventListener('afterprint', () => { applyTheme(savedTheme()); if (summary) renderSummary(); });

run(async () => {
  user = await api('/me');
  profileForm.elements.name.value = user.name;
  profileForm.elements.budget.value = (user.monthlyBudgetCents / 100).toFixed(2);
  $('#account-email').textContent = user.email;
  showView();
  resetForm();
  await refresh();
});
