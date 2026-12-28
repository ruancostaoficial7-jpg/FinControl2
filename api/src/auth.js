import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { HttpError } from './validation.js';

const COOKIE_NAME = 'fincontrol_session';
const SESSION_SECONDS = 2 * 60 * 60;

function cookieOptions(config) {
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_SECONDS * 1000,
  };
}

export const hashPassword = (password) => bcrypt.hash(password, 12);
export const checkPassword = (password, hash) => bcrypt.compare(password, hash);

export function startSession(res, config, userId, tokenVersion) {
  const token = jwt.sign(
    { ver: Number(tokenVersion) },
    config.jwtSecret,
    { subject: String(userId), expiresIn: SESSION_SECONDS, issuer: 'fincontrol' },
  );
  res.cookie(COOKIE_NAME, token, cookieOptions(config));
}

export function endSession(res, config) {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions(config), maxAge: undefined });
}

export function requireAuth(db, config) {
  return async (req, res, next) => {
    try {
      const token = req.cookies?.[COOKIE_NAME];
      if (!token) throw new HttpError(401, 'Faça login para continuar');

      const payload = jwt.verify(token, config.jwtSecret, {
        issuer: 'fincontrol',
        algorithms: ['HS256'],
      });
      if (!payload || typeof payload !== 'object' || typeof payload.sub !== 'string'
          || !Number.isInteger(payload.ver)) {
        throw new HttpError(401, 'Sessão inválida');
      }

      const result = await db.withUser(payload.sub, (client) => client.query(
        'SELECT token_version FROM app.users WHERE id = $1',
        [payload.sub],
      ));
      if (!result.rows.length || Number(result.rows[0].token_version) !== payload.ver) {
        throw new HttpError(401, 'Sessão expirada');
      }

      req.userId = payload.sub;
      next();
    } catch (error) {
      if (error instanceof HttpError) return next(error);
      return next(new HttpError(401, 'Sessão inválida ou expirada'));
    }
  };
}
