import { resolveAppearance } from '../appearance';
import { faceLandmarks, noseGeometry } from '../face';
import { mouthGeometry } from '../face/mouth';
import { mouthExt } from '../face/mouth/ext';
import { compileMouthExpression, EXTENDED_MODES, mergeDeep } from '../face/mouth/grammar';
import { EXPECT, T, type Expect } from '../face/mouth/grammar/expect';
import { lightVector } from '../lighting/light';
import { renderStructure } from '../render/face/structure';
import { Appearance, FaceParams, type FaceParamsInput } from '../schema';
import type { ExpressionLayerInput } from '../schema/face-mouth-grammar';
import { mouthDescriptor, descriptorDistance, type MouthDescriptor } from './mouth-expression-desc';
import { mouthExtAnatomyChecks, mouthExtGeometryChecks, mouthExtStyleChecks } from './mouth-ext';
import { mouthSculptChecks } from './mouth-sculpt';
import { check, report, type Check, type Report } from './types';

/**
 * VÉRIFICATION DU RENDU D'UNE EXPRESSION DE BOUCHE (docs/MOUTH-ENGINE-VERIFY-3.md) : les trois couches demandées, appliquées à ce que la grammaire PRODUIT.
 *   géométrie : le patch compilé est un `FaceParams` valide, la bouche est finie, bornée, ses dents et sa langue restent dans la cavité ;
 *   anatomie  : la variante fait ce qu'elle annonce SUR LA GÉOMÉTRIE (commissures hautes/basses, ouverture, dents, asymétrie du bon côté, bouche étroite/large) + mâchoire ancrée ;
 *   style     : le balisage rendu respecte le mode graphique, et l'expression est LISIBLE (distincte du neutre ; des dents individuelles, pas une bande blanche).
 * `error` invalide ; `warn` signale un défaut esthétique sans invalider.
 */
const W = 300, H = 380, SKIN = '#c68f6a';
const LIGHT = lightVector({ azimuthDeg: 330, elevationDeg: 55, color: '#ffffff', intensity: 1 });
const RA = resolveAppearance(SKIN, Appearance.parse({}));
const nested = (): FaceParamsInput => { const o: Record<string, unknown> = {}; for (const [p, v] of Object.entries(EXTENDED_MODES)) { const [a, b, c] = p.split('.') as [string, string, string]; o[a] = { ...((o[a] as object) ?? {}), [b]: { ...(((o[a] as Record<string, unknown>)?.[b]) as object ?? {}), [c]: v } }; } return o as FaceParamsInput; };
/** Bouche neutre rendue avec les MÊMES moteurs étendus que l'expression (comparer des bouches de même nature). */
export const NEUTRAL_EXT: FaceParamsInput = nested();

export interface Resolved { readonly p: FaceParams; readonly desc: MouthDescriptor; readonly ctx: Parameters<typeof mouthExtGeometryChecks>[0]; readonly markup: readonly string[] }
/** `render: false` saute le balisage (balayages de milliers de combinaisons : la géométrie seule suffit). */
export function resolveMouth(patch: FaceParamsInput, render = true): Resolved {
  const p = FaceParams.parse({ anatomyEngine: 'structured', ...patch });
  const lm = faceLandmarks(p, W, H), nose = noseGeometry(p, lm), base = mouthGeometry(p, lm), ext = mouthExt(p, lm, base, nose);
  return { p, desc: mouthDescriptor(base, ext), ctx: { p, lm, nose, base, ext }, markup: render ? (({ mouth, defs }) => [...mouth, ...defs])(renderStructure('t', p, lm, nose, SKIN, RA, LIGHT)) : [] };
}


/** Les attendus d'une variante, mesurés sur le descripteur (exporté pour le CONTRÔLE NÉGATIF : une promesse fausse doit échouer). */
export function expectationChecks(ex: Expect, d: MouthDescriptor, side: -1 | 1): Check[] {
  const out: Check[] = [];
  const a = (id: string, cmp: '<=' | '>=', v: number, lim: number, msg: string): void => { out.push(check('anatomy', `expr-${id}`, cmp, v, lim, msg)); };
  if (ex.lift === 'up') a('corners-up', '>=', d.lift, T.up, 'les commissures ne sont pas relevées');
  if (ex.lift === 'down') a('corners-down', '<=', d.lift, T.down, 'les commissures ne sont pas abaissées');
  if (ex.open === 'closed') a('mouth-closed', '<=', d.cavity, T.closed, 'la bouche devrait être fermée (cavité visible)');
  if (ex.open === 'open') a('mouth-open', '>=', d.cavity, T.open, 'la bouche devrait être ouverte (cavité invisible)');
  if (ex.teeth) a('teeth-visible', '>=', d.teeth, T.teeth, 'les dents devraient être visibles');
  if (ex.side) a('asymmetry-on-side', '>=', d.asym * side, T.side, `les commissures ne sont pas décalées du côté demandé (${side > 0 ? 'droite' : 'gauche'} de l'image)`);
  if (ex.tall) a('opening-tall', '>=', d.aspect, T.tall, 'l\'ouverture n\'est pas plus haute que large');
  if (ex.narrow) a('mouth-narrower', '<=', d.width, T.narrow, 'la bouche n\'est pas rétrécie');
  if (ex.wide) a('mouth-wider', '>=', d.width, T.wide, 'la bouche n\'est pas étirée');
  return out;
}

export interface ExpressionReport extends Report { readonly descriptor: MouthDescriptor; readonly key: string | null }

export function verifyMouthExpression(layers: readonly ExpressionLayerInput[], base: FaceParamsInput = {}): ExpressionReport {
  const checks: Check[] = [];
  const patch = mergeDeep(mergeDeep(NEUTRAL_EXT, base), compileMouthExpression(layers, mergeDeep(NEUTRAL_EXT, base)));
  let r: Resolved;
  try { r = resolveMouth(patch); } catch (e) { return { ...report([check('geometry', 'expr-params-valid', '>=', 0, 1, `le patch compilé n'est pas un FaceParams valide : ${(e as Error).message.slice(0, 80)}`)]), descriptor: {} as MouthDescriptor, key: null }; }
  const n = resolveMouth(mergeDeep(NEUTRAL_EXT, base)).desc, d = r.desc;
  const g = (id: string, cmp: '<=' | '>=', v: number, lim: number, msg: string, sev: 'error' | 'warn' = 'error'): void => { checks.push(check('geometry', `expr-${id}`, cmp, v, lim, msg, sev)); };
  const a = (id: string, cmp: '<=' | '>=', v: number, lim: number, msg: string, sev: 'error' | 'warn' = 'error'): void => { checks.push(check('anatomy', `expr-${id}`, cmp, v, lim, msg, sev)); };
  const s = (id: string, cmp: '<=' | '>=', v: number, lim: number, msg: string, sev: 'error' | 'warn' = 'error'): void => { checks.push(check('style', `expr-${id}`, cmp, v, lim, msg, sev)); };

  g('params-valid', '>=', 1, 1, 'le patch compilé est un FaceParams valide');
  g('descriptor-finite', '>=', Object.values(d).every(Number.isFinite) ? 1 : 0, 1, 'le descripteur géométrique contient une valeur non finie');
  g('width-bounded', '>=', Math.min(d.width, 2 - d.width), 0.55, 'la bouche est devenue trop étroite ou trop large (hors 0,55 – 1,45 × le repos)');
  checks.push(...mouthExtGeometryChecks(r.ctx));

  // Un seul calque à pleine intensité : on vérifie la promesse de la variante. Plusieurs calques : seulement les contrôles génériques (leurs promesses se mêlent).
  const one = layers.length === 1 ? layers[0] : undefined;
  const key = one ? `${one.family}.${one.variant ?? ''}` : null;
  const ex = key ? EXPECT[key] : undefined;
  if (ex && (one?.intensity ?? 1) >= 0.8) checks.push(...expectationChecks(ex, d, one?.side ?? 1));
  // Mâchoire ancrée : le sommet de la lèvre supérieure (maxillaire) ne descend ni ne monte de plus de 3 % de H, quelle que soit l'expression.
  const shift = Math.abs(r.ctx.base.cupid.dip.y - resolveMouth(mergeDeep(NEUTRAL_EXT, base)).ctx.base.cupid.dip.y);
  a('upper-lip-anchored', '<=', shift, 0.03 * H, 'la lèvre supérieure s\'est déplacée comme si le maxillaire bougeait', 'warn');
  checks.push(...mouthExtAnatomyChecks(r.ctx));

  const dist = descriptorDistance(d, n);
  const invisible = r.p.mouth.lips.tension > 0.3 || Math.abs(r.p.mouth.lips.roll) > 0.3;
  if (layers.some((l) => (l.intensity ?? 1) >= 0.8 && !(l.family === 'speech' && (l.variant === 'rest')))) s('legible', '>=', invisible ? Math.max(dist, 0.4) : dist, 0.25, 'l\'expression est quasi indiscernable de la bouche neutre', 'warn');
  checks.push(...mouthSculptChecks(r.ctx, r.markup));
  const D = r.ctx.ext.dentition;
  if (D && d.teeth > T.teeth) s('teeth-individual', '>=', D.upper.length + D.lower.length, 4, 'les dents visibles ne sont pas individualisées (bande blanche)', 'warn');
  // « émail clair » n'a de sens que si des dents se voient (bouche fermée : faux positif du contrôle historique).
  checks.push(...mouthExtStyleChecks(r.p, SKIN, r.markup, W / 300).filter((c) => d.teeth > T.teeth || c.id !== 'mouth-ext-enamel-is-light'));
  return { ...report(checks), descriptor: d, key };
}

export { descriptorDistance };
