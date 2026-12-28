import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { checkPassword, endSession, hashPassword, requireAuth, startSession } from '../auth.js';
import { HttpError, parse, schemas } from '../validation.js';

export async function authRoutes(db, config) {
  const router = Router();
  const dummyHash = await hashPassword('senha-que-ninguem-usa');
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
      const result = db.query(
        'INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4) RETURNING id',
        [randomUUID(), name, email, await hashPassword(password)],
      );
      startSession(res, config, result.rows[0].id, 1);
    } catch (error) {
      if (String(error.code).startsWith('SQLITE_CONSTRAINT') || /UNIQUE constraint failed/.test(error.message)) {
        throw new HttpError(409, 'Não foi possível cadastrar com esse e-mail');
      }
      throw error;
    }
    res.status(201).json({ ok: true });
  });

  router.post('/login', limiter, async (req, res) => {
    const { email, password } = parse(schemas.login, req.body);
    const { rows } = db.query(
      'SELECT id, password_hash, token_version FROM users WHERE email = $1', [email],
    );
    const user = rows[0];
    const valid = await checkPassword(password, user?.password_hash ?? dummyHash);
    if (!user || !valid) throw new HttpError(401, 'E-mail ou senha incorretos');
    startSession(res, config, user.id, user.token_version);
    res.json({ ok: true });
  });

  router.post('/logout', requireAuth(db, config), async (req, res) => {
    db.query('UPDATE users SET token_version = token_version + 1 WHERE id = $1', [req.userId]);
    endSession(res, config);
    res.json({ ok: true });
  });

  return router;
}
