import type { Ribbon } from '../ribbon';
import { prng } from '../vec';
import { lerp, type P2 } from '../puff/kit';
import { at, widthAt } from '../hime/clump';
import { frameAt } from '../strand/geometry';
import { toUV, type Lock } from './outline';

/**
 * FILS VOLANTS QUI SE RETOURNENT (passe 35). La revue artistique indépendante de la passe 34 a relevé une silhouette en cloche fermée : aucun fil ne sort du contour, alors que la référence 06 en est couverte. Les `wisps` de `look.ts` existaient mais ne partent
 * que de l'ARC DU CRÂNE, courts (0,05-0,13 H) et droits : ils ne touchent ni les ourlets ni les pointes de tempe. Ici : des fils qui naissent du BORD EXTÉRIEUR d'une mèche de rideau et s'enroulent (crochet), comme sur la 06.
 * MESURÉ sur la 06 (`scripts/hair-grammar/measure-depth-06.py`, `artefacts/hair-pass35/data/measure-depth-06.json`) : 17 fils rattachés à la masse (étendue ≥ 0,03 H), étendue médiane 0,074 H (p90 0,103, max 0,154), largeur ≈ 0,008 H ;
 * 9 à l'ourlet (t ≥ 0,8), 7 aux pointes de tempe (t < 0,4), 1 sur les côtés ; 12 à gauche et 5 à droite (asymétrie : 0,71). UNE image, seuil de largeur ≈ 6 px : les plages ci-dessous sont élargies, pas ajustées sur ces nombres.
 * DÉDUIT (aucune référence ne le mesure) : l'enroulement total (rad) et sa croissance en u^1,3. INCONNU : l'épaisseur réelle des fils sous 1 px, leur couleur (clair sur l'ensemble : gris 80 → 150 de la racine à la pointe, comme `wisps`).
 * Placement par descripteurs, pas par calque : ni position ni coordonnée n'est écrite en dur ; chaque fil prend le repère (point, tangente, normale, largeur) d'une mèche de rideau (`frameAt`), part vers l'EXTÉRIEUR (jamais vers le visage) et tourne vers la direction de la mèche (crochet).
 */
export interface StraySpec {
  readonly n: number;        // nombre de fils (les deux côtés)
  readonly len: number;      // étendue médiane (H) ; chaque fil : len × (0,7 … 1,45)
  readonly curl: number;     // enroulement total (rad)
  readonly skew: number;     // part des fils du côté GAUCHE (0,5 = symétrique ; 06 : 0,71)
  readonly hem: number;      // part des fils qui naissent à l'ourlet (le reste : pointes de tempe ; 06 : 9 / 16)
}
export const STRAY_RANGES = { n: [8, 18], len: [0.055, 0.1], curl: [0.9, 2.2], skew: [0.3, 0.75], hem: [0.45, 0.62] } as const;
const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;
const dot = (a: P2, b: P2): number => a[0] * b[0] + a[1] * b[1];
const rot = (v: P2, a: number): P2 => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
const unit = (v: P2): P2 => { const m = Math.hypot(v[0], v[1]) || 1; return [v[0] / m, v[1] / m]; };
/** Distance minimale (H) que la seconde moitié d'un fil garde avec la matière des rideaux : en dessous, le fil se recolle à la masse et referme une poche de fond. */
const MARGE = 0.016;
/** Nombre d'échecs d'un emplacement avant d'assouplir le tirage (voir `strayPaths`). */
const RELAX = 30;
interface Disc { readonly p: P2; readonly r: number }
const massOf = (curt: readonly Lock[]): Disc[] => curt.flatMap((c) => Array.from({ length: 41 }, (_, i) => ({ p: at(c.clump, i / 40) as P2, r: widthAt(c.clump, i / 40) / 2 })));
/** Deux fils d'un même amas ne se croisent ni ne se frôlent (hors de leurs racines) : une boucle entre eux referme aussi une poche de fond. */
const SEP = 0.025;
const apart = (q: readonly P2[], prev: readonly (readonly P2[])[]): boolean => { for (const o of prev) for (let a = 3; a < q.length; a++) for (let b = 3; b < o.length; b++) if (Math.hypot((q[a] as P2)[0] - (o[b] as P2)[0], (q[a] as P2)[1] - (o[b] as P2)[1]) < SEP) return false; return true; };
/** Un fil s'éloigne de la tête d'au moins 0,015 H et ne revient jamais à plus de 0,02 H en deçà de sa racine : il reste À L'EXTÉRIEUR de la silhouette comme les crochets de la 06. Les premiers tracés d'ourlet partaient droit vers le bas puis s'enroulaient SOUS l'ourlet,
 * devant la nuque (matière que le contrôle de marge ne connaît pas) : poches de fond refermées (colonne « excursion ≈ 0 » de scripts de diagnostic, tests/hair-pass35.test.ts). */
const outward = (q: readonly P2[]): boolean => { const r = Math.abs((q[0] as P2)[0]); let mx = 0; let mn = Infinity; q.forEach((c, j) => { const a = Math.abs(c[0]); if (a > mx) mx = a; if (j >= 3 && a < mn) mn = a; }); return mx - r >= 0.015 && mn >= r - 0.02; };
const clearOfMass = (q: readonly P2[], mass: readonly Disc[]): boolean => { for (let j = Math.ceil(q.length * 0.45); j < q.length; j++) { const c = q[j] as P2; for (const d of mass) if (Math.hypot(c[0] - d.p[0], c[1] - d.p[1]) - d.r < MARGE) return false; } return true; };
/** Tracés bruts des fils (repère s signé, t ; N + 1 points chacun). Source UNIQUE : le rendu (`strayRibbons`) et la vérification (`verifyWavy`) lisent les mêmes points. */
export function strayPaths(S: { readonly seed: number; readonly strays?: StraySpec }, curt: readonly Lock[], others: readonly Lock[] = []): P2[][] {
  const C = S.strays; if (!C || C.n <= 0) return [];
  const g = prng(S.seed * 7919 + 53); const out: P2[][] = [];
  const drawn: P2[][] = []; const mass = massOf([...curt, ...others]);   // TOUTE la matière : un fil qui longe la calotte ou la frange referme aussi une poche de fond (constaté : le premier contrôle ne comptait que les rideaux)
  const bySide = { '-1': curt.filter((c) => c.sg === -1), '1': curt.filter((c) => c.sg === 1) };
  // la mèche la plus EXTERNE de chaque côté porte les pointes de tempe (|s| de la racine maximal)
  const outer = (L: readonly Lock[]): Lock | undefined => [...L].sort((a, b) => Math.abs(b.s) - Math.abs(a.s))[0];
  for (let i = 0; i < C.n; i++) for (let attempt = 0; attempt < 60; attempt++) {   // un fil rejeté (poche de fond, frôlement) est TIRÉ À NOUVEAU ailleurs : le descripteur `n` est tenu, pas seulement demandé
    // passe 36 : ASSOUPLISSEMENT PROGRESSIF, seulement après RELAX échecs (les 30 premiers essais sont inchangés ; les 30 suivants n'existent que pour un emplacement qui serait abandonné) (les tirages sont consommés dans le même ordre : une graine qui réussissait avant garde ses fils). Constat : sur 3 têtes longues sur 400 (graines 68, 89, 165) les couches externes plus larges
    // recouvrent la mèche la plus externe : tous les fils de tempe étaient rejetés par la marge (548 essais, 0 accepté). On permet alors n'importe quelle mèche du côté, un fil plus LONG (+1,2 % par essai, jusqu'à ×1,36 : un fil plus court restait dans la marge de la matière) et un enroulement vers l'extérieur un essai sur deux. Mesuré sur 200 têtes longues : 3 têtes sous 3 fils → 0 ; fils par tête 11,7 → 12,6.
    const relax = attempt >= RELAX; const sg: 1 | -1 = g() < C.skew ? -1 : 1; const isHem = g() < C.hem; const pool = bySide[String(sg) as '-1' | '1']; const L = isHem || relax ? pool[Math.floor(g() * pool.length)] : outer(pool);   // le tirage n'a lieu que dans les cas où il avait lieu avant (ourlet) ou en assouplissement : l'ordre des tirages des graines qui réussissaient est conservé
    const u0 = isHem ? lerp(0.84, 0.98, g()) : lerp(0.04, 0.28, g()); const len = C.len * lerp(0.7, 1.45, g()) * (relax ? 1 + 0.012 * (attempt - RELAX + 1) : 1); const a0 = lerp(0.6, 1.2, g()); const up = lerp(-0.25, 0.8, g()); const flip = g() < 0.25 || (relax && attempt % 2 === 0); const curl = C.curl * lerp(0.75, 1.15, g());
    // `up` : de légèrement descendant à franchement montant ; `flip` : un fil sur quatre s'enroule vers l'EXTÉRIEUR au lieu de se retourner vers la mèche (sinon les amas font un peigne de crochets identiques : constaté sur la planche)
    if (!L) continue;
    const f = frameAt(L.clump, u0); const t: P2 = f.t; let n: P2 = f.n; if (n[0] * sg < 0) n = [-n[0], -n[1]];   // normale TOURNÉE vers l'extérieur de la tête
    const start: P2 = [f.p[0] + n[0] * f.w * 0.35, f.p[1] + n[1] * f.w * 0.35];   // part de sous la matière : la racine est cachée par la pièce de la mèche (les rubans sont peints dessous)
    // cap initial : ourlet = de la mèche vers l'extérieur ; pointe de tempe = vers l'extérieur et vers le HAUT (−t : remonte le long de la mèche)
    const d0: P2 = isHem ? unit([Math.cos(a0 - 0.5) * t[0] + Math.sin(a0 - 0.5) * n[0], Math.cos(a0 - 0.5) * t[1] + Math.sin(a0 - 0.5) * n[1]]) : unit([0.9 * n[0] - up * t[0], 0.9 * n[1] - up * t[1]]);
    const sgn = (dot(rot(d0, 0.2), t) > dot(d0, t) ? 1 : -1) * (flip ? -1 : 1);   // le fil tourne vers la direction de la mèche : crochet, jamais antenne dressée
    const N = 10;
    // TRACÉ : le cap tourne de `sgn · curl · u^1,3` ; la longueur est découpée en N pas. Si la seconde moitié du fil repasse à moins de MARGE de la masse, le crochet referme une poche de fond (constaté par la couche de rendu : « 54 px de fond enclos », wavybob graine 2) :
    // on déroule alors le crochet (curl × 0,7, jusqu'à 5 fois). S'il ne s'ouvre jamais, CET essai est abandonné (et un autre emplacement est tiré).
    const trace = (k: number): P2[] => { const q: P2[] = []; let p: P2 = start; for (let j = 0; j <= N; j++) { q.push(p); const d = rot(d0, sgn * k * (j / N) ** 1.3); p = [p[0] + (d[0] * len) / N, p[1] + (d[1] * len) / N]; } return q; };
    let k = curl; let q = trace(k); let tries = 0; while (tries < 5 && !clearOfMass(q, mass)) { k *= 0.7; q = trace(k); tries++; }
    if (!outward(q) || !clearOfMass(q, mass) || !apart(q, drawn)) continue;
    drawn.push(q);
    out.push(q);
    break;
  }
  return out;
}
export function strayRibbons(S: { readonly seed: number; readonly strays?: StraySpec }, curt: readonly Lock[], first: number, others: readonly Lock[] = []): Ribbon[] {
  return strayPaths(S, curt, others).map((q, i) => {
    const N = q.length - 1; const pts: [number, number, number][] = []; const gr: number[] = [];
    q.forEach((c, j) => { const u = j / N; const [uu, vv] = toUV(c[0], c[1]); pts.push([r4(uu), r4(vv), r4(Math.max(0.0015, 0.0095 * (1 - u) ** 0.8))]); gr.push(Math.round(lerp(80, 150, u))); });
    return { id: first + i, role: 'hair' as const, p: pts, g: gr };
  });
}
