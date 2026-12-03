import { famEye } from '../eye-refs/calibrate-atoms-lib';
/** Recette emerald AVANT la passe 28 (part sombre 0,049 pour 0,101 de référence, bulles dispersées à parois épaisses) : sert aux planches avant / après et au rapport, sans dupliquer le moteur. */
export const emeraldBefore28 = (): any => {
  const e: any = famEye('emerald-facets' as never); const d = e.iris.detail;
  const facets = { ...d.facets }; delete facets.shadeSide;
  const bubbles = { ...d.bubbles, count: 22, sizeSpread: 0.5, rim: 0.65 }; delete bubbles.cluster;
  return { ...e, iris: { ...e.iris, lift: 0.15, detail: { ...d, facets, bubbles, voids: [d.voids[0], { ...d.voids[1], strength: 0.45 }] } } };
};
