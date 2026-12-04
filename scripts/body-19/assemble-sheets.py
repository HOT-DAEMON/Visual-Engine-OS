"""Itération 19 : assemble les images brutes d'une planche (/tmp/art19/<planche>/ + <planche>.json) en une planche PNG légendée dans artefacts/body-19/.
Usage : python3 assemble-sheets.py <planche> <titre> <colonnes> [recadrage x0,y0,x1,y1 en fractions]"""
import json, sys
from PIL import Image, ImageDraw, ImageFont
sheet, title, cols = sys.argv[1], sys.argv[2], int(sys.argv[3])
crop = [float(v) for v in sys.argv[4].split(',')] if len(sys.argv) > 4 else [0, 0, 1, 1]
items = json.load(open(f'/tmp/art19/{sheet}.json'))
try:
    F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 17); FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
except Exception:
    F = FB = ImageFont.load_default()
cell_w = 640
ims = []
for it in items:
    im = Image.open(f'/tmp/art19/{sheet}/{it["file"]}').convert('RGB'); w, h = im.size
    im = im.crop((int(w*crop[0]), int(h*crop[1]), int(w*crop[2]), int(h*crop[3]))); s = cell_w / im.width; im = im.resize((cell_w, int(im.height*s)))
    ims.append((im, it))
cell_h = max(i.height for i, _ in ims); cap_h = 30 + 24 * max(len(it['lines']) for _, it in ims)
rows = (len(ims) + cols - 1) // cols
W, H = cols * cell_w, 60 + rows * (cell_h + cap_h)
out = Image.new('RGB', (W, H), (24, 27, 38)); d = ImageDraw.Draw(out); d.text((16, 16), title, font=FB, fill=(240, 240, 240))
for k, (im, it) in enumerate(ims):
    x, y = (k % cols) * cell_w, 60 + (k // cols) * (cell_h + cap_h)
    out.paste(im, (x, y)); d.text((x + 10, y + cell_h + 6), it['caption'], font=F, fill=(255, 230, 150))
    for j, l in enumerate(it['lines']): d.text((x + 10, y + cell_h + 30 + 24 * j), l, font=F, fill=(210, 210, 215))
out.save(f'/home/claude/Visual-Engine-OS/artefacts/body-19/{sheet}.png'); print(out.size)
