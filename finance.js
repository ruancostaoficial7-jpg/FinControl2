import { Router } from 'express';
import { HttpError, parse, schemas } from '../validation.js';

// Repare: nenhuma consulta filtra por user_id. Quem garante que cada pessoa só
// vê e altera o que é dela é o RLS do banco (veja db/schema.sql).
// Todos os valores vão como parâmetros ($1, $2...), nunca concatenados no SQL.

const COLUMNS = `id, type, amount_cents AS "amountCents", category, description,
                 to_char(occurred_on, 'YYYY-MM-DD') AS date`;
const toJson = (row) => ({ ...row, amountCents: Number(row.amountCents) });
const values = (t) => [t.type, t.amountCents, t.category, t.description, t.date];

export function financeRoutes(db) {
  const router = Router();

  router.get('/transactions', async (req, res) => {
    const month = parse(schemas.month, req.query.month);
    const { rows } = await db.withUser(req.userId, (c) => c.query(
      `SELECT ${COLUMNS} FROM app.transactions
       WHERE occurred_on >= $1::date AND occurred_on < $1::date + interval '1 month'
       ORDER BY occurred_on DESC, created_at DESC`, [`${month}-01`]));
    res.json(rows.map(toJson));
  });

  router.post('/transactions', async (req, res) => {
    const data = parse(schemas.transaction, req.body);
    const { rows } = await db.withUser(req.userId, (c) => c.query(
      `INSERT INTO app.transactions (type, amount_cents, category, description, occurred_on)
       VALUES ($1, $2, $3, $4, $5) RETURNING ${COLUMNS}`, values(data)));
    res.status(201).json(toJson(rows[0]));
  });

  router.put('/transactions/:id', async (req, res) => {
    const id = parse(schemas.id, req.params.id);
    const data = parse(schemas.transaction, req.body);
    const { rows } = await db.withUser(req.userId, (c) => c.query(
      `UPDATE app.transactions
       SET type = $1, amount_cents = $2, category = $3, description = $4, occurred_on = $5
       WHERE id = $6 RETURNING ${COLUMNS}`, [...values(data), id]));
    // Lançamento de outra pessoa é invisível pelo RLS: responde 404
    if (!rows.length) throw new HttpError(404, 'Lançamento não encontrado');
    res.json(toJson(rows[0]));
  });

  router.delete('/transactions/:id', async (req, res) => {
    const id = parse(schemas.id, req.params.id);
    const { rowCount } = await db.withUser(req.userId, (c) =>
      c.query('DELETE FROM app.transactions WHERE id = $1', [id]));
    if (!rowCount) throw new HttpError(404, 'Lançamento não encontrado');
    res.json({ ok: true });
  });

  router.get('/summary', async (req, res) => {
    const month = parse(schemas.month, req.query.month);
    const start = `${month}-01`;
    const data = await db.withUser(req.userId, async (c) => {
      const months = await c.query(
        `SELECT to_char(m, 'YYYY-MM') AS month,
                COALESCE(SUM(t.amount_cents) FILTER (WHERE t.type = 'income'), 0) AS income,
                COALESCE(SUM(t.amount_cents) FILTER (WHERE t.type = 'expense'), 0) AS expense
         FROM generate_series($1::date - interval '5 months', $1::date, interval '1 month') AS m
         LEFT JOIN app.transactions t
           ON t.occurred_on >= m AND t.occurred_on < m + interval '1 month'
         GROUP BY m ORDER BY m`, [start]);
      const categories = await c.query(
        `SELECT category, SUM(amount_cents) AS total FROM app.transactions
         WHERE type = 'expense'
           AND occurred_on >= $1::date AND occurred_on < $1::date + interval '1 month'
         GROUP BY category ORDER BY total DESC`, [start]);
      return { months: months.rows, categories: categories.rows };
    });
    const months = data.months.map((r) => ({
      month: r.month, income: Number(r.income), expense: Number(r.expense),
    }));
    res.json({
      current: months.at(-1),
      months,
      categories: data.categories.map((r) => ({ category: r.category, total: Number(r.total) })),
    });
  });

  return router;
}
