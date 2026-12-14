#!/usr/bin/env python3
"""Mesure sur pixels de la SILHOUETTE des cheveux pour les familles de la passe 33 (ondulé, long ondulé, pixie, ébouriffé).
Usage : python3 scripts/hair-grammar/measure-pass33.py <dossier-références> <sortie.json> <dossier-incrustations>

Repère de tête, identique à celui du moteur (src/hair-grammar/puff/puff.ts) : t = 0 au sommet du CRÂNE, t = 1 au menton, s = écart à l'axe du visage, unité H = hauteur de tête.
Le sommet du crâne est presque toujours caché par les cheveux : il est DÉDUIT de deux repères visibles. Dans le moteur, la ligne des yeux est à t = 0,504 (mesuré sur `faceLandmarks` : yeux 2,0 px, haut du contour -216,6, menton 217,3, H = 433,9), donc
distance yeux → menton = 0,496 H, soit H = (menton − yeux) / 0,496. Les trois repères (ligne des yeux, menton, axe) sont LUS À L'ŒIL sur une image quadrillée (±3 px, soit ±1,5 % de H) ; tout le reste est MESURÉ sur pixels.
Seul ce qui est ROBUSTE est mesuré : la silhouette sur fond uni ou en dégradé lent (la séparation cheveux / peau par la couleur ne l'est pas : docs/HAIR-BOB-FAMILY.md § 5). Les filaments isolés sont retirés par une ouverture morphologique (rayon 0,6 % de H) : ce sont les MASSES qui sont mesurées.
Étiquettes : observé (pixels) / déduit / inconnu, comme `bob-measures.json`."""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.signal import find_peaks
from skimage import color, morphology
from skimage.measure import label as sklabel, regionprops

REF_DIR, OUT_JSON, OUT_DIR = sys.argv[1:4]
EYE_T = 0.504   # ligne des yeux dans le repère du moteur
ENGINE_FACE_W = 0.78   # largeur du visage / H dans le moteur (338,8 / 433,9, faceLandmarks)
# Repères LUS À L'ŒIL (px de l'image d'origine) : y de la ligne des yeux, y du menton, x de l'axe du visage, y de coupe (sous la masse de cheveux : épaules, vêtement), tolérance sur le fond (ΔE) ;
# `pose` : écart connu à la face (roulis / trois-quarts / tête levée) qui limite ce que l'image peut mesurer.
# `faceW` : largeur du visage aux pommettes (px), lue à l'œil, SEULEMENT pour les visages de face (sinon l'échelle horizontale = l'échelle verticale) ; `seed` : un point DANS les cheveux (choix de la composante) ;
# `hair` : prédicat de cheveux quand le fond ne suffit pas (peau sombre sur fond rose, pull clair).
REFS = {
    '06': dict(eyeY=290, chinY=452, axisX=318, faceW=300, cutY=482, tol=16, seed=(120, 330), pose='face', famille='carré ondulé'),
    '53': dict(eyeY=410, chinY=655, axisX=307, faceW=285, cutY=790, tol=30, seed=(110, 420), pose='face, léger trois-quarts, verres teintés', famille='ondulé mi-long'),
    '19': dict(eyeY=312, chinY=490, axisX=368, cutY=736, tol=14, seed=(190, 330), hair=dict(maxL=48), pose='roulis ≈ 22° : seules les statistiques de contour sont fiables', famille='long ondulé'),
    '10': dict(eyeY=235, chinY=372, axisX=395, cutY=430, tol=13, seed=(140, 250), pose='tête renversée ; coupe au col', famille='ébouriffé'),
    '44': dict(eyeY=262, chinY=412, axisX=262, cutY=470, tol=14, seed=(210, 150), pose='roulis ≈ 17° ; coupe aux épaules', famille='ébouriffé court'),
    '32': dict(eyeY=258, chinY=385, axisX=235, cutY=262, tol=34, seed=(150, 70), hair=dict(minL=78, maxC=30), pose='trois-quarts : s non fiable, mesures verticales seules', famille='pixie'),
}

def tag(v, t, u, n=''):
    return {'v': (None if v is None else round(float(v), 4)), 'tag': t, 'unite': u, 'note': n}

def foreground(im, cfg):
    """Fond = composante connexe de pixels proches de la couleur de bordure qui touche le bord haut ou latéral ; le reste = premier plan (cheveux, visage, vêtement)."""
    H, W, _ = im.shape; lab = color.rgb2lab(im)
    ring = np.concatenate([lab[:10].reshape(-1, 3), lab[:int(0.5 * H), :10].reshape(-1, 3), lab[:int(0.5 * H), -10:].reshape(-1, 3)])
    bg = np.median(ring, 0); d = np.linalg.norm(lab - bg, axis=2)
    # fond en dégradé lent : tolérance locale (écart au fond estimé par un lissage large des pixels de fond provisoires)
    cand = d < cfg['tol']; lbl, _ = ndi.label(cand)
    edge = set(np.unique(np.r_[lbl[0], lbl[:int(0.5 * H), 0], lbl[:int(0.5 * H), -1]])) - {0}
    bgm = np.isin(lbl, list(edge)); fg = ~bgm
    h = cfg.get('hair')
    if h:
        L = lab[..., 0]; C = np.hypot(lab[..., 1], lab[..., 2]); p = np.ones_like(fg)
        if 'maxL' in h: p &= L < h['maxL']
        if 'minL' in h: p &= L > h['minL']
        if 'maxC' in h: p &= C < h['maxC']
        fg = (fg & p) if 'maxL' in h else p
    return fg, lab

def contour_wave(xs, ys, H, Hx, sigma_h=0.08):
    """Écart d'un bord latéral x(y) à sa version lissée : amplitude (écart type, en H) et longueur d'onde dominante (en H)."""
    y = np.asarray(ys, float); x = np.asarray(xs, float)
    if len(y) < 40: return None, None, None
    yy = np.arange(y.min(), y.max() + 1); xx = np.interp(yy, y, x)
    sm = ndi.gaussian_filter1d(xx, sigma_h * H, mode='nearest'); d = xx - sm
    amp = float(np.std(d) / Hx)
    f = np.fft.rfft(d * np.hanning(len(d))); fr = np.fft.rfftfreq(len(d), d=1.0)   # cycles par px
    mag = np.abs(f); lo = max(1, int(np.searchsorted(fr, 1 / (0.9 * H)))); hi = int(np.searchsorted(fr, 1 / (0.04 * H)))
    k = lo + int(np.argmax(mag[lo:hi])) if hi > lo else None
    wl = float(1 / fr[k] / H) if k else None
    return amp, wl, d

def measure(rid, cfg):
    im = np.array(Image.open(os.path.join(REF_DIR, f'{rid}.jpg')).convert('RGB')).astype(float) / 255
    Hh, Ww, _ = im.shape; fg, lab = foreground(im, cfg)
    E = cfg['chinY'] - cfg['eyeY']; H = E / (1 - EYE_T); y0 = cfg['chinY'] - H   # y du sommet du crâne (déduit) ; H = px par unité de hauteur de tête (vertical)
    Hx = (cfg['faceW'] / ENGINE_FACE_W) if cfg.get('faceW') else H   # px par unité de hauteur de tête (horizontal) : le visage du moteur fait 0,78 H de large, un visage d'illustration est plus large (06 : 0,92 H mesuré à l'échelle verticale)
    ax = cfg['axisX']; cut = int(cfg['cutY']); m = fg.copy(); m[cut:] = False
    # retirer filaments et fils isolés : ouverture ; garder les composantes qui touchent la tête
    r = max(1, int(round(0.006 * H))); core = morphology.opening(m, morphology.disk(r)); lbl, n = ndi.label(core)
    if n == 0: raise SystemExit(f'{rid} : aucun premier plan')
    sy, sx = cfg['seed'][1], cfg['seed'][0]; k = lbl[sy, sx]
    if k == 0:   # graine hors du cœur : composante la plus proche
        dist, idx = ndi.distance_transform_edt(lbl == 0, return_indices=True); k = lbl[idx[0][sy, sx], idx[1][sy, sx]]
    keep = lbl == k
    sil = keep; ys, xs = np.where(sil)
    T = lambda y: (y - y0) / H
    res = {}
    res['repere.H_px'] = tag(H, 'déduit', 'px', f'H = (menton − yeux) / {1 - EYE_T:.3f}, yeux et menton lus à l\'œil ±3 px')
    res['repere.Hx_px'] = tag(Hx, 'déduit' if cfg.get('faceW') else 'inconnu', 'px', 'échelle horizontale : largeur du visage lue à l\'œil / 0,78 ; absente = même échelle que le vertical (visage non frontal)')
    res['repere.pose'] = {'v': None, 'tag': 'observé', 'unite': '', 'note': cfg['pose']}
    # haut de la silhouette
    top = int(np.percentile(ys, 0.2)); res['coupe.sommet_t'] = tag(T(top), 'observé', 'H', 'haut de la masse (t < 0 = au-dessus du crâne) ; 0,2e centile des lignes')
    # largeur gauche / droite à chaque t
    for tt in (-0.2, 0.0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2):
        y = int(round(y0 + tt * H)); band = sil[max(0, y - 2):y + 3]
        if y < 0 or y >= cut or not band.any(): continue
        bx = np.where(band.any(0))[0]; res[f'coupe.demi_largeur_gauche_t{tt:+.1f}'] = tag((ax - bx.min()) / Hx, 'observé', 'H', 'distance de l\'axe au bord extérieur gauche (côté image)'); res[f'coupe.demi_largeur_droite_t{tt:+.1f}'] = tag((bx.max() - ax) / Hx, 'observé', 'H', 'idem, droite')
    wmax = max(((np.where(sil[y])[0].max() - np.where(sil[y])[0].min()) if sil[y].any() else 0, y) for y in range(top, cut))
    res['coupe.largeur_max'] = tag(wmax[0] / Hx, 'observé', 'H', 'plus large rangée'); res['coupe.largeur_max_t'] = tag(T(wmax[1]), 'observé', 'H', 'hauteur de la plus large rangée')
    # ourlet : bas des cheveux latéraux (hors cou : |s| > 0,30 H) ; 97e centile
    lat = np.abs(np.arange(Ww) - ax) > 0.30 * Hx; latm = sil & lat[None, :]
    for side, sl in (('gauche', slice(0, int(ax))), ('droite', slice(int(ax), Ww))):
        part = latm[:, sl]
        if part.any(): res[f'coupe.ourlet_{side}_t'] = tag(T(np.percentile(np.where(part.any(1))[0], 97)), 'observé', 'H', '97e centile des rangées latérales (hors filaments isolés) ; t = 1 : au menton')
    # ondulation du contour latéral : amplitude et longueur d'onde (bord extérieur de chaque côté, de t = 0,3 au bas)
    y_lo = int(y0 + 0.3 * H); y_hi = min(cut - 2, int(np.percentile(np.where(latm.any(1))[0], 97))) if latm.any() else cut - 2
    amps = []; wls = []
    for side in ('gauche', 'droite'):
        rows = []; xsd = []
        for y in range(y_lo, y_hi):
            xr = np.where(sil[y])[0]
            if len(xr): rows.append(y); xsd.append(xr.min() if side == 'gauche' else xr.max())
        a, w, _ = contour_wave(xsd, rows, H, Hx)
        if a is not None: amps.append(a); wls.append(w); res[f'contour.ondulation_amplitude_{side}'] = tag(a, 'observé', 'H', 'écart type du bord extérieur à sa version lissée (σ = 0,08 H) ; à comparer à la largeur d\'une mèche'); res[f'contour.ondulation_longueur_{side}'] = tag(w, 'observé', 'H', 'longueur d\'onde dominante (FFT) entre 0,04 H et 0,9 H')
    if amps: res['contour.ondulation_amplitude'] = tag(np.mean(amps), 'observé', 'H', 'moyenne des deux côtés'); res['contour.ondulation_longueur'] = tag(np.mean(wls), 'observé', 'H', 'moyenne des deux côtés')
    # rugosité et solidité du contour (masses seulement)
    lab_ = sklabel(sil.astype(np.uint8)); rp = max(regionprops(lab_), key=lambda q: q.area); hull = morphology.convex_hull_image(lab_ == rp.label); rh = regionprops(hull.astype(np.uint8))[0]
    res['contour.rugosite'] = tag(rp.perimeter / rh.perimeter, 'observé', 'périmètre / enveloppe', '1 = lisse'); res['contour.solidite'] = tag(rp.area / rh.area, 'observé', 'aire / enveloppe', '')
    # désordre : écart type du rayon de la silhouette autour du centre de la tête, par secteur angulaire (0 = rond ; grand = ébouriffé)
    cy = y0 + 0.45 * H; ang = np.arctan2((ys - cy) / H, (xs - ax) / Hx); rad = np.hypot((ys - cy) / H, (xs - ax) / Hx); bins = np.linspace(-np.pi, np.pi, 73); env = []
    for i in range(72):
        sel = (ang >= bins[i]) & (ang < bins[i + 1]) & (ys < min(cut, cfg['chinY'] + 0.1 * H))
        if sel.any(): env.append(np.percentile(rad[sel], 98))
    env = np.array(env); res['desordre.rayon_max'] = tag(env.max(), 'observé', 'H', 'rayon max de la silhouette autour du centre de crâne (0,45 H sous le sommet)'); res['desordre.rayon_moyen'] = tag(env.mean(), 'observé', 'H', '')
    res['desordre.irregularite_rayon'] = tag(np.std(np.diff(env)) / env.mean(), 'observé', 'écart type des variations d\'un secteur au suivant / rayon moyen', '0 = silhouette régulière')
    # pointes de l'ourlet (bas de la silhouette, colonnes latérales) : nombre par H et relevé
    bot = {}
    for x in range(Ww):
        c = np.where(latm[:, x])[0]
        if len(c): bot[x] = c.max()
    if len(bot) > 40:
        xs_b = np.array(sorted(bot)); yb = ndi.gaussian_filter1d(np.array([bot[x] for x in xs_b], float), 1.5)
        pk, _ = find_peaks(yb, prominence=0.012 * H); res['ourlet.pointes_par_H'] = tag(len(pk) / ((xs_b.max() - xs_b.min()) / H), 'observé', 'pointes / H de largeur', 'maxima locaux du bord bas (prominence ≥ 0,012 H)')
        res['ourlet.profondeur_dents'] = tag(np.median([yb[p] - min(yb[max(0, p - 12):p + 13]) for p in pk]) / H if len(pk) else None, 'observé', 'H', 'médiane (pointe − creux voisin)')
    # couleur par bandes du sommet à l'ourlet : colonnes latérales hors visage (cheveux seuls)
    y_hem = np.percentile(np.where(latm.any(1))[0], 97) if latm.any() else None
    if y_hem is not None and y_hem > top + 40:
        L = lab[..., 0]
        for name, (f0, f1) in {'racine': (0.0, 0.3), 'milieu': (0.3, 0.65), 'pointe': (0.65, 0.97)}.items():
            ya, yb_ = int(top + f0 * (y_hem - top)), int(top + f1 * (y_hem - top)); sel = sil.copy(); sel[:ya] = False; sel[yb_:] = False; sel &= lat[None, :] if name != 'racine' else (np.arange(Hh)[:, None] < y0 + 0.25 * H)
            if sel.sum() > 300:
                for q, nm in ((10, 'creux'), (50, 'base'), (90, 'reflet')): res[f'couleur.{name}.L_{nm}'] = tag(np.percentile(L[sel], q), 'observé', 'L*', f'p{q} sur {int(sel.sum())} px')
    # incrustation de contrôle
    from skimage.segmentation import find_boundaries
    ov = (im * 255).astype(np.uint8).copy(); ov[~sil] = (0.55 * ov[~sil]).astype(np.uint8); ov[find_boundaries(sil, mode='outer')] = (0, 255, 80); P = Image.fromarray(ov); d = ImageDraw.Draw(P)
    for yy, c in ((cfg['eyeY'], (60, 220, 60)), (cfg['chinY'], (255, 230, 0)), (y0, (255, 60, 255)), (top, (0, 200, 255))): d.line((0, yy, Ww, yy), fill=c, width=2)
    d.line((ax, 0, ax, Hh), fill=(255, 60, 60), width=2)
    for tt in (0.25, 0.5, 0.75): d.line((0, y0 + tt * H, 30, y0 + tt * H), fill=(255, 255, 255), width=3)
    if y_hem is not None: d.line((0, y_hem, Ww, y_hem), fill=(255, 120, 0), width=2)
    P.save(os.path.join(OUT_DIR, f'{rid}-silhouette.png'))
    return res

os.makedirs(OUT_DIR, exist_ok=True); allr = {}
for rid, cfg in REFS.items():
    try: allr[rid] = {'famille': cfg['famille'], 'mesures': measure(rid, cfg)}
    except Exception as e: allr[rid] = {'famille': cfg['famille'], 'erreur': str(e)}; print(rid, 'ERREUR', e)
json.dump(allr, open(OUT_JSON, 'w'), ensure_ascii=False, indent=1)
for rid, r in allr.items():
    if 'mesures' not in r: continue
    m = r['mesures']; g = lambda k: m[k]['v'] if k in m and m[k]['v'] is not None else float('nan')
    print(f"{rid} {r['famille']:<16} H={g('repere.H_px'):.0f}px sommet={g('coupe.sommet_t'):+.3f} larg={g('coupe.largeur_max'):.3f}@{g('coupe.largeur_max_t'):+.2f} ourlet g/d={g('coupe.ourlet_gauche_t'):.2f}/{g('coupe.ourlet_droite_t'):.2f} onde={g('contour.ondulation_amplitude'):.4f}H λ={g('contour.ondulation_longueur'):.3f}H rugos={g('contour.rugosite'):.2f} desordre={g('desordre.irregularite_rayon'):.3f}")
