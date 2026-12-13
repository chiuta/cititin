// Generează index.html: tot conținutul (text, pagini, teme, QR) într-un singur fișier HTML.
// Imaginile rămân EXTERNE, la rezoluție maximă (originalele de pe WordPress), cu copii de rezervă în repo.
// Folosire: node scripts/build-single.mjs [fișier-ieșire]
import { readdir, readFile, writeFile, mkdir, cp, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFront, md, slugify } from '../lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DRAFTS = process.argv.includes('--drafts');
const ARGS = process.argv.slice(2).filter(a => a !== '--drafts');
const SITE_DIR = ARGS[0] === '--site' ? resolve(process.cwd(), ARGS[1] || 'dist') : null;
const OUT = SITE_DIR ? join(SITE_DIR, 'index.html') : (ARGS[0] ? resolve(process.cwd(), ARGS[0]) : join(ROOT, 'index.html'));
const site = JSON.parse(await readFile(join(ROOT, 'site.config.json'), 'utf8'));
try { const cn = (await readFile(join(ROOT, 'CNAME'), 'utf8')).trim().split(/\s+/)[0]; if (cn) site.singleUrl = 'https://' + cn; } catch { }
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
const posts = (await load('content/posts')).filter(p => (DRAFTS || (!p.meta.draft && new Date(p.meta.date || now) <= now)))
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
    title: site.title, tagline: site.tagline, description: site.description, url: (site.singleUrl || site.url).replace(/\/$/, ''), blog: 'https://cititin.wordpress.com',
    email: site.email, support: site.support, postsOnHome: site.postsOnHome,
    footerPages: (site.footerNav || []).map(n => [n.href.replace(/\//g, ''), n.label]),
    fallbackBase: `https://raw.githubusercontent.com/${repoPath}/main/content`
  },
  posts, pages, IM: im, OG: posts.filter(p => existsSync(join(ROOT, 'content/og', p.s + '.jpg'))).map(p => p.s)
};
const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '');
const css0 = (await readFile(join(ROOT, 'assets/style.css'), 'utf8')) + '\n' + (await readFile(join(ROOT, 'single/extra.css'), 'utf8'));
const bgNames = ['home', 'articole', 'etichete', 'laborator', 'media', 'afise', 'qr', 'contact', 'articol'];
let bgCss = '';
for (const n of bgNames) bgCss += SITE_DIR ? `.bgi-${n}{--bgi:url("bg/${n}.webp")}\n` : `.bgi-${n}{--bgi:url("data:image/webp;base64,${(await readFile(join(ROOT, 'single/fractals', n + '.webp'))).toString('base64')}")}\n`;
const qr = (await readFile(join(ROOT, 'vendor/qrcode.js'), 'utf8')).replace(/<\/script/gi, '<\\/script');
const minCss = x => x.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*([{};,>])\s*/g, '$1').replace(/:\s+/g, ':').replace(/\s{2,}/g, ' ').replace(/;}/g, '}').trim();
const css = minCss(css0) + '\n' + bgCss;
await mkdir(dirname(OUT), { recursive: true });
const URL_ = data.cfg.url;
const e = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SITE_NAME = 'ORB — Citit În';
const metaTags = ({ title, desc, url, image, type = 'website', extra = '' }) => `<meta name="description" content="${e(desc)}">
<link rel="canonical" href="${e(url)}">
<link rel="alternate" type="application/rss+xml" title="${e(SITE_NAME)}" href="${URL_}/rss.xml">
<meta property="og:site_name" content="${e(SITE_NAME)}">
<meta property="og:locale" content="ro_RO">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:url" content="${e(url)}">
<meta property="og:image" content="${e(image)}">
<meta property="og:image:alt" content="${e(title)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="theme-color" content="#06060f">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${e(title)}">
<meta name="twitter:description" content="${e(desc)}">
<meta name="twitter:image" content="${e(image)}">
${extra}`;
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const DEFAULT_IMG = `${URL_}/og-default.jpg`;
const indexMeta = (SITE_DIR ? '<link rel="preload" as="image" href="bg/home.webp" type="image/webp">\n<link rel="preconnect" href="https://cititin.wordpress.com">\n' : '') + '<link rel="icon" href="icon-512.png" type="image/png">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n' + metaTags({
  title: SITE_NAME, desc: site.description, url: URL_ + '/', image: DEFAULT_IMG,
  extra: ld({ '@context': 'https://schema.org', '@type': 'Blog', name: SITE_NAME, url: URL_ + '/', inLanguage: 'ro', description: site.description, publisher: { '@type': 'Organization', name: 'Citit În', url: 'https://cititin.wordpress.com' } })
});
const noscript = `<noscript><div class="noscript-box"><h1>${e(SITE_NAME)}</h1><p>Site-ul funcționează cel mai bine cu JavaScript activat. Fără el, poți citi articolele direct:</p>
<ul>${posts.map(p => `<li><a href="articol/${p.s}/">${e(p.t)}</a> <small>(${p.d})</small></li>`).join('')}</ul>
<p>Pagini: ${pages.map(p => `<a href="pagina/${p.s}/">${e(p.t)}</a>`).join(' · ')}</p></div></noscript>`;
const html = (await readFile(join(ROOT, 'single/template.html'), 'utf8'))
  .replace('/*@STYLE*/', () => css).replace('/*@QR*/', () => qr).replace('/*@DATA*/', () => json)
  .replace('<!--@META-->', () => indexMeta).replace('<!--@NOSCRIPT-->', () => noscript);
await writeFile(OUT, html);
console.log(`${OUT}: ${(html.length / 1e6).toFixed(2)} MB · ${posts.length} articole, ${pages.length} pagini, ${Object.keys(im).length} imagini externe`);
if (!SITE_DIR) process.exit(0);

/* ---------- varianta de site: pagini-ghid pentru partajare (OG/Twitter), SEO și fără JavaScript ---------- */
const pageSlugs = new Set(pages.map(p => p.s));
const fixHtml = h => h
  .replace(/<img src="(\/media\/[^"]+)"([^>]*)>/g, (m, p, r) => `<img src="${e(IM[p] || data.cfg.fallbackBase + p)}" onerror="this.onerror=null;this.src='${e(data.cfg.fallbackBase + p)}'"${r}>`)
  .replace(/href="\/articol\/([^"\/]+)\/"/g, `href="${URL_}/articol/$1/"`)
  .replace(/href="\/eticheta\/([^"\/]+)\/"/g, `href="${URL_}/#/eticheta/$1"`)
  .replace(/href="\/([a-z0-9-]+)\/"/g, (m, sl) => pageSlugs.has(sl) ? `href="${URL_}/pagina/${sl}/"` : m);
const dateRo = d => new Date(d).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const STUB_CSS = `:root{color-scheme:dark light}body{margin:0;font:18px/1.7 system-ui,sans-serif;background:#06060f;color:#e9e8f7}a{color:#9be7ff}main,header,footer{max-width:760px;margin:0 auto;padding:1rem 1.2rem}img{max-width:100%;height:auto;border-radius:10px}h1{line-height:1.2}.m{color:#b9b7d3;font-size:.9rem}blockquote{border-left:3px solid #c18bff;margin:1rem 0;padding:.1rem 1rem;color:#c9c7e0}.video a{display:inline-block}.video img{display:none}@media(prefers-color-scheme:light){body{background:#f6f1e7;color:#1d1a16}a{color:#8c2f6b}.m{color:#6b6256}}`;
function stub({ kind, slug, title, desc, image, date, tags, body }) {
  const path = `/${kind}/${slug}/`, url = URL_ + path;
  const article = kind === 'articol';
  const extra = (article ? [`<meta property="article:published_time" content="${date}">`, ...tags.map(t => `<meta property="article:tag" content="${e(t)}">`)].join('\n') : '') +
    ld(article ? { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title, description: desc, datePublished: date, image: [image], inLanguage: 'ro', keywords: tags.join(', '),
      author: { '@type': 'Person', name: site.author }, publisher: { '@type': 'Organization', name: 'Citit În' }, mainEntityOfPage: url }
      : { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: desc, url, inLanguage: 'ro' });
  return `<!doctype html>
<html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="object-src 'none'; base-uri 'self'; form-action 'self'">
<title>${e(title)} · ORB</title>
<link rel="icon" href="../../icon-512.png" type="image/png"><link rel="apple-touch-icon" href="../../apple-touch-icon.png">
${metaTags({ title, desc, url, image, type: article ? 'article' : 'website', extra })}
<script>location.replace('../../#/${kind}/${slug}')</script>
<style>${STUB_CSS}</style></head><body>
<header role="banner"><a href="../../">← ${e(SITE_NAME)}</a></header>
<main><article><h1>${e(title)}</h1>${article ? `<p class="m"><time datetime="${date}">${dateRo(date)}</time>${tags.length ? ' · ' + tags.map(t => '#' + e(t)).join(' ') : ''}</p>` : ''}
${fixHtml(body)}</article>
<p class="m"><a href="../../#/${kind}/${slug}">Deschide în aplicația ORB</a></p></main>
<footer class="m">${e(SITE_NAME)} — fără cookie-uri, fără urmărire.</footer></body></html>`;
}
const put = async (rel, txt) => { const f = join(SITE_DIR, rel); await mkdir(dirname(f), { recursive: true }); await writeFile(f, txt); };
for (const p of posts) await put(`articol/${p.s}/index.html`, stub({ kind: 'articol', slug: p.s, title: p.t, desc: p.u || p.t, image: existsSync(join(ROOT, 'content/og', p.s + '.jpg')) ? `${URL_}/og/${p.s}.jpg` : DEFAULT_IMG, date: p.d, tags: p.g, body: p.h }));
for (const p of pages) await put(`pagina/${p.s}/index.html`, stub({ kind: 'pagina', slug: p.s, title: p.t, desc: `${p.t} — ${SITE_NAME}`, image: DEFAULT_IMG, date: '', tags: [], body: p.h }));
const urls = [URL_ + '/', ...pages.map(p => `${URL_}/pagina/${p.s}/`), ...posts.map(p => `${URL_}/articol/${p.s}/`)];
await put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u, i) => `<url><loc>${e(u)}</loc>${i > pages.length ? `<lastmod>${posts[i - pages.length - 1].d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
await put('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${e(SITE_NAME)}</title><link>${URL_}/</link><description>${e(site.description)}</description><language>ro</language><atom:link href="${URL_}/rss.xml" rel="self" type="application/rss+xml"/>\n${posts.slice(0, 30).map(p => `<item><title>${e(p.t)}</title><link>${URL_}/articol/${p.s}/</link><guid>${URL_}/articol/${p.s}/</guid><pubDate>${new Date(p.d).toUTCString()}</pubDate><description>${e(p.u)}</description>${p.g.map(t => `<category>${e(t)}</category>`).join('')}</item>`).join('\n')}\n</channel></rss>\n`);
await put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${URL_}/sitemap.xml\n`);
await put('404.html', `<!doctype html><html lang="ro"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pagina nu a fost găsită · ORB</title><style>${STUB_CSS}</style><main><h1>404</h1><p>Pagina căutată nu există. <a href="/">Înapoi la ${e(SITE_NAME)}</a>.</p></main>`);
await put('.nojekyll', '');
await mkdir(join(SITE_DIR, 'bg'), { recursive: true });
for (const n of bgNames) await cp(join(ROOT, 'single/fractals', n + '.webp'), join(SITE_DIR, 'bg', n + '.webp'));
await cp(join(ROOT, 'single/apple-touch-icon.png'), join(SITE_DIR, 'apple-touch-icon.png'));
await cp(join(ROOT, 'single/icon-512.png'), join(SITE_DIR, 'icon-512.png'));
await cp(join(ROOT, 'single/og-default.jpg'), join(SITE_DIR, 'og-default.jpg'));
try { await stat(join(ROOT, 'content/media')); await cp(join(ROOT, 'content/media'), join(SITE_DIR, 'media'), { recursive: true }); } catch { }
try { await cp(join(ROOT, 'content/og'), join(SITE_DIR, 'og'), { recursive: true }); } catch { }
try { await cp(join(ROOT, 'CNAME'), join(SITE_DIR, 'CNAME')); } catch { }
console.log(`Site complet în ${SITE_DIR}: ${posts.length + pages.length} pagini-ghid, sitemap.xml, rss.xml, robots.txt, 404.html`);
