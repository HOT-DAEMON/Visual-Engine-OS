"""Mesure de la COULEUR des cheveux sur les PIXELS des références (passe 26, docs/HAIR-COLOR-MEASURE.md) : dégradé racine → pointe et reflets.
Entrée : color-refs.json (repères et germes lus à la grille : un point de départ, pas une mesure). Sorties : artefacts/hair-pass26/data/color-measure.json, src/hair-grammar/descriptors/color-data.ts (GÉNÉRÉ), planches de contrôle.

Chaîne, par référence :
 1. MASQUE cheveux : masque alpha déjà extrait (04, 16) ou mélange gaussien OKLab appris sur les germes (réutilise `segment-hair.py`), composantes > 150 px, petits trous comblés.
 2. CADRE de tête (comme les descripteurs) : t = 0 au sommet du crâne, 1 au menton ; s depuis l'axe ; unité H. Sans repères (tête renversée) : pas de cadre, donc racine → pointe INCONNUE.
 3. RACINE → POINTE : distance du pixel à la surface du crâne du moteur (ellipse SKULL 0,45 × 0,46 H) — HYPOTHÈSE nommée : une mèche part du crâne et s'en éloigne ; ρ = d / d98. Les pixels DANS la silhouette du crâne (frange devant le front) sont écartés : leur distance
    ne dit rien de la position le long de la mèche. 5 tranches de ρ ; couleur de remplissage = médiane OKLab des pixels entre les centiles 35 et 70 de L DE LA TRANCHE (ni encre de contour, ni ombre profonde, ni reflet) : la teinte et la chroma sont stables, la luminance reste mêlée à l'occlusion
    (une racine est sombre par ombre portée, pas par matière : voir `ombre de racine` de 09, docs/HAIR-BRAID-MEASURE.md) — d'où deux sorties distinctes.
 4. REFLETS : pixel de cheveu dont L dépasse la MÉDIANE LOCALE (fenêtre ≈ 0,07 H, calculée dans le masque) de δ = 0,06 + 0,15·L_loc ; composantes ≥ max(6 px, 0,0004 H²). Par composante : aire, élongation et orientation (moments), DURETÉ du bord (gradient de L au bord / (0,5·ΔL) : 1 = arête franche de style cel,
    ≈ 0,1 = fondu de rendu 3D), écart de teinte et de chroma avec le remplissage. Agrégats : part de l'aire des cheveux, nombre par H², position (t, s), part dans la moitié haute.
    Cheveux CLAIRS (L du remplissage > 0,8) : le reflet n'a plus de marge au-dessus, le ton local est l'OMBRE : reflets déclarés `unknown`, jamais inventés.
Chaque nombre porte son état dans le JSON : observed (fonction déterministe des pixels), derived (hypothèse nommée : cadre de tête ou ρ), unknown (raison).
Usage : python3 scripts/hair-grammar/measure-color.py   (depuis la racine du dépôt)"""
import sys, os, json, importlib.util
import numpy as np, cv2
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
_spec = importlib.util.spec_from_file_location('seg', os.path.join(HERE, 'segment-hair.py')); SEG = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(SEG)

OUT_JSON = os.path.join(ROOT, 'artefacts/hair-pass26/data/color-measure.json'); OUT_TS = os.path.join(ROOT, 'src/hair-grammar/descriptors/color-data.ts'); QA = os.path.join(ROOT, 'artefacts/hair-pass26/color')
SKULL = dict(cs=0.0, ct=0.46, rs=0.45, rt=0.46)        # mask.ts : crâne du moteur en (s, t)
CROWN_K = 0.98                                          # sommet = œil − 0,98·(menton − œil) (FACE01 : crownV −0,49, chinV 0,484 en unité 2·(menton − œil))
H_WORK = 300.0                                          # on travaille à H ≤ 300 px (INTER_AREA) : seuils comparables, fenêtres de médiane bon marché
NB = 5                                                  # tranches racine → pointe
LIGHT_FILL = 0.80                                       # L du remplissage au-delà duquel le reflet n'a plus de marge


def oklab_to_hex(L, a, b):
    l_, m_, s_ = L + 0.3963377774 * a + 0.2158037573 * b, L - 0.1055613458 * a - 0.0638541728 * b, L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = l_ ** 3, m_ ** 3, s_ ** 3
    lin = np.array([4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s])
    lin = np.clip(lin, 0, 1); c = np.where(lin <= 0.0031308, 12.92 * lin, 1.055 * lin ** (1 / 2.4) - 0.055)
    return '#%02x%02x%02x' % tuple(int(round(v * 255)) for v in c)


def rect(r): x0, y0, x1, y1 = r; return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]


def hair_mask(cfg, lab):
    """Masque cheveux (bool) ; alpha existant ou classification par GMM OKLab appris sur les germes."""
    H, W = lab.shape[:2]
    if cfg.get('maskDiff'):   # boucle fermée : masque = différence pixel à pixel avec le même visage chauve (aucune segmentation devinée)
        bald = cv2.imread(cfg['maskDiff'] if os.path.isabs(cfg['maskDiff']) else os.path.join(ROOT, cfg['maskDiff'])); cur = cv2.imread(cfg['image'] if os.path.isabs(cfg['image']) else os.path.join(ROOT, cfg['image']))
        m = (np.abs(cur.astype(int) - bald.astype(int)).max(2) > 10); m = ndi.binary_opening(m, iterations=1)
        return m, 'différence avec le rendu chauve (boucle fermée)'
    if cfg.get('alpha'):
        a = cv2.imread(os.path.join(ROOT, cfg['alpha']), cv2.IMREAD_UNCHANGED)
        if a.ndim == 3: a = a[..., -1]
        return a > 127, 'alpha existant (segment-hair.py, passe 21-22)'
    sd = cfg['seeds']; rng = np.random.default_rng(0)
    seeds = {c: SEG.polys_mask((H, W), [rect(r) for r in sd.get(c, [])]) for c in SEG.CLASSES}
    gm = {c: SEG.fit_gmm(lab[seeds[c] > 0], 4 if c == 'hair' else 3, rng) for c in SEG.CLASSES if seeds[c].sum() > 50}
    X = lab.reshape(-1, 3)
    for _ in range(2):   # auto-apprentissage de la classe cheveux sur son propre noyau (comme segment-hair.py)
        ll = np.stack([gm[c].score_samples(X) for c in gm], 1); ll -= ll.max(1, keepdims=True); p = np.exp(ll); p /= p.sum(1, keepdims=True)
        post = p[:, list(gm).index('hair')].reshape(H, W); zone = SEG.polys_mask((H, W), [rect(cfg.get('zone', [0, 0, W, H]))]) > 0
        m = (post > 0.5) & zone
        core = ndi.binary_erosion(m, iterations=2)
        if core.sum() > 400: gm['hair'] = SEG.fit_gmm(lab[core], 5, rng)
    m = ndi.binary_opening(m, iterations=1); lbl, n = ndi.label(m)
    if n:
        sizes = ndi.sum(m, lbl, range(1, n + 1)); keep = np.isin(lbl, [i + 1 for i, s in enumerate(sizes) if s >= 150]); m = keep
    holes = ndi.binary_fill_holes(m) & ~m; lh, nh = ndi.label(holes)
    for i in range(1, nh + 1):
        if (lh == i).sum() <= 400: m |= lh == i
    return m, 'mélange gaussien OKLab sur germes lus à la grille'


def circ_mean_deg(h, w=None): return float(np.degrees(np.arctan2(np.average(np.sin(np.radians(h)), weights=w), np.average(np.cos(np.radians(h)), weights=w))) % 360)


def measure(cfg):
    img = cv2.imread(os.path.join(ROOT, cfg['image'])); H0, W0 = img.shape[:2]
    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB).astype(np.float32) / 255; lab = SEG.srgb_to_oklab(rgb); m, how = hair_mask(cfg, lab)
    # garde ANTI-ACCESSOIRE : un pixel du masque dont (a, b) s'écarte de plus de 0,10 de la médiane des cheveux avec une chroma > 0,08 n'est pas du cheveu (chouchou vert dans le masque alpha de 04). Mesuré, pas supposé : le nombre de pixels retirés est écrit.
    med_ab = np.median(lab[m][:, 1:], axis=0); dab = np.hypot(lab[..., 1] - med_ab[0], lab[..., 2] - med_ab[1]); acc = m & (dab > 0.10) & (np.hypot(lab[..., 1], lab[..., 2]) > 0.08)
    acc = ndi.binary_dilation(acc, iterations=2) & m; m = m & ~acc
    framed = all(k in cfg for k in ('eye', 'far', 'chin'))
    if framed:
        ex, ey = cfg['eye']; fx = cfg['far'][0]; chin = cfg['chin']; axis = (ex + fx) / 2; crown = ey - CROWN_K * (chin - ey); Hpx = float(chin - crown)
    else: axis = crown = None; Hpx = None
    # échelle de travail
    sc = min(1.0, H_WORK / Hpx) if framed else min(1.0, 900.0 / max(H0, W0))
    if sc < 1: lab = cv2.resize(lab, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA); m = cv2.resize(m.astype(np.float32), None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA) > 0.5; rgb = cv2.resize(rgb, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA)
    h, w = m.shape; Hw = (Hpx * sc) if framed else 300.0 * sc / sc   # H de travail ; sans cadre : unité fictive 300 px (seules des quantités SANS dimension sortent)
    L = lab[..., 0]; A = lab[..., 1]; B = lab[..., 2]; Cc = np.hypot(A, B); n_hair = int(m.sum())
    res = dict(id=cfg['id'], style=cfg['style'], pose=cfg['pose'], source=cfg['image'], mask=how, note=cfg.get('note', ''), imagePx=[W0, H0], scale=round(sc, 3), hairPx=n_hair, framed=framed, accessoryRemovedPx=int(acc.sum()), topology=cfg.get('topology', 'free'))
    ys, xs = np.nonzero(m)
    res['cut'] = dict(top=bool((ys == 0).sum() > 5) if n_hair else False, left=bool((xs == 0).sum() > 5) if n_hair else False, right=bool((xs == w - 1).sum() > 5) if n_hair else False, bottom=bool((ys == h - 1).sum() > 5) if n_hair else False)
    Lh = L[m]; p5, p50, p95 = (float(np.percentile(Lh, q)) for q in (5, 50, 95))
    res['tones'] = dict(p5=round(p5, 3), p50=round(p50, 3), p95=round(p95, 3), inkShare=round(float((Lh < 0.35 * p50).mean()), 3), state='observed')

    # --- racine → pointe -------------------------------------------------------------------------------------------------------------------------------
    rt = dict(state='unknown', reason='aucun repère de crâne (tête renversée / penchée) : la distance au crâne n\'a pas de sens')
    rho = None
    if cfg.get('topology') == 'tied': rt = dict(state='unknown', reason='coiffure attachée (chignon / queue) : la distance au crâne ne suit pas la mèche, un chignon est une pointe enroulée près de sa racine')
    elif framed:
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); s = (xx / sc - axis) / Hpx; t = (yy / sc - crown) / Hpx
        r = np.sqrt(((s - SKULL['cs']) / SKULL['rs']) ** 2 + ((t - SKULL['ct']) / SKULL['rt']) ** 2); d = (r - 1.0) * 0.455           # H, ≈ distance à la surface du crâne
        out = m & (r > 1.02); d98 = float(np.percentile(d[out], 98)) if out.sum() > 200 else 0.0
        if d98 > 0.06:
            rho = np.clip(d / d98, 0, 1.0); edges = np.linspace(0, 1, NB + 1); stops = []
            for k in range(NB):
                sel = out & (rho >= edges[k]) & (rho < edges[k + 1] + (1e-6 if k == NB - 1 else 0))
                if sel.sum() < 80: stops.append(dict(offset=round(float((edges[k] + edges[k + 1]) / 2), 3), n=int(sel.sum()), state='unknown', reason='< 80 pixels dans la tranche')); continue
                Ls = L[sel]; lo, hi = np.percentile(Ls, [35, 70]); fs = sel & (L >= lo) & (L <= hi)
                mL, mA, mB = float(np.median(L[fs])), float(np.median(A[fs])), float(np.median(B[fs]))
                stops.append(dict(offset=round(float((edges[k] + edges[k + 1]) / 2), 3), n=int(sel.sum()), L=round(mL, 3), C=round(float(np.hypot(mA, mB)), 3), h=round(float(np.degrees(np.arctan2(mB, mA)) % 360), 1), hex=oklab_to_hex(mL, mA, mB), Lp10=round(float(np.percentile(Ls, 10)), 3), Lp90=round(float(np.percentile(Ls, 90)), 3)))
            good = [q for q in stops if 'hex' in q]
            if len(good) >= 3:
                a0, a1 = good[0], good[-1]; chroma_ok = a0['C'] >= 0.03 and a1['C'] >= 0.03
                dh = ((a1['h'] - a0['h'] + 180) % 360) - 180
                rt = dict(state='derived', hypothesis='une mèche part du crâne (ellipse SKULL du moteur) et s\'en éloigne ; ρ = distance au crâne / son 98e centile ; pixels dans la silhouette du crâne écartés (frange)', d98=round(d98, 3), stops=stops,
                          dL=dict(value=round(a1['L'] - a0['L'], 3), state='derived', note='mêlé à l\'occlusion (ombre portée à la racine) : NE PAS lire comme matière'),
                          dC=dict(value=round(a1['C'] - a0['C'], 3), state='derived'), dHue=dict(value=round(dh, 1), state='derived') if chroma_ok else dict(state='unknown', reason='chroma < 0,03 à un bout : la teinte d\'un gris n\'est pas définie'),
                          visibleShare=round(float(out.sum() / n_hair), 3))
    res['rootTip'] = rt

    # --- reflets ---------------------------------------------------------------------------------------------------------------------------------------
    win = int(max(9, round(0.07 * Hw))) | 1
    Lf = np.where(m, L, np.nan).astype(np.float32); fill = float(np.median(Lh))
    hl = dict(state='unknown', reason='')
    if fill > LIGHT_FILL: hl = dict(state='unknown', reason='cheveux clairs (L du remplissage %.2f > %.2f) : le reflet n\'a pas de marge au-dessus, le ton local est l\'ombre' % (fill, LIGHT_FILL))
    elif n_hair < 2000: hl = dict(state='unknown', reason='moins de 2000 px de cheveux')
    else:
        # médiane locale dans le masque : valeurs hors masque remplacées par la médiane globale (elles ne tirent pas la médiane vers le fond)
        er = max(2, int(round(0.012 * Hw))); inner = ndi.binary_erosion(m, iterations=er)   # le bord du masque mélange cheveu et fond : jamais un reflet
        Lfill = np.where(inner, L, fill).astype(np.float32); Lloc = ndi.percentile_filter(Lfill, 50, size=win, mode='nearest')
        delta = 0.06 + 0.15 * Lloc; cand = inner & (L - Lloc > delta) & (L > np.percentile(Lh, 60))
        cand = ndi.binary_opening(cand, structure=np.ones((2, 2))); lbl, n = ndi.label(cand, structure=np.ones((3, 3)))
        minA = max(6, 0.0004 * Hw * Hw); Gl = cv2.GaussianBlur(L, (0, 0), 0.8); gm = np.hypot(cv2.Sobel(Gl, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(Gl, cv2.CV_32F, 0, 1, ksize=3) / 8)
        comps = []
        for i in range(1, n + 1):
            sel = lbl == i; a = int(sel.sum())
            if a < minA: continue
            ring = ndi.binary_dilation(sel, iterations=3) & ~sel & inner; bd = ndi.binary_dilation(sel) & ~sel
            if ring.sum() < 5 or bd.sum() < 3: continue
            dL = float(np.median(L[sel]) - np.median(L[ring])); g75 = float(np.percentile(gm[bd | (ndi.binary_erosion(sel) ^ sel)], 75))
            M = cv2.moments(sel.astype(np.uint8), binaryImage=True); mu20, mu02, mu11 = M['mu20'] / M['m00'], M['mu02'] / M['m00'], M['mu11'] / M['m00']
            tr, dt = mu20 + mu02, np.sqrt(max(0.0, (mu20 - mu02) ** 2 + 4 * mu11 ** 2)); l1, l2 = max(1e-6, (tr + dt) / 2), max(1e-6, (tr - dt) / 2)
            ang = 0.5 * np.degrees(np.arctan2(2 * mu11, mu20 - mu02))            # angle du grand axe depuis l'horizontale image (x droite, y bas)
            vert = float(abs(((ang - 90) + 90) % 180 - 90))                       # 0 = vertical, 90 = horizontal
            cy_, cx_ = M['m01'] / M['m00'], M['m10'] / M['m00']
            dh = ((np.degrees(np.arctan2(B[sel].mean(), A[sel].mean())) - np.degrees(np.arctan2(B[ring].mean(), A[ring].mean())) + 180) % 360) - 180
            comps.append(dict(area=a, len=4 * np.sqrt(l1) / Hw, wid=4 * np.sqrt(l2) / Hw, elong=float(np.sqrt(l1 / l2)), vert=vert, hard=float(np.clip(g75 / max(1e-3, 0.5 * dL), 0, 1)), dL=dL, dC=float(Cc[sel].mean() - Cc[ring].mean()), dh=float(dh),
                              cs=(cx_ / sc - axis) / Hpx if framed else None, ct=(cy_ / sc - crown) / Hpx if framed else None, cyn=cy_))
        if len(comps) < 5: hl = dict(state='observed', absent=True, count=len(comps), share=round(float(sum(c['area'] for c in comps) / n_hair), 4), note='moins de 5 reflets nets : tons plats sans bande de reflet (absence OBSERVÉE ; forme des reflets non définie)')
        else:
            wts = np.array([c['area'] for c in comps], float); wt = wts / wts.sum()
            def wmed(key):
                v = np.array([c[key] for c in comps]); o = np.argsort(v); cw = np.cumsum(wt[o]); return float(v[o][np.searchsorted(cw, 0.5)])
            ys_c = np.array([c['cyn'] for c in comps]); hy0, hy1 = ys.min(), ys.max(); upper = float(wt[ys_c < (hy0 + hy1) / 2].sum())
            hl = dict(state='observed', count=len(comps), share=round(float(wts.sum() / n_hair), 4), perH2=round(len(comps) / (n_hair / Hw ** 2), 2), length=round(wmed('len'), 3), width=round(wmed('wid'), 3), elong=round(wmed('elong'), 2),
                      vertical=round(wmed('vert'), 1), hardness=round(wmed('hard'), 2), dL=round(wmed('dL'), 3), dC=round(wmed('dC'), 3), dHue=round(wmed('dh'), 1), upperShare=round(upper, 3), delta='0,06 + 0,15·L_loc', window=win)
            if framed: hl['t'] = dict(value=round(float(np.sum(wt * np.array([c['ct'] for c in comps]))), 3), state='derived', hypothesis='cadre de tête lu à la grille'); hl['s'] = dict(value=round(float(np.sum(wt * np.array([c['cs'] for c in comps]))), 3), state='derived', hypothesis='cadre de tête lu à la grille')
            res['_overlay'] = (lbl, [i for i in range(1, n + 1) if (lbl == i).sum() >= minA])
    res['highlights'] = hl; res['fill'] = dict(L=round(fill, 3), state='observed')
    # planche de contrôle
    os.makedirs(QA, exist_ok=True); base = (rgb * 255).astype(np.uint8).copy(); ov = base.copy()
    cnt, _ = cv2.findContours(m.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); cv2.drawContours(ov, cnt, -1, (255, 0, 255), 1)
    if '_overlay' in res:
        lbl, keep = res.pop('_overlay'); sel = np.isin(lbl, keep); ov[sel] = (0.35 * ov[sel] + 0.65 * np.array([0, 255, 255])).astype(np.uint8)
    rm = np.zeros_like(base)
    if rho is not None: heat = cv2.applyColorMap((np.clip(rho, 0, 1) * 255).astype(np.uint8), cv2.COLORMAP_TURBO)[..., ::-1]; rm = np.where(m[..., None], heat, 255).astype(np.uint8)
    else: rm[:] = 200
    if framed:
        for im in (ov, rm):
            c = (int(round(SKULL['cs'] * Hpx * sc + axis * sc)), int(round((crown + SKULL['ct'] * Hpx) * sc))); cv2.ellipse(im, c, (int(SKULL['rs'] * Hpx * sc), int(SKULL['rt'] * Hpx * sc)), 0, 0, 360, (0, 0, 0), 1)
    cv2.imwrite(os.path.join(QA, 'qa-%s.png' % cfg['id']), cv2.cvtColor(np.concatenate([base, ov, rm], 1), cv2.COLOR_RGB2BGR))
    return res


def ts_literal(v, ind=0):
    pad = '  ' * ind
    if isinstance(v, dict): return '{ ' + ', '.join('%s: %s' % (k if k.isidentifier() else json.dumps(k), ts_literal(x, ind)) for k, x in v.items()) + ' }'
    if isinstance(v, list): return '[' + ', '.join(ts_literal(x, ind) for x in v) + ']'
    if isinstance(v, bool): return 'true' if v else 'false'
    if v is None: return 'null'
    if isinstance(v, str): return json.dumps(v, ensure_ascii=False)
    return repr(round(v, 4)) if isinstance(v, float) else str(v)


if __name__ == '__main__':
    args = sys.argv[1:]; opt = {}
    while args and args[0].startswith('--'): opt[args[0][2:]] = args[1]; args = args[2:]      # --cfg fichier.json  --out sortie.json  --qa dossier : la boucle fermée (color-roundtrip.ts) mesure UN RENDU avec le même code que les références
    if 'qa' in opt: QA = opt['qa']
    custom = 'cfg' in opt
    cfgs = json.load(open(opt.get('cfg', os.path.join(HERE, 'color-refs.json'))))['refs']; only = args; out = {}
    for c in cfgs:
        if only and c['id'] not in only: continue
        r = measure(c); out[c['id']] = r
        hl = r['highlights']; rt = r['rootTip']
        print(c['id'], c['style'], 'cheveux', r['hairPx'], 'px |', 'racine→pointe', rt['state'], ('dL %.3f dC %.3f dHue %s' % (rt['dL']['value'], rt['dC']['value'], rt['dHue'].get('value', '—'))) if rt['state'] == 'derived' else '', '| reflets', hl['state'], (('n=%d part %.3f dureté %.2f élong %.1f' % (hl['count'], hl['share'], hl['hardness'], hl['elong'])) if not hl.get('absent') else 'ABSENTS n=%d' % hl['count']) if hl['state'] == 'observed' else hl.get('reason', ''))
    out_json = opt.get('out', OUT_JSON); os.makedirs(os.path.dirname(out_json), exist_ok=True); json.dump(out, open(out_json, 'w'), ensure_ascii=False, indent=1)
    if not only and not custom:
        body = ts_literal(out)
        open(OUT_TS, 'w').write("/* GÉNÉRÉ par scripts/hair-grammar/measure-color.py (passe 26, docs/HAIR-COLOR-MEASURE.md) — NE PAS ÉDITER : relancer le script. Données : artefacts/hair-pass26/data/color-measure.json. */\n/* eslint-disable */\nexport const COLOR_MEASURE = " + body + " as const;\n")
