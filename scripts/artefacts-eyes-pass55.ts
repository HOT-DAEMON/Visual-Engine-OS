/**
 * Preuves de la passe 55 : `tsx scripts/artefacts-eyes-pass55.ts [dossier]`.
 * Têtes ENTIÈRES du pipeline (`generateRandomFace`, famille d'iris imposée par `eyeIris`) : de face, puis la même tête en 3D à 0°, 35°, 70° et 90°,
 * avec périoculaire, microdétail et ligne humide allumés. Deuxième planche : gros plan des yeux de la tête 3D à 0° et 35°.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';

const out = process.argv[2] ?? 'artefacts/eyes-pass55';
const ROWS = [{ seed: 3, iris: 'koi-flame' }, { seed: 7, iris: 'kaleido-star' }, { seed: 11, iris: 'gold-gem' }, { seed: 5, iris: 'rain-ring' }, { seed: 9, iris: 'ice-star' }];
const YAWS = [0, 35, 70, 90];

function render(seed: number, iris: string, yaw: number): string {
  const objects = (generateRandomFace(seed, { id: 'f', eyeIris: iris, transform: { x: 320, y: 420, scale: 1.05 } } as never).objects as unknown as Record<string, any>[]).map((o) => (o.kind !== 'eye' ? o : {
    ...o, periocular: { visibility: 0.9, volume: 0.6 }, microdetail: { skinRelief: {}, vessels: { density: 0.4 }, chroma: { warm: 0.6, cool: 0.4 } }, lids: { ...o.lids, waterline: 0.8 },
  }));
  const r = compileScene({ width: 1280, height: 820, background: '#f4ede6', objects: [...objects, { kind: 'head_3d', id: 't', host: 'f', yaw, resolution: 2, transform: { x: 960, y: 0, scale: 2 } }] } as never) as { ok: boolean; svg: string; issues: string[] };
  if (!r.ok) throw new Error(`${iris} ${yaw}° : ${r.issues.join(' ; ')}`);
  return `data:image/png;base64,${new Resvg(r.svg, { fitTo: { mode: 'width', value: 2560 } }).render().asPng().toString('base64')}`;
}

/** Planche : chaque case découpe une zone (`box`, pixels du rendu 2560 × 1640) d'une image. */
function board(file: string, titles: string[], rows: { label: string; cells: { href: string; box: [number, number, number, number] }[] }[], w: number, h: number): void {
  const cells = rows.flatMap((row, y) => [
    `<text x="8" y="${30 + y * (h + 28) + 18}" font-size="18" font-family="sans-serif" fill="#1a1420">${row.label}</text>`,
    ...row.cells.map((c, x) => `<svg x="${x * w}" y="${30 + y * (h + 28) + 26}" width="${w - 4}" height="${h}" viewBox="${c.box.join(' ')}"><image href="${c.href}" width="2560" height="1640"/></svg>`),
  ]);
  const head = titles.map((t, x) => `<text x="${x * w + 8}" y="20" font-size="16" font-family="sans-serif" fill="#1a1420">${t}</text>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${titles.length * w}" height="${30 + rows.length * (h + 28)}"><rect width="100%" height="100%" fill="#ffffff"/>${[...head, ...cells].join('')}</svg>`;
  writeFileSync(`${out}/${file}`, new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng());
}

mkdirSync(out, { recursive: true });
const shots = ROWS.map((r) => ({ ...r, yaws: YAWS.map((yaw) => render(r.seed, r.iris, yaw)) }));
board('tetes-completes.png', ['face (moteur de visage)', ...YAWS.map((y) => `tête 3D, lacet ${y}°`)],
  shots.map((s) => ({ label: `${s.iris} (graine ${s.seed})`, cells: [{ href: s.yaws[0]!, box: [280, 360, 720, 900] }, ...s.yaws.map((href) => ({ href, box: [1460, 0, 900, 950] as [number, number, number, number] }))] })), 340, 360);
board('yeux-gros-plan.png', ['face', 'tête 3D, lacet 0°', 'tête 3D, lacet 35°'],
  shots.map((s) => ({ label: s.iris, cells: [{ href: s.yaws[0]!, box: [390, 640, 500, 250] }, { href: s.yaws[0]!, box: [1690, 400, 500, 250] }, { href: s.yaws[1]!, box: [1690, 400, 500, 250] }] })), 600, 300);
console.log(`preuves écrites dans ${out}`);
