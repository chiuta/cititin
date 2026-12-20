// Eșuează dacă HTML-ul generat pentru alte limbi conține texte de interfață românești.
// Usage: node scripts/check-no-ro-leak.mjs [dist]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const dist = process.argv[2] || 'dist';
const STR = ['se deschide într-o filă nouă', 'Redă videoclipul YouTube'];
const walk = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
let bad = 0, n = 0;
for (const lang of readdirSync(dist)) {
  const d = join(dist, lang);
  if (lang === 'ro' || !statSync(d).isDirectory() || !/^[a-z]{2,3}$/.test(lang)) continue;
  for (const f of walk(d).filter(f => f.endsWith('.html'))) {
    n++;
    // scoate blobii JSON din dicționar (script type=application/json și <script> cu date)
    const t = readFileSync(f, 'utf8').replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
    for (const s of STR) if (t.includes(s)) { bad++; console.log(`✗ ${f}: "${s}"`); }
  }
}
console.log(bad ? `✗ ${bad} scurgeri românești` : `✓ ${n} pagini verificate, fără scurgeri românești`);
process.exit(bad ? 1 : 0);
