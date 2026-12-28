import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { checkPassword, endSession, hashPassword, startSession } from '../auth.js';
import { HttpError, parse, schemas } from '../validation.js';

export function meRoutes(db, config) {
  const router = Router();
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, limit: config.authRateLimit,
    keyGenerator: (req) => req.userId,
    message: { error: 'Muitas tentativas. Aguarde 15 minutos.' },
  });

  async function confirmPassword(userId, password) {
    const { rows } = db.query('SELECT password_hash FROM users WHERE id = $1', [userId]);
    if (!rows[0] || !(await checkPassword(password, rows[0].password_hash))) {
      throw new HttpError(403, 'Senha atual incorreta');
    }
  }

  router.get('/', (req, res) => {
    const { rows } = db.query(
      'SELECT name, email, monthly_budget_cents AS budget FROM users WHERE id = $1', [req.userId],
    );
    const user = rows[0];
    if (!user) throw new HttpError(404, 'Conta não encontrada');
    res.json({ name: user.name, email: user.email, monthlyBudgetCents: Number(user.budget) });
  });

  router.patch('/', (req, res) => {
    const { name, monthlyBudgetCents } = parse(schemas.profile, req.body);
    db.query('UPDATE users SET name = $1, monthly_budget_cents = $2 WHERE id = $3',
      [name, monthlyBudgetCents, req.userId]);
    res.json({ ok: true });
  });

  router.put('/password', limiter, async (req, res) => {
    const { currentPassword, newPassword } = parse(schemas.password, req.body);
    await confirmPassword(req.userId, currentPassword);
    const { rows } = db.query(
      `UPDATE users SET password_hash = $1, token_version = token_version + 1
       WHERE id = $2 RETURNING token_version`,
      [await hashPassword(newPassword), req.userId],
    );
    startSession(res, config, req.userId, rows[0].token_version);
    res.json({ ok: true });
  });

  router.delete('/', limiter, async (req, res) => {
    const { password } = parse(schemas.deleteAccount, req.body);
    await confirmPassword(req.userId, password);
    db.query('DELETE FROM users WHERE id = $1', [req.userId]);
    endSession(res, config);
    res.json({ ok: true });
  });

  return router;
}
