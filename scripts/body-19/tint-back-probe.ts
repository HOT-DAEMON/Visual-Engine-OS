/** Itération 19 : teinte à 135° et de dos. Peau de la NUQUE de la tête (couche tête seule, pixels proches de la peau de l'hôte, 0,08 à 0,01 h au-dessus du découpage) contre peau du COU du corps (G-buffer, 0,02 à 0,12 h sous le découpage), figure complète (cou de la tête et découpage actifs). Usage : tsx tint-back-probe.ts '[[arch, graine, lacet, ancrage 1|seam|0]…]' */
import { backFigure } from '../lib/figure-back';
import { backTint } from '../lib/tint-back';
const SEAM_HW = process.env.SEAM_HW ? Number(process.env.SEAM_HW) : undefined, MEAS_HW = Number(process.env.MEAS_HW ?? '0.25'), cases: Array<[string, number, number, string?]> = JSON.parse(process.argv[2] ?? '[]'), VB = '40 -10 300 330';
for (const [arch, seed, yaw, anc = 'seam'] of cases) {
  const f = backFigure(arch, seed, yaw, VB, 900, 'auto', { skinAnchor: anc === 'seam' ? 'seam' : anc === '1', neckTopFlat: 1, neckForward: 'auto', ...(SEAM_HW ? { seamHalfW: SEAM_HW } : {}), vol: { torso: { neckLean: 1 } } } as never), m = backTint(f, seed, VB, MEAS_HW), r2 = (v: number | null): number | null => (v === null ? null : +v.toFixed(2));
  console.log(JSON.stringify({ arch, seed, yaw, anchor: anc, headSkinPx: m.headSkinPx, bodySkinPx: m.bodySkinPx, dE76: r2(m.dE76), dL: r2(m.dL), heldOutDE76: r2(m.heldOutDE76) }));
}
