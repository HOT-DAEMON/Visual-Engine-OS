import { writeFileSync } from 'node:fs';
import { generateRandomFace } from '../../src';
import { head3dSubject } from '../../src/render/head-3d';
import { Head3dSpec } from '../../src/schema/head-3d';
import { SceneSpec } from '../../src/schema/scene';
import { encodePngRgba } from '../../src/core/png';
import { renderHead, defaultFrame, refView } from '../../src/head-turntable/render';
import { toCam, v3 } from '../../src/head-turntable/math';
import { withRig } from '../../src/head-turntable/roll';

/**
 * Preuve « les ailes sont la partie la plus large » (`face/nose/within-alae.ts`) : par ligne une tête corrigée ; tête entière puis gros plan du nez (face, 35°).
 * À lancer avec et sans la contrainte, puis comparer. Usage : tsx scripts/nose-3d/ailes.ts <sortie.png>
 */
const out = process.argv[2] ?? 'artefacts/nez-3d/ailes/apres.png';
const CASES = [['extreme', 207], ['extreme', 197], ['extreme', 100], ['wide', 147], ['natural', 249]] as const, W = 320, H = 400;
const sheet = new Uint8ClampedArray(W * 3 * H * CASES.length * 4).fill(255);
CASES.forEach(([variety, seed], i) => {
  const F = generateRandomFace(seed, { id: 'f', variety, hair: { style: 'bald' } as never, anatomy: { nose: { finish: 'sculpted' } } as never });
  const host = SceneSpec.parse({ width: 100, height: 100, objects: F.objects } as never).objects.find((x: { id: string }) => x.id === 'f') as never;
  const { spec } = head3dSubject(host, Head3dSpec.parse({ kind: 'head_3d', id: 'h', host: 'f' }));
  [0, 0, 35].forEach((yaw, j) => {
    const r = renderHead(refView(yaw), spec, { frame: defaultFrame(j === 0 ? H : 1200), ss: 2, background: '#ffffff' }), view = withRig(refView(yaw), spec);
    const c = toCam(v3(0, spec.nose.baseY - 0.055, spec.nose.tipZ - 0.04), view, 'head'), zoom = j === 0 ? 1 : 1.6;
    const X = j === 0 ? r.w / 2 : r.originX + c.x * r.ppu, Y = j === 0 ? r.h / 2 : r.originY + c.y * r.ppu;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const sx = Math.round(X + (x - W / 2) / zoom), sy = Math.round(Y + (y - H / 2) / zoom); if (sx < 0 || sy < 0 || sx >= r.w || sy >= r.h) continue;
      sheet.set(r.rgba.subarray(4 * (sy * r.w + sx), 4 * (sy * r.w + sx) + 4), 4 * ((i * H + y) * W * 3 + j * W + x));
    }
  });
});
writeFileSync(out, encodePngRgba(W * 3, H * CASES.length, sheet));
