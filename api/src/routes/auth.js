import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { checkPassword, endSession, hashPassword, requireAuth, startSession } from '../auth.js';
import { HttpError, parse, schemas } from '../validation.js';

export async function authRoutes(db, config) {
  const router = Router();
  // Hash falso: o login demora o mesmo tanto com e-mail existente ou não
  const dummyHash = await hashPassword('senha-que-ninguem-usa');

  // Freia ataques de força bruta
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.authRateLimit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Muitas tentativas. Aguarde 15 minutos.' },
  });

  router.post('/register', limiter, async (req, res) => {
    const { name, email, password } = parse(schemas.register, req.body);
    try {
      const { rows } = await db.query('SELECT app.register_user($1, $2, $3) AS id',
        [name, email, await hashPassword(password)]);
      startSession(res, config, rows[0].id, 1);
    } catch (error) {
      if (error.code === '23505') throw new HttpError(409, 'Não foi possível cadastrar com esse e-mail');
      throw error;
    }
    res.status(201).json({ ok: true });
  });

  router.post('/login', limiter, async (req, res) => {
    const { email, password } = parse(schemas.login, req.body);
    const { rows } = await db.query('SELECT * FROM app.find_login($1)', [email]);
    const user = rows[0];
    const valid = await checkPassword(password, user?.password_hash ?? dummyHash);
    if (!user || !valid) throw new HttpError(401, 'E-mail ou senha incorretos');
    startSession(res, config, user.id, user.token_version);
    res.json({ ok: true });
  });

  // Sair invalida o token no servidor (em todos os aparelhos)
  router.post('/logout', requireAuth(db, config), async (req, res) => {
    await db.withUser(req.userId, (c) =>
      c.query('UPDATE app.users SET token_version = token_version + 1 WHERE id = $1', [req.userId]));
    endSession(res, config);
    res.json({ ok: true });
  });

  return router;
}
