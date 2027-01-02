import type { PaintShape } from '../head-turntable';

/**
 * Passe 55 — FRAGMENTS SVG DU RENDU DE FACE → formes peignables par pixel (têtes en rotation). On ne recopie AUCUNE géométrie : les fonctions de face
 * (`renderPeriocular`, `renderMicrodetail`, `renderSkinRelief`, mèches, emblème) écrivent leur SVG, ce module le relit. Sous-ensemble couvert = celui qu'elles
 * émettent : `path` (M L Q C Z absolus), `ellipse`, `circle`, `rect`, héritage par `g`, dégradés radial / linéaire en boîte englobante.
 */
type P = { x: number; y: number };
const STEPS = 6;

/** Sous-chemins d'un `d` SVG (un par `M`), courbes échantillonnées. */
export function pathPolys(d: string): P[][] {
  const out: P[][] = [];
  let cur: P[] = [], at: P = { x: 0, y: 0 };
  const flush = (): void => { if (cur.length > 1) out.push(cur); cur = []; };
  for (const [, cmd, body] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = (body!.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) ?? []).map(Number);
    if (cmd === 'Z') { flush(); continue; }
    const size = cmd === 'Q' ? 4 : cmd === 'C' ? 6 : 2;
    for (let i = 0; i + size <= n.length; i += size) {
      const end = { x: n[i + size - 2]!, y: n[i + size - 1]! };
      if (cmd === 'M' && i === 0) { flush(); cur = [end]; }
      else if (cmd === 'M' || cmd === 'L') cur.push(end);
      else for (let s = 1; s <= STEPS; s++) {
        const t = s / STEPS, u = 1 - t;
        const mix = (a: number, c1: number, c2: number, b: number): number => (cmd === 'Q' ? u * u * a + 2 * u * t * c1 + t * t * b : u * u * u * a + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t * b);
        cur.push({ x: mix(at.x, n[i]!, n[i + 2]!, end.x), y: mix(at.y, n[i + 1]!, n[i + 3]!, end.y) });
      }
      at = end;
    }
  }
  flush();
  return out;
}

const attrs = (tag: string): Record<string, string> => Object.fromEntries([...tag.matchAll(/\s([a-zA-Z-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!]));
type Grad = NonNullable<PaintShape['grad']>;

function gradients(defs: string): Map<string, Grad> {
  const out = new Map<string, Grad>();
  for (const [, kind, head, body] of defs.matchAll(/<(radialGradient|linearGradient)([^>]*)>(.*?)<\/\1>/g)) {
    const a = attrs(head!), n = (k: string, d: number): number => (a[k] === undefined ? d : Number(a[k]));
    const stops = [...body!.matchAll(/<stop[^>]*>/g)].map((s) => { const t = attrs(s[0]); return { at: Number(t.offset ?? 0), color: t['stop-color'] ?? '#000000', opacity: Number(t['stop-opacity'] ?? 1) }; });
    const user = a.gradientUnits === 'userSpaceOnUse';   // coordonnées absolues (calques d'iris) et non en boîte englobante
    out.set(a.id!, kind === 'radialGradient' ? { kind: 'radial', user, v: [n('cx', 0.5), n('cy', 0.5), n('r', 0.5), 0], stops } : { kind: 'linear', v: [n('x1', 0), n('y1', 0), n('x2', 1), n('y2', 0)], stops });
  }
  return out;
}

const boxOf = (pts: readonly P[], pad: number): [number, number, number, number] => {
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  return [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
};

/** `fragments` = éléments SVG dans l'ordre de peinture ; `defs` = leurs dégradés. Coordonnées inchangées (repère local de l'œil). */
export function paintShapes(fragments: readonly string[], defs: readonly string[] = []): PaintShape[] {
  const grads = gradients(defs.join('')), out: PaintShape[] = [];
  const stack: Record<string, string>[] = [{}];
  for (const [tag, close, name] of fragments.join('').matchAll(/<(\/?)([a-zA-Z]+)[^>]*>/g)) {
    if (name === 'g') { if (close) stack.pop(); else stack.push({ ...stack[stack.length - 1]!, ...attrs(tag) }); continue; }
    if (close || (name !== 'path' && name !== 'ellipse' && name !== 'circle' && name !== 'rect')) continue;
    const a = { ...stack[stack.length - 1]!, ...attrs(tag) }, n = (k: string): number => Number(a[k] ?? 0), group = Number(a.opacity ?? 1);
    const polys: P[][] = name === 'path' ? pathPolys(a.d ?? '')
      : name === 'rect' ? [[{ x: n('x'), y: n('y') }, { x: n('x') + n('width'), y: n('y') }, { x: n('x') + n('width'), y: n('y') + n('height') }, { x: n('x'), y: n('y') + n('height') }]]
        : [Array.from({ length: 20 }, (_, i) => { const t = (i * Math.PI) / 10, rx = name === 'circle' ? n('r') : n('rx'), ry = name === 'circle' ? n('r') : n('ry'); return { x: n('cx') + rx * Math.cos(t), y: n('cy') + ry * Math.sin(t) }; })];
    const fill = a.fill ?? '#000000', stroke = a.stroke ?? 'none';
    for (const pts of polys) {
      if (fill !== 'none' && pts.length > 2) {
        const grad = fill.startsWith('url(#') ? grads.get(fill.slice(5, -1)) : undefined;
        if (grad || fill.startsWith('#')) out.push({ pts, box: boxOf(pts, 0), color: grad ? '#000000' : fill, opacity: group * Number(a['fill-opacity'] ?? 1), ...(grad ? { grad } : {}) });
      }
      if (stroke.startsWith('#')) { const half = n('stroke-width') / 2; out.push({ pts, box: boxOf(pts, half), color: stroke, opacity: group * Number(a['stroke-opacity'] ?? 1), half }); }
    }
  }
  return out.filter((s) => s.opacity > 0.002);
}
