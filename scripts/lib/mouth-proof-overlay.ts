import { mouthGeometry } from '../../src/face/mouth';
import { mouthExt } from '../../src/face/mouth/ext';
import { mouthExtAnatomyChecks, mouthExtGeometryChecks, mouthExtStyleChecks } from '../../src/verify/mouth-ext';
import { mouthPlusAnatomyChecks, mouthPlusGeometryChecks, mouthPlusStyleChecks } from '../../src/verify/mouth-ext2';
import type { CellMeta } from './board';
import { polyD } from '../../src/contact/types';
import { resolveAppearance } from '../../src/appearance';
import { lightVector } from '../../src/lighting/light';
import { renderStructure } from '../../src/render/face/structure';
import { Appearance } from '../../src/schema';

const SKIN = '#c68f6a';

/**
 * Surcouche de PREUVE d'une cellule : contours réellement calculés par le moteur (jamais dessinés à la main) et bilan chiffré des trois couches.
 *  cyan = géométrie (cavité, ouverture) · jaune = anatomie (ligne médiane, dents supérieures) · magenta = langue et son contact · vert/rouge = bilan.
 */
export function proofOverlay(m: CellMeta): string {
  const base = mouthGeometry(m.params, m.lm), ext = mouthExt(m.params, m.lm, base, m.nose), ctx = { p: m.params, lm: m.lm, nose: m.nose, base, ext };
  // Balisage réel de la bouche (mêmes calques que le rendu) pour les contrôles de style.
  const markup = renderStructure('proof', m.params, m.lm, m.nose, SKIN, resolveAppearance(SKIN, Appearance.parse({})), lightVector({ azimuthDeg: 330, elevationDeg: 55, color: '#ffffff', intensity: 1 })).mouth;
  const geo = [...mouthExtGeometryChecks(ctx), ...mouthPlusGeometryChecks(ctx)], ana = [...mouthExtAnatomyChecks(ctx), ...mouthPlusAnatomyChecks(ctx)], sty = [...mouthExtStyleChecks(m.params, SKIN, markup, m.lm.W / 300), ...mouthPlusStyleChecks(m.params, SKIN, markup)];
  const px = (q: { x: number; y: number }): { x: number; y: number } => { const [x, y] = m.px(q.x, q.y); return { x, y }; };
  const path = (pts: readonly { x: number; y: number }[], stroke: string, w = 1.6): string => `<path d="${polyD(pts.map(px))}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-opacity="0.95"/>`;
  const out: string[] = [path(base.cavity, '#22d3ee'), path(base.closure, '#22d3ee', 1)];
  const [x0, y0] = m.px(0, base.cavity.length ? Math.min(...base.cavity.map((q) => q.y)) - 10 : m.lm.mouthY - 10), [, y1] = m.px(0, Math.max(...base.cavity.map((q) => q.y), m.lm.mouthY) + 12);
  out.push(`<line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="#facc15" stroke-width="1" stroke-dasharray="4 3"/>`);
  for (const t of ext.dentition?.upper ?? []) out.push(path(t.poly, '#facc15', 0.9));
  if (ext.oral?.tongue) out.push(path(ext.oral.tongue.body, '#e879f9', 1.4));
  if (ext.oral?.out) out.push(path(ext.oral.out.body, '#e879f9', 1.6));
  const k = ext.oral?.tongue?.contact; if (k) { const q = px(k.c); out.push(`<circle cx="${q.x}" cy="${q.y}" r="4" fill="none" stroke="#e879f9" stroke-width="1.6"/><circle cx="${q.x}" cy="${q.y}" r="1.2" fill="#e879f9"/>`); }
  const line = (name: string, cs: { ok: boolean; severity: string }[], y: number): string => { const ok = cs.filter((c) => c.ok).length, bad = cs.filter((c) => !c.ok && c.severity === 'error').length, warn = cs.filter((c) => !c.ok && c.severity === 'warn').length; return `<text x="8" y="${y}" font-family="monospace" font-size="11" fill="${bad ? '#f87171' : '#4ade80'}" stroke="#000" stroke-width="2.4" paint-order="stroke">${name} ${ok}/${cs.length}${bad ? ` · ${bad} ERREUR` : ''}${warn ? ` · ${warn} avert.` : ''}</text>`; };
  out.push(line('géométrie', geo, m.h - 40), line('anatomie ', ana, m.h - 26), line('style    ', sty, m.h - 12));
  return out.join('');
}
