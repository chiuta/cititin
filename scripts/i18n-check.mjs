// Verifică o traducere: node scripts/i18n-check.mjs <lang> <ui|pages|posts-1|posts-2>
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const [lang, part] = process.argv.slice(2);
const errs = [];
const front = t => { const m = t.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/); return m ? { fm: m[1], body: m[2] } : null; };
const sig = s => ({
  img: (s.match(/!\[/g) || []).length, link: (s.match(/\]\(/g) || []).length,
  media: [...new Set(s.match(/\/media\/[A-Za-z0-9._\/-]+/g) || [])].sort().join('|'),
  urls: [...new Set((s.match(/https?:\/\/[^\s)"<>\]]+/g) || []).map(u => u.replace(/^https:\/\/web\.archive\.org\/web\/\d+\//, '').replace(/^https?:\/\/(www\.)?/, '').replace(/[\/:80]+$/, '').replace(/:80\//, '/')))].sort().join('|'),
  tok: (s.match(/\[\[[^\]]+\]\]/g) || []).join('|'), html: (s.match(/<[a-z][^>]*>/gi) || []).length
});
const cmp = (a, b, what) => { for (const k of Object.keys(a)) if (a[k] !== b[k]) errs.push(`${what}: ${k} diferă (ro=${String(a[k]).slice(0, 80)} · ${lang}=${String(b[k]).slice(0, 80)})`); };
if (part === 'ui') {
  const en = JSON.parse(await readFile(join(ROOT, 'single/i18n/en.json'), 'utf8'));
  const f = join(ROOT, `single/i18n/${lang}.json`);
  if (!existsSync(f)) errs.push('lipsește ' + f); else {
    let x; try { x = JSON.parse(await readFile(f, 'utf8')); } catch (e) { errs.push('JSON invalid: ' + e.message); }
    if (x) for (const sec of Object.keys(en)) {
      if (typeof en[sec] === 'string') { if (!x[sec] || typeof x[sec] !== 'string') errs.push(`secțiune ${sec} lipsă`); continue; }
      for (const k of Object.keys(en[sec])) {
        const v = x[sec]?.[k];
        if (v == null || String(v).trim() === '') { errs.push(`${sec}["${k.slice(0, 40)}"] lipsă`); continue; }
        const ph = s => (String(s).match(/\{\d+\}/g) || []).sort().join();
        if (ph(en[sec][k]) !== ph(v)) errs.push(`${sec}["${k.slice(0, 40)}"] substituenți diferiți: ${ph(en[sec][k])} vs ${ph(v)}`);
      }
      for (const k of Object.keys(x[sec] || {})) if (!(k in en[sec]) && !(sec === "stub" && k === "names")) errs.push(`${sec}: cheie în plus "${k.slice(0, 40)}"`);
    }
  }
} else {
  const kind = part === 'pages' ? 'pages' : 'posts';
  let files;
  if (kind === 'pages') files = (await (await import('node:fs/promises')).readdir(join(ROOT, 'content/pages'))).filter(f => f.endsWith('.md'));
  else if (existsSync(join(ROOT, `tmp-i18n/${part}.txt`))) files = (await readFile(join(ROOT, `tmp-i18n/${part}.txt`), 'utf8')).split('\n').filter(Boolean);
  else { // tmp-i18n/ nu e în depozit: împarte articolele în două jumătăți, sortate
    const all = (await (await import('node:fs/promises')).readdir(join(ROOT, 'content/posts'))).filter(f => f.endsWith('.md') && f !== 'model-articol.md').sort();
    const h = Math.ceil(all.length / 2); files = part === 'posts-1' ? all.slice(0, h) : all.slice(h);
  }
  for (const f of files) {
    const o = join(ROOT, 'content', kind, f), t = join(ROOT, 'content/i18n', lang, kind, f);
    if (!existsSync(t)) { errs.push('lipsește ' + f); continue; }
    const a = front(await readFile(o, 'utf8')), b = front(await readFile(t, 'utf8'));
    if (!b) { errs.push(f + ': front matter invalid'); continue; }
    if (!/^title:/m.test(b.fm)) errs.push(f + ': lipsește title');
    if (!/^summary:/m.test(b.fm)) errs.push(f + ': lipsește summary');
    if (a.body.trim() && !b.body.trim()) errs.push(f + ': corp gol');
    cmp(sig(a.body), sig(b.body), f);
  }
}
if (errs.length) { console.log(`✗ ${lang} ${part}: ${errs.length} probleme`); console.log(errs.slice(0, 40).join('\n')); process.exit(1); }
console.log(`✓ ${lang} ${part}: ok`);
