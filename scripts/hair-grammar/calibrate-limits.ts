import { readFileSync } from 'node:fs';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';
import { verifyRibbonAnatomy, verifyRibbonStyle } from '../../src/hair-grammar/ribbon-verify';
import { verifyIso } from '../../src/hair-grammar/iso-verify';
const sizes: Record<string, [number, number]> = { messy_fringe: [152, 195], wavy_swept: [142, 195], undercut_pompadour: [144, 195], curled_updo: [150, 195], tousled_top_knot: [152, 179], layered_dark_fringe: [142, 179], cornrow_long_side: [150, 179] };
const r2 = (v: number, up: boolean): number => (up ? Math.ceil(v * 100) / 100 : Math.floor(v * 100) / 100);
for (const [n, [w, h]] of Object.entries(sizes)) {
  const P = JSON.parse(readFileSync(`src/hair-grammar/profiles/${n}.ribbons.json`, 'utf8')) as RibbonProfile;
  const a = verifyRibbonAnatomy(P).checks.map((c) => c.value); const s = verifyRibbonStyle(P).checks.map((c) => c.value); const ink = verifyIso(P, { w, h }).measures['part_encre'] as number;
  const m = 0.03; const rg = (v: number): string => `[${r2(v - m, false)}, ${r2(v + m, true)}]`;
  console.log(n, JSON.stringify({ limits: { crown: rg(a[0] as number), overhang: rg(a[1] as number), width: rg(a[2] as number), fringe: rg(a[3] as number), side: rg(a[4] as number) }, style: { median: [r2((s[0] as number) - 0.3, false), r2((s[0] as number) + 0.3, true)], maxThin: [2, 5.1], ratio: [r2((s[2] as number) * 0.8, false), r2((s[2] as number) * 1.2, true)] }, ink: [r2(ink - 0.03, false), r2(ink + 0.03, true)] }));
}
