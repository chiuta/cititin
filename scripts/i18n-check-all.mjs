// Rulează i18n-check pentru toate limbile din single/i18n/*.json (în afară de en = sursa) × ui, pages, posts-1, posts-2.
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const langs = readdirSync(join(ROOT, 'single/i18n')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).filter(l => l !== 'en').sort();
let bad = 0;
for (const l of langs) for (const p of ['ui', 'pages', 'posts-1', 'posts-2']) {
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts/i18n-check.mjs'), l, p], { cwd: ROOT, encoding: 'utf8' });
  if (r.status !== 0) { bad++; process.stdout.write(r.stdout + r.stderr); }
}
console.log(bad ? `✗ ${bad} verificări eșuate` : `✓ ${langs.length} limbi × 4 părți: ok`);
process.exit(bad ? 1 : 0);
