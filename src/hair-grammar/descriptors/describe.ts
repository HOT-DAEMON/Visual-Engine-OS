import { DEFAULT_HEAD, type HeadSpec } from '../head';
import type { LockSpec } from '../lock';
import { bladeOutline } from '../blade';
import { crescentPolygon, fillOf, INK, paintLock } from '../paint';
import type { RibbonProfile } from '../ribbon';
import { deduced, observed, unknown, type Prop } from '../structure/state';
import type { HairStructure } from '../structure/types';
import type { Pt } from '../structure/measure';
import { AXIS_IDS, type AxisId, type Descriptor } from './axes';
import { FRONT_VIEW, maskOfLocks, maskOfProfile } from './ink-of';
import { area } from './mask';
import { massAxes } from './measure-mass';
import { strandAxes, type StrandIn } from './measure-strands';

/** Complète un dictionnaire partiel : tout axe absent devient `unknown` (jamais un trou silencieux). */
function complete(id: string, kind: Descriptor['kind'], got: Record<string, Prop<number>>): Descriptor {
  const axes = {} as Record<AxisId, Prop<number>>;
  for (const k of AXIS_IDS) axes[k] = got[k] ?? unknown('axe non mesuré par cette source');
  return { id, kind, axes };
}
const polyArea = (p: readonly { x: number; y: number }[]): number => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i] as { x: number; y: number }; const b = p[(i + 1) % p.length] as { x: number; y: number }; s += a.x * b.y - b.x * a.y; } return Math.abs(s) / 2; };
const lumOf = (hex: string): number => { const h = hex.replace('#', ''); const v = h.length === 3 ? [...h].map((c) => parseInt(c + c, 16)) : [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); return (0.2126 * (v[0] as number) + 0.7152 * (v[1] as number) + 0.0722 * (v[2] as number)) / 255; };

export interface CropOpts { readonly cropTop?: boolean; readonly cropBottom?: boolean }

/**
 * DESCRIPTEUR d'une RÉFÉRENCE extraite (profil + structure déjà construite). Nature `stroke` : les « mèches » sont les traits de l'illustration (plus courts que les mèches du moteur ; voir `comparable`).
 * `crop` : l'image coupe le haut ou le bas de la chevelure (déclaré dans la note de la représentation) — les axes de hauteur et de retombée sont alors `unknown`.
 */
export function describeProfile(id: string, P: RibbonProfile, S: HairStructure, crop: CropOpts = {}, kind: 'stroke' | 'gen-stroke' = 'stroke'): Descriptor {
  const ax = S.style.pose.axisU; const axisU = ax.state === 'unknown' ? null : (ax.value as number);
  const { mask, solid, anchor } = maskOfProfile(P, axisU);
  const yaw = S.style.pose.yawDeg; const m = massAxes(mask, anchor, { exact: false, hasFace: anchor.known.crown, yawDeg: yaw.state === 'unknown' ? undefined : yaw.value, ...crop });
  const items: StrandIn[] = [];
  for (const s of S.strands) {
    if (s.centre.state === 'unknown' || s.width.state === 'unknown') continue;
    const re = s.rootEnd; const g = s.surface.grayAlong;
    items.push({ pts: s.centre.value.map((p) => [anchor.s(p[0]), anchor.t(p[1])] as Pt), width: s.width.value.map((w) => w / anchor.unit), rootEnd: re.state === 'unknown' ? null : (re.value as 0 | 1), rootConf: re.state === 'unknown' ? 0 : re.confidence, group: s.group, lum: g.state === 'unknown' ? undefined : g.value.map((v) => v / 255) });
  }
  const st = strandAxes(items, 'traits', false);
  const cover = area(mask); const sol = area(solid);
  const tone: Record<string, Prop<number>> = { 'tone.solid': cover > 0 ? observed(Math.min(1, sol / cover), 'aire des masses pleines de cheveux / aire d\'encre (noir franc : contour et ombre)') : unknown('masque vide') };
  return complete(id, kind, { ...m, ...st, ...tone });
}

/**
 * DESCRIPTEUR d'une coiffure GÉNÉRÉE (mèches du moteur, vue de face, tête par défaut). Nature `lock`. Le sens racine → pointe est EXACT (la mèche est construite de la racine vers la pointe) ;
 * la luminance de remplissage vient du ton de la mèche (palette du pinceau), le dégradé racine → pointe n'existe pas dans une mèche (rendu) : `tone.root` et `tone.tip` restent `unknown`.
 */
export function describeLocks(id: string, specs: readonly LockSpec[], head: HeadSpec = DEFAULT_HEAD): Descriptor {
  const { mask, anchor } = maskOfLocks(specs, head);
  const m = massAxes(mask, anchor, { exact: true, hasFace: true });
  const items: StrandIn[] = []; let bladeA = 0; let crescA = 0; const lums: number[] = [];
  for (const L of specs) {
    const b = paintLock(head, L, FRONT_VIEW).blade;
    items.push({ pts: b.spine.map((p) => [anchor.s(p.x), anchor.t(p.y)] as Pt), width: b.half.map((h) => (2 * h) / anchor.unit), rootEnd: 0, rootConf: 1, group: L.family });
    bladeA += polyArea(bladeOutline(b)); crescA += polyArea(crescentPolygon(b, L.tone)); lums.push(lumOf(fillOf(L.tone, INK)));
  }
  const st = strandAxes(items, 'mèches', true);
  const tone: Record<string, Prop<number>> = {
    'tone.mid': deduced(lums.sort((x, y) => x - y)[lums.length >> 1] as number, 0.7, 'luminance médiane du remplissage des mèches (palette du pinceau, ton relatif → clair / moyen / sombre)', ['le ton relatif de la mèche se lit par la palette du pinceau']),
    'tone.solid': bladeA > 0 ? observed(Math.min(1, crescA / bladeA), 'aire du croissant d\'ombre (noir franc) / aire des lames') : unknown('aucune lame'),
  };
  return complete(id, 'lock', { ...m, ...st, ...tone });
}
