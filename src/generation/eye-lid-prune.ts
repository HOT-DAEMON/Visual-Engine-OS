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
  'upper-edge-halo-visible': [['lids.edge.upperSharpness', 1]], 'upper-edge-flat-inert': [['lids.edge.upperSharpness', 1]], 'lower-profile-visible': [['lids.edge.lowerProfile', 0]], 'lower-contrast-flat-inert': [['lids.edge.lowerContrast', 0.55]], 'upper-taper-visible': [['lids.edge.upperTaper', 0]], 'upper-edge-not-thinner-than-lower-at-canthus': [['lids.edge.upperTaper', 0]],
  'outer-tension-visible': [['canthi.outer.tension', 0]], 'outer-tension-human-range': [['canthi.outer.tension', 0]], 'outer-corner-visible': [['canthi.outer.visibility', 0]], 'outer-corner-flat-inert': [['canthi.outer.visibility', 0]],
  'inner-lake-visible': [['canthi.inner.depth', 0]], 'inner-lake-flat-inert': [['canthi.inner.depth', 0]], 'inner-visibility-has-target': [['canthi.inner.visibility', null]], 'inner-visibility-visible': [['canthi.inner.visibility', null]],
  'margin-visible': [['periocular.orbit.margin', 0]], 'margin-readable-size': [['periocular.orbit.margin', 0]], 'margin-flat-inert': [['periocular.orbit.margin', 0]],
  'epicanthus-curvature-visible': [['epicanthicFold.curvature', 0.5]], 'epicanthus-curvature-has-fold': [['epicanthicFold.curvature', 0.5]],
};
const setPath = (o: Obj, path: string, v: unknown): Obj => { const [k, ...rest] = path.split('.'); const cur = (o[k!] && typeof o[k!] === 'object' ? o[k!] : {}) as Obj; return { ...o, [k!]: rest.length ? setPath(cur, rest.join('.'), v) : v }; };
const getPath = (o: Obj, path: string): unknown => path.split('.').reduce<unknown>((a, k) => (a && typeof a === 'object' ? (a as Obj)[k] : undefined), o);

/** `probe` : champs posés sur la SEULE sonde de vérification (la `transform` de l'ajustement au visage : la visibilité dépend de la taille réelle de l'œil) ; absents de l'œil rendu. Au plus 3 tours (une remise à zéro peut en révéler une autre : `edge` sans `tension`…). Retourne l'œil élagué et les règles qui ont agi (pour les tests et les artefacts). */
export function pruneLidDetail(eye: EyeInput, probe: Obj = {}): { readonly eye: EyeInput; readonly pruned: string[] } {
  let cur = eye as unknown as Obj; const pruned: string[] = [];
  for (let pass = 0; pass < 3; pass++) {
    const spec = EyeSpec.safeParse({ ...cur, ...probe, id: 'prune-probe' }); if (!spec.success) break;
    const hits = verifyEye(spec.data).warnings.filter((c) => PRUNE[c.id]); let changed = false;
    for (const c of hits) for (const [path, v] of PRUNE[c.id]!) if (JSON.stringify(getPath(cur, path)) !== JSON.stringify(v)) { cur = setPath(cur, path, v); changed = true; if (!pruned.includes(c.id)) pruned.push(c.id); }
    if (!changed) break;
  }
  return { eye: cur as unknown as EyeInput, pruned };
}
