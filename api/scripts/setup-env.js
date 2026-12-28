// Gera o .env com senhas aleatórias (funciona em Windows, Mac e Linux)
import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const secret = () => randomBytes(32).toString('hex');
const root = new URL('../../', import.meta.url);
const example = await readFile(new URL('.env.example', root), 'utf8');
const env = example
  .replaceAll('troque-esta-senha', secret())
  .replaceAll('troque-esta-outra-senha', secret())
  .replaceAll('troque-por-um-segredo-aleatorio-longo', secret());

try {
  await writeFile(new URL('.env', root), env, { flag: 'wx' });
  console.log('.env criado.');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('O .env já existe, nada foi alterado.');
}
