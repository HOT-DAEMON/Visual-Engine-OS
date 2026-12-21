import type { FaceParamsInput } from '../../src/schema';
import { applyMouthExpression, mergeDeep, type ExpressionLayerInput } from '../../src/face/mouth/grammar';
import { EXPECT, T } from '../../src/face/mouth/grammar/expect';
import { descriptorDistance } from '../../src/verify/mouth-expression-desc';
import { mouthExtAnatomyChecks, mouthExtGeometryChecks } from '../../src/verify/mouth-ext';
import { NEUTRAL_EXT, resolveMouth } from '../../src/verify/mouth-expression';

/**
 * MATRICE CROISÉE (docs/MOUTH-ENGINE-MATRIX.md) : morphologie × articulation × expression × dentition. Chaque cas a un IDENTIFIANT REPRODUCTIBLE `X-m<i>-o<j>-e<k>-d<l>` ;
 * les dimensions sont des tables fixes (aucun hasard). La lumière et le rendu (face / ¾ / profil) ne changent pas la géométrie : ils sont croisés dans la planche rendue, pas dans ce balayage.
 */
export const MORPHS: [string, FaceParamsInput][] = [
  ['défaut', {}], ['menton court + mâchoire étroite', { chin: { height: 0.09 }, jawWidth: 0.6 }], ['menton long', { chin: { height: 0.23 } }],
  ['mâchoire large + menton large', { jawWidth: 0.95, chinWidth: 0.5 }], ['mâchoire étroite + menton fin', { jawWidth: 0.55, chinWidth: 0.12 }],
  ['menton projeté', { chin: { projection: 1 } }], ['menton reculé', { chin: { projection: 0 } }], ['visage rond', { jawWidth: 0.88, jaw: { angle: 0.9 }, chin: { height: 0.12 } }],
] as never;
export const ARTICULATIONS: [string, number][] = [['fermée', 0], ['entrouverte', 0.15], ['moyenne', 0.4], ['maximale', 0.9]];
export const EXPRESSIONS: [string, ExpressionLayerInput][] = [
  ['smile.wide', { family: 'smile', variant: 'wide' }], ['laugh.open', { family: 'laugh', variant: 'open' }], ['sadness.crying', { family: 'sadness', variant: 'crying' }], ['anger.snarl', { family: 'anger', variant: 'snarl' }],
  ['anger.clenched', { family: 'anger', variant: 'clenched' }], ['contempt.smirk', { family: 'contempt', variant: 'smirk' }], ['surprise.gasp', { family: 'surprise', variant: 'gasp' }], ['fear.scream', { family: 'fear', variant: 'scream' }],
  ['disgust.retch', { family: 'disgust', variant: 'retch' }], ['defiance.tight', { family: 'defiance', variant: 'tight' }], ['pain.wince', { family: 'pain', variant: 'wince' }], ['speech.AH', { family: 'speech', variant: 'AH' }],
  ['smile.restrained', { family: 'smile', variant: 'restrained' }], ['caricature.grin', { family: 'caricature', variant: 'grin' }], ['disgust.sneer', { family: 'disgust', variant: 'sneer' }], ['fear.tremble', { family: 'fear', variant: 'tremble', tremor: 1 }],
].map(([k, l]) => [k, { intensity: 0.9, ...(l as object) }]) as never;
export const DENTITIONS = ['natural', 'square', 'shark', 'continuous', 'spaced', 'irregular'] as const;

export interface Row { readonly id: string; readonly morph: string; readonly articulation: string; readonly expression: string; readonly dentition: string; readonly problems: string[] }

export function runMatrix(filter?: (id: string) => boolean): { rows: Row[]; total: number } {
  const rows: Row[] = [];
  const neutral = new Map<string, ReturnType<typeof resolveMouth>>();
  let total = 0;
  MORPHS.forEach(([mn, morph], m) => ARTICULATIONS.forEach(([an, open], o) => DENTITIONS.forEach((fam, d) => {
    const base = mergeDeep(mergeDeep(NEUTRAL_EXT, morph), { mouth: { open, dentition: { family: fam } } } as never);
    const nk = `${m}-${o}-${d}`;
    EXPRESSIONS.forEach(([en, layer], e) => {
      const id = `X-m${m}-o${o}-e${String(e).padStart(2, '0')}-d${d}`;
      if (filter && !filter(id)) return;
      total++;
      const problems: string[] = [];
      let r;
      try { r = resolveMouth(applyMouthExpression(base, [layer]), false); } catch (err) { rows.push({ id, morph: mn, articulation: an, expression: en, dentition: fam, problems: [`invalide: ${(err as Error).message.slice(0, 60)}`] }); return; }
      for (const c of [...mouthExtGeometryChecks(r.ctx), ...mouthExtAnatomyChecks(r.ctx)]) if (!c.ok && c.severity === 'error') problems.push(`${c.id}(${c.value.toFixed(2)})`);
      const ex = EXPECT[en];
      if (ex?.teeth && r.desc.teeth < T.teeth) problems.push(`dents-disparues(${r.desc.teeth.toFixed(2)})`);
      if (r.desc.cavity > 3 || r.desc.aspect > 0.75) problems.push(`cavité-déformée(cav ${r.desc.cavity.toFixed(1)} asp ${r.desc.aspect.toFixed(2)})`);
      let n = neutral.get(nk); if (!n) { n = resolveMouth(base, false); neutral.set(nk, n); }
      if (descriptorDistance(r.desc, n.desc) < 0.25 && !en.startsWith('speech.rest')) problems.push(`illisible(${descriptorDistance(r.desc, n.desc).toFixed(2)})`);
      if (problems.length) rows.push({ id, morph: mn, articulation: an, expression: en, dentition: fam, problems });
    });
  })));
  return { rows, total };
}
