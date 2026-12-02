"""Itération 16 : planches de artefacts/body-16. Usage : python3 plates.py <dossier des rendus> <sortie>. Prérequis : Pillow. Les rendus viennent de scripts/artefacts-body-16.sh."""
import json, sys
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]
def font(sz):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf'):
        try: return ImageFont.truetype(p, sz)
        except OSError: pass
    return ImageFont.load_default()
F, FS, FB = font(17), font(14), font(21)
BG = (59, 65, 87)
def label(im, txt, xy=(8, 6), f=F):
    d = ImageDraw.Draw(im); d.rectangle((xy[0] - 4, xy[1] - 2, xy[0] + d.textlength(txt, font=f) + 6, xy[1] + f.size + 4), fill=(0, 0, 0)); d.text(xy, txt, fill=(255, 255, 255), font=f)
def grid(host, yaws, notes, name, title):
    cw, ch = 400, 470; W = cw * len(yaws); sheet = Image.new('RGB', (W, ch * 2 + 40), BG); d = ImageDraw.Draw(sheet); d.text((10, 8), title, fill=(255, 255, 255), font=FB)
    for r, pre in enumerate(('b', 'a')):
        for c, y in enumerate(yaws):
            im = Image.open(f'{src}/{pre}{host}-{y}.png').convert('RGB').crop((150, 0, 750, 705)).resize((cw, ch)); sheet.paste(im, (c * cw, 40 + r * ch))
            label(sheet, ('AVANT' if r == 0 else 'APRÈS') + f' · lacet {y}°', (c * cw + 8, 46 + r * ch))
            if notes.get((pre, y)): label(sheet, notes[(pre, y)], (c * cw + 8, 40 + r * ch + ch - 28), FS)
    sheet.save(f'{out}/{name}')
grid(3, [0, 45, 90, 135], {('b', 0): 'ΔE76 visage/corps 20,7', ('a', 0): 'ΔE76 0,4', ('b', 45): 'bord plat 20 px', ('a', 45): 'bord plat 2 px', ('b', 90): 'bord plat 22 px', ('a', 90): 'bord plat 5 px', ('b', 135): 'bord plat 11 px', ('a', 135): 'bord plat 1 px'}, '01-hote3-avant-apres.png', 'Hôte 3 (adultMale) : avant (raise 0,12, sans ancrage ni axe) / après (ancrage + neckLean 1 + remontée auto) · « bord plat » = plus longue suite horizontale (px)')
grid(11, [0, 45, 90, 135], {('b', 0): 'ΔE76 visage/corps 12,3', ('a', 0): 'ΔE76 0,4', ('b', 45): 'bord plat 27 px', ('a', 45): 'bord plat 2 px', ('b', 90): 'bord plat 19 px', ('a', 90): 'bord plat 3 px', ('b', 135): 'bord plat 26 px', ('a', 135): 'bord plat 2 px'}, '02-hote11-avant-apres.png', 'Hôte 11 (adultMale) : avant / après')
# nuancier : résultats RÉELS de scripts/body-16/tint-numbers.ts (une ligne JSON par cas, `tint.jsonl` dans le dossier des rendus)
R = [json.loads(l) for l in open(f'{src}/tint.jsonl')]
def get(seed, anchor): return next(r for r in R if r['arch'] == 'adultMale' and r['seed'] == seed and r['anchor'] == anchor)
T = [(h, tuple(get(h, 0)['face']), tuple(get(h, 0)['body']), tuple(get(h, 1)['body']), get(h, 0)['dE76'], get(h, 1)['dE76']) for h in (3, 11, 5, 7, 20, 31)]
sh = Image.new('RGB', (900, 90 + 120 * len(T)), BG); d = ImageDraw.Draw(sh); d.text((10, 8), 'Teinte de peau, de face : médiane des fenêtres visage / corps (ΔE76)', fill=(255, 255, 255), font=FB)
for x, t in zip((200, 400, 600), ('visage', 'corps AVANT', 'corps APRÈS')): d.text((x, 50), t, fill=(255, 255, 255), font=F)
for i, (h, f, b0, b1, e0, e1) in enumerate(T):
    y = 85 + 120 * i; d.text((10, y + 40), f'hôte {h}', fill=(255, 255, 255), font=F)
    for x, c in zip((200, 400, 600), (f, b0, b1)): d.rectangle((x, y, x + 180, y + 100), fill=c)
    d.text((410, y + 74), f'ΔE {e0}', fill=(0, 0, 0), font=FS); d.text((610, y + 74), f'ΔE {e1}', fill=(0, 0, 0), font=FS)
sh.save(f'{out}/03-nuancier-teinte.png')
# axe du cou : écart du haut du cou au pivot de la tête, en hauteurs de tête (hôte 11)
rows = [json.loads(l) for l in open(f'{src}/axis.jsonl')]; ch = Image.new('RGB', (1060, 120 + 34 * len(rows)), BG); d = ImageDraw.Draw(ch)
d.text((10, 8), 'Axe du haut du cou vs pivot de la tête (en h ; + = derrière), hôte 11', fill=(255, 255, 255), font=FB); d.text((10, 44), 'sans correction (orange) · neckLean = 1 (vert)', fill=(255, 255, 255), font=FS)
for i, r in enumerate(rows):
    y = 90 + 34 * i; d.text((10, y), r['arch'], fill=(255, 255, 255), font=FS); x0 = 190; s = 3200
    d.rectangle((x0, y, x0 + max(1, int(r['lean0']['offTop'] * s)), y + 12), fill=(230, 140, 50)); d.rectangle((x0, y + 15, x0 + max(1, int(abs(r['leanK']['offTop']) * s) + 1), y + 24), fill=(90, 200, 120))
    d.text((x0 + 480, y), f"{r['lean0']['offTop']:.3f}  →  {r['leanK']['offTop']:.3f}   (pente {r['lean0']['lean']:+.3f} → {r['leanK']['lean']:+.3f})", fill=(255, 255, 255), font=FS)
ch.save(f'{out}/04-axe-cou-13-archetypes.png')
a = Image.open(f'{src}/arch-check.png'); a.save(f'{out}/05-six-archetypes-profil-apres.png')
b = Image.open(f'{src}/baby-cmp.png'); b.save(f'{out}/06-baby-limite-marche-du-col.png')
tr = Image.open(f'{src}/p3-trio.png'); tr.save(f'{out}/07-diagnostic-haut-du-cou-profil-avant.png')
