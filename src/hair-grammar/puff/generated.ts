import { faithfulRepresentation } from '../repr/build';
import { FRONTAL } from '../repr/builtin-refs-front';
import { getRepresentation, registerRepresentation } from '../repr/registry';
import type { HairRepresentation } from '../repr/types';
import { jawBackingOf, puffProfile, sampleSpec } from './puff';
import { twinBackingOf, twinProfile, sampleTwin } from './twin';
import { braidBackingOf, braidProfile, sampleBraid } from '../braid/braid';
import { bunsBackingOf, bunsProfile, sampleBuns } from '../buns/buns';
import { himeBackingOf } from '../hime/outline';
import { himeProfile } from '../hime/profile';
import { sampleHime } from '../hime/spec';
import { buildSleek } from '../sleek/build';
import { sleekBackingOf } from '../sleek/outline';
import { sleekProfileOf } from '../sleek/profile';
import { sampleSleek } from '../sleek/spec';
import { bobToSleek, sampleBob } from '../bob/spec';
import { bobProfileOf, napeBackingOf, napeBandsOf } from '../bob/profile';
import { sampleWavy, wavyToSleek } from '../wavy/spec';
import { sampleSweepHair } from '../sweep/spec';
import { sweepShape } from '../sweep/shape';
import type { FinishInput } from '../sweep/finish';
import { sweepBackingBandsOf, sweepBackingOf, sweepProfileOf, SWEEP_BACK_GRAY, SWEEP_FOLLOW_YAW } from '../sweep/profile';

/**
 * RÉSOLVEUR EXPLICITE des familles génératives. Une représentation générée a l'id `gen:<famille>:<graine>` (`gen:puff:7`, `gen:twin:3`) ; elle n'est JAMAIS enregistrée par effet de bord (même règle que `ensureBuiltinRepresentations`,
 * docs/HAIR-REPR-INIT.md) : l'hôte appelle `ensureGenerated(famille, graine)` — idempotent, déterministe (même graine → mêmes octets), sans jamais remplacer ce que l'hôte a déclaré sous le même id.
 * Provenance `derived` + la note dit l'état de la famille (couronne : 3 références ; touffes jumelles : 1 seule, PROVISOIRE).
 */
/**
 * Tolérance de contour des familles GÉNÉRÉES. Celle des références extraites (FRONTAL : 0,08) protège un calque FIGÉ dessiné pour UN visage ; une famille générée suit au contraire le visage hôte (ouverture = enveloppe basse mesurée, `FACE_LOW`).
 * Mesuré sur 60 visages aléatoires (graines 1-60) : écart de contour de la couronne min −0,009 / médiane 0,045 / max 0,156, 12/60 visages REFUSÉS à 0,08 (tête rendue chauve, sans erreur) ; touffes jumelles −0,099 … 0,043, 2/60 refusés.
 * 0,2 = max mesuré + marge ; les jonctions sont vérifiées sur ces 60 visages (tests/hair-puff-joint.test.ts) — la tolérance n'est donc pas « élargie pour que ça passe » : l'invariant qui la justifie est testé.
 */
export const GEN_CONTOUR_TOL = 0.2;
const GEN_ANCHOR = { ...FRONTAL, contourTolU: GEN_CONTOUR_TOL };
export type GenFamily = 'puff' | 'twin' | 'braid' | 'buns' | 'hime' | 'sleek' | 'bob' | 'wavybob' | 'wavylong' | 'sweep';
export const genId = (family: GenFamily, seed: number): string => `gen:${family}:${seed}`;
const NOTE: Record<GenFamily, string> = { sweep: 'longue nappe balayée à raie latérale (référence 05 : couleurs MESURÉES, formes LUES à l\'œil sur une seule image de trois-quarts ; famille PROVISOIRE, docs/HAIR-PASS48.md)', wavybob: 'carré ondulé à frange rideau (réf. 06 MESURÉE : ourlet, ondulation, contraste racine → pointe ; raie et bord de frange LUS à l\'œil ; nuque INCONNUE ; famille PROVISOIRE, docs/HAIR-PASS33-WAVY.md)', wavylong: 'longs ondulés à frange rideau (réf. 19, 24 : statistiques de contour seulement ; une seule lecture d\'ourlet exploitable ; famille PROVISOIRE, docs/HAIR-PASS33-WAVY.md)', bob: 'carré générée par descripteurs atomiques (référence 06 MESURÉE sur pixels : ourlet, largeur, rugosité, dégradé de matière ; 02, 25, 56 lues à l\'œil ; nuque et arrière INCONNUS ; famille PROVISOIRE, voir docs/HAIR-BOB-FAMILY.md)', sleek: 'longs lisses à mèches fuselées générés (référence 60 : reflet, ombre derrière le reflet, peigne, effilage des mèches MESURÉS sur pixels ; calotte, rideaux, arrière DÉDUITS ; famille PROVISOIRE sur UNE image, voir docs/HAIR-SLEEK-FAMILY.md)', hime: 'frange en paquets et rideaux effilés générés (références 04 et 47 : fentes, reflets, ton MESURÉS sur la frange ; rideaux DÉDUITS, famille PROVISOIRE, voir docs/HAIR-HIME-FAMILY.md)', buns: 'chignons jumeaux générés (références 04, 15, 47 : 3 chignons OBSERVÉS, famille PROVISOIRE, voir docs/HAIR-BUNS-FAMILY.md)', puff: 'couronne bouclée générée (3 références : h14, h08, h16)', twin: 'touffes jumelles générées (1 référence : h43 — famille PROVISOIRE)', braid: 'longue tresse générée (références 09 mesurée sur pixels, 33 et 41 lues à l\'œil : famille PROVISOIRE, voir docs/HAIR-BRAID-FAMILY.md)' };

export function generatedRepresentation(family: GenFamily, seed: number, finish?: FinishInput): HairRepresentation {
  if (!Number.isInteger(seed) || seed < 0) throw new RangeError(`graine invalide : ${seed}`);
  const id = genId(family, seed); const src = family === 'sweep' ? 'sweep/shape.ts' : family === 'braid' ? 'braid/braid.ts' : family === 'buns' ? 'buns/buns.ts' : family === 'hime' ? 'hime/profile.ts' : family === 'sleek' ? 'sleek/profile.ts' : family === 'bob' ? 'bob/spec.ts' : family === 'wavybob' || family === 'wavylong' ? 'wavy/spec.ts' : `puff/${family === 'puff' ? 'puff' : 'twin'}.ts`;
  if (family === 'sweep') { const S = sampleSweepHair(seed); const H = sweepShape(S, finish); return { ...faithfulRepresentation(id, sweepProfileOf(S, H), { kind: 'derived', source: src, note: `${NOTE.sweep}, graine ${seed}` }, GEN_ANCHOR), jawBacking: sweepBackingOf(H), jawBackingGray: SWEEP_BACK_GRAY, jawBackingBands: sweepBackingBandsOf(H), defaultColors: 'lacquer' as const, followYawDeg: SWEEP_FOLLOW_YAW }; }
  if (family === 'puff') { const S = sampleSpec(seed); return { ...faithfulRepresentation(id, puffProfile(S), { kind: 'derived', source: src, note: `${NOTE.puff}, graine ${seed}` }, GEN_ANCHOR), jawBacking: jawBackingOf(S) }; }
  if (family === 'braid') { const S = sampleBraid(seed); return { ...faithfulRepresentation(id, braidProfile(S), { kind: 'derived', source: src, note: `${NOTE.braid}, graine ${seed}` }, GEN_ANCHOR), jawBacking: braidBackingOf(S) }; }
  if (family === 'hime') { const S = sampleHime(seed); return { ...faithfulRepresentation(id, himeProfile(S), { kind: 'derived', source: src, note: `${NOTE.hime}, graine ${seed}` }, GEN_ANCHOR), jawBacking: himeBackingOf(S) }; }
  if (family === 'sleek') { const S = sampleSleek(seed); const B = buildSleek(S); return { ...faithfulRepresentation(id, sleekProfileOf(B), { kind: 'derived', source: src, note: `${NOTE.sleek}, graine ${seed}` }, GEN_ANCHOR), jawBacking: sleekBackingOf(S, B.op) }; }
  if (family === 'wavybob' || family === 'wavylong') { const W = sampleWavy(seed, family === 'wavybob' ? 'bob' : 'long'); const S = wavyToSleek(W); const B = buildSleek(S); const P = bobProfileOf(B); const nb = napeBandsOf(B, P); return { ...faithfulRepresentation(id, P, { kind: 'derived', source: src, note: `${NOTE[family]}, graine ${seed}` }, GEN_ANCHOR), jawBacking: napeBackingOf(B), jawBackingGray: nb.base, jawBackingBands: nb.bands.map((b) => ({ ring: b.ring, gray: b.gray })) }; }
  if (family === 'bob') { const Bs = sampleBob(seed); const S = bobToSleek(Bs); const B = buildSleek(S); return { ...faithfulRepresentation(id, bobProfileOf(B), { kind: 'derived', source: src, note: `${NOTE.bob}, graine ${seed}` }, GEN_ANCHOR), jawBacking: napeBackingOf(B), jawBackingGray: napeBandsOf(B, bobProfileOf(B)).base, jawBackingBands: napeBandsOf(B, bobProfileOf(B)).bands.map((b) => ({ ring: b.ring, gray: b.gray })) }; }
  if (family === 'buns') { const S = sampleBuns(seed); return { ...faithfulRepresentation(id, bunsProfile(S), { kind: 'derived', source: src, note: `${NOTE.buns}, graine ${seed}` }, GEN_ANCHOR), jawBacking: bunsBackingOf(S) }; }
  const S = sampleTwin(seed); return { ...faithfulRepresentation(id, twinProfile(S), { kind: 'derived', source: src, note: `${NOTE.twin}, graine ${seed}` }, GEN_ANCHOR), jawBacking: twinBackingOf(S) };
}
/** Enregistre (si absente) et rend la représentation `gen:<famille>:<graine>`. */
export function ensureGenerated(family: GenFamily, seed: number): HairRepresentation {
  const id = genId(family, seed); const have = getRepresentation(id); if (have) return have;
  const rep = generatedRepresentation(family, seed); registerRepresentation(rep); return rep;
}
