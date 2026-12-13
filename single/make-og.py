#!/usr/bin/env python3
"""Generează single/og-default.jpg (1200x630) pentru previzualizările de pe rețelele sociale."""
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
import os
d = os.path.dirname(os.path.abspath(__file__))
bg = Image.open(f'{d}/fractals/home.webp').convert('RGB').resize((1200, 675)).crop((0, 22, 1200, 652))
bg = ImageEnhance.Brightness(bg).enhance(0.8)
ov = Image.new('RGBA', bg.size, (0, 0, 0, 0)); o = ImageDraw.Draw(ov)
for x in range(bg.width):  # voal întunecat spre stânga, pentru lizibilitate
    a = int(210 * max(0, 1 - x / 900)); o.line([(x, 0), (x, bg.height)], fill=(4, 4, 12, a))
bg = Image.alpha_composite(bg.convert('RGBA'), ov).convert('RGB'); dr = ImageDraw.Draw(bg)
LOGO = Image.open(os.path.dirname(d) + '/content/media/orb/logo.jpeg').convert('RGB'); LOGO = LOGO.resize((int(LOGO.width * 420 / LOGO.height), 420), Image.LANCZOS); bg.paste(LOGO, (1200 - 90 - LOGO.width, 105))
F = lambda p, s: ImageFont.truetype(p, s)
inter = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'; light = '/usr/share/fonts/opentype/inter/Inter-Regular.otf'
dr.text((70, 150), 'ORB', font=F(inter, 190), fill=(255, 255, 255))
dr.text((505, 235), '.ro', font=F(light, 110), fill=(155, 231, 255))
dr.text((74, 380), 'Citit În · poezie de acțiune', font=F(inter, 44), fill=(235, 232, 250))
dr.text((74, 440), 'laborator transdisciplinar · teatru imersiv', font=F(light, 34), fill=(190, 186, 215))
dr.text((74, 540), 'orb.ro', font=F(inter, 32), fill=(255, 200, 87))
bg.save(f'{d}/og-default.jpg', quality=86, optimize=True); print(os.path.getsize(f'{d}/og-default.jpg') // 1024, 'KB')
