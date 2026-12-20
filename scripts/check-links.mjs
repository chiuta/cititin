// Verifică linkurile externe din content/posts și content/pages (ro, Markdown).
// Usage: node scripts/check-links.mjs [--limit N]
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import dns from 'node:dns';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = ['facebook.com', 'fb.me', 'instagram.com', 'l.facebook.com', 'fb.com'];
const limIdx = process.argv.indexOf('--limit'); const LIMIT = limIdx > 0 ? +process.argv[limIdx + 1] : Infinity;
const urls = new Map();
for (const dir of ['content/posts', 'content/pages']) for (const f of readdirSync(join(ROOT, dir)).filter(f => f.endsWith('.md'))) {
  const t = readFileSync(join(ROOT, dir, f), 'utf8').replace(/^---[\s\S]*?\n---/, '').replace(/\[https?:\/\/[^\]]*\]/g, '[]');
  for (let u of t.match(/https?:\/\/[^\s)"'<>\]]+/g) || []) {
    u = u.replace(/[.,;:!?*_]+$/, '');
    const host = (() => { try { return new URL(u).hostname.toLowerCase(); } catch { return null; } })();
    if (!host || SKIP.some(s => host === s || host.endsWith('.' + s))) continue;
    if (!urls.has(u)) urls.set(u, new Set()); urls.get(u).add(`${dir}/${f}`);
  }
}
const list = [...urls.keys()].slice(0, LIMIT);
const res = { ok: [], unknown: [], dead: [] };
async function req(u, method) {
  const c = new AbortController(), to = setTimeout(() => c.abort(), 15000);
  try { return await fetch(u, { method, redirect: 'follow', signal: c.signal, headers: { 'user-agent': 'Mozilla/5.0 (orb.ro link checker)' } }); }
  finally { clearTimeout(to); }
}
async function check(u) {
  let status, err;
  for (const m of ['HEAD', 'GET']) {
    try { const r = await req(u, m); status = r.status; err = null; if (m === 'GET' || (status >= 200 && status < 400)) { r.body?.cancel?.().catch(() => {}); break; } r.body?.cancel?.().catch(() => {}); }
    catch (e) { err = e; status = undefined; }
  }
  const where = [...urls.get(u)].join(', ');
  if (status === undefined) {
    const code = err?.cause?.code || err?.name || 'ERR';
    (['ENOTFOUND', 'EAI_AGAIN'].includes(code) && code === 'ENOTFOUND' ? res.dead : res.unknown).push({ u, why: code, where });
  } else if (status >= 200 && status < 400) res.ok.push({ u, status });
  else if (status === 404 || status === 410) res.dead.push({ u, why: status, where });
  else res.unknown.push({ u, why: status, where });
}
let i = 0;
await Promise.all(Array.from({ length: 8 }, async () => { while (i < list.length) await check(list[i++]); }));
console.log(`Verificate: ${list.length} · ok: ${res.ok.length} · necunoscut: ${res.unknown.length} · moarte: ${res.dead.length}`);
if (res.unknown.length) { console.log('\n? Necunoscute (403/429/timeout/alte erori):'); for (const x of res.unknown) console.log(`  ${x.why}  ${x.u}  ← ${x.where}`); }
if (res.dead.length) { console.log('\n✗ Moarte (404/410/DNS):'); for (const x of res.dead) console.log(`  ${x.why}  ${x.u}  ← ${x.where}`); }
process.exit(res.dead.length ? 1 : 0);
