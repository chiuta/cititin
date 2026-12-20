// Generează index.html: tot conținutul (text, pagini, teme, QR) într-un singur fișier HTML.
// Imaginile rămân EXTERNE, la rezoluție maximă (originalele de pe WordPress), cu copii de rezervă în repo.
// Folosire: node scripts/build-single.mjs [fișier-ieșire]
import { readdir, readFile, writeFile, mkdir, cp, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const seal = h => { // CSP: scripturile inline sunt permise doar prin hash SHA-256 (fără 'unsafe-inline' pentru scripturi)
  const hs = [...h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].filter(m => !/type="application\/(ld\+)?json"/.test(m[0].slice(0, m[0].indexOf('>') + 1)) && m[1].trim()).map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  return h.replace(/(Content-Security-Policy" content=")([^"]*)"/, (a, pre, v) => pre + v.replace("script-src 'self' 'unsafe-inline'", `script-src 'self' ${[...new Set(hs)].join(' ')}`).replace("base-uri 'self'", "base-uri 'none'").replace("form-action 'self'", "form-action 'none'") + '; upgrade-insecure-requests"');
};

import { parseFront, md, slugify } from '../lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DRAFTS = process.argv.includes('--drafts');
const ARGS = process.argv.slice(2).filter(a => a !== '--drafts');
const SITE_DIR = ARGS[0] === '--site' ? resolve(process.cwd(), ARGS[1] || 'dist') : null;
const OUT0 = SITE_DIR ? join(SITE_DIR, 'index.html') : (ARGS[0] ? resolve(process.cwd(), ARGS[0]) : join(ROOT, 'index.html'));
const site = JSON.parse(await readFile(join(ROOT, 'site.config.json'), 'utf8'));
try { const cn = (await readFile(join(ROOT, 'CNAME'), 'utf8')).trim().split(/\s+/)[0]; if (cn) site.singleUrl = 'https://' + cn; } catch { }
const up2https = s => s.replace(/(href|src)="http:\/\/((?:www\.|m\.)?(?:facebook\.com|youtube\.com|youtu\.be)|[a-z0-9-]+\.wordpress\.com)/g, '$1="https://$2');
function imgSize(b) {
  try {
    if (b[0] === 0x89 && b[1] === 0x50) return [b.readUInt32BE(16), b.readUInt32BE(20)];
    if (b[0] === 0x47 && b[1] === 0x49) return [b.readUInt16LE(6), b.readUInt16LE(8)];
    if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
      const k = b.toString('ascii', 12, 16);
      if (k === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
      if (k === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
      if (k === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    }
    if (b[0] === 0xff && b[1] === 0xd8) { let i = 2; while (i < b.length) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } }
  } catch { }
  return null;
}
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

const ALL_LANGS = ['ro', 'en', 'fr', 'it', 'es', 'pt', 'de', 'hu', 'uk', 'ru', 'bg', 'sr', 'mk', 'pl', 'cs', 'sk', 'hr', 'sq', 'el', 'hy', 'tr', 'crh', 'rmy', 'rue', 'yi', 'eo', 'la', 'ja', 'ko', 'zh'];
// o limbă apare pe site doar când dicționarul ei de interfață există (single/i18n/<cod>.json)
const LANGS = ALL_LANGS.filter(l => l === 'ro' || (existsSync(join(ROOT, `single/i18n/${l}.json`)) && (process.argv.includes('--site') || ['en', 'fr'].includes(l))));
const RTL = new Set(['yi']);
const LNAME = { ro: 'Română', en: 'English', fr: 'Français', it: 'Italiano', es: 'Español', pt: 'Português', de: 'Deutsch', hu: 'Magyar', uk: 'Українська', ru: 'Русский', bg: 'Български', sr: 'Српски', mk: 'Македонски', pl: 'Polski', cs: 'Čeština', sk: 'Slovenčina', hr: 'Hrvatski', sq: 'Shqip', el: 'Ελληνικά', hy: 'Հայերեն', tr: 'Türkçe', crh: 'Qırımtatarca', rmy: 'Romani čhib', rue: 'Русиньскый', yi: 'ייִדיש', eo: 'Esperanto', la: 'Latina', ja: '日本語', ko: '한국어', zh: '中文' };
const I18N = { ro: null };
for (const l of LANGS.slice(1)) I18N[l] = JSON.parse(await readFile(join(ROOT, `single/i18n/${l}.json`), 'utf8'));
const BASE = Object.fromEntries(ALL_LANGS.map(l => [l, l === 'ro' ? '' : '/' + l]));
const slugifyL = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const now = new Date();

async function loadAll(dir, lang) {
  const out = [];
  for (const f of (await readdir(join(ROOT, dir))).filter(f => f.endsWith('.md'))) {
    let { meta, body } = parseFront(await readFile(join(ROOT, dir, f), 'utf8'));
    const slug = meta.slug || f.replace(/\.md$/, '');
    let rl = false; const tk = (meta.tags || []).map(slugifyL);
    if (lang !== 'ro') {
      const tf = join(ROOT, 'content/i18n', lang, dir.split('/').pop(), slug + '.md');
      if (existsSync(tf)) {
        const t = parseFront(await readFile(tf, 'utf8'));
        meta = { ...meta, title: t.meta.title || meta.title, summary: t.meta.summary ?? meta.summary }; body = t.body;
        meta.tags = (meta.tags || []).map(g => I18N[lang].tags[g] || g);
      } else rl = true;
    }
    out.push({ meta, body, slug, rl, tk });
  }
  return out;
}
const SITE_NAME_RO = 'ORB — Citit În';
const MT = new Set(['rmy', 'crh', 'rue', 'yi', 'eo', 'la']);
const e = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const URL_ = (site.singleUrl || site.url).replace(/\/$/, '');
const minCss = x => x.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*([{};,>])\s*/g, '$1').replace(/:\s+/g, ':').replace(/\s{2,}/g, ' ').replace(/;}/g, '}').trim();
const css0 = (await readFile(join(ROOT, 'assets/style.css'), 'utf8')) + '\n' + (await readFile(join(ROOT, 'single/extra.css'), 'utf8'));
const bgNames = ['home', 'articole', 'etichete', 'laborator', 'media', 'afise', 'qr', 'contact', 'articol'];
const qr = (await readFile(join(ROOT, 'vendor/qrcode.js'), 'utf8')).replace(/<\/script/gi, '<\\/script');
let tpl = await readFile(join(ROOT, 'single/template.html'), 'utf8');
const sgFiles = [];
if (SITE_DIR) tpl = tpl.split('\n').map(l => { if (!l.includes('class="sigle"')) return l; let i = 0; return l.replace(/data:image\/webp;base64,([A-Za-z0-9+\/=]+)/g, (m, b64) => { const n = `sigle-${++i}.webp`; sgFiles.push([n, Buffer.from(b64, 'base64')]); return '/' + n; }); }).join('\n');
const bgB64 = {};
if (!SITE_DIR) for (const n of bgNames) bgB64[n] = (await readFile(join(ROOT, 'single/fractals', n + '.webp'))).toString('base64');
const DEFAULT_IMG = `${URL_}/og-default.jpg`;
const ogDir = l => l === 'ro' ? '' : l + '/';
const outFile = l => SITE_DIR ? join(SITE_DIR, l === 'ro' ? '' : l, 'index.html') : (l === 'ro' ? OUT0 : OUT0.replace(/\.html$/, `.${l}.html`));
const langLinks = () => LANGS.map(c => ({ c, n: LNAME[c], u: SITE_DIR ? (BASE[c] || '') + '/' : (c === 'ro' ? 'index.html' : `index.${c}.html`) }));
const put = async (rel, txt) => { if (rel.endsWith('.html')) txt = seal(txt); const f = join(SITE_DIR, rel); await mkdir(dirname(f), { recursive: true }); await writeFile(f, txt); };
const LOGO_B64 = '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';
const STUB_CSS = `.logo{height:34px;width:auto;vertical-align:middle;margin-right:.5rem;border-radius:4px}:root{color-scheme:dark light}body{margin:0;font:18px/1.7 system-ui,sans-serif;background:#06060f;color:#e9e8f7}a{color:#9be7ff}main,header,footer{max-width:760px;margin:0 auto;padding:1rem 1.2rem}img{max-width:100%;height:auto;border-radius:10px}h1{line-height:1.2}.m{color:#b9b7d3;font-size:.9rem}blockquote{border-left:3px solid #c18bff;margin:1rem 0;padding:.1rem 1rem;color:#c9c7e0}.video a{display:inline-block}.video img{display:none}@media(prefers-color-scheme:light){body{background:#f6f1e7;color:#1d1a16}a{color:#8c2f6b}.m{color:#6b6256}}`;
const STR_RO = { open: 'Deschide în aplicația ORB', foot: 'ORB — Citit În — fără cookie-uri, fără urmărire.', noscript: 'Site-ul funcționează cel mai bine cu JavaScript activat. Fără el, poți citi articolele direct:', pages: 'Pagini', nf: 'Pagina nu a fost găsită', nfp: 'Pagina căutată nu există.', back: 'Înapoi la', locale: 'ro_RO', loc: 'ro-RO', rss: site.description };
const SUM = { posts: 0, pages: 0, im: 0 };
const allUrls = []; // pentru sitemap: {lang, path, lastmod}

for (const lang of LANGS) {
  const I = I18N[lang], ST = I ? I.stub : STR_RO, base = BASE[lang];
  const SITE_NAME = (I && I.ui['ORB — Citit În']) || SITE_NAME_RO, BRAND = (I && I.ui['Citit În']) || 'Citit În';
  const posts = (await loadAll('content/posts', lang)).filter(p => (DRAFTS || (!p.meta.draft && new Date(p.meta.date || now) <= now)))
    .map(({ meta, body, slug, rl, tk }) => ({
      s: slug, k: tk, t: meta.title || slug, d: meta.date || now.toISOString().slice(0, 10), g: meta.tags || [],
      u: meta.summary || '', c: meta.cover || '', h: up2https(md(body, lang)), m: Math.max(1, Math.round(body.split(/\s+/).length / 200)),
      x: norm([meta.title, meta.summary, (meta.tags || []).join(' '), body.replace(/[#*>`\[\]()!_]/g, ' ')].join(' ')).replace(/\s+/g, ' ').slice(0, 9000),
      src: meta.source || '', ...(rl ? { rl: 1 } : {})
    })).sort((a, b) => new Date(b.d) - new Date(a.d));
  const pages = (await loadAll('content/pages', lang)).map(({ meta, body, slug }) => ({ s: slug, t: meta.title || slug, h: up2https(md(body, lang)) }));
  const used = new Set();
  for (const p of [...posts, ...pages]) for (const m of (p.h + ' ' + (p.c || '')).matchAll(/\/media\/[A-Za-z0-9._\/-]+/g)) used.add(m[0]);
  const dims = {};
  for (const pth of used) { try { const d = imgSize(await readFile(join(ROOT, 'content', pth.replace(/^\//, '')))); if (d && d[0] > 0 && d[1] > 0) dims[pth] = d; } catch { } }
  const im = Object.fromEntries(Object.entries(IM).filter(([k]) => used.has(k)));
  const ogOk = p => existsSync(join(ROOT, 'content/og', ogDir(lang), p.s + '.jpg'));
  const evTag = I ? (I.tags['eveniment'] || 'eveniment') : 'eveniment';
  const lazy = !!SITE_DIR;
  const data = {
    cfg: {
      title: site.title, tagline: I ? I.tagline : site.tagline, description: I ? I.description : site.description, url: URL_, blog: 'https://cititin.wordpress.com',
      built: new Date().toISOString().slice(0, 10), email: site.email, support: site.support, postsOnHome: site.postsOnHome,
      footerPages: (site.footerNav || []).map(n => { const sl = n.href.replace(/\//g, ''); return [sl, I ? (I.footer[sl] || n.label) : n.label]; }),
      localBase: SITE_DIR ? (process.env.LOCAL_BASE || '') : 'content',
      fallbackBase: `https://raw.githubusercontent.com/${repoPath}/main/content`,
      ...(lazy ? { bodies: base + '/bodies.json' } : {}),
      lang, mt: MT.has(lang), loc: ST.loc, ...(ST.names ? { names: ST.names } : {}), base, ogdir: ogDir(lang), langs: langLinks(), eventTag: 'eveniment'
    },
    T: I ? I.ui : {},
    posts: lazy ? posts.map(p => ({ ...p, h: '', x: '' })) : posts, pages: lazy ? pages.map(p => ({ ...p, h: '' })) : pages, IM: im, dims: lazy ? {} : dims, OG: posts.filter(ogOk).map(p => p.s)
  };
  const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '');
  const up = lang === 'ro' || !SITE_DIR ? '' : '../';
  let bgCss = '';
  for (const n of bgNames) bgCss += SITE_DIR ? `.bgi-${n}{--bgi:url("${up}fx/${n}.webp")}\n` : `.bgi-${n}{--bgi:url("data:image/webp;base64,${bgB64[n]}")}\n`;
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
  const indexMeta = '' + `<link rel="icon" href="${up}icon-48.png" type="image/png" sizes="48x48">\n${SITE_DIR ? `<link rel="manifest" href="${lang === 'ro' ? '/' : ''}manifest.webmanifest">\n` : ''}<link rel="apple-touch-icon" href="${up}apple-touch-icon.png">\n` + metaTags({
    title: SITE_NAME, desc, url: URL_ + base + '/', image: DEFAULT_IMG, altPath: '/',
    extra: ld({ '@context': 'https://schema.org', '@type': 'Blog', name: SITE_NAME, url: URL_ + base + '/', inLanguage: lang, description: desc, publisher: { '@type': 'Organization', name: BRAND, url: 'https://cititin.wordpress.com' } })
  });
  const noscript = `<noscript><div class="noscript-box"><h1>${e(SITE_NAME)}</h1><p>${e(ST.noscript)}</p>
<ul>${posts.map(p => `<li><a href="articol/${p.s}/">${e(p.t)}</a> <small>(${p.d})</small></li>`).join('')}</ul>
<p>${e(ST.pages)}: ${pages.map(p => `<a href="pagina/${p.s}/">${e(p.t)}</a>`).join(' · ')}</p></div></noscript>`;
  const html = tpl.replace('<html lang="ro"', `<html lang="${lang}"${RTL.has(lang) ? ' dir="rtl"' : ''}`)
    .replace('/*@STYLE*/', () => css).replace('/*@QR*/', () => qr).replace('/*@DATA*/', () => json)
    .replace('<title>ORB — Citit În</title>', () => `<title>${e(SITE_NAME)}</title>`)
    .replace('<!--@META-->', () => indexMeta).replace('<!--@NOSCRIPT-->', () => noscript);
  await mkdir(dirname(outFile(lang)), { recursive: true });
  await writeFile(outFile(lang), seal(html));
  if (lazy) await writeFile(join(dirname(outFile(lang)), 'bodies.json'), JSON.stringify({ p: posts.map(p => [p.h, p.x]), g: pages.map(p => p.h), d: dims }));
  console.log(`${outFile(lang)}: ${(html.length / 1e6).toFixed(2)} MB · ${posts.length} articole, ${pages.length} pagini, ${Object.keys(im).length} imagini externe`);
  if (!SITE_DIR) continue;

  /* ---------- varianta de site: pagini-ghid pentru partajare (OG/Twitter), SEO și fără JavaScript ---------- */
  const pageSlugs = new Set(pages.map(p => p.s));
  const fixHtml = h => h
    .replace(/<img src="(\/media\/[^"]+)"([^>]*)>/g, (m, p, r) => `<img src="${e(p)}" data-fb="${e(IM[p] || data.cfg.fallbackBase + p)}"${r}>`)
    .replace(/href="\/articol\/([^"\/]+)\/"/g, `href="${URL_}${base}/articol/$1/"`)
    .replace(/href="\/eticheta\/([^"\/]+)\/"/g, `href="${URL_}${base}/#/eticheta/$1"`)
    .replace(/href="\/([a-z0-9-]+)\/"/g, (m, sl) => pageSlugs.has(sl) ? `href="${URL_}${base}/pagina/${sl}/"` : m);
  const dateL = d => { const x = new Date(d); return ST.names ? `${x.getUTCDate()} ${ST.names.m[x.getUTCMonth()]} ${x.getUTCFullYear()}` : x.toLocaleDateString(ST.date || 'ro-RO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };
  const root = lang === 'ro' ? '../../' : '../../../'; // spre rădăcina site-ului
  function stub({ kind, slug, title, desc, image, date, tags, body }) {
    const path = `/${kind}/${slug}/`, url = URL_ + base + path;
    const article = kind === 'articol';
    const extra = (article ? [`<meta property="article:published_time" content="${date}">`, ...tags.map(t => `<meta property="article:tag" content="${e(t)}">`)].join('\n') : '') +
      ld(article ? { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title, description: desc, datePublished: date, image: [image], inLanguage: lang, keywords: tags.join(', '),
        author: { '@type': 'Person', name: site.author }, publisher: { '@type': 'Organization', name: BRAND }, mainEntityOfPage: url }
        : { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: desc, url, inLanguage: lang });
    return `<!doctype html>
<html lang="${lang}"${RTL.has(lang) ? ' dir="rtl"' : ''}><head><meta charset="utf-8"><meta name="referrer" content="strict-origin-when-cross-origin"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; frame-src https://www.youtube-nocookie.com https://videos.trom.tf https://www.openstreetmap.org; object-src 'none'; base-uri 'self'; form-action 'self'"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(title)} · ORB</title>
<link rel="icon" href="${root}icon-48.png" type="image/png" sizes="48x48"><link rel="apple-touch-icon" href="${root}apple-touch-icon.png"><link rel="manifest" href="${lang === 'ro' ? root : root + lang + '/'}manifest.webmanifest">
${metaTags({ title, desc, url, image, type: article ? 'article' : 'website', extra, altPath: path })}
<script>addEventListener('error',function(v){var t=v.target;if(t&&(t.tagName==='IMG'||t.tagName==='AUDIO')&&t.dataset.fb&&!t.dataset.d){t.dataset.d=1;t.src=t.dataset.fb}},true);location.replace('../../#/${kind}/${slug}')</script>
<style>${STUB_CSS}</style></head><body>
<header role="banner"><img class="logo" src="data:image/png;base64,${LOGO_B64}" width="29" height="34" alt=""><a href="../../">← ${e(SITE_NAME)}</a></header>
<main><article><h1>${e(title)}</h1>${article ? `<p class="m"><time datetime="${date}">${dateL(date)}</time>${tags.length ? ' · ' + tags.map(t => '#' + e(t)).join(' ') : ''}</p>` : ''}
${fixHtml(body)}</article>
<p class="m"><a href="../../#/${kind}/${slug}">${e(ST.open)}</a></p></main>
<footer class="m">${e(ST.foot)}</footer></body></html>`;
  }
  const cardOf = p => ogOk(p) ? `${process.env.OG_BASE || URL_ + '/og'}/${ogDir(lang)}${p.s}.jpg` : DEFAULT_IMG;
  // titluri/descrieri unice în aceeași limbă (SEO): sumar gol/generic → început de text; titlu duplicat → adaugă data
  const plain = h => h.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
  const clip = (t, n = 155) => t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, '') + '…';
  const dCount = {}, tCount = {};
  for (const p of posts) { dCount[p.u] = (dCount[p.u] || 0) + 1; tCount[p.t] = (tCount[p.t] || 0) + 1; }
  const seenD = new Set(), seenT = new Set();
  for (const p of posts) {
    let d = p.u && p.u.length >= 25 && dCount[p.u] === 1 ? p.u : clip(plain(p.h)) || p.u || p.t;
    if (seenD.has(d) || d.length < 25) d = clip(`${p.t} — ${plain(p.h)}`);
    if (seenD.has(d)) d = `${d} (${p.d})`;
    seenD.add(d); p.sd = d;
    let t = p.t; if (tCount[t] > 1 || seenT.has(t)) t = `${t} (${p.d})`;
    if (seenT.has(t)) t = `${t} [${p.s}]`;
    seenT.add(t); p.st = t;
  }
  for (const p of posts) await put(`${base.slice(1)}/articol/${p.s}/index.html`.replace(/^\//, ''), stub({ kind: 'articol', slug: p.s, title: p.st, desc: p.sd, image: cardOf(p), date: p.d, tags: p.g, body: p.h }));
  for (const p of pages) await put(`${base.slice(1)}/pagina/${p.s}/index.html`.replace(/^\//, ''), stub({ kind: 'pagina', slug: p.s, title: p.t, desc: `${p.t} — ${SITE_NAME}`, image: DEFAULT_IMG, date: '', tags: [], body: p.h }));
  allUrls.push({ lang, path: '/' }, ...pages.map(p => ({ lang, path: `/pagina/${p.s}/` })), ...posts.map(p => ({ lang, path: `/articol/${p.s}/`, lastmod: p.d })));
  await put(`${base.slice(1)}/rss.xml`.replace(/^\//, ''), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${e(SITE_NAME)}</title><link>${URL_}${base}/</link><description>${e(ST.rss)}</description><language>${lang}</language><atom:link href="${URL_}${base}/rss.xml" rel="self" type="application/rss+xml"/>\n${posts.slice(0, 30).map(p => `<item><title>${e(p.t)}</title><link>${URL_}${base}/articol/${p.s}/</link><guid>${URL_}${base}/articol/${p.s}/</guid><pubDate>${new Date(p.d).toUTCString()}</pubDate><description>${e(p.u)}</description>${p.g.map(t => `<category>${e(t)}</category>`).join('')}</item>`).join('\n')}\n</channel></rss>\n`);
  if (lang !== 'ro') await put(`${base.slice(1)}/manifest.webmanifest`, JSON.stringify({ name: SITE_NAME, short_name: 'ORB', description: desc, lang, dir: RTL.has(lang) ? 'rtl' : 'ltr', start_url: `${base}/`, scope: `${base}/`, id: `${base}/`, display: 'browser', background_color: '#06060f', theme_color: '#06060f', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }] }, null, 1));
  SUM.posts += posts.length; SUM.pages += pages.length;
}
if (!SITE_DIR) process.exit(0);

const urlEl = u => `<url><loc>${e(URL_ + BASE[u.lang] + u.path)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}${LANGS.map(c => `<xhtml:link rel="alternate" hreflang="${c}" href="${e(URL_ + BASE[c] + u.path)}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${e(URL_ + u.path)}"/></url>`;
for (const l of LANGS) await put(`sitemap-${l}.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${allUrls.filter(u => u.lang === l).map(urlEl).join('\n')}\n</urlset>\n`);
await put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${LANGS.map(l => `<sitemap><loc>${URL_}/sitemap-${l}.xml</loc></sitemap>`).join('\n')}\n</sitemapindex>\n`);
await put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${URL_}/sitemap.xml\n`);
await put('404.html', `<!doctype html><html lang="ro"><meta charset="utf-8"><meta name="referrer" content="strict-origin-when-cross-origin"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; frame-src https://www.youtube-nocookie.com https://videos.trom.tf https://www.openstreetmap.org; object-src 'none'; base-uri 'self'; form-action 'self'"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Pagina nu a fost găsită · ORB</title><style>${STUB_CSS}</style><main><h1>404</h1><p id="m">Pagina nu a fost găsită.</p><p><a id="h" href="/">Înapoi la prima pagină</a> · <span id="b">${e(SITE_NAME_RO)}</span></p></main><script>(function(){var B=${JSON.stringify(Object.fromEntries(LANGS.filter(l => I18N[l]).map(l => [l, I18N[l].ui['ORB — Citit În']]))).replace(/</g, '\\u003c')};var T={"ro":["Pagina nu a fost găsită","Înapoi la prima pagină"],"en":["Page not found","Back to the home page"],"fr":["Page introuvable","Retour à la page d’accueil"],"it":["Pagina non trovata","Torna alla pagina iniziale"],"es":["Página no encontrada","Volver a la página de inicio"],"pt":["Página não encontrada","Voltar à página inicial"],"de":["Seite nicht gefunden","Zurück zur Startseite"],"hu":["Az oldal nem található","Vissza a kezdőlapra"],"uk":["Сторінку не знайдено","Повернутися на головну"],"ru":["Страница не найдена","Вернуться на главную"],"bg":["Страницата не е намерена","Обратно към началната страница"],"sr":["Страница није пронађена","Назад на почетну страницу"],"mk":["Страницата не е пронајдена","Назад кон почетната страница"],"pl":["Nie znaleziono strony","Wróć na stronę główną"],"cs":["Stránka nebyla nalezena","Zpět na úvodní stránku"],"sk":["Stránka sa nenašla","Späť na úvodnú stránku"],"hr":["Stranica nije pronađena","Natrag na početnu stranicu"],"sq":["Faqja nuk u gjet","Kthehu te faqja kryesore"],"el":["Η σελίδα δεν βρέθηκε","Επιστροφή στην αρχική σελίδα"],"hy":["Էջը չի գտնվել","Վերադառնալ գլխավոր էջ"],"tr":["Sayfa bulunamadı","Ana sayfaya dön"],"crh":["Saife tapılmadı","Baş saifege qayt"],"rmy":["O puri na arakhlo","Boldin ko ighrali puri"],"rue":["Сторінку не найдено","Вернути ся на головну"],"yi":["דער בלאַט איז נישט געפֿונען","צוריק צו דער הויפּט־בלאַט"],"eo":["Paĝo ne trovita","Reen al la ĉefpaĝo"],"la":["Pagina non inventa","Ad paginam principalem redi"],"ja":["ページが見つかりません","トップページに戻る"],"ko":["페이지를 찾을 수 없습니다","홈 페이지로 돌아가기"],"zh":["找不到页面","返回首页"]};var s=location.pathname.split('/')[1]||'',c=T[s]?s:null;if(!c){var n=(navigator.language||'').toLowerCase().split('-')[0];c=T[n]?n:'ro'}var d=document,m=d.getElementById('m'),h=d.getElementById('h');m.textContent=T[c][0];h.textContent=T[c][1];h.href=c==='ro'?'/':'/'+c+'/';d.documentElement.lang=c;d.title=T[c][0]+' · ORB';var bb=d.getElementById('b');if(bb&&B[c])bb.textContent=B[c];if(c==='yi'){d.documentElement.dir='rtl'}})()</script>`);
await put('.nojekyll', '');
await mkdir(join(SITE_DIR, 'fx'), { recursive: true });
for (const n of bgNames) await cp(join(ROOT, 'single/fractals', n + '.webp'), join(SITE_DIR, 'fx', n + '.webp'));
await cp(join(ROOT, 'single/apple-touch-icon.png'), join(SITE_DIR, 'apple-touch-icon.png'));
await cp(join(ROOT, 'single/icon-512.png'), join(SITE_DIR, 'icon-512.png'));
await cp(join(ROOT, 'single/icon-192.png'), join(SITE_DIR, 'icon-192.png'));
await put('manifest.webmanifest', JSON.stringify({ name: site.title, short_name: 'ORB', description: site.description, lang: 'ro', dir: 'ltr', start_url: '/', scope: '/', id: '/', display: 'browser', background_color: '#06060f', theme_color: '#06060f', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }] }, null, 1));
await cp(join(ROOT, 'single/icon-48.png'), join(SITE_DIR, 'icon-48.png'));
await cp(join(ROOT, 'single/icon-48.png'), join(SITE_DIR, 'favicon.ico'));
for (const [n, buf] of sgFiles) await writeFile(join(SITE_DIR, n), buf);
await cp(join(ROOT, 'single/og-default.jpg'), join(SITE_DIR, 'og-default.jpg'));
try { await stat(join(ROOT, 'content/media')); await cp(join(ROOT, 'content/media'), join(SITE_DIR, 'media'), { recursive: true }); } catch { }
try { await cp(join(ROOT, 'content/og'), join(SITE_DIR, 'og'), { recursive: true }); } catch { }
try { await cp(join(ROOT, 'CNAME'), join(SITE_DIR, 'CNAME')); } catch { }
try { await cp(join(ROOT, '.well-known'), join(SITE_DIR, '.well-known'), { recursive: true }); await writeFile(join(SITE_DIR, '.nojekyll'), ''); } catch { }
console.log(`Site complet în ${SITE_DIR}: ${SUM.posts + SUM.pages} pagini-ghid (${LANGS.length} limbi), sitemap.xml, rss.xml ×${LANGS.length}, robots.txt, 404.html`);
