import { browGeometry, caruncleOf, cheekJoinOf, effectiveLowerLid, eyeLashSet, openingGeometry, openingPolygon, pointInPolygon, ringOf, type Vec } from '../geometry/eye';
import { eyePupilContours, irisCenter, irisRadii } from '../render/eye/helpers';
import { resolveEye } from '../render/eye/eye';
import { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * GRAPHE DES RELATIONS ENTRE COMPOSANTS (passe 55, `EYES-UNIVERSAL-COVERAGE-SPEC` § 9). Chaque arête porte deux preuves, calculées avec les MÊMES fonctions que le rendu :
 *   1. INVARIANT — la relation tient sur l'œil donné (`holds` ≥ 0 : marge restante, dans l'unité indiquée) ;
 *   2. PROPAGATION — modifier la source (`probe`) déplace la mesure de la cible (`measure`) : un paramètre qui ne se propage pas est un voisin qui n'écoute pas.
 * Une arête dont la cible est absente de l'œil (pas de sourcil, pas de caroncule) est `null` : non applicable, jamais « réussie ».
 */
export interface Relation {
  readonly id: string; readonly source: string; readonly target: string; readonly nature: string; readonly frame: string;
  readonly holds: (e: EyeSpec) => number | null;
  readonly probe: (e: EyeSpec) => EyeSpec;
  readonly measure: (e: EyeSpec) => number | null;
}

const geo = (e: EyeSpec): ReturnType<typeof openingGeometry> => openingGeometry(e.shape, e.canthi);
const th = (e: EyeSpec): number => e.lids.thickness * e.shape.height;
const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);
const minDist = (p: Vec, line: readonly Vec[]): number => Math.min(...line.map((q) => dist(p, q)));
const pupilRadius = (e: EyeSpec): number | null => {
  const { rx, ry } = irisRadii(e), pts = eyePupilContours(e, rx, ry).flat();
  return pts.length ? Math.max(...pts.map((q) => Math.hypot(q.x / rx, q.y / ry))) : null;
};
const lashes = (e: EyeSpec): ReturnType<typeof eyeLashSet> => eyeLashSet(e, geo(e), th(e));
const caruncle = (e: EyeSpec): ReturnType<typeof caruncleOf> => caruncleOf(geo(e), e.canthi.inner.caruncle, undefined, e.canthi.inner.position);
const brow = (e: EyeSpec): ReturnType<typeof browGeometry> | null => (e.eyebrow ? browGeometry(geo(e), e.eyebrow, e.lids.crease.height) : null);
const scaleWidth = (e: EyeSpec, k: number): EyeSpec => ({ ...e, shape: { ...e.shape, width: e.shape.width * k } });

export const EYE_RELATIONS: readonly Relation[] = [
  {
    id: 'globe-paupieres', source: 'paupières', target: 'iris visible', nature: 'occlusion', frame: 'local de l’œil',
    holds: (e) => (pointInPolygon(irisCenter(e, geo(e)), openingPolygon(geo(e), 48)) ? 1 : -1),
    probe: (e) => ({ ...e, shape: { ...e.shape, openness: e.shape.openness * 0.6 } }),
    measure: (e) => geo(e).hEff,
  },
  {
    id: 'iris-pupille', source: 'iris', target: 'pupille', nature: 'contenance et échelle', frame: 'iris (rayons)',
    holds: (e) => { const r = pupilRadius(e); return r === null ? null : 1 - r; },
    probe: (e) => ({ ...e, iris: { ...e.iris, radius: e.iris.radius * 0.8 } }),
    measure: (e) => { const r = pupilRadius(e); return r === null ? null : r * irisRadii(e).rx; },
  },
  {
    id: 'cils-marge', source: 'bord palpébral', target: 'racines des cils', nature: 'implantation', frame: 'local de l’œil (px)',
    holds: (e) => { const set = lashes(e).upper; if (!set.length) return null; const margin = openingPolygon(geo(e), 96); return th(e) * 2.2 - Math.max(...set.map((l) => minDist(l.base, margin))); },
    probe: (e) => ({ ...e, shape: { ...e.shape, height: e.shape.height * 1.3 } }),
    measure: (e) => { const set = lashes(e).upper; return set.length ? set.reduce((s, l) => s + l.base.y, 0) / set.length : null; },
  },
  {
    id: 'canthus-caroncule', source: 'canthus interne', target: 'caroncule', nature: 'adossement', frame: 'local de l’œil (fraction de largeur)',
    holds: (e) => { const c = caruncle(e); return c ? 0.2 - Math.hypot(c.cx - geo(e).pi.x, c.cy - geo(e).pi.y) / geo(e).w : null; },
    probe: (e) => scaleWidth(e, 1.3),
    measure: (e) => caruncle(e)?.cx ?? null,
  },
  {
    id: 'pli-sourcil', source: 'pli palpébral et ouverture', target: 'sourcil', nature: 'étagement sans chevauchement', frame: 'local de l’œil (fraction de hauteur)',
    holds: (e) => { const b = brow(e); if (!b) return null; const top = Math.min(...openingPolygon(geo(e), 48).map((q) => q.y)); return (top - Math.max(...b.center.map((q) => q.y).slice(Math.floor(b.center.length * 0.3), Math.ceil(b.center.length * 0.7)))) / geo(e).h; },
    probe: (e) => ({ ...e, lids: { ...e.lids, crease: { ...e.lids.crease, height: e.lids.crease.height + 0.2 } } }),
    measure: (e) => { const b = brow(e); return b ? b.center.reduce((s, q) => s + q.y, 0) / b.center.length : null; },
  },
  {
    id: 'ouverture-orbite', source: 'ouverture', target: 'anneau orbitaire', nature: 'enveloppement', frame: 'local de l’œil (rayons d’anneau)',
    holds: (e) => { if (!e.periocular) return null; const r = ringOf(geo(e), e.periocular); return 1 - Math.max(...openingPolygon(geo(e), 48).map((q) => Math.hypot((q.x - r.cx) / r.rx, (q.y - r.cy) / r.ry))); },
    probe: (e) => scaleWidth(e, 1.25),
    measure: (e) => (e.periocular ? ringOf(geo(e), e.periocular).rx : null),
  },
  {
    id: 'paupiere-joue', source: 'paupière inférieure', target: 'raccord à la joue', nature: 'continuité sous le bord libre', frame: 'local de l’œil (fraction de hauteur)',
    holds: (e) => { const cj = e.periocular ? cheekJoinOf(geo(e), e.periocular, effectiveLowerLid(e, geo(e))?.bulgeHeight ?? 0) : null; if (!cj) return null; const low = Math.max(...openingPolygon(geo(e), 48).map((q) => q.y)); return (Math.max(...cj.layers.flat().map((q) => q.y)) - low) / geo(e).h; },
    probe: (e) => ({ ...e, shape: { ...e.shape, height: e.shape.height * 1.3 } }),
    measure: (e) => { const cj = e.periocular ? cheekJoinOf(geo(e), e.periocular, effectiveLowerLid(e, geo(e))?.bulgeHeight ?? 0) : null; return cj ? Math.max(...cj.layers.flat().map((q) => q.y)) : null; },
  },
];

/** Arêtes de style : un chevauchement y est parfois voulu (sourcil bas, cils très longs) : avertissement. */
const SOFT = new Set(['pli-sourcil', 'cils-marge']);

export interface RelationReport { readonly id: string; readonly margin: number | null; readonly propagated: number | null }

/** Évalue chaque arête sur l'œil EFFECTIF (expression, archétype, lumière : `resolveEye`). */
export function eyeRelations(input: unknown): RelationReport[] {
  const e = resolveEye(EyeSpec.parse(input));
  return EYE_RELATIONS.map((r) => {
    const margin = r.holds(e), a = r.measure(e), b = a === null ? null : r.measure(r.probe(e));
    return { id: r.id, margin, propagated: a === null || b === null ? null : Math.abs(b - a) };
  });
}

/** Dans `verifyEye` : les seuls INVARIANTS (la propagation, qui recalcule la géométrie sondée, se mesure par `eyeRelations`). */
export function verifyEyeRelations(input: unknown): Check[] {
  const raw = EyeSpec.parse(input);
  if (raw.lids.closed) return [];
  const e = resolveEye(raw);
  return EYE_RELATIONS.flatMap((r) => {
    const margin = r.holds(e);
    return margin === null ? [] : [check('anatomy', `relation-${r.id}`, '>=', margin, 0, `relation « ${r.id} » rompue : la cible n’est plus à sa place par rapport à la source`, SOFT.has(r.id) ? 'warn' : 'error')];
  });
}
