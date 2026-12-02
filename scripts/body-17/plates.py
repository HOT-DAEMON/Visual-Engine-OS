"""Itération 17 : planches de artefacts/body-17. Usage : plates.py <dossier des rendus> <sortie>. Lit les .jsonl produits par scripts/artefacts-body-17.sh."""
import json, sys
from PIL import Image, ImageDraw, ImageFont
D, OUT = sys.argv[1], sys.argv[2]
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 17); FS = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
except OSError: F = FS = ImageFont.load_default()
shots = {(s['arch'], s['seed'], s['yaw'], s['neckForward'] > 0): s for s in map(json.loads, open(f'{D}/shots.jsonl'))}
def cell(path, label, size, crop=(120, 0, 760, 700)):
    im = Image.open(path).convert('RGB').crop(crop).resize(size); d = ImageDraw.Draw(im); w = d.textlength(label, font=F) + 12
    d.rectangle((0, 0, w, 26), fill=(0, 0, 0)); d.text((6, 3), label, fill=(255, 255, 255), font=F); return im
def sheet(rows, size, path, title):
    W = size[0] * len(rows[0]); H = (size[1]) * len(rows) + 34; img = Image.new('RGB', (W, H), (30, 30, 36)); ImageDraw.Draw(img).text((8, 7), title, fill=(255, 255, 255), font=F)
    for r, row in enumerate(rows):
        for c, im in enumerate(row): img.paste(im, (c * size[0], 34 + r * size[1]))
    img.save(path)
fmt = lambda s: f"écart épaule-oreille {s['dxAcromionMinusPorion_h']:+.3f} h"
# 01 : adultMale hôtes 11 et 3, profil, avant / après
rows = []
for seed, tag in ((11, '0'), (3, '0')):
    pass
size = (480, 525)
r0 = [cell(f'{D}/adultMale-0.png', 'AVANT hôte 11 · ' + fmt(shots[('adultMale', 11, 90, False)]), size), cell(f'{D}/adultMale-auto.png', f"APRÈS hôte 11 · neckForward {shots[('adultMale', 11, 90, True)]['neckForward']} h · " + fmt(shots[('adultMale', 11, 90, True)]), size)]
r1 = [cell(f'{D}/h3-90-0.png', 'AVANT hôte 3 · ' + fmt(shots[('adultMale', 3, 90, False)]), size), cell(f'{D}/h3-90-auto.png', f"APRÈS hôte 3 · neckForward {shots[('adultMale', 3, 90, True)]['neckForward']} h · " + fmt(shots[('adultMale', 3, 90, True)]), size)]
sheet([r0, r1], size, f'{OUT}/01-adultmale-profil-avant-apres.png', 'adultMale de profil (90°) · cercle blanc = porion (conduit auditif), croix jaune = acromion, tirets = pivot de la tête')
# 02 : six archétypes
names = ['baby', 'child', 'teenFemale', 'adultMale', 'obese', 'elderMale']; size = (300, 328)
rows = [[cell(f'{D}/{n}-0.png', f"{n} avant {shots[(n, 11, 90, False)]['dxAcromionMinusPorion_h']:+.3f}", size) for n in names], [cell(f'{D}/{n}-auto.png', f"après {shots[(n, 11, 90, True)]['dxAcromionMinusPorion_h']:+.3f} (fwd {shots[(n, 11, 90, True)]['neckForward']})", size) for n in names]]
sheet(rows, size, f'{OUT}/02-six-archetypes-profil.png', 'Six archétypes, hôte 11, profil · écart acromion − porion en hauteurs de tête (< 0 = épaule devant l\'oreille)')
# 03 : tête entière à 45°, 90°, 135° (hôte 3 adultMale)
size = (420, 460)
rows = [[cell(f'{D}/h3-45-0.png', 'AVANT 45°', size), cell(f'{D}/h3-90-0.png', 'AVANT 90°', size), cell(f'{D}/h3-135-0.png', 'AVANT 135°', size)], [cell(f'{D}/h3-45-auto.png', 'APRÈS 45°', size), cell(f'{D}/h3-90-auto.png', 'APRÈS 90°', size), cell(f'{D}/h3-135-auto.png', 'APRÈS 135°', size)]]
sheet(rows, size, f'{OUT}/03-tete-entiere-45-90-135.png', 'adultMale hôte 3 : tête entière, cou et épaule, avant / après neckForward auto')
# 04 : tableau chiffré des 13 archétypes × 3 hôtes (écart) + bord plat à 90° (hôte 11)
ear = [json.loads(l) for l in open(f'{D}/ear-shoulder.jsonl')]; nt0 = {(r['arch'], r['seed']): r for r in map(json.loads, open(f'{D}/necktop-90-avant.jsonl'))}; nt1 = {(r['arch'], r['seed']): r for r in map(json.loads, open(f'{D}/necktop-90.jsonl'))}
archs = []
for r in ear:
    if r['arch'] not in archs: archs.append(r['arch'])
img = Image.new('RGB', (1000, 40 + 26 * (len(archs) + 1)), (30, 30, 36)); d = ImageDraw.Draw(img)
hdr = ['archétype', 'écart avant h3', 'h11', 'h42', 'neckForward h11', 'bord plat 90° h11 avant → après', 'h3 avant → après']
xs = [10, 160, 290, 380, 470, 650, 880]
for x, t in zip(xs, hdr): d.text((x, 8), t, fill=(255, 220, 120), font=FS)
for i, a in enumerate(archs):
    y = 40 + 26 * i; z = {r['seed']: r for r in ear if r['arch'] == a}
    off = lambda r: (r['acromionR']['z'] + r['porionZ_px']) / (r['porionZ_px'] / r['zPorion_U'])
    vals = [a, f"{off(z[3]):+.3f}", f"{off(z[11]):+.3f}", f"{off(z[42]):+.3f}", f"{-off(z[11]):.3f}", f"{nt0[(a, 11)]['maxRun']} → {nt1[(a, 11)]['maxRun']} px (seuil 8)", f"{nt0[(a, 3)]['maxRun']} → {nt1[(a, 3)]['maxRun']} px"]
    for x, t in zip(xs, vals): d.text((x, y), t, fill=(235, 235, 235), font=FS)
img.save(f'{OUT}/04-tableau-13-archetypes.png')
