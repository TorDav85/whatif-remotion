"""Planche-contact d'une suite d'images : planche.py <dossier> <sortie.jpg> [colonnes] [largeur] [filtre a-b]"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

d, sortie = Path(sys.argv[1]), Path(sys.argv[2])
col = int(sys.argv[3]) if len(sys.argv) > 3 else 7
w = int(sys.argv[4]) if len(sys.argv) > 4 else 270
f = sorted(p for p in d.iterdir() if p.suffix in ('.jpeg', '.jpg', '.png'))
if len(sys.argv) > 5:
    a, b = map(int, sys.argv[5].split('-'))
    f = f[a:b]
h = w * 16 // 9
s = Image.new('RGB', (w * col, h * -(-len(f) // col)))
for i, p in enumerate(f):
    im = Image.open(p).convert('RGB').resize((w, h))
    ImageDraw.Draw(im).text((6, 5), p.stem.split('-')[-1], fill='yellow', stroke_width=2, stroke_fill='black')
    s.paste(im, (i % col * w, i // col * h))
s.save(sortie, quality=88)
