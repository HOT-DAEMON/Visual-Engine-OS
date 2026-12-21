import { writeFileSync } from 'node:fs';
import { EXPRESSION_FAMILIES, compileMouthExpression, mergeDeep, mouthForEmotion, variantsOf, type ExpressionFamily } from '../src/face/mouth/grammar';
import { DELTAS } from '../src/expressions/deltas';
import { mouthGeometry } from '../src/face/mouth';
import { descriptorDistance } from '../src/verify/mouth-expression-desc';
import { NEUTRAL_EXT, resolveMouth, verifyMouthExpression } from '../src/verify/mouth-expression';
import { heatmap, OUT3, save3, type Cell3 } from './lib/mouth-boards-3';
import { ARTICULATIONS, DENTITIONS, EXPRESSIONS, MORPHS, runMatrix } from './lib/mouth-matrix';

/**
 * Artefacts 4 (3e passe du moteur de bouche : grammaire expressive) : `npx tsx scripts/artefacts-mouth-ext-4.ts [grammar heads ramp visemes matrix proof collisions]`
 */
const want = process.argv.slice(2);
const on = (k: string): boolean => !want.length || want.includes(k);
const LIGHT = { azimuthDeg: 330, elevationDeg: 55 };
const expr = (family: ExpressionFamily, variant: string, x: Record<string, unknown> = {}): Record<string, unknown> => compileMouthExpression([{ family, variant, ...x } as never]) as Record<string, unknown>;

if (on('grammar')) {
  const cells: Cell3[] = [];
  for (const f of EXPRESSION_FAMILIES) if (f !== 'speech') for (const v of variantsOf(f)) cells.push({ label: `${f}.${v}`, light: LIGHT, patch: expr(f, v, v === 'smirk' || v === 'sneer' || v === 'smug' ? { side: -1 } : {}) });
  save3('24-grammaire-familles-variantes', 'Grammaire expressive : 11 familles, 44 variantes (gros plan)', cells, 4, 280, 210);
}

if (on('heads')) {
  // Têtes ENTIÈRES : yeux (moteur d'expression existant) et bouche (grammaire) pilotés par la MÊME émotion.
  const kinds = (Object.keys(DELTAS) as (keyof typeof DELTAS)[]).filter((k) => k !== 'neutral' && k !== 'anguished'); // 'anguished' : le générateur historique (mouthFor) ne la connaît pas et plante, voir docs
  const cells: Cell3[] = kinds.map((k, i) => ({ label: `${k} (yeux + bouche)`, seed: 321 + 37 * i, focus: 'face', light: LIGHT, opts: { expression: { kind: k, intensity: 0.85 } } as never, patch: mouthForEmotion(k, 0.9) as Record<string, unknown> }));
  save3('25-tetes-entieres-emotion-unifiee', 'Têtes entières : une émotion pilote les yeux ET la bouche', cells, 4, 300, 380);
}

if (on('ramp')) {
  const rows: [ExpressionFamily, string][] = [['smile', 'wide'], ['anger', 'snarl'], ['surprise', 'gasp'], ['sadness', 'crying'], ['fear', 'scream']];
  const cells: Cell3[] = rows.flatMap(([f, v]) => [0.2, 0.4, 0.6, 0.8, 1].map((k) => ({ label: `${f}.${v} × ${k}`, light: LIGHT, patch: expr(f, v, { intensity: k }) })));
  save3('26-rampes-intensite', 'Rampes d\'intensité de 0,2 à 1 (5 variantes)', cells, 5, 240, 180);
}

if (on('visemes')) {
  const cells: Cell3[] = variantsOf('speech').map((v) => ({ label: `viseme ${v}`, light: LIGHT, patch: expr('speech', v) }));
  save3('27-visemes', 'Parole : 11 visèmes statiques (la temporalité = T7, non faite)', cells, 4, 280, 210);
}

if (on('combos')) {
  const L = (...a: unknown[]): Record<string, unknown> => compileMouthExpression(a as never) as Record<string, unknown>;
  const cells: Cell3[] = [
    { label: 'sourire forcé + douleur 0,6', light: LIGHT, patch: L({ family: 'smile', variant: 'forced' }, { family: 'pain', variant: 'wince', intensity: 0.6 }) },
    { label: 'rire + mépris (côté gauche)', light: LIGHT, patch: L({ family: 'laugh', variant: 'chuckle' }, { family: 'contempt', variant: 'sneer', side: -1 }) },
    { label: 'peur + tremblement', light: LIGHT, patch: L({ family: 'fear', variant: 'tremble', tremor: 1 }) },
    { label: 'colère exagérée ×1', light: LIGHT, patch: L({ family: 'anger', variant: 'snarl', exaggeration: 1 }) },
    { label: 'sourire asymétrique (asym 1, gauche)', light: LIGHT, patch: L({ family: 'smile', variant: 'slight', asymmetry: 1, side: -1 }) },
    { label: 'dégoût + surprise', light: LIGHT, patch: L({ family: 'disgust', variant: 'sneer' }, { family: 'surprise', variant: 'awe', intensity: 0.7 }) },
    { label: 'tristesse + colère (comprimée)', light: LIGHT, patch: L({ family: 'sadness', variant: 'quiver', tremor: 0.8 }, { family: 'anger', variant: 'compressed', intensity: 0.6 }) },
    { label: 'caricature « rubber »', light: LIGHT, patch: L({ family: 'caricature', variant: 'rubber' }) },
  ];
  save3('28-combinaisons-asymetrie-exageration', 'Combinaisons, asymétrie, exagération, tremblement', cells, 4, 280, 210);
}

if (on('matrix')) {
  // Échantillon RENDU de la matrice croisée (lumière et cadrage croisés ici) ; le balayage géométrique complet est dans `matrix-report.json`.
  const LIGHTS: [string, Record<string, number>][] = [['frontale', { azimuthDeg: 0, elevationDeg: 85 }], ['latérale', { azimuthDeg: 90, elevationDeg: 40 }], ['du haut', { azimuthDeg: 0, elevationDeg: 28 }], ['du bas', { azimuthDeg: 180, elevationDeg: 28 }], ['dramatique', { azimuthDeg: 300, elevationDeg: 15 }]];
  const picks: [number, number, number, number, number][] = [];
  let s = 12345; const rnd = (n: number): number => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s % n; };
  for (let i = 0; i < 24; i++) picks.push([rnd(MORPHS.length), rnd(ARTICULATIONS.length), rnd(EXPRESSIONS.length), rnd(DENTITIONS.length), rnd(LIGHTS.length)]);
  const legend: Record<string, string>[] = [];
  const cells: Cell3[] = picks.map(([m, o, e, d, l]) => {
    const [mn, morph] = MORPHS[m] as [string, Record<string, unknown>], [, open] = ARTICULATIONS[o] as [string, number], [en, layer] = EXPRESSIONS[e] as [string, never], fam = DENTITIONS[d];
    const base = mergeDeep(mergeDeep(NEUTRAL_EXT, morph as never), { mouth: { open, dentition: { family: fam } } } as never);
    const id = `X-m${m}-o${o}-e${String(e).padStart(2, '0')}-d${d}`;
    legend.push({ id, morphologie: String(mn), articulation: String(ARTICULATIONS[o]![0]), expression: String(en), dentition: String(fam), lumiere: String(LIGHTS[l]![0]) });
    return { label: `${id.slice(2)} ${en}`, seed: 321 + 11 * m, focus: 'lower', light: LIGHTS[l]?.[1] as never, patch: mergeDeep(base, compileMouthExpression([layer], base)) as Record<string, unknown> } as Cell3 & { _n?: string };
  });
  writeFileSync(`${OUT3}/29-matrice-legende.json`, JSON.stringify(legend, null, 1));
  save3('29-matrice-croisee-echantillon', 'Matrice croisée : 24 cas reproductibles (légende : 29-matrice-legende.json)', cells, 4, 300, 260);
  const { rows, total } = runMatrix();
  writeFileSync(`${OUT3}/matrix-report.json`, JSON.stringify({ dimensions: { morphologies: MORPHS.length, articulations: ARTICULATIONS.length, expressions: EXPRESSIONS.length, dentitions: DENTITIONS.length }, total, problems: rows.length, failures: rows }, null, 1));
  console.log(`matrice : ${total} cas, ${rows.length} avec problème`);
}

if (on('proof')) {
  // Preuve de vérification : chaque cellule montre ce que la vérification MESURE (commissures, milieu de la fente) et son verdict ; une cellule contrôle négatif échoue volontairement.
  const picks: [ExpressionFamily, string, -1 | 1][] = [['smile', 'wide', 1], ['sadness', 'downturned', 1], ['contempt', 'smirk', -1], ['surprise', 'gasp', 1], ['anger', 'clenched', 1], ['disgust', 'sneer', -1], ['defiance', 'pursed', 1], ['laugh', 'roar', 1]];
  const cells: Cell3[] = picks.map(([f, v, side]) => {
    const layer = { family: f, variant: v, side }; const r = verifyMouthExpression([layer as never]); const d = r.descriptor;
    const fails = r.failures.length, warns = r.warnings.length;
    return { label: `${f}.${v} lift ${d.lift.toFixed(2)}${Math.abs(d.asym) > 0.05 ? ` asym ${d.asym.toFixed(2)}` : ''} ${fails ? '✗' : '✓'}${warns ? ` ${warns}w` : ''}`, light: LIGHT, patch: expr(f, v, { side }),
      overlay: (m) => { const g = mouthGeometry(m.params, m.lm); const [lx, ly] = m.px(g.corners.left.x, g.corners.left.y), [rx, ry] = m.px(g.corners.right.x, g.corners.right.y); const mid = g.closure[Math.floor(g.closure.length / 2)]!; const [, my] = m.px(mid.x, mid.y);
        return `<line x1="${lx - 20}" y1="${my}" x2="${rx + 20}" y2="${my}" stroke="#ffd43b" stroke-width="1" stroke-dasharray="4 3"/><circle cx="${lx}" cy="${ly}" r="4" fill="none" stroke="#51cf66" stroke-width="2"/><circle cx="${rx}" cy="${ry}" r="4" fill="none" stroke="#51cf66" stroke-width="2"/>`; } };
  });
  save3('30-preuve-verification', 'Preuve : commissures mesurées (cercles), milieu de fente (pointillé)', cells, 4, 280, 210);
}

if (on('collisions')) {
  const keys: string[] = [], descs: ReturnType<typeof resolveMouth>['desc'][] = [];
  for (const f of EXPRESSION_FAMILIES) for (const v of variantsOf(f)) { keys.push(`${f}.${v}`); descs.push(resolveMouth(mergeDeep(NEUTRAL_EXT, compileMouthExpression([{ family: f, variant: v, side: 1 }], NEUTRAL_EXT)), false).desc); }
  const dist = descs.map((a) => descs.map((b) => descriptorDistance(a, b)));
  const THR = 0.35, pairs: { a: string; b: string; d: number }[] = [];
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) if ((dist[i]?.[j] ?? 9) < THR) pairs.push({ a: keys[i]!, b: keys[j]!, d: Math.round((dist[i]![j] as number) * 100) / 100 });
  heatmap('31-collisions-expressions', `Distinguabilité de ${keys.length} variantes (descripteur géométrique)`, keys, dist, THR);
  writeFileSync(`${OUT3}/collisions.json`, JSON.stringify({ threshold: THR, variants: keys.length, confusablePairs: pairs }, null, 1));
  console.log(`collisions : ${pairs.length} paires < ${THR}`);
}
