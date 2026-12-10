import { mkdirSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace, NOSE_FAMILY_NAMES, type RandomFaceOptions } from '../../src';
import { faceLandmarks } from '../../src/face';
import { rasterPng } from '../lib/raster';

/**
 * ARTEFACTS VISUELS (`artefacts/nez-grammaire/`) : chaque image est REPRODUCTIBLE par cette commande — rien n'est dessiné à la main.
 * Usage : `npx tsx scripts/diversity/artefacts.ts <planche> [dossier]` ; planches : heads, noses, families, axes, rotation, lower.
 * Toutes les têtes ont les MÊMES graines avant / après : la différence vient du générateur, pas du tirage.
 */
const OUT = process.argv[3] ?? 'artefacts/nez-grammaire';
const CW = 400, CH = 520, K = 2, SEEDS = Array.from({ length: 24 }, (_, i) => 100 + i);
interface Cell { readonly png: Buffer; readonly label: string; readonly crop?: { x: number; y: number; w: number; h: number }; readonly size?: { w: number; h: number } }
const b64 = (b: Buffer): string => b.toString('base64');

function head(seed: number, o: RandomFaceOptions, extra: object[] = [], size = { w: CW, h: CH }): { png: Buffer; nose: { x: number; y: number }; size: { w: number; h: number } } {
  const F = generateRandomFace(seed, { id: 'f', transform: { x: size.w / 2, y: size.h * 0.52, scale: 0.9 }, ...o });
  const lm = faceLandmarks(F.params, F.width, F.height);
  const r = compileScene({ width: size.w, height: size.h, background: '#ffffff', objects: [...F.objects, ...extra] } as never);
  if (!r.ok) throw new Error(`graine ${seed} : ${r.issues.join(' ; ')}`);
  return { png: rasterPng(r.svg, { fitWidth: size.w * K }), size: { w: size.w * K, h: size.h * K }, nose: { x: (size.w / 2) * K, y: (size.h * 0.52 + lm.noseBaseY * 0.9 - 25) * K } };
}

/** Planche étiquetée : chaque cellule est un recadrage (ou l'image entière) d'un PNG, assemblée en un seul SVG puis rastérisée avec polices. */
function sheet(cells: readonly Cell[], cols: number, cw: number, ch: number, file: string, title?: string): void {
  const rows = Math.ceil(cells.length / cols), top = title ? 28 : 0;
  const body = cells.map((c, i) => {
    const x = (i % cols) * cw, y = top + Math.floor(i / cols) * ch;
    const im = c.size ?? { w: CW * K, h: CH * K };
    const k = c.crop ?? { x: 0, y: 0, w: im.w, h: im.h };
    return `<svg x="${x}" y="${y}" width="${cw}" height="${ch}" viewBox="${k.x} ${k.y} ${k.w} ${k.h}" preserveAspectRatio="xMidYMid slice"><image width="${im.w}" height="${im.h}" href="data:image/png;base64,${b64(c.png)}"/></svg>` +
      `<rect x="${x}" y="${y}" width="${cw}" height="15" fill="#fff" fill-opacity=".85"/><text x="${x + 4}" y="${y + 11}" font-family="sans-serif" font-size="11" fill="#111">${c.label}</text>`;
  }).join('');
  const t = title ? `<text x="6" y="19" font-family="sans-serif" font-size="15" font-weight="bold" fill="#111">${title}</text>` : '';
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/${file}`, rasterPng(`<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cw}" height="${top + rows * ch}"><rect width="100%" height="100%" fill="#fff"/>${t}${body}</svg>`, { fonts: true }));
  console.log('écrit', `${OUT}/${file}`, cells.length, 'cellules');
}

const noseCrop = (n: { x: number; y: number }, s = 120): Cell['crop'] => ({ x: n.x - s, y: n.y - s, w: 2 * s, h: 2 * s });
const BARE: RandomFaceOptions = { hairEngine: 'classic', hair: { style: 'bald' } as never, facialHair: { beard: 'none', mustache: 'none' } as never };

const jobs: Record<string, () => void> = {
  heads() {
    for (const [file, label, o] of [['01a-tetes-historique.png', 'générateur historique', {}], ['01b-tetes-wide.png', 'variety: wide', { variety: 'wide' }], ['01c-tetes-extreme.png', 'variety: extreme', { variety: 'extreme' }]] as const)
      sheet(SEEDS.map((s) => ({ png: head(s, o).png, label: `${s}`, crop: { x: 0, y: 0, w: CW * K, h: CH * K } })), 6, 300, 390, file, `24 têtes (graines 100–123) — ${label}`);
  },
  noses() {
    for (const [file, label, o] of [['02a-nez-historique.png', 'générateur historique', {}], ['02b-nez-wide.png', 'variety: wide', { variety: 'wide' }], ['02c-nez-extreme.png', 'variety: extreme', { variety: 'extreme' }]] as const)
      sheet(SEEDS.map((s) => { const h = head(s, o); return { png: h.png, label: `${s}`, crop: noseCrop(h.nose) }; }), 6, 260, 260, file, `24 nez en gros plan, mêmes graines — ${label}`);
  },
  families() {
    const cells: Cell[] = [];
    for (const f of NOSE_FAMILY_NAMES) for (let s = 1; s <= 6; s++) { const h = head(200 + s, { noseFamily: f, ...BARE }); cells.push({ png: h.png, label: s === 1 ? f : '', crop: noseCrop(h.nose, 105) }); }
    sheet(cells, 6, 200, 200, '03-familles-de-nez.png', `14 familles × 6 graines (noseFamily seul : le reste du visage est celui du générateur historique)`);
  },
  axes() {
    const base = (m: object): RandomFaceOptions => ({ ...BARE, anatomy: { nose: { finish: 'sculpted', morph: m } } as never });
    const AX: [string, string, object, object][] = [
      ['bridge.width', 'étroit | large', { bridge: { width: -1 } }, { bridge: { width: 1 } }], ['bridge.hump', 'creux | bosse', { bridge: { hump: -1 } }, { bridge: { hump: 1 } }],
      ['bridge.irregular', '0 | 1', { bridge: { irregular: 0 } }, { bridge: { irregular: 1 } }], ['bridge.deviation', 'gauche | droite', { bridge: { deviation: -1 } }, { bridge: { deviation: 1 } }],
      ['tip.size', 'menue | grosse', { tip: { size: -1 } }, { tip: { size: 1 } }], ['tip.point', 'carrée | pointue', { tip: { point: -1 } }, { tip: { point: 1 } }],
      ['tip.droop', 'retroussée | tombante', { tip: { droop: -1 } }, { tip: { droop: 1 } }], ['tip.cleft', '0 | bifide', { tip: { cleft: 0 } }, { tip: { cleft: 1 } }],
      ['tip.deviation', 'gauche | droite', { tip: { deviation: -1 } }, { tip: { deviation: 1 } }], ['tip.supratip', '0 | 1', { tip: { supratip: 0 } }, { tip: { supratip: 1 } }],
      ['alae.spread', 'serrées | évasées', { alae: { spread: -1 } }, { alae: { spread: 1 } }], ['alae.size', 'fines | hautes', { alae: { size: -1 } }, { alae: { size: 1 } }],
      ['alae.arch', 'basses | rétractées', { alae: { arch: -1 } }, { alae: { arch: 1 } }], ['alae.asymmetry', 'gauche + | droite +', { alae: { asymmetry: -1 } }, { alae: { asymmetry: 1 } }],
      ['nostril.size', 'fentes | grandes', { nostril: { size: -1 } }, { nostril: { size: 1 } }], ['nostril.splay', 'extérieur | convergent', { nostril: { splay: -1 } }, { nostril: { splay: 1 } }],
      ['columella.drop', 'rétractée | pendante', { columella: { drop: -1 } }, { columella: { drop: 1 } }],
    ];
    const neutral = head(102, base({}));
    const cells: Cell[] = [];
    for (const [name, what, lo, hi] of AX) {
      const [a, b] = what.split(' | ');
      for (const [tag, m] of [[a, lo], ['neutre', {}], [b, hi]] as const) { const h = tag === 'neutre' ? neutral : head(102, base(m)); cells.push({ png: h.png, label: `${name} : ${tag}`, crop: noseCrop(h.nose, 100) }); }
    }
    sheet(cells, 6, 190, 190, '05-preuve-par-axe-morph.png', 'Chaque axe de forme du nez : borne basse / neutre / borne haute, même visage et même lumière (graine 102, fini sculpted)');
  },
  rotation() {
    const cells: Cell[] = [];
    for (const f of ['droit', 'aquilin', 'busque', 'retrousse', 'ensellure', 'epate', 'charnu', 'tombant'] as const) for (const yaw of [0, 30, 60, 90]) {
      const h = head(102, { noseFamily: f, ...BARE }, [{ kind: 'head_3d', id: 'h3', host: 'f', yaw, resolution: 2, transform: { x: 600, y: 270, scale: 0.9 } }], { w: 800, h: 560 });
      cells.push({ png: h.png, size: h.size, label: `${f} ${yaw}°`, crop: { x: 900, y: 680, w: 400, h: 320 } });
    }
    sheet(cells, 4, 300, 240, '06-rotation-3d-familles.png', 'Tête 3D (head_3d) : 8 familles à 0°, 30°, 60°, 90° — le relief suit la grammaire');
  },
  lower() {
    for (const [file, label, o] of [['07a-bas-du-visage-historique.png', 'historique', {}], ['07b-bas-du-visage-wide.png', 'variety: wide', { variety: 'wide' }]] as const)
      sheet(SEEDS.slice(0, 12).map((s) => { const h = head(s, { ...o, hair: { style: 'bald' } as never, facialHair: { beard: 'none', mustache: 'none' } as never }); return { png: h.png, label: `${s}`, crop: { x: 120, y: h.nose.y - 150, w: 560, h: 560 } }; }), 6, 260, 260, file, `Bas du visage (mâchoire, menton, bouche, oreilles) — ${label}`);
  },
};

const job = jobs[process.argv[2] ?? ''];
if (!job) { console.error(`planche inconnue ; choisir parmi : ${Object.keys(jobs).join(', ')}`); process.exit(1); }
job();
