/** Itération 18 : écart oreille – acromion avec le BON signe (> 0 = oreille devant l'acromion), épaules droite ET gauche, 13 archétypes × hôtes. Calcul pur (pas de rendu).
 * Usage : tsx ear-shoulder-numbers.ts [graines=3,11,42] [archétypes] — une ligne JSON par cas. */
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { earAcromionGapH, earShoulderShift } from '../../src/body/head-back';
import { bodyVolumes } from '../../src/body/volume';
import { variedHead } from '../../src/head-turntable/engines/from-face';
import { ASSUMED_HEAD_HEIGHT_CM, EAR_SHOULDER_NORMAL_MAX_H, verifyEarShoulderBand } from '../../src/verify/ear-shoulder';
import { bodyHost } from '../lib/body-host';
const seeds = (process.argv[2] ?? '3,11,42').split(',').map(Number), archs = (process.argv[3] ?? Object.keys(ARCHETYPES).join(',')).split(',');
for (const seed of seeds) {
  const a = bodyHost(seed).a, zPor = (variedHead(seed).spec.engine!.fit as { zPorion: number }).zPorion;
  for (const arch of archs) {
    const lm = bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, a, {} as never).landmarks, zR = lm.get('acromion.R')!.z, zL = lm.get('acromion.L')!.z;
    const gR = earAcromionGapH(zR, zPor, a.h), gL = earAcromionGapH(zL, zPor, a.h), auto = earShoulderShift(zR, zPor, a.h, EAR_SHOULDER_NORMAL_MAX_H), plumb = earShoulderShift(zR, zPor, a.h, 0);
    const r3 = (x: number): number => +x.toFixed(3);
    console.log(JSON.stringify({ seed, arch, h_px: Math.round(a.h), gapR_h: r3(gR), gapL_h: r3(gL), gapR_cm_if_h22: +(gR * ASSUMED_HEAD_HEIGHT_CM).toFixed(1), asym_LR_h: r3(gL - gR), visible_h_at_45: r3(gR * Math.sin(Math.PI / 4)), bandOkR: verifyEarShoulderBand(gR).ok, bandOkL: verifyEarShoulderBand(gL).ok, autoShift_h: r3(auto), plumbShift_h: r3(plumb), gapR_after_auto: r3(earAcromionGapH(zR, zPor, a.h, auto)), bandOkAfterAuto: verifyEarShoulderBand(earAcromionGapH(zR, zPor, a.h, auto)).ok }));
  }
}
