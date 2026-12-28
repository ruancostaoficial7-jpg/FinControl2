import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function createDb(filename = process.env.DB_PATH || './data/fincontrol.sqlite') {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true });
  const database = new DatabaseSync(filename);
  database.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');

  function query(sql, params = []) {
    const statementSql = sql.replace(/\$(\d+)/g, '?$1');
    const statement = database.prepare(statementSql);
    if (/^\s*(SELECT|PRAGMA|WITH)\b/i.test(statementSql) || /\bRETURNING\b/i.test(statementSql)) {
      const rows = statement.all(...params);
      return { rows, rowCount: rows.length };
    }
    const result = statement.run(...params);
    return { rows: [], rowCount: Number(result.changes), lastInsertRowid: result.lastInsertRowid };
  }

  return {
    query,
    exec: (sql) => database.exec(sql),
    // O isolamento é aplicado explicitamente nas consultas com user_id/id.
    // Não existe RLS no SQLite: cada rota precisa filtrar pelo usuário autenticado.
    withUser: async (_userId, work) => work({ query }),
    close: () => database.close(),
  };
}
