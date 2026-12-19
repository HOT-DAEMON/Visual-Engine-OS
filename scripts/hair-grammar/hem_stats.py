"""Estimateur UNIQUE de la forme de l'ourlet (passe 41) : appliqué à une référence (masque de cheveux) ET à un contour exporté du moteur, pour que l'écart soit celui d'un seul instrument.

Entrée : contour bas b(s) de la chevelure (H = hauteur de tête ; s = écart à l'axe du visage ; b croît vers le BAS). Le cou masque le centre : on ne mesure que les deux panneaux |s| >= NECK.
Méthode : ligne de base = médiane glissante de b (fenêtre BASE_WIN) ; protrusion d = b - base ; bouts = pics de d (prominence >= PROM, distance >= MIN_SEP) ; pour chaque bout :
  p = prominence (H), w50 = largeur à mi-prominence (H), q = w50 / p  (triangle : q = base / (2 p) ~ 0,3-0,6 pour une pointe aiguë ; arche ou bout rond : q > 1).
Ajout (passe 41) : `hf_rms` = écart-type (H) du résidu haute fréquence b - gaussienne(b, HF_SIG) sur les panneaux : la DENTELURE de l'ourlet, indépendante du choix de seuils de pics (un peigne de dents de 0,02 H de pas n'a pas de « bouts » au sens de PROM mais un hf_rms élevé).
Sorties (par côté et agrégées) : bouts par H de panneau, protrusion médiane / p90, espacement médian et cv, q médian, part de bouts aigus (q < 0,7) et ronds (q > 1,4).
Toutes les grandeurs sont OBSERVÉES sur UN petit nombre de bouts : les intervalles de confiance (bootstrap 90 %) sont rendus, jamais omis.
"""
from __future__ import annotations

import numpy as np
from scipy import ndimage as ndi
from scipy.signal import find_peaks, peak_widths

NECK = 0.25      # H : en deçà, le cou / le col masquent ou polluent le contour
BASE_WIN = 0.30  # H : fenêtre de la ligne de base (plus large qu'un bout, plus étroite que le panneau)
PROM = 0.006     # H : prominence minimale (≈ 1,7 px sur la réf. 06, au-dessus du bruit JPEG)
MIN_SEP = 0.02   # H : écart minimal entre deux bouts
HF_SIG = 0.02    # H : échelle du lissage dont le résidu est la dentelure


def _tips(s: np.ndarray, b: np.ndarray, step: float) -> list[dict]:
    ok = ~np.isnan(b)
    if ok.sum() < 8:
        return []
    bb = np.interp(np.arange(len(b)), np.nonzero(ok)[0], b[ok])
    win = max(3, int(BASE_WIN / step) | 1)
    base = ndi.median_filter(bb, size=win, mode='nearest')
    d = ndi.gaussian_filter1d(bb - base, 1.0)
    pk, pr = find_peaks(d, prominence=PROM, distance=max(1, int(MIN_SEP / step)))
    if len(pk) == 0:
        return []
    w = peak_widths(d, pk, rel_height=0.5)[0] * step
    return [dict(s=float(s[i]), p=float(pr['prominences'][k]), w50=float(w[k]), q=float(w[k] / max(1e-9, pr['prominences'][k]))) for k, i in enumerate(pk)]


def _hf(s: np.ndarray, b: np.ndarray, step: float) -> np.ndarray:
    ok = ~np.isnan(b)
    if ok.sum() < 8:
        return np.array([])
    bb = np.interp(np.arange(len(b)), np.nonzero(ok)[0], b[ok])
    r = bb - ndi.gaussian_filter1d(bb, HF_SIG / step, mode='nearest')
    cut = int(2 * HF_SIG / step)   # bords : le filtre y est biaisé
    return r[cut:-cut] if len(r) > 2 * cut + 4 else np.array([])


def hem_stats(s: np.ndarray, b: np.ndarray, boot: int = 400, seed: int = 1) -> dict:
    step = float(np.median(np.diff(s)))
    tips: list[dict] = []
    span = 0.0
    hf: list[np.ndarray] = []
    for sign in (-1, 1):
        sel = (sign * s >= NECK) & ~np.isnan(b)
        if sel.sum() < 8:
            continue
        ss, bs = s[sel], b[sel]
        hf.append(_hf(ss, bs, step))
        span += float(ss.max() - ss.min()) if sign > 0 else float(ss.max() - ss.min())
        for t in _tips(ss, bs, step):
            t['side'] = sign
            tips.append(t)
    hfa = np.concatenate(hf) if hf else np.array([])
    hf_rms = round(float(np.std(hfa)), 5) if len(hfa) > 4 else None
    if not tips or span <= 0:
        return dict(n=0, span=span, hf_rms=hf_rms)
    p = np.array([t['p'] for t in tips]); q = np.array([t['q'] for t in tips])
    xs = []
    for sign in (-1, 1):
        x = sorted(t['s'] for t in tips if t['side'] == sign)
        xs += list(np.diff(x))
    sp = np.array(xs) if xs else np.array([np.nan])
    rng = np.random.default_rng(seed)
    def agg(idx: np.ndarray) -> list[float]:
        return [len(idx) / span, float(np.median(p[idx])), float(np.percentile(p[idx], 90)), float(np.median(q[idx])), float(np.mean(q[idx] < 0.7)), float(np.mean(q[idx] > 1.4))]
    full = agg(np.arange(len(tips)))
    bs = np.array([agg(rng.integers(0, len(tips), len(tips))) for _ in range(boot)])
    ci = [[float(np.percentile(bs[:, k], 5)), float(np.percentile(bs[:, k], 95))] for k in range(6)]
    names = ['tips_per_H', 'prot_med', 'prot_p90', 'q_med', 'share_sharp', 'share_round']
    out = {n: dict(v=round(full[k], 4), ci90=[round(ci[k][0], 4), round(ci[k][1], 4)]) for k, n in enumerate(names)}
    out.update(n=len(tips), span=round(span, 3), hf_rms=hf_rms, spacing_med=round(float(np.nanmedian(sp)), 4) if len(sp) else None,
               spacing_cv=round(float(np.nanstd(sp) / np.nanmean(sp)), 3) if len(sp) > 1 and np.nanmean(sp) > 0 else None)
    return out
