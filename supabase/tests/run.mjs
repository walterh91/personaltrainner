// Corre las pruebas de permisos dentro de la base local:  npm run db:test
// El contenedor de "supabase test db" no ve los archivos de datos, así que se arman acá.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('.', import.meta.url));
const sql = readFileSync(dir + 'rls.test.sql', 'utf8').replace(/^\\ir (\S+)\s*$/gm, (_, file) =>
  readFileSync(dir + file, 'utf8'),
);

const run = spawnSync(
  'docker',
  ['exec', '-i', 'supabase_db_PersonalTrainner', 'psql', '-U', 'postgres', '-qtA', '-v', 'ON_ERROR_STOP=1'],
  { input: sql, encoding: 'utf8' },
);

const lines = (run.stdout ?? '').split(/\r?\n/);
const planned = Number(lines.find((l) => /^1\.\.\d+$/.test(l))?.slice(3));
const passed = lines.filter((l) => /^ok \d+/.test(l)).length;
const failed = run.status !== 0 || passed !== planned;

if (failed) {
  console.error(lines.filter((l) => /^(not ok|#)/.test(l)).join('\n'));
  console.error(run.stderr || run.error?.message || '');
}
console.log(`${passed} de ${planned || '?'} pruebas pasaron`);
process.exit(failed ? 1 : 0);
