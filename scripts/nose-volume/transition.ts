import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { noseField } from '../../src/head-turntable/nose-volume/sdf';
import { changedShare, headShot, maskDiff, noseCrops, noseMask, sheet, specOf, volumeCase, type Img } from './kit';

/**
 * Preuves de la TRANSITION SOUS LA POINTE (`volume.infratip`) et du SEUIL NARINAIRE (`volume.sill`) : `docs/NOSE-VOLUME-BREAK.md`.
 *   tsx scripts/nose-volume/transition.ts cassure <dossier> <famille>     profil et dessous : infratip 0 / 0,5 / 1 (gros plans) + écart de contour de profil
 *   tsx scripts/nose-volume/transition.ts seuil <dossier> <famille>       dessous et trois-quarts dessous : sill 0 / 0,5 / 1
 *   tsx scripts/nose-volume/transition.ts tete <dossier> <famille>        tête entière, avant (infratip 0, sill 0) / après (0,5 et 0,8 recommandés), profil et 35°
 */
const [mode = 'cassure', dir = 'artefacts/nez-volume-transition', family = 'droit'] = process.argv.slice(2);
const P = (n: Record<string, unknown>) => specOf(volumeCase(family, { volume: n }));
const at = (s: ReturnType<typeof P>, dy: number, dz: number): readonly [number, number, number] => { const a = noseField(s, s.nose.regions!, s.nose.regions!.volume!).anchors; return [a.tip.x, s.nose.baseY + dy, a.tip.z + dz]; };
const save = (name: string, rows: readonly (readonly Img[])[]): void => { mkdirSync(dir, { recursive: true }); const sh = sheet(rows); writeFileSync(`${dir}/${name}.png`, encodePngRgba(sh.w, sh.h, sh.rgba)); };

if (mode === 'cassure') {
  const K = [0, 0.5, 1], rows = K.map((k) => { const s = P({ infratip: k, sill: 0 }); return [...noseCrops(s, { yaw: 90 }, [{ at: at(s, -0.010, -0.025), zoom: 8 }], 380, 300), ...noseCrops(s, { yaw: 25, pitch: 40 }, [{ at: at(s, -0.004, -0.045), zoom: 6 }], 380, 300)]; });
  save(`cassure-${family}`, rows);
  const m = K.map((k) => noseMask(P({ infratip: k, sill: 0 }), 90, 0));
  console.log(`${family} cassure, 0,5 contre 0 : profil ${changedShare(rows[0]![0]!, rows[1]![0]!)} dessous-3/4 ${changedShare(rows[0]![1]!, rows[1]![1]!)} ; 1 contre 0 : ${changedShare(rows[0]![0]!, rows[2]![0]!)} ${changedShare(rows[0]![1]!, rows[2]![1]!)}`);
  console.log(`${family} contour du nez à 90° : 0,5 contre 0 ${JSON.stringify(maskDiff(m[0]!, m[1]!))} ; 1 contre 0 ${JSON.stringify(maskDiff(m[0]!, m[2]!))}`);
} else if (mode === 'seuil') {
  const K = [0, 0.5, 1], rows = K.map((k) => { const s = P({ infratip: 0, sill: k }); return [...noseCrops(s, { yaw: 0, pitch: 55 }, [{ at: at(s, -0.004, -0.07), zoom: 5 }], 420, 300), ...noseCrops(s, { yaw: 30, pitch: 35 }, [{ at: at(s, -0.004, -0.07), zoom: 5 }], 420, 300)]; });
  save(`seuil-${family}`, rows);
  console.log(`${family} seuil, 0,5 contre 0 : dessous ${changedShare(rows[0]![0]!, rows[1]![0]!)} 3/4 ${changedShare(rows[0]![1]!, rows[1]![1]!)} ; 1 contre 0 : ${changedShare(rows[0]![0]!, rows[2]![0]!)} ${changedShare(rows[0]![1]!, rows[2]![1]!)}`);
} else if (mode === 'tete') {
  const views = [{ yaw: 90 }, { yaw: 35 }, { yaw: 0, pitch: 40 }], avant = P({ infratip: 0, sill: 0 }), apres = P({ infratip: 0.5, sill: 0.8 });
  const rows = [views.map((v) => headShot(avant, v, 420)), views.map((v) => headShot(apres, v, 420))];
  save(`tete-${family}`, rows);
  console.log(`${family} tête entière, pixels changés (profil, 35°, dessous) : ${views.map((_, j) => changedShare(rows[0]![j]!, rows[1]![j]!)).join(' | ')}`);
} else throw new Error(`mode inconnu : ${mode}`);
