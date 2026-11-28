import { DEFAULT_HEAD } from '../head';
import { range as R, type FamilySpec, type HairProfile } from '../grammar';
import { v3 } from '../vec';

/**
 * Profil « carré » (bob ondulé évasé : dessus volumineux, frange couvrant le front, côtés qui retombent SOUS le menton en cloche).
 * Cible : référence 06. Lue sur planche à grille en passe 10, MESURÉE en passe 11 (`docs/HAIR-MEASURE.md`) et recalée en passe 13 (`docs/HAIR-PASS13.md`) :
 * silhouette extérieure (tête + cheveux) en demi-largeur par niveau (H, origine = ligne des yeux) = 0,83 (−0,40) · 0,87 (−0,20) · 0,93 (yeux) · 0,97 (+0,12) · 0,90 (+0,25) · 0,87 (menton),
 * sommet 0,98, retombée latérale 0,74. La passe 11 jugeait la retombée « correcte » : la mesure était coupée à 0,75 H (le moteur s'arrêtait en réalité à 0,42 H).
 * MASSES pour la vérification de hiérarchie (`group`) : `mass` (calotte : `mass` + `crown`, dominante, comme à la passe 10), `bellL` / `bellR` (une cloche par côté : retombée + pointes évasées + mèches de cadre), `back`. Données seulement. Les mèches marchent sur la coque : l'évasement vient du décollement `lift1` croissant vers la pointe, pas d'un modèle d'épaules.
 */
const base = { follow: 1, fan: 0.2, bend: R(0.05, 0.3), waveAmp: R(0.12, 0.3), waveFreq: R(1.0, 1.8), flickAmt: R(0.3, 0.8), flickLen: R(0.15, 0.3), lift0: R(0.02, 0.05), lift1: R(0.06, 0.14), liftPow: R(1.2, 1.8), gravity: R(0.3, 0.6), width: R(0.14, 0.22), peak: R(0.35, 0.5), taper: R(0.9, 1.4), tone: R(0.2, 1), strands: R(1, 3), layer: 'auto' as const };

const families: FamilySpec[] = [
  { ...base, id: 'back', count: 16, el: R(14, 60), az: R(70, 290), follow: 0, aim: v3(0, 1, -0.3), fan: 0.5, length: R(0.7, 0.9), width: R(0.32, 0.44), gravity: R(0.7, 0.95), lift0: R(0.06, 0.1), lift1: R(0.3, 0.45), tone: R(-0.3, 0.4) },
  { ...base, id: 'crown', group: 'mass', count: 12, el: R(78, 90), az: R(-180, 180), follow: 0, aim: v3(0.35, 1, 0.1), fan: 0.15, length: R(0.16, 0.26), width: R(0.24, 0.34), lift0: R(0.08, 0.14), lift1: R(0.12, 0.2), gravity: R(0.2, 0.4), flickAmt: R(0, 0.1), waveAmp: R(0, 0.08), tone: R(0, 0.5) },
  { ...base, id: 'mass', group: 'mass', count: 30, el: R(50, 80), az: R(-180, 180), follow: 0, aim: v3(0.35, 1, 0.1), fan: 0.22, lift0: R(0.08, 0.14), length: R(0.4, 0.62), width: R(0.28, 0.4), gravity: R(0.3, 0.55), lift1: R(0.2, 0.34), flickAmt: R(0, 0.1), tone: R(-0.1, 0.7) },
  { ...base, id: 'fringe', count: 12, el: R(54, 78), az: R(-42, 42), follow: 0, aim: v3(0.25, 1, 0.3), length: R(0.3, 0.4), bend: R(0.15, 0.5), gravity: R(0.4, 0.7), lift0: R(0.04, 0.06), lift1: R(0.06, 0.1), width: R(0.12, 0.18), taper: R(0.7, 1.1) },
  { ...base, id: 'hangL', group: 'bellL', count: 14, el: R(-6, 48), az: R(-180, -86), follow: 0, aim: v3(-0.6, 1, -0.2), length: R(0.75, 0.92), bend: R(-0.3, 0.1), gravity: R(0.8, 1.0), lift0: R(0.06, 0.1), lift1: R(0.4, 0.65), liftPow: R(1.2, 1.6), width: R(0.18, 0.26), taper: R(0.7, 1.1) },
  { ...base, id: 'hangR', group: 'bellR', count: 14, el: R(-6, 48), az: R(86, 180), follow: 0, aim: v3(0.6, 1, -0.2), length: R(0.75, 0.92), bend: R(-0.1, 0.3), gravity: R(0.8, 1.0), lift0: R(0.06, 0.1), lift1: R(0.4, 0.65), liftPow: R(1.2, 1.6), width: R(0.18, 0.26), taper: R(0.7, 1.1) },
  // Pointes évasées (cloche de la réf. 06 : demi-largeur 0,78–0,80 H au niveau du menton, 0,88–0,92 à +0,25 H) : mèches longues, poussées vers l'extérieur, qui relèvent le bout.
  { ...base, id: 'flareL', group: 'bellL', count: 8, el: R(8, 36), az: R(-150, -96), follow: 0, aim: v3(-1.1, 0.7, -0.1), length: R(0.8, 0.95), bend: R(-0.2, 0.2), gravity: R(0.5, 0.75), lift0: R(0.08, 0.12), lift1: R(0.6, 0.9), liftPow: R(1.3, 1.7), width: R(0.14, 0.2), taper: R(0.8, 1.2), flickAmt: R(0.4, 0.9), tone: R(0.1, 0.9) },
  { ...base, id: 'flareR', group: 'bellR', count: 8, el: R(8, 36), az: R(96, 150), follow: 0, aim: v3(1.1, 0.7, -0.1), length: R(0.8, 0.95), bend: R(-0.2, 0.2), gravity: R(0.5, 0.75), lift0: R(0.08, 0.12), lift1: R(0.6, 0.9), liftPow: R(1.3, 1.7), width: R(0.14, 0.2), taper: R(0.8, 1.2), flickAmt: R(0.4, 0.9), tone: R(0.1, 0.9) },
  { ...base, id: 'frameL', group: 'bellL', count: 5, el: R(26, 52), az: R(-86, -64), follow: 0, aim: v3(-0.2, 1, -0.35), length: R(0.5, 0.64), gravity: R(0.8, 1.0), lift1: R(0.1, 0.18), width: R(0.1, 0.15), tone: R(0, 0.8) },
  { ...base, id: 'frameR', group: 'bellR', count: 5, el: R(26, 52), az: R(64, 86), follow: 0, aim: v3(0.2, 1, -0.35), length: R(0.5, 0.64), gravity: R(0.8, 1.0), lift1: R(0.1, 0.18), width: R(0.1, 0.15), tone: R(0, 0.8) },
];

export const BOB: HairProfile = {
  name: 'bob', head: DEFAULT_HEAD,
  field: { whorl: v3(0, -0.4, -0.05), sweep: v3(0, 0, 0), swirl: 0, radial: 0.5, fall: 0.6 },
  families,
};
