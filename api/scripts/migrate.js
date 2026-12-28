// Cria o usuário restrito "app_user" e aplica o schema. Usa a conexão de ADMIN.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

export async function migrate(adminUrl, appPassword) {
  if (!adminUrl) throw new Error('Defina ADMIN_DATABASE_URL');
  if (!appPassword || appPassword.length < 12) {
    throw new Error('APP_DB_PASSWORD precisa ter pelo menos 12 caracteres');
  }
  const schemaPath = process.env.SCHEMA_PATH
    || fileURLToPath(new URL('../../db/schema.sql', import.meta.url));
  const client = new pg.Client({ connectionString: adminUrl });
  await client.connect();
  try {
    await client.query('BEGIN');
    const role = await client.query("SELECT 1 FROM pg_roles WHERE rolname = 'app_user'");
    // CREATE/ALTER ROLE não aceita parâmetros ($1), por isso o escape explícito
    const verb = role.rowCount ? 'ALTER' : 'CREATE';
    await client.query(`${verb} ROLE app_user LOGIN PASSWORD ${client.escapeLiteral(appPassword)}`);
    await client.query(await readFile(schemaPath, 'utf8'));
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await migrate(process.env.ADMIN_DATABASE_URL, process.env.APP_DB_PASSWORD);
  console.log('Banco atualizado.');
}
