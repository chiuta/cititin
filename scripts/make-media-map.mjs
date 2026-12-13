// Construiește content/media-map.json: calea locală (/media/…) → adresa originală, la rezoluție maximă.
// Folosire: node scripts/make-media-map.mjs cititin.wordpress.com
import { writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = process.argv[2] || 'cititin.wordpress.com';
const API = `https://public-api.wordpress.com/rest/v1.1/sites/${site}/posts`;
const ent = s => s.replace(/&amp;/g, '&').replace(/&#038;/g, '&');
const map = {};

function add(url) {
  let u; try { u = new URL(ent(url)); } catch { return; }
  if (!/\.(wordpress\.com|wp\.com)$/.test(u.hostname) || !/\/wp-content\/uploads\//.test(u.pathname)) return;
  const rel = decodeURIComponent(u.pathname.split('/wp-content/uploads/')[1]).replace(/[^a-zA-Z0-9._/-]/g, '-').toLowerCase();
  map['/media/' + rel] = `https://${site}${u.pathname}`; // fără parametri → fișierul original, nescalat
}
for (const type of ['post', 'page']) {
  for (let offset = 0; ; offset += 100) {
    const j = await (await fetch(`${API}?type=${type}&number=100&offset=${offset}&status=publish&fields=content,featured_image`)).json();
    for (const p of j.posts) {
      if (p.featured_image) add(p.featured_image);
      for (const m of p.content.matchAll(/<img\b[^>]*>/gi)) {
        const o = (m[0].match(/data-orig-file="([^"]+)"/) || [])[1] || (m[0].match(/\ssrc="([^"]+)"/) || [])[1];
        if (o) add(o);
      }
    }
    if (j.posts.length < 100) break;
  }
}
await writeFile(join(ROOT, 'content/media-map.json'), JSON.stringify(map, null, 1));
console.log(Object.keys(map).length, 'imagini mapate');
