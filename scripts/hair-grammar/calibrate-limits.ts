import { readFileSync, writeFileSync } from 'node:fs';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';
import { verifyRibbonAnatomy, verifyRibbonStyle } from '../../src/hair-grammar/ribbon-verify';
import { verifyIso } from '../../src/hair-grammar/iso-verify';

/**
 * Calibre les bornes de vérification des cellules 05-12 sur LEUR PROPRE extraction : anatomie ± 0,03 H, épaisseur médiane ± 0,3 px, rapport ± 20 %, part d'encre ± 0,03.
 * Ce sont des garde-fous contre une dérive de l'extracteur ou du profil, PAS une preuve de ressemblance (la valeur centrale est la mesure elle-même).
 * Écrit `scripts/hair-grammar/cells/limits.json`, lu par `make-cell-cfg.py` : extraire → calibrer → regénérer les configs → ré-extraire. Usage : `npx tsx scripts/hair-grammar/calibrate-limits.ts`.
 */
/** `fringeEngine` (optionnel) : mesure de la frange sur la TÊTE DU MOTEUR (4 graines de `tests/hair-refs-front.test.ts`), quand la pointe du nez de la référence (stylisée) est bien plus bas que celle du moteur : la frange est comptée à partir de la pointe du nez (`ribbon-verify.ts`), donc la même frange se mesure plus haut sur la tête du moteur. La borne est alors l'union de la mesure sur la référence et de celle sur le moteur — jamais élargie à l'aveugle. */
const CELLS: Record<string, { id: string; cell: [number, number]; fringeEngine?: [number, number] }> = {
  messy_fringe: { id: '05-messy_fringe', cell: [152, 195] }, wavy_swept: { id: '06-wavy_swept', cell: [142, 195] }, undercut_pompadour: { id: '07-undercut_pompadour', cell: [144, 195] },
  curled_updo: { id: '08-curled_updo', cell: [150, 195] }, tousled_top_knot: { id: '09-tousled_top_knot', cell: [152, 179] }, layered_dark_fringe: { id: '10-layered_dark_fringe', cell: [142, 179] },
  cornrow_long_side: { id: '12-cornrow_long_side', cell: [150, 179] },
  // passe 20 : images de face 43 et 06 (taille de cellule = recadrage de `cells/h43-*.json` / `cells/h06-*.json`, px réduits)
  curly_twin_puffs: { id: 'h43-curly_twin_puffs', cell: [354, 254] }, flip_bob: { id: 'h06-voluminous_flip_bob', cell: [206, 171] },
  // passe 21 : références segmentées par teinte / couleur (`segment-hair.py`), recadrage de `cells/h16-*.json`
  blond_curl_crown: { id: 'h16-blond_curl_crown', cell: [132, 120] }, braided_locks_center: { id: 'h41-braided_locks_center', cell: [129, 110] },
  // passe 22 : recadrage de `cells/h04-*.json` (px réduits)
  // pointe du nez de la référence 04 : v = 0,258 (visage anime) ; moteur ≈ 0,10-0,16 → frange mesurée sur le moteur −0,241 … −0,207 (graines 42 … 7)
  hime_twin_buns: { id: 'h04-hime_twin_buns', cell: [176, 218], fringeEngine: [-0.241, -0.207] },
};
const r2 = (v: number, up: boolean): number => (up ? Math.ceil(v * 100) / 100 : Math.floor(v * 100) / 100);
const out: Record<string, unknown> = {};
for (const [name, { id, cell: [w, h], fringeEngine }] of Object.entries(CELLS)) {
  const P = JSON.parse(readFileSync(`src/hair-grammar/profiles/${name}.ribbons.json`, 'utf8')) as RibbonProfile;
  const a = verifyRibbonAnatomy(P).checks.map((c) => c.value); const s = verifyRibbonStyle(P).checks.map((c) => c.value); const ink = verifyIso(P, { w, h }).measures['part_encre'] as number;
  const rg = (v: number, m = 0.03): [number, number] => [r2(v - m, false), r2(v + m, true)];
  out[id] = {
    limits: { crown: rg(a[0] as number), overhang: rg(a[1] as number), width: rg(a[2] as number), fringe: fringeEngine ? [Math.min(rg(a[3] as number)[0], r2(fringeEngine[0] - 0.03, false)), Math.max(rg(a[3] as number)[1], r2(fringeEngine[1] + 0.03, true))] : rg(a[3] as number), side: rg(a[4] as number) },
    style_limits: { median: rg(s[0] as number, 0.3), maxThin: [2, 5.1], ratio: [r2((s[2] as number) * 0.8, false), r2((s[2] as number) * 1.2, true)], tones: [3, 8] },
    ink: rg(ink),
  };
  console.log(id, JSON.stringify(out[id]));
}
writeFileSync('scripts/hair-grammar/cells/limits.json', `${JSON.stringify(out, null, 1)}\n`);
