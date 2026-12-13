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
const OUT0 = SITE_DIR ? join(SITE_DIR, 'index.html') : (ARGS[0] ? resolve(process.cwd(), ARGS[0]) : join(ROOT, 'index.html'));
const site = JSON.parse(await readFile(join(ROOT, 'site.config.json'), 'utf8'));
try { const cn = (await readFile(join(ROOT, 'CNAME'), 'utf8')).trim().split(/\s+/)[0]; if (cn) site.singleUrl = 'https://' + cn; } catch { }
const IM = JSON.parse(await readFile(join(ROOT, 'content/media-map.json'), 'utf8'));
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const repoPath = site.repo.replace('https://github.com/', '');

async function load_unused(dir) {
  const out = [];
  for (const f of (await readdir(join(ROOT, dir))).filter(f => f.endsWith('.md'))) {
    const { meta, body } = parseFront(await readFile(join(ROOT, dir, f), 'utf8'));
    out.push({ meta, body, slug: meta.slug || f.replace(/\.md$/, '') });
  }
  return out;
}

const LANGS = ['ro', 'en', 'fr'];
const LNAME = { ro: 'Română', en: 'English', fr: 'Français' };
const I18N = { ro: null };
for (const l of LANGS.slice(1)) I18N[l] = JSON.parse(await readFile(join(ROOT, `single/i18n/${l}.json`), 'utf8'));
const BASE = { ro: '', en: '/en', fr: '/fr' };
const slugifyL = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const now = new Date();

async function loadAll(dir, lang) {
  const out = [];
  for (const f of (await readdir(join(ROOT, dir))).filter(f => f.endsWith('.md'))) {
    let { meta, body } = parseFront(await readFile(join(ROOT, dir, f), 'utf8'));
    const slug = meta.slug || f.replace(/\.md$/, '');
    let rl = false;
    if (lang !== 'ro') {
      const tf = join(ROOT, 'content/i18n', lang, dir.split('/').pop(), slug + '.md');
      if (existsSync(tf)) {
        const t = parseFront(await readFile(tf, 'utf8'));
        meta = { ...meta, title: t.meta.title || meta.title, summary: t.meta.summary ?? meta.summary }; body = t.body;
        meta.tags = (meta.tags || []).map(g => I18N[lang].tags[g] || g);
      } else rl = true;
    }
    out.push({ meta, body, slug, rl });
  }
  return out;
}
const SITE_NAME = 'ORB — Citit În';
const e = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const URL_ = (site.singleUrl || site.url).replace(/\/$/, '');
const minCss = x => x.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*([{};,>])\s*/g, '$1').replace(/:\s+/g, ':').replace(/\s{2,}/g, ' ').replace(/;}/g, '}').trim();
const css0 = (await readFile(join(ROOT, 'assets/style.css'), 'utf8')) + '\n' + (await readFile(join(ROOT, 'single/extra.css'), 'utf8'));
const bgNames = ['home', 'articole', 'etichete', 'laborator', 'media', 'afise', 'qr', 'contact', 'articol'];
const qr = (await readFile(join(ROOT, 'vendor/qrcode.js'), 'utf8')).replace(/<\/script/gi, '<\\/script');
const tpl = await readFile(join(ROOT, 'single/template.html'), 'utf8');
const bgB64 = {};
if (!SITE_DIR) for (const n of bgNames) bgB64[n] = (await readFile(join(ROOT, 'single/fractals', n + '.webp'))).toString('base64');
const DEFAULT_IMG = `${URL_}/og-default.jpg`;
const ogDir = l => l === 'ro' ? '' : l + '/';
const outFile = l => SITE_DIR ? join(SITE_DIR, l === 'ro' ? '' : l, 'index.html') : (l === 'ro' ? OUT0 : OUT0.replace(/\.html$/, `.${l}.html`));
const langLinks = () => LANGS.map(c => ({ c, n: LNAME[c], u: SITE_DIR ? (BASE[c] || '') + '/' : (c === 'ro' ? 'index.html' : `index.${c}.html`) }));
const put = async (rel, txt) => { const f = join(SITE_DIR, rel); await mkdir(dirname(f), { recursive: true }); await writeFile(f, txt); };
const STUB_CSS = `:root{color-scheme:dark light}body{margin:0;font:18px/1.7 system-ui,sans-serif;background:#06060f;color:#e9e8f7}a{color:#9be7ff}main,header,footer{max-width:760px;margin:0 auto;padding:1rem 1.2rem}img{max-width:100%;height:auto;border-radius:10px}h1{line-height:1.2}.m{color:#b9b7d3;font-size:.9rem}blockquote{border-left:3px solid #c18bff;margin:1rem 0;padding:.1rem 1rem;color:#c9c7e0}.video a{display:inline-block}.video img{display:none}@media(prefers-color-scheme:light){body{background:#f6f1e7;color:#1d1a16}a{color:#8c2f6b}.m{color:#6b6256}}`;
const STR_RO = { open: 'Deschide în aplicația ORB', foot: 'ORB — Citit În — fără cookie-uri, fără urmărire.', noscript: 'Site-ul funcționează cel mai bine cu JavaScript activat. Fără el, poți citi articolele direct:', pages: 'Pagini', nf: 'Pagina nu a fost găsită', nfp: 'Pagina căutată nu există.', back: 'Înapoi la', locale: 'ro_RO', loc: 'ro-RO', rss: site.description };
const SUM = { posts: 0, pages: 0, im: 0 };
const allUrls = []; // pentru sitemap: {lang, path, lastmod}

for (const lang of LANGS) {
  const I = I18N[lang], ST = I ? I.stub : STR_RO, base = BASE[lang];
  const posts = (await loadAll('content/posts', lang)).filter(p => (DRAFTS || (!p.meta.draft && new Date(p.meta.date || now) <= now)))
    .map(({ meta, body, slug, rl }) => ({
      s: slug, t: meta.title || slug, d: meta.date || now.toISOString().slice(0, 10), g: meta.tags || [],
      u: meta.summary || '', c: meta.cover || '', h: md(body, lang), m: Math.max(1, Math.round(body.split(/\s+/).length / 200)),
      x: norm([meta.title, meta.summary, (meta.tags || []).join(' '), body.replace(/[#*>`\[\]()!_]/g, ' ')].join(' ')).replace(/\s+/g, ' ').slice(0, 9000),
      src: meta.source || '', ...(rl ? { rl: 1 } : {})
    })).sort((a, b) => new Date(b.d) - new Date(a.d));
  const pages = (await loadAll('content/pages', lang)).map(({ meta, body, slug }) => ({ s: slug, t: meta.title || slug, h: md(body, lang) }));
  const used = new Set();
  for (const p of [...posts, ...pages]) for (const m of (p.h + ' ' + (p.c || '')).matchAll(/\/media\/[A-Za-z0-9._\/-]+/g)) used.add(m[0]);
  const im = Object.fromEntries(Object.entries(IM).filter(([k]) => used.has(k)));
  const ogOk = p => existsSync(join(ROOT, 'content/og', ogDir(lang), p.s + '.jpg'));
  const evTag = I ? (I.tags['eveniment'] || 'eveniment') : 'eveniment';
  const data = {
    cfg: {
      title: site.title, tagline: I ? I.tagline : site.tagline, description: I ? I.description : site.description, url: URL_, blog: 'https://cititin.wordpress.com',
      email: site.email, support: site.support, postsOnHome: site.postsOnHome,
      footerPages: (site.footerNav || []).map(n => { const sl = n.href.replace(/\//g, ''); return [sl, I ? (I.footer[sl] || n.label) : n.label]; }),
      localBase: SITE_DIR ? '' : 'content',
      fallbackBase: `https://raw.githubusercontent.com/${repoPath}/main/content`,
      lang, loc: ST.loc, base, ogdir: ogDir(lang), langs: langLinks(), eventTag: slugifyL(evTag)
    },
    T: I ? I.ui : {},
    posts, pages, IM: im, OG: posts.filter(ogOk).map(p => p.s)
  };
  const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '');
  const up = lang === 'ro' || !SITE_DIR ? '' : '../';
  let bgCss = '';
  for (const n of bgNames) bgCss += SITE_DIR ? `.bgi-${n}{--bgi:url("${up}bg/${n}.webp")}\n` : `.bgi-${n}{--bgi:url("data:image/webp;base64,${bgB64[n]}")}\n`;
  const css = minCss(css0) + '\n' + bgCss;
  const desc = data.cfg.description;
  const alts = (path) => LANGS.map(c => `<link rel="alternate" hreflang="${c}" href="${URL_}${BASE[c]}${path}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${URL_}${path}">`;
  const metaTags = ({ title, desc, url, image, type = 'website', extra = '', altPath = null }) => `<meta name="description" content="${e(desc)}">
<link rel="canonical" href="${e(url)}">
${SITE_DIR && altPath !== null ? alts(altPath) + '\n' : ''}<link rel="alternate" type="application/rss+xml" title="${e(SITE_NAME)}" href="${URL_}${base}/rss.xml">
<meta property="og:site_name" content="${e(SITE_NAME)}">
<meta property="og:locale" content="${ST.locale}">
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
  const indexMeta = (SITE_DIR ? `<link rel="preload" as="image" href="${up}bg/home.webp" type="image/webp">\n<link rel="preconnect" href="https://cititin.wordpress.com">\n` : '') + `<link rel="icon" href="${up}icon-512.png" type="image/png">\n<link rel="apple-touch-icon" href="${up}apple-touch-icon.png">\n` + metaTags({
    title: SITE_NAME, desc, url: URL_ + base + '/', image: DEFAULT_IMG, altPath: '/',
    extra: ld({ '@context': 'https://schema.org', '@type': 'Blog', name: SITE_NAME, url: URL_ + base + '/', inLanguage: lang, description: desc, publisher: { '@type': 'Organization', name: 'Citit În', url: 'https://cititin.wordpress.com' } })
  });
  const noscript = `<noscript><div class="noscript-box"><h1>${e(SITE_NAME)}</h1><p>${e(ST.noscript)}</p>
<ul>${posts.map(p => `<li><a href="articol/${p.s}/">${e(p.t)}</a> <small>(${p.d})</small></li>`).join('')}</ul>
<p>${e(ST.pages)}: ${pages.map(p => `<a href="pagina/${p.s}/">${e(p.t)}</a>`).join(' · ')}</p></div></noscript>`;
  const html = tpl.replace('<html lang="ro"', `<html lang="${lang}"`)
    .replace('/*@STYLE*/', () => css).replace('/*@QR*/', () => qr).replace('/*@DATA*/', () => json)
    .replace('<!--@META-->', () => indexMeta).replace('<!--@NOSCRIPT-->', () => noscript);
  await mkdir(dirname(outFile(lang)), { recursive: true });
  await writeFile(outFile(lang), html);
  console.log(`${outFile(lang)}: ${(html.length / 1e6).toFixed(2)} MB · ${posts.length} articole, ${pages.length} pagini, ${Object.keys(im).length} imagini externe`);
  if (!SITE_DIR) continue;

  /* ---------- varianta de site: pagini-ghid pentru partajare (OG/Twitter), SEO și fără JavaScript ---------- */
  const pageSlugs = new Set(pages.map(p => p.s));
  const fixHtml = h => h
    .replace(/<img src="(\/media\/[^"]+)"([^>]*)>/g, (m, p, r) => `<img src="${e(p)}" onerror="this.onerror=null;this.src='${e(IM[p] || data.cfg.fallbackBase + p)}'"${r}>`)
    .replace(/href="\/articol\/([^"\/]+)\/"/g, `href="${URL_}${base}/articol/$1/"`)
    .replace(/href="\/eticheta\/([^"\/]+)\/"/g, `href="${URL_}${base}/#/eticheta/$1"`)
    .replace(/href="\/([a-z0-9-]+)\/"/g, (m, sl) => pageSlugs.has(sl) ? `href="${URL_}${base}/pagina/${sl}/"` : m);
  const dateL = d => new Date(d).toLocaleDateString(ST.date || 'ro-RO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const root = lang === 'ro' ? '../../' : '../../../'; // spre rădăcina site-ului
  function stub({ kind, slug, title, desc, image, date, tags, body }) {
    const path = `/${kind}/${slug}/`, url = URL_ + base + path;
    const article = kind === 'articol';
    const extra = (article ? [`<meta property="article:published_time" content="${date}">`, ...tags.map(t => `<meta property="article:tag" content="${e(t)}">`)].join('\n') : '') +
      ld(article ? { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title, description: desc, datePublished: date, image: [image], inLanguage: lang, keywords: tags.join(', '),
        author: { '@type': 'Person', name: site.author }, publisher: { '@type': 'Organization', name: 'Citit În' }, mainEntityOfPage: url }
        : { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: desc, url, inLanguage: lang });
    return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="object-src 'none'; base-uri 'self'; form-action 'self'">
<title>${e(title)} · ORB</title>
<link rel="icon" href="${root}icon-512.png" type="image/png"><link rel="apple-touch-icon" href="${root}apple-touch-icon.png">
${metaTags({ title, desc, url, image, type: article ? 'article' : 'website', extra, altPath: path })}
<script>location.replace('../../#/${kind}/${slug}')</script>
<style>${STUB_CSS}</style></head><body>
<header role="banner"><a href="../../">← ${e(SITE_NAME)}</a></header>
<main><article><h1>${e(title)}</h1>${article ? `<p class="m"><time datetime="${date}">${dateL(date)}</time>${tags.length ? ' · ' + tags.map(t => '#' + e(t)).join(' ') : ''}</p>` : ''}
${fixHtml(body)}</article>
<p class="m"><a href="../../#/${kind}/${slug}">${e(ST.open)}</a></p></main>
<footer class="m">${e(ST.foot)}</footer></body></html>`;
  }
  const cardOf = p => ogOk(p) ? `${URL_}/og/${ogDir(lang)}${p.s}.jpg` : DEFAULT_IMG;
  for (const p of posts) await put(`${base.slice(1)}/articol/${p.s}/index.html`.replace(/^\//, ''), stub({ kind: 'articol', slug: p.s, title: p.t, desc: p.u || p.t, image: cardOf(p), date: p.d, tags: p.g, body: p.h }));
  for (const p of pages) await put(`${base.slice(1)}/pagina/${p.s}/index.html`.replace(/^\//, ''), stub({ kind: 'pagina', slug: p.s, title: p.t, desc: `${p.t} — ${SITE_NAME}`, image: DEFAULT_IMG, date: '', tags: [], body: p.h }));
  allUrls.push({ lang, path: '/' }, ...pages.map(p => ({ lang, path: `/pagina/${p.s}/` })), ...posts.map(p => ({ lang, path: `/articol/${p.s}/`, lastmod: p.d })));
  await put(`${base.slice(1)}/rss.xml`.replace(/^\//, ''), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${e(SITE_NAME)}</title><link>${URL_}${base}/</link><description>${e(ST.rss)}</description><language>${lang}</language><atom:link href="${URL_}${base}/rss.xml" rel="self" type="application/rss+xml"/>\n${posts.slice(0, 30).map(p => `<item><title>${e(p.t)}</title><link>${URL_}${base}/articol/${p.s}/</link><guid>${URL_}${base}/articol/${p.s}/</guid><pubDate>${new Date(p.d).toUTCString()}</pubDate><description>${e(p.u)}</description>${p.g.map(t => `<category>${e(t)}</category>`).join('')}</item>`).join('\n')}\n</channel></rss>\n`);
  SUM.posts += posts.length; SUM.pages += pages.length;
}
if (!SITE_DIR) process.exit(0);

const urlEl = u => `<url><loc>${e(URL_ + BASE[u.lang] + u.path)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}${LANGS.map(c => `<xhtml:link rel="alternate" hreflang="${c}" href="${e(URL_ + BASE[c] + u.path)}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${e(URL_ + u.path)}"/></url>`;
await put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${allUrls.map(urlEl).join('\n')}\n</urlset>\n`);
await put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${URL_}/sitemap.xml\n`);
await put('404.html', `<!doctype html><html lang="ro"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pagina nu a fost găsită · ORB</title><style>${STUB_CSS}</style><main><h1>404</h1><p>Pagina căutată nu există. <a href="/">Înapoi la ${e(SITE_NAME)}</a>.</p><p lang="en">Page not found. <a href="/en/">Back to ${e(SITE_NAME)}</a>.</p><p lang="fr">Page introuvable. <a href="/fr/">Retour à ${e(SITE_NAME)}</a>.</p></main>`);
await put('.nojekyll', '');
await mkdir(join(SITE_DIR, 'bg'), { recursive: true });
for (const n of bgNames) await cp(join(ROOT, 'single/fractals', n + '.webp'), join(SITE_DIR, 'bg', n + '.webp'));
await cp(join(ROOT, 'single/apple-touch-icon.png'), join(SITE_DIR, 'apple-touch-icon.png'));
await cp(join(ROOT, 'single/icon-512.png'), join(SITE_DIR, 'icon-512.png'));
await cp(join(ROOT, 'single/og-default.jpg'), join(SITE_DIR, 'og-default.jpg'));
try { await stat(join(ROOT, 'content/media')); await cp(join(ROOT, 'content/media'), join(SITE_DIR, 'media'), { recursive: true }); } catch { }
try { await cp(join(ROOT, 'content/og'), join(SITE_DIR, 'og'), { recursive: true }); } catch { }
try { await cp(join(ROOT, 'CNAME'), join(SITE_DIR, 'CNAME')); } catch { }
console.log(`Site complet în ${SITE_DIR}: ${SUM.posts + SUM.pages} pagini-ghid (3 limbi), sitemap.xml, rss.xml ×3, robots.txt, 404.html`);
