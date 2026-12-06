"""Segmentation cheveux / peau / fond d'une image de référence EN COULEUR -> image grise d'extraction (docs/HAIR-SEGMENT.md).
Pourquoi : `analyze-cell.py` et `trace-bands.py` lisent un gris où les cheveux sont plus SOMBRES que le papier. Les références à fond coloré, à cheveux clairs ou à fond sombre les mettent en échec (docs/HAIR-PASS20-REMAINING.md).
Ici on ne touche PAS à ces scripts : on leur fournit une image où TOUT ce qui n'est pas cheveu est du papier (255) et où les cheveux portent leurs tons, normalisés dans [tone.lo, tone.hi].
Indices utilisés (aucun n'est suffisant seul, c'est le but) : couleur en OKLab (modèles de mélange gaussien par classe cheveux / peau / fond / autre, appris sur des GERMES lus à la grille), priors spatiaux durs
(zone des cheveux, polygones « jamais cheveu » / « toujours cheveu »), auto-apprentissage de la classe cheveux, puis matting par forme fermée sur un trimap (bords sous-pixel, mèches semi-transparentes).
Étapes : `prep` (miroir, dé-roulis, écrit <id>-prep.png : le cadre de lecture des coordonnées) ; `seg` (masque alpha, gris d'extraction, palette de teinte). Usage : python3 segment-hair.py {prep|seg|all} seg/<id>.json <dossier-sortie>"""
import sys, os, json, numpy as np, cv2
from sklearn.mixture import GaussianMixture

CLASSES = ('hair', 'skin', 'bg', 'other')


def srgb_to_oklab(rgb):
    """sRGB (float 0..1, HxWx3) -> OKLab (L 0..1, a, b). Espace perceptuel : les distances de couleur y valent mieux que dans RGB."""
    lin = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4); r, g, b = lin[..., 0], lin[..., 1], lin[..., 2]
    l_, m_, s_ = (np.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), np.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), np.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b))
    return np.stack([0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_, 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_, 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_], -1)


def polys_mask(shape, polys):
    m = np.zeros(shape, np.uint8)
    for p in polys: cv2.fillPoly(m, [np.round(np.array(p, np.float32)).astype(np.int32)], 1)
    return m


def prep(cfg, out):
    """Miroir et dé-roulis (rotation 2D dans le plan : le moteur n'a ni roulis ni tangage) ; les coins ramenés par la rotation répètent le bord (fond). Écrit <id>-prep.png."""
    img = cv2.imread(cfg['image'])
    if cfg.get('flip_x'): img = cv2.flip(img, 1)
    if cfg.get('roll_deg'):
        h, w = img.shape[:2]; c = tuple(cfg.get('roll_center', [w / 2, h / 2])); M = cv2.getRotationMatrix2D(c, cfg['roll_deg'], 1.0)
        img = cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    cv2.imwrite(os.path.join(out, cfg['id'] + '-prep.png'), img); return img


def fit_gmm(X, k, rng):
    if len(X) > 24000: X = X[rng.choice(len(X), 24000, replace=False)]
    return GaussianMixture(k, covariance_type='full', reg_covar=1e-5, random_state=0, n_init=1).fit(X)


def classify(lab, seeds, zone, not_hair, hard_hair, cfg, rng):
    """Postérieur « cheveu » par pixel : GMM par classe appris sur les germes, prior spatial dur, 2 tours d'auto-apprentissage (la classe cheveux se ré-apprend sur son propre noyau)."""
    H, W = zone.shape; X = lab.reshape(-1, 3); k = cfg.get('gmm', {})
    gm = {c: fit_gmm(lab[seeds[c] > 0], k.get(c, 4 if c == 'hair' else 3), rng) for c in CLASSES if seeds[c].sum() > 50}
    if 'hair' not in gm: raise SystemExit('aucun germe « cheveux » : lire des germes sur la grille')
    for it in range(3):
        ll = np.stack([gm[c].score_samples(X) for c in gm], 1); ll -= ll.max(1, keepdims=True); p = np.exp(ll); p /= p.sum(1, keepdims=True)
        post = p[:, list(gm).index('hair')].reshape(H, W); notbg = p[:, [i for i, c in enumerate(gm) if c in ('bg', 'skin')]].sum(1).reshape(H, W) if any(c in gm for c in ('bg', 'skin')) else np.zeros((H, W))
        m = ((post > 0.5) & (zone > 0) & (not_hair == 0)) | (hard_hair > 0)
        if it == 2: break
        core = cv2.erode(m.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0   # noyau : le bord (mélangé au fond) n'apprend pas
        grow = core & (zone > 0) & (not_hair == 0)
        if grow.sum() > 200: gm['hair'] = fit_gmm(lab[grow | (seeds['hair'] > 0)], k.get('hair', 4), rng)
    return post, m, notbg


def clean(m, cfg, bgskin):
    """Retire les poussières ; bouche les trous enclos qui ne ressemblent NI au fond NI à la peau (reflets clairs que le modèle de couleur a pris pour « autre ») ; garde les vrais jours entre mèches.
    Un trou est comblé s'il est minuscule (`hole_px`), ou s'il reste sous `hole_max_px` avec une probabilité moyenne fond+peau < 0,5."""
    m = m.astype(np.uint8); n, lab_, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8); keep = np.zeros_like(m)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] >= cfg.get('min_component_px', 80): keep[lab_ == i] = 1
    inv = 1 - keep; n, lab_, st, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    for i in range(1, n):
        a = st[i, cv2.CC_STAT_AREA]
        if a < cfg.get('hole_px', 60) or (a < cfg.get('hole_max_px', 1500) and bgskin[lab_ == i].mean() < 0.5 and st[i, cv2.CC_STAT_LEFT] > 0 and st[i, cv2.CC_STAT_TOP] > 0): keep[lab_ == i] = 1
    return keep


def matte(img_bgr, m, r):
    """Alpha par matting à forme fermée (pymatting) sur un trimap tiré du masque dur ; repli : filtre guidé (cv2.ximgproc) si la bibliothèque manque. Retourne (alpha 0..1, méthode)."""
    rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB).astype(np.float64) / 255; k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    fg = cv2.erode(m, k); bg = 1 - cv2.dilate(m, k); tri = np.full(m.shape, 0.5); tri[fg > 0] = 1; tri[bg > 0] = 0
    ys, xs = np.nonzero(m); pad = 3 * r + 8; y0, y1 = max(0, ys.min() - pad), min(m.shape[0], ys.max() + pad); x0, x1 = max(0, xs.min() - pad), min(m.shape[1], xs.max() + pad)
    try:
        from pymatting import estimate_alpha_cf
        a = np.zeros(m.shape); a[y0:y1, x0:x1] = estimate_alpha_cf(rgb[y0:y1, x0:x1], tri[y0:y1, x0:x1]); return np.clip(a, 0, 1), 'pymatting-cf'
    except Exception:
        g = cv2.ximgproc.guidedFilter(img_bgr, m.astype(np.float32), r + 2, 1e-3); return np.clip(g, 0, 1), 'guided-filter'


def tone_map(L, alpha, cfg):
    """Luminance OKLab des cheveux -> gris d'extraction [lo, hi] par étirement robuste (percentiles) : les seuils de tons de `analyze-cell.py` deviennent communs à toutes les références segmentées.
    Les bornes sources sont rendues (palette.json) : la luminance mesurée reste récupérable, elle n'est pas perdue."""
    t = cfg.get('tone', {}); lo, hi = t.get('lo', 18), t.get('hi', 215); pl, ph = t.get('p', [1, 99]); core = alpha > 0.9
    a, b = np.percentile(L[core], [pl, ph]); g = lo + np.clip((L - a) / max(b - a, 1e-6), 0, 1) * (hi - lo); return g, (float(a), float(b), lo, hi)


def palette(img_bgr, lab, alpha, tmap):
    """Teinte des cheveux, SANS confondre matière et lumière (protocole § C) : couleur éclairée par niveau de luminance (observée), teinte/chroma d'albédo (déduit : médiane sur les tons moyens, reflets
    spéculaires écartés, hypothèse nommée), couleur intrinsèque des reflets (inconnue)."""
    core = alpha > 0.9; L, a, b = lab[..., 0][core], lab[..., 1][core], lab[..., 2][core]; rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)[core]
    C = np.hypot(a, b); hue = (np.degrees(np.arctan2(b, a)) + 360) % 360; q = np.percentile(L, [0, 20, 40, 60, 80, 100]); bands = []
    for i in range(5):
        s = (L >= q[i]) & (L <= q[i + 1]); bands.append({'level': i + 1, 'oklabL': [round(float(q[i]), 3), round(float(q[i + 1]), 3)], 'rgb': [int(v) for v in np.median(rgb[s], 0)], 'state': 'observed'})
    mid = (L >= q[1]) & (L <= q[4]) & (C >= np.percentile(C, 20))   # tons moyens, hors reflets (peu chromatiques et clairs) et hors encre
    ang = np.radians(hue[mid]); h_med = float((np.degrees(np.arctan2(np.sin(ang).mean(), np.cos(ang).mean())) + 360) % 360)   # moyenne circulaire
    return {'bands': bands, 'albedo': {'hueDeg': round(h_med, 1), 'chroma': round(float(np.median(C[mid])), 4), 'state': 'deduced', 'assumption': 'teinte invariante par l\'éclairage sur les tons moyens ; reflets (L haute, chroma basse) et encre écartés'},
            'specular': {'state': 'unknown', 'reason': 'la couleur intrinsèque d\'un reflet n\'est pas séparable de la lumière de la référence'}, 'toneMap': {'srcL': [round(tmap[0], 4), round(tmap[1], 4)], 'dstGray': [tmap[2], tmap[3]]}, 'pixels': int(core.sum())}


def engine_consts():
    """Constantes de la rampe de ton du moteur, LUES dans `restitute.ts` / `core/color.ts` (une copie ici dériverait en silence) : GRAY_LO/HI, TONE_LO/HI, poids ombre 0,95 et lumière 0,7 de `resolveAppearance.tone`."""
    import re
    t = open(os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'hair-grammar', 'repr', 'restitute.ts')).read(); r = lambda n: float(re.search(r'\b' + n + r' = (-?[\d.]+)', t).group(1))
    a = open(os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'appearance', 'resolve.ts')).read(); m = re.search(r'Math\.min\(1, v\) \* ([\d.]+)\) : mix\(from, shadow, Math\.min\(1, -v\) \* ([\d.]+)', a)
    return dict(glo=r('GRAY_LO'), ghi=r('GRAY_HI'), tlo=r('TONE_LO'), thi=r('TONE_HI'), wl=float(m.group(1)), ws=float(m.group(2)))


def fit_engine_appearance(img_bgr, gray, alpha):
    """Ajuste (base, ombre, lumière) IMPOSÉES au moteur pour que sa rampe de ton restitue au mieux la couleur observée à chaque gris d'extraction (moindres carrés bornés, en lumière linéaire comme `mix`).
    Pourquoi : le moteur décale l'ombre d'un blond vers le rouge et ne remonte que d'un quart vers la lumière (TONE_HI) : « base = ombre mesurée » donne un brun terne. Seuls les pixels de remplissage PLAT (variance locale
    faible : ni trait d'encre ni bord) entrent dans l'ajustement. Retourne les trois couleurs, l'écart RMS (sRGB 0-255) et le nombre de pixels : l'écart dit ce que la rampe du moteur ne peut pas représenter."""
    from scipy.optimize import lsq_linear
    k = engine_consts(); rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB).astype(np.float32); mu = cv2.blur(rgb, (5, 5)); var = (cv2.blur(rgb * rgb, (5, 5)) - mu * mu).sum(2)
    sel = (alpha > 0.98) & (var < 60); g = gray[sel].astype(np.float64); c = rgb[sel].astype(np.float64) / 255
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    t = k['tlo'] + (k['thi'] - k['tlo']) * np.clip((g - k['glo']) / (k['ghi'] - k['glo']), 0, 1); ws = np.where(t < 0, np.minimum(1, -t) * k['ws'], 0.0); wl = np.where(t >= 0, np.minimum(1, t) * k['wl'], 0.0)
    A = np.stack([1 - ws - wl, ws, wl], 1); sol = np.zeros((3, 3)); err = 0.0
    for ch in range(3):
        r = lsq_linear(A, lin[:, ch], bounds=(0, 1)); sol[:, ch] = r.x
    pred = A @ sol; enc = lambda l: np.where(l <= 0.0031308, l * 12.92, 1.055 * np.maximum(l, 0) ** (1 / 2.4) - 0.055) * 255
    rms = float(np.sqrt(((enc(pred) - enc(lin)) ** 2).mean())); hx = lambda v: '#' + ''.join(f'{int(round(float(x))):02x}' for x in enc(v))
    return {'base': hx(sol[0]), 'shadow': hx(sol[1]), 'light': hx(sol[2]), 'rmsSrgb': round(rms, 2), 'pixels': int(sel.sum()), 'state': 'fitted',
            'note': 'ajusté sur les pixels de remplissage plat ; ne représente pas la couleur propre des reflets (inconnue) ni les encres'}


def observed_lut(img_bgr, gray, alpha, bins=14, min_px=150):
    """Palette OBSERVÉE : couleur médiane des pixels de remplissage plat (variance locale faible), par intervalle de gris d'extraction ; encre = médiane des 2 % de cheveux les plus sombres. Les gris sans pixels (référence bi-tonale :
    peu de tons intermédiaires) sont absents ; le moteur interpole entre les présents (lumière linéaire). Forme du profil : {ink, lut:[[gris, '#rrggbb'], ...]} (docs/HAIR-SEGMENT.md § palette observée)."""
    rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB).astype(np.float32); mu = cv2.blur(rgb, (5, 5)); var = (cv2.blur(rgb * rgb, (5, 5)) - mu * mu).sum(2); hair = alpha > 0.98; flat = hair & (var < 60)
    g = gray.astype(np.float32); hx = lambda c: '#%02x%02x%02x' % tuple(int(round(v)) for v in c); lo, hi = float(g[hair].min()), float(g[hair].max()); edges = np.linspace(lo, hi + 1e-3, bins + 1); lut = []
    for i in range(bins):
        m = flat & (g >= edges[i]) & (g < edges[i + 1])
        if m.sum() >= min_px: lut.append([round(float(np.median(g[m])), 1), hx(np.median(rgb[m], 0)), int(m.sum())])
    ink = hair & (g <= np.percentile(g[hair], 2)); return {'ink': hx(np.median(rgb[ink], 0)), 'lut': [[a, b] for a, b, _ in lut], 'pixelsPerEntry': [n for _, _, n in lut], 'state': 'observed'}


def seg(cfg, img, out):
    H, W = img.shape[:2]; rng = np.random.default_rng(0); lab = srgb_to_oklab(cv2.cvtColor(img, cv2.COLOR_BGR2RGB).astype(np.float64) / 255)
    zone = polys_mask((H, W), cfg['zone']) if cfg.get('zone') else np.ones((H, W), np.uint8)
    not_hair = polys_mask((H, W), cfg.get('not_hair', [])); hard_hair = polys_mask((H, W), cfg.get('hard_hair', []))
    # `hard_hair_dark` (opt-in) : luminance OKLab maximale des pixels FORCÉS par `hard_hair`. Une mèche fine déclarée par un polygone un peu large n'emporte alors pas le fond clair voisin (qui deviendrait un faux « reflet »).
    if cfg.get('hard_hair_dark'): hard_hair = hard_hair * (lab[..., 0] < cfg['hard_hair_dark']).astype(np.uint8)
    # `flat_gray` : [[polygone, gris], ...] = ACCESSOIRE posé sur la coiffure (lien, chouchou) qui doit rester une masse de cheveux sans devenir un « reflet » : implique `hard_hair` (alpha 1), le gris est IMPOSÉ,
    # et ces pixels sortent de la palette observée (leur couleur n'est pas celle des cheveux). Opt-in : les références antérieures sont inchangées au bit près.
    # Seuls les pixels CHROMATIQUES du polygone (accessoire coloré ; les cheveux sont quasi achromatiques) sont concernés, dilatés de 2 px (liseré anticrénelé) : jamais une tache rectangulaire.
    chroma = np.hypot(lab[..., 1], lab[..., 2]); k5 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)); thr = cfg.get('flat_chroma', 0.06)
    cond = chroma > thr
    if cfg.get('flat_hue'):   # `flat_hue` [h0, h1] (degrés OKLab, opt-in) : restreint à une teinte (vert ≈ 110-175°) pour ne pas confondre l'accessoire avec un fond de teinte voisine (jaune ≈ 85-100°)
        hue = (np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) + 360) % 360; cond = cond & (hue >= cfg['flat_hue'][0]) & (hue <= cfg['flat_hue'][1])
    flat = []
    for item in cfg.get('flat_gray', []):   # [polygone, gris] ou [polygone, gris, true] : le 3ᵉ champ prend TOUS les pixels du polygone (pont de cheveux DÉDUIT, caché par une oreille : jamais mesuré, voir docs/HAIR-PASS22.md)
        p, v = item[0], item[1]; pm = polys_mask((H, W), [p]); flat.append((pm if len(item) > 2 and item[2] else cv2.dilate(pm * cond.astype(np.uint8), k5) * pm, int(v)))
    for fm, _ in flat: hard_hair = hard_hair | fm
    seeds = {c: polys_mask((H, W), cfg.get('seeds', {}).get(c, [])) for c in CLASSES}
    bw = cfg.get('border_bg', 10)
    if bw:   # bande de bord = fond, sauf boîtes déclarées (cheveux ou corps qui touchent le cadre)
        b = np.zeros((H, W), np.uint8); b[:bw] = 1; b[-bw:] = 1; b[:, :bw] = 1; b[:, -bw:] = 1
        for x0, y0, x1, y1 in cfg.get('border_skip', []): b[y0:y1, x0:x1] = 0
        seeds['bg'] |= b
    seeds['other'] |= not_hair & (seeds['skin'] == 0) & (seeds['bg'] == 0) & (1 - seeds['hair'])   # ce qu'on interdit aux cheveux (vêtement, bijou) sert de classe « autre »
    seeds['hair'] &= (1 - not_hair)
    post, m, bgskin = classify(lab, seeds, zone, not_hair, hard_hair, cfg, rng); m = clean(m, cfg, bgskin)
    alpha, how = matte(img, m, cfg.get('matte_radius', 6))
    nh = cv2.GaussianBlur((not_hair > 0).astype(np.float32), (0, 0), 1.0); alpha = np.clip(alpha * (1 - nh) * (zone > 0) + (hard_hair > 0), 0, 1)   # priors durs ré-appliqués après le matting
    g, tmap = tone_map(lab[..., 0], alpha, cfg); gray = np.where(alpha > cfg.get('gray_alpha', 0.5), np.clip(np.round(g), 0, 255), cfg.get('paper', 255)).astype(np.uint8)   # PAS de mélange avec le papier : un bord mélangé tombe dans la bande « lumière » et dessine un halo clair autour de la coiffure (mesuré sur h16) ; l'alpha continu reste dans <id>-alpha.png
    alpha_pal = alpha.copy()
    for fm, v in flat: gray[fm > 0] = v; alpha_pal[fm > 0] = 0   # gris imposé ; hors palette
    cv2.imwrite(os.path.join(out, cfg['id'] + '-gray.png'), gray); cv2.imwrite(os.path.join(out, cfg['id'] + '-alpha.png'), np.round(alpha * 255).astype(np.uint8))
    pal = palette(img, lab, alpha_pal, tmap); pal['engine'] = fit_engine_appearance(img, gray, alpha_pal); pal['observed'] = observed_lut(img, gray, alpha_pal); pal['id'] = cfg['id']; pal['matting'] = how; json.dump(pal, open(os.path.join(out, cfg['id'] + '-palette.json'), 'w'), indent=1)
    cs, _ = cv2.findContours((alpha > 0.5).astype(np.uint8), cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE); qa = img.copy(); cv2.drawContours(qa, cs, -1, (255, 0, 255), 1)
    cv2.imwrite(os.path.join(out, cfg['id'] + '-qa.png'), np.hstack([qa, cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)]))
    print(cfg['id'], 'moteur', pal['engine']['base'], pal['engine']['shadow'], pal['engine']['light'], 'rms', pal['engine']['rmsSrgb'], '|', 'cheveux', int((alpha > 0.5).sum()), 'px', f'({100 * (alpha > 0.5).mean():.1f} % du cadre)', 'matting', how, 'albédo', pal['albedo']['hueDeg'], '°')


if __name__ == '__main__':
    mode, cfgp, out = sys.argv[1:4]; cfg = json.load(open(cfgp)); os.makedirs(out, exist_ok=True)
    img = prep(cfg, out) if mode in ('prep', 'all') else cv2.imread(os.path.join(out, cfg['id'] + '-prep.png'))
    if mode in ('seg', 'all'): seg(cfg, img, out)
