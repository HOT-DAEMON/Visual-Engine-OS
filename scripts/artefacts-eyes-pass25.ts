import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { compileScene, generateRandomFace } from '../src';
import { makeKit } from './lib/artefacts-kit';

/**
 * Artefacts de la PASSE 25 : `VARIANT=avant npx tsx scripts/artefacts-eyes-pass25.ts` (depuis un worktree de l'état précédent, n'écrit que les images d'épaisseur) puis
 * `npx tsx scripts/artefacts-eyes-pass25.ts` (état courant : compose les planches et écrit mesures.md).
 *   01 : trait de paupière et sourcil ANISOTROPES — œil seul à lacet 0 / 45 / 60 / 70° (avant : trait isotrope ; après : ruban) ;
 *   02 : tête entière à lacet 55° (avant / après), épaisseur de paupière forte ;
 *   03 : paupière inférieure, plica semilunaris, projection cornéenne — œil seul, un élément à la fois ;
 *   04 : têtes entières (3 graines) avec les trois éléments, de face et à lacet 35° ;
 *   05 : projection cornéenne — balayage projection 0 / 0,5 / 1 et courbure 0,3 / 0,76 / 1,1.
 */
const VARIANT = process.env.VARIANT ?? 'apres'; const OUT = 'artefacts/eyes-pass25'; mkdirSync(OUT, { recursive: true });
const { BG, png, cropPng, T, sheet } = makeKit(OUT);
const eyesOf = (seed: number): any[] => (generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 420, scale: 1 } } as never).objects as any[]).filter((o) => o.kind === 'eye').map(({ place: _p, ...e }) => e);
const scene = (eye: any, scale: number, W: number, H: number): string => { const r: any = compileScene({ width: W, height: H, background: BG, objects: [{ ...eye, kind: 'eye', id: 'z', transform: { x: W / 2, y: H / 2 + 4, scale } }] } as never); if (!r.ok) throw new Error(JSON.stringify(r.errors ?? r.issues)); return r.svg; };
const turned = (e: any, az: number, yaw: number): any => ({ ...e, headTurn: { model: 'sphere', yawDeg: yaw, pitchDeg: 0, azimuthDeg: az, parallax: false } });
const thick = (e: any): any => ({ ...e, lids: { ...e.lids, thickness: 0.2 }, eyebrow: { ...(e.eyebrow ?? {}), thickness: 0.4, tiltDeg: 14, arch: 0.8 } });
const head = (seed: number, yaw: number, mod: (o: any) => void): string => {
  const g = generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 400, scale: 1 } } as never);
  (g.objects[0] as any).face = { ...(g.objects[0] as any).face, headPose: { yawDeg: yaw } };
  for (const o of g.objects as any[]) if (o.kind === 'eye') mod(o);
  const r: any = compileScene({ width: 800, height: 800, background: BG, objects: g.objects } as never); if (!r.ok) throw new Error(JSON.stringify(r.errors ?? r.issues)); return r.svg;
};

// ── images dépendantes de la variante (existent dans l'état précédent) ───────────────────────
const E: any = thick(eyesOf(3)[1]);
for (const yaw of [0, 45, 60, 70]) writeFileSync(`${OUT}/_${VARIANT}-oeil-${yaw}.png`, png(scene(turned(E, 22, yaw), 1.5, 520, 330)));
writeFileSync(`${OUT}/_${VARIANT}-tete-55.png`, cropPng(head(23, 55, (o) => Object.assign(o, thick(o))), 3, 250, 340, 300, 160));
if (VARIANT === 'avant') { console.log('variante avant écrite'); process.exit(0); }

// ── état courant ─────────────────────────────────────────────────────────────────────────────
void (async () => {
  const { EyeSpec } = await import('../src');
  const { eyeTurn, lidStrokeRibbon, sampleCubic, STROKE_MIN_FACTOR } = await import('../src/geometry/eye');
  const { resolveEye } = await import('../src/render/eye/eye');
  const { verifyEye } = await import('../src/verify/eye');
  const rd = (f: string): Buffer => readFileSync(`${OUT}/${f}`);
  const has = (f: string): boolean => existsSync(`${OUT}/${f}`);
  for (const yaw of [0, 45, 60, 70]) writeFileSync(`${OUT}/_apres-oeil-${yaw}.png`, png(scene(turned(E, 22, yaw), 1.5, 520, 330)));
  writeFileSync(`${OUT}/_apres-tete-55.png`, cropPng(head(23, 55, (o) => Object.assign(o, thick(o))), 3, 250, 340, 300, 160));
  if (has('_avant-oeil-60.png')) {
    sheet('01-trait-anisotrope.png', [0, 45, 60, 70].flatMap((yaw) => [{ img: rd(`_avant-oeil-${yaw}.png`), label: `AVANT (trait isotrope) · lacet ${yaw}°` }, { img: rd(`_apres-oeil-${yaw}.png`), label: `APRÈS (ruban anisotrope) · lacet ${yaw}°` }]), 520, 330, 2);
    sheet('02-tete-lacet-55.png', [{ img: rd('_avant-tete-55.png'), label: 'AVANT · tête entière, lacet 55°, paupière et sourcil épais' }, { img: rd('_apres-tete-55.png'), label: 'APRÈS · même tête' }], 900, 480, 1);
  } else console.log('images « avant » absentes : planches 01 et 02 non composées');

  const PER = { lids: { lower: { bulge: 0.8, crease: { visibility: 0.9, curvature: 0.6, softness: 0.3, segments: 3 } } }, canthi: { inner: { caruncle: 0.7, plica: { amount: 0.9, curvature: 0.6, reach: 0.7 } } }, cornea: { curvature: 0.76, depth: 0.61, index: 1.376, refraction: 1, haze: 0.3, projection: 1 } };
  const base: any = eyesOf(14)[1]; const withP = (o: any, p: any): any => ({ ...o, lids: { ...o.lids, ...(p.lids ?? {}) }, canthi: { ...o.canthi, inner: { ...o.canthi.inner, ...(p.canthi?.inner ?? {}) } }, ...(p.cornea ? { cornea: p.cornea } : {}) });
  sheet('03-elements-peri-oculaires.png', [
    { svg: scene(base, 1.7, 520, 330), label: 'base (rien d’activé)' }, { svg: scene(withP(base, { canthi: PER.canthi }), 1.7, 520, 330), label: 'plica semilunaris (02D)' },
    { svg: scene(withP(base, { lids: PER.lids }), 1.7, 520, 330), label: 'paupière inférieure : bourrelet + pli en 3 tronçons (01C/01F)' }, { svg: scene(withP(base, { cornea: PER.cornea }), 1.7, 520, 330), label: 'projection cornéenne (03G)' },
  ], 520, 330, 2);
  const heads = [23, 7, 31].flatMap((seed) => [0, 35].map((yaw) => ({ img: cropPng(head(seed, yaw, (o) => Object.assign(o, withP(o, PER))), 2, 200, 300, 400, 300), label: `graine ${seed} · lacet ${yaw}° · les trois éléments` })));
  sheet('04-tetes-entieres.png', heads, 400, 300, 2);
  const cor = (p: number, c: number): any => withP(base, { cornea: { ...PER.cornea, projection: p, curvature: c } });
  sheet('05-projection-balayage.png', [...[0, 0.5, 1].map((p) => ({ svg: scene(cor(p, 0.76), 1.3, 440, 280), label: `projection ${p} · courbure 0,76` })), ...[0.3, 0.76, 1.1].map((c) => ({ svg: scene(cor(1, c), 1.3, 440, 280), label: `projection 1 · courbure ${c}` }))], 440, 280, 3);

  // ── mesures ────────────────────────────────────────────────────────────────────────────────
  const med = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1] as number;
  const rows: string[] = []; for (const yaw of [0, 30, 45, 60, 70]) { const mins: number[] = [], means: number[] = []; for (let s = 1; s <= 25; s++) for (const [i, e] of eyesOf(s).entries()) { const eye = resolveEye(EyeSpec.parse(turned(e, i === 0 ? -22 : 22, yaw))); const { g, turned: tr } = eyeTurn(eye); const w = lidStrokeRibbon(sampleCubic(g.pi, g.u1, g.u2, g.po), 1, tr?.jac ?? null).widths; mins.push(Math.min(...w)); means.push(w.reduce((a, b) => a + b, 0) / w.length); } rows.push(`| ${yaw}° | ${med(mins).toFixed(3)} | ${Math.min(...mins).toFixed(3)} | ${med(means).toFixed(3)} |`); }
  const rules = new Map<string, { n: number; fail: number }>(); let n = 0;
  for (let s = 1; s <= 30; s++) for (const [i, e] of eyesOf(s).entries()) { const hi = s % 2 === 0; const r = verifyEye(withP(e, { lids: { lower: { bulge: hi ? 1 : 0.1, crease: { visibility: 1, curvature: hi ? 1 : 0, softness: hi ? 0 : 1, segments: 1 + (s % 4) } } }, canthi: { inner: { caruncle: 0.5, plica: { amount: hi ? 1 : 0.2, curvature: hi ? 1 : 0, reach: hi ? 1 : 0 } } }, cornea: { curvature: hi ? 1.1 : 0.3, depth: 0.61, index: 1.376, refraction: 1, haze: 0.3, projection: hi ? 1 : 0.3 } })); n++; void i;
    for (const c of r.checks) if (/^(lower-lid-|lower-crease-|lower-bulge-|plica-|projection-|cornea-dome-reach)/.test(c.id)) { const k = `${c.layer} · ${c.id} (${c.severity})`; const v = rules.get(k) ?? { n: 0, fail: 0 }; v.n++; if (!c.ok) v.fail++; rules.set(k, v); } }
  writeFileSync(`${OUT}/mesures.md`, `# Mesures — passe 25\n\n## Largeur relative du bord supérieur (nominal = 1), 25 graines × 2 yeux, plancher ${STROKE_MIN_FACTOR}\n\n| lacet | médiane du minimum | minimum absolu | médiane de la moyenne |\n|---|---|---|---|\n${rows.join('\n')}\n\n## Règles périoculaires sur ${n} yeux aux extrêmes de paramètres (30 graines)\n\n| couche · règle (gravité) | évaluations | échecs |\n|---|---|---|\n${[...rules].sort().map(([k, v]) => `| ${k} | ${v.n} | ${v.fail} |`).join('\n')}\n`);
  console.log(readFileSync(`${OUT}/mesures.md`, 'utf8').split('\n').slice(0, 12).join('\n')); void T;
})();
