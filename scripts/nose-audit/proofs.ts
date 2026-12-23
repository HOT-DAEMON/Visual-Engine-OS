import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { clayShot } from '../nose-volume/argile';
import { noseCrops, noseShot, sheet, type Img } from '../nose-volume/kit';
import { headSpec, type Edit } from './probe';

/**
 * PLANCHES DE PREUVE par levier : une ligne par réglage ; colonnes argile (bas, neutre, haut) puis rendu éclairé (bas, neutre, haut),
 * MÊME tête, même vue. Usage : `npx tsx scripts/nose-audit/proofs.ts <planche> [famille]` → `artefacts/nez-relations/<planche>.png`.
 */
export interface Row { readonly path: string; readonly values: readonly [unknown, unknown, unknown]; readonly yaw: number; readonly pitch: number; readonly extra?: Edit; /** Cadrer sur la racine et les orbites au lieu de la pointe. */ readonly root?: boolean }
const r = (path: string, lo: unknown, mid: unknown, hi: unknown, yaw: number, pitch = 0, root = false): Row => ({ path, values: [lo, mid, hi], yaw, pitch, ...(root ? { root } : {}) });
export const BOARDS: Readonly<Record<string, readonly Row[]>> = {
  raccords: [r('tip.alarBlend', 0, 0.5, 1, 30), r('junction.nasolabial', 0, 0.4, 1, 35), r('junction.glabella', 0, 0.5, 1, 35, 0, true), r('junction.orbital', 0, 0.5, 1, 30, 0, true)],
  base: [r('base.width', -1, 0, 1, 0, -25), r('base.depth', 0, 0.5, 1, 70), r('bridge', 0, 0.4, 1, 35), r('tip.highlight', 0, 0.5, 1, 20)],
};

export function board(rows: readonly Row[], family: string): Img {
  return sheet(rows.map((row) => {
    const specs = row.values.map((v) => headSpec(102, true, { ...(row.extra ?? {}), [row.path]: v }, { noseFamily: family }));
    return [
      ...specs.map((s) => clayShot(s, row.yaw, row.pitch, 300, 1, row.root ? s.nose.rootY + 0.045 : undefined)),
      ...specs.map((s) => (row.root ? noseCrops(s, { yaw: row.yaw, pitch: row.pitch }, [{ at: [0, s.nose.rootY + 0.03, s.nose.tipZ - 0.08], zoom: 2 }], 300, 300)[0]! : noseShot(s, { yaw: row.yaw, pitch: row.pitch, zoom: 2.2 }, 300, 300))),
    ];
  }));
}

if (process.argv[1]?.endsWith('proofs.ts')) {
  const [name = 'raccords', family = 'droit'] = process.argv.slice(2), dir = 'artefacts/nez-relations';
  mkdirSync(dir, { recursive: true });
  const s = board(BOARDS[name]!, family);
  writeFileSync(`${dir}/${name}.png`, encodePngRgba(s.w, s.h, s.rgba)); console.log(name, s.w, s.h);
}
