#!/usr/bin/env python3
"""Micșorează imaginile din content/media în .cache/media-small (pentru varianta single-file)."""
import sys, os
from PIL import Image, ImageOps
W = int(sys.argv[1]) if len(sys.argv) > 1 else 900
Q = int(sys.argv[2]) if len(sys.argv) > 2 else 66
src, dst = 'content/media', '.cache/media-small'
tot_in = tot_out = 0
for root, _, files in os.walk(src):
    for f in files:
        p = os.path.join(root, f); rel = os.path.relpath(p, src)
        out = os.path.join(dst, rel); os.makedirs(os.path.dirname(out), exist_ok=True)
        try:
            im = ImageOps.exif_transpose(Image.open(p))
        except Exception:
            continue
        if im.width > W: im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
        has_alpha = im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info)
        if has_alpha:
            out = os.path.splitext(out)[0] + '.png'; im.convert('RGBA').save(out, optimize=True)
        else:
            out = os.path.splitext(out)[0] + '.jpg'; im.convert('RGB').save(out, 'JPEG', quality=Q, optimize=True, progressive=True)
        tot_in += os.path.getsize(p); tot_out += os.path.getsize(out)
print(f'{tot_in/1e6:.1f} MB -> {tot_out/1e6:.1f} MB')
