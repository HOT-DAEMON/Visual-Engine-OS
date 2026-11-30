import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';
import { EyeSpec, compileScene, generateRandomFace } from '../src';
import { applyTurnAbout, eyeTurn, openingPolygon, pointInPolygon, type Vec } from '../src/geometry/eye';
import { irisCenter, irisRadii } from '../src/render/eye/helpers';
import { resolveEye } from '../src/render/eye/eye';
import { verifyEye } from '../src/verify/eye';
import { makeKit } from './lib/artefacts-kit';

/**
 * Artefacts de la PASSE 24 : `VARIANT=avant npx tsx scripts/artefacts-eyes-pass24.ts` (depuis un worktree de l'état précédent) puis `npx tsx scripts/artefacts-eyes-pass24.ts` (état courant, compose les planches).
 *   01 : rotation — centre d'iris avant (matrice × regard autour de la boîte tournée) / après (projection exacte + rappel), 480 yeux, graine 14 en surimpression ;
 *   02 : cils et liner — œil seul à lacet 0 / 45 / 60° (avant : épaisseur isotrope ; après : épaisseur anisotrope) ;
 *   03 : tête entière lacet 35° et 55° avec liner (avant / après) ;
 *   04 : bande de lumière à l'échelle d'une tête (pixelRatio 1) et en gros plan (avant / après).
 */
const VARIANT = process.env.VARIANT ?? 'apres'; const OUT = 'artefacts/eyes-pass24'; mkdirSync(OUT, { recursive: true });
const { BG, png, cropPng, T, eyeScene, sheet } = makeKit(OUT);
/** Fenêtre de pixels RÉELS (pixelRatio 1) agrandie par réplication au plus proche voisin ×k : ce que voit un lecteur d'une tête entière, sans lissage vectoriel. */
const crc = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return (b: Buffer): number => { let c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }; })();
const chunk = (type: string, data: Buffer): Buffer => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
const pixelPng = (svg: string, width: number, x0: number, y0: number, w: number, h: number, k: number): Buffer => {
  const img = new Resvg(svg, { fitTo: { mode: 'width', value: width }, background: BG }).render(); const px = img.pixels as unknown as Uint8Array; const W = img.width;
  const cw = w * k, ch = h * k, raw = Buffer.alloc((cw * 4 + 1) * ch);
  for (let y = 0; y < ch; y++) { raw[y * (cw * 4 + 1)] = 0; for (let x = 0; x < cw; x++) { const o = ((y0 + ((y / k) | 0)) * W + x0 + ((x / k) | 0)) * 4; for (let c = 0; c < 4; c++) raw[y * (cw * 4 + 1) + 1 + x * 4 + c] = px[o + c]!; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(cw, 0); ihdr.writeUInt32BE(ch, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
};
/** Différence |avec bande − sans bande| amplifiée ×3, en pixels réels agrandis ×k : isole ce que la bande ajoute vraiment à l'image. */
const diffPng = (svgA: string, svgB: string, width: number, x0: number, y0: number, w: number, h: number, k: number): Buffer => {
  const ra = new Resvg(svgA, { fitTo: { mode: 'width', value: width }, background: BG }).render(), rb = new Resvg(svgB, { fitTo: { mode: 'width', value: width }, background: BG }).render();
  const pa = ra.pixels as unknown as Uint8Array, pb = rb.pixels as unknown as Uint8Array, W = ra.width, cw = w * k, ch = h * k, raw = Buffer.alloc((cw * 4 + 1) * ch);
  for (let y = 0; y < ch; y++) { raw[y * (cw * 4 + 1)] = 0; for (let x = 0; x < cw; x++) { const o = ((y0 + ((y / k) | 0)) * W + x0 + ((x / k) | 0)) * 4; const d = Math.min(255, (Math.abs(pa[o]! - pb[o]!) + Math.abs(pa[o + 1]! - pb[o + 1]!) + Math.abs(pa[o + 2]! - pb[o + 2]!)) * 1); const q = y * (cw * 4 + 1) + 1 + x * 4; raw[q] = d; raw[q + 1] = d; raw[q + 2] = d; raw[q + 3] = 255; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(cw, 0); ihdr.writeUInt32BE(ch, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
};
const LINER = { start: 0.2, peak: 0.7, thickness: 0.8, wing: { length: 0.25, liftDeg: 14, curve: 0.5, thickness: 0.9, sharpness: 0.7 }, lowerReach: 0.3 };
const eyesOf = (seed: number): Record<string, unknown>[] => (generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 420, scale: 1 } } as never).objects as { kind: string; place?: unknown; transform?: unknown; id?: unknown }[]).filter((o) => o.kind === 'eye').map(({ place: _p, transform: _t, id: _i, ...e }) => e);
const turned = (e: Record<string, unknown>, az: number, yaw: number): Record<string, unknown> => ({ ...e, headTurn: { model: 'sphere', yawDeg: yaw, pitchDeg: 0, azimuthDeg: az, parallax: false } });
const head = (seed: number, yaw: number, mod: (o: any) => void): string => {
  const g = generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 400, scale: 1 } } as never);
  (g.objects[0] as any).face = { ...(g.objects[0] as any).face, headPose: { yawDeg: yaw } };
  for (const o of g.objects as any[]) if (o.kind === 'eye') mod(o);
  const r: any = compileScene({ width: 800, height: 800, background: BG, objects: g.objects } as never); if (!r.ok) throw new Error(r.issues.join('\n')); return r.svg;
};
const inkLashes = (o: any): void => { o.lids = { ...(o.lids ?? {}), liner: LINER }; o.lashes = { ...(o.lashes ?? {}), upper: { ...(o.lashes?.upper ?? {}), count: 18, thickness: 0.9 } }; };

// ── images dépendantes de la variante ──────────────────────────────────────────────────────────────
const SEED = 3;
const eyeBase: any = { ...eyesOf(SEED)[1] }; inkLashes(eyeBase);
for (const yaw of [0, 45, 60]) writeFileSync(`${OUT}/_${VARIANT}-oeil-${yaw}.png`, png(eyeScene(turned(eyeBase, 22, yaw), 1.05, 520, 400)));
for (const yaw of [35, 55]) { const hs = head(23, yaw, inkLashes); writeFileSync(`${OUT}/_${VARIANT}-tete-${yaw}.png`, cropPng(hs, 4, 270, 380, 260, 110)); writeFileSync(`${OUT}/_${VARIANT}-tete-pleine-${yaw}.png`, png(hs, 560)); }
const bandMod = (o: any): void => { o.finish = 'cel'; o.appearance = { ...(o.appearance ?? {}), shading: { ...(o.appearance?.shading ?? {}), highlightBand: 0.1 } }; };
writeFileSync(`${OUT}/_${VARIANT}-bande-tete.png`, png(head(23, 0, bandMod), 560));
const eyeHead = (band: number): string => { const r: any = compileScene({ width: 120, height: 80, background: '#d9b8a0', objects: [{ kind: 'eye', id: 'z', transform: { x: 60, y: 40, scale: 0.17 }, shape: { width: 240, height: 130 }, finish: 'cel', eyebrow: null, appearance: { shading: { highlightBand: band } } }] } as never); if (!r.ok) throw new Error(r.issues.join('\n')); return r.svg; };
writeFileSync(`${OUT}/_${VARIANT}-bande-zoom.png`, pixelPng(eyeHead(0.1), 120, 30, 22, 60, 36, 8)); writeFileSync(`${OUT}/_${VARIANT}-bande-diff.png`, diffPng(eyeHead(0), eyeHead(0.1), 120, 30, 22, 60, 36, 8));
if (VARIANT === 'avant') { console.log('variante avant écrite'); process.exit(0); }

// ── 01 : rotation — chiffres et surimpression ────────────────────────────────────────────────────────
const report: Record<string, unknown> = {};
const ids = ['iris-center-in-opening', 'iris-meets-opening', 'highlights-confined'];
const share = (c: Vec, rx: number, ry: number, poly: readonly Vec[], jac: any): number => { let n = pointInPolygon(c, poly) ? 1 : 0; for (let i = 0; i < 24; i++) { const q = { x: c.x + Math.cos((i / 24) * Math.PI * 2) * rx, y: c.y + Math.sin((i / 24) * Math.PI * 2) * ry }; if (pointInPolygon(jac ? applyTurnAbout(q, c, jac) : q, poly)) n++; } return n / 25; };
const rows: Record<string, unknown>[] = [];
for (const yaw of [30, 45, 60, 70]) {
  let n = 0, oldCentreOut = 0, newCentreOut = 0, oldLow = 0, newLow = 0, verifyFails = 0;
  for (let seed = 1; seed <= 60; seed++) for (const [i, e] of eyesOf(seed).entries()) {
    const t = turned(e, i === 0 ? -22 : 22, yaw); const eye = resolveEye(EyeSpec.parse({ kind: 'eye', id: 'z', ...t })); const { g, turned: tr } = eyeTurn(eye); const poly = openingPolygon(g); const { rx, ry } = irisRadii(eye);
    const cO = irisCenter(eye, g, tr?.jac ?? null), cN = irisCenter(eye, g, tr?.jac ?? null, tr?.centerAt ?? null);
    n++; if (!pointInPolygon(cO, poly)) oldCentreOut++; if (!pointInPolygon(cN, poly)) newCentreOut++; if (share(cO, rx, ry, poly, tr?.jac) < 0.2) oldLow++; if (share(cN, rx, ry, poly, tr?.jac) < 0.2) newLow++;
    if (verifyEye({ kind: 'eye', id: 'z', ...t }).checks.some((c) => !c.ok && ids.includes(c.id))) verifyFails++;
  }
  rows.push({ yaw, yeux: n, 'centre hors ouverture avant': oldCentreOut, 'après': newCentreOut, 'iris < 0,2 avant': oldLow, 'après ': newLow, 'verifyEye (3 règles) échecs après': verifyFails });
}
report.rotation = rows;
const SC = 1.6, W = 520, H = 400, cells: { img: Buffer; label: string }[] = [];
for (const [seed, ei, yaw, lab] of [[14, 1, 60, 'graine 14, œil droit, almond haut'], [3, 1, 60, 'graine 3 (iris large, regard vers l’extérieur)'], [41, 1, 70, 'graine 41 à 70° (œil quasi de profil)']] as const) {
  const spec = turned(eyesOf(seed)[ei] as Record<string, unknown>, 22, yaw); const eye = resolveEye(EyeSpec.parse({ kind: 'eye', id: 'z', ...spec })); const { g, turned: tr } = eyeTurn(eye); const poly = openingPolygon(g); const { rx, ry } = irisRadii(eye);
  const cO = irisCenter(eye, g, tr?.jac ?? null), cN = irisCenter(eye, g, tr?.jac ?? null, tr?.centerAt ?? null);
  const ring = Array.from({ length: 48 }, (_, i) => { const p = { x: cN.x + Math.cos((i / 48) * 2 * Math.PI) * rx, y: cN.y + Math.sin((i / 48) * 2 * Math.PI) * ry }; return tr ? applyTurnAbout(p, cN, tr.jac) : p; });
  const pl = (pts: readonly Vec[]): string => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('') + 'Z';
  const ov = `<g transform="translate(${W / 2} ${H / 2 + 4}) scale(${SC})" fill="none" stroke-width="${(1.2 / SC).toFixed(3)}"><path d="${pl(poly)}" stroke="#1f6feb"/><path d="${pl(ring)}" stroke="#16a34a"/><circle cx="${cO.x.toFixed(2)}" cy="${cO.y.toFixed(2)}" r="${(4 / SC).toFixed(2)}" fill="#dc2626" stroke="none"/><circle cx="${cN.x.toFixed(2)}" cy="${cN.y.toFixed(2)}" r="${(4 / SC).toFixed(2)}" fill="#16a34a" stroke="none"/></g>`;
  cells.push({ img: png(eyeScene(spec, SC, W, H).replace('</svg>', `${ov}${T(10, 20, `${lab} · lacet ${yaw}° · azimut +22°`, 12)}${T(10, H - 24, `rouge : ancien centre (${pointInPolygon(cO, poly) ? 'dedans' : 'HORS de l’ouverture'}) · vert : centre actuel (${pointInPolygon(cN, poly) ? 'dedans' : 'hors'})`, 11)}</svg>`)), label: `lacet ${yaw}°` });
}
sheet('01-rotation-centre-iris.png', cells, W, H, 3);
const tbl = `<svg xmlns="http://www.w3.org/2000/svg" width="1180" height="${70 + rows.length * 34}"><rect width="100%" height="100%" fill="${BG}"/>${T(20, 28, 'Centre de l’iris sous rotation sphérique : 60 graines × 2 yeux, azimut ±22° (avant : matrice × regard autour de la boîte tournée ; après : projection exacte + rappel)', 14)}`
  + rows.map((r, i) => T(20, 66 + i * 34, `lacet ${r.yaw}° (${r.yeux} yeux) — centre hors ouverture : ${r['centre hors ouverture avant']} → ${r['après']} · iris &lt; 0,2 : ${r['iris < 0,2 avant']} → ${r['après ']} · échecs verifyEye (3 règles de rotation) après : ${r['verifyEye (3 règles) échecs après']}`, 14)).join('') + '</svg>';
writeFileSync(`${OUT}/01b-rotation-chiffres.png`, png(tbl));

// ── 02–04 : planches avant / après ────────────────────────────────────────────────────────────────────
const rd = (f: string): Buffer => readFileSync(`${OUT}/${f}`);
if (existsSync(`${OUT}/_avant-oeil-0.png`)) {
  const cs: { img: Buffer; label: string }[] = [];
  for (const v of ['avant', 'apres']) for (const yaw of [0, 45, 60]) cs.push({ img: rd(`_${v}-oeil-${yaw}.png`), label: `${v === 'avant' ? 'AVANT (épaisseur isotrope)' : 'APRÈS (anisotrope)'} — lacet ${yaw}°` });
  sheet('02-cils-liner-avant-apres.png', cs, 520, 400, 3);
  sheet('03-tete-yeux-avant-apres.png', [35, 55].flatMap((y) => ['avant', 'apres'].map((v) => ({ img: rd(`_${v}-tete-${y}.png`), label: `${v === 'avant' ? 'AVANT' : 'APRÈS'} — yeux ×4, lacet ${y}°, liner + cils` }))), 1040, 440, 2);
  sheet('03b-tete-entiere-avant-apres.png', [35, 55].flatMap((y) => ['avant', 'apres'].map((v) => ({ img: rd(`_${v}-tete-pleine-${y}.png`), label: `${v === 'avant' ? 'AVANT' : 'APRÈS'} — tête entière, lacet ${y}°` }))), 560, 560, 2);
  sheet('04-bande-lumiere-tete.png', [{ img: rd('_avant-bande-zoom.png'), label: 'AVANT — œil de 40 px, pixels réels ×8, highlightBand 0,1' }, { img: rd('_apres-bande-zoom.png'), label: 'APRÈS — même œil, pixels réels ×8' }, { img: rd('_avant-bande-diff.png'), label: 'AVANT — ce que la bande ajoute (|avec − sans|, blanc = écart)' }, { img: rd('_apres-bande-diff.png'), label: 'APRÈS — ce que la bande ajoute' }], 480, 288, 2);
  sheet('04b-bande-tete-entiere.png', [{ img: rd('_avant-bande-tete.png'), label: 'AVANT — tête entière, highlightBand 0,1' }, { img: rd('_apres-bande-tete.png'), label: 'APRÈS — tête entière' }], 560, 560, 2);
}
writeFileSync(`${OUT}/rapport.json`, JSON.stringify(report, null, 2)); console.log(JSON.stringify(rows));
