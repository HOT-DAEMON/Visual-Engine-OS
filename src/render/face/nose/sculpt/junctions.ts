import { inkStroke, spot, type SculptCtx } from './kit';

/**
 * RACCORDS du nez avec le visage : glabelle (creux sous le front), creux naso-jugaux (sous les canthi internes), pli nasolabial.
 * Même rôle que `walls.renderUpperJunctions` / `alae.renderNasolabial` du fini `veil`, mais SENSIBLES AU STYLE : en cel, des aplats nets au lieu de flous.
 */
export function sculptJunctions(c: SculptCtx): string[] {
  const { g, ra, dir, I } = c;
  const gl = g.junctions.glabella, orb = g.junctions.orbital, nl = g.junctions.nasolabial;
  const out: string[] = [spot(c, 'glab', gl.c, gl.rx, gl.ry, ra.shadow, 0.4 * gl.depth + 0.12 * gl.depth)];
  for (const side of ['left', 'right'] as const) {
    out.push(inkStroke(c, orb[side], 3.4, 0.34 * orb.depth * (0.5 + 0.5 * I), 0.5, ra.shadow));
    const pts = nl[side];
    out.push(inkStroke(c, pts, 3.6, 0.45 * nl.depth * (0.5 + 0.5 * I), 0.5, ra.shadow));
    out.push(inkStroke(c, pts.map((q) => ({ x: q.x + dir.x * 3 * c.u, y: q.y + dir.y * 3 * c.u })), 2.4, 0.2 * nl.depth * I, 0.5, c.glow));
  }
  return out;
}
