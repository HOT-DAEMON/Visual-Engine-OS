import { hex, mix } from './color';
import { toCam, v3 } from './math';
import { alaOf } from './parts';
import { alaOverflow, type AlaEllipsoid } from './nose-contour';
import { lobuleDepth, lobuleDomes, LOBULE_DEPTH, profileFront } from './nose-mesh3d';
import { refView } from './render';
import { withRig } from './roll';
import { skinPoints } from './engines/profile';
import { fx } from './engines/units';
import { REGION, type HeadTurnSpec } from './types';
import type { RenderAt } from './verify-geo';
import { check, type Check } from './verify-types';
import { noseVolumeAnatomy, noseVolumeGeometry, noseVolumeStyle } from './nose-volume/verify';

/**
 * VÉRIFICATION DU NEZ 3D PAR RÉGIONS (`nose-regions3d.ts`, fini `sculpted`), en trois couches. Rien pour un nez historique (`regions` absent).
 *  géométrie : nœuds valides · lobule DANS le profil (le profil de la tête 3D reste celui de `head_profile`) · profil intact au-dessus de la pronasale · ailes dans le contour de la joue DES DEUX CÔTÉS ;
 *  anatomie  : lobule plus étroit que les ailes · emprise de face 3D = silhouette 2D (unification) · côté de l'aile la plus large identique en 2D et en 3D ;
 *  style     : de face (lumière de la planche), le nez se lit (part de pixels d'ombre dans son cadre) sans bruit · narine la plus grande du même côté qu'en 2D.
 * Les bornes sont des choix de canon et de style (valeurs mesurées : docs/NOSE-3D-REGIONS.md), pas des mesures sur sujets réels.
 */

/** Aile du côté `sg` ramenée côté x < 0 (convention de `alaOverflow`). */
const farSide = (a: AlaEllipsoid): AlaEllipsoid => ({ ...a, c: v3(-Math.abs(a.c.x), a.c.y, a.c.z) });
/** Débordement de l'aile hors du contour de la joue au lacet donné : pire des deux côtés pour un nez par régions (asymétrie), côté −1 sinon (historique). */
export function noseOverflow(s: HeadTurnSpec, yaw: number): number {
  if (!s.nose.regions) return alaOverflow(s, alaOf(s, -1), yaw);
  return Math.max(alaOverflow(s, farSide(alaOf(s, -1)), yaw), alaOverflow(s, farSide(alaOf(s, 1)), yaw));
}

/** Dépassement maximal (U) du lobule devant le profil, le long de sa ligne médiane. */
export function lobuleProtrusion(s: HeadTurnSpec): number {
  const r = s.nose.regions!, l = r.lobule, front = (y: number): number => profileFront(r, y), zc = lobuleDepth(l, front), rz = LOBULE_DEPTH * l.rx;
  let m = -Infinity;
  for (let i = 0; i <= 1023; i++) { const v = -Math.PI / 2 + (Math.PI * i) / 1023, c = Math.cos(v), sn = Math.sin(v), y = l.y + l.ry * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / l.e); m = Math.max(m, zc + rz * Math.pow(Math.abs(c), 2 / l.e) - front(y)); }
  return m;
}

/** Demi-emprise de face (U) : 3D (union des pièces du nez, lacet 0) et 2D (silhouette du moteur de nez, `NoseSpec.knots`). */
export function frontHalfWidths(s: HeadTurnSpec): { d3: number; d2: number } {
  const r = s.nose.regions!, d2 = fx(Math.max(...s.engine!.nose.silhouette.map((q) => Math.abs(q.x))));   // vrai maximum du contour 2D (les 14 nœuds de `NoseSpec.knots` peuvent manquer la crête de l'aile)
  let d3 = Math.max(...r.skirt.map((k) => k[1]), ...r.knots.map((k) => k[2] + Math.abs(k[3])));
  for (const d of lobuleDomes(r.lobule)) d3 = Math.max(d3, Math.abs(d.x) + d.rx);
  for (const sg of [1, -1] as const) { const a = alaOf(s, sg); d3 = Math.max(d3, Math.abs(a.c.x) + a.ex); }
  return { d3, d2 };
}

export function nose3dGeometry(s: HeadTurnSpec): Check[] {
  const r = s.nose.regions, G = 'geometry' as const;
  if (!r || !s.engine) return [];
  if (r.volume) return noseVolumeGeometry(s);   // nez volumétrique : ses contrôles remplacent ceux des pièces par régions
  const yP = skinPoints(s.engine).get('pronasale')!.y;
  return [
    check(G, 'nose3d.knots', 'Nez 3D par régions : nœuds ordonnés, largeurs et hauteurs finies et positives (1 = oui)', r.knots.every((k, i) => (i === 0 || k[0] > r.knots[i - 1]![0]) && k.every(Number.isFinite) && k[2] > 0 && k[5] > 0 && k[5] <= 1) ? 1 : 0, 1, 1),
    check(G, 'nose3d.lobule-in-profile', 'Le lobule ne dépasse pas le profil du nez (U ; tolérance 2e-4 U = 0,05 px à 240 px/U, l\'échantillonnage du contrôle étant autre que celui de la pose)', lobuleProtrusion(s), -1, 2e-4),
    check(G, 'nose3d.profile-above-tip', 'Profil intact au-dessus de la pronasale : nœuds abaissés au-dessus d\'elle (nombre)', r.knots.filter((k) => k[0] <= yP && k[5] < 1).length, 0, 0),
    check(G, 'nose3d.alar-contour-sides', 'Ailes dans le contour de la joue à 30°, pire des DEUX côtés (U ; asymétrie)', noseOverflow(s, 30), 0, 0.02),
  ];
}

export function nose3dAnatomy(s: HeadTurnSpec): Check[] {
  const r = s.nose.regions, A = 'anatomy' as const;
  if (!r) return [];
  if (r.volume) return noseVolumeAnatomy(s);
  const lob = Math.max(...lobuleDomes(r.lobule).map((d) => Math.abs(d.x) + d.rx)), aR = alaOf(s, 1), aL = alaOf(s, -1), w = frontHalfWidths(s);
  const out3 = (Math.abs(aR.c.x) + aR.ex) - (Math.abs(aL.c.x) + aL.ex), out2 = r.alae.right.alaX - r.alae.left.alaX;
  return [
    check(A, 'nose3d.tip-inside-alae', 'Lobule 3D (demi-emprise) ÷ crête de l\'aile la plus étroite (< 1 : la pointe reste entre les ailes)', lob / Math.min(r.alae.left.alaX, r.alae.right.alaX), 0, 0.95),
    check(A, 'nose3d.front-width-2d', 'Emprise de face du nez 3D ÷ silhouette 2D (unification 2D/3D)', w.d3 / w.d2, 0.97, 1.08),
    check(A, 'nose3d.alae-side', 'Aile la plus large du même côté en 2D et en 3D (produit des écarts ≥ 0 ; 0 = symétrique)', Math.abs(out2) < 1e-4 ? 0 : Math.sign(out3) * Math.sign(out2), 0, 1, 'info', 'limite connue : la contrainte « aile dans le contour de la joue » peut tirer l\'aile la plus large jusqu\'à saturation et inverser l\'ordre (2 têtes sur 200 en variété wide)'),
  ];
}

const luma = (c: readonly number[]): number => 0.299 * c[0]! + 0.587 * c[1]! + 0.114 * c[2]!;

export function nose3dStyle(s: HeadTurnSpec, at: RenderAt): Check[] {
  const r = s.nose.regions, S = 'style' as const;
  if (!r) return [];
  if (r.volume) return noseVolumeStyle(s, at);
  const R = at(0), view = withRig(refView(0), s), skin = luma(hex(s.palette.skin)), cut = (skin + luma(hex(s.palette.skinShade))) / 2, nostrilC = mix(hex(s.palette.skinShade), hex(s.palette.ink), 0.45);
  const pts = [v3(0, s.nose.rootY + 0.06, r.knots[0]![1]), ...([1, -1] as const).flatMap((sg) => { const a = alaOf(s, sg); return [v3(a.c.x + sg * a.ex, a.c.y + a.ey, a.c.z)]; }), v3(r.lobule.x, r.lobule.y + r.lobule.ry, s.nose.tipZ)];
  const cam = pts.map((p) => toCam(p, view, 'head')), X = cam.map((c) => R.originX + c.x * R.ppu), Y = cam.map((c) => R.originY + c.y * R.ppu);
  const x0 = Math.max(0, Math.floor(Math.min(...X))), x1 = Math.min(R.w - 1, Math.ceil(Math.max(...X))), y0 = Math.max(0, Math.floor(Math.min(...Y))), y1 = Math.min(R.h - 1, Math.ceil(Math.max(...Y)));
  const mx = R.originX + toCam(v3(0, r.lobule.y, s.nose.tipZ), view, 'head').x * R.ppu;
  let tot = 0, shade = 0, nl = 0, nr = 0; const shadeMask = new Uint8Array(R.w * R.h);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const k = y * R.w + x; if (R.regions[k] !== REGION.skin) continue; tot++;
    const c = [R.rgba[4 * k]!, R.rgba[4 * k + 1]!, R.rgba[4 * k + 2]!];
    if (luma(c) < cut) { shade++; shadeMask[k] = 1; }   // seuil à mi-chemin peau / ombre : valable pour toutes les carnations (un écart fixe ratait les peaux foncées)
    if (Math.hypot(c[0]! - nostrilC[0], c[1]! - nostrilC[1], c[2]! - nostrilC[2]) < 18) { if (x < mx) nl++; else nr++; }
  }
  let comps = 0; const seen = new Uint8Array(R.w * R.h);
  for (let k0 = 0; k0 < shadeMask.length; k0++) {
    if (!shadeMask[k0] || seen[k0]) continue; const st = [k0]; seen[k0] = 1; let n = 0;
    while (st.length) { const q = st.pop()!, qx = q % R.w, qy = (q - qx) / R.w; n++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const j = (qy + dy) * R.w + qx + dx; if (qx + dx >= x0 && qx + dx <= x1 && qy + dy >= y0 && qy + dy <= y1 && shadeMask[j] && !seen[j]) { seen[j] = 1; st.push(j); } } }
    if (n >= 6) comps++;   // amas de moins de 6 px : bruit de crénelage, pas une forme
  }
  const area = (p: readonly { x: number; y: number }[]): number => Math.abs(p.reduce((a, q, i) => { const n = p[(i + 1) % p.length]!; return a + q.x * n.y - n.x * q.y; }, 0)) / 2;
  const a2R = area(r.nostrils.right), a2L = area(r.nostrils.left), asym2 = (a2R - a2L) / Math.max(1e-9, (a2R + a2L) / 2);
  // Image : lacet > 0 tourne le visage vers la GAUCHE de l'image ; de face, x tête > 0 (côté « droit » du moteur) est à DROITE de l'image (même convention que la vue de face 2D).
  const asym3 = (nr - nl) / Math.max(1, (nr + nl) / 2);
  return [
    check(S, 'nose3d.front-read', 'De face (lumière de la planche), part de pixels d\'ombre dans le cadre du nez (le nez se lit sans être noyé)', shade / Math.max(1, tot), 0.03, 0.55),
    check(S, 'nose3d.front-noise', 'De face, amas d\'ombre séparés dans le cadre du nez (≤ 14 : formes, pas de bruit)', comps, 1, 14),
    check(S, 'nose3d.nostril-side', 'Narine la plus grande du même côté en 2D et en rendu 3D de face (produit des signes ; 0 = écart 2D < 50 % : au rendu 360 px une narine ne fait que 3 à 6 px, le comptage n\'est fiable que pour une asymétrie nette ; mesuré : 4 inversions sur 200 têtes à seuil 15 %)', Math.abs(asym2) < 0.5 ? 0 : Math.sign(asym2) * Math.sign(asym3), 0, 1),
  ];
}
