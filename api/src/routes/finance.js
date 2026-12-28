import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { HttpError, parse, schemas } from '../validation.js';

const COLUMNS = 'id, type, amount_cents AS "amountCents", category, description, occurred_on AS date';
const toJson = (row) => ({ ...row, amountCents: Number(row.amountCents) });
const values = (t) => [t.type, t.amountCents, t.category, t.description, t.date];

function previousMonths(month, count = 6) {
  const [year, monthNumber] = month.split('-').map(Number);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, monthNumber - 1 - (count - 1 - index), 1));
    return date.toISOString().slice(0, 7);
  });
}

export function financeRoutes(db) {
  const router = Router();

  router.get('/transactions', (req, res) => {
    const month = parse(schemas.month, req.query.month);
    const { rows } = db.query(
      `SELECT ${COLUMNS} FROM transactions
       WHERE user_id = $1 AND occurred_on >= $2 AND occurred_on < date($2, '+1 month')
       ORDER BY occurred_on DESC, created_at DESC`, [req.userId, `${month}-01`],
    );
    res.json(rows.map(toJson));
  });

  router.post('/transactions', (req, res) => {
    const data = parse(schemas.transaction, req.body);
    const { rows } = db.query(
      `INSERT INTO transactions (id, user_id, type, amount_cents, category, description, occurred_on)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ${COLUMNS}`,
      [randomUUID(), req.userId, ...values(data)],
    );
    res.status(201).json(toJson(rows[0]));
  });

  router.put('/transactions/:id', (req, res) => {
    const id = parse(schemas.id, req.params.id);
    const data = parse(schemas.transaction, req.body);
    const { rows } = db.query(
      `UPDATE transactions SET type = $1, amount_cents = $2, category = $3,
       description = $4, occurred_on = $5 WHERE id = $6 AND user_id = $7
       RETURNING ${COLUMNS}`, [...values(data), id, req.userId],
    );
    if (!rows.length) throw new HttpError(404, 'Lançamento não encontrado');
    res.json(toJson(rows[0]));
  });

  router.delete('/transactions/:id', (req, res) => {
    const id = parse(schemas.id, req.params.id);
    const { rowCount } = db.query(
      'DELETE FROM transactions WHERE id = $1 AND user_id = $2', [id, req.userId],
    );
    if (!rowCount) throw new HttpError(404, 'Lançamento não encontrado');
    res.json({ ok: true });
  });

  router.get('/summary', (req, res) => {
    const month = parse(schemas.month, req.query.month);
    const months = previousMonths(month);
    const { rows } = db.query(
      `SELECT substr(occurred_on, 1, 7) AS month,
       SUM(CASE WHEN type = 'income' THEN amount_cents ELSE 0 END) AS income,
       SUM(CASE WHEN type = 'expense' THEN amount_cents ELSE 0 END) AS expense
       FROM transactions WHERE user_id = $1 AND occurred_on >= $2 AND occurred_on < date($3, '+1 month')
       GROUP BY substr(occurred_on, 1, 7)`,
      [req.userId, `${months[0]}-01`, `${month}-01`],
    );
    const byMonth = new Map(rows.map((row) => [row.month, row]));
    const normalized = months.map((key) => {
      const row = byMonth.get(key);
      return { month: key, income: Number(row?.income || 0), expense: Number(row?.expense || 0) };
    });
    const categories = db.query(
      `SELECT category, SUM(amount_cents) AS total FROM transactions
       WHERE user_id = $1 AND type = 'expense' AND occurred_on >= $2 AND occurred_on < date($3, '+1 month')
       GROUP BY category ORDER BY total DESC`,
      [req.userId, `${month}-01`, `${month}-01`],
    );
    res.json({
      current: normalized.at(-1), months: normalized,
      categories: categories.rows.map((row) => ({ category: row.category, total: Number(row.total) })),
    });
  });

  return router;
}
