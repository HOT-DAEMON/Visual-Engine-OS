#!/usr/bin/env python3
"""Passe 35 : planches de artefacts/eyes-pass35 à partir de raw/ + rapport.json (`npx tsx scripts/artefacts-eyes-pass35.ts` d'abord).
01 : EYE-04O, cv de la variation angulaire des fibres, références contre moteur. 02 : profil par secteur (références / moteur). 03 : têtes entières. 04 : yeux des têtes (x3)."""
import json
import numpy as np
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from PIL import Image
D = 'artefacts/eyes-pass35'
R = json.load(open(f'{D}/rapport.json'))
ref = R['secteurs']['references']; mot = R['secteurs']['moteur']
rc = [v['cv'] for v in ref.values()]; mc = [m['cv'] for m in mot]
fig, ax = plt.subplots(figsize=(9, 4.2))
ax.boxplot([rc, mc], tick_labels=[f'références (n={len(rc)})', f'moteur, yeux standards (n={len(mc)})'], widths=0.5)
for i, v in enumerate((rc, mc), 1): ax.scatter(np.full(len(v), i) + np.linspace(-0.12, 0.12, len(v)), v, s=22, zorder=3)
ax.set_ylabel('cv de l\'énergie des fibres par secteur de 15°'); ax.set_title('EYE-04O : variation angulaire des fibres, références / moteur (pupille et reflets exclus)', fontsize=10)
fig.tight_layout(); fig.savefig(f'{D}/01-variation-angulaire-cv.png', dpi=110); plt.close(fig)
fig, axs = plt.subplots(1, 2, figsize=(11, 4), sharey=False)
x = np.arange(15, 165, 15) + 7.5
for k, v in ref.items(): axs[0].plot(x, np.array(v['sectors']) / np.mean(v['sectors']), marker='o', lw=1, label=k)
for m in mot: axs[1].plot(x, np.array(m['sectors']) / np.mean(m['sectors']), lw=1, alpha=0.7)
for a, t in zip(axs, ('références (10 iris)', 'moteur (12 yeux standards)')): a.axhline(1, c='k', lw=0.6); a.set_title(t); a.set_xlabel('angle écran (°), moitié basse'); a.set_ylim(0, 2.4)
axs[0].set_ylabel('énergie des fibres / moyenne'); axs[0].legend(fontsize=6, ncol=2)
fig.tight_layout(); fig.savefig(f'{D}/02-profils-par-secteur.png', dpi=110); plt.close(fig)
heads = [Image.open(f'{D}/raw/tete-{s}.png').crop((200, 130, 600, 680)) for s in (7, 12, 23, 41)]
w, h = heads[0].size; sh = Image.new('RGB', (w * 4, h), 'white')
for i, im in enumerate(heads): sh.paste(im, (i * w, 0))
sh.save(f'{D}/03-tetes-entieres.png')
