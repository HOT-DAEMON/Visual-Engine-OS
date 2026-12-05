import { mkdirSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace } from '../src';
import { extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { makeKit } from './lib/artefacts-kit';
import { SWEEPS, sweepResult } from './lib/eye-param-sweeps';

/**
 * Artefacts de la PASSE 30 : `npx tsx scripts/artefacts-eyes-pass30.ts`.
 *   01 : compression des paupières (plis du raccord paupière-joue, plis de peau repoussée, `follow` sur l'ouverture) ;
 *   02 : orbite anatomique (arcade, gouttière lacrymale, pommette) contre l'ellipse douce de la passe 29, des deux côtés et inclinée ;
 *   03 : visibilité du canthus interne et son couplage au pli épicanthique ;
 *   04 / 05 : têtes entières (graines 23 et 7, de face et lacet 35°, expressions qui ferment l'œil) avec `eyeLidDetail` éteint / 'auto' ;
 *   rapport.json + mesures.md : pixels changés par balayage, contrôles de vérification (géométrie / anatomie / style) et bilan du branchement sur 7 configurations × 15 graines.
 */
const OUT = 'artefacts/eyes-pass30'; mkdirSync(OUT, { recursive: true });
const { BG, cropPng, sheet } = makeKit(OUT);
const idx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const base = (): any => { const e: any = generateExtra2Eye(idx); e.microdetail = null; e.eyebrow = null; e.lids = { ...(e.lids ?? {}), crease: { height: 0.3, depth: 0.7 }, thickness: 0.07, lower: { bulge: 0.5, crease: null }, upper: { bulge: 0.6, visibility: 0.5 } }; delete e.transform; return e; };
const now = base();
const eyeSvg = (e: any, k = 1.8, x = 280, W = 560, H = 480): string => { const r: any = compileScene({ width: W, height: H, background: BG, objects: [{ kind: 'eye', id: 'z', transform: { x, y: 244, scale: k }, ...e }] } as never); if (!r.ok) throw new Error(JSON.stringify(r.issues ?? r.errors)); return r.svg; };
const set = (e: any, patch: any): any => ({ ...e, ...patch });
const PERI = { visibility: 1, volume: 0.6, transition: 0.5, cheekJoin: { shadow: 0.45, lift: 0.3 } };
const comp = (u: number, l: number, f = 0, extra: any = {}): any => set(now, { periocular: PERI, lids: { ...now.lids, compression: { upper: u, lower: l, follow: f } }, ...extra });
const pair = (n: string, a: any, b: any, la: string, lb: string, k = 1.5) => [{ svg: eyeSvg(a, k), label: `${n} — ${la}` }, { svg: eyeSvg(b, k), label: `${n} — ${lb}` }];

// 01 — compression des paupières
const closed = (f: number): any => comp(0, 0, f, { shape: { ...now.shape, openness: 0.5 } });
sheet('01-compression-paupieres.png', [
  ...pair('inférieure (raccord joue)', comp(0, 0), comp(0, 0.5), 'éteinte', '0,5 : 2 plis'), ...pair('inférieure', comp(0, 0.75), comp(0, 1), '0,75 : 3 plis', '1 : 3 plis, bourrelet ×1,5'),
  ...pair('supérieure (peau repoussée)', comp(0, 0), comp(0.5, 0), 'éteinte', '0,5 : 1 pli + cale'), ...pair('supérieure', comp(0.7, 0), comp(1, 0), '0,7 : 2 plis', '1 : 2 plis + cale'),
  ...pair('follow, œil mi-fermé', closed(0), closed(1), 'follow 0', 'follow 1 : plis'), ...pair('follow, œil ouvert', comp(0, 0, 1), comp(0, 0, 0), 'follow 1', 'follow 0 : identique'),
], 330, 283, 4);

// 02 — orbite anatomique
const orb = (o: any, extra: any = {}): any => set(now, { periocular: { visibility: 1, volume: 0.7, transition: 0.5, orbit: o, cheekJoin: null }, ...extra });
const ring = set(now, { periocular: { visibility: 1, volume: 0.7, transition: 0.5, cheekJoin: null } });
const side = (s: string, t: number): any => orb({ brow: 0.9, malar: 0.9 }, { shape: { ...now.shape, outerSide: s, tiltDeg: t } });
sheet('02-orbite-anatomique.png', [
  ...pair('ellipse douce (passe 29) / orbite', ring, orb({ brow: 0.9, malar: 0.9 }), 'ellipse', 'orbite brow 0,9 malar 0,9', 1.1),
  ...pair('brow seul / malar seul', orb({ brow: 1, malar: 0 }), orb({ brow: 0, malar: 1 }), 'arcade + paroi médiale + rebord', 'gouttière + pommette', 1.1),
  ...pair('côté externe à droite, incliné ±14°', side('right', -14), side('right', 14), 'inclinaison −14°', 'inclinaison +14°', 1.1),
  ...pair('côté externe à gauche', side('left', -14), side('left', 14), 'inclinaison −14°', 'inclinaison +14°', 1.1),
], 330, 283, 4);

// 03 — canthus interne : visibilité et épicanthus (gros plan, canthus interne à gauche)
const zi = (e: any): Buffer => cropPng(eyeSvg(e, 4, 560), 1, 0, 80, 440, 330);
const vis = (v: number | null, fold: number): any => set(now, { canthi: { ...now.canthi, inner: { ...(now.canthi?.inner ?? {}), caruncle: 0.9, visibility: v } }, epicanthicFold: { amount: fold, reach: 0.7, curvature: 0.5 } });
sheet('03-canthus-interne-visibilite.png', [
  { img: zi(vis(null, 0)), label: 'visibility null (historique)' }, { img: zi(vis(1, 0)), label: 'visibility 1' }, { img: zi(vis(0.5, 0)), label: 'visibility 0,5' }, { img: zi(vis(0, 0)), label: 'visibility 0 (enfouis)' },
  { img: zi(vis(1, 0.5)), label: '1 + épicanthus 0,5 → effective 0,75' }, { img: zi(vis(1, 1)), label: '1 + épicanthus 1 → effective 0,5' },
], 440, 330, 3);

// 04 / 05 — têtes entières
const head = (seed: number, yaw: number, on: boolean, expr?: string, scale = 1): string => {
  const g = generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 400, scale }, ...(on ? { eyeLidDetail: 'auto' as const } : {}), ...(expr ? { expression: { kind: expr as never, intensity: 1 } } : {}) } as never); (g.objects[0] as any).face = { ...(g.objects[0] as any).face, headPose: { yawDeg: yaw } };
  const r: any = compileScene({ width: 800, height: 800, background: BG, objects: g.objects } as never); if (!r.ok) throw new Error(JSON.stringify(r.errors ?? r.issues)); return r.svg;
};
const heads = ([[23, 0, false, 'neutral'], [23, 0, true, 'neutral'], [7, 35, false, 'neutral'], [7, 35, true, 'neutral'], [23, 0, false, 'smiling'], [23, 0, true, 'smiling'], [7, 0, false, 'drowsy'], [7, 0, true, 'drowsy']] as const)
  .map(([s, y, on, ex]) => ({ img: cropPng(head(s, y, on, ex), 1.4, 200, 260, 400, 330), label: `graine ${s} · lacet ${y}° · ${ex} · eyeLidDetail ${on ? "'auto'" : 'éteint'}` }));
sheet('04-tetes-entieres.png', heads as any, 560, 462, 2);
const whole = (seed: number, on: boolean, expr: string): Buffer => cropPng(head(seed, 0, on, expr), 1.3, 190, 230, 440, 480);
sheet('05-tete-complete.png', [{ img: whole(23, false, 'smiling'), label: 'toute la tête (graine 23, smiling) — éteint' }, { img: whole(23, true, 'smiling'), label: "toute la tête (graine 23, smiling) — eyeLidDetail 'auto'" }], 572, 624, 2);
const bigScale = (on: boolean): Buffer => cropPng(head(23, 0, on, 'smiling', 3), 1, 90, 200, 620, 300);
sheet('06-tete-gros-plan-x3.png', [{ img: bigScale(false), label: 'échelle ×3 (détails fins allumés) — éteint' }, { img: bigScale(true), label: "échelle ×3 — eyeLidDetail 'auto'" }], 620, 300, 1);

// Rapports : balayages, vérification et branchement
const mine = SWEEPS.filter((s) => /^(lids\.compression|periocular\.orbit|canthi\.inner\.visibility)/.test(s.path));
const sweeps = mine.map((s) => ({ param: s.path, lo: s.lo ?? 'absent', hi: s.hi, pixels: sweepResult(s).changed, seuil: s.minPixels ?? 150, zone: s.region }));
const full = EyeSpec.parse({ kind: 'eye', ...comp(0.5, 0.5, 0, { periocular: { ...PERI, orbit: { brow: 0.6, malar: 0.6 } }, canthi: { ...now.canthi, inner: { ...(now.canthi?.inner ?? {}), caruncle: 0.8, visibility: 0.9 } }, epicanthicFold: { amount: 0.4, reach: 0.6, curvature: 0.5 } }), id: 'v' });
const v: any = verifyEye(full); const checks = v.checks.filter((c: any) => /^(compression|orbit|inner-visibility)/.test(c.id)).map((c: any) => ({ id: c.id, couche: c.layer, severite: c.severity, ok: c.ok, valeur: +Number(c.value).toFixed(3) }));
const CFG: [string, any][] = [['échelle 1', {}], ['cel', { eyeFinish: 'cel' }], ['flat', { eyeFinish: 'flat' }], ['×3', { transform: { scale: 3 } }], ['×3 ext4', { transform: { scale: 3 }, eyeSource: 'extended4' }], ['×3 cel', { transform: { scale: 3 }, eyeFinish: 'cel' }], ['×3 flat', { transform: { scale: 3 }, eyeFinish: 'flat' }]];
const wiring = CFG.map(([name, o]) => { let n = 0, err = 0, orph = 0; const FAM = /^(compression|orbit|inner-visibility|tension|upper-edge|lower-edge|lower-profile|lower-contrast|crease-|periocular|cheek|outer-corner|outer-tension|inner-lake|inner-anchor|epicanthus)/;
  for (let seed = 1; seed <= 15; seed++) for (const ob of generateRandomFace(seed * 7919, { ...o, eyeLidDetail: 'auto' }).objects.filter((x: any) => x.kind === 'eye')) { const r = verifyEye(EyeSpec.parse(ob)); n++; err += r.failures.length; orph += r.warnings.filter((c) => FAM.test(c.id)).length; }
  return { config: name, yeux: n, erreurs: err, orphelins_famille_feuilles: orph }; });
writeFileSync(`${OUT}/rapport.json`, JSON.stringify({ balayages: sweeps, verification: checks, branchement: wiring }, null, 1));
const byLayer = (l: string) => checks.filter((c: any) => c.couche === l);
writeFileSync(`${OUT}/mesures.md`, `# Passe 30 — mesures\n\n## Balayages (pixels changés, bas → haut)\n\n| paramètre | bas | haut | pixels | seuil |\n|---|---|---|---|---|\n${sweeps.map((s) => `| ${s.param} | ${JSON.stringify(s.lo)} | ${JSON.stringify(s.hi)} | ${s.pixels} | ${s.seuil} |`).join('\n')}\n\n## Vérification (œil complet, trois couches)\n\n${['geometry', 'anatomy', 'style'].map((l) => `**${l}** : ${byLayer(l).map((c: any) => `${c.id} ${c.ok ? '✓' : '✗ (' + c.severite + ')'}`).join(', ')}`).join('\n\n')}\n\n## Branchement à generateRandomFace (15 graines × 2 yeux)\n\n| configuration | yeux | erreurs | orphelins (famille des feuilles) |\n|---|---|---|---|\n${wiring.map((w) => `| ${w.config} | ${w.yeux} | ${w.erreurs} | ${w.orphelins_famille_feuilles} |`).join('\n')}\n`);
console.log('balayages', sweeps.length, 'sous seuil', sweeps.filter((s) => s.pixels < s.seuil).map((s) => s.param), 'verif', checks.length, 'échecs', checks.filter((c: any) => !c.ok).map((c: any) => `${c.id}:${c.severite}`), 'branchement', JSON.stringify(wiring));
