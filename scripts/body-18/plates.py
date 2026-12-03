"""Itération 18 : planches de artefacts/body-18. Usage : plates.py <dossier des rendus> <sortie>. Lit shots.jsonl, full.jsonl, ear-shoulder.jsonl, tint.jsonl, necktop-*.jsonl produits par scripts/artefacts-body-18.sh."""
import json, sys
from PIL import Image, ImageDraw, ImageFont
D, OUT = sys.argv[1], sys.argv[2]
FP = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
try: F = ImageFont.truetype(FP, 16); FS = ImageFont.truetype(FP, 13)
except OSError: F = FS = ImageFont.load_default()
J = lambda n: [json.loads(l) for l in open(f'{D}/{n}')]
shots = {}
for s in J('shots.jsonl'): shots[(s['arch'], s['seed'], s['yaw'], s['headYaw'] == s['yaw'] and s['yaw'] not in (0, 180), s['neckForward'])] = s
def find(arch, seed, yaw, old, fwd):
    for k, v in shots.items():
        if k[:4] == (arch, seed, yaw, old) and abs(k[4] - fwd) < 0.004: return v
    raise KeyError((arch, seed, yaw, old, fwd))
def cell(path, label, size, crop=(150, 0, 700, 660), sub=None):
    im = Image.open(path).convert('RGB').crop(crop).resize(size); d = ImageDraw.Draw(im); w = d.textlength(label, font=F) + 12
    d.rectangle((0, 0, w, 24), fill=(0, 0, 0)); d.text((6, 3), label, fill=(255, 255, 255), font=F)
    if sub: w2 = d.textlength(sub, font=FS) + 12; d.rectangle((0, size[1] - 22, w2, size[1]), fill=(0, 0, 0)); d.text((6, size[1] - 19), sub, fill=(255, 235, 120), font=FS)
    return im
def sheet(rows, size, path, title):
    W = size[0] * max(len(r) for r in rows); H = size[1] * len(rows) + 34; img = Image.new('RGB', (W, H), (30, 30, 36)); ImageDraw.Draw(img).text((8, 8), title, fill=(255, 255, 255), font=F)
    for r, row in enumerate(rows):
        for c, im in enumerate(row): img.paste(im, (c * size[0], 34 + r * size[1]))
    img.save(path)
gp = lambda s: f"écart oreille-acromion {s['earAcromionGap_h']:+.3f} h"
# 01 orientation
size = (550, 660)
r = []
for seed in (11, 3):
    so, sf = find('adultMale', seed, 90, True, 0), find('adultMale', seed, 90, False, 0)
    r.append([cell(f'{D}/h{seed}-old.png', f'ANCIEN hôte {seed} · tête lacet {so["headYaw"]}°', size, sub='face à gauche, creux sternal (rouge) à droite'), cell(f'{D}/h{seed}-fix.png', f'CORRIGÉ hôte {seed} · tête lacet {sf["headYaw"]}°', size, sub='face et creux sternal du même côté · ' + gp(sf))])
sheet(r, size, f'{OUT}/01-orientation-tete-corps-90.png', 'adultMale de profil (corps lacet 90°) · rouge = creux sternal (avant du corps), cyan = sacrum, blanc = porion, jaune = acromion + ligne de plomb')
# 02 tête entière 45 / 90 / 135
size = (440, 528); r = []
for old in (True, False):
    row = []
    for y in (45, 90, 135):
        if y == 90: p = f'{D}/h3-{"old" if old else "fix"}.png'
        else: p = f'{D}/h3-{y}-{"old" if old else "fix"}.png'
        row.append(cell(p, f'{"ANCIEN" if old else "CORRIGÉ"} {y}°', size, crop=(150, 0, 700, 660)))
    r.append(row)
sheet(r, size, f'{OUT}/02-tete-entiere-45-90-135.png', 'adultMale hôte 3 : tête entière, cou et épaule, ancienne orientation (haut) / corrigée (bas)')
# 03 recul de la tête
size = (440, 528)
cells = []
for arch, ms in (('adultMale', ('0', 'auto', 'plumb')), ('elderMale', ('0', 'auto'))):
    for m in ms:
        pth = f'{D}/{"h11" if arch == "adultMale" else "el"}-m{m}.png'
        s = [v for k, v in shots.items() if k[0] == arch and k[1] == 11 and k[2] == 90 and not k[3] and (abs(k[4]) < 0.004 if m == '0' else abs(k[4]) > 0.004)]
        s = sorted(s, key=lambda v: v['neckForward'])
        s = s[0] if m == '0' else (s[0] if m == 'auto' and arch == 'elderMale' else (s[0] if m == 'auto' else s[-1]))
        label = {'0': 'recul 0', 'auto': 'auto', 'plumb': 'plumb'}[m]
        cells.append(cell(pth, f'{arch} · {label} {s["neckForward"]:.3f} h', size, sub=gp(s)))
sheet([cells[:3], cells[3:]], size, f'{OUT}/03-recul-de-la-tete.png', 'Recul de la tête vers l\'arrière du corps (neckForward) : 0 · auto (bord de la bande normale, 2,5 cm) · plumb (oreille à l\'aplomb de l\'acromion, ligne jaune)')
# 04 tableau 13 archétypes
ear = J('ear-shoulder.jsonl'); nt = {}
for yw in (45, 90, 135):
    for x in J(f'necktop-{yw}.jsonl'): nt[(x['arch'], x['seed'], yw)] = x['maxRun']
archs = []
for x in ear:
    if x['arch'] not in archs: archs.append(x['arch'])
cols = ['archétype', 'écart D (h)', 'cm si h=22', 'écart G (h)', 'bande', 'recul auto (h)', 'après (h)', 'bord plat max 45°', '90°', '135°']; xs = [10, 160, 255, 345, 435, 500, 615, 705, 850, 920]
img = Image.new('RGB', (1000, 44 + 26 * (len(archs) + 1)), (30, 30, 36)); d = ImageDraw.Draw(img)
d.text((8, 6), 'Écart oreille – acromion (identique sur les hôtes 3, 11, 42) et bord plat du haut du cou (max sur hôtes 3 et 11, seuil 8 px)', fill=(255, 255, 255), font=FS)
for x, c in zip(xs, cols): d.text((x, 28), c, fill=(255, 235, 120), font=FS)
for i, a in enumerate(archs):
    e = [v for v in ear if v['arch'] == a and v['seed'] == 11][0]; y = 54 + 26 * i
    vals = [a, f"{e['gapR_h']:+.3f}", f"{e['gapR_cm_if_h22']:+.1f}", f"{e['gapL_h']:+.3f}", 'oui' if e['bandOkR'] else 'NON', f"{e['autoShift_h']:.3f}", f"{e['gapR_after_auto']:+.3f}", *[str(max(nt[(a, h, yw)] for h in (3, 11))) + ' px' for yw in (45, 90, 135)]]
    for x, v in zip(xs, vals): d.text((x, y), v, fill=(255, 255, 255) if v != 'NON' else (255, 120, 120), font=FS)
img.save(f'{OUT}/04-tableau-13-archetypes.png')
# 05 teinte
tint = J('tint.jsonl'); img = Image.new('RGB', (1000, 60 + 22 * (len(tint) + 2)), (30, 30, 36)); d = ImageDraw.Draw(img)
d.text((8, 6), 'Écart de teinte visage / corps (ΔE76, seuil 3) hors vue de face : fenêtre de joue (visage) et fenêtre du haut du cou sous le menton (corps)', fill=(255, 255, 255), font=FS)
for x, c in zip((10, 180, 260, 340, 430, 600, 770), ['archétype', 'hôte', 'lacet', 'skinAnchor', 'ΔE76', 'visage RGB', 'corps RGB']): d.text((x, 30), c, fill=(255, 235, 120), font=FS)
for i, t in enumerate(tint):
    y = 52 + 22 * i; col = (255, 255, 255) if t['ok'] else (255, 120, 120)
    for x, v in zip((10, 180, 260, 340, 430, 600, 770), [t['arch'], t['seed'], f"{t['yaw']}°", 'oui' if t['anchor'] else 'non', f"{t['dE76']:.2f}" + ('' if t['ok'] else '  > 3'), str(t['face']), str(t['body'])]): d.text((x, y), str(v), fill=col, font=FS)
img.save(f'{OUT}/05-teinte-profil.png')
# 06 figures entières
names = [('ANCIEN 90°', 'full-90-old.png'), ('CORRIGÉ 45°', 'full-45.png'), ('CORRIGÉ 90°', 'full-90.png'), ('CORRIGÉ 135°', 'full-135.png')]
ims = [cell(f'{D}/{p}', t, (380, 380), crop=(0, 0, 760, 760)) for t, p in names]
out = Image.new('RGB', (380 * 4, 380 + 34), (30, 30, 36)); ImageDraw.Draw(out).text((8, 8), 'adultMale hôte 11 : tête + buste, orientation corrigée (peau ancrée, cou penché 1)', fill=(255, 255, 255), font=F)
for i, im in enumerate(ims): out.paste(im, (i * 380, 34))
out.save(f'{OUT}/06-figures-entieres.png')
