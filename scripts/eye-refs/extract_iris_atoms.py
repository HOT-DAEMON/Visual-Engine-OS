#!/usr/bin/env python3
"""
MESURES ATOMIQUES D'IRIS (passe 12) : `python3 scripts/eye-refs/extract_iris_atoms.py` -> `references/eyes/measures-iris-atoms.json` + `artefacts/eyes-pass12/refs/*.png`.

Complète `extract_iris_photos.py` (passe 9/10 : couleurs, limbe, pupille, ton) par ce qui manquait pour le détail pixel par pixel :
  - FENTES RADIALES sombres (réf. 04) : minima angulaires étroits de luminance, par bande de rayon -> nombre, largeur (deg), profondeur, étendue radiale ;
  - CELLULES / FACETTES (réf. 07) : composantes connexes entre arêtes (Canny) dans l'iris -> distribution d'aires (fraction de l'aire de l'iris), élongation, solidité ;
  - ÉTOILES (réf. 10b) et éclats : composantes très claires et peu saturées -> longueur de Feret / rayon d'iris, aire, rayon polaire ;
  - ANNEAU et BRAISES (réf. 10a) : position et épaisseur de l'anneau clair-chaud, modulation angulaire (tirets), petits points lumineux (taille, rayon) ;
  - PART SOMBRE PAR BANDE RADIALE (toutes) : où se trouve le noir de l'iris (le moteur le plaçait trop bas).
Les ellipses viennent de `measures-iris-photos.json` (limbe, ou annotation humaine quand le limbe est coupé par la paupière : 10a). Aucune valeur n'est interprétée ici.
"""
import json, os, sys
import cv2
import numpy as np

REF = 'references/eyes'
OUT = 'artefacts/eyes-pass12/refs'
os.makedirs(OUT, exist_ok=True)
meas = json.load(open(f'{REF}/measures-iris-photos.json'))['eyes']
byid = {e['id']: e for e in meas}


def ellipse(e):
    a = e['annotation']; l = e['limbe']
    if e['id'] == '10a':
        return a['cx'], a['cy'], a['rx'], a['ry']
    return l['cx'], l['cy'], l['rx'], l['ry']


def polar(img, cx, cy, rx, ry, nr=160, na=720, r0=0.0, r1=1.0):
    """Déroulé polaire de l'iris : lignes = rayon normalisé (r0..r1), colonnes = angle (0° = droite, sens horaire écran)."""
    rr = np.linspace(r0, r1, nr)[:, None]; aa = np.linspace(0, 2 * np.pi, na, endpoint=False)[None, :]
    mx = (cx + rx * rr * np.cos(aa)).astype(np.float32); my = (cy + ry * rr * np.sin(aa)).astype(np.float32)
    return cv2.remap(img, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def lum(bgr):
    b, g, r = [bgr[..., i].astype(np.float32) for i in (0, 1, 2)]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def disc_mask(shape, cx, cy, rx, ry, rho=0.92):
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    return ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= rho ** 2


def slits(bgr, cx, cy, rx, ry, rho_lo=0.30, rho_hi=0.90):
    """Minima angulaires étroits : sur chaque bande de rayon, L(angle) - moyenne glissante (fenêtre 24°) ; un creux < -`depth` sur <= 6° est une fente."""
    P = lum(polar(bgr, cx, cy, rx, ry, nr=120, na=720, r0=rho_lo, r1=rho_hi))
    k = 48                                       # 24° en pas de 0,5°
    found = []
    nb = 6
    for b in range(nb):
        band = P[b * (120 // nb):(b + 1) * (120 // nb)].mean(axis=0)
        ext = np.concatenate([band[-k:], band, band[:k]])
        base = np.convolve(ext, np.ones(k) / k, mode='same')[k:-k]
        d = band - base
        thr = -max(18.0, 0.6 * float(np.std(d)))
        below = d < thr
        # composantes angulaires cycliques
        i = 0
        while i < len(below):
            if below[i]:
                j = i
                while j + 1 < len(below) and below[j + 1]: j += 1
                w = (j - i + 1) * 0.5
                if w <= 6.0:
                    found.append({'band': b, 'rho': round(rho_lo + (rho_hi - rho_lo) * (b + 0.5) / nb, 3), 'angDeg': round(((i + j) / 2) * 0.5, 1), 'widthDeg': w, 'depth': round(float(-d[i:j + 1].min()), 1)})
                i = j + 1
            else: i += 1
    # fentes persistantes : même angle (±3°) dans >= 3 bandes
    ang = np.array([f['angDeg'] for f in found]) if found else np.array([])
    persistent = []
    used = set()
    for n, f in enumerate(found):
        if n in used: continue
        grp = [m for m, g in enumerate(found) if abs(((g['angDeg'] - f['angDeg']) + 180) % 360 - 180) <= 3.0]
        bands = {found[m]['band'] for m in grp}
        if len(bands) >= 3:
            used.update(grp)
            # DÉRIVE (passe 13) : angle de la fente à la bande la plus interne et à la plus externe du groupe -> une fente droite dérive de ~0°, une fente courbe (réf. 04) de plusieurs degrés
            bi = min(bands); bo = max(bands)
            ai = np.mean([found[m]['angDeg'] for m in grp if found[m]['band'] == bi]); ao = np.mean([found[m]['angDeg'] for m in grp if found[m]['band'] == bo])
            drift = ((ao - ai) + 180) % 360 - 180
            persistent.append({'angDeg': round(float(np.mean([found[m]['angDeg'] for m in grp])), 1), 'bands': len(bands), 'widthDeg': round(float(np.mean([found[m]['widthDeg'] for m in grp])), 2), 'depth': round(float(np.mean([found[m]['depth'] for m in grp])), 1), 'rhoMin': min(found[m]['rho'] for m in grp), 'rhoMax': max(found[m]['rho'] for m in grp), 'driftDeg': round(float(drift), 2), 'spanRho': round(float(max(found[m]['rho'] for m in grp) - min(found[m]['rho'] for m in grp)), 3)})
    return {'raw': len(found), 'persistent': persistent, 'persistentCount': len(persistent),
            'meanWidthDeg': round(float(np.mean([p['widthDeg'] for p in persistent])), 2) if persistent else None,
            'meanDepth': round(float(np.mean([p['depth'] for p in persistent])), 1) if persistent else None,
            'meanAbsDriftDeg': round(float(np.mean([abs(p['driftDeg']) for p in persistent])), 2) if persistent else None,
            'meanDriftPerRho': round(float(np.mean([abs(p['driftDeg']) / max(0.05, p['spanRho']) for p in persistent])), 2) if persistent else None}


def cells(bgr, cx, cy, rx, ry):
    """Cellules entre arêtes : Canny sur la luminance lissée, composantes connexes du complément dans l'iris (rho 0,3–0,9)."""
    g = cv2.GaussianBlur(lum(bgr), (0, 0), 1.1).astype(np.uint8)
    e = cv2.Canny(g, 40, 110)
    e = cv2.dilate(e, np.ones((2, 2), np.uint8))
    m = disc_mask(bgr.shape, cx, cy, rx, ry, 0.9) & ~disc_mask(bgr.shape, cx, cy, rx, ry, 0.3)
    free = ((e == 0) & m).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(free, connectivity=4)
    area_iris = np.pi * rx * ry
    out = []
    for i in range(1, n):
        a = int(st[i, cv2.CC_STAT_AREA])
        if a < 12 or a > 0.08 * area_iris: continue
        cnt, _ = cv2.findContours((lab == i).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        c = max(cnt, key=cv2.contourArea); hull = cv2.convexHull(c); ha = cv2.contourArea(hull)
        if len(c) >= 5:
            (_, _), (w, h), _ = cv2.minAreaRect(c); el = max(w, h) / max(1.0, min(w, h))
        else: el = 1.0
        out.append((a / area_iris, el, cv2.contourArea(c) / ha if ha > 0 else 1.0))
    A = np.array([o[0] for o in out]) if out else np.array([0.0])
    return {'count': len(out), 'areaMedian': round(float(np.median(A)), 5), 'areaP10': round(float(np.percentile(A, 10)), 5), 'areaP90': round(float(np.percentile(A, 90)), 5),
            'areaCV': round(float(np.std(A) / max(1e-9, np.mean(A))), 3), 'elongationMedian': round(float(np.median([o[1] for o in out])), 2) if out else None,
            'solidityMedian': round(float(np.median([o[2] for o in out])), 3) if out else None}


def stars(bgr, cx, cy, rx, ry):
    """Éclats : V > 0,93 et S < 0,35 (comme les reflets du ton) ; Feret / rayon d'iris et position polaire."""
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(np.float32)
    mask = ((hsv[..., 2] / 255 > 0.93) & (hsv[..., 1] / 255 < 0.35)).astype(np.uint8)
    m = disc_mask(bgr.shape, cx, cy, rx, ry, 1.0)
    mask = mask & m.astype(np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    R = (rx + ry) / 2
    # CORPS des étoiles : ouverture (noyau = 5 % du rayon d'iris) -> retire les rayons fins qui relient les étoiles entre elles et au reflet central ;
    # sans elle, les composantes fusionnent (Feret > 1,8 R : mesure fausse, constatée au premier jet sur 10b)
    kk = max(3, int(round(0.05 * R))) | 1
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (kk, kk)))
    n, lab, st, cen = cv2.connectedComponentsWithStats(mask, connectivity=8)
    # SÉPARATION (passe 13) : des corps qui se touchent (arc blanc + flare central, étoiles de l'anneau reliées par leurs pointes) formaient une seule composante (Feret 1,0 R sur ice).
    # Bassins versants sur la transformée de distance, marqueurs = h-maxima (h = 30 % du maximum de la composante) : on ne coupe qu'aux VRAIS étranglements ; un flare à plusieurs bras reste entier.
    from skimage.morphology import h_maxima
    dist = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
    mk = np.zeros(mask.shape, np.int32); nm = 0
    for i in range(1, n):
        sel = lab == i; mx = float(dist[sel].max()) if sel.any() else 0.0
        if mx < 0.02 * R: continue
        hm = h_maxima(np.where(sel, dist, 0).astype(np.float32), 0.30 * mx) & sel
        c, l2 = cv2.connectedComponents(hm.astype(np.uint8))
        for j in range(1, c): nm += 1; mk[l2 == j] = nm
    if nm > n - 1:                                   # au moins une composante a plusieurs marqueurs : on sépare
        from skimage.segmentation import watershed
        lab = watershed(-dist, mk, mask=mask > 0).astype(np.int32); n = nm + 1
        st = np.zeros((n, 5), np.int32); cen = np.zeros((n, 2))
        for i in range(1, n):
            ys, xs = np.where(lab == i)
            if len(xs): st[i, cv2.CC_STAT_AREA] = len(xs); cen[i] = (xs.mean(), ys.mean())
    items = []
    for i in range(1, n):
        a = int(st[i, cv2.CC_STAT_AREA])
        if a < 20: continue
        pts = np.column_stack(np.where(lab == i))[:, ::-1].astype(np.float32)
        hull = cv2.convexHull(pts).reshape(-1, 2)
        d = max(np.hypot(*(p - q)) for p in hull for q in hull) if len(hull) > 1 else 0
        px, py = cen[i]; rho = float(np.hypot((px - cx) / rx, (py - cy) / ry))
        items.append({'feretOverR': round(float(d / R), 3), 'areaOverIris': round(a / (np.pi * rx * ry), 5), 'rho': round(rho, 3), 'angDeg': round(float(np.degrees(np.arctan2(py - cy, px - cx)) % 360), 1)})
    items.sort(key=lambda t: -t['feretOverR'])
    return {'count': len(items), 'top': items[:12], 'feretMax': items[0]['feretOverR'] if items else None,
            'feretTop6Mean': round(float(np.mean([t['feretOverR'] for t in items[:6]])), 3) if len(items) >= 1 else None}


def _extent(p, centre_frac=0.2, frac=0.5):
    """Largeur à `frac` de la hauteur (fond = 10e centile du profil) du pic le plus fort près du centre du profil, en unités d'échantillon."""
    n = len(p); lo, hi = n // 2 - int(n * centre_frac), n // 2 + int(n * centre_frac)
    i = lo + int(np.argmax(p[lo:hi])); pk = float(p[i]); bg = float(np.percentile(p, 10)); h = bg + frac * (pk - bg)
    a = i
    while a > 0 and p[a] > h: a -= 1
    b = i
    while b < n - 1 and p[b] > h: b += 1
    return b - a, pk, bg


def star_extents(bgr, cx, cy, rx, ry, rho_lo=0.55, rho_hi=0.92, min_sep_deg=25.0, frac=0.5):
    """ÉTOILES SEULES (passe 41) : longueur (axe radial) et largeur (axe tangentiel) de chaque étoile à mi-hauteur de SON pic de luminance, fond = 10e centile du profil local.
    Les halos, anneaux et fusions n'y entrent pas (le détecteur `stars` mesurait des composantes seuillées : une composante fusionnée avec l'éclat central valait 0,81 R et tirait la moyenne des 6 premières à 0,47 R).
    Pics : maxima angulaires du maximum radial de luminance dans la bande [rho_lo, rho_hi], séparés d'au moins `min_sep_deg`. Unités : rayon d'iris moyen R."""
    from scipy.ndimage import gaussian_filter, map_coordinates
    L = lum(bgr); G = gaussian_filter(L, 1.2); R = (rx + ry) / 2
    # sélection des pics sur le canal MINIMUM (min(B, G, R)) lissé : seuls le blanc / crème des cœurs d'étoiles le maintiennent haut, les arcs cyan (R bas), la sclère grise et le liseré lavande du limbe restent bas
    TH = gaussian_filter(bgr.min(axis=2).astype(np.float32), 1.2)
    na = 720; P = polar(TH[..., None].repeat(3, -1), cx, cy, rx, ry, nr=120, na=na, r0=rho_lo, r1=rho_hi)[..., 0]
    prof = P.max(0); ring = np.concatenate([prof, prof, prof]); order = np.argsort(-prof); sep = int(min_sep_deg / 360 * na); taken = []
    floor = float(np.percentile(prof, 50)) + 0.25 * (float(prof.max()) - float(np.percentile(prof, 50)))
    for k in order:
        if prof[k] < floor or int(np.argmax(P[:, k])) in (0, P.shape[0] - 1): continue          # maximum au bord de la bande = rayon de l'éclat central ou lueur du limbe : écarté AVANT la sélection, sinon il bloque les vraies étoiles voisines (règle des 25°)
        if any(min(abs(k - t), na - abs(k - t)) < sep for t in taken): continue
        if ring[na + k] < ring[na + k - 3] or ring[na + k] < ring[na + (k + 3)]: continue
        taken.append(int(k))
    items = []
    for k in taken:
        r_i = int(np.argmax(P[:, k]))
        rho = rho_lo + (rho_hi - rho_lo) * r_i / (P.shape[0] - 1); a = 2 * np.pi * k / na
        px, py = cx + rho * rx * np.cos(a), cy + rho * ry * np.sin(a); d_r = np.array([np.cos(a), np.sin(a)]); d_t = np.array([-d_r[1], d_r[0]])
        t = np.linspace(-0.45 * R, 0.45 * R, 300); out = []
        for d in (d_r, d_t):
            pr = map_coordinates(L, [py + t * d[1], px + t * d[0]], order=1, mode='nearest'); w, pk, bg = _extent(pr, frac=frac); out.append((w * (t[1] - t[0]) / R, pk, bg))
        items.append({'angDeg': round(float(np.degrees(a)), 1), 'rho': round(float(rho), 3), 'lenOverR': round(float(out[0][0]), 3), 'widOverR': round(float(out[1][0]), 3), 'peak': round(out[0][1], 1), 'contrast': round(out[0][1] - out[0][2], 1)})
    items.sort(key=lambda t: t['angDeg'])
    ln = [t['lenOverR'] for t in items]; wd = [t['widOverR'] for t in items]
    return {'count': len(items), 'stars': items, 'lenMedian': round(float(np.median(ln)), 3) if ln else None, 'widMedian': round(float(np.median(wd)), 3) if wd else None,
            'lenP25': round(float(np.percentile(ln, 25)), 3) if ln else None, 'lenP75': round(float(np.percentile(ln, 75)), 3) if ln else None}


def stars_alone_refs():
    """Passe 41 : étoiles seules sur les références à étoiles -> references/eyes/measures-iris-stars.json."""
    res = {}
    for e in meas:
        if e['id'] not in ('10b', '10a', '07', '04'): continue
        bgr = cv2.imread(f"{REF}/{e['file']}"); cx, cy, rx, ry = ellipse(e); res[e['id']] = star_extents(bgr, cx, cy, rx, ry)
    json.dump({'method': "star_extents : pic de luminance par secteur (bande rho 0,55-0,92, séparation 25 deg), longueur radiale et largeur tangentielle à mi-hauteur, fond = 10e centile ; halos et anneaux exclus par construction ; rien d'interprété", 'eyes': res}, open(f'{REF}/measures-iris-stars.json', 'w'), indent=1, ensure_ascii=False)
    print({k: (v['count'], v['lenMedian'], v['widMedian']) for k, v in res.items()})


def ring_embers(bgr, cx, cy, rx, ry):
    """Anneau chaud (10a) : profil radial de S x V ; modulation angulaire à la crête ; braises = petits points clairs hors de l'anneau."""
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(np.float32)
    sv = (hsv[..., 1] / 255) * (hsv[..., 2] / 255)
    Psv = polar(sv.astype(np.float32), cx, cy, rx, ry, nr=100, na=720, r0=0.0, r1=1.0)
    prof = Psv.mean(axis=1)
    i = int(np.argmax(prof[15:85])) + 15
    peak = i / 99.0
    half = prof[i] * 0.5 + prof.min() * 0.5
    lo = i
    while lo > 0 and prof[lo] > half: lo -= 1
    hi = i
    while hi < 99 and prof[hi] > half: hi += 1
    ringA = Psv[max(0, i - 2):i + 3].mean(axis=0)
    ringA = (ringA - ringA.min()) / max(1e-6, ringA.max() - ringA.min())
    on = ringA > 0.5
    runs = int(np.sum(on & ~np.roll(on, 1)))
    return {'ringRho': round(peak, 3), 'ringWidthRho': round((hi - lo) / 99.0, 3), 'ringContrast': round(float(prof[i] - np.median(prof)), 3), 'angularDashes': runs, 'dutyCycle': round(float(on.mean()), 3)}


def dark_by_band(bgr, cx, cy, rx, ry):
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(np.float32)
    P = lum(polar(bgr, cx, cy, rx, ry, nr=90, na=360, r0=0.0, r1=0.9))
    refl = polar(((hsv[..., 2] / 255 > 0.93) & (hsv[..., 1] / 255 < 0.35)).astype(np.uint8) * 255, cx, cy, rx, ry, nr=90, na=360, r0=0.0, r1=0.9) > 0
    out = []
    for lo, hi in ((0.0, 0.2), (0.2, 0.4), (0.4, 0.6), (0.6, 0.8), (0.8, 0.9)):
        a, b = int(lo / 0.9 * 90), int(hi / 0.9 * 90)
        sub = P[a:b]; ok = ~refl[a:b]
        out.append({'rho': [lo, hi], 'darkShare': round(float(((sub < 50) & ok).sum() / max(1, ok.sum())), 3), 'lum': round(float(sub[ok].mean()), 1) if ok.any() else None})
    return out


def exclusion(bgr, cx, cy, rx, ry, rho_lo, rho_hi, nr=120, na=720, pupil_margin=0.05):
    """Déroulé polaire de la luminance + masque des pixels EXPLOITABLES (passe 36 : extrait de `fibre_sectors`, partagé par tous les détecteurs de fibres). Exclus : reflets (V > 0,93 et S < 0,35, dilatés de 3x3)
    et PUPILLE (rond ou non : fente verticale, bord a rho jusqu'a 0,5) = composante sombre contenant le centre, dilatee de `pupil_margin` x le petit rayon (0,05 par defaut = historique) ; sans cela son bord domine l'energie vers 90 deg (constat de la passe 35).
    Passe 38 : les FLANCS d'une pupille en fente sont quasi radiaux et leur halo (anti-aliasing, `edge.softness`) deborde de la marge historique : lus comme des stries radiales ; `pupil_margin` 0,14 les exclut (voir `fibre_attribution`)."""
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(np.float32)
    P = lum(polar(bgr, cx, cy, rx, ry, nr=nr, na=na, r0=rho_lo, r1=rho_hi))
    refl = cv2.dilate(polar(((hsv[..., 2] / 255 > 0.93) & (hsv[..., 1] / 255 < 0.35)).astype(np.uint8) * 255, cx, cy, rx, ry, nr=nr, na=na, r0=rho_lo, r1=rho_hi), np.ones((3, 3), np.uint8)) > 0
    g = lum(bgr); ring = polar(bgr, cx, cy, rx, ry, nr=40, na=360, r0=0.5, r1=0.9); thr = min(45.0, 0.55 * float(np.median(lum(ring))))
    dark = (g < thr).astype(np.uint8); n, lab = cv2.connectedComponents(dark)
    ys, xs = np.mgrid[int(cy - 0.15 * ry):int(cy + 0.15 * ry) + 1, int(cx - 0.15 * rx):int(cx + 0.15 * rx) + 1]; ids = lab[np.clip(ys, 0, lab.shape[0] - 1), np.clip(xs, 0, lab.shape[1] - 1)]; ids = ids[ids > 0]
    pm = (lab == np.bincount(ids).argmax()).astype(np.uint8) if ids.size else np.zeros_like(dark)
    pm = cv2.dilate(pm, np.ones((2 * max(2, int(pupil_margin * min(rx, ry))) + 1,) * 2, np.uint8))
    pupil = polar(pm * 255, cx, cy, rx, ry, nr=nr, na=na, r0=rho_lo, r1=rho_hi) > 0
    return P, ~(refl | pupil)


def fibre_sectors(bgr, cx, cy, rx, ry, rho_lo=0.30, rho_hi=0.92):
    """VARIATION ANGULAIRE DE LA DENSITÉ DES FIBRES (passe 35, EYE-04O) : énergie passe-haut de la luminance (fibres fines : retrait d'un flou de 6° en angle x 3 lignes en rayon) par angle, moyennée
    sur 10 secteurs de 15 deg de la moitié BASSE de l'iris (15..165 deg, y vers le bas : jamais sous la paupière haute), reflets et PUPILLE exclus (`exclusion`). cv = ecart-type / moyenne des secteurs (0 = fibres uniformes),
    minOverMax = secteur le plus pauvre / le plus riche. Meme detecteur sur les references et sur le rendu du moteur."""
    P, ok = exclusion(bgr, cx, cy, rx, ry, rho_lo, rho_hi)
    hp = np.abs(P - cv2.GaussianBlur(P, (0, 0), sigmaX=12, sigmaY=3))
    en = (hp * ok).sum(axis=0) / np.maximum(1, ok.sum(axis=0))
    sec = np.array([en[a * 2:(a + 15) * 2].mean() for a in range(15, 165, 15)])
    return {'cv': round(float(sec.std() / max(1e-6, sec.mean())), 3), 'minOverMax': round(float(sec.min() / max(1e-6, sec.max())), 3), 'meanEnergy': round(float(sec.mean()), 2), 'sectors': [round(float(v), 2) for v in sec]}


def fibre_rings(bgr, cx, cy, rx, ry, rhos=(0.50, 0.57, 0.63, 0.70, 0.77, 0.83, 0.90)):
    """RAMIFICATION DES FIBRES (passe 36, EYE-04N) : densité angulaire de fibres (extrema locaux de la luminance passe-haut, par degré valide) sur des anneaux fins (rho +- 0,02), moitié BASSE de l'iris (15..165 deg),
    reflets et pupille exclus (`exclusion`). Des fibres radiales sans bifurcation ont la MÊME densité par degré à tous les rayons ; des fibres qui se divisent en ont davantage vers le bord.
    growth (passe 39) = densité AJUSTÉE à rho 0,90 / densité ajustée à rho 0,50 (droite par moindres carrés sur 7 anneaux) ; `growthEnds` = ancien rapport des deux anneaux extrêmes (passes 36-38, bruité). Même détecteur sur les références et sur le rendu du moteur. Valeur sans unité ; peu fiable si le rayon d'iris est < ~60 px (`radiusPx`)."""
    from scipy.signal import find_peaks
    dens = []
    for rho in rhos:
        P, ok = exclusion(bgr, cx, cy, rx, ry, rho - 0.02, rho + 0.02, nr=5, na=1440)
        sig = P.mean(axis=0).astype(np.float32); valid = ok.all(axis=0)
        sm = cv2.GaussianBlur(sig.reshape(1, -1), (0, 0), sigmaX=1.0, sigmaY=0.1).ravel(); hp = sm - cv2.GaussianBlur(sig.reshape(1, -1), (0, 0), sigmaX=16, sigmaY=0.1).ravel()
        lo, hi = 15 * 4, 165 * 4; seg = hp[lo:hi]; v = valid[lo:hi]
        if v.sum() < 40: dens.append(None); continue
        prom = 0.5 * float(np.std(seg[v]))
        pk = np.concatenate([find_peaks(seg, prominence=prom, distance=3)[0], find_peaks(-seg, prominence=prom, distance=3)[0]])
        n = int(np.sum(v[pk])) if pk.size else 0
        dens.append(round(n / (float(v.sum()) * 0.25), 3))
    pts = [(r, d) for r, d in zip(rhos, dens) if d]
    # Passe 39 : croissance = rapport des valeurs AJUSTÉES (droite densité = a·rho + b par moindres carrés sur les anneaux exploitables) à rho 0,90 et 0,50. Le rapport de DEUX anneaux (passes 36-38, `growthEnds`)
    # portait tout le bruit de comptage de ses extrémités (œil #23 de la galerie : 1,84 sans aplatissement, 1,96 avec, alors que les fibres naissent plus près de la pupille).
    growth = None
    if len(pts) >= 4:
        a, b = np.polyfit([p[0] for p in pts], [p[1] for p in pts], 1); lo, hi = a * rhos[0] + b, a * rhos[-1] + b
        growth = round(float(hi / lo), 3) if lo > 0.02 else None
    ends = [d for d in dens if d]
    return {'rho': list(rhos), 'perDeg': dens, 'growth': growth, 'growthEnds': round(ends[-1] / ends[0], 3) if len(ends) >= 2 else None, 'radiusPx': round(float(min(rx, ry)), 1)}


def _radial_stats(P, ok):
    """Statistiques du détecteur de cohérence radiale sur un déroulé polaire `P` et son masque `ok` (passe 38 : extrait de `fibre_coherence`, partagé avec `fibre_attribution`).
    Retourne (co, to) : par fenêtre de 24 lignes, énergie de la moyenne SIGNÉE le long du rayon et énergie de la moyenne des valeurs absolues, moyennées sur les angles exploitables (moitié basse 15..165 deg)."""
    # Passe 38 : flou NORMALISÉ par le masque (convolution normalisée). Avant, le flou angulaire (6 deg) mélangeait les valeurs des pixels exclus (pupille sombre, reflets) à celles de leurs voisins :
    # la réponse passe-haut débordait de ±9 deg autour de chaque zone exclue et se lisait comme des stries radiales (bords de pupille en fente, œil #5 de la galerie).
    okf = ok.astype(np.float32)
    low = cv2.GaussianBlur(P * okf, (0, 0), sigmaX=12, sigmaY=0.1) / np.maximum(1e-3, cv2.GaussianBlur(okf, (0, 0), sigmaX=12, sigmaY=0.1))
    hp = (P - low) * okf
    lo, hi = 15 * 2, 165 * 2; win = 24; co, to = [], []
    for r0 in range(0, hp.shape[0] - win + 1, win // 2):
        w = hp[r0:r0 + win, lo:hi]; m = ok[r0:r0 + win, lo:hi]; n = m.sum(axis=0); good = n >= 0.8 * win
        if good.sum() < 20: continue
        sg = w.sum(axis=0) / np.maximum(1, n); ab = np.abs(w).sum(axis=0) / np.maximum(1, n)
        co.append(float((sg[good] ** 2).mean())); to.append(float((ab[good] ** 2).mean()))
    return co, to


def fibre_coherence(bgr, cx, cy, rx, ry, rho_lo=0.40, rho_hi=0.90):
    """COHÉRENCE RADIALE DES FIBRES (passe 37, EYE-04 « détecteur durci ») : une fibre est une strie RADIALE (même signe du passe-haut angulaire sur toute sa longueur) ; un ombrage, un anneau ou un reste de reflet ne l'est pas.
    Passe-haut angulaire (flou de 6 deg) du déroulé polaire (reflets et pupille exclus, `exclusion`), puis, sur des fenetres de 24 lignes (0,2 rho), moyenne SIGNEE le long du rayon : les stries radiales se renforcent, le reste s'annule.
    coherence = sqrt(E[moyenne signee^2] / E[moyenne des |.|^2]) in [0,1] (1 = stries purement radiales) ; radialAmp = sqrt(E[moyenne signee^2]) en niveaux de luminance (amplitude des stries radiales).
    Moitie BASSE de l'iris (15..165 deg). Meme detecteur sur les references et sur le rendu du moteur."""
    P, ok = exclusion(bgr, cx, cy, rx, ry, rho_lo, rho_hi, nr=120, na=720)
    co, to = _radial_stats(P, ok)
    if not co: return {'coherence': None, 'radialAmp': None, 'windows': 0}
    return {'coherence': round(float(np.sqrt(np.mean(co) / max(1e-9, np.mean(to)))), 3), 'radialAmp': round(float(np.sqrt(np.mean(co))), 3), 'windows': len(co)}


def fibre_attribution(full, ablated, cx, cy, rx, ry, rho_lo=0.40, rho_hi=0.90):
    """ISOLATION DES FIBRES PAR ABLATION (passe 38) : `full` = rendu du moteur, `ablated` = le MÊME œil dont seul le tracé des fibres est supprimé (`withFibresAblated`, mêmes tirages aléatoires), mêmes pixels ailleurs.
    Le masque (reflets, pupille) vient de `full` pour les trois mesures ; le détecteur est celui de `fibre_coherence`. La différence de luminance `full - ablated` ne contient QUE les fibres.
      ampFull = amplitude radiale du rendu complet ; ampWithout = amplitude radiale sans fibres (les autres stries radiales : familles, couches, reflets) ; ampFibres = amplitude radiale de la seule différence (la contribution isolée des fibres).
      fibreShare = ampFibres^2 / ampFull^2 (part de l'énergie radiale due aux fibres seules) ; withoutShare = ampWithout^2 / ampFull^2 (part qui subsiste sans fibres ; le reste est le terme croisé).
      removedShare = 1 - withoutShare : part de l'énergie radiale qui DISPARAÎT quand on retire les fibres (borne haute de la contribution des fibres, croisements compris)."""
    Pa = lum(polar(ablated, cx, cy, rx, ry, nr=120, na=720, r0=rho_lo, r1=rho_hi))
    def amps_for(margin):
        P, ok = exclusion(full, cx, cy, rx, ry, rho_lo, rho_hi, nr=120, na=720, pupil_margin=margin); amps = {}
        for k, F in (('full', P), ('without', Pa), ('fibres', P - Pa)):
            co, _ = _radial_stats(F.astype(np.float32), ok); amps[k] = float(np.sqrt(np.mean(co))) if co else None
        return amps
    a0, a1 = amps_for(0.05), amps_for(0.14)   # marge historique (comparable aux passes 36-37) puis marge large (flancs de fente exclus)
    if a0['full'] is None or a1['full'] is None: return {'ampFull': None, 'ampWithout': None, 'ampFibres': None, 'fibreShare': None, 'withoutShare': None, 'removedShare': None, 'withoutShareWide': None}
    e = max(1e-9, a0['full'] ** 2); e1 = max(1e-9, a1['full'] ** 2)
    return {'ampFull': round(a0['full'], 3), 'ampWithout': round(a0['without'], 3), 'ampFibres': round(a0['fibres'], 3), 'fibreShare': round(a0['fibres'] ** 2 / e, 3), 'withoutShare': round(a0['without'] ** 2 / e, 3), 'removedShare': round(1 - a0['without'] ** 2 / e, 3),
            'ampFullWide': round(a1['full'], 3), 'ampWithoutWide': round(a1['without'], 3), 'withoutShareWide': round(a1['without'] ** 2 / e1, 3)}


def panel(name, bgr, cx, cy, rx, ry, extra=None):
    x0, y0 = int(cx - rx * 1.15), int(cy - ry * 1.15); x1, y1 = int(cx + rx * 1.15), int(cy + ry * 1.15)
    crop = bgr[max(0, y0):y1, max(0, x0):x1].copy()
    P = polar(bgr, cx, cy, rx, ry, nr=180, na=720, r0=0.0, r1=1.0)
    P = cv2.resize(P, (crop.shape[1], int(crop.shape[1] * 0.5)))
    cv2.imwrite(f'{OUT}/{name}-crop.png', np.vstack([cv2.resize(crop, (P.shape[1], int(crop.shape[0] * P.shape[1] / crop.shape[1]))), P]))


def main():
    cache = {}
    res = {}
    for e in meas:
        f = e['file']
        if f not in cache: cache[f] = cv2.imread(f'{REF}/{f}')
        bgr = cache[f]
        cx, cy, rx, ry = ellipse(e)
        r = {'file': f, 'ellipse': {'cx': cx, 'cy': cy, 'rx': rx, 'ry': ry}, 'darkByBand': dark_by_band(bgr, cx, cy, rx, ry)}
        r['sectors'] = fibre_sectors(bgr, cx, cy, rx, ry)             # passe 35 : EYE-04O
        r['slits'] = slits(bgr, cx, cy, rx, ry)                       # passe 13 : toutes les références (04, 03, 05, 06, 07, 08a, 08b, 09, 10a, 10b), pas seulement 04
        if e['id'] in ('07', '04', '08a', '10a', '10b'): r['cells'] = cells(bgr, cx, cy, rx, ry)
        if e['id'] in ('10a', '10b', '07', '04'): r['stars'] = stars(bgr, cx, cy, rx, ry)
        if e['id'] in ('10a', '10b'): r['ring'] = ring_embers(bgr, cx, cy, rx, ry)
        res[e['id']] = r
        panel(e['id'], bgr, cx, cy, rx, ry)
    json.dump({'method': "ellipses de measures-iris-photos.json ; déroulé polaire ; seuils fixes (voir docstring) ; rien d'interprété", 'eyes': res}, open(f'{REF}/measures-iris-atoms.json', 'w'), indent=1, ensure_ascii=False)
    for k in ('04', '07', '10a', '10b'):
        r = res[k]
        print(k, 'slits', r.get('slits', {}).get('persistentCount'), r.get('slits', {}).get('meanWidthDeg'), r.get('slits', {}).get('meanDepth'),
              '| cells', r.get('cells', {}).get('count'), r.get('cells', {}).get('areaMedian'), r.get('cells', {}).get('areaCV'),
              '| stars', r.get('stars', {}).get('count'), r.get('stars', {}).get('feretMax'), r.get('stars', {}).get('feretTop6Mean'),
              '| ring', r.get('ring'))
        print('   dark', [b['darkShare'] for b in r['darkByBand']])


def measure_png(path, cx, cy, rx, ry):
    """Mode moteur : MÊMES détecteurs sur un rendu du moteur (png, ellipse d'iris en pixels) -> JSON sur stdout. Garantit que moteur et références sont mesurés à l'identique."""
    bgr = cv2.imread(path)
    return {'darkByBand': dark_by_band(bgr, cx, cy, rx, ry), 'slits': slits(bgr, cx, cy, rx, ry), 'cells': cells(bgr, cx, cy, rx, ry), 'stars': stars(bgr, cx, cy, rx, ry), 'starExtents': star_extents(bgr, cx, cy, rx, ry), 'ring': ring_embers(bgr, cx, cy, rx, ry), 'sectors': fibre_sectors(bgr, cx, cy, rx, ry), 'rings': fibre_rings(bgr, cx, cy, rx, ry)}


def fibres_refs():
    """Passe 36 : densité de fibres par anneau (EYE-04N) + secteurs (EYE-04O) sur les 10 références -> references/eyes/measures-iris-fibres.json. `growthMaxReliable` = max de `growth` sur les irises de rayon >= 60 px."""
    res = {}
    for e in meas:
        bgr = cv2.imread(f"{REF}/{e['file']}"); cx, cy, rx, ry = ellipse(e)
        res[e['id']] = {'rings': fibre_rings(bgr, cx, cy, rx, ry), 'sectors': fibre_sectors(bgr, cx, cy, rx, ry)}
    g = sorted(v['rings']['growth'] for v in res.values() if v['rings']['growth'] is not None and v['rings']['radiusPx'] >= 60)
    ge = [v['rings']['growthEnds'] for v in res.values() if v['rings']['growthEnds'] is not None and v['rings']['radiusPx'] >= 60]
    summary = {'n': len(g), 'growthMedian': round(float(np.median(g)), 3), 'growthMax': max(g), 'growthMin': min(g), 'growthEndsMax': max(ge), 'growthEndsMedian': round(float(np.median(ge)), 3)}
    json.dump({'method': "fibre_rings (7 anneaux rho 0,50 a 0,90 [passe 39 ; 4 avant], croissance ajustee, moitie basse 15..165 deg, extrema locaux du passe-haut, reflets et pupille exclus) ; fibre_sectors (passe 35) ; aucune valeur interpretee", 'summary': summary, 'eyes': res}, open(f'{REF}/measures-iris-fibres.json', 'w'), indent=1, ensure_ascii=False)
    print(summary)


def highlight_angle(bgr, cx, cy, rx, ry):
    """Passe 39 : azimut (degrés, repère de `polar`) du plus grand reflet clair peu saturé DANS l'iris, vu du centre de l'iris ; None s'il n'y en a pas. Donne la direction de la lumière quand elle est inconnue (références)."""
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(np.float32); m = ((hsv[..., 2] / 255 > 0.93) & (hsv[..., 1] / 255 < 0.35)).astype(np.uint8)
    yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]]; m = m * ((((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2) < 0.85)
    n, _, st, cen = cv2.connectedComponentsWithStats(m)
    if n < 2:
        return None
    k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); return float(np.degrees(np.arctan2((cen[k][1] - cy) / ry, (cen[k][0] - cx) / rx)) % 360)


def relief_coherence(bgr, cx, cy, rx, ry, rlo=0.38, rhi=0.88):
    """Passe 39 (EYE-04K) : le biseau d'un relief de fibres est plus clair d'un côté, plus sombre de l'autre, du côté de la lumière : l'ASYMÉTRIE (asymétrie statistique, `skew`) de la dérivée tangentielle du passe-haut, par secteurs de 15 deg, suit
    A·cos(phi - psi) quand la lumière est cohérente. `r2` = part de variance expliquée par cet ajustement, `delta` = psi - azimut du reflet ; signature du relief = r2 >= 0,2 ET delta = 90 deg +- 40 (moteur, graines 11 à 44 :
    relief 0 -> 0 détecté sur 4, 0,05 / 0,1 -> 0 / 4, 0,2 -> 2 / 4, 0,3 -> 3 / 4, >= 0,5 -> 4 / 4 ; largeur 0,7). Sans reflet : `detected` None (pas de lumière à comparer)."""
    P, ok = exclusion(bgr, cx, cy, rx, ry, rlo, rhi, nr=64, na=1440); okf = ok.astype(np.float32)
    blur = lambda sx: cv2.GaussianBlur(P * okf, (0, 0), sigmaX=sx, sigmaY=0.1) / np.maximum(1e-3, cv2.GaussianBlur(okf, (0, 0), sigmaX=sx, sigmaY=0.1))
    t = blur(1.0) - blur(8.0); d = np.zeros_like(t); d[:, 1:-1] = (t[:, 2:] - t[:, :-2]) / 2
    v = ok.copy(); v[:, 1:-1] &= ok[:, 2:] & ok[:, :-2]; v[:, 0] = False; v[:, -1] = False
    ph, sk = [], []
    for a0 in range(0, 360, 15):
        c = slice(a0 * 4, (a0 + 15) * 4); dv = d[:, c][v[:, c]]
        if dv.size < 0.4 * d[:, c].size:
            continue
        sd = float(np.sqrt((dv ** 2).mean()))
        if sd < 1e-3:
            continue
        ph.append(np.radians(a0 + 7.5)); sk.append(float((dv ** 3).mean() / sd ** 3))
    if len(ph) < 10:
        return {'detected': None, 'n': len(ph), 'radiusPx': round(float(min(rx, ry)), 1)}
    ph = np.array(ph); sk = np.array(sk); M = np.stack([np.cos(ph), np.sin(ph), np.ones_like(ph)], 1); co = np.linalg.lstsq(M, sk, rcond=None)[0]
    r2 = round(1 - float((sk - M @ co).var() / max(sk.var(), 1e-9)), 3); psi = float(np.degrees(np.arctan2(co[1], co[0])) % 360); h = highlight_angle(bgr, cx, cy, rx, ry)
    delta = None if h is None else round((psi - h) % 360, 1)
    return {'amplitude': round(float(np.hypot(co[0], co[1])), 3), 'psi': round(psi, 1), 'r2': r2, 'highlight': None if h is None else round(h, 1), 'delta': delta,
            'detected': None if delta is None else bool(r2 >= 0.2 and abs(((delta - 90 + 180) % 360) - 180) <= 40), 'n': len(ph), 'radiusPx': round(float(min(rx, ry)), 1)}


def relief_refs():
    """Passe 39 : signature du relief (EYE-04K) sur les références -> references/eyes/measures-iris-relief.json."""
    res = {}
    for e in meas:
        bgr = cv2.imread(f"{REF}/{e['file']}"); res[e['id']] = relief_coherence(bgr, *ellipse(e))
    ok = [v for v in res.values() if v['detected'] is not None and v['radiusPx'] >= 60]
    summary = {'n': len(ok), 'detected': sum(1 for v in ok if v['detected']), 'r2Max': max(v['r2'] for v in ok), 'r2Median': round(float(np.median([v['r2'] for v in ok])), 3)}
    json.dump({'method': 'relief_coherence (asymetrie de la derivee tangentielle du passe-haut par secteurs de 15 deg, ajustement A cos(phi-psi), signature r2 >= 0,2 et delta 90 +- 40 deg par rapport au reflet ; irises de rayon >= 60 px)', 'summary': summary, 'refs': res}, open(f'{REF}/measures-iris-relief.json', 'w'), indent=1)
    print(summary)


def coherence_refs():
    """Passe 37 : cohérence radiale des fibres sur les 10 références -> references/eyes/measures-iris-coherence.json."""
    res = {}
    for e in meas:
        bgr = cv2.imread(f"{REF}/{e['file']}"); cx, cy, rx, ry = ellipse(e)
        res[e['id']] = {**fibre_coherence(bgr, cx, cy, rx, ry), 'radiusPx': round(float(min(rx, ry)), 1)}
    v = sorted(r['coherence'] for r in res.values() if r['coherence'] is not None)
    json.dump({'method': 'fibre_coherence (passe-haut angulaire 6 deg a flou normalise par le masque [passe 38], moyenne signee le long du rayon sur fenetres de 0,2 rho, reflets et pupille exclus, moitie basse)', 'summary': {'n': len(v), 'coherenceMedian': round(float(np.median(v)), 3), 'coherenceMin': v[0], 'coherenceMax': v[-1]}, 'eyes': res}, open(f'{REF}/measures-iris-coherence.json', 'w'), indent=1, ensure_ascii=False)
    print({k: (r['coherence'], r['radialAmp']) for k, r in res.items()})


if __name__ == '__main__':
    if len(sys.argv) >= 2 and sys.argv[1] == '--stars-refs':
        stars_alone_refs()
    elif len(sys.argv) >= 2 and sys.argv[1] == '--coherence-refs':
        coherence_refs()
    elif len(sys.argv) >= 2 and sys.argv[1] == '--fibres-refs':
        fibres_refs()
    elif len(sys.argv) >= 2 and sys.argv[1] == '--relief-refs':
        relief_refs()
    elif len(sys.argv) >= 7 and sys.argv[1] == '--png':
        bgr = cv2.imread(sys.argv[2]); a = [float(v) for v in sys.argv[3:7]]
        which = sys.argv[7] if len(sys.argv) > 7 else 'all'   # passe 36 : 'sectors' | 'rings' ; passe 37 : 'coherence' = un seul détecteur (rapide) ; passe 38 : 'attribution' (+ chemin du rendu SANS fibres en argv[8]) ; 'all' = historique
        print(json.dumps(fibre_sectors(bgr, *a) if which == 'sectors' else fibre_rings(bgr, *a) if which == 'rings' else fibre_coherence(bgr, *a) if which == 'coherence' else relief_coherence(bgr, *a) if which == 'relief' else star_extents(bgr, *a) if which == 'stars' else fibre_attribution(bgr, cv2.imread(sys.argv[8]), *a) if which == 'attribution' else measure_png(sys.argv[2], *a)))
    else:
        main()
