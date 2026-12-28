import test from 'node:test';
import assert from 'node:assert/strict';
import { HttpError, parse, schemas } from '../src/validation.js';

test('normaliza o e-mail no login', () => {
  const result = parse(schemas.login, { email: '  TESTE@EXEMPLO.COM ', password: 'senha' });
  assert.equal(result.email, 'teste@exemplo.com');
});

test('recusa senha curta no cadastro', () => {
  assert.throws(
    () => parse(schemas.register, {
      name: 'Pessoa', email: 'pessoa@example.com', password: 'curta',
    }),
    (error) => error instanceof HttpError && error.status === 400,
  );
});

test('recusa campos extras que poderiam tentar definir o dono do lançamento', () => {
  assert.throws(
    () => parse(schemas.transaction, {
      type: 'income', amountCents: 1000, category: 'Salário',
      description: '', date: '2026-12-01', user_id: 'outro-usuario',
    }),
    (error) => error instanceof HttpError && error.status === 400,
  );
});

test('aceita lançamento válido e aplica descrição padrão', () => {
  const result = parse(schemas.transaction, {
    type: 'expense', amountCents: 2599, category: 'Transporte', date: '2026-12-01',
  });
  assert.equal(result.amountCents, 2599);
  assert.equal(result.description, '');
});

test('recusa mês fora do formato esperado', () => {
  assert.throws(
    () => parse(schemas.month, '2026-13'),
    (error) => error instanceof HttpError && error.status === 400,
  );
});
