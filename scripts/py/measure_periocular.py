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

TROUGH_FROM_W = 0.06   # le creux de MARGE se cherche au-delà de la ligne des cils / du bord libre (0,03 w) : ce qui est plus près est le trait de paupière, pas l'os

def shading(c, w, skip=0.03, sigma_w=0.015, prom_rel=0.04):
    """Modelé lissé hors cils : creux principal (ombre), crête qui le suit (bourrelet), nombre de plis (creux secondaires),
    creux de marge (dernier creux avant la crête, au-delà de TROUGH_FROM_W) et largeur de la montée creux -> crête.
    Lissage de 0,015 w : les cils (≈ 0,005 w) disparaissent, les plis cutanés (≥ 0,02 w) restent.
    `crest_confirmed` : la crête est un VRAI maximum local (le profil redescend d'au moins 3 % après elle, avec ≥ 0,05 w d'échantillons derrière) —
    une fenêtre coupée par le bord de l'image n'écarte donc plus la colonne, seul un maximum collé à la fin de la fenêtre est écarté."""
    s = gaussian_filter1d(c, max(1.5, sigma_w * w))
    k = int(skip * w); t = s[k:]
    if len(t) < 10: return None
    plateau = float(np.median(t[-max(5, len(t) // 5):])) or 1.0
    i_min = int(np.argmin(t)); depth = 1.0 - float(t[i_min]) / plateau
    after = t[i_min:]; i_max = int(np.argmax(after)) + i_min
    folds, _ = find_peaks(-t, prominence=prom_rel * plateau)
    behind = len(t) - 1 - i_max
    drop = 1.0 - float(t[i_max:].min()) / float(t[i_max]) if behind > 0 else 0.0
    confirmed = behind >= 0.05 * w and drop >= 0.03
    j0 = max(0, int(TROUGH_FROM_W * w) - k)
    seg = t[j0:i_max + 1]
    i_tr = (int(np.argmin(seg)) + j0) if len(seg) >= 3 else i_min
    return {'plateau': round(plateau, 1), 'shadow_w': round((i_min + k) / w, 4), 'shadow_depth': round(depth, 3),
            'crest_w': round((i_max + k) / w, 4), 'crest_gain': round(float(t[i_max]) / max(1.0, float(t[i_min])) - 1.0, 3),
            'crest_confirmed': bool(confirmed), 'window_w': round((len(t) + k) / w, 3),
            'trough_w': round((i_tr + k) / w, 4), 'rise_w': round((i_max - i_tr) / w, 4), 'band_depth': round(1.0 - float(t[i_tr]) / plateau, 3), 'band_gain': round(float(t[i_max]) / max(1.0, float(t[i_tr])) - 1.0, 3),
            'folds': int(len(folds)), 'fold_w': [round((int(f) + k) / w, 4) for f in folds],
            'fold_w_by_prominence': {str(pr): [round((int(f) + k) / w, 4) for f in find_peaks(-t, prominence=pr * plateau)[0]] for pr in (0.02, 0.03)}}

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
            c, y0 = column(im, x, yl - 30, yl + 0.55 * w)   # (fenêtre bornée par l'image dans column())
            s = gaussian_filter1d(c, 2.0)
            edge = int(np.argmin(s[:60])) + y0   # bord libre = minimum le plus sombre près de l'estimation
            c2, y2 = column(im, x, edge, edge + 0.4 * w)
            m = shading(c2, w) or {}
            if edge + 0.4 * w > im.shape[0] - 0.02 * w: m['border_truncated'] = True   # fenêtre coupée par le bord de l'image : la crête n'est retenue que si elle est CONFIRMÉE (voir shading)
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

def _ci(v, reps=2000, seed=7):
    """Intervalle de confiance à 90 % de la médiane (bootstrap sur les colonnes, graine fixe) : une constante dont l'intervalle est large n'est pas adoptée."""
    if len(v) < 2: return None
    rng = np.random.default_rng(seed); a = np.asarray(v, float)
    m = [float(np.median(rng.choice(a, len(a)))) for _ in range(reps)]
    return [round(float(np.percentile(m, 5)), 4), round(float(np.percentile(m, 95)), 4)]

MIN_COLS, MIN_REFS, MAX_REL_CI = 5, 3, 0.5   # adoption : >= 5 colonnes fiables, >= 3 références distinctes, demi-largeur de l'IC90 <= 50 % de la médiane (ordre de grandeur : annotations ±5 %, images stylisées)

def aggregate():
    """Médianes sur toutes les colonnes fiables -> src/geometry/eye/periocular-ref.ts (GÉNÉRÉ, source unique des constantes périoculaires).
    Plis retenus : creux secondaires à <= 0,2 w (bas) / <= 0,3 w (haut) du bord libre ; au-delà c'est la joue ou l'arcade, pas un pli de compression.
    Crête retenue : crest_gain >= 0,1, < 0,38 w, ET (fenêtre complète OU crête confirmée par la redescente)."""
    d = json.load(open(f'{REF}/measures-periocular.json'))
    acc = {k: [] for k in ('LOWER_FOLD_FIRST_W', 'LOWER_FOLD_STEP_W', 'UPPER_FOLD_FIRST_W', 'UPPER_FOLD_STEP_W', 'LOWER_CREST_W', 'UPPER_CREST_W',
                           'LOWER_SHADOW_DEPTH', 'MARGIN_LOWER_THICK_W', 'MARGIN_UPPER_THICK_W', 'LOWER_BAND_DEPTH', 'LOWER_BAND_GAIN', 'UPPER_BAND_GAIN')}
    who = {k: set() for k in acc}; cols = 0
    for name, e in d['refs'].items():
        for side, lim in (('lower', 0.2), ('upper', 0.3)):
            S = side.upper()
            for c in e[side]:
                cols += 1
                fw = [x for x in c.get('fold_w', []) if x <= lim]
                if fw: acc[f'{S}_FOLD_FIRST_W'].append(fw[0]); who[f'{S}_FOLD_FIRST_W'].add(name)
                for x0, x1 in zip(fw, fw[1:]):
                    acc[f'{S}_FOLD_STEP_W'].append(x1 - x0); who[f'{S}_FOLD_STEP_W'].add(name)
                ok = c.get('crest_gain', 0) >= 0.1 and c.get('crest_w', 1) < 0.38 and (not c.get('border_truncated') or c.get('crest_confirmed'))
                if ok:
                    acc[f'{S}_CREST_W'].append(c['crest_w']); who[f'{S}_CREST_W'].add(name)
                    if c.get('rise_w', 0) >= 0.02: acc[f'MARGIN_{S}_THICK_W'].append(c['rise_w']); who[f'MARGIN_{S}_THICK_W'].add(name)
                    if side == 'lower': acc['LOWER_BAND_DEPTH'].append(c['band_depth']); who['LOWER_BAND_DEPTH'].add(name)
                    acc[f'{S}_BAND_GAIN'].append(c['band_gain']); who[f'{S}_BAND_GAIN'].add(name)
                if side == 'lower' and 'shadow_depth' in c and c['shadow_w'] < 0.1: acc['LOWER_SHADOW_DEPTH'].append(c['shadow_depth']); who['LOWER_SHADOW_DEPTH'].add(name)
    sens = {}   # sensibilité du pas des plis inférieurs au seuil de proéminence : valeur adoptée seulement si les trois seuils s'accordent (<= 25 %)
    for pr in ('0.02', '0.03', 'base'):
        steps, refs_ = [], set()
        for name, e in d['refs'].items():
            for c in e['lower']:
                fw = c.get('fold_w', []) if pr == 'base' else c.get('fold_w_by_prominence', {}).get(pr, [])
                fw = [x for x in fw if x <= 0.2]
                for x0, x1 in zip(fw, fw[1:]): steps.append(x1 - x0); refs_.add(name)
        sens[pr] = {'n': len(steps), 'refs': len(refs_), 'median_w': None if not steps else round(_med(steps), 4)}
    vals = [v['median_w'] for v in sens.values() if v['median_w'] is not None and v['n'] >= MIN_COLS]
    stable = len(vals) == 3 and (max(vals) - min(vals)) <= 0.25 * _med(vals)
    if stable:
        pr_steps = []
        for name, e in d['refs'].items():
            for c in e['lower']:
                fw = [x for x in c.get('fold_w_by_prominence', {}).get('0.03', []) if x <= 0.2]
                pr_steps += [x1 - x0 for x0, x1 in zip(fw, fw[1:])]
        acc['LOWER_FOLD_STEP_W'] = pr_steps; who['LOWER_FOLD_STEP_W'] = {n_ for n_, e in d['refs'].items() if any(len([x for x in c.get('fold_w_by_prominence', {}).get('0.03', []) if x <= 0.2]) >= 2 for c in e['lower'])}
    med = {k: _med(v) for k, v in acc.items()}; n = {k: len(v) for k, v in acc.items()}
    ci = {k: _ci(v) for k, v in acc.items()}; nref = {k: len(who[k]) for k in acc}
    rel = {k: (None if ci[k] is None or not med[k] else round(0.5 * (ci[k][1] - ci[k][0]) / med[k], 3)) for k in acc}
    # Consommées par le moteur : les seules qui peuvent être adoptées. Les autres restent MESURÉES dans le JSON, non branchées (voir docs/EYES-PASS-32.md).
    consumable = ('LOWER_FOLD_FIRST_W', 'UPPER_FOLD_STEP_W', 'LOWER_FOLD_STEP_W', 'LOWER_CREST_W', 'UPPER_CREST_W', 'MARGIN_LOWER_THICK_W', 'MARGIN_UPPER_THICK_W', 'LOWER_BAND_DEPTH', 'LOWER_BAND_GAIN')
    adopted = [k for k in consumable if n[k] >= MIN_COLS and nref[k] >= MIN_REFS and rel[k] is not None and rel[k] <= MAX_REL_CI]
    REQUIRED = ('LOWER_CREST_W', 'UPPER_CREST_W', 'MARGIN_LOWER_THICK_W', 'MARGIN_UPPER_THICK_W', 'LOWER_FOLD_FIRST_W', 'UPPER_FOLD_STEP_W')   # lues par le moteur : si l'une cesse d'être adoptée, le module généré ne compilerait plus — on s'arrête ici
    missing = [k for k in REQUIRED if k not in adopted]
    if missing: raise SystemExit(f'constantes consommées par le moteur non adoptées : {missing}')
    d['aggregate'] = {'median_w': {k: (None if v is None else round(v, 4)) for k, v in med.items()}, 'n': n, 'refs': nref, 'ci90': ci, 'rel_halfwidth': rel,
                      'adopted': adopted, 'columns': cols, 'lower_fold_step_sensitivity': sens,
                      'rule': f'adoptée si n >= {MIN_COLS} colonnes, >= {MIN_REFS} références, demi-IC90 <= {int(MAX_REL_CI * 100)} % de la médiane',
                      'note': 'UPPER_FOLD_FIRST_W (= le pli palpébral lui-même, déjà réglé par lids.crease.height) et LOWER_SHADOW_DEPTH (profondeur au bord libre, cils compris : LOWER_BAND_DEPTH la remplace pour le modelé de marge) ne sont pas branchés. LOWER_FOLD_STEP_W : voir sensibilité.'}
    json.dump(d, open(f'{REF}/measures-periocular.json', 'w'), ensure_ascii=False, indent=1)
    lines = ['/** GÉNÉRÉ par scripts/py/measure_periocular.py (ne pas éditer à la main) : médianes mesurées sur references/eyes/measures-periocular.json (réfs. ' + ', '.join(d['refs']) + ').',
             " *  Distances en LARGEUR D'OUVERTURE (w) depuis le bord libre ; annotations manuelles des coins (±5 %), 3 colonnes par bord et par référence : ordre de grandeur, pas une métrologie. */"]
    for k in adopted:
        v = med[k]
        lines.append(f'export const {k} = {round(v, 4)};   // n = {n[k]}, {nref[k]} réfs, IC90 {ci[k]}')
    open('src/geometry/eye/periocular-ref.ts', 'w').write('\n'.join(lines) + '\n')
    print({k: (round(v, 4) if v is not None else None) for k, v in med.items()}); print('n', n); print('refs', nref); print('relCI', rel); print('adopted', adopted)

if __name__ == '__main__':
    run(); aggregate()
