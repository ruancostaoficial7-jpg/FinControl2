export function loadConfig(env = process.env) {
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32 || env.JWT_SECRET.startsWith('troque')) {
    throw new Error('JWT_SECRET precisa ser aleatório e ter pelo menos 32 caracteres');
  }
  const appOrigin = env.APP_ORIGIN || 'http://localhost:3000';
  const allowedOrigins = [...new Set([
    appOrigin,
    ...(env.APP_ORIGINS || '').split(',').map((value) => value.trim()).filter(Boolean),
  ])];
  return {
    port: Number(env.PORT || 3000),
    databasePath: env.DB_PATH || './data/fincontrol.sqlite',
    jwtSecret: env.JWT_SECRET,
    appOrigin,
    allowedOrigins,
    cookieSecure: env.COOKIE_SECURE !== 'false',
    trustProxy: Number(env.TRUST_PROXY || 0),
    serveFrontend: env.SERVE_FRONTEND === 'true',
    authRateLimit: Number(env.AUTH_RATE_LIMIT || 10),
    apiRateLimit: Number(env.API_RATE_LIMIT || 300),
  };
}
