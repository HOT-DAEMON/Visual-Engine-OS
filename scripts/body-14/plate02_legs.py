"""Planche 02 : jambes saines / fissure de 4 px. Entrée : /tmp/legs/{healthy,cracked4px}.rgba (scripts/body-14/legs-plate.ts). Sortie : artefacts/body-14/02-*.png"""
import json, sys
from plates_common import *
m = json.loads(sys.argv[1]); w, h, crack, S = m['w'], m['h'], m['crackRow'], 2
ims = [rgba_over_bg(f'/tmp/legs/{n}.rgba', w, h).resize((w * S, h * S), Image.NEAREST) for n in ('healthy', 'cracked4px')]
W, H = w * S * 2 + 60, h * S + 150; s, d = sheet(W, H)
t = [('adultMale, jambes seules : saine', f"trous translucides {m['healthy']['holes']}", f"creux de couverture {m['healthy']['dipLeftImage']} / {m['healthy']['dipRightImage']} (seuil 0,88)"),
     ('même corps, fissure de 4 px au genou', f"trous translucides {m['cracked4px']['holes']} : l'ancien critère ne voit rien", f"creux {m['cracked4px']['dipLeftImage']} / {m['cracked4px']['dipRightImage']} : échoue")]
for i, (im, (a, b, c)) in enumerate(zip(ims, t)):
    x = 20 + i * (w * S + 20); s.paste(im, (x, 70)); text(d, (x, 6), a, 12); text(d, (x, 24), b, 10, (190, 190, 200)); text(d, (x, 40), c, 10, (190, 190, 200))
x = 20 + w * S + 20; y = 70 + crack * S
d.line([(x - 8, y), (x + w * S + 8, y)], fill=(255, 70, 70), width=1); text(d, (x + 6, y - 38), f'fissure, rangée {crack}', 10, (255, 120, 120))
text(d, (20, H - 60), "Image de droite = jambe gauche du personnage vue de face (rendu sans bras, 520 px de haut).", 10, (190, 190, 200))
text(d, (20, H - 44), "Mesures : scripts/body-14/legs-plate.ts · test : tests/body-14.test.ts", 10, (190, 190, 200))
s.save('artefacts/body-14/02-jambes-fissure-critere-continuite.png'); print(s.size)
