import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readdirSync, statSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const databasePath = resolve(process.env.DB_PATH || './data/fincontrol.sqlite');
const backupDir = resolve(process.env.BACKUP_DIR || './backups');
const retentionDays = Number(process.env.BACKUP_RETENTION_DAYS || 14);

if (!Number.isInteger(retentionDays) || retentionDays < 1 || retentionDays > 365) {
  throw new Error('BACKUP_RETENTION_DAYS deve ser um inteiro entre 1 e 365.');
}
if (databasePath === backupDir || backupDir.startsWith(databasePath + '/')) {
  throw new Error('O diretório de backup não pode ficar dentro do arquivo do banco.');
}

mkdirSync(backupDir, { recursive: true });
const source = new DatabaseSync(databasePath);
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const target = join(backupDir, `fincontrol-${stamp}.sqlite`);
const sqlPath = target.replace(/'/g, "''");

try {
  // VACUUM INTO gera um snapshot consistente, incluindo transações confirmadas no WAL.
  source.exec(`VACUUM INTO '${sqlPath}'`);
} finally {
  source.close();
}

let check;
try {
  check = new DatabaseSync(target, { readOnly: true });
  const result = check.prepare('PRAGMA integrity_check').get();
  if (result.integrity_check !== 'ok') {
    throw new Error(`Falha na integridade do backup: ${result.integrity_check}`);
  }
} catch (error) {
  rmSync(target, { force: true });
  throw error;
} finally {
  check?.close();
}

const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
for (const name of readdirSync(backupDir)) {
  if (!/^fincontrol-.*\\.sqlite$/.test(name)) continue;
  const file = join(backupDir, name);
  try {
    if (statSync(file).mtimeMs < cutoff) rmSync(file, { force: true });
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

console.log(JSON.stringify({
  status: 'success',
  backup: target,
  bytes: statSync(target).size,
  integrity: 'ok',
  retentionDays
}));
