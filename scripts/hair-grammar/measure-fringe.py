"""Mesure de la FRANGE d'une référence (references/hair) : fentes entre paquets, reflets, éclairage racine → pointe, éventail de directions.

Passe 29. Les passes 27-28 dessinaient la frange en 26 rubans fins parallèles (valeur posée). 04 et 47 montrent des PAQUETS séparés par des FENTES en coin où la peau se voit.
Unités : W = largeur du visage aux pommettes (px, lue sur grille, `measure-buns.py`), horizontale comptée depuis l'axe du visage `ax` ; verticale : fraction de la hauteur de frange (0 = haut, 1 = bas).
Usage : python3 -I measure-fringe.py <id> <dossier-sortie>

ÉTATS (rien n'est présenté comme plus sûr qu'il ne l'est) :
 - `manual` (lu à la main sur grille de 20 px, voir `artefacts/hair-pass29/measure/grid-*.png`) : x des fentes, y de leur sommet et de leur bas, largeur au bas, bord bas de la frange. Un essai AUTOMATIQUE (contour bas du masque, pointes = maxima) a été écrit
   puis ABANDONNÉ : sur 04 le bas de la frange touche sourcils et cils (même ton), le contour fusionnait avec eux ; sur 47 les fentes sont des coins roses à sommet noir, 32 « pointes » de bruit. Les chiffres de cet essai ne sont pas utilisés.
 - `observed` (mesuré par règle de couleur, auditable) : reflets (04 : composantes brunes dans la frange), profil de luminance racine → pointe, directions (tenseur de structure).
"""
from __future__ import annotations
import json, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageDraw

REFS = {
    # ax : axe du visage (milieu des iris) ; W : largeur aux pommettes ; y_top : sommet de la frange (naissance des mèches, sous la raie) ; y_bot : bord bas au centre ; x0..x1 : étendue de la frange.
    # slits : (x, y_apex, y_bas, largeur_bas) lus sur grille. 04 : le bas de la frange dessine un biseau (haut à gauche → bas au centre) et la dernière fente (x = 410) est la raie latérale.
    '04': dict(file='04.jpg', ax=378, W=365, y_top=250, y_bot=588, x0=190, x1=452, rule='dark',
               slits=[(275, 520, 556, 8), (337, 497, 588, 14), (410, 330, 585, 12)]),
    '47': dict(file='47.jpg', ax=409, W=405, y_top=118, y_bot=458, x0=170, x1=640, rule='pale',
               slits=[(240, 360, 445, 18), (298, 380, 440, 10), (425, 340, 440, 16), (495, 345, 442, 14), (560, 360, 445, 14), (590, 372, 450, 12)]),
}

def gloss_04(bgr: np.ndarray, c: dict) -> list[dict]:
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    m = ((hsv[..., 0] >= 8) & (hsv[..., 0] <= 24) & (hsv[..., 1] > 70) & (hsv[..., 2] > 55) & (hsv[..., 2] < 205)).astype(np.uint8)
    roi = np.zeros_like(m); roi[c['y_top']:c['y_top'] + int(0.6 * (c['y_bot'] - c['y_top'])), c['x0']:c['x1'] - 20] = 1; m *= roi
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, lab, st, cen = cv2.connectedComponentsWithStats(m, connectivity=8); h = c['y_bot'] - c['y_top']; out = []
    for i in range(1, n):
        x, y, w, hh, a = st[i]
        if a < 120: continue
        out.append(dict(x_W=round(float(cen[i][0] - c['ax']) / c['W'], 4), t=round(float((cen[i][1] - c['y_top']) / h), 3), w_W=round(float(w) / c['W'], 4), h_W=round(float(hh) / c['W'], 4), area_W2=round(float(a) / c['W'] ** 2, 5)))
    return sorted(out, key=lambda g: g['x_W'])

def tone_profile(bgr: np.ndarray, c: dict) -> list[dict]:
    """Luminance Lab médiane des pixels de CHEVEUX par tranche de hauteur de frange (racine → pointe) ; l'ensemble des pixels non cheveux (peau, fond de fente) est écarté par la règle de couleur."""
    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(float); hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(float); L = lab[..., 0] / 255 * 100; h = c['y_bot'] - c['y_top']; out = []
    hair = (L < 62) if c['rule'] == 'dark' else ((L > 66) & (hsv[..., 1] < 70))
    for k in range(8):
        ya = int(c['y_top'] + h * k / 8); yb = int(c['y_top'] + h * (k + 1) / 8); sel = hair[ya:yb, c['x0']:c['x1']]; v = L[ya:yb, c['x0']:c['x1']][sel]
        out.append(dict(t=round((k + 0.5) / 8, 3), L_med=round(float(np.median(v)), 1) if v.size else None, L_p10=round(float(np.percentile(v, 10)), 1) if v.size else None, L_p90=round(float(np.percentile(v, 90)), 1) if v.size else None, hair_share=round(float(sel.mean()), 3)))
    return out

def directions(bgr: np.ndarray, c: dict) -> list[dict]:
    """Angle des mèches à la verticale (+ : la pointe part vers la DROITE de l'image) par fenêtre 6 × 4, tenseur de structure de la luminance lissée ; `coherence` ∈ [0, 1]."""
    g = cv2.GaussianBlur(cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.5); gx = cv2.Sobel(g, cv2.CV_32F, 1, 0); gy = cv2.Sobel(g, cv2.CV_32F, 0, 1); h = c['y_bot'] - c['y_top']; out = []
    for fy in range(4):
        for fx in range(6):
            xa = c['x0'] + (c['x1'] - c['x0']) * fx // 6; xb = c['x0'] + (c['x1'] - c['x0']) * (fx + 1) // 6; ya = int(c['y_top'] + h * fy / 4); yb = int(c['y_top'] + h * (fy + 1) / 4)
            a = gx[ya:yb, xa:xb]; b = gy[ya:yb, xa:xb]; Jxx = float((a * a).sum()); Jyy = float((b * b).sum()); Jxy = float((a * b).sum()); coh = float(np.hypot(Jxx - Jyy, 2 * Jxy) / (Jxx + Jyy + 1e-9))
            th = 0.5 * np.arctan2(2 * Jxy, Jxx - Jyy)   # direction du gradient g = (cos th, sin th) (repère image, y vers le bas) ; la mèche lui est perpendiculaire : s = (−sin th, cos th)
            ang = -float(np.degrees(th))                # angle de s à la verticale, + = la pointe part vers la DROITE de l'image (atan2(sx, sy) = −th)
            out.append(dict(x_W=round(float(0.5 * (xa + xb) - c['ax']) / c['W'], 3), t=round((fy + 0.5) / 4, 3), angle_deg=round(ang, 1), coherence=round(coh, 3)))
    return out

def grid(path: Path, c: dict, out: Path) -> None:
    im = Image.open(path).convert('RGB'); x0, y0, x1, y1 = c['x0'] - 20, c['y_top'] - 20, c['x1'] + 20, c['y_bot'] + 30; k = 2; cr = im.crop((x0, y0, x1, y1)).resize(((x1 - x0) * k, (y1 - y0) * k), Image.LANCZOS); d = ImageDraw.Draw(cr)
    for x in range((x0 // 20 + 1) * 20, x1, 20): d.line([((x - x0) * k, 0), ((x - x0) * k, (y1 - y0) * k)], fill=(255, 255, 0), width=1); d.text(((x - x0) * k + 2, 2), str(x), fill=(255, 255, 0))
    for y in range((y0 // 20 + 1) * 20, y1, 20): d.line([(0, (y - y0) * k), ((x1 - x0) * k, (y - y0) * k)], fill=(0, 255, 255), width=1); d.text((2, (y - y0) * k + 2), str(y), fill=(0, 255, 255))
    for (x, ya, yb, w) in c['slits']: d.line([((x - x0) * k, (ya - y0) * k), ((x - x0) * k, (yb - y0) * k)], fill=(255, 0, 0), width=3)
    cr.save(out)

def main() -> None:
    root = Path(__file__).resolve().parents[2]; rid, outd = sys.argv[1], Path(sys.argv[2]); outd.mkdir(parents=True, exist_ok=True); c = REFS[rid]; path = root / 'references/hair' / c['file']
    bgr = cv2.imread(str(path)); h = c['y_bot'] - c['y_top']; W = c['W']
    slits = [dict(x_W=round((x - c['ax']) / W, 4), apex_t=round((ya - c['y_top']) / h, 3), depth_t=round((yb - ya) / h, 3), bottom_w_W=round(w / W, 4)) for (x, ya, yb, w) in c['slits']]
    xs = sorted(s['x_W'] for s in slits); span = (c['x1'] - c['x0']) / W
    out = dict(id=rid, W_px=W, bang_h_W=round(h / W, 4), span_W=round(span, 3), manual=['ax', 'W', 'y_top', 'y_bot', 'x0', 'x1', 'slits'], slits=slits, slit_state='manual (lu sur grille)',
               slit_spacing_W=[round(b - a, 3) for a, b in zip(xs[:-1], xs[1:])], tone=tone_profile(bgr, c), directions=directions(bgr, c), gloss=gloss_04(bgr, c) if rid == '04' else None,
               gloss_state='observed (composantes brunes, règle HSV)' if rid == '04' else 'non mesuré : 47 n\'a pas de reflet de teinte propre (reflets = zones plus claires, lues dans `tone`)')
    (outd / f'fringe-{rid}.json').write_text(json.dumps(out, indent=1, ensure_ascii=False)); grid(path, c, outd / f'grid-{rid}.png')
    print(rid, 'fentes', len(slits), 'espacement', out['slit_spacing_W'], 'reflets', None if out['gloss'] is None else len(out['gloss']), 'hauteur/W', out['bang_h_W'])

if __name__ == '__main__': main()
