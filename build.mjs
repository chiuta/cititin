// ORB.ro — generator static fără dependențe. Rulează cu Node.js 24 sau mai nou.
import { readdir, readFile, writeFile, mkdir, cp, rm, stat } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, 'dist');
const cfg = JSON.parse(await readFile(join(ROOT, 'site.config.json'), 'utf8'));

/* ---------- utilitare ---------- */
export const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const fmtDate = d => new Date(d).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const isoDate = d => new Date(d).toISOString().slice(0, 10);

export function parseFront(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: raw };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    const k = line.slice(0, i).trim();
    let v = line.slice(i + 1).trim();
    if (k === 'tags') v = v.split(',').map(t => t.trim()).filter(Boolean);
    else if (k === 'draft') v = v === 'true';
    else v = v.replace(/^["']|["']$/g, '');
    meta[k] = v;
  }
  return { meta, body: m[2] };
}

/* ---------- Markdown minimal ---------- */
function inline(t) {
  t = esc(t);
  t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1" loading="lazy">');
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, h) => `<a href="${h}"${/^https?:/.test(h) ? ' rel="noopener" target="_blank"' : ''}>${a}</a>`);
  t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*]+)\*/g, '$1<em>$2</em>');
  return t;
}
export function md(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = []; let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if (l.startsWith('```')) {
      const buf = []; i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      i++; out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`); continue;
    }
    if ((m = l.match(/^(#{1,4})\s+(.*)$/))) {
      const n = Math.max(2, m[1].length); // # și ## => h2 (h1 e titlul paginii)
      out.push(`<h${n} id="${slugify(m[2])}">${inline(m[2])}</h${n}>`); i++; continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(l.trim())) { out.push('<hr>'); i++; continue; }
    if (l.startsWith('>')) {
      const buf = [];
      while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${md(buf.join('\n'))}</blockquote>`); continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const ordered = /^\s*\d+\./.test(l); const buf = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) buf.push(`<li>${inline(lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''))}</li>`);
      out.push(`<${ordered ? 'ol' : 'ul'}>${buf.join('')}</${ordered ? 'ol' : 'ul'}>`); continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|>|\s*([-*]|\d+\.)\s+)/.test(lines[i])) buf.push(lines[i++]);
    const yt = buf.length === 1 && buf[0].trim().match(/^\[[^\]]*\]\(https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})[^)]*\)$/);
    if (yt) { out.push(`<div class="video" data-yt="${yt[1]}"><a href="https://www.youtube.com/watch?v=${yt[1]}" rel="noopener" target="_blank"><img src="https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg" alt="" loading="lazy"><span>▶ Redă videoclipul</span></a></div>`); continue; }
    out.push(`<p>${inline(buf.map(x => x.endsWith('  ') ? x.trimEnd() + '⏎' : x).join(' ')).replace(/⏎ ?/g, '<br>')}</p>`);
  }
  return out.join('\n');
}

/* ---------- încărcare conținut ---------- */
async function loadDir(dir) {
  let files = [];
  try { files = (await readdir(join(ROOT, dir))).filter(f => f.endsWith('.md')); } catch { }
  const items = [];
  for (const f of files) {
    const { meta, body } = parseFront(await readFile(join(ROOT, dir, f), 'utf8'));
    const slug = meta.slug || f.replace(/\.md$/, '');
    items.push({
      slug, title: meta.title || slug, date: meta.date || isoDate(Date.now()), tags: meta.tags || [],
      summary: meta.summary || body.replace(/[#*>`\[\]()!_-]/g, '').trim().slice(0, 180) + '…',
      cover: meta.cover || '', draft: !!meta.draft, body, html: md(body),
      minutes: Math.max(1, Math.round(body.split(/\s+/).length / 200))
    });
  }
  return items;
}
const includeDrafts = process.argv.includes('--drafts');
const posts = (await loadDir('content/posts')).filter(p => includeDrafts || (!p.draft && new Date(p.date) <= new Date()))
  .sort((a, b) => new Date(b.date) - new Date(a.date));
const pages = await loadDir('content/pages');
const tagMap = new Map();
for (const p of posts) for (const t of p.tags) { const s = slugify(t); if (!tagMap.has(s)) tagMap.set(s, { name: t, posts: [] }); tagMap.get(s).posts.push(p); }

/* ---------- șabloane ---------- */
const abs = p => cfg.url.replace(/\/$/, '') + p;
function layout({ title, desc, path, body, ogImage, type = 'website' }) {
  const full = title === cfg.title ? `${cfg.title} — ${cfg.tagline}` : `${title} · ${cfg.title}`;
  const nav = cfg.nav.map(n => `<a href="${n.href}"${n.href === path ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`).join('');
  return `<!doctype html>
<html lang="${cfg.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc || cfg.description)}">
<meta name="theme-color" content="#06060f">
<link rel="canonical" href="${abs(path)}">
<link rel="alternate" type="application/rss+xml" title="${esc(cfg.title)}" href="/rss.xml">
<meta property="og:type" content="${type}"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc || cfg.description)}"><meta property="og:url" content="${abs(path)}">
${ogImage ? `<meta property="og:image" content="${abs(ogImage)}">` : ''}
<link rel="icon" href="/assets/orb.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/style.css">
</head>
<body>
<a class="skip" href="#main">Sari la conținut</a>
<header class="top">
  <a class="brand" href="/"><img src="/assets/orb.svg" alt="" width="28" height="28"><span>${esc(cfg.title)}</span></a>
  <button class="burger" aria-expanded="false" aria-controls="menu">Meniu</button>
  <nav id="menu" aria-label="Principal">${nav}<a class="search-link" href="/articole/#cauta">Caută</a></nav>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <p>${esc(cfg.title)} — ${esc(cfg.tagline)}.</p>
  <p class="muted">${(cfg.footerNav || []).map(n => `<a href="${n.href}">${esc(n.label)}</a>`).join(' · ')}</p>
  <p class="muted">Acest site nu folosește cookie-uri, statistici sau urmărire. Licență Apache-2.0 pentru cod · <a href="/rss.xml">RSS</a> · <a href="${esc(cfg.support)}" rel="noopener">Susține site-ul</a> · <a href="mailto:${esc(cfg.email)}">Contact</a></p>
</footer>
<script src="/assets/app.js" defer></script>
</body>
</html>`;
}
const tagChips = tags => tags.length ? `<ul class="chips">${tags.map(t => `<li><a href="/eticheta/${slugify(t)}/">#${esc(t)}</a></li>`).join('')}</ul>` : '';
const card = p => `<article class="card">
  ${p.cover ? `<a class="cover" href="/articol/${p.slug}/"><img src="${esc(p.cover)}" alt="" loading="lazy"></a>` : ''}
  <div class="card-body">
    <p class="meta"><time datetime="${isoDate(p.date)}">${fmtDate(p.date)}</time> · ${p.minutes} min</p>
    <h3><a href="/articol/${p.slug}/">${esc(p.title)}</a></h3>
    <p>${esc(p.summary)}</p>
    ${tagChips(p.tags)}
  </div>
</article>`;

function shareBar(title, path) {
  const u = encodeURIComponent(abs(path)), t = encodeURIComponent(title);
  return `<div class="share" aria-label="Distribuie">
  <a rel="noopener" target="_blank" href="https://www.facebook.com/sharer/sharer.php?u=${u}">Facebook</a>
  <a rel="noopener" target="_blank" href="https://twitter.com/intent/tweet?url=${u}&text=${t}">X</a>
  <a rel="noopener" target="_blank" href="https://www.linkedin.com/sharing/share-offsite/?url=${u}">LinkedIn</a>
  <a rel="noopener" target="_blank" href="https://wa.me/?text=${t}%20${u}">WhatsApp</a>
  <a rel="noopener" target="_blank" href="https://t.me/share/url?url=${u}&text=${t}">Telegram</a>
  <a href="mailto:?subject=${t}&body=${u}">E-mail</a>
  <button type="button" data-copy="${esc(abs(path))}">Copiază linkul</button>
</div>`;
}

/* ---------- generare ---------- */
await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });
await cp(join(ROOT, 'assets'), join(DIST, 'assets'), { recursive: true });
try { await stat(join(ROOT, 'content/media')); await cp(join(ROOT, 'content/media'), join(DIST, 'media'), { recursive: true }); } catch { }
const put = async (rel, data) => { const f = join(DIST, rel); await mkdir(dirname(f), { recursive: true }); await writeFile(f, data); };

// Acasă
const latest = posts.slice(0, cfg.postsOnHome);
await put('index.html', layout({
  title: cfg.title, path: '/', body: `
<section class="hero">
  <canvas id="orb" aria-hidden="true"></canvas>
  <div class="hero-text">
    <p class="eyebrow">Blog</p>
    <h1>${esc(cfg.title)}<em>.ro</em></h1>
    <p class="lead">${esc(cfg.tagline)}</p>
    <p><a class="btn" href="/articole/">Citește articolele</a> <a class="btn ghost" href="/despre/">Despre site</a></p>
    <ul class="facts">
      <li><strong>${posts.length}</strong> articole</li>
      <li><strong>${tagMap.size}</strong> etichete</li>
      <li><strong>0</strong> cookie-uri</li>
    </ul>
  </div>
</section>
<section class="wrap">
  <h2 class="sect">Ultimele articole</h2>
  <div class="grid">${latest.map(card).join('') || '<p class="muted">Primul articol urmează să apară în curând.</p>'}</div>
  <p class="more"><a href="/articole/">Toate articolele →</a></p>
</section>
<section class="wrap">
  <h2 class="sect">Explorează după temă</h2>
  <ul class="chips big">${[...tagMap].sort((a, b) => b[1].posts.length - a[1].posts.length).slice(0, 18).map(([s, t]) => `<li><a href="/eticheta/${s}/">#${esc(t.name)} <span>${t.posts.length}</span></a></li>`).join('')}</ul>
</section>`}));

// Lista de articole + căutare
await put('articole/index.html', layout({
  title: 'Articole', path: '/articole/', desc: 'Toate articolele publicate pe ' + cfg.title, body: `
<section class="wrap page">
  <h1>Articole</h1>
  <p><label for="cauta" class="sr">Caută în articole</label><input id="cauta" type="search" placeholder="Caută în articole…" autocomplete="off"></p>
  <p id="rez" class="muted" aria-live="polite"></p>
  <div class="grid" id="lista">${posts.map(card).join('')}</div>
</section>`}));
await put('search.json', JSON.stringify(posts.map(p => ({ s: p.slug, t: p.title, d: p.summary, g: p.tags, x: p.body.slice(0, 4000).toLowerCase() }))));

// Articole
for (const [i, p] of posts.entries()) {
  const prev = posts[i + 1], next = posts[i - 1];
  const path = `/articol/${p.slug}/`;
  const toc = [...p.html.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)];
  await put(`articol/${p.slug}/index.html`, layout({
    title: p.title, desc: p.summary, path, type: 'article', ogImage: p.cover || undefined, body: `
<article class="wrap post">
  <p class="meta"><a href="/articole/">← Articole</a> · <time datetime="${isoDate(p.date)}">${fmtDate(p.date)}</time> · ${p.minutes} min de citit${p.draft ? ' · <strong>CIORNĂ</strong>' : ''}</p>
  <h1>${esc(p.title)}</h1>
  ${p.cover && !p.body.includes(p.cover) ? `<img class="post-cover" src="${esc(p.cover)}" alt="">` : ''}
  ${toc.length > 2 ? `<details class="toc" open><summary>Cuprins</summary><ol>${toc.map(t => `<li><a href="#${t[1]}">${t[2]}</a></li>`).join('')}</ol></details>` : ''}
  <div class="prose">${p.html}</div>
  ${tagChips(p.tags)}
  ${shareBar(p.title, path)}
  <nav class="pn" aria-label="Articole vecine">
    ${prev ? `<a href="/articol/${prev.slug}/"><small>Mai vechi</small>${esc(prev.title)}</a>` : '<span></span>'}
    ${next ? `<a class="r" href="/articol/${next.slug}/"><small>Mai nou</small>${esc(next.title)}</a>` : '<span></span>'}
  </nav>
</article>`}));
}

// Etichete
await put('etichete/index.html', layout({
  title: 'Etichete', path: '/etichete/', body: `
<section class="wrap page"><h1>Etichete</h1>
<ul class="chips big">${[...tagMap].sort((a, b) => a[1].name.localeCompare(b[1].name, 'ro')).map(([s, t]) => `<li><a href="/eticheta/${s}/">#${esc(t.name)} <span>${t.posts.length}</span></a></li>`).join('')}</ul></section>`}));
for (const [s, t] of tagMap) await put(`eticheta/${s}/index.html`, layout({
  title: '#' + t.name, path: `/eticheta/${s}/`, body: `
<section class="wrap page"><p class="meta"><a href="/etichete/">← Etichete</a></p><h1>#${esc(t.name)}</h1>
<div class="grid">${t.posts.map(card).join('')}</div></section>`}));

// Pagini statice (despre etc.)
for (const pg of pages) await put(`${pg.slug}/index.html`, layout({
  title: pg.title, desc: pg.summary, path: `/${pg.slug}/`, body: `
<article class="wrap post"><h1>${esc(pg.title)}</h1><div class="prose">${pg.html}</div></article>`}));

// 404, RSS, sitemap, robots
await put('404.html', layout({ title: 'Pagina nu a fost găsită', path: '/404', body: `<section class="wrap page"><h1>404</h1><p>Pagina căutată nu există (sau a fost mutată). <a href="/">Înapoi acasă</a> sau <a href="/articole/">la articole</a>.</p></section>` }));
await put('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${esc(cfg.title)}</title><link>${cfg.url}</link><description>${esc(cfg.description)}</description><language>${cfg.lang}</language>
${posts.slice(0, 30).map(p => `<item><title>${esc(p.title)}</title><link>${abs(`/articol/${p.slug}/`)}</link><guid>${abs(`/articol/${p.slug}/`)}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${esc(p.summary)}</description></item>`).join('\n')}
</channel></rss>`);
const urls = ['/', '/articole/', '/etichete/', ...pages.map(p => `/${p.slug}/`), ...posts.map(p => `/articol/${p.slug}/`), ...[...tagMap.keys()].map(s => `/eticheta/${s}/`)];
await put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${abs(u)}</loc></url>`).join('\n')}\n</urlset>`);
await put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${abs('/sitemap.xml')}\n`);
try { await cp(join(ROOT, 'CNAME'), join(DIST, 'CNAME')); } catch { }
await put('.nojekyll', '');
console.log(`ORB: ${posts.length} articole, ${tagMap.size} etichete, ${pages.length} pagini → dist/`);
