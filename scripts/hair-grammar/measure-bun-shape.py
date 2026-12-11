"""Mesure de la FORME fine des chignons (passe 28, docs/HAIR-BUN-SHAPE.md) : ce que `measure-buns.py` (disque RANSAC) ne voit pas — irrégularité du contour (touffes), nombre de lobes, solidité.
Entrées : `artefacts/hair-pass27/measure/ref<id>-buns.json` (disque ajusté, `px` = [cx, cy, r]) et `ref<id>-buns-mask.png` (masque cheveux de la passe 27, hors fond). Sortie : `artefacts/hair-pass28/measure/ref<id>-bun-shape.json` + planche de contrôle.
Définitions (toutes déterministes, états `observed` sauf mention) :
 - profil radial ρ(θ) : distance du centre du disque au point le plus lointain du masque dans la direction θ (arc extérieur/haut, comme l'ajustement : −20° … 150° depuis l'extérieur) ; normalisé par le rayon ajusté r ;
 - rugosité = écart-type de ρ/r − 1 sur l'arc libre (hors raccord au crâne, hors cadre) ;
 - lobes = maxima de ρ(θ) lissé (fenêtre 7°) de proéminence ≥ 0,05 r ; amplitude = proéminence moyenne / r ; largeur angulaire d'un lobe = écart moyen entre deux creux ;
 - solidité = aire du masque dans le disque 1,35 r (côté arc) / aire de son enveloppe convexe : 1 = disque plein, < 0,93 = touffes séparées par des creux.
Un chignon COUPÉ par le cadre (`cut`) n'a pas d'arc libre complet : la mesure porte sur l'arc visible seulement, marquée `partial`.
Usage : python3 scripts/hair-grammar/measure-bun-shape.py  (depuis la racine du dépôt)"""
from __future__ import annotations
import json
from pathlib import Path
import cv2, numpy as np
from scipy.signal import find_peaks

ROOT = Path(__file__).resolve().parents[2]
IN = ROOT / 'artefacts/hair-pass27/measure'; OUT = ROOT / 'artefacts/hair-pass28/measure'
ARC = (-20.0, 150.0); STEP = 1.0; SMOOTH_DEG = 7.0; PROM = 0.05


def radial_profile(mask: np.ndarray, c: tuple[float, float], r: float, sg: float) -> tuple[np.ndarray, np.ndarray]:
    """ρ(θ) pour θ de ARC[0] à ARC[1] (0° = vers l'extérieur, 90° = vers le haut). Rend (angles, ρ en px) ; ρ = NaN si le rayon sort du cadre avant de quitter le masque."""
    h, w = mask.shape; th = np.arange(ARC[0], ARC[1] + 1e-6, STEP); rho = np.full(th.shape, np.nan); ds = np.arange(0.5 * r, 2.4 * r, 0.5)
    for i, a in enumerate(th):
        x = c[0] + sg * ds * np.cos(np.radians(a)); y = c[1] - ds * np.sin(np.radians(a)); ok = (x >= 0) & (x < w) & (y >= 0) & (y < h)
        if not ok.any(): continue
        inside = np.zeros(ds.shape, bool); inside[ok] = mask[y[ok].astype(int), x[ok].astype(int)] > 0
        # le point le plus lointain du PREMIER segment continu à partir du centre (un flyaway détaché n'est pas le contour)
        k = 0
        while k < len(ds) and inside[k]: k += 1
        if k == 0 or k >= len(ds): continue                                   # centre hors masque, ou masque qui touche la limite de recherche : non mesurable
        if not ok[k]: continue                                                # sorti par le cadre, pas par le contour
        rho[i] = ds[k - 1]
    return th, rho


def lobes_of(th: np.ndarray, rho_n: np.ndarray) -> dict:
    good = ~np.isnan(rho_n)
    if good.sum() < 40: return dict(state='unknown', reason='arc libre < 40°')
    r = np.interp(th, th[good], rho_n[good]); k = max(1, int(round(SMOOTH_DEG / STEP))); ker = np.ones(k) / k; rs = np.convolve(np.pad(r, k, mode='edge'), ker, mode='same')[k:-k]
    pk, pr = find_peaks(rs, prominence=PROM); vl, _ = find_peaks(-rs, prominence=PROM)
    span = float(th[good].max() - th[good].min())
    return dict(state='observed', count=int(len(pk)), amp=round(float(np.mean(pr['prominences'])), 3) if len(pk) else 0.0, valleys=int(len(vl)), span_deg=round(span, 1),
                width_deg=round(float(np.mean(np.diff(th[pk]))), 1) if len(pk) > 1 else None, peaks_deg=[round(float(th[p]), 1) for p in pk])


def solidity(mask: np.ndarray, c: tuple[float, float], r: float, sg: float) -> float | None:
    h, w = mask.shape; yy, xx = np.mgrid[0:h, 0:w]; disc = np.hypot(xx - c[0], yy - c[1]) <= 1.35 * r
    side = (sg * (xx - c[0]) >= -0.2 * r) & (yy <= c[1] + 0.1 * r)               # côté extérieur/haut du chignon : hors raccord au crâne
    reg = ((mask > 0) & disc & side).astype(np.uint8)
    cnts, _ = cv2.findContours(reg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not cnts: return None
    big = max(cnts, key=cv2.contourArea); a = cv2.contourArea(big); hull = cv2.contourArea(cv2.convexHull(big))
    return round(float(a / hull), 3) if hull > 0 else None


def defects(mask: np.ndarray, c: tuple[float, float], r: float, sg: float) -> dict:
    """Creux du contour (défauts de convexité) de la région du chignon, indépendamment du centre ajusté : disque 1,15 r, côté extérieur/haut, ouverture morphologique 0,04 r (retire les mèches volantes). Un creux compte s'il est ≥ 0,06 r de profondeur ; `convexity` = périmètre de l'enveloppe / périmètre du contour (1 = convexe)."""
    h, w = mask.shape; yy, xx = np.mgrid[0:h, 0:w]; reg = ((mask > 0) & (np.hypot(xx - c[0], yy - c[1]) <= 1.15 * r) & (sg * (xx - c[0]) >= -0.1 * r) & (yy <= c[1] + 0.15 * r)).astype(np.uint8)
    k = max(3, int(0.04 * r) | 1); reg = cv2.morphologyEx(reg, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    cnts, _ = cv2.findContours(reg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not cnts: return dict(state='unknown')
    big = max(cnts, key=cv2.contourArea); hull = cv2.convexHull(big, returnPoints=False); df = cv2.convexityDefects(big, hull)
    rows = [] if df is None else np.asarray(df).reshape(-1, 4); deep = [(int(q[2]), q[3] / 256.0 / r) for q in rows if q[3] / 256.0 / r >= 0.06]
    # un creux sur la coupe basse (y > cy) n'est pas une touffe : écarté
    deep = [(i, d) for i, d in deep if big[i][0][1] <= c[1] + 0.05 * r]
    per = cv2.arcLength(big, True); hp = cv2.arcLength(cv2.convexHull(big), True)
    return dict(state='observed', n=len(deep), depth=[round(d, 3) for _, d in deep], convexity=round(float(hp / per), 3), pts=[tuple(map(int, big[i][0])) for i, _ in deep])


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True); allres = {}
    for rid in ('04', '15', '47'):
        j = json.loads((IN / f'ref{rid}-buns.json').read_text()); m = cv2.imread(str(IN / f'ref{rid}-buns-mask.png'), cv2.IMREAD_GRAYSCALE)
        ov = cv2.cvtColor(cv2.imread(str(ROOT / 'references/hair' / f'{rid}.jpg')), cv2.COLOR_BGR2RGB); res = []
        for b in j['buns']:
            if b['verdict'] == 'duplicate': continue
            cx, cy, r = b['px']; sg = -1.0 if b['side'] == 'L' else 1.0
            th, rho = radial_profile(m, (cx, cy), r, sg); rn = rho / r; good = ~np.isnan(rn)
            rough = float(np.nanstd(rn - 1.0)) if good.sum() > 20 else None
            L = lobes_of(th, rn); S = solidity(m, (cx, cy), r, sg); D = defects(m, (cx, cy), r, sg)
            res.append(dict(side=b['side'], verdict=b['verdict'], partial=bool(b['cut']) or int(good.sum()) < 0.8 * len(th), free_arc_deg=int(good.sum() * STEP), r_px=round(r, 1), roughness=None if rough is None else round(rough, 4),
                            rho_max=None if not good.any() else round(float(np.nanmax(rn)), 3), rho_min=None if not good.any() else round(float(np.nanmin(rn)), 3), lobes=L, solidity=S, defects={k: v for k, v in D.items() if k != 'pts'}))
            for pt in D.get('pts', []): cv2.circle(ov, pt, 6, (0, 255, 0), 2)
            for a, q in zip(th, rho):
                if not np.isnan(q): cv2.circle(ov, (int(cx + sg * q * np.cos(np.radians(a))), int(cy - q * np.sin(np.radians(a)))), 2, (255, 0, 255), -1)
            cv2.circle(ov, (int(cx), int(cy)), int(r), (0, 160, 255), 2)
        allres[rid] = res; cv2.imwrite(str(OUT / f'ref{rid}-bun-shape.png'), cv2.cvtColor(ov[:400], cv2.COLOR_RGB2BGR))
        (OUT / f'ref{rid}-bun-shape.json').write_text(json.dumps(res, indent=1, ensure_ascii=False))
        for q in res: print(rid, q['side'], q['verdict'], 'partial' if q['partial'] else 'full', 'arc', q['free_arc_deg'], 'rough', q['roughness'], 'rho', q['rho_min'], q['rho_max'], 'lobes', q['lobes'].get('count'), q['lobes'].get('amp'), 'sol', q['solidity'], 'defects', q['defects'].get('n'), q['defects'].get('depth'), q['defects'].get('convexity'))


if __name__ == '__main__': main()
