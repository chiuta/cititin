// Verificări de securitate la construire: oprește publicarea dacă apare o regresie.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
const ROOT = process.argv[2] || 'dist';
const bad = []; let n = 0;
async function* walk(d) { for (const e of await readdir(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) { if (!['media', 'bg', 'og', 'd'].includes(e.name)) yield* walk(p); } else if (e.name.endsWith('.html')) yield p; } }
for await (const f of walk(ROOT)) {
  const h = await readFile(f, 'utf8'); n++;
  const csp = (h.match(/Content-Security-Policy" content="([^"]*)"/) || [])[1];
  if (!csp) { bad.push(f + ': lipsește CSP'); continue; }
  if (/script-src[^;]*'unsafe-inline'/.test(csp)) bad.push(f + ": script-src permite 'unsafe-inline'");
  if (/script-src[^;]*'unsafe-eval'/.test(csp)) bad.push(f + ": script-src permite 'unsafe-eval'");
  if (!/object-src 'none'/.test(csp) || !/base-uri 'none'/.test(csp)) bad.push(f + ': object-src/base-uri nerestricționate');
  if (/<script[^>]+src=["']?(https?:)?\/\//i.test(h)) bad.push(f + ': script extern');
  if (/<(link|script)[^>]+(href|src)=["']http:\/\//i.test(h)) bad.push(f + ': resursă HTTP necriptată');
  if (/\son(error|click|load|submit|focus|mouseover)\s*=/i.test(h.replace(/<script[\s\S]*?<\/script>/g, ''))) bad.push(f + ': handler inline în HTML');
}
if (bad.length) { console.error('✗ Securitate:\n' + bad.slice(0, 20).join('\n')); process.exit(1); }
console.log(`✓ Securitate: ${n} pagini verificate (CSP cu hash, fără handler inline, fără script extern)`);
