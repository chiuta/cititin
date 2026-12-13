#!/usr/bin/env python3
"""PPM → WebP întunecat (vignetă + calibrare) pentru fundalurile ORB. Ieșire: single/fractals/*.webp"""
import sys, os
from PIL import Image, ImageEnhance, ImageDraw, ImageFilter, ImageChops
src = '/tmp/fr'; out = os.path.dirname(os.path.abspath(__file__))
DIM = {'home':.62,'articole':.8,'etichete':.7,'laborator':.9,'media':.75,'afise':.7,'qr':.5,'contact':1.0,'articol':.62}
names = ["home","articole","etichete","laborator","media","afise","qr","contact","articol"]
tot = 0
for n in names:
    im = Image.open(f'{src}/{n}.ppm').convert('RGB')
    im = ImageEnhance.Color(im).enhance(0.9); im = ImageEnhance.Brightness(im).enhance(DIM[n])
    # vignetă: marginile se întunecă, centrul rămâne luminos
    v = Image.new('L', im.size, 0); d = ImageDraw.Draw(v)
    w, h = im.size; d.ellipse((-w*.15, -h*.25, w*1.15, h*1.25), fill=255); v = v.filter(ImageFilter.GaussianBlur(w//9))
    im = ImageChops.multiply(im, Image.merge('RGB', [v.point(lambda x: 60 + x*195//255)]*3))
    p = f'{out}/{n}.webp'; im.save(p, 'WEBP', quality=(48 if n=='qr' else 60), method=6); s = os.path.getsize(p); tot += s
    print(n, s//1024, 'KB')
print('total', tot//1024, 'KB')
