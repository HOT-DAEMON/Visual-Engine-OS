import { famEye } from '../eye-refs/calibrate-atoms-lib';
/** Recettes AVANT la passe 26 (profil radial : emerald 48,7 et fire 48,4 niveaux d'écart aux réfs 07 / 10a) : sert aux tests et aux planches avant / après, sans dupliquer le moteur. */
export const emeraldBefore = (): any => { const e: any = famEye('emerald-facets' as never); const d = e.iris.detail;
  return { ...e, iris: { ...e.iris, lift: 0.4, vibrance: 0.28, material: { ...e.iris.material, base: { ...e.iris.material.base, stops: [{ offset: 0, color: '#134421' }, { offset: 0.55, color: '#37db61' }, { offset: 1, color: '#188245' }] } },
    detail: { ...d, accent: undefined, voids: [d.voids[0], { ...d.voids[1], strength: 0.95 }], limbal: { width: 0.2, strength: 0.9 }, facets: { ...d.facets, depth: 0, lit: undefined } } } }; };
export const fireBefore = (): any => { const e: any = famEye('fire-halo' as never); const d = e.iris.detail;
  const layers = e.iris.layers.map((l: any, i: number) => (i === 2 ? { ...l, outer: 0.52 } : i === 3 ? { ...l, opacity: 0.55 } : l));
  return { ...e, iris: { ...e.iris, layers, vibrance: 0.152, detail: { ...d, accent: { color: e.iris.detail.accent.color, reach: 0.3, spikes: 6, opacity: 0.6 } } } }; };
