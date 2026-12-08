import { describe, expect, it } from 'vitest';
import { ARCHETYPES, type BodyInput } from '../src/body';
import { bodyVolumes } from '../src/body/volume';
import { CLAVICLE_EXPOSED_MAX_PX, clavicleExposure } from '../src/verify/body-22';
import { bodyHost } from '../scripts/lib/body-host';
import { backFigure } from '../scripts/lib/figure-back';

const VB = '40 -10 300 330', base = { skinAnchor: 'seam' as const, neckForward: 'auto' as const, vol: { torso: { neckLean: 1 } } };
const exposure = (arch: string, seed: number, yaw: number, clavicleFit?: boolean): number => { const f = backFigure(arch, seed, yaw, VB, 900, 'auto', { ...base, ...(clavicleFit === undefined ? {} : { clavicleFit }) }); return clavicleExposure(f.set, f.camera, f.skin).max; };

describe('itération 23 — bouts de clavicule de dos : borne au trapèze + clavicule enfoncée (vues de dos uniquement)', () => {
  it.each(['thin', 'obese', 'elderMale'])('%s, hôte 7, 180° : défaut ≤ 50 px ; négatif réel `clavicleFit: false` > 50 px', (arch) => {
    expect(exposure(arch, 7, 180)).toBeLessThanOrEqual(CLAVICLE_EXPOSED_MAX_PX);
    expect(exposure(arch, 7, 180, false)).toBeGreaterThan(CLAVICLE_EXPOSED_MAX_PX);
  }, 280000);
  it('thin, hôte 7, trois quarts arrière 135° et 225° : défaut ≤ 50 px ; négatif réel > 50 px (avant : 321 et 560 px)', () => {
    for (const yaw of [135, 225]) { expect(exposure('thin', 7, yaw)).toBeLessThanOrEqual(CLAVICLE_EXPOSED_MAX_PX); expect(exposure('thin', 7, yaw, false)).toBeGreaterThan(CLAVICLE_EXPOSED_MAX_PX); }
  }, 280000);
  it('de face la clavicule n\'est pas raccourcie : les paramètres sont à 0 par défaut et le bout reste à sa portée d\'origine ; fit = 1 ramène le bout à la fin du trapèze (négatif : le bout sortait de 14 à 22 unités)', () => {
    const H = bodyHost(7), arch = (ARCHETYPES as Record<string, unknown>).thin as BodyInput;
    const tip = (torso: object) => { const set = bodyVolumes(arch, H.a, { torso } as never) as unknown as { volumes: { id: string; stations: { c: { x: number } }[] }[] }, c = set.volumes.find((v) => v.id === 'clavicle.L')!, t = set.volumes.find((v) => v.id === 'trapezius.upper.L')!; return { tip: c.stations[c.stations.length - 1]!.c.x, end: t.stations[t.stations.length - 1]!.c.x }; };
    const d = tip({}), z = tip({ clavicleTipFit: 0, clavicleSink: 0 }), f = tip({ clavicleTipFit: 1 });
    expect(d.tip).toBe(z.tip); expect(d.tip - d.end).toBeGreaterThan(10); // ancien rendu : dépasse
    expect(f.tip).toBeLessThanOrEqual(f.end + 1e-6); expect(f.tip).toBeLessThan(d.tip);
  });
  it('enfants non modifiés : clavicleTipFit et clavicleSink sont sans effet avant 14 ans', () => {
    const H = bodyHost(7), arch = (ARCHETYPES as Record<string, unknown>).child as BodyInput;
    const pts = (torso: object) => JSON.stringify((bodyVolumes(arch, H.a, { torso } as never) as unknown as { volumes: { id: string; stations: unknown[] }[] }).volumes.filter((v) => v.id.startsWith('clavicle')).map((v) => v.stations));
    expect(pts({ clavicleTipFit: 1, clavicleSink: 1 })).toBe(pts({}));
  });
});
