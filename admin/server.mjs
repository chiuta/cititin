// Panou de administrare LOCAL pentru ORB.ro (Node.js 24+, fără dependențe).
// Pornește cu: npm run admin  → http://127.0.0.1:4321
import http from 'node:http';
import { readdir, readFile, writeFile, unlink, mkdir } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomBytes } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const POSTS = join(ROOT, 'content/posts');
const MEDIA = join(ROOT, 'content/media');
const PORT = Number(process.env.PORT) || 4321;
const TOKEN = randomBytes(16).toString('hex');
const okSlug = s => /^[a-z0-9][a-z0-9-]{0,80}$/.test(s);

const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };
const body = req => new Promise((ok, no) => { const b = []; let n = 0; req.on('data', c => { n += c.length; if (n > 25e6) { no(new Error('prea mare')); req.destroy(); } else b.push(c); }); req.on('end', () => ok(Buffer.concat(b))); });

async function sh(cmd, args) {
  try { const { stdout, stderr } = await run(cmd, args, { cwd: ROOT, timeout: 120000 }); return (stdout + stderr).trim(); }
  catch (e) { throw new Error(((e.stdout || '') + (e.stderr || '') || e.message).trim()); }
}

const server = http.createServer(async (req, res) => {
  try {
    const host = (req.headers.host || '').split(':')[0];
    if (host !== '127.0.0.1' && host !== 'localhost') return json(res, 403, { error: 'host interzis' });
    const url = new URL(req.url, 'http://x');
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      return res.end((await readFile(join(ROOT, 'admin/index.html'), 'utf8')).replace('__TOKEN__', TOKEN));
    }
    if (req.headers['x-token'] !== TOKEN) return json(res, 401, { error: 'token lipsă' });

    if (url.pathname === '/api/posts' && req.method === 'GET') {
      const out = [];
      for (const f of (await readdir(POSTS)).filter(f => f.endsWith('.md'))) {
        const raw = await readFile(join(POSTS, f), 'utf8');
        const g = k => (raw.match(new RegExp(`^${k}:\\s*(.*)$`, 'm')) || [])[1] || '';
        out.push({ slug: f.slice(0, -3), title: g('title'), date: g('date'), draft: g('draft') === 'true' });
      }
      return json(res, 200, out.sort((a, b) => b.date.localeCompare(a.date)));
    }
    if (url.pathname === '/api/post' && req.method === 'GET') {
      const s = url.searchParams.get('slug'); if (!okSlug(s)) return json(res, 400, { error: 'slug invalid' });
      return json(res, 200, { raw: await readFile(join(POSTS, s + '.md'), 'utf8') });
    }
    if (url.pathname === '/api/post' && req.method === 'POST') {
      const { slug, raw } = JSON.parse(await body(req)); if (!okSlug(slug)) return json(res, 400, { error: 'slug invalid (a-z, 0-9, -)' });
      await mkdir(POSTS, { recursive: true }); await writeFile(join(POSTS, slug + '.md'), raw); return json(res, 200, { ok: true });
    }
    if (url.pathname === '/api/post' && req.method === 'DELETE') {
      const s = url.searchParams.get('slug'); if (!okSlug(s)) return json(res, 400, { error: 'slug invalid' });
      await unlink(join(POSTS, s + '.md')); return json(res, 200, { ok: true });
    }
    if (url.pathname === '/api/upload' && req.method === 'POST') {
      const name = (url.searchParams.get('name') || '').toLowerCase().replace(/[^a-z0-9._-]/g, '-');
      if (!/\.(jpe?g|png|gif|webp|svg|avif|pdf|mp3|mp4)$/.test(name)) return json(res, 400, { error: 'tip de fișier neacceptat' });
      await mkdir(MEDIA, { recursive: true }); await writeFile(join(MEDIA, name), await body(req));
      return json(res, 200, { url: '/media/' + name });
    }
    if (url.pathname === '/api/build' && req.method === 'POST') return json(res, 200, { log: await sh(process.execPath, ['scripts/build-single.mjs', '--site', 'dist', '--drafts']) });
    if (url.pathname === '/api/publish' && req.method === 'POST') {
      const log = [];
      try { log.push(await sh('python3', ['single/make-cards.py'])); } catch { log.push('(carduri de partajare: sar peste — lipsește Python/Pillow)'); }
      log.push(await sh(process.execPath, ['scripts/build-single.mjs']));
      await sh('git', ['add', '-A']);
      const st = await sh('git', ['status', '--porcelain']);
      if (!st) return json(res, 200, { log: log.join('\n') + '\nNimic nou de publicat.' });
      const msg = (JSON.parse(await body(req) || '{}').message || 'Actualizare conținut').slice(0, 120);
      log.push(await sh('git', ['-c', 'user.name=Alexio', '-c', 'user.email=alexio@trom.tf', 'commit', '-m', msg]));
      log.push(await sh('git', ['push']));
      return json(res, 200, { log: log.join('\n') });
    }
    json(res, 404, { error: 'necunoscut' });
  } catch (e) { json(res, 500, { error: String(e.message || e) }); }
});
server.listen(PORT, '127.0.0.1', () => console.log(`Administrare ORB: http://127.0.0.1:${PORT}  (doar local)`));
