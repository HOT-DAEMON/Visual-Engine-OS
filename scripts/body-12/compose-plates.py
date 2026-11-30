"""Assemble les planches de artefacts/body-12 à partir des rendus de `shot-set.ts` (avant-*, apres-*, hote-*) : python3 scripts/body-12/compose-plates.py <dossier des rendus> <sortie>."""
import sys
from PIL import Image, ImageDraw, ImageFont
src, out = (sys.argv + ['/tmp/b12/art', 'artefacts/body-12'])[1:3]
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 22)
def lab(im, t):
    d = ImageDraw.Draw(im); d.rectangle((0, 0, im.width, 34), fill=(20, 20, 28)); d.text((10, 5), t, fill=(255, 255, 255), font=F); return im
ld = lambda n: Image.open(f'{src}/{n}.png').convert('RGB')
for a in ['baby', 'toddler', 'child', 'adultMale']:
    box = (129, 321, 579, 514); tiles = [lab(ld(f'{p}-{a}').crop(box).resize((720, 309), Image.LANCZOS), f'{t} — {a}') for p, t in [('avant', 'AVANT (itération 11)'), ('apres', 'APRÈS (itération 12)')]]
    c = Image.new('RGB', (1450, 309), (255, 255, 255)); c.paste(tiles[0], (0, 0)); c.paste(tiles[1], (730, 0)); c.save(f'{out}/01-col-cou-epaules-{a}.png')
names = ['baby', 'toddler', 'child', 'teenFemale', 'adultMale', 'veryMuscular', 'elderFemale']
sheet = Image.new('RGB', (420 * 4, 336 * 2), (255, 255, 255))
for i, a in enumerate(names): sheet.paste(lab(ld(f'apres-{a}').crop((100, 0, 800, 560)).resize((420, 336), Image.LANCZOS), a), ((i % 4) * 420, (i // 4) * 336))
sheet.save(f'{out}/02-tete-de-dos-7-archetypes-apres.png')
for a in ['baby', 'adultMale']:
    c = Image.new('RGB', (1410, 620), (255, 255, 255))
    for i, (p, t) in enumerate([('avant', 'AVANT'), ('apres', 'APRÈS')]): c.paste(lab(ld(f'{p}-{a}').crop((100, 0, 800, 620)), f'{t} — {a}'), (i * 710, 0))
    c.save(f'{out}/03-tete-complete-avant-apres-{a}.png')
s = Image.new('RGB', (460 * 3 + 20, 407), (255, 255, 255))
for i, cut in enumerate((0, 30, 60)): s.paste(lab(ld(f'hote-{cut}-baby').crop((100, 0, 800, 620)).resize((460, 407), Image.LANCZOS), f'baby · cou hôte −{cut} %'), (i * 470, 0))
s.save(f'{out}/04-cou-de-l-hote-baby.png')
