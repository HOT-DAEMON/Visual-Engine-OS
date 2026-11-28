import { DEFAULT_HEAD } from '../head';
import { range as R, type FamilySpec, type HairProfile } from '../grammar';
import { v3 } from '../vec';
import { PIXIE } from './pixie';

/**
 * Pixie FIDÈLE à la référence 32 : nuque reprise de `PIXIE` (rien n'est recopié), flancs rasés de près, FRONT NU, dessus dense relevé en épi. Ce que la passe 11 jugeait impossible
 * (« bloqué par `anat.dome` ») : la calotte exigée comptait le front ; le profil déclare maintenant `hairlineH` (voir `dome.ts`).
 * Mesures de la réf. 32 (`measure-cuts.py ref 32`, règle `white`, H = 240 px, origine = ligne des yeux) : sommet des cheveux 1,06 H, implantation du front à 0,35 H (bord le plus bas, médiane 0,47),
 * flancs qui s'arrêtent à la ligne des yeux (bas −0,07). La vue est en 3/4 : étendues latérales NON comparables à une vue de face (non utilisées pour caler).
 * Construction : `top` (masse dominante, mèches relevées vers l'arrière), `crest` (épi : mèches étroites et pointues relevées au-dessus du front, racines à el ≥ 62° donc au-dessus de l'implantation),
 * `edge` (petites mèches courtes qui dessinent la lisière du front, sans la couvrir).
 */
const base = { follow: 0, fan: 0.25, bend: R(-0.3, 0.3), waveAmp: R(0.05, 0.2), waveFreq: R(1, 2), flickAmt: R(0.2, 0.7), flickLen: R(0.15, 0.3), lift0: R(0.015, 0.03), lift1: R(0.06, 0.16), liftPow: R(1.2, 1.8), gravity: R(0.1, 0.3), width: R(0.12, 0.18), peak: R(0.25, 0.4), taper: R(1.2, 1.7), tone: R(0, 1), strands: R(1, 3), layer: 'auto' as const };

const nape = PIXIE.families.filter((f) => f.id === 'nape');
const hug = { lift0: R(0.004, 0.01), lift1: R(0.006, 0.014), flickAmt: R(0, 0.1), waveAmp: R(0, 0.04), bend: R(-0.05, 0.05), fan: 0.08, gravity: R(0.3, 0.5), taper: R(1.0, 1.3), tone: R(0, 0.7) };

const families: FamilySpec[] = [
  ...nape,
  // Flancs : paroi PLEINE (nappes larges et plaquées). Les lames étroites de `PIXIE` laissent voir le crâne entre elles — le front dégagé de cette coupe fait de ces flancs la seule limite visible de la chevelure.
  { ...base, ...hug, id: 'wallL', count: 30, el: R(30, 66), az: R(-130, -48), aim: v3(-0.05, 1, 0.1), length: R(0.2, 0.3), width: R(0.15, 0.21) },
  { ...base, ...hug, id: 'wallR', count: 30, el: R(30, 66), az: R(48, 130), aim: v3(0.05, 1, 0.1), length: R(0.2, 0.3), width: R(0.15, 0.21) },
  // Dessus : masse dominante, mèches larges relevées vers l'arrière et le côté. Racines au-dessus de l'implantation du front (el ≥ 56°).
  { ...base, id: 'top', count: 80, el: R(54, 90), az: R(-180, 180), aim: v3(0.4, -0.5, -0.45), fan: 0.35, length: R(0.34, 0.52), width: R(0.2, 0.28), lift0: R(0.05, 0.1), lift1: R(0.26, 0.42), tone: R(0.1, 1) },
  // Épi : mèches étroites, effilées, dressées au-dessus du front.
  { ...base, id: 'crest', count: 20, el: R(62, 86), az: R(-60, 60), aim: v3(0.5, -1, -0.2), fan: 0.3, length: R(0.55, 0.8), width: R(0.08, 0.12), taper: R(1.5, 2.1), lift0: R(0.1, 0.16), lift1: R(0.4, 0.65), flickAmt: R(0.4, 0.9), tone: R(0.3, 1) },
  // Lisière du front : mèches courtes, étroites, dirigées vers le haut-arrière (elles ne descendent jamais sur le front).
  { ...base, id: 'edge', count: 26, el: R(50, 66), az: R(-70, 70), aim: v3(0.3, -0.8, -0.5), fan: 0.15, length: R(0.16, 0.26), width: R(0.09, 0.13), taper: R(1.2, 1.7), lift0: R(0.015, 0.03), lift1: R(0.03, 0.07), flickAmt: R(0.1, 0.3), tone: R(0.2, 1) },
];

export const PIXIE_CROP: HairProfile = {
  name: 'pixie_crop', head: DEFAULT_HEAD, hairlineH: 0.35,
  field: { whorl: v3(-0.1, -0.4, 0.05), sweep: v3(0.4, 0, -0.3), swirl: 0.25, radial: 0.3, fall: 0.15 },
  families,
};
