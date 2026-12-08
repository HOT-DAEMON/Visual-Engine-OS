"""Mesure de tresses sur les PIXELS d'une reference (passe 25, docs/HAIR-BRAID-MEASURE.md).
Entree : braid-picks.json (lignes centrales choisies a l'oeil : un point de depart, pas une mesure). Pour chaque tresse :
 1. la ligne est reechantillonnee (1 px) puis RECENTREE sur l'energie de texture du terrain (3 iterations, decalage lisse et borne) ;
 2. la tresse est REDRESSEE en bande (k le long de l'axe racine -> pointe, j en travers) : meme bande = meme mesure, quelle que soit la courbure ;
 3. mesures : largeur (bords par franchissement de seuil, par cote), PERIODE de tressage (autocorrelation du signal d'axe), ANGLE des chevrons (tenseur de structure),
    luminance racine / milieu / pointe, densite de reflets (pixels > moyenne locale + 1,6 sigma), courbure de l'axe.
Chaque mesure porte son etat : observed (calcul determinste sur les pixels), unknown (non determinable : raison). Les mesures en H ne sont observed que si H_px l'est (sinon deduced).
Usage : python3 measure-braid.py braid-picks.json <sortie.json> <dossier-bandes>"""
import sys, json, os
import numpy as np, cv2
from scipy import ndimage as ndi
from scipy.interpolate import splprep, splev

PICKS = json.load(open(sys.argv[1])); OUT = sys.argv[2]; STRIPS = sys.argv[3]; os.makedirs(STRIPS, exist_ok=True)
ROOT = os.path.dirname(os.path.abspath(sys.argv[1])) + '/../..'

def resample(pts, step=1.0):
    p = np.array(pts, float)
    if len(p) < 4: k = 1
    else: k = 3
    tck, _ = splprep([p[:, 0], p[:, 1]], k=k, s=len(p) * 4.0)
    u = np.linspace(0, 1, 4000); x, y = splev(u, tck); xy = np.stack([x, y], 1)
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]
    n = int(d[-1] / step); s = np.linspace(0, d[-1], n)
    return np.stack([np.interp(s, d, xy[:, 0]), np.interp(s, d, xy[:, 1])], 1)

def normals(c):
    t = np.gradient(ndi.gaussian_filter1d(c, 6, axis=0), axis=0); t /= (np.linalg.norm(t, axis=1, keepdims=True) + 1e-9)
    return t, np.stack([-t[:, 1], t[:, 0]], 1)

def strip(img, c, hw):
    t, nrm = normals(c); js = np.arange(-hw, hw + 1)
    X = c[:, 0:1] + nrm[:, 0:1] * js[None, :]; Y = c[:, 1:2] + nrm[:, 1:2] * js[None, :]
    return ndi.map_coordinates(img, [Y, X], order=1, mode='nearest')

def recentre(img, c, hw=60, iters=4):
    for _ in range(iters):
        S = strip(img, c, hw).astype(float)
        gk = np.abs(np.gradient(ndi.gaussian_filter(S, 1.0), axis=0)); gj = np.abs(np.gradient(ndi.gaussian_filter(S, 1.0), axis=1))
        E = ndi.gaussian_filter(gk + gj, (6, 4))
        # fenetre de largeur 2*hw/2 centree sur 0 : on ne se laisse pas attirer par une tresse voisine
        w = np.exp(-0.5 * (np.arange(-hw, hw + 1) / (hw * 0.55)) ** 2)[None, :]; E = E * w
        js = np.arange(-hw, hw + 1); cm = (E * js).sum(1) / (E.sum(1) + 1e-9)
        cm = ndi.gaussian_filter1d(np.clip(cm, -25, 25), 25)
        _, nrm = normals(c); c = c + nrm * cm[:, None]
    return c

def edges(S, hw):
    """largeur par cote : franchissement du seuil (corps + fond)/2 sur le profil moyen lisse le long de k (fenetre 25 px)."""
    prof = ndi.uniform_filter1d(S.astype(float), 25, axis=0)
    n = S.shape[0]; L = np.full(n, np.nan); R = np.full(n, np.nan); mid = hw
    for k in range(0, n, 3):
        p = prof[k]; body = np.median(p[mid - 8:mid + 9]); bgL = np.percentile(p[:10], 80); bgR = np.percentile(p[-10:], 80)
        for side, bg, arr in ((-1, bgL, L), (1, bgR, R)):
            if bg - body < 25: continue                     # fond aussi sombre que le corps : bord non determinable de ce cote
            thr = (bg + body) / 2
            rng = range(mid, 2 * hw + 1) if side > 0 else range(mid, -1, -1)
            for j in rng:
                if p[j] >= thr: arr[k] = abs(j - mid); break
    return L, R

def period(sig, w):
    """periode de tressage (px) par autocorrelation du signal d'axe detendance ; None si le pic n'est pas net."""
    s = sig - ndi.uniform_filter1d(sig, int(max(40, w * 3.0))); s = s - s.mean()
    ac = np.correlate(s, s, 'full')[len(s) - 1:]; ac /= ac[0] + 1e-9
    lo = int(max(8, 0.25 * w)); hi = int(min(len(ac) - 1, 3.0 * w))
    if hi <= lo + 3: return None, 0
    seg = ndi.gaussian_filter1d(ac[lo:hi], 1.5); pk = [i for i in range(1, len(seg) - 1) if seg[i] > seg[i - 1] and seg[i] >= seg[i + 1] and seg[i] > 0.08]
    if not pk: return None, 0
    mx = max(seg[q] for q in pk); i = min(q for q in pk if seg[q] >= 0.6 * mx)   # FONDAMENTALE : le premier pic net (le maximum tombe souvent sur le double : deux croisements)
    return float(lo + i), float(seg[i])

def chevron(S, hw, wpx):
    """angle d'orientation dominante des isophotes (degres, 0 = le long de l'axe, 90 = en travers) dans le coeur de la tresse ; coherence 0-1."""
    a = int(hw - 0.4 * wpx); b = int(hw + 0.4 * wpx)
    core = ndi.gaussian_filter(S[:, a:b].astype(float), 1.5)
    gk = ndi.sobel(core, axis=0); gj = ndi.sobel(core, axis=1)       # gk le long de k (axe), gj en travers
    mag = np.hypot(gk, gj); m = mag > np.percentile(mag, 75)
    # direction des BORDS (perpendiculaire au gradient), repliee dans [0, 90] : 0 = parallele a l'axe, 90 = en travers.
    # le V d'une tresse donne +a d'un cote et -a de l'autre : replier AVANT de moyenner (un tenseur moyenne les deux signes et s'annule).
    ang = np.degrees(np.arctan2(np.abs(gj[m]), np.abs(gk[m]) + 1e-9))   # angle du gradient a l'axe j ; bord = 90 - ce
    edge = 90.0 - ang; w = mag[m]
    h, _ = np.histogram(edge, bins=18, range=(0, 90), weights=w); mode = (np.argmax(h) + 0.5) * 5.0
    med = float(np.average(edge, weights=w)); share = float(h.max() / (h.sum() + 1e-9))
    return float(mode), float(med), share

def curvature(c):
    t, _ = normals(c); a = np.unwrap(np.arctan2(t[:, 1], t[:, 0])); L = len(c)
    return float(np.degrees(abs(a[-1] - a[0]))), float(np.abs(np.gradient(ndi.gaussian_filter1d(a, 10))).mean())

res = {'provenance': 'measure-braid.py : lignes choisies a l\'oeil (braid-picks.json), recentrees et mesurees sur les pixels', 'images': {}}
for iid, im in PICKS['images'].items():
    g = cv2.imread(os.path.join(ROOT, im['path']), 0); Hpx = im['H_px']; Hst = im['H_state']; out = {}
    for name, b in im['braids'].items():
        c = resample(b['pts']); c = recentre(g, c) if b.get('recentre', True) else c; n = len(c); hw0 = 70
        S0 = strip(g, c, hw0); L, R = edges(S0, hw0)
        w = np.nansum([L, R], axis=0); w[np.isnan(L) | np.isnan(R)] = np.nan
        wmed = float(np.nanmedian(w)) if np.isfinite(w).any() else None
        hw = hw0; wpx = wmed if wmed else 50.0
        S = S0
        centre = S[:, int(hw - 0.25 * wpx):int(hw + 0.25 * wpx) + 1].astype(float); sig = centre.mean(1)
        per, perq = period(sig, wpx); ang, angMean, coh = chevron(S, hw, wpx)
        q = [sig[int(n * f0):int(n * f1)].mean() / 255 for f0, f1 in ((0, 0.2), (0.4, 0.6), (0.8, 1.0))]
        loc = ndi.gaussian_filter(centre, 8); hl = float(((centre - loc) > 1.6 * centre.std()).mean()); p10, p50, p90 = [float(np.percentile(centre, v) / 255) for v in (10, 50, 90)]
        # profil de largeur (5 tranches racine -> pointe) pour la tete / corps / queue
        wprof = [float(np.nanmedian(w[int(n * a_):int(n * (a_ + 0.2))])) if np.isfinite(w[int(n * a_):int(n * (a_ + 0.2))]).any() else None for a_ in (0, 0.2, 0.4, 0.6, 0.8)]
        arc, bend = curvature(c); length = float(n)
        known = lambda v, st: ({'state': st, 'value': v} if v is not None else {'state': 'unknown'})
        if b.get('reliable', True) is False:
            vz = b['visual']; why = 'tresse sombre sur fond sombre : les seuils de luminance ne separent pas la tresse de son entourage (largeur mesuree 60 px contre ~30 lus) ; lecture visuelle sur grille seulement'
            dd = lambda v: {'state': 'deduced', 'value': v, 'confidence': 0.5, 'assumption': 'lecture visuelle sur crop quadrille, non mesuree'}
            out[name] = {'kind': b['kind'], 'reliable': False, 'why': why, 'Hpx': Hpx, 'lengthH': dd(vz['lengthPx'] / Hpx), 'widthH': dd(vz['widthPx'] / Hpx), 'plaitsPerH': dd(Hpx / vz['pitchPx']), 'periodOverWidth': dd(vz['pitchPx'] / vz['widthPx']),
                         'widthPx': {'state': 'unknown', 'why': why}, 'periodPx': {'state': 'unknown', 'why': why}, 'chevronEdgeMeanDeg': None, 'lumRootMidTip': {'state': 'unknown', 'why': why}, 'highlightShare': None}
            continue
        stH = Hst if Hst == 'observed' else 'deduced'
        out[name] = {
            'kind': b['kind'], 'lengthPx': known(length, 'observed'), 'lengthH': known(length / Hpx, stH),
            'widthPx': known(wmed, 'observed') if wmed else {'state': 'unknown', 'why': 'fond aussi sombre que le corps sur au moins un cote : bord non determinable'},
            'widthH': known(wmed / Hpx if wmed else None, stH),
            'widthProfilePx': wprof, 'widthSharePx': float(np.isfinite(w).mean()),
            'periodPx': known(per, 'observed') if per else {'state': 'unknown', 'why': 'pas de pic d\'autocorrelation net'}, 'periodQuality': perq,
            'periodOverWidth': known(per / wmed, 'observed') if (per and wmed) else {'state': 'unknown'},
            'plaitsPerH': known(Hpx / per, stH) if per else {'state': 'unknown'},
            'chevronEdgeModeDeg': known(ang, 'observed'), 'chevronEdgeMeanDeg': angMean, 'chevronModeShare': coh,
            'lumRootMidTip': {'state': 'observed', 'value': q}, 'lumP10P50P90': [p10, p50, p90], 'highlightShare': hl,
            'axisTurnDeg': arc, 'axisBend': bend, 'Hpx': Hpx,
        }
        # bande redressee : preuve visuelle (bande + profil)
        vis = cv2.cvtColor(S.astype(np.uint8), cv2.COLOR_GRAY2BGR); cv2.imwrite(f'{STRIPS}/strip-{iid}-{name}.png', cv2.rotate(vis, cv2.ROTATE_90_CLOCKWISE))
        ov = cv2.cvtColor(g, cv2.COLOR_GRAY2BGR); cv2.polylines(ov, [c.astype(np.int32)], False, (0, 0, 255), 2); cv2.imwrite(f'{STRIPS}/axis-{iid}-{name}.png', ov)
    res['images'][iid] = out
json.dump(res, open(OUT, 'w'), indent=1, ensure_ascii=False)
for iid, o in res['images'].items():
    for n, v in o.items():
        if v.get('reliable', True) is False: print(iid, n, 'visuel seulement', {k: round(v[k]['value'], 3) for k in ('lengthH', 'widthH', 'plaitsPerH', 'periodOverWidth')}); continue
        f = lambda k: (v[k].get('value') if isinstance(v[k], dict) else v[k])
        print(iid, n, 'L(H)', None if f('lengthH') is None else round(f('lengthH'), 3), 'w(px)', None if f('widthPx') is None else round(f('widthPx'), 1), 'per(px)', None if f('periodPx') is None else round(f('periodPx'), 1),
              'q', round(v['periodQuality'], 2), 'per/w', None if f('periodOverWidth') is None else round(f('periodOverWidth'), 2), 'chev', round(v['chevronEdgeModeDeg']['value'], 1), 'mean', round(v['chevronEdgeMeanDeg'], 1), 'share', round(v['chevronModeShare'], 2), 'lum', [round(float(x), 2) for x in v['lumRootMidTip']['value']], 'hl', round(v['highlightShare'], 3))
