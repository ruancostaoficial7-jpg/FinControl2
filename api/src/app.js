import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { requireAuth } from './auth.js';
import { authRoutes } from './routes/auth.js';
import { financeRoutes } from './routes/finance.js';
import { meRoutes } from './routes/me.js';

export async function createApp(db, config) {
  const app = express();
  app.set('trust proxy', config.trustProxy);

  app.use(helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    hsts: config.cookieSecure,
  }));

  // Só para desenvolvimento sem Docker. Em produção o nginx serve o frontend.
  if (config.serveFrontend) {
    app.use(express.static(fileURLToPath(new URL('../../frontend', import.meta.url))));
  }

  const api = express.Router();
  api.use((req, res, next) => {
    const origin = req.get('origin');
    if (origin && !config.allowedOrigins.includes(origin)) {
      return res.status(403).json({ error: 'Origem não permitida' });
    }
    if (origin) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Access-Control-Allow-Credentials', 'true');
      res.vary('Origin');
    }
    if (req.method === 'OPTIONS') {
      res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.set('Access-Control-Allow-Headers', 'Content-Type');
      res.set('Access-Control-Max-Age', '600');
      return res.status(204).end();
    }
    res.set('Cache-Control', 'no-store');
    if (['GET', 'HEAD'].includes(req.method)) return next();
    // Segunda camada contra CSRF: origem conhecida e corpo declarado como JSON.
    if (!origin || !config.allowedOrigins.includes(origin)) {
      return res.status(403).json({ error: 'Origem não permitida' });
    }
    if (!req.get('content-type')?.startsWith('application/json')) {
      return res.status(415).json({ error: 'Envie application/json' });
    }
    next();
  });
  api.use(rateLimit({ windowMs: 60_000, limit: config.apiRateLimit }));
  api.use(express.json({ limit: '10kb' }));
  api.use(cookieParser());

  api.get('/health', (req, res) => res.json({ ok: true }));
  api.use('/auth', await authRoutes(db, config));
  api.use('/me', requireAuth(db, config), meRoutes(db, config));
  api.use(requireAuth(db, config), financeRoutes(db));
  api.use((req, res) => res.status(404).json({ error: 'Rota não encontrada' }));
  app.use('/api', api);

  app.use((req, res) => res.status(404).type('txt').send('Não encontrado'));

  // Erros: nunca devolve detalhes internos (SQL, stack trace) para o cliente.
  app.use((error, req, res, next) => {
    const status = error.status || 500;
    if (status >= 500) console.error(error);
    const message = status >= 500 ? 'Erro interno'
      : error.type ? 'Requisição inválida' : error.message;
    res.status(status).json({ error: message });
  });

  return app;
}
