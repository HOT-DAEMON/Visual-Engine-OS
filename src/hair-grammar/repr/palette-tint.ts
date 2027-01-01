import { hexOf, labRgb, toLab } from '../../relief/oklab';
import type { RibbonPalette } from '../ribbon-scene';

/**
 * TEINTES PAR GROUPE ET SOUS-GROUPE (passe 53). Une pièce porte une clé `masse/rôle` (`far/light`, `near/sheen`, `back/shade`…). Une teinte se déclare sur la clé exacte, sur la masse (`far`)
 * ou sur le rôle dans toutes les masses (`*\/sheen`) ; les trois se composent. Elle décale la couleur que la palette aurait donnée : la rampe de valeurs (le modelé) est conservée, et la couleur de base reste libre.
 */
export interface Tint { readonly hue?: number; readonly chroma?: number; readonly light?: number }
export type Tints = Readonly<Record<string, Tint>>;

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

export function tintOf(tints: Tints, group: string): Required<Tint> {
  const [mass = '', role = ''] = group.split('/');
  let hue = 0, chroma = 1, light = 0;
  for (const key of new Set([`*/${role}`, mass, group])) { const t = Object.hasOwn(tints, key) ? tints[key] : undefined; if (!t) continue; hue += t.hue ?? 0; chroma *= t.chroma ?? 1; light += t.light ?? 0; }
  return { hue, chroma, light };
}

export function shiftColor(color: string, t: Required<Tint>): string {
  const lab = toLab(color); const h = Math.atan2(lab.b, lab.a) + (t.hue * Math.PI) / 180; let C = Math.hypot(lab.a, lab.b) * t.chroma; const L = clamp(lab.L + t.light, 0, 1);
  // hors gamut : on réduit le chroma (la clarté et la teinte demandées sont tenues)
  let rgb = labRgb({ L, a: C * Math.cos(h), b: C * Math.sin(h) });
  for (let i = 0; i < 12 && rgb.some((v) => v < -0.5 || v > 255.5); i++) { C *= 0.88; rgb = labRgb({ L, a: C * Math.cos(h), b: C * Math.sin(h) }); }
  return hexOf(rgb.map((v) => clamp(v, 0, 255)));
}

/** La même palette, plus `group(clé)`. Sans teinte pour une clé, c'est la palette d'origine (mêmes octets). */
export function tintedPalette(pal: RibbonPalette, tints: Tints): RibbonPalette {
  const memo = new Map<string, RibbonPalette>();
  const group = (name: string): RibbonPalette => {
    let p = memo.get(name);
    if (!p) { const t = tintOf(tints, name); p = t.hue === 0 && t.chroma === 1 && t.light === 0 ? pal : { ink: pal.ink, gray: (g) => shiftColor(pal.gray(g), t) }; memo.set(name, p); }
    return p;
  };
  return { ...pal, group };
}
