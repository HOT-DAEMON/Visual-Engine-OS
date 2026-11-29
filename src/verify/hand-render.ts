import { renderVolumesPixel, type Volume, type VolumeSet } from '../body/volume';
import { ball } from '../body/volume/loft';

export type HandPx = { pixels: { w: number; h: number; rgba: Uint8ClampedArray } };
const cam = (yaw: number) => ({ yaw, pitch: 0, pivot: { x: 0, y: 0, z: 0 } });
const isHandSide = (v: VolumeSet['volumes'][number]): boolean => v.side === 'L' && (v.group === 'hand' || v.group === 'forearm' || (v.group === 'joint' && /wrist|knuckle|mcp/.test(v.id)));

/**
 * Rendu de la SEULE main et du SEUL avant-bras gauches, à l'échelle qu'aurait la figure entière à `figPx` pixels de haut (même densité de pixels).
 * Un rendu de la figure entière à 900 px coûte ≈ 5 s ; celui-ci ≈ 0,4 s. Les contrôles de style des mains (itérations 09 et 10) l'utilisent : la symétrie gauche/droite est prouvée par les contrôles de géométrie, pas par l'image.
 * Contrepartie : la main n'est plus masquée par le reste du corps (cuisse, hanche), les seuils de pixels ont été re-mesurés avec CETTE procédure.
 */
export function handShot(set: VolumeSet, yaw: number, uid: string, drop?: RegExp, figPx = 900): HandPx {
  const keep = set.volumes.filter((v) => isHandSide(v) && !(drop && drop.test(v.id)));
  const ext = (vs: readonly VolumeSet['volumes'][number][]): number => { let a = Infinity, b = -Infinity; for (const v of vs) for (const q of v.stations) { a = Math.min(a, q.c.y - q.a - q.b); b = Math.max(b, q.c.y + q.a + q.b); } return b - a; };
  // `measures.h` est l'unité de tête, pas la hauteur de la figure : l'échelle se déduit de l'étendue verticale de tous les volumes.
  const H = set.measures.h as number, ppu = figPx / (ext(set.volumes) + 0.08 * H), heightPx = Math.max(64, Math.round(ppu * (ext(set.volumes.filter(isHandSide)) + 0.08 * H)));
  // Deux grains invisibles aux coins de l'étendue COMPLÈTE de la main fixent le cadrage : sans eux, retirer un volume décale les bornes d'une fraction de pixel et toute l'image « change » (faux positif de ~13 000 px mesuré).
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, ya = Infinity, yb = -Infinity;
  for (const v of set.volumes.filter(isHandSide)) for (const q of v.stations) { const r = q.a + q.b; x0 = Math.min(x0, q.c.x - r); x1 = Math.max(x1, q.c.x + r); z0 = Math.min(z0, q.c.z - r); z1 = Math.max(z1, q.c.z + r); ya = Math.min(ya, q.c.y - r); yb = Math.max(yb, q.c.y + r); }
  const grain = (id: string, x: number, z: number, y: number): Volume => ({ id, name: 'ancre de cadrage', group: 'hand', kind: 'skin', side: 'L', level: 0, layer: 0, stations: ball({ x, y, z }, 0.4), fibres: [], tone: 0.1 } as unknown as Volume);
  keep.push(grain('anchor.min', x0 - 0.01 * H, z0 - 0.01 * H, ya - 0.01 * H), grain('anchor.max', x1 + 0.01 * H, z1 + 0.01 * H, yb + 0.01 * H));
  const sub: VolumeSet = { ...set, volumes: keep, byId: new Map(keep.map((v) => [v.id, v])) };
  return renderVolumesPixel(sub, { skin: '#c99a76', heightPx, camera: cam(yaw), uid }) as unknown as HandPx;
}
