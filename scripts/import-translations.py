#!/usr/bin/env python3
"""Asamblează content/i18n/<lang>/{posts,pages}/<slug>.md din i18n-src/<lang>N.txt.
Fiecare fișier conține: '=== P slug' / '=== G slug', 'T: titlu', 'N: bloc' (⏎ = linie nouă în bloc).
Blocurile lipsă rămân în română (versuri sub drepturi de autor, imagini, URL-uri)."""
import re, sys, glob, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'i18n-src')
def parse(files):
    d = {}; cur = None
    for f in sorted(files):
        for line in open(f, encoding='utf8').read().split('\n'):
            m = re.match(r'=== ([PG]) (.+)$', line)
            if m: cur = d.setdefault((m[1], m[2]), {'T': None, 'B': {}}); continue
            if cur is None or not line.strip(): continue
            m = re.match(r'T: ?(.*)$', line)
            if m: cur['T'] = m[1]; continue
            m = re.match(r'(\d+): ?(.*)$', line)
            if m: cur['B'][int(m[1])] = m[2].replace('⏎', '\n')
    return d
src = parse([os.path.join(SRC, 'src.txt')])
bad = 0
def front(raw):
    m = re.match(r'^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$', raw)
    return (m[1], m[2]) if m else ('', raw)
def plain(t):
    t = re.sub(r'!\[[^\]]*\]\([^)]*\)', '', t); t = re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', t)
    t = re.sub(r'[#*_`>]', '', t); return re.sub(r'\s+', ' ', t).strip()
for lang in ('en', 'fr'):
    tr = parse(glob.glob(os.path.join(SRC, lang + '?.txt')))
    n = 0
    for (kind, slug), v in tr.items():
        folder = 'posts' if kind == 'P' else 'pages'
        p = os.path.join(ROOT, 'content', folder, slug + '.md')
        if not os.path.exists(p): print('lipsă original', lang, slug); bad += 1; continue
        _, body = front(open(p, encoding='utf8').read())
        blocks = re.split(r'\n\s*\n', body)
        s = src.get((kind, slug))
        for k, t in v['B'].items():
            if k >= len(blocks): print('index în afara', lang, slug, k); bad += 1; continue
            if s and k in s['B'] and s['B'][k].strip() != blocks[k].strip(): print('nepotrivire sursă', lang, slug, k); bad += 1
            blocks[k] = t
        newbody = '\n\n'.join(blocks)
        text = ''
        for b in blocks:
            q = plain(b)
            if len(q) > 25: text = q; break
        summ = (text[:200].rsplit(' ', 1)[0] if len(text) > 200 else text)
        title = (v['T'] or slug).replace('\n', ' ')
        out = os.path.join(ROOT, 'content', 'i18n', lang, folder); os.makedirs(out, exist_ok=True)
        open(os.path.join(out, slug + '.md'), 'w', encoding='utf8').write(f"---\ntitle: {title}\nsummary: {summ}\n---\n{newbody}\n")
        n += 1
    print(lang, n, 'fișiere')
print('probleme:', bad)
