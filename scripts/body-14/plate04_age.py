"""Planches 04 (dos, preuve) et 05 (profil, limite documentée) : cou d'âge désactivé / activé. Entrées : /tmp/age/{back,prof}-<arch>-{on,off}.png et /tmp/age/log.txt (scripts/body-14/age-shot.ts). Sorties : artefacts/body-14/04-*.png, 05-*.png"""
import json
from plates_common import *
log = {}
for l in open('/tmp/age/log.txt'):
    if l.startswith('{'): d = json.loads(l); log[(d['arch'], d['mode'], d['yaw'])] = d
def plate(prefix, yaw, archs, out, title, box):
    ims = {(a, m): Image.open(f'/tmp/age/{prefix}-{a}-{m}.png').convert('RGB') for a in archs for m in ('off', 'on')}
    w, h = ims[(archs[0], 'off')].size; b = (int(w * box[0]), int(h * box[1]), int(w * box[2]), int(h * box[3])); cw, ch = b[2] - b[0], b[3] - b[1]
    s, d = sheet(cw * len(archs) + 20 * (len(archs) + 1), 2 * (ch + 44) + 40); text(d, (20, 8), title, 12)
    for r, m in enumerate(('off', 'on')):
        for c, a in enumerate(archs):
            x, y = 20 + c * (cw + 20), 36 + r * (ch + 44); k = log[(a, m, yaw)]
            text(d, (x, y), f"{a} ({k['ageYears']} an(s)) · cou {'adulte (hôte tel quel)' if m == 'off' else 'selon l’âge'} : menton → base = {k['neckOverHead']:.3f} h", 10, (190, 190, 200))
            s.paste(ims[(a, m)].crop(b), (x, y + 18))
    s.save(out); print(out, s.size)
plate('back', 180, ['baby', 'toddler', 'child', 'adultMale'], 'artefacts/body-14/04-cou-enfant-dos.png', 'Cou d’enfant, vue de dos (hôte 11). Haut : cou de l’hôte adulte posé sur tous les archétypes. Bas : cou raccourci selon l’âge (canon artistique non mesuré).', (0.12, 0.0, 0.88, 0.62))
plate('prof', 90, ['baby', 'child', 'adultMale'], 'artefacts/body-14/05-profil-composition-tete-corps-non-resolue.png', 'LIMITE, pas une preuve : profil avec coupe de la tête sous le menton. Le bloc de cou de la tête (plat, plus sombre) et le décalage tête/corps ne sont pas résolus ; l’effet du cou d’âge n’y est pas lisible.', (0.12, 0.0, 0.88, 0.62))
