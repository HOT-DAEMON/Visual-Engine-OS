#!/usr/bin/env python3
"""Passe 36 — planches de preuve (artefacts/eyes-pass36) à partir de rapport.json et raw/*.png produits par scripts/artefacts-eyes-pass36.ts."""
import json, cv2, numpy as np
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
D = 'artefacts/eyes-pass36'; R = json.load(open(f'{D}/rapport.json'))
ang = [15 + 15 * k + 7.5 for k in range(10)]
# 01 biais
fig, ax = plt.subplots(1, 2, figsize=(11, 4)); 
for name, c in zip(R['biais'], ['#c0392b', '#2471a3', '#7d6608']): ax[0].plot(ang, R['biais'][name]['profilMoyen'], marker='o', label=f"{name}  (rapport {R['biais'][name]['ratioGeo']})", color=c)
ax[0].axhline(1, color='#888', lw=.8); ax[0].set_xlabel("angle (deg, 90 = bas)"); ax[0].set_ylabel("énergie des fibres / moyenne"); ax[0].set_title("Biais angulaire : il suit la lumière"); ax[0].legend(fontsize=8)
refs = R['croissance']['references']; ids = [k for k, v in refs.items() if v['radiusPx'] >= 60]; g = [refs[k]['growth'] for k in ids]
ax[1].bar(ids, g, color='#7f8c8d'); ax[1].axhline(1, color='#888', lw=.8)
for lab, c in (('sans', '#27ae60'), ('rate 0,5', '#f39c12'), ('rate 1', '#c0392b')): ax[1].axhline(R['croissance'][lab], color=c, ls='--', label=f"contrôle moteur, ramification {lab}")
ax[1].set_title("Croissance de densité des fibres (ρ 0,90 / 0,50)"); ax[1].set_ylabel("growth"); ax[1].legend(fontsize=7); plt.tight_layout(); plt.savefig(f'{D}/01-biais-et-croissance.png', dpi=130); plt.close()
# 02 iris de contrôle
names = ['a_sans', 'b_relief05', 'c_relief1', 'd_ramif', 'e_les_deux']; tiles = []
for n in names:
    b = cv2.imread(f'{D}/raw/iris-{n}.png'); h, w = b.shape[:2]; c = b[int(h * .06):int(h * .94), int(w * .22):int(w * .78)]; c = cv2.resize(c, (360, 360), interpolation=cv2.INTER_AREA)
    corr = R['relief'][n]['corr330_150']; cv2.putText(c, f'{n}  corr={corr}', (6, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 220), 1); tiles.append(c)
cv2.imwrite(f'{D}/02-iris-controle-relief-ramification.png', np.hstack(tiles))
# 03 têtes entières + gros plans des yeux : sans détail / détail seul / détail + relief + ramifications
blocks = []
WIN = {12: (1750, 1150), 23: (1900, 1250)}   # (y, x) du coin haut-gauche du gros plan, en px du rendu 4000 px
for s in (12, 23):
    head = cv2.resize(cv2.imread(f'{D}/raw/tete-{s}-atomes.png'), (360, 360), interpolation=cv2.INTER_AREA); cv2.putText(head, f'graine {s} (tete entiere, atomes)', (6, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 220), 1)
    col = []
    for v, lab in (('base', 'sans detail'), ('detail', 'detail seul'), ('atomes', 'detail + relief 0,5 + ramification 0,5')):
        z = cv2.imread(f'{D}/raw/zoom-{s}-{v}.png'); e = cv2.resize(z[WIN[s][0]:WIN[s][0] + 400, WIN[s][1]:WIN[s][1] + 1000], (600, 240), interpolation=cv2.INTER_AREA); cv2.putText(e, lab, (6, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 0, 220), 1); col.append(e)
    col = np.vstack(col); pad = np.full((col.shape[0], 360, 3), 245, np.uint8); pad[:360] = head; blocks.append(np.hstack([pad, col]))
cv2.imwrite(f'{D}/03-tetes-entieres-yeux.png', np.vstack(blocks))
# 05 frange graine 7
b = cv2.imread(f'{D}/raw/tete-7-base.png'); h, w = b.shape[:2]; fr = b[int(h * .29):int(h * .44), int(w * .27):int(w * .73)]; fr = cv2.resize(fr, (1000, int(1000 * fr.shape[0] / fr.shape[1])), interpolation=cv2.INTER_AREA)
cv2.putText(fr, f"graine 7 : {R['frange7']['fragments']} fragments de reflet cel sur {R['frange7']['bands']} bandes (defaut hair-lock.ts:114)", (8, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 0, 220), 1); cv2.imwrite(f'{D}/04-frange-graine7-defaut.png', fr)
print('ok')
