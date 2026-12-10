import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace, type SceneInput } from '../src';

/**
 * `hair.highlight` n'est PAS un paramètre orphelin (doute de la passe 36, fondé à tort sur la TAILLE du SVG : le paramètre change des couleurs de longueur fixe). Mesuré sur les graines 1 à 14 : 12 rendus différents, 2 identiques.
 * Garde-fou : il doit continuer à changer le rendu (comparaison de l'empreinte du SVG, pas de sa longueur).
 */
const sha = (s: string): string => createHash('sha1').update(s).digest('hex');
const svgOf = (seed: number, highlight: number): string => { const f = generateRandomFace(seed, { hair: { highlight } as never }); const r = compileScene({ width: 500, height: 600, background: '#333333', objects: f.objects } as SceneInput); if (!r.ok) throw new Error(r.issues.join()); return r.svg; };
describe('hair.highlight est consommé', () => {
  it('highlight 0 et 1 donnent des SVG différents (graines 1 et 2)', () => {
    for (const seed of [1, 2]) expect(sha(svgOf(seed, 0))).not.toBe(sha(svgOf(seed, 1)));
  }, 120_000);
});
