import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { createDb } from '../src/db.js';

const databaseUrl = process.env.TEST_DATABASE_URL;
const adminUrl = process.env.ADMIN_DATABASE_URL;

test('RLS mantém usuários e lançamentos isolados', { skip: !databaseUrl || !adminUrl }, async () => {
  const admin = new pg.Client({ connectionString: adminUrl });
  const db = createDb(databaseUrl);
  const ids = [randomUUID(), randomUUID()];
  const suffix = randomUUID();

  await admin.connect();
  try {
    await db.assertSafeRole();

    for (let i = 0; i < ids.length; i += 1) {
      await admin.query(
        'SELECT app.register_user($1, $2, $3)',
        [`Teste ${i}`, `rls-${suffix}-${i}@example.test`, 'hash-de-teste'],
      );
      const { rows } = await admin.query(
        'SELECT id FROM app.users WHERE email = $1',
        [`rls-${suffix}-${i}@example.test`],
      );
      ids[i] = rows[0].id;
    }

    const { rows: inserted } = await db.withUser(ids[0], (client) => client.query(
      `INSERT INTO app.transactions
       (type, amount_cents, category, description, occurred_on)
       VALUES ('expense', 1250, 'Teste', '', CURRENT_DATE)
       RETURNING id`,
    ));
    const transactionId = inserted[0].id;

    const ownRows = await db.withUser(ids[0], (client) =>
      client.query('SELECT id FROM app.transactions WHERE id = $1', [transactionId]));
    assert.equal(ownRows.rowCount, 1);

    const otherRows = await db.withUser(ids[1], (client) =>
      client.query('SELECT id FROM app.transactions WHERE id = $1', [transactionId]));
    assert.equal(otherRows.rowCount, 0);

    const foreignUpdate = await db.withUser(ids[1], (client) =>
      client.query("UPDATE app.transactions SET category = 'Alterado' WHERE id = $1", [transactionId]));
    assert.equal(foreignUpdate.rowCount, 0);

    await assert.rejects(
      db.withUser(ids[1], (client) => client.query(
        `INSERT INTO app.transactions
         (user_id, type, amount_cents, category, description, occurred_on)
         VALUES ($1, 'expense', 100, 'Teste', '', CURRENT_DATE)`,
        [ids[0]],
      )),
      /permission denied/i,
    );

    const visibleUsers = await db.withUser(ids[1], (client) =>
      client.query('SELECT id FROM app.users'));
    assert.deepEqual(visibleUsers.rows.map((row) => row.id), [ids[1]]);
  } finally {
    await admin.query('DELETE FROM app.users WHERE id = ANY($1::uuid[])', [ids]);
    await db.close();
    await admin.end();
  }
});
