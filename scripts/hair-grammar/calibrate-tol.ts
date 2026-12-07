import { ensureBuiltinRepresentations } from '../../src/hair-grammar/repr/init';
import { getRepresentation } from '../../src/hair-grammar/repr/registry';
import { faithfulRepresentation } from '../../src/hair-grammar/repr/build';
import { FRONTAL } from '../../src/hair-grammar/repr/builtin-refs-front';
import { structureOf } from '../../src/hair-grammar/structure/build';
import { AXES, describeLocks, describeProfile } from '../../src/hair-grammar/descriptors/index';
import { puffProfile, sampleSpec } from '../../src/hair-grammar/puff/puff';
import * as G from '../../src/hair-grammar/index';

/**
 * Calibration des `tol` (descriptors/axes.ts) : pour chaque axe, écart-type entre 40 graines de la même famille (puff, nature gen-stroke) et entre 12 graines d'un profil de lames (BOB, nature lock).
 * Sortie : table markdown (docs/HAIR-DESCRIPTORS.md). Rappel : `tol` est une demi-largeur minimale de plage, pas un écart-type : on veut tol ≥ ~ 1,5 σ-graine OU un plancher de mesure.
 * Usage : npx tsx scripts/hair-grammar/calibrate-tol.ts > /tmp/tol.md
 */
ensureBuiltinRepresentations(); void getRepresentation;
const sd = (xs: number[]): number => { if (xs.length < 2) return NaN; const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1)); };
const puff = Array.from({ length: 40 }, (_, i) => { const P = puffProfile(sampleSpec(i + 1)); return describeProfile('p' + i, P, structureOf(faithfulRepresentation('p' + i, P, { kind: 'derived', source: 'puff' }, FRONTAL))!, {}, 'gen-stroke'); });
const bob = Array.from({ length: 12 }, (_, i) => describeLocks('b' + i, G.generate(G.BOB, i + 1)));
console.log('| axe | tol | σ puff (40 graines) | σ BOB (12 graines) | tol / σ puff | lecture |\n|---|---|---|---|---|---|');
for (const a of AXES) {
  const v = (ds: typeof puff): number[] => ds.map((d) => d.axes[a.id]).filter((p) => p.state !== 'unknown').map((p) => (p as { value: number }).value);
  const sp = sd(v(puff)); const sb = sd(v(bob)); const ratio = sp > 0 ? a.tol / sp : NaN;
  console.log(`| ${a.id} | ${a.tol} | ${Number.isFinite(sp) ? sp.toFixed(3) : 'n/a'} | ${Number.isFinite(sb) ? sb.toFixed(3) : 'n/a'} | ${Number.isFinite(ratio) ? ratio.toFixed(2) : 'n/a'} | ${!Number.isFinite(ratio) ? 'pas de donnée' : ratio >= 1.5 ? 'ok' : ratio >= 0.5 ? 'serrée' : 'trop serrée'} |`);
}
