#!/usr/bin/env python3
"""Passe 37 — planches de preuve (artefacts/eyes-pass37) à partir de rapport.json et raw/*.png produits par scripts/artefacts-eyes-pass37.ts."""
import json, cv2, numpy as np
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
D = 'artefacts/eyes-pass37'; R = json.load(open(f'{D}/rapport.json'))
S = R['seuils']
# 01 détecteur durci
fig, ax = plt.subplots(1, 2, figsize=(12, 4.2), gridspec_kw={'width_ratios': [1.5, 1]})
names, vals, cols = [], [], []
for k, v in R['references']['yeux'].items(): names.append('réf ' + k); vals.append(v['radialAmp']); cols.append('#7f8c8d')
for k, v in R['moteur'].items(): names.append('moteur ' + k); vals.append(v['radialAmp']); cols.append('#2471a3')
for k, v in R['detecteur'].items(): names.append('nul ' + k[-2:]); vals.append(v['sansFibres']['radialAmp']); cols.append('#c0392b')
ax[0].bar(range(len(vals)), vals, color=cols); ax[0].set_yscale('log'); ax[0].set_xticks(range(len(vals))); ax[0].set_xticklabels(names, rotation=90, fontsize=6)
ax[0].axhline(S['FIBRE_AMP_FLOOR'], color='#27ae60', ls='--', label=f"plancher {S['FIBRE_AMP_FLOOR']}"); ax[0].axhline(S['FIBRE_AMP_MAX'], color='#e67e22', ls='--', label=f"plafond {S['FIBRE_AMP_MAX']}")
ax[0].set_ylabel('amplitude des stries radiales (niveaux de luminance)'); ax[0].set_title('Détecteur durci : références (gris), moteur (bleu), iris sans fibres (rouge)'); ax[0].legend(fontsize=8)
a = cv2.imread(f'{D}/raw/iris-avec-fibres.png'); b = cv2.imread(f'{D}/raw/iris-sans-fibres.png')
def crop(m): h, w = m.shape[:2]; return cv2.resize(m[int(h * .08):int(h * .92), int(w * .25):int(w * .75)], (330, 330), interpolation=cv2.INTER_AREA)
t = np.hstack([crop(a), crop(b)]); cv2.putText(t, 'avec fibres', (6, 20), cv2.FONT_HERSHEY_SIMPLEX, .55, (0, 0, 220), 1); cv2.putText(t, 'sans fibres (contrôle nul)', (336, 20), cv2.FONT_HERSHEY_SIMPLEX, .55, (0, 0, 220), 1)
ax[1].imshow(cv2.cvtColor(t, cv2.COLOR_BGR2RGB)); ax[1].axis('off'); ax[1].set_title('Iris de contrôle (graine 22)')
plt.tight_layout(); plt.savefig(f'{D}/01-detecteur-fibres-durci.png', dpi=130); plt.close()
# 02 têtes entières + 03 gros plans
tags = ['12-ombre', '23-ombre', '41-ombre', '12-cel', '23-cel', '41-cel']
def cap(img, text, y=22):
    cv2.putText(img, text, (6, y), cv2.FONT_HERSHEY_SIMPLEX, .5, (0, 0, 200), 1, cv2.LINE_AA); return img
tiles = []
for t_ in tags:
    im = cv2.resize(cv2.imread(f'{D}/raw/tete-{t_}.png'), (420, 420), interpolation=cv2.INTER_AREA); v = R['tetes'][t_]
    cap(im, f"{t_}  yeux ok={[y['ok'] for y in v['yeux']]}"); tiles.append(im)
cv2.imwrite(f'{D}/02-tetes-entieres.png', np.vstack([np.hstack(tiles[:3]), np.hstack(tiles[3:])]))
zs = []
for t_ in tags:
    c = R['tetes'][t_]['crop800']; k = 5; im = cv2.imread(f'{D}/raw/zoom-{t_}.png')
    x, y, w, h = [int(v * k) for v in (c['x'], c['y'], c['w'], c['h'])]; cr = im[max(0, y):y + h, max(0, x):x + w]
    cr = cv2.resize(cr, (640, int(640 * cr.shape[0] / cr.shape[1])), interpolation=cv2.INTER_AREA); zs.append(cap(cr, t_))
H = min(z.shape[0] for z in zs); zs = [z[:H] for z in zs]
cv2.imwrite(f'{D}/03-gros-plans-yeux.png', np.vstack([np.hstack(zs[:2]), np.hstack(zs[2:4]), np.hstack(zs[4:])]))
# 04 constats : teinte et reflets
fig, ax = plt.subplots(1, 2, figsize=(11, 3.8)); T = R['teinte']
ax[0].hist(T['valeurs'], bins=12, color='#8e44ad'); ax[0].axvline(T['dHueDegres']['mediane'], color='k', ls='--', label=f"médiane {T['dHueDegres']['mediane']}°"); ax[0].axvline(T['dHueDegres']['p90'], color='r', ls='--', label=f"p90 {T['dHueDegres']['p90']}°")
ax[0].set_title('Écart de teinte : ombre cel de la tête / encre de paupière'); ax[0].set_xlabel('degrés'); ax[0].legend(fontsize=8)
h = R['highlight']; ax[1].bar(['différents', 'identiques'], [h['rendusDifferents'], h['rendusIdentiques']], color=['#27ae60', '#7f8c8d']); ax[1].set_title('hair.highlight 0 → 1 : rendu changé (graines 1 à 14)')
plt.tight_layout(); plt.savefig(f'{D}/04-constats-teinte-highlight.png', dpi=130); plt.close()
print('planches écrites')
