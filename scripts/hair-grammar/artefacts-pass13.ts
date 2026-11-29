import { analyzeComposition } from '../../src/hair-grammar/compose';
import { generate, type HairProfile } from '../../src/hair-grammar/grammar';
import { lateralCoverage } from '../../src/hair-grammar/lateral';
import { paintLock } from '../../src/hair-grammar/paint';
import { BOB } from '../../src/hair-grammar/profiles/bob';
import { PIXIE_CROP } from '../../src/hair-grammar/profiles/pixie-crop';
import { LOB_WISPY } from '../../src/hair-grammar/profiles/lob';
import { DOUBLE_BUNS, TOP_BUN } from '../../src/hair-grammar/profiles/buns';
import { TWIN_BRAIDS } from '../../src/hair-grammar/profiles/braids';
import { PONYTAIL } from '../../src/hair-grammar/profiles/ponytail';
import { H, appearance, head, repaired, scene } from './lib-cuts';
import { png, save, sheetSvg, viewAt, type Panel } from './engine-kit';

/**
 * Artefacts de la passe 13 : preuves visuelles (tête entière à chaque fois) du carré recalé sur la réf. 06, du pixie fidèle à la réf. 32 (front dégagé), du lob à frange rideau (réf. 28),
 * de la couverture latérale / arrière avant-après, et du verdict G/A/S + couverture latérale (`VERIFY=1`, long : tourner en tâche de fond).
 * Usage : `npx tsx scripts/hair-grammar/artefacts-pass13.ts` → `artefacts/hair-engine-pass13/`.
 */
const OUT = 'artefacts/hair-engine-pass13';
const NEW: readonly [string, HairProfile][] = [['bob', BOB], ['pixie_crop', PIXIE_CROP], ['lob_wispy', LOB_WISPY]];
const COLORS: readonly [string, string][] = [['brun', '#6b4a30'], ['noir', '#1c1a24'], ['blond', '#d9b36a']];
const cell = (P: HairProfile, name: string, yaw: number, seed: number, hex: string, label: string, fix = true): Panel => {
  const s = scene(P, yaw, seed, fix); return { content: head(s.locks, s.v, appearance(hex, true), `${name}${yaw}s${seed}${fix ? 'r' : 'x'}${hex.slice(1)}`), label };
};
const sheet = (file: string, panels: Panel[], cols: number, title: string): void => save(`${OUT}/${file}`, png(sheetSvg(panels, cols, title, 3)));

if (!process.env.ONLY_VERIFY) {
  // 01..03 — une coupe : 3 couleurs × 3 graines, de face.
  NEW.forEach(([n, P], i) => sheet(`0${i + 1}-${n}-toute-la-tete-3-couleurs-3-graines.png`, COLORS.flatMap(([cn, hex]) => [1, 2, 3].map((seed) => cell(P, n, 0, seed, hex, `${n} · ${cn} · graine ${seed}`))), 3, `${n} — tête entière, 3 couleurs × 3 graines`));
  // 04 — rotation −90° → +90° (graine 1) : le dessus, le côté et l'arrière se jugent de profil.
  NEW.forEach(([n, P], i) => sheet(`04${'abc'[i]}-rotation-${n}.png`, [-90, -60, -30, 0, 30, 60, 90].map((yaw) => cell(P, n, yaw, 1, '#1c1a24', `${n} · lacet ${yaw}°`)), 4, `${n} — rotation du lacet −90° → +90° (graine 1)`));
  // 05 — pièces isolées pour la comparaison avec les références (le panneau est composé avec la référence et sa surcouche par `compose-pass13.py`).
  for (const [n, P, yaw] of [['bob', BOB, 0], ['pixie_crop', PIXIE_CROP, 0], ['lob_wispy', LOB_WISPY, 0]] as const) save(`${OUT}/mesures/${n}-s1-y${yaw}.png`, png(sheetSvg([cell(P, n, yaw, 1, '#1c1a24', `${n} · graine 1 · lacet ${yaw}°`)], 1, undefined, 4)));
  // 06 — couverture latérale AVANT / APRÈS les nappes `sideCover` (chignons, tresses, lob) à ±90° : la peau du crâne se voit avant, plus après.
  const noSide = (P: HairProfile): HairProfile => ({ ...P, families: P.families.filter((f) => f.group !== 'side') });
  const LAT = [['double_buns', DOUBLE_BUNS], ['twin_braids', TWIN_BRAIDS], ['lob_wispy', LOB_WISPY]] as const;
  sheet('06-couverture-laterale-avant-apres.png', LAT.flatMap(([n, P]) => [90, -90].flatMap((yaw) => [false, true].map((after) => cell(after ? P : noSide(P), n, yaw, 1, '#1c1a24', `${n} · ${yaw}° · ${after ? 'après' : 'avant'} (sideCover)`)))), 4, 'couverture latérale du crâne : avant / après `sideCover` (graine 1)');
  const lat: Record<string, unknown>[] = [];
  for (const [n, P] of LAT) for (const yaw of [0, 60, -60, 90, -90]) for (const after of [false, true]) {
    const Q = after ? P : noSide(P); const v = viewAt(yaw); const r = repaired(Q, 1, v, 4); const painted = r.specs.map((L) => paintLock(H, L, v));
    const c = analyzeComposition(H, r.specs, v, painted); const l = lateralCoverage(H, v, painted, c.grid.nx > 0 ? { w: c.grid.nx * 3, h: c.grid.ny * 3 } : { w: 156, h: 150 });
    lat.push({ cut: n, yaw, sideCover: after, coverage: +l.ratio.toFixed(3), bareSamples: l.bare, samples: l.samples });
  }
  save(`${OUT}/06-couverture-laterale.json`, JSON.stringify(lat, null, 1));
}

// 07 — vérification G/A/S + couverture latérale (≥ 0,9) : 3 coupes nouvelles + 4 coupes à attache × lacets (0, ±30, ±60, 90) × 4 graines, APRÈS réparation (long).
if (process.env.VERIFY) {
  const rows: Record<string, unknown>[] = [];
  for (const [n, P] of [...NEW, ['double_buns', DOUBLE_BUNS], ['top_bun', TOP_BUN], ['ponytail', PONYTAIL], ['twin_braids', TWIN_BRAIDS]] as const) for (const yaw of [0, 30, -30, 60, -60, 90]) for (let seed = 1; seed <= 4; seed++) {
    const v = viewAt(yaw); const r = repaired(P, seed, v, 24, { lateral: 0.9 });
    rows.push({ cut: n, yaw, seed, ok: r.verdict.ok, defects: r.verdict.defects.map((d) => d.code), failed: r.verdict.reports.flatMap((q) => q.checks.filter((c) => !c.ok).map((c) => `${q.layer}:${c.name} (${c.value.toFixed(2)})`)) });
    console.log(n, yaw, seed, r.verdict.ok);
  }
  const byCut: Record<string, string> = {}; for (const [n] of [...NEW, ['double_buns'], ['top_bun'], ['ponytail'], ['twin_braids']]) byCut[n as string] = `${rows.filter((r) => r.cut === n && r.ok).length}/${rows.filter((r) => r.cut === n).length}`;
  save(`${OUT}/07-verification-geometrie-anatomie-style.json`, JSON.stringify({ n: rows.length, ok: rows.filter((r) => r.ok).length, byCut, rows }, null, 1));
  console.log(byCut);
}
