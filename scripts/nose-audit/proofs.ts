import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { defaultFrame, renderHead } from '../../src/head-turntable';
import { clayShot } from '../nose-volume/argile';
import { noseShot, sheet, type Img } from '../nose-volume/kit';
import { headSpec, LIGHT } from './probe';

/**
 * PLANCHES DE PREUVE par levier : une ligne par réglage ; colonnes argile (bas, neutre, haut) puis rendu éclairé (bas, neutre, haut),
 * MÊME tête, même vue. Usage : `npx tsx scripts/nose-audit/proofs.ts <aile|base|dos|tetes> [famille]` → `artefacts/nez-relations/<planche>.png`.
 */
export interface Row { readonly path: string; readonly values: readonly [unknown, unknown, unknown]; readonly yaw: number; readonly pitch: number }
const r = (path: string, lo: unknown, mid: unknown, hi: unknown, yaw: number, pitch = 0): Row => ({ path, values: [lo, mid, hi], yaw, pitch });
export const BOARDS: Readonly<Record<string, readonly Row[]>> = {
  aile: [r('tip.alarBlend', 0, 0.5, 1, 30), r('junction.nasolabial', 0, 0.4, 1, 35)],
  base: [r('base.width', -1, 0, 1, 0, -25)],
  dos: [r('bridge', 0, 0.4, 1, 35), r('tip.highlight', 0, 0.5, 1, 20)],
};

export function board(rows: readonly Row[], family: string): Img {
  return sheet(rows.map((row) => {
    const specs = row.values.map((v) => headSpec(102, true, { [row.path]: v }, { noseFamily: family }));
    return [
      ...specs.map((s) => clayShot(s, row.yaw, row.pitch, 300)),
      ...specs.map((s) => noseShot(s, { yaw: row.yaw, pitch: row.pitch, zoom: 2.2 }, 300, 300)),
    ];
  }));
}

/** TÊTE ENTIÈRE : une ligne par famille, face, trois quarts et profil, nez volumétrique aux raccords tirés par la graine. */
export function heads(families: readonly string[] = ['droit', 'aquilin', 'epate', 'tombant']): Img {
  return sheet(families.map((family) => {
    const spec = headSpec(102, true, {}, { noseFamily: family });
    return [0, 35, 90].map((yaw) => {
      const frame = defaultFrame(420), r = renderHead({ yaw, pitch: 0 }, spec, { frame, ss: 1, background: '#ffffff', light: LIGHT });
      return { rgba: r.rgba, w: frame.w, h: frame.h };
    });
  }));
}

if (process.argv[1]?.endsWith('proofs.ts')) {
  const [name = 'aile', family = 'droit'] = process.argv.slice(2), dir = 'artefacts/nez-relations';
  mkdirSync(dir, { recursive: true });
  const s = name === 'tetes' ? heads() : board(BOARDS[name]!, family);
  writeFileSync(`${dir}/${name}.png`, encodePngRgba(s.w, s.h, s.rgba)); console.log(name, s.w, s.h);
}
