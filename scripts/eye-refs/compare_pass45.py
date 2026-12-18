"""Planches de la passe 45 : `python3 scripts/eye-refs/compare_pass45.py [dossier]` après `scripts/artefacts-eyes-pass45.ts`.
Têtes et gros plans avant / après (même graine), âge 20 / 45 / 80, matrice usure × humidité, décentrage nasal de la pupille."""
import json, sys
from PIL import Image, ImageDraw
D = sys.argv[1] if len(sys.argv) > 1 else 'artefacts/eyes-pass45'
SEEDS = [1, 3, 8, 12, 23, 36]
def label(im, text):
    d = ImageDraw.Draw(im); d.rectangle([0, 0, 8 + 7 * len(text), 18], fill=(255, 255, 255)); d.text((4, 3), text, fill=(0, 0, 0)); return im
def grid(tiles, cols, name, w, h):
    rows = (len(tiles) + cols - 1) // cols; out = Image.new('RGB', (cols * w, rows * h), (244, 237, 230))
    for i, t in enumerate(tiles): out.paste(t.resize((w, h)), ((i % cols) * w, (i // cols) * h))
    out.save(f'{D}/{name}.png'); return out
# têtes : ligne = graine, colonnes = avant | apres
grid([label(Image.open(f'{D}/tete-{s}-{m}.png').convert('RGB').crop((150, 120, 850, 880)), f'{m} {s}') for s in SEEDS for m in ('avant', 'apres')], 4, 'planche-tetes', 350, 380)
grid([label(Image.open(f'{D}/gros-{s}-{m}.png').convert('RGB'), f'{m} {s}') for s in SEEDS for m in ('avant', 'apres')], 2, 'planche-gros', 480, 360)
grid([label(Image.open(f'{D}/age-{a}.png').convert('RGB'), f'age {a}') for a in (20, 45, 80)], 3, 'planche-age', 480, 360)
grid([label(Image.open(f'{D}/matrice-w{w}-m{m}.png').convert('RGB'), f'usure {w} / humidite {m}') for w in (0, 0.5, 1) for m in (0, 0.5, 1)], 3, 'planche-matrice', 480, 360)
grid([label(Image.open(f'{D}/decentre-{x}.png').convert('RGB'), f'decentre x={x / 1000}') for x in (0, 35, 70)], 3, 'planche-decentre', 480, 360)
print('ok')
