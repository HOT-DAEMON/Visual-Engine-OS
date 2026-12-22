import { EyeSpec } from '../schema';
import { verifyEye } from '../verify/eye';
import type { EyeInput } from './random-eye-helpers';

/**
 * Élagage du détail palpébral PAR LA VÉRIFICATION (passe 30) : on tire, on vérifie, et toute feuille que `verifyEye` déclare ORPHELINE (invisible à cette taille, inerte dans ce fini, sans cible) est remise à sa valeur
 * historique. Les seuils vivent à UN seul endroit (les règles de `src/verify`) : le générateur n'en recopie aucun, et une règle qui évolue change l'élagage sans toucher au générateur.
 * `PRUNE` : identifiant de règle → remises à zéro (chemin pointé → valeur historique). Une règle absente d'ici n'élague rien.
 */
type Obj = Record<string, unknown>;
export const PRUNE: Readonly<Record<string, readonly (readonly [string, unknown])[]>> = {
  'compression-separated': [['lids.compression', null]], 'compression-lower-has-lid': [['lids.compression', null]], 'compression-upper-has-crease': [['lids.compression', null]], 'compression-follow-has-squeeze': [['lids.compression', null]],
  'tension-upper-visible': [['lids.tension.upper', 0]], 'tension-upper-has-target': [['lids.tension.upper', 0]], 'tension-lower-visible': [['lids.tension.lower', 0]], 'tension-lower-has-lid': [['lids.tension.lower', 0]],
  'upper-edge-halo-visible': [['lids.edge.upperSharpness', 1]], 'upper-edge-flat-inert': [['lids.edge.upperSharpness', 1]], 'lower-profile-visible': [['lids.edge.lowerProfile', 0]], 'lower-contrast-flat-inert': [['lids.edge.lowerContrast', 0.55]], 'upper-taper-visible': [['lids.edge.upperTaper', 0]], 'inner-clear-visible': [['lids.edge.innerClear', 0]], 'inner-clear-has-target': [['lids.edge.innerClear', 0]], 'tarsal-peak-visible': [['lids.edge.tarsalPeak', 0]], 'upper-edge-not-thinner-than-lower-at-canthus': [['lids.edge.upperTaper', 0]],
  'outer-tension-visible': [['canthi.outer.tension', 0]], 'outer-tension-human-range': [['canthi.outer.tension', 0]], 'outer-corner-visible': [['canthi.outer.visibility', 0]], 'outer-corner-flat-inert': [['canthi.outer.visibility', 0]],
  'inner-lake-visible': [['canthi.inner.depth', 0]], 'inner-lake-flat-inert': [['canthi.inner.depth', 0]], 'inner-visibility-has-target': [['canthi.inner.visibility', null]], 'inner-visibility-visible': [['canthi.inner.visibility', null]],
  // passe 50 : parure des paupières posée par les familles d'enveloppe (eye-envelope-families50.ts) : une feuille orpheline est remise à sa valeur historique
  'lid-margin-visible': [['lids.margin', null]], 'shadow-dots-visible': [['lids.shadow.dots', 0]], 'shadow-contrasts-skin': [['lids.shadow.opacity', 0]], 'crease-echo-above': [['lids.crease.echo', 0]],
  'margin-visible': [['periocular.orbit.margin', 0]], 'margin-readable-size': [['periocular.orbit.margin', 0]], 'margin-flat-inert': [['periocular.orbit.margin', 0]],
  // passe 45 : feuilles de `microdetail` posées par `eye-feature-variation.ts` (une règle en échec, d'erreur ou d'avertissement, remet la feuille à sa valeur historique)
  'canthus-lines-visible': [['microdetail.canthusLines', null]], 'skin-line-parallel-to-lid': [['microdetail.skinRelief.lines', 0]], 'skin-pore-visible': [['microdetail.skinRelief.pores', 0]], 'tear-ridge-inside-opening': [['microdetail.tearFilm.ridge', 0]],
  'sclera-grain-visible': [['microdetail.scleraTexture.grain', 0]], 'sclera-mottling-visible': [['microdetail.scleraTexture.mottling', 0]], 'lid-contact-upper-visible': [['microdetail.lidContact.depth', 0]], 'lid-contact-lower-visible': [['microdetail.lidContact.lower', 0]], 'gloss-arc-visible-px': [['microdetail.surface.gloss', 0]], 'gloss-arc-visible': [['microdetail.surface.gloss', 0]],
  'canthus-lines-outside-opening': [['microdetail.canthusLines.inner', 0], ['microdetail.canthusLines', null]], 'canthus-side': [['microdetail.canthusLines.inner', 0], ['microdetail.canthusLines', null]], /* passe 46 : en ÉCHELLE (STAGED) — l'arc interne est le fautif (mesuré), l'éventail externe est gardé */ 'edge-deviation-bounded': [['microdetail.edge', null]], 'lower-crease-between-canthi': [['microdetail.edge', null]],   // l'irrégularité du bord libre élargit la boîte de l'ouverture : le pli inférieur déborde alors des canthi 'sclera-stays-white': [['microdetail.scleraTexture.grain', 0]],
  'lashes-point-away-from-eye': [['lashes.lower.arch.peak', 0.72], ['lashes.lower.arch.width', 0.32], ['lashes.lower.arch.strength', 0.6]],   // retour à l'arc par défaut du schéma
  // passe 46 : leviers d'apparence posés par le mode 'rich' (valeur neutre = celle du schéma : 0,5 pour les reflets, 0 pour l'ombre et la bande)
  'cast-shadow-visible': [['appearance.shading.castShadow', 0]], 'band-visible': [['appearance.shading.highlightBand', 0]], 'band-clear-of-pupil': [['appearance.shading.highlightBand', 0]],
  'reflection-visible': [['appearance.reflection.intensity', 0.5], ['appearance.reflection.size', 0.5]], 'reflection-scale-bounded': [['appearance.reflection.size', 0.5]],
  'pupil-follow-shift-visible': [['iris.pupilFollow', 0]],   // la réponse lumineuse déplace trop peu les anneaux à cette taille : le suivi est retiré, la réponse pupillaire reste
  // passe 49 : atomes de la photo 3 invisibles à cette taille (trame trop fine, rayons / croissant sub-pixel, emblème sans contraste) : l'atome est retiré, l'iris de la famille reste
  'halftone-dot-px': [['iris.detail.halftone', undefined]], 'halftone-dots': [['iris.detail.halftone', undefined]], 'emblem-ray-px': [['iris.detail.emblem.rays', 0]], 'emblem-moon-px': [['iris.detail.emblem.moon', 0]], 'emblem-has-content': [['iris.detail.emblem', undefined]], 'emblem-contrast': [['iris.detail.emblem', undefined]],
  'epicanthus-curvature-visible': [['epicanthicFold.curvature', 0.5]], 'epicanthus-curvature-has-fold': [['epicanthicFold.curvature', 0.5]],
};
/** Règles à remise à zéro EN ÉCHELLE (passe 46) : un seul échelon (le premier pas encore atteint) par tour, du moins au plus destructeur. */
export const STAGED: ReadonlySet<string> = new Set(['canthus-lines-outside-opening', 'canthus-side']);
const setPath = (o: Obj, path: string, v: unknown): Obj => { const [k, ...rest] = path.split('.'); const cur = (o[k!] && typeof o[k!] === 'object' ? o[k!] : {}) as Obj; return { ...o, [k!]: rest.length ? setPath(cur, rest.join('.'), v) : v }; };
const getPath = (o: Obj, path: string): unknown => path.split('.').reduce<unknown>((a, k) => (a && typeof a === 'object' ? (a as Obj)[k] : undefined), o);

/** `probe` : champs posés sur la SEULE sonde de vérification (la `transform` de l'ajustement au visage : la visibilité dépend de la taille réelle de l'œil) ; absents de l'œil rendu. Au plus 3 tours (une remise à zéro peut en révéler une autre : `edge` sans `tension`…). Retourne l'œil élagué et les règles qui ont agi (pour les tests et les artefacts). */
export function pruneLidDetail(eye: EyeInput, probe: Obj = {}): { readonly eye: EyeInput; readonly pruned: string[] } {
  let cur = eye as unknown as Obj; const pruned: string[] = [];
  for (let pass = 0; pass < 6; pass++) {   // passe 46 : 6 tours (l’échelle des ridules en ajoute jusqu’à 2 ; chaque tour sans changement s’arrête)
    const spec = EyeSpec.safeParse({ ...cur, ...probe, id: 'prune-probe' }); if (!spec.success) break;
    const rep = verifyEye(spec.data); const hits = [...rep.failures, ...rep.warnings].filter((c) => PRUNE[c.id]); let changed = false; let stagedDone = false;   // passe 46 : UN seul échelon STAGED par tour, toutes règles confondues (deux règles du même défaut ne descendent pas deux marches)   // passe 45 : les erreurs aussi (tear-ridge-inside-opening)
    for (const c of hits) for (const [path, v] of (STAGED.has(c.id) ? (stagedDone ? [] : PRUNE[c.id]!.find(([p2, v2]) => JSON.stringify(getPath(cur, p2)) !== JSON.stringify(v2)) ? [PRUNE[c.id]!.find(([p2, v2]) => JSON.stringify(getPath(cur, p2)) !== JSON.stringify(v2))!] : []) : PRUNE[c.id]!)) if (!(path.startsWith('microdetail.') && cur.microdetail == null) && JSON.stringify(getPath(cur, path)) !== JSON.stringify(v)) { cur = setPath(cur, path, v); changed = true; if (STAGED.has(c.id)) stagedDone = true; if (!pruned.includes(c.id)) pruned.push(c.id); }   // jamais de `microdetail` partiel sur un œil qui n'en porte pas (garde `cur.microdetail == null`)
    if (!changed) break;
  }
  return { eye: cur as unknown as EyeInput, pruned };
}
