import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { checkPassword, endSession, hashPassword, startSession } from '../auth.js';
import { HttpError, parse, schemas } from '../validation.js';

export function meRoutes(db, config) {
  const router = Router();
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.authRateLimit,
    keyGenerator: (req) => req.userId,
    message: { error: 'Muitas tentativas. Aguarde 15 minutos.' },
  });

  async function confirmPassword(client, userId, password) {
    const { rows } = await client.query('SELECT password_hash FROM app.users WHERE id = $1', [userId]);
    if (!(await checkPassword(password, rows[0].password_hash))) {
      throw new HttpError(403, 'Senha atual incorreta');
    }
  }

  router.get('/', async (req, res) => {
    const { rows } = await db.withUser(req.userId, (c) => c.query(
      'SELECT name, email, monthly_budget_cents AS budget FROM app.users WHERE id = $1', [req.userId]));
    const user = rows[0];
    res.json({ name: user.name, email: user.email, monthlyBudgetCents: Number(user.budget) });
  });

  router.patch('/', async (req, res) => {
    const { name, monthlyBudgetCents } = parse(schemas.profile, req.body);
    await db.withUser(req.userId, (c) => c.query(
      'UPDATE app.users SET name = $1, monthly_budget_cents = $2 WHERE id = $3',
      [name, monthlyBudgetCents, req.userId]));
    res.json({ ok: true });
  });

  router.put('/password', limiter, async (req, res) => {
    const { currentPassword, newPassword } = parse(schemas.password, req.body);
    const version = await db.withUser(req.userId, async (c) => {
      await confirmPassword(c, req.userId, currentPassword);
      const { rows } = await c.query(
        `UPDATE app.users SET password_hash = $1, token_version = token_version + 1
         WHERE id = $2 RETURNING token_version`,
        [await hashPassword(newPassword), req.userId]);
      return rows[0].token_version;
    });
    startSession(res, config, req.userId, version); // as outras sessões caem
    res.json({ ok: true });
  });

  router.delete('/', limiter, async (req, res) => {
    const { password } = parse(schemas.deleteAccount, req.body);
    await db.withUser(req.userId, async (c) => {
      await confirmPassword(c, req.userId, password);
      await c.query('DELETE FROM app.users WHERE id = $1', [req.userId]);
    });
    endSession(res, config);
    res.json({ ok: true });
  });

  return router;
}
