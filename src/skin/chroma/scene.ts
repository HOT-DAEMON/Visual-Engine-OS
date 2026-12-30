import type { ColorSource, SceneSpec } from '../../schema';
import { parseHex } from '../../core/color';
import { gam, hexOf, lin } from '../../relief/oklab';
import { applyTint, globalTint } from './identity';

/**
 * Le sous-ton GLOBAL fait partie de l'identité : il recolore la peau À LA SOURCE (matériau de l'hôte), pour que visage,
 * cou, paupières, oreilles et corps lisent tous la même teinte. Sans complexion ou avec une identité neutre, la scène est rendue telle quelle (même objet).
 */
export function applyComplexionIdentity(scene: SceneSpec): SceneSpec {
  const swaps = new Map<string, (hex: string) => string>();
  for (const o of scene.objects) {
    if (o.kind !== 'host' || !o.face) continue;
    const cx = o.face.skinMaterial?.complexion;
    if (!cx) continue;
    const t = globalTint(cx.identity), dL = cx.identity.lightness;
    if (t.da === 0 && t.db === 0 && t.kC === 1 && dL === 0) continue;
    swaps.set(o.id, (hex) => hexOf(applyTint(parseHex(hex).map(lin) as [number, number, number], t, dL).map(gam)));
  }
  if (swaps.size === 0) return scene;
  const map = (s: ColorSource, f: (h: string) => string): ColorSource => (s.type === 'solid' ? { ...s, color: f(s.color) } : { ...s, stops: s.stops.map((q) => ({ ...q, color: f(q.color) })) });
  return { ...scene, objects: scene.objects.map((o) => { const f = o.kind === 'host' ? swaps.get(o.id) : undefined; if (o.kind !== 'host' || !f) return o;
    // Le dégradé d'apparence de la peau prime sur le matériau à l'écran : il est recoloré avec lui.
    const skin = o.face!.skin, gradient = skin?.gradient?.map((q) => ({ ...q, color: f(q.color) }));
    return { ...o, material: { ...o.material, base: map(o.material.base, f) }, ...(gradient ? { face: { ...o.face!, skin: { ...skin!, gradient } } } : {}) }; }) };
}
