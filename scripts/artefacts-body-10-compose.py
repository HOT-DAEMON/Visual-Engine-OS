#!/usr/bin/env python3
"""Assemble les rendus « avant » / « après » (scripts/artefacts-body-10-shots.sh) en planches annotées.
Usage : python3 scripts/artefacts-body-10-compose.py <dossier des rendus> <dossier de sortie>   (le dossier des rendus contient avant/ et apres/)"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22); S = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 16)
except OSError: F = S = ImageFont.load_default()

def load(side, name):
    p = os.path.join(src, side, name)
    return Image.open(p).convert('RGB') if os.path.exists(p) else None

def sheet(title, rows, fname, height=620, note=None):
    """rows : liste de (légende, nom de fichier) ; une colonne AVANT et une colonne APRÈS par ligne."""
    cells = []
    for cap, name in rows:
        a, b = load('avant', name), load('apres', name)
        if a is None or b is None: continue
        r = lambda im: im.resize((int(im.width * height / im.height), height))
        cells.append((cap, r(a), r(b)))
    if not cells: return
    W = max(a.width + b.width + 30 for _, a, b in cells) + 20
    H = 70 + sum(height + 50 for _ in cells) + (30 if note else 0)
    img = Image.new('RGB', (W, H), (245, 245, 245)); d = ImageDraw.Draw(img)
    d.text((14, 12), title, fill=(20, 20, 20), font=F)
    if note: d.text((14, 44), note, fill=(90, 90, 90), font=S)
    y = 78 if note else 60
    for cap, a, b in cells:
        d.text((14, y), f'{cap} — AVANT (gauche)  |  APRÈS (droite)', fill=(40, 40, 40), font=S); y += 26
        img.paste(a, (10, y)); img.paste(b, (10 + a.width + 10, y)); y += height + 24
    img.save(os.path.join(out, fname)); print('écrit', fname)


sheet("Main ouverte, DOS vers l'avant — losanges de tendons, articulations MCP, métacarpien du pouce", [(a, f'main-dos-{a}.png') for a in ('veryMuscular', 'adultMale', 'adultFemale', 'child')], '02a-main-dos-avant-apres.png', 420,
      "Avant : rails de tendons sans articulation visible, pouce flottant. Après : losanges dans la paume (non applicables sur l'enfant : palier 2 non atteint).")
sheet("Main ouverte, PAUME vers l'avant — coussinet distal, thénar allongé, pouce écarté", [(a, f'main-paume-{a}.png') for a in ('veryMuscular', 'adultMale', 'adultFemale', 'child')], '02b-main-paume-avant-apres.png', 420,
      "Avant : le pouce se replie en travers de la paume. Après : pouce écarté, coussinet palmaire transversal, thénar plus long.")
sheet("Mains au repos — dos (vue de derrière)", [(a, f'repos-dos-{a}.png') for a in ('muscular', 'adultMale')], '03a-repos-dos-avant-apres.png', 520)
sheet("Mains au repos — face", [(a, f'repos-face-{a}.png') for a in ('muscular', 'adultMale')], '03b-repos-face-avant-apres.png', 520,
      "Le pouce écarté change aussi la pose de repos (≈ 29° de l'index).")
sheet("Tête + corps de face (la tête est le moteur de visage 2D : pas d'arrière de tête)", [(a, f'fig/figure-{a}.png') for a in ('veryMuscular', 'adultMale', 'adultFemale', 'thin')], '01-tete-corps-avant-apres.png', 700,
      "Cadrage buste : les mains n'y apparaissent pas. La planche montre seulement que tête, épaules et torse sont inchangés. obese : image « après » non générée.")

# Comparaison à la référence ref-05 (panneaux dos et paume) : référence | moteur (après)
ref = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'references', 'anatomy', 'ref-05-mains.jpg')).convert('RGB')
panels = [('dos', (130, 0, 285, 286)), ('paume', (285, 0, 435, 286))]
rows = []
for view, box in panels:
    p = load('apres', f'main-{view}-adultMale.png')
    if p is None: continue
    rows.append((view, ref.crop(box), p))
if rows:
    h = 520; W = 40; cells = []
    for view, r, p in rows:
        rr = r.resize((int(r.width * h / r.height), h)); pp = p.resize((int(p.width * h / p.height), h)); cells.append((view, rr, pp)); W = max(W, rr.width + pp.width + 40)
    img = Image.new('RGB', (W, 70 + len(cells) * (h + 50)), (245, 245, 245)); d = ImageDraw.Draw(img)
    d.text((14, 12), 'ref-05 (mannequin) | moteur après — adultMale, main ouverte', fill=(20, 20, 20), font=F)
    d.text((14, 40), "Repères communs : losanges à 0,42 L du poignet, thénar long, coussinet transversal, pouce écarté. Écarts : doigts encore cylindriques, losanges dans le couloir des doigts.", fill=(90, 90, 90), font=S)
    y = 70
    for view, rr, pp in cells:
        d.text((14, y), f'{view} — RÉFÉRENCE (gauche) | MOTEUR (droite)', fill=(40, 40, 40), font=S); y += 26
        img.paste(rr, (10, y)); img.paste(pp, (20 + rr.width, y)); y += h + 24
    img.save(os.path.join(out, '04-comparaison-ref05.png')); print('écrit 04-comparaison-ref05.png')
