// Importă toate articolele unui blog WordPress.com în content/posts (Markdown) + imagini în content/media.
// Folosire: node scripts/import-wordpress.mjs cititin.wordpress.com
import { writeFile, mkdir, stat } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = process.argv[2] || 'cititin.wordpress.com';
const MAXW = 1400; // lățime maximă a imaginilor păstrate
const API = `https://public-api.wordpress.com/rest/v1.1/sites/${site}/posts`;

const ent = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const slugify = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const exists = async f => { try { await stat(f); return true; } catch { return false; } };

/* ---- descărcare imagini ---- */
const imgJobs = new Map(); // url sursă -> cale locală
function localImage(url) {
  let u;
  try { u = new URL(ent(url)); } catch { return url; }
  if (!/\.(wordpress\.com|wp\.com)$/.test(u.hostname) || !/\/wp-content\/uploads\//.test(u.pathname)) return url;
  const rel = decodeURIComponent(u.pathname.split('/wp-content/uploads/')[1]).replace(/[^a-zA-Z0-9._/-]/g, '-').toLowerCase();
  const local = '/media/' + rel;
  imgJobs.set(`${u.origin}${u.pathname}`, local);
  return local;
}
async function download(src, local) {
  const file = join(ROOT, 'content', local.replace(/^\//, ''));
  if (await exists(file)) return true;
  await mkdir(dirname(file), { recursive: true });
  for (const url of [`${src}?w=${MAXW}`, src]) {
    try {
      const r = await fetch(url);
      if (!r.ok) continue;
      await writeFile(file, Buffer.from(await r.arrayBuffer())); return true;
    } catch { }
  }
  return false;
}

/* ---- HTML → Markdown ---- */
function html2md(h) {
  h = h.replace(/<!--[\s\S]*?-->/g, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '');
  // imagini (preferă fișierul original, fără parametri)
  h = h.replace(/<img\b[^>]*>/gi, tag => {
    const attr = n => (tag.match(new RegExp(`\\s${n}="([^"]*)"`, 'i')) || [])[1] || '';
    const src = attr('data-orig-file') || attr('src');
    if (!src) return '';
    const alt = ent(attr('alt')).replace(/[\[\]]/g, '');
    return `\n\n![${alt}](${localImage(src)})\n\n`;
  });
  // un link care înconjoară doar o imagine → doar imaginea
  h = h.replace(/<a\b[^>]*>\s*(\n*!\[[^\]]*\]\([^)]*\)\n*)\s*<\/a>/g, '$1');
  // embed-uri (YouTube etc.)
  h = h.replace(/<iframe\b[^>]*src="([^"]+)"[^>]*>[\s\S]*?<\/iframe>/gi, (_, s) => `\n\n[${ent(s)}](${ent(s)})\n\n`);
  h = h.replace(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/gi, (_, c) => `\n\n*${c.replace(/<[^>]+>/g, '').trim()}*\n\n`);
  h = h.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n, t) => `\n\n${'#'.repeat(Math.max(2, +n))} ${t.replace(/<[^>]+>/g, '').trim()}\n\n`);
  h = h.replace(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, t) => {
    const txt = t.replace(/<[^>]+>/g, '').trim();
    return txt ? `[${txt}](${ent(href).replace(/\s/g, '%20').replace(/\)/g, '%29')})` : '';
  });
  h = h.replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, __, t) => t.trim() ? `**${t.trim()}**` : '');
  h = h.replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, __, t) => t.trim() ? `*${t.trim()}*` : '');
  h = h.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, b) => '\n\n' + html2md(b).trim().split('\n').map(l => '> ' + l).join('\n') + '\n\n');
  h = h.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, t) => `\n- ${t.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()}`);
  h = h.replace(/<\/?(ul|ol)[^>]*>/gi, '\n\n');
  h = h.replace(/<br\s*\/?>/gi, '  \n');
  h = h.replace(/<\/p>|<\/div>|<\/figure>|<\/dl>|<\/dt>|<\/dd>/gi, '\n\n');
  h = h.replace(/<[^>]+>/g, '');
  h = ent(h).replace(/[ \t]+\n/g, m => m.startsWith('  ') && m.length >= 3 ? '  \n' : '\n');
  return h.replace(/\n{3,}/g, '\n\n').trim();
}

/* ---- preia toate articolele ---- */
const posts = [];
for (let offset = 0; ; offset += 100) {
  const r = await fetch(`${API}?number=100&offset=${offset}&status=publish&type=post&fields=ID,date,title,content,excerpt,tags,categories,URL,slug,featured_image`);
  const j = await r.json();
  posts.push(...j.posts);
  if (j.posts.length < 100) break;
}
console.log(`Găsite: ${posts.length} articole`);

const pagesRaw = (await (await fetch(`${API}?type=page&number=100&status=publish&fields=ID,date,title,content,excerpt,URL,slug`)).json()).posts;
await mkdir(join(ROOT, 'content/pages'), { recursive: true });
for (const p of pagesRaw) {
  const title = ent(p.title).trim() || `Pagina ${p.ID}`;
  const slug = slugify(decodeURIComponent(p.slug)).slice(0, 60) || `pagina-${p.ID}`;
  const body = html2md(p.content);
  const summary = body.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/[#*>\[\]]|\([^)]*\)/g, '').replace(/\s+/g, ' ').trim().slice(0, 180);
  await writeFile(join(ROOT, 'content/pages', slug + '.md'), `---\ntitle: ${title}\nsummary: ${summary}\nsource: ${p.URL}\n---\n${body}\n`);
  console.log('pagină:', slug);
}

const used = new Set(); let n = 0;
await mkdir(join(ROOT, 'content/posts'), { recursive: true });
for (const p of posts) {
  const title = ent(p.title).replace(/\s+/g, ' ').trim() || `Articol ${p.ID}`;
  let slug = slugify(decodeURIComponent(p.slug)).slice(0, 70).replace(/-+$/, '') || `articol-${p.ID}`;
  if (used.has(slug)) slug += '-' + p.ID; used.add(slug);
  let body = html2md(p.content);
  const imgs = [...body.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map(m => m[1]);
  let cover = p.featured_image ? localImage(p.featured_image) : (imgs[0] || '');
  const tags = [...new Set([...Object.keys(p.tags || {}), ...Object.keys(p.categories || {}).filter(c => c !== 'Publice' && c !== 'Uncategorized')].map(t => ent(t).replace(/,/g, ' ')))];
  const summary = ent(p.excerpt.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').replace(/\[…\]|\[&hellip;\]|Continue reading.*$/i, '').trim().slice(0, 200)
    || body.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/[#*>\[\]]|\([^)]*\)/g, '').replace(/\s+/g, ' ').trim().slice(0, 180);
  const front = `---\ntitle: ${title}\ndate: ${p.date.slice(0, 10)}\ntags: ${tags.join(', ')}\nsummary: ${summary.replace(/\n/g, ' ')}\ncover: ${cover}\nsource: ${p.URL}\ndraft: false\n---\n`;
  await writeFile(join(ROOT, 'content/posts', slug + '.md'), front + body + '\n');
  n++;
}
console.log(`Scrise: ${n} articole. Descarc ${imgJobs.size} imagini…`);

const jobs = [...imgJobs]; let ok = 0, fail = [];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (jobs.length) { const [src, local] = jobs.pop(); (await download(src, local)) ? ok++ : fail.push(src); }
}));
console.log(`Imagini descărcate: ${ok}, eșuate: ${fail.length}`);
if (fail.length) console.log(fail.join('\n'));
