// Generează index.html: tot conținutul (text, pagini, teme, QR) într-un singur fișier HTML.
// Imaginile rămân EXTERNE, la rezoluție maximă (originalele de pe WordPress), cu copii de rezervă în repo.
// Folosire: node scripts/build-single.mjs [fișier-ieșire]
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFront, md, slugify } from '../lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.argv[2] || join(ROOT, 'index.html');
const site = JSON.parse(await readFile(join(ROOT, 'site.config.json'), 'utf8'));
const IM = JSON.parse(await readFile(join(ROOT, 'content/media-map.json'), 'utf8'));
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const repoPath = site.repo.replace('https://github.com/', '');

async function load(dir) {
  const out = [];
  for (const f of (await readdir(join(ROOT, dir))).filter(f => f.endsWith('.md'))) {
    const { meta, body } = parseFront(await readFile(join(ROOT, dir, f), 'utf8'));
    out.push({ meta, body, slug: meta.slug || f.replace(/\.md$/, '') });
  }
  return out;
}
const now = new Date();
const posts = (await load('content/posts')).filter(p => !p.meta.draft && new Date(p.meta.date || now) <= now)
  .map(({ meta, body, slug }) => ({
    s: slug, t: meta.title || slug, d: meta.date || now.toISOString().slice(0, 10), g: meta.tags || [],
    u: meta.summary || '', c: meta.cover || '', h: md(body), m: Math.max(1, Math.round(body.split(/\s+/).length / 200)),
    x: norm([meta.title, meta.summary, (meta.tags || []).join(' '), body.replace(/[#*>`\[\]()!_]/g, ' ')].join(' ')).replace(/\s+/g, ' ').slice(0, 9000),
    src: meta.source || ''
  })).sort((a, b) => new Date(b.d) - new Date(a.d));
const pages = (await load('content/pages')).map(({ meta, body, slug }) => ({ s: slug, t: meta.title || slug, h: md(body) }));

const used = new Set(); // păstrează în hartă doar imaginile folosite
for (const p of [...posts, ...pages]) for (const m of (p.h + ' ' + (p.c || '')).matchAll(/\/media\/[A-Za-z0-9._\/-]+/g)) used.add(m[0]);
const im = Object.fromEntries(Object.entries(IM).filter(([k]) => used.has(k)));

const data = {
  cfg: {
    title: site.title, tagline: site.tagline, url: site.singleUrl || site.url, blog: 'https://cititin.wordpress.com',
    email: site.email, support: site.support, postsOnHome: site.postsOnHome,
    footerPages: (site.footerNav || []).map(n => [n.href.replace(/\//g, ''), n.label]),
    fallbackBase: `https://raw.githubusercontent.com/${repoPath}/main/content`
  },
  posts, pages, IM: im
};
const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '');
const css0 = (await readFile(join(ROOT, 'assets/style.css'), 'utf8')) + '\n' + (await readFile(join(ROOT, 'single/extra.css'), 'utf8'));
const bgNames = ['home', 'articole', 'etichete', 'laborator', 'media', 'afise', 'qr', 'contact', 'articol'];
let bgCss = '';
for (const n of bgNames) bgCss += `.bgi-${n}{--bgi:url("data:image/webp;base64,${(await readFile(join(ROOT, 'single/fractals', n + '.webp'))).toString('base64')}")}\n`;
const qr = (await readFile(join(ROOT, 'vendor/qrcode.js'), 'utf8')).replace(/<\/script/gi, '<\\/script');
const css = css0 + '\n' + bgCss;
await mkdir(dirname(OUT), { recursive: true });
const html = (await readFile(join(ROOT, 'single/template.html'), 'utf8'))
  .replace('/*@STYLE*/', () => css).replace('/*@QR*/', () => qr).replace('/*@DATA*/', () => json);
await writeFile(OUT, html);
console.log(`${OUT}: ${(html.length / 1e6).toFixed(2)} MB · ${posts.length} articole, ${pages.length} pagini, ${Object.keys(im).length} imagini externe`);
