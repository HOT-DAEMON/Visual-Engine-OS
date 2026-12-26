#!/usr/bin/env python3
"""Extrait PIXEL PAR PIXEL l'encre de l'enveloppe (paupières, cils, pli) et l'iris de chaque référence de shape-contours.json,
recale le bord de l'ouverture sur l'encre, puis écrit src/geometry/eye/opening-families.ts et envelope-ink.data.ts.
Usage : extract_envelopes.py [--debug DOSSIER] (superpositions masque / référence)."""
import json, os, sys, glob
import numpy as np, cv2
from scipy.optimize import least_squares

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SRC = os.path.join(ROOT, 'references/eyes')
data = json.load(open(os.path.join(SRC, 'shape-contours.json')))['shapes']
debug = sys.argv[sys.argv.index('--debug') + 1] if '--debug' in sys.argv else None
T = np.linspace(0, 1, 300)[:, None]

def bez(p0, c1, c2, p3, t=T):
    u = 1 - t
    return u**3*p0 + 3*u*u*t*c1 + 3*u*t*t*c2 + t**3*p3

def fit(pts):
    p0, p3 = pts[0], pts[-1]; d = p3 - p0
    x0 = np.concatenate([p0 + d/3, p0 + 2*d/3])
    def res(x):
        curve = bez(p0, x[:2], x[2:], p3)
        near = np.sqrt(((pts[1:-1, None, :] - curve[None])**2).sum(-1)).min(1)
        along = (curve - p0) @ d / (d @ d)
        back = np.minimum(np.diff(along), 0); out = np.maximum(-along, 0) + np.maximum(along - 1, 0)
        return np.concatenate([near, 0.01*(x - x0), 40*np.linalg.norm(d)*back, 3*np.linalg.norm(d)*out])
    best = None
    for lift in (-0.6, -0.3, 0.3, 0.6):
        r = least_squares(res, x0 + np.array([0, lift, 0, lift])*np.linalg.norm(d), loss='soft_l1', f_scale=4)
        if best is None or r.cost < best.cost: best = r
    return best.x[:2], best.x[2:]

def walk(mask, p, n, d):
    x, y = np.round(p + n*d).astype(int)
    return 0 <= x < mask.shape[1] and 0 <= y < mask.shape[0] and mask[y, x] > 0

def normals(curve, centre):
    tg = np.gradient(curve, axis=0); n = np.stack([-tg[:, 1], tg[:, 0]], axis=1); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9
    if ((curve - centre)*n).sum() < 0: n *= -1   # un seul sens pour tout le bord (sinon la normale se retourne sur un bord en S)
    return n

def refit(mask, pi, po, u1, u2, l2, l1, k):
    """Recale les deux bords sur le BORD INTÉRIEUR de l'encre (marche le long de la normale depuis l'intérieur), canthi libres."""
    U = bez(pi, u1, u2, po); L = bez(pi, l2, l1, po); c = np.vstack([U, L]).mean(0); H = np.ptp(np.vstack([U, L])[:, 1])
    ts = np.linspace(0.04, 0.96, 44)[:, None]; targets = []
    for (a, b), rin, rout in (((u1, u2), 0.22, 0.14), ((l2, l1), 0.16, 0.13)):
        cur = bez(pi, a, b, po, ts); nn = normals(cur, c); off = np.full(len(cur), np.nan)
        for i, (p, n) in enumerate(zip(cur, nn)):
            for d in np.arange(-rin*H, rout*H, 1.0):
                if walk(mask, p, n, d): off[i] = d + 0.7*k; break
        ok = ~np.isnan(off)
        if ok.sum() < 6: targets.append((cur, np.full(len(cur), 0.2))); continue
        # trou court (≤ 6 points) : interpolé ; trou long : AUCUNE encre à suivre, le tracé relevé à la main reste
        idx = np.arange(len(off)); full = np.interp(idx, idx[ok], off[ok])
        near_ = np.abs(idx[:, None] - idx[ok][None, :]).min(1)
        full = np.where(near_ > 3, full*np.clip(1 - (near_ - 3)/5, 0, 1), full)
        med = np.array([np.median(full[max(0, i-3):i+4]) for i in range(len(full))])
        targets.append((cur + nn*med[:, None], np.where(ok, 1.0, 0.35)))
    x0 = np.concatenate([pi, po, u1, u2, l2, l1])
    def res(x):
        p_, q_, a1, a2, b2, b1 = x.reshape(6, 2); out = []
        for (c1, c2), (tg, w) in zip(((a1, a2), (b2, b1)), targets):
            curve = bez(p_, c1, c2, q_)
            out.append(w*np.sqrt(((tg[:, None, :] - curve[None])**2).sum(-1)).min(1))
            d = q_ - p_; along = (curve - p_) @ d / (d @ d)
            out.append(40*np.linalg.norm(d)*np.minimum(np.diff(along), 0))
            out.append(3*np.linalg.norm(d)*(np.maximum(-along, 0) + np.maximum(along - 1, 0)))
        reg = (x - x0)*np.array([0.25]*4 + [0.02]*8)
        return np.concatenate(out + [reg])
    r = least_squares(res, x0, loss='soft_l1', f_scale=2*k)
    return r.x.reshape(6, 2)

def rim(mask, pi, c1, c2, po, centre, H, W, k, cap, floor):
    """Épaisseur de l'encre qui BORDE l'ouverture, en 25 points (fraction de la largeur) : le ruban continu de la paupière."""
    cur = bez(pi, c1, c2, po, np.linspace(0, 1, 25)[:, None]); nn = normals(cur, centre); th = []
    for p, n in zip(cur, nn):
        d, start = -1.5*k, None
        while d < cap*H:
            on = walk(mask, p, n, d)
            if start is None and on: start = d
            if start is None and d > 2.5*k: break
            if start is not None and not on: break
            d += 0.5
        th.append(max(floor*k, d if start is not None else 0))
    th = np.array(th); med = np.array([np.min(th[max(0, i-2):i+3]) for i in range(25)])   # MINIMUM local : le ruban reste DANS l'encre, les jours entre cils restent ouverts
    med = np.convolve(np.pad(med, 1, mode='edge'), [0.25, 0.5, 0.25], 'valid')
    med *= np.clip(np.minimum(np.arange(25), np.arange(25)[::-1])/3 + 0.35, 0, 1)   # effilé aux deux canthi
    return [round(float(v/abs(W)), 4) for v in med]

def source(ref):
    return glob.glob(os.path.join(SRC, ref.rstrip('abc') + '.*'))[0]

def load(s):
    """Recadrage élargi (marge pour les pointes et le pli), agrandi ; renvoie image, échelle et origine (pixels source)."""
    im = cv2.imread(source(s['ref'])); x0, y0, x1, y1 = s['box']; m = s.get('margin', 14)
    X0, Y0, X1, Y1 = max(0, x0 - m), max(0, y0 - m), min(im.shape[1], x1 + m), min(im.shape[0], y1 + m)
    k = s['cropWidth'] / (x1 - x0)
    big = cv2.resize(im[Y0:Y1, X0:X1], None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4)
    off = np.array([(x0 - X0)*k, (y0 - Y0)*k])
    return big, k, off, (X0, Y0)

def poly_mask(shape, pts):
    m = np.zeros(shape[:2], np.uint8); cv2.fillPoly(m, [np.round(pts).astype(np.int32)], 255); return m

def snap(dark, pts, step, reach):
    """Recale chaque point intérieur sur la transition encre → clair la plus proche, le long de la verticale (step = sens vers l'ouverture)."""
    out = pts.copy()
    for i in range(1, len(pts) - 1):
        x, y = np.round(pts[i]).astype(int); best = None
        for dy in range(-reach, reach + 1):
            a, b = y + dy, y + dy + step*3
            if not (0 <= x < dark.shape[1] and 0 <= a < dark.shape[0] and 0 <= b < dark.shape[0]): continue
            if dark[a, x] and not dark[a + step, x] and not dark[b, x] and (best is None or abs(dy) < abs(best)): best = dy
        if best is not None: out[i, 1] = y + best + 0.5*step
    return out

def paint_of(img, spec, off):
    """COULEURS relevées : médiane des pixels d'une zone (repère du recadrage, `box` absente = image entière) filtrés par teinte / saturation / valeur."""
    out = {}
    for name, q in spec.items():
        r = img
        if 'box' in q:
            x0, y0, x1, y1 = q['box']; r = img[max(0, int(y0 + off[1])):int(y1 + off[1]), max(0, int(x0 + off[0])):int(x1 + off[0])]
        hsv = cv2.cvtColor(r.astype(np.float32)/255, cv2.COLOR_BGR2HSV).reshape(-1, 3)
        h0, h1 = q.get('h', [0, 360]); s0, s1 = q['s']; v0, v1 = q['v']
        m = (hsv[:, 0] >= h0) & (hsv[:, 0] <= h1) & (hsv[:, 1] >= s0) & (hsv[:, 1] <= s1) & (hsv[:, 2] >= v0) & (hsv[:, 2] <= v1)
        if m.sum() >= 50:
            b, g, rd = np.median(r.reshape(-1, 3)[m], axis=0).astype(int); out[name] = f'#{rd:02x}{g:02x}{b:02x}'
    return out

def arc_crease(cnts, U, W, k):
    """PLI RECONSTRUIT : les arcs détachés au-dessus du bord haut sont parfois coupés par les annotations de la planche (flèches de la réf. 14). Ils sont remplacés
    par UN arc ajusté (cubique) sur leurs lignes médianes, d'épaisseur médiane mesurée et effilé aux deux bouts ; si l'ajustement dépasse 4 px source, on garde les tracés."""
    def above(c):
        xs, ys = c[:, 0], c[:, 1]
        lid = np.interp(xs, *U[np.argsort(U[:, 0])].T)
        thin = cv2.contourArea(c.astype(np.float32)) / (np.ptp(xs) + np.ptp(ys) + 1) < 0.02*abs(W)
        # un bout d'arc peut plonger près de la paupière : on juge la MAJORITÉ de ses points, et il doit rester mince
        return thin and (ys < lid).mean() > 0.95 and np.median(lid - ys) > 0.07*abs(W) and np.ptp(xs) > 0.02*abs(W)
    arcs = [c for c in cnts if above(c)]
    if len(arcs) < 1: return cnts
    cols, ths = [], []
    for c in arcs:
        x0, x1 = int(np.floor(c[:, 0].min())), int(np.ceil(c[:, 0].max())); y0 = int(np.floor(c[:, 1].min()))
        m = np.zeros((int(np.ptp(c[:, 1])) + 4, x1 - x0 + 2), np.uint8); cv2.fillPoly(m, [np.round(c - [x0, y0]).astype(np.int32)], 1)
        for i in range(m.shape[1]):
            ys = np.nonzero(m[:, i])[0]
            if len(ys) and len(ys) < 0.12*abs(W): cols.append((i + x0, ys.mean() + y0)); ths.append(len(ys))
    if len(cols) < 12: return cnts
    cols = np.array(cols); cols = cols[np.argsort(cols[:, 0])]
    c1, c2 = fit(cols)   # même ajustement de Bézier que les bords de l'ouverture (robuste : un bout isolé ne tire pas l'arc)
    arc = bez(cols[0], c1, c2, cols[-1])
    err = np.sqrt(((cols[:, None, :] - arc[None])**2).sum(-1)).min(1)
    if os.environ.get('ARC'): print('ARC', len(arcs), np.percentile(err, [50, 85, 95]).round(1), 4*k)
    if np.percentile(err, 85) > 4*k: return cnts
    arc = bez(cols[0], c1, c2, cols[-1], np.linspace(0, 1, 60)[:, None]); xs, ys = arc[:, 0], arc[:, 1]
    half = np.median(ths)*0.5*np.clip(np.sin(np.linspace(0.04, 0.96, 60)*np.pi)*1.25, 0.12, 1)
    ribbon = np.vstack([np.stack([xs, ys - half], 1), np.stack([xs[::-1], (ys + half)[::-1]], 1)])
    return [c for c in cnts if not above(c)] + [ribbon]

fams, inks, rims, paints = [], [], [], []
for name, s in data.items():
    img, k, off, _ = load(s)
    dark = (img.max(axis=2) < s.get('value', 105)).astype(np.uint8)
    if s.get('red'):   # cils rouges : ils font partie de l'enveloppe (réf. 38)
        dark |= ((img[:, :, 2] > 110) & (img[:, :, 1] < 75) & (img[:, :, 0] < 95)).astype(np.uint8)
    up = np.array(s['upper'], float) + off; lo = np.array(s['lower'], float) + off
    reach = int(round(5*k))
    up = snap(dark, up, +1, reach); lo = snap(dark, lo, -1, int(round(3*k)))
    pi, po = up[0], up[-1]; lo[0], lo[-1] = pi, po
    u1, u2 = fit(up); l2, l1 = fit(lo)
    U = bez(pi, u1, u2, po); L = bez(pi, l2, l1, po); opening = np.vstack([U, L[::-1]])
    # encre = pixels sombres, sauf le cœur de l'ouverture et l'iris (sombre lui aussi) ; une masse de cils qui déborde sous le bord relevé reste de l'encre
    inside = poly_mask(img.shape, opening)
    core = cv2.erode(inside, np.ones((3, 3), np.uint8), iterations=max(1, int(round(s.get('band', 4.5)*k))))
    cx, cy, rx, ry = s['iris']; cx += off[0]; cy += off[1]
    disc = np.zeros(img.shape[:2], np.uint8); cv2.ellipse(disc, (int(cx), int(cy)), (int(rx*1.07), int(ry*1.07)), 0, 0, 360, 255, -1)
    disc &= cv2.erode(inside, np.ones((3, 3), np.uint8), iterations=max(1, int(round(0.8*k))))
    ink = dark & (core == 0) & (disc == 0)
    n, lab, stats, _c = cv2.connectedComponentsWithStats(ink, 8)
    near = cv2.dilate(poly_mask(img.shape, opening), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(s.get('near', 17)*k)*2 + 1,)*2))
    keep = np.zeros_like(ink)
    for c in range(1, n):
        comp = lab == c
        x_, y_, w_, h_, area = stats[c]
        sliver = (x_ <= 0 or y_ <= 0 or x_ + w_ >= img.shape[1] or y_ + h_ >= img.shape[0]) and area < 0.02*img.shape[0]*img.shape[1]   # fragment de l'œil voisin coupé par le recadrage
        speck = min(w_, h_) <= 1.6*k and area < 40*k   # trait sous le pixel et demi, très court : bruit, pas un cil
        if not speck and area >= (s.get('minArea', 1.6)*k)**2 and not sliver and (near[comp] > 0).mean() > s.get('nearShare', 0.2): keep[comp] = 1
    if 'within' in s: keep &= (poly_mask(img.shape, np.array(s['within'], float) + off) > 0).astype(np.uint8)
    for q in s.get('exclude', []): keep[poly_mask(img.shape, np.array(q, float) + off) > 0] = 0
    bridge = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(1.1*k)*2 + 1,)*2)   # un cil à un pixel de sa paupière lui est raccordé
    keep = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, bridge) & (disc == 0).astype(np.uint8)
    deep = cv2.erode(inside, bridge, iterations=2)
    n4, lab4, st4, _c4 = cv2.connectedComponentsWithStats(keep, 8)
    for c in range(1, n4):
        comp = lab4 == c; area = st4[c, cv2.CC_STAT_AREA]
        if area < (s.get('crumb', 2.6)*k)**2 or (area < 0.03*inside.sum()/255 and (deep[comp] > 0).mean() > 0.5): keep[comp] = 0   # miette ou reste d'iris
    for _pass in range(2):
        pi, po, u1, u2, l2, l1 = refit(keep, pi, po, u1, u2, l2, l1, k)
    U = bez(pi, u1, u2, po); L = bez(pi, l2, l1, po); opening = np.vstack([U, L[::-1]])
    # l'ouverture est recalée : toute encre enfoncée au-delà de la tolérance est un reste d'iris, pas un cil
    keep &= (cv2.erode(poly_mask(img.shape, opening), np.ones((3, 3), np.uint8), iterations=max(1, int(round(s.get('inset', 2.2)*k)))) == 0).astype(np.uint8)
    if s.get('close'):   # référence peinte : le grain du pinceau est refermé, les trous minuscules comblés (les vrais jours, larges, restent)
        keep = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(s['close']*k)*2 + 1,)*2)) & (disc == 0).astype(np.uint8)
        n3, lab3, st3, _c3 = cv2.connectedComponentsWithStats((keep == 0).astype(np.uint8), 4)
        for c in range(1, n3):
            if st3[c, cv2.CC_STAT_AREA] < (s.get('hole', 6)*k)**2: keep[lab3 == c] = 1
    keep = (cv2.GaussianBlur(keep.astype(np.float32), (0, 0), s.get('blur', 0.35)*k) > 0.5).astype(np.uint8)
    cnts, _h = cv2.findContours(keep, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    def smooth(c):   # lissage circulaire léger : retire le crénelage des petites références sans arrondir les pointes
        p = c[:, 0, :].astype(np.float32); sg = 0.42*k; r = max(1, int(3*sg))
        if len(p) <= 2*r + 1: return c
        g = np.exp(-0.5*(np.arange(-r, r + 1)/sg)**2); g /= g.sum(); q_ = np.concatenate([p[-r:], p, p[:r]])
        return np.stack([np.convolve(q_[:, i], g, 'valid') for i in (0, 1)], axis=1).astype(np.float32)[:, None, :]
    cnts = [cv2.approxPolyDP(smooth(c), 0.2*k, True)[:, 0, :].astype(float) + 0.5 for c in cnts if cv2.contourArea(c) >= (1.2*k)**2]
    if s.get('arcCrease'): cnts = arc_crease(cnts, U, po[0] - pi[0], k)
    if s.get('paint'): paints.append((name, paint_of(img, s['paint'], off)))
    # repère normalisé : x = fraction interne → externe, y = fraction de la boîte de l'ouverture
    W = po[0] - pi[0]; ys = np.vstack([U, L])[:, 1]; ymin, H = ys.min(), ys.max() - ys.min()
    N = lambda p: [round(float((p[0] - pi[0])/W), 4), round(float((p[1] - ymin)/H), 4)]
    centre = np.vstack([U, L]).mean(0)
    rims.append((name, rim(keep, pi, u1, u2, po, centre, H, W, k, 0.3, 0.9), rim(keep, pi, l2, l1, po, centre, H, W, k, 0.12, 0.45)))
    fams.append((name, s['ref'], {kk: N(v) for kk, v in dict(pi=pi, po=po, u1=u1, u2=u2, l1=l1, l2=l2).items()},
                 round(float(H/abs(W)), 4), {'cx': N((cx, cy))[0], 'cy': N((cx, cy))[1], 'rx': round(float(rx/abs(W)), 4), 'ry': round(float(ry/abs(W)), 4)}))
    inks.append((name, [[v for p in c for v in N(p)] for c in cnts]))
    s['_norm'] = {'pi': pi.tolist(), 'W': float(W), 'ymin': float(ymin), 'H': float(H), 'off': off.tolist(), 'k': float(k)}
    if debug:
        ov = img.copy(); ov[keep > 0] = (0.35*ov[keep > 0] + 0.65*np.array([0, 200, 0])).astype(np.uint8)
        cv2.polylines(ov, [np.round(U).astype(np.int32)], False, (255, 0, 255), 2); cv2.polylines(ov, [np.round(L).astype(np.int32)], False, (255, 160, 0), 2)
        cv2.ellipse(ov, (int(cx), int(cy)), (int(rx), int(ry)), 0, 0, 360, (255, 255, 0), 2)
        cv2.imwrite(os.path.join(debug, f'ink-{name}.png'), ov)
        cv2.imwrite(os.path.join(debug, f'mask-{name}.png'), 255 - keep*255)
        json.dump({**s['_norm'], 'w': img.shape[1], 'h': img.shape[0]}, open(os.path.join(debug, f'norm-{name}.json'), 'w'))
        cv2.imwrite(os.path.join(debug, f'ref-{name}.png'), img)
    print(name, 'aspect', round(float(H/abs(W)), 3), 'contours', len(cnts), 'points', sum(len(c) for c in cnts))

pair = lambda v: f'[{v[0]}, {v[1]}]'
L_ = ["/** GÉNÉRÉ par scripts/eye-refs/extract_envelopes.py (ne pas éditer) : ouverture et iris relevés sur les PIXELS de references/eyes.",
      " * Repère : x en fraction de la distance entre canthi (0 = interne), y en fraction de la hauteur de la boîte de l'ouverture ; rayons d'iris en fraction de la largeur. */",
      "export const TRACED_FAMILIES = [" + ', '.join(f"'{f[0]}'" for f in fams) + "] as const;",
      "export type TracedFamily = (typeof TRACED_FAMILIES)[number];", "type P = readonly [number, number];",
      "export interface TracedShape { readonly ref: string; readonly pi: P; readonly po: P; readonly u1: P; readonly u2: P; readonly l1: P; readonly l2: P; readonly aspect: number; readonly iris: { readonly cx: number; readonly cy: number; readonly rx: number; readonly ry: number } }",
      "export const TRACED_SHAPES: Record<TracedFamily, TracedShape> = {"]
for name, ref, c, a, ir in fams:
    L_.append(f"  '{name}': {{ ref: '{ref}', " + ', '.join(f'{kk}: {pair(c[kk])}' for kk in ('pi', 'po', 'u1', 'u2', 'l1', 'l2')) + f", aspect: {a}, iris: {{ cx: {ir['cx']}, cy: {ir['cy']}, rx: {ir['rx']}, ry: {ir['ry']} }} }},")
L_.append('};')
L_.append("/** Couleurs d'habillage MESURÉES sur la référence : `halo` = fard autour des paupières, `line` = liner du bas, `cast` = ombre portée teintée sur le globe. */")
L_.append('export const TRACED_PAINT: Partial<Record<TracedFamily, { readonly halo?: string; readonly line?: string; readonly cast?: string }>> = {')
for name, c in paints:
    L_.append(f"  '{name}': {{ " + ', '.join(f"{kk}: '{v}'" for kk, v in c.items()) + ' },')
L_.append('};')
open(os.path.join(ROOT, 'src/geometry/eye/opening-families.ts'), 'w').write('\n'.join(L_) + '\n')
D = ["/** GÉNÉRÉ par scripts/eye-refs/extract_envelopes.py (ne pas éditer) : contours d'encre (x0, y0, x1, y1…) dans le repère de opening-families.ts ; remplissage pair/impair. */",
     "import type { TracedFamily } from './opening-families';", "export const TRACED_INK: Record<TracedFamily, readonly (readonly number[])[]> = {"]
for name, cs in inks:
    D.append(f"  '{name}': [" + ','.join('[' + ','.join(f'{v:g}' for v in c) + ']' for c in cs) + '],')
D.append('};')
D.append("/** Épaisseur du ruban de paupière le long de chaque bord, 25 points du canthus interne à l'externe (fraction de la largeur). */")
D.append("export const TRACED_RIMS: Record<TracedFamily, { readonly upper: readonly number[]; readonly lower: readonly number[] }> = {")
for name, u, l in rims:
    D.append(f"  '{name}': {{ upper: [{','.join(f'{v:g}' for v in u)}], lower: [{','.join(f'{v:g}' for v in l)}] }},")
D.append('};')
open(os.path.join(ROOT, 'src/geometry/eye/envelope-ink.data.ts'), 'w').write('\n'.join(D) + '\n')
