"""Planches 01a (figure entière de dos, hôte 7 avant/après + hôte 11 de référence) et 01b (col en gros plan, 3 archétypes). Entrées : /tmp/col/*.png (scripts/body-14/collar-shot.ts). Sorties : artefacts/body-14/01a-*.png, 01b-*.png"""
from plates_common import *
step = {'adultMale': (13.1, 8.3), 'veryMuscular': (14.1, 8.2), 'thin': (11.1, 7.4)}
L = lambda p: Image.open(p).convert('RGB')
# 01a : figure entière (tête, cou, épaules, haut du dos)
ims = [L('/tmp/col/adultMale-h7-flare0.png'), L('/tmp/col/adultMale-h7-flare1.png'), L('/tmp/col/adultMale-h11.png')]
labs = ['hôte 7 (cou fin), ancien profil : marche 13,1 %', 'hôte 7, profil corrigé (neckFlare) : marche 8,3 %', 'hôte 11 (cou normal), inchangé : marche 5,0 %']
w, h = ims[0].size; k = 0.62; cw, ch = int(w * k), int(h * k)
s, d = sheet(cw * 3 + 80, ch + 50); text(d, (20, 8), 'adultMale de dos, tête 3D comprise (gabarit de l’itération 13).', 12)
for i, (im, t) in enumerate(zip(ims, labs)):
    x = 20 + i * (cw + 20); text(d, (x, 28), t, 11, (190, 190, 200)); s.paste(im.resize((cw, ch), Image.LANCZOS), (x, 46))
s.save('artefacts/body-14/01a-col-hote7-figure-entiere.png'); print(s.size)
# 01b : gros plans
rows = ['adultMale', 'veryMuscular', 'thin']; box = None
first = L('/tmp/col/adultMale-h7-flare0.png'); w, h = first.size; box = (int(w * 0.22), int(h * 0.20), int(w * 0.78), int(h * 0.52)); bw, bh = box[2] - box[0], box[3] - box[1]
s, d = sheet(bw * 2 + 60, 3 * (bh + 34) + 30); text(d, (20, 6), 'Col de dos, hôte 7 (cou fin) : à gauche l’ancien profil (neckFlare = 0), à droite le profil corrigé. Marche mesurée (seuil 8,5 %).', 11)
for r, a in enumerate(rows):
    y = 26 + r * (bh + 34)
    for c, f in enumerate((0, 1)):
        x = 20 + c * (bw + 20); text(d, (x, y), f"{a} : {'ancien' if f == 0 else 'corrigé'} — marche {step[a][f]:.1f} %", 11, (190, 190, 200)); s.paste(L(f'/tmp/col/{a}-h7-flare{f}.png').crop(box), (x, y + 18))
s.save('artefacts/body-14/01b-col-hote7-gros-plans.png'); print(s.size)
