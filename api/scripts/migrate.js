import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createDb } from '../src/db.js';
import { loadConfig } from '../src/config.js';

export async function migrate(databasePath = process.env.DB_PATH || './data/fincontrol.sqlite') {
  const db = createDb(databasePath);
  try {
    const schemaPath = fileURLToPath(new URL('../../db/schema.sql', import.meta.url));
    db.exec(await readFile(schemaPath, 'utf8'));
  } finally {
    await db.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const config = loadConfig();
  await migrate(config.databasePath);
  console.log('Banco SQLite atualizado.');
}
