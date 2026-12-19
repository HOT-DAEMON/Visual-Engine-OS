/** Passe 46 — MARGE de chaque feuille variée par `eye-feature-variation.ts` : pour chaque valeur d'un balayage, combien d'yeux gagnent une règle de `verifyEye` (erreur OU avertissement) qu'ils n'avaient pas à la valeur de base ?
 * La plage élargie d'une feuille = la plus grande valeur dont la part d'yeux fautifs reste ≤ 3 % (les seuils vivent dans `src/verify`, rien n'est recopié ici). Usage : `npx tsx scripts/eye-headroom46.ts [N=12] [sortie.json]`. */
import { writeFileSync } from 'node:fs';
import { generateRandomFace } from '../src';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { featureVariationPatch } from '../src/generation/eye-feature-variation';

type Obj = Record<string, any>;
const N = Number(process.argv[2] ?? 12); const OUT = process.argv[3] ?? 'artefacts/eyes-pass46/headroom.json';
const setPath = (o: Obj, path: string, v: unknown): Obj => { const [k, ...rest] = path.split('.'); const cur = o[k!] && typeof o[k!] === 'object' ? o[k!] : {}; return { ...o, [k!]: rest.length ? setPath(cur, rest.join('.'), v) : v }; };
const ids = (e: Obj, transform: unknown): Set<string> => { const s = EyeSpec.safeParse({ ...e, transform, id: 'h' }); if (!s.success) return new Set(['SCHEMA']); const r = verifyEye(s.data); return new Set([...r.failures, ...r.warnings].map((c) => c.id).filter((i) => !SELF.has(i))); };
/** Règles de COHÉRENCE ENTRE FEUILLES du générateur (leurs seuils dérivent des plages elles-mêmes : les élargir change la règle, pas l'œil) : exclues de la marge, réétudiées en § 4 du doc. */
var SELF = new Set(['feature-wear-coherent', 'moist-coherent']);
// [feuille, valeurs balayées] — les valeurs de base de la passe 45 vont jusqu'au milieu / haut des plages (voir WEAR_RANGES) ; le balayage va jusqu'au maximum du schéma.
const lin = (a: number, b: number, n = 9): number[] => Array.from({ length: n }, (_, i) => Math.round((a + ((b - a) * i) / (n - 1)) * 1000) / 1000);
const LEAVES: [string, number[]][] = [
  ['microdetail.vessels.density', lin(0.1, 1)], ['microdetail.vessels.visibility', lin(0.3, 1)], ['microdetail.vessels.thickness', lin(0.25, 1)],
  ['microdetail.chroma.warm', lin(0.15, 1)], ['microdetail.chroma.cool', lin(0.15, 1)], ['microdetail.occlusion', lin(0.3, 1)],
  ['microdetail.tearFilm.wetness', lin(0.3, 1)], ['microdetail.tearFilm.meniscus', lin(0.3, 1)], ['microdetail.tearFilm.ridge', lin(0.15, 1)],
  ['microdetail.edge.irregularity', lin(0.15, 1)], ['microdetail.edge.grain', lin(0.3, 1)],
  ['microdetail.canthusLines.outer', lin(0.15, 1)], ['microdetail.canthusLines.inner', lin(0.2, 1)], ['microdetail.canthusLines.spread', lin(0.3, 1)],
  ['microdetail.lidContact.depth', lin(0.3, 1)], ['microdetail.lidContact.lower', lin(0.15, 1)], ['microdetail.lidContact.softness', lin(0.3, 1)],
  ['microdetail.surface.gloss', lin(0.4, 1)], ['microdetail.surface.wear', lin(0, 1)],
  ['microdetail.skinRelief.pores', lin(0.25, 1)], ['microdetail.skinRelief.lines', lin(0.15, 1)], ['microdetail.skinRelief.bump', lin(0.3, 1)],
  ['microdetail.scleraTexture.grain', lin(0.2, 1)], ['microdetail.scleraTexture.mottling', lin(0.15, 1)],
  ['lids.waterline', lin(0.28, 1)], ['canthi.inner.relief', lin(0.15, 1)],
  ['pupil.deform.irregularity', lin(0.05, 0.6)], ['pupil.edge.softness', lin(0.12, 0.8)],
];
const rows: Record<string, { v: number; bad: number; of: number; rules: Record<string, number> }[]> = {};
let used = 0;
for (let s = 1; s <= N; s++) {
  const f: any = generateRandomFace(s, { id: 'f', transform: { x: 400, y: 420, scale: Number(process.env.SCALE ?? 5) }, eyeSource: 'extended4', eyeFinish: 'shaded', eyeLidDetail: 'auto' } as never);
  const o = f.objects.find((x: any) => x.kind === 'eye'); const tr = o.transform; const SC = Number(process.env.SCALE ?? 5); const px = o.shape.width * f.fits.left.scale * SC;
  const base: Obj = { ...o, ...featureVariationPatch(s, 'shaded', o, px, undefined, { wear: 0.5, moist: 0.5 }) };
  if (!base.microdetail) continue; used++;
  const baseIds = ids(base, tr);
  for (const [leaf, vals] of LEAVES) {
    const cur = leaf.split('.').reduce((a: any, k) => (a ? a[k] : undefined), base);
    if (cur === undefined || cur === null) continue;   // feuille absente de l'œil (LOD, retirée) : pas de mesure
    for (const v of vals) {
      const e = setPath(base, leaf, v); const now = ids(e, tr); const fresh = [...now].filter((r) => !baseIds.has(r));
      const row = ((rows[leaf] ??= []).find((r) => r.v === v) ?? (rows[leaf]!.push({ v, bad: 0, of: 0, rules: {} }), rows[leaf]!.at(-1)!));
      row.of++; if (fresh.length) { row.bad++; for (const r of fresh) row.rules[r] = (row.rules[r] ?? 0) + 1; }
    }
  }
}
const summary = Object.entries(rows).map(([leaf, r]) => { const sorted = [...r].sort((a, b) => a.v - b.v); let ok = sorted[0]!.v; for (const x of sorted) { if (x.bad / x.of <= 0.03) ok = x.v; else break; } return { leaf, headroom: ok, series: sorted.map((x) => ({ v: x.v, bad: x.bad, of: x.of, rules: x.rules })) }; });
writeFileSync(OUT, JSON.stringify({ eyes: used, summary }, null, 1));
for (const s of summary) console.log(s.leaf.padEnd(36), 'marge', s.headroom, '| première faute:', JSON.stringify(s.series.find((x) => x.bad)?.rules ?? {}));
