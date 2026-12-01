"""Outils communs des planches de l'itération 14 (Pillow). Les dumps .rgba viennent des scripts tsx de scripts/body-14/."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
BGC = (59, 65, 87)
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def font(n=12): return ImageFont.truetype(F, n)
def rgba_over_bg(path, w, h):
    a = np.fromfile(path, np.uint8).reshape(h, w, 4); im = Image.fromarray(a, 'RGBA'); bg = Image.new('RGBA', (w, h), BGC + (255,)); bg.alpha_composite(im); return bg.convert('RGB')
def sheet(w, h): s = Image.new('RGB', (w, h), (20, 20, 24)); return s, ImageDraw.Draw(s)
def text(d, xy, t, n=12, fill=(235, 235, 235)): d.text(xy, t, fill=fill, font=font(n))
