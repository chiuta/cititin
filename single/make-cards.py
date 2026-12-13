#!/usr/bin/env python3
"""Carduri de partajare 1200x630 pentru fiecare articol -> content/og/<slug>.jpg (se comit în repo)."""
import os, re, sys, glob, textwrap, json
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'; L = '/usr/share/fonts/opentype/inter/Inter-Regular.otf'
F = lambda p, s: ImageFont.truetype(p, s)
LOGO = Image.open(f'{R}/content/media/orb/logo.jpeg').convert('RGB'); LOGO = LOGO.resize((int(LOGO.width * 96 / LOGO.height), 96), Image.LANCZOS)
fr = Image.open(f'{R}/single/fractals/articol.webp').convert('RGB').resize((1200, 675)).crop((0, 22, 1200, 652))
def front(t):
    m = re.match(r'---\n(.*?)\n---', t, re.S); d = {}
    for l in (m.group(1) if m else '').split('\n'):
        k, _, v = l.partition(':'); d[k.strip()] = v.strip().strip('"\'')
    return d
def cover_img(c):
    for p in (f'{R}/content{c}',):
        if os.path.exists(p):
            try: return Image.open(p).convert('RGB')
            except Exception: pass
FOOT = {'ro': 'Citit În · poezie de acțiune · teatru imersiv'}
for l in ('en', 'fr'): FOOT[l] = json.load(open(f'{R}/single/i18n/{l}.json', encoding='utf8'))['stub']['cardfoot']
only = sys.argv[1:] or ['ro', 'en', 'fr']
n = 0
for lang in only:
  os.makedirs(f'{R}/content/og' + ('' if lang == 'ro' else '/' + lang), exist_ok=True)
  for f in sorted(glob.glob(f'{R}/content/posts/*.md')):
    t = open(f, encoding='utf8').read(); d = front(t)
    if d.get('draft') == 'true': continue
    slug = os.path.basename(f)[:-3]; title = d.get('title', slug)
    if lang != 'ro':
        tf = f'{R}/content/i18n/{lang}/posts/{slug}.md'
        if os.path.exists(tf): title = front(open(tf, encoding='utf8').read()).get('title', title)
    bg = fr.copy(); ci = cover_img(d.get('cover', '')) if d.get('cover') else None
    if ci:
        w, h = ci.size; s = max(1200 / w, 630 / h); ci = ci.resize((int(w * s) + 1, int(h * s) + 1), Image.LANCZOS)
        x, y = (ci.width - 1200) // 2, (ci.height - 630) // 2; bg = ci.crop((x, y, x + 1200, y + 630))
        bg = ImageEnhance.Brightness(bg).enhance(0.62)
    ov = Image.new('RGBA', bg.size, (0, 0, 0, 0)); o = ImageDraw.Draw(ov)
    for yy in range(630):  # voal jos pentru titlu
        a = int(235 * max(0, (yy - 150) / 480) ** 1.1); o.line([(0, yy), (1200, yy)], fill=(4, 4, 14, a))
    bg = Image.alpha_composite(bg.convert('RGBA'), ov).convert('RGB'); dr = ImageDraw.Draw(bg)
    size = 64
    while True:
        lines = textwrap.wrap(title, width=int(1060 / (size * 0.52)))
        if len(lines) <= 3 or size <= 40: break
        size -= 4
    lines = lines[:3]; y = 560 - len(lines) * int(size * 1.18) - 40
    for ln in lines:
        dr.text((60, y), ln, font=F(B, size), fill=(255, 255, 255)); y += int(size * 1.18)
    bg.paste(LOGO, (1200 - 60 - LOGO.width, 36))
    dr.text((60, 40), 'ORB', font=F(B, 40), fill=(255, 255, 255)); dr.text((142, 47), '.ro', font=F(L, 32), fill=(155, 231, 255))
    dr.text((60, 566), FOOT[lang], font=F(L, 26), fill=(215, 212, 235))
    dr.rectangle([0, 622, 1200, 630], fill=(255, 200, 87))
    bg.save(f'{R}/content/og/{"" if lang == "ro" else lang + "/"}{slug}.jpg', quality=82, optimize=True); n += 1
print(n, 'carduri')
