import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createDb } from './db.js';

const config = loadConfig();
const db = createDb(config.databaseUrl);
await db.assertSafeRole();
const app = await createApp(db, config);
const server = app.listen(config.port, () => console.log(`API em http://localhost:${config.port}`));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => db.close()));
}
