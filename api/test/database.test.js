import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createDb } from '../src/db.js';

test('SQLite mantém usuários e lançamentos isolados nas consultas da aplicação', async () => {
  const db = createDb(':memory:');
  db.exec(readFileSync(new URL('../../db/schema.sql', import.meta.url), 'utf8'));
  const users = [randomUUID(), randomUUID()];
  try {
    for (const [index, id] of users.entries()) {
      db.query('INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)',
        [id, `Teste ${index}`, `user${index}@example.test`, 'hash']);
    }
    const transactionId = randomUUID();
    db.query(`INSERT INTO transactions
      (id, user_id, type, amount_cents, category, description, occurred_on)
      VALUES ($1, $2, 'expense', 1250, 'Teste', '', '2026-12-01')`,
    [transactionId, users[0]]);

    const own = db.query('SELECT id FROM transactions WHERE id = $1 AND user_id = $2',
      [transactionId, users[0]]);
    assert.equal(own.rowCount, 1);
    const foreign = db.query('SELECT id FROM transactions WHERE id = $1 AND user_id = $2',
      [transactionId, users[1]]);
    assert.equal(foreign.rowCount, 0);
    const update = db.query("UPDATE transactions SET category = 'Alterado' WHERE id = $1 AND user_id = $2",
      [transactionId, users[1]]);
    assert.equal(update.rowCount, 0);
    assert.throws(() => db.query(`INSERT INTO transactions
      (id, user_id, type, amount_cents, category, occurred_on)
      VALUES ($1, $2, 'expense', 100, 'Teste', '2026-12-01')`,
    [randomUUID(), 'usuario-inexistente']), /FOREIGN KEY constraint failed/);
  } finally {
    db.close();
  }
});
