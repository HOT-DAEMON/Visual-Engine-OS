import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace } from '../src';
import { mulberry32 } from '../src/core/prng';
import { applyIrisPreset, extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { lidDetailPatch } from '../src/generation/eye-lid-detail';
import { pruneLidDetail } from '../src/generation/eye-lid-prune';
import { PHOTO2_IRIS_FAMILIES, photoIrisFamily2 } from '../src/generation/eye-iris-families-photo2';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { makeKit } from './lib/artefacts-kit';
import { SWEEPS, sweepResult } from './lib/eye-param-sweeps';

/**
 * Artefacts de la PASSE 31 : `npx tsx scripts/artefacts-eyes-pass31.ts` (la planche 01 de mesure vient de `python3 scripts/py/annotate_measures.py`).
 *   02 : marge orbitaire osseuse (`periocular.orbit.margin` 0 / 0,4 / 0,8, avec et sans zones douces) ;
 *   03 : plis de compression aux distances MESURÉES (inférieur 0,5 / 1, supérieur 0,5 / 1) ;
 *   04 : lisibilité à l'échelle : un même œil de 140 à 25 px de large (plancher de trait, plis omis puis élagués) ;
 *   05 / 06 : têtes entières à l'échelle 1 avec `eyeLidDetail` éteint / 'auto' (visage + gros plans ×6) ;
 *   07 : les 5 familles d'iris photo (dont emerald et ice) avec le détail palpébral posé par le générateur + élagage ;
 *   rapport.json + mesures.md : balayages, contrôles de vérification (géométrie / anatomie / style), branchement 7 configurations × 15 graines.
 */
const OUT = 'artefacts/eyes-pass31'; mkdirSync(OUT, { recursive: true });
const { BG, cropPng, sheet } = makeKit(OUT);
const idx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const base = (): any => { const e: any = generateExtra2Eye(idx); e.microdetail = null; e.eyebrow = null; e.lids = { ...(e.lids ?? {}), crease: { height: 0.25, depth: 0.7 }, thickness: 0.07, lower: { bulge: 0.3, crease: null }, upper: { bulge: 0.6, visibility: 0.5 } }; delete e.transform; return e; };
const now = base();
const eyeSvg = (e: any, k = 1.1, x = 280, W = 560, H = 480): string => { const r: any = compileScene({ width: W, height: H, background: BG, objects: [{ kind: 'eye', id: 'z', transform: { x, y: 244, scale: k }, ...e }] } as never); if (!r.ok) throw new Error(JSON.stringify(r.issues ?? r.errors)); return r.svg; };
const set = (e: any, patch: any): any => ({ ...e, ...patch });
const peri = (margin: number, soft = 0.6): any => ({ visibility: 1, volume: 0.7, transition: 0.5, orbit: { brow: soft, malar: soft, margin }, cheekJoin: { shadow: 0.35, lift: 0.3 } });
const withPeri = (margin: number, soft?: number, extra: any = {}): any => set(now, { periocular: peri(margin, soft), ...extra });

// 02 — marge orbitaire osseuse
sheet('02-marge-orbitaire.png', [
  { svg: eyeSvg(withPeri(0, 0)), label: 'sans orbite' }, { svg: eyeSvg(withPeri(0)), label: 'zones douces seules (passe 30)' }, { svg: eyeSvg(withPeri(0.4)), label: 'zones douces + marge 0,4' },
  { svg: eyeSvg(withPeri(0.8)), label: 'zones douces + marge 0,8' }, { svg: eyeSvg(withPeri(0.8, 0)), label: 'marge 0,8 seule (sans zones douces)' }, { svg: eyeSvg(withPeri(0.6, 0.6, { lids: { ...now.lids, crease: { height: 0.5, depth: 0.7 } } })), label: 'pli haut 0,5 : la bande s’amincit' },
], 330, 283, 3);

// 03 — plis de compression (distances mesurées)
const comp = (u: number, l: number): any => set(withPeri(0.4), { lids: { ...now.lids, compression: { upper: u, lower: l, follow: 0 } } });
sheet('03-compression-mesuree.png', [
  { svg: eyeSvg(comp(0, 0), 1.3), label: 'éteinte' }, { svg: eyeSvg(comp(0, 0.5), 1.3), label: 'inférieure 0,5' }, { svg: eyeSvg(comp(0, 1), 1.3), label: 'inférieure 1' },
  { svg: eyeSvg(comp(0.5, 0), 1.3), label: 'supérieure 0,5' }, { svg: eyeSvg(comp(1, 0), 1.3), label: 'supérieure 1 (pas mesuré 0,08 w)' }, { svg: eyeSvg(comp(1, 1), 1.3), label: 'les deux à 1' },
], 330, 283, 3);

// 04 — lisibilité à l'échelle : largeur d'œil 140 / 90 / 60 / 40 / 25 px (même œil)
const e04 = set(withPeri(0.5), { lids: { ...now.lids, compression: { upper: 0.8, lower: 0.8, follow: 0 } } }); const w04 = (e04 as any).shape.width;
const sized = [140, 90, 60, 40, 25].map((px) => { const k = px / w04; return { img: cropPng(eyeSvg(e04, k, 120, 240, 488), 4, 0, 179, 240, 130), label: `œil de ${px} px de large (×4 pour la lecture)` }; });
sheet('04-lisibilite-echelle.png', sized as any, 480, 260, 2);

// 05 / 06 — têtes à l'échelle 1
const head = (seed: number, on: boolean, expr: string, scale = 1): string => {
  const g = generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 400, scale }, ...(on ? { eyeLidDetail: 'auto' as const } : {}), expression: { kind: expr as never, intensity: 1 } } as never);
  const r: any = compileScene({ width: 800, height: 800, background: BG, objects: g.objects } as never); if (!r.ok) throw new Error(JSON.stringify(r.errors ?? r.issues)); return r.svg;
};
const whole = (seed: number, on: boolean, expr: string): Buffer => cropPng(head(seed, on, expr), 1.3, 190, 150, 420, 560);
sheet('05-tete-complete.png', [7, 23].flatMap((s) => [false, true].map((on) => ({ img: whole(s, on, s === 7 ? 'drowsy' : 'smiling'), label: `graine ${s} ${s === 7 ? 'drowsy' : 'smiling'} — ${on ? "eyeLidDetail 'auto'" : 'éteint'}` }))) as any, 546, 728, 4);
sheet('06-tete-gros-plan-x6.png', [[7, 'drowsy'], [23, 'smiling']].flatMap(([s, ex]) => [false, true].map((on) => ({ img: cropPng(head(s as number, on, ex as string), 6, 235, 325, 150, 110), label: `x6 graine ${s} ${ex} — ${on ? "'auto'" : 'éteint'}` }))) as any, 450, 330, 2);

// 07 — familles d'iris photo, détail palpébral par le générateur + élagage (emerald et ice compris)
const famRows = PHOTO2_IRIS_FAMILIES.map((fam, i) => {
  const e: any = applyIrisPreset(generateExtra2Eye(idx) as never, photoIrisFamily2(fam as never, mulberry32(7 + i)), 'almond', false); e.eyebrow = null; e.microdetail = e.microdetail ?? null;
  const px = e.shape.width * 1.2; const patched = pruneLidDetail({ ...e, ...lidDetailPatch(100 + i, 'shaded', e, px, 0.5) } as never, { transform: { scale: 1.2, x: 0, y: 0, rotationDeg: 0 } });
  const v: any = verifyEye(EyeSpec.parse({ ...patched.eye, id: 'v', transform: { scale: 1.2, x: 0, y: 0, rotationDeg: 0 } }));
  return { fam, svg: eyeSvg(patched.eye as any, 1.2), pruned: patched.pruned, erreurs: v.failures.length, avertissements: v.warnings.map((c: any) => c.id) };
});
sheet('07-familles-iris.png', famRows.map((r) => ({ svg: r.svg, label: `${r.fam} — erreurs ${r.erreurs}, avertissements ${r.avertissements.length}` })), 330, 283, 3);

// Rapports
const mine = SWEEPS.filter((s) => /^(periocular\.orbit\.margin|lids\.compression|periocular\.orbit)/.test(s.path));
const sweeps = mine.map((s) => ({ param: s.path, lo: s.lo ?? 'absent', hi: s.hi, pixels: sweepResult(s).changed, seuil: s.minPixels ?? 150, zone: s.region }));
const full = EyeSpec.parse({ kind: 'eye', ...set(comp(0.5, 0.5), { periocular: peri(0.5) }), id: 'v', transform: { scale: 1.2, x: 0, y: 0, rotationDeg: 0 } });
const v: any = verifyEye(full); const checks = v.checks.filter((c: any) => /^(margin|compression)/.test(c.id)).map((c: any) => ({ id: c.id, couche: c.layer, severite: c.severity, ok: c.ok, valeur: +c.value.toFixed(4), limite: +c.limit.toFixed(4) }));
const CFG: [string, any][] = [['échelle 1', {}], ['cel', { eyeFinish: 'cel' }], ['flat', { eyeFinish: 'flat' }], ['×3', { transform: { scale: 3 } }], ['×3 ext4', { transform: { scale: 3 }, eyeSource: 'extended4' }], ['×3 cel', { transform: { scale: 3 }, eyeFinish: 'cel' }], ['×3 flat', { transform: { scale: 3 }, eyeFinish: 'flat' }]];
const FAM = /^(compression|margin|orbit|inner-visibility|tension|upper-edge|lower-edge|lower-profile|lower-contrast|crease-|periocular|cheek|outer-corner|outer-tension|inner-lake|inner-anchor|epicanthus)/;
const wiring = CFG.map(([name, o]) => { let n = 0, err = 0, orph = 0, comp31 = 0, mar = 0;
  for (let seed = 1; seed <= 15; seed++) for (const ob of generateRandomFace(seed * 7919, { ...o, eyeLidDetail: 'auto' }).objects.filter((x: any) => x.kind === 'eye')) { const r = verifyEye(EyeSpec.parse(ob)); n++; err += r.failures.length; orph += r.warnings.filter((c) => FAM.test(c.id)).length; if ((ob as any).lids?.compression) comp31++; if ((ob as any).periocular?.orbit?.margin > 0) mar++; }
  return { config: name, yeux: n, erreurs: err, orphelins_famille_feuilles: orph, avec_compression: comp31, avec_marge: mar }; });
const measures = JSON.parse(readFileSync('references/eyes/measures-periocular.json', 'utf8')).aggregate;
writeFileSync(`${OUT}/rapport.json`, JSON.stringify({ mesures_references: measures, balayages: sweeps, verification: checks, familles_iris: famRows.map(({ fam, pruned, erreurs, avertissements }) => ({ fam, pruned, erreurs, avertissements })), branchement: wiring }, null, 1));
const row = (c: any): string => `| ${c.id} | ${c.couche} | ${c.severite} | ${c.ok ? 'ok' : 'SIGNALÉ'} | ${c.valeur} | ${c.limite} |`;
writeFileSync(`${OUT}/mesures.md`, `# Passe 31 — mesures\n\n## Constantes mesurées sur les références (médianes, en largeur d'ouverture)\n\n${Object.entries(measures.median_w).map(([k, x]) => `- ${k} = ${x} (n = ${(measures.n as any)[k]}${(measures.adopted as string[]).includes(k) ? ', ADOPTÉE' : ', non branchée'})`).join('\n')}\n\n${measures.note}\n\n## Balayages (pixels changés, bas → haut)\n\n| paramètre | bas | haut | pixels | seuil |\n|---|---|---|---|---|\n${sweeps.map((s) => `| ${s.param} | ${s.lo} | ${s.hi} | ${s.pixels} | ${s.seuil} |`).join('\n')}\n\n## Vérification (œil avec marge 0,5 + compression 0,5 / 0,5)\n\n| règle | couche | gravité | état | valeur | limite |\n|---|---|---|---|---|---|\n${checks.map(row).join('\n')}\n\n## Branchement generateRandomFace (eyeLidDetail 'auto', 15 graines)\n\n| config | yeux | erreurs | orphelins | avec compression | avec marge |\n|---|---|---|---|---|---|\n${wiring.map((w) => `| ${w.config} | ${w.yeux} | ${w.erreurs} | ${w.orphelins_famille_feuilles} | ${w.avec_compression} | ${w.avec_marge} |`).join('\n')}\n\n## Familles d'iris (emerald et ice inclus)\n\n${famRows.map((r) => `- ${r.fam} : erreurs ${r.erreurs}, avertissements ${r.avertissements.length ? r.avertissements.join(', ') : 'aucun'}, élagué ${r.pruned.length ? r.pruned.join(', ') : 'rien'}`).join('\n')}\n`);
console.log('balayages', sweeps.length, 'sous seuil', sweeps.filter((s) => s.pixels < s.seuil).map((s) => s.param), 'verif', checks.length, 'signalés', checks.filter((c: any) => !c.ok).map((c: any) => c.id), 'wiring', JSON.stringify(wiring));
