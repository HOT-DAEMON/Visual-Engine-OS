#!/usr/bin/env python3
"""Mesure en pixels du modelé périoculaire sur les références photo-réalistes (passe 31).

Pour chaque référence annotée (coins, un point du bord inférieur par colonne), le profil de luminance est lu
le long de la normale (verticale de l'image, les yeux étant quasi horizontaux) sous le bord libre inférieur, puis
sur le pli supérieur. Toutes les distances sont exprimées en largeur d'ouverture (w), comme les feuilles du moteur.
Sortie : references/eyes/measures-periocular.json (consommé par scripts/lib/periocular-fit.ts)."""
import json, sys, math
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks

REF = 'references/eyes'
# Annotations manuelles (px de l'image source) : coin interne, coin externe, y du bord libre inférieur aux colonnes u, y du bord libre supérieur.
ANN = json.load(open('scripts/py/periocular-annotations.json'))

def lum(path):
    return np.asarray(Image.open(path).convert('L')).astype(float)

def column(im, x, y0, y1, half=6):
    y0 = max(0, int(y0)); y1 = min(im.shape[0], int(y1)); x0 = max(0, int(x) - half)
    return im[y0:y1, x0:int(x) + half + 1].mean(axis=1), y0

def shading(c, w, skip=0.03, sigma_w=0.015, prom_rel=0.04):
    """Modelé lissé hors cils : creux principal (ombre), crête qui le suit (bourrelet), nombre de plis (creux secondaires).
    Lissage de 0,015 w : les cils (≈ 0,005 w) disparaissent, les plis cutanés (≥ 0,02 w) restent."""
    s = gaussian_filter1d(c, max(1.5, sigma_w * w))
    k = int(skip * w); t = s[k:]
    if len(t) < 10: return None
    plateau = float(np.median(t[-max(5, len(t) // 5):])) or 1.0
    i_min = int(np.argmin(t)); depth = 1.0 - float(t[i_min]) / plateau
    after = t[i_min:]; i_max = int(np.argmax(after)) + i_min
    folds, _ = find_peaks(-t, prominence=prom_rel * plateau)
    return {'plateau': round(plateau, 1), 'shadow_w': round((i_min + k) / w, 4), 'shadow_depth': round(depth, 3),
            'crest_w': round((i_max + k) / w, 4), 'crest_gain': round(float(t[i_max]) / max(1.0, float(t[i_min])) - 1.0, 3),
            'folds': int(len(folds)), 'fold_w': [round((int(f) + k) / w, 4) for f in folds]}

def extrema(c, w, direction, sigma=2.0, prom=7.0):
    """Extrema du profil lissé ; position en w à partir du premier point (bord libre)."""
    s = gaussian_filter1d(c, sigma)
    out = []
    for kind, sign in (('min', -1), ('max', 1)):
        idx, props = find_peaks(sign * s, prominence=prom)
        for i, p in zip(idx, props['prominences']):
            out.append({'kind': kind, 'dist_w': round(float(i) / w, 4), 'prom': round(float(p) / max(1.0, float(s.mean())), 3), 'lum': round(float(s[i]), 1)})
    return sorted(out, key=lambda e: e['dist_w'])

def run():
    res = {'method': 'profil de luminance vertical, 13 px de large, lissage gaussien 2 px, extrema par proéminence >= 7 niveaux ; distances en largeur d\'ouverture w', 'refs': {}}
    for name, a in ANN.items():
        im = lum(f"{REF}/{a['file']}")
        (xi, yi), (xo, yo) = a['inner'], a['outer']
        w = math.hypot(xo - xi, yo - yi)
        entry = {'w_px': round(w, 1), 'lower': [], 'upper': []}
        for col in a['lower']:
            x, yl = col['x'], col['y']
            c, y0 = column(im, x, yl - 30, yl + 0.55 * w)
            s = gaussian_filter1d(c, 2.0)
            edge = int(np.argmin(s[:60])) + y0   # bord libre = minimum le plus sombre près de l'estimation
            c2, y2 = column(im, x, edge, edge + 0.4 * w)
            m = shading(c2, w) or {}
            if edge + 0.4 * w > im.shape[0] - 0.02 * w: m['border_truncated'] = True   # fenêtre coupée par le bord de l'image : la crête serait un artefact
            entry['lower'].append({'u': round((x - xi) / (xo - xi), 3), 'edge_y': edge, **m})
        for col in a.get('upper', []):
            x, yu = col['x'], col['y']
            c, y0 = column(im, x, yu - 0.4 * w, yu + 4)
            c = c[::-1]   # distance croissante vers le haut
            m = shading(c, w) or {}
            if yu - 0.4 * w < 0.02 * w: m['border_truncated'] = True
            entry['upper'].append({'u': round((x - xi) / (xo - xi), 3), **m})
        res['refs'][name] = entry
    json.dump(res, open(f'{REF}/measures-periocular.json', 'w'), ensure_ascii=False, indent=1)
    print('ok', len(res['refs']))

def _med(v):
    v = sorted(v); n = len(v)
    return None if n == 0 else (v[n // 2] if n % 2 else 0.5 * (v[n // 2 - 1] + v[n // 2]))

def aggregate():
    """Médianes sur toutes les colonnes mesurées -> src/geometry/eye/periocular-ref.ts (GÉNÉRÉ, source unique des constantes de plis).
    Plis retenus : creux secondaires à <= 0,2 w (bas) / <= 0,3 w (haut) du bord libre ; au-delà c'est la joue ou l'arcade, pas un pli de compression."""
    d = json.load(open(f'{REF}/measures-periocular.json'))
    lf, ls, uf, us, crest, ucrest, depth, cols = [], [], [], [], [], [], [], 0
    for e in d['refs'].values():
        for side, first, step, lim in (('lower', lf, ls, 0.2), ('upper', uf, us, 0.3)):
            for c in e[side]:
                cols += 1
                fw = [x for x in c.get('fold_w', []) if x <= lim]
                if fw: first.append(fw[0])
                step.extend(b - a for a, b in zip(fw, fw[1:]))
                if side == 'lower' and c.get('crest_gain', 0) >= 0.1 and not c.get('border_truncated') and c['crest_w'] < 0.38: crest.append(c['crest_w'])   # >= 0,38 w : maximum collé à la fin de la fenêtre (0,4 w) = pente monotone, pas une crête
                if side == 'upper' and c.get('crest_gain', 0) >= 0.1 and not c.get('border_truncated') and c['crest_w'] < 0.38: ucrest.append(c['crest_w'])
                if side == 'lower' and 'shadow_depth' in c and c['shadow_w'] < 0.1: depth.append(c['shadow_depth'])
    out = dict(LOWER_FOLD_FIRST_W=_med(lf), LOWER_FOLD_STEP_W=_med(ls), UPPER_FOLD_FIRST_W=_med(uf), UPPER_FOLD_STEP_W=_med(us),
               LOWER_CREST_W=_med(crest), UPPER_CREST_W=_med(ucrest), LOWER_SHADOW_DEPTH=_med(depth))
    n = dict(LOWER_FOLD_FIRST_W=len(lf), LOWER_FOLD_STEP_W=len(ls), UPPER_FOLD_FIRST_W=len(uf), UPPER_FOLD_STEP_W=len(us), LOWER_CREST_W=len(crest), UPPER_CREST_W=len(ucrest), LOWER_SHADOW_DEPTH=len(depth))
    # Adoptées = consommées par le moteur ET n >= 5 ; les autres restent dans le JSON (mesurées, non branchées : voir docs/EYES-PASS-31.md).
    adopted = [k for k in ('LOWER_FOLD_FIRST_W', 'UPPER_FOLD_STEP_W', 'LOWER_CREST_W', 'UPPER_CREST_W') if n[k] >= 5]   # une constante sous 5 colonnes fiables n'est PAS adoptée (le moteur garde une estimation locale documentée)
    d['aggregate'] = {'median_w': {k: round(v, 4) for k, v in out.items()}, 'n': n, 'adopted': adopted, 'columns': cols,
                      'note': 'UPPER_CREST_W (n<5 après exclusion des fenêtres tronquées par le bord de l\'image), LOWER_FOLD_STEP_W (n=1), UPPER_FOLD_FIRST_W (= le pli palpébral lui-même, déjà réglé par lids.crease.height) et LOWER_SHADOW_DEPTH (luminance relative, pas une distance) ne sont pas branchés.'}
    json.dump(d, open(f'{REF}/measures-periocular.json', 'w'), ensure_ascii=False, indent=1)
    lines = ['/** GÉNÉRÉ par scripts/py/measure_periocular.py (ne pas éditer à la main) : médianes mesurées sur references/eyes/measures-periocular.json (réfs. ' + ', '.join(d['refs']) + ').',
             " *  Distances en LARGEUR D'OUVERTURE (w) depuis le bord libre ; annotations manuelles des coins (±5 %), 3 colonnes par bord et par référence : ordre de grandeur, pas une métrologie. */"]
    for k in adopted: lines.append(f'export const {k} = {round(out[k], 4)};   // n = {n[k]}')
    open('src/geometry/eye/periocular-ref.ts', 'w').write('\n'.join(lines) + '\n')
    print(out, n, adopted)

if __name__ == '__main__':
    run(); aggregate()
