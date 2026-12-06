/** Hôte de référence des artefacts du corps : visage n°11 (même personne, même ancre de cou). */
import { compileScene, generateRandomFace } from '../../src';
import type { Persona } from '../../src/generation/persona';
import { anchorFromFace, withAgeNeck, type NeckAnchor } from '../../src/body';

export const BG = '#3b4157';
/** `age` (années, optionnel) : raccourcit le cou du visage selon l'âge (`withAgeNeck`, itération 14) ; sans lui, comportement inchangé. */
export function bodyHost(seed = 11, age?: number, persona?: Persona): { o: any; svg: string; a: NeckAnchor; skin: string } {
  const f = generateRandomFace(seed, { id: 'f', transform: { x: 190, y: 62, scale: 0.27 }, ...(persona ? { persona } : {}) });
  const o = f.objects[0] as any;
  if (age !== undefined) o.face = withAgeNeck(o.face, age);
  const sc = compileScene({ width: 380, height: 700, background: BG, objects: f.objects });
  if (!sc.ok) throw new Error(sc.issues.join());
  return { o, svg: sc.svg, a: anchorFromFace(o.face, o.width, o.height) as NeckAnchor, skin: o.material.color as string };
}
