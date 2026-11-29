/**
 * CAPTURE DE MAIN EN POSE OUVERTE (itération 10) : `npx tsx scripts/body-refs/hand-shot.ts <archétype> <dos|paume|profil> <fichier.png> [largeur]`.
 * Pose d'essai : bras légèrement écarté, avant-bras en pronation complète (dos vers le spectateur) ou en supination (paume), doigts tendus et écartés.
 * Même chaîne de rendu que `zoom-shot.ts`. Variables : DROP=<regex> retire des volumes (preuve « avant »), SIDE=L|R (défaut L, la main qui est à droite à l'écran de face).
 */
import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { bodyFrame } from '../../src/body/frame';
import { BodyParams } from '../../src/body/types';
import { bodyVolumes, renderVolumes, renderVolumesPixel, type Camera } from '../../src/body/volume';
import { BG, bodyHost } from '../lib/body-host';

const [arch = 'adultMale', view = 'dos', file = '/tmp/hand.png', widthS = '640'] = process.argv.slice(2);
export const OPEN = (pron: number): Record<string, unknown> => ({ abduction: 28, elbowFlex: 4, pronation: pron, spread: 0.85, curl: [0.02, 0.02, 0.02, 0.03, 0.04] });
const H = bodyHost(), h = H.a.h, base = (ARCHETYPES as Record<string, unknown>)[arch] as BodyInput;
const pron = view === 'dos' ? 1 : view === 'paume' ? -1 : 0;
const raw = { ...(base as object), pose: { left: OPEN(pron), right: OPEN(pron) } } as BodyInput;
const full = bodyVolumes(raw, H.a, {}), drop = process.env.DROP ? new RegExp(process.env.DROP) : null;
// Seuls l'avant-bras et la main du côté L sont rendus : la figure entière à cette densité sature la mémoire.
const mine = (v: { id: string; group: string; side?: string }): boolean => v.side === 'L' && (v.group === 'hand' || v.group === 'forearm' || v.group === 'joint' && /wrist|knuckle|mcp/.test(v.id));
const vs = full.volumes.filter((v) => mine(v as never) && (!drop || !drop.test(v.id))), set = { ...full, volumes: vs, byId: new Map(vs.map((v) => [v.id, v])) };
const yaw = view === 'profil' ? 90 : 0, cam: Camera = { yaw, pitch: 0, pivot: { x: 0, y: 0, z: 0 } };
// Cadrage : autour du poignet gauche (côté L), calculé depuis les volumes plutôt que codé en dur.
const wr = set.byId.get('joint.wrist.L')!, c = wr.stations[0]!.c;
const vb0 = renderVolumes(set, { skin: H.skin, camera: cam, uid: 'hv' }).bounds;
// Cadrage déduit des bornes réelles du rendu : x sur toute la largeur rendue (pas de bande vide), y du haut du poignet (−0,6 L) à 1,25 L sous lui — la 1re version (0,62 h × 0,9 h) coupait le bout des doigts.
const L = bodyFrame(BodyParams.parse(raw), H.a).arm.hand, pxPerUnit = Number(widthS) / (1.9 * L); // largeur demandée = 1,9 longueur de main
const m = renderVolumesPixel(set, { skin: H.skin, heightPx: Math.round((vb0.y1 - vb0.y0) * pxPerUnit), camera: cam, uid: 'hs' }), b = m.bounds;
const cx = yaw === 90 ? c.z : c.x, y0 = Math.max(b.y0, c.y - 0.6 * L), hh = Math.min(b.y1, c.y + 1.25 * L) - y0, xa = Math.max(b.x0, cx - 0.95 * L), xb = Math.min(b.x1, cx + 0.95 * L), vb = `${xa} ${y0} ${xb - xa} ${hh}`, wpx = Math.round((xb - xa) * pxPerUnit), hpx = Math.round(hh * pxPerUnit);
writeFileSync(file, new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${wpx}" height="${hpx}" preserveAspectRatio="xMidYMid meet"><rect x="${b.x0}" y="${b.y0}" width="${b.x1 - b.x0}" height="${b.y1 - b.y0}" fill="${BG}"/>${m.svg}</svg>`).render().asPng());
console.log('ok', file, 'wrist', c.x.toFixed(1), c.y.toFixed(1), c.z.toFixed(1));
