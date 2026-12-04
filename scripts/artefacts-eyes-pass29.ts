import { mkdirSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace } from '../src';
import { verifyEye } from '../src/verify/eye';
import { famEye } from './eye-refs/calibrate-atoms-lib';
import { makeKit } from './lib/artefacts-kit';
import { SWEEPS, sweepResult } from './lib/eye-param-sweeps';

/**
 * Artefacts de la PASSE 29 : `npx tsx scripts/artefacts-eyes-pass29.ts`.
 *   01 : tension des paupières, bords libres, pli partiel (longueur, continuité) — éteint / allumé, même œil ;
 *   02 : enveloppe périoculaire (volume, transition) et raccord paupière-joue (ombre, bombement) ;
 *   03 : canthi (position, profondeur, visibilité, tension) et courbure de l'épicanthus, gros plans ;
 *   04 : têtes entières (graines 23 et 7, de face et lacet 35°) avec toutes les feuilles de la passe 29 éteintes / allumées ;
 *   rapport.json + mesures.md : pixels changés par balayage (preuve de consommation) et contrôles de vérification géométrie / anatomie / style.
 */
const OUT = 'artefacts/eyes-pass29'; mkdirSync(OUT, { recursive: true });
const { BG, cropPng, sheet } = makeKit(OUT);
const now: any = famEye('emerald-facets' as never);
const eyeSvg = (e: any, k = 1.8, x = 280, W = 560, H = 480): string => { const r: any = compileScene({ width: W, height: H, background: BG, objects: [{ kind: 'eye', id: 'z', transform: { x, y: 244, scale: k }, ...e, eyebrow: null }] } as never); if (!r.ok) throw new Error(r.issues.join()); return r.svg; };
const lids = (e: any, l: any): any => ({ ...e, lids: { ...(e.lids ?? {}), ...l } });
const peri = (e: any, p: any): any => ({ ...e, periocular: { visibility: 1, volume: 0.6, transition: 0.5, cheekJoin: null, ...p } });
const canthi = (e: any, inner: any, outer: any): any => ({ ...e, canthi: { inner: { ...(e.canthi?.inner ?? {}), ...inner }, outer: { ...(e.canthi?.outer ?? {}), ...outer } } });
const crease = (e: any, c: any): any => lids(e, { crease: { height: 0.3, depth: 0.75, ...c } });
const pair = (n: string, a: any, b: any, la: string, lb: string, k = 1.8) => [{ svg: eyeSvg(a, k), label: `${n} — ${la}` }, { svg: eyeSvg(b, k), label: `${n} — ${lb}` }];

// 01 — tension, bords libres, pli partiel
const up = (t: number): any => lids(crease(now, {}), { upper: { bulge: 1, visibility: 0.8 }, tension: { upper: t, lower: 0 } });
const lo = (t: number): any => lids(crease(now, {}), { lower: { bulge: 0.8, crease: { visibility: 0.8, curvature: 0.6, softness: 0.3, segments: 1 } }, tension: { upper: 0, lower: t } });
const edge = (e: any): any => lids(crease(now, { height: 0 }), { edge: e });
sheet('01-tension-bords-pli.png', [
  ...pair('01B tension haute', up(-0.9), up(0.9), 'relâchée −0,9', 'tendue +0,9'),
  ...pair('01C tension basse', lo(-0.9), lo(0.9), 'relâchée −0,9', 'tendue +0,9'),
  ...pair('bord sup. netteté', edge({ upperSharpness: 1 }), edge({ upperSharpness: 0.1 }), '1 (net)', '0,1 (estompé)', 2.4),
  ...pair('bord inf. profil', edge({ lowerProfile: 0, lowerContrast: 0.9 }), edge({ lowerProfile: 1, lowerContrast: 0.9 }), '0', '1', 2.4),
  ...pair('pli : longueur', crease(now, { span: 1 }), crease(now, { span: 0.5 }), 'span 1', 'span 0,5'),
  ...pair('pli : continuité', crease(now, { continuity: 1 }), crease(now, { continuity: 0 }), '1 (continu)', '0 (4 tronçons)'),
], 340, 292, 4);

// 02 — enveloppe périoculaire et raccord paupière-joue
const full = lids(now, { lower: { bulge: 0.5, crease: {} } });
sheet('02-perioculaire-joue.png', [
  ...pair('volume', peri(full, { volume: 0 }), peri(full, { volume: 1 }), '0', '1', 1.1),
  ...pair('transition (volume 0,8)', peri(full, { volume: 0.8, transition: 0 }), peri(full, { volume: 0.8, transition: 1 }), '0 (net)', '1 (étalé)', 1.1),
  ...pair('raccord joue : ombre', peri(full, { volume: 0, cheekJoin: { shadow: 0, lift: 0 } }), peri(full, { volume: 0, cheekJoin: { shadow: 1, lift: 0 } }), '0', '1', 1.1),
  ...pair('raccord joue : bombement', peri(full, { volume: 0, cheekJoin: { shadow: 0, lift: 0 } }), peri(full, { volume: 0, cheekJoin: { shadow: 0, lift: 1 } }), '0', '1', 1.1),
  ...pair('tout ensemble', full, peri(full, { volume: 0.7, transition: 0.6, cheekJoin: { shadow: 0.6, lift: 0.5 } }), 'éteint', 'allumé', 1.1),
], 330, 283, 4);

// 03 — canthi et épicanthus (gros plans : canthus interne à gauche, externe à droite)
const zi = (e: any): Buffer => cropPng(eyeSvg(e, 4, 560), 1, 0, 80, 440, 330);
const zo = (e: any): Buffer => cropPng(eyeSvg(e, 4, -60), 1, 120, 80, 440, 330);   // œil décalé : le canthus externe tombe à x ≈ 420, dans le cadre
const nocar = (e: any): any => canthi(e, { caruncle: 0.7 }, {});
sheet('03-canthi-epicanthus.png', [
  { img: zi(canthi(nocar(now), { position: -1 }, {})), label: '02A position −1 (fond du canthus)' }, { img: zi(canthi(nocar(now), { position: 1 }, {})), label: '02A position +1 (vers le globe)' },
  { img: zi(canthi(nocar(now), { depth: 0 }, {})), label: '02A profondeur 0' }, { img: zi(canthi(nocar(now), { depth: 1 }, {})), label: '02A profondeur 1 (lac lacrymal)' },
  { img: zo(canthi(now, {}, { visibility: 0 })), label: '02B visibilité 0' }, { img: zo(canthi(now, {}, { visibility: 1 })), label: '02B visibilité 1 (commissure)' },
  { img: zo(canthi(now, {}, { roundness: 0.6, tension: 0 })), label: '02B tension 0 (arrondi 0,6)' }, { img: zo(canthi(now, {}, { roundness: 0.6, tension: 0.9 })), label: '02B tension 0,9 (coin tendu)' },
  { img: zi({ ...now, epicanthicFold: { amount: 0.9, reach: 0.8, curvature: 0 } }), label: 'épicanthus courbure 0' }, { img: zi({ ...now, epicanthicFold: { amount: 0.9, reach: 0.8, curvature: 1 } }), label: 'épicanthus courbure 1' },
], 440, 330, 2);

// 04 — têtes entières, toutes les feuilles allumées
const ON = (e: any): any => ({
  ...e,
  lids: { ...(e.lids ?? {}), crease: { ...(e.lids?.crease ?? {}), span: 0.85, continuity: 0.85 }, upper: { bulge: 0.5, visibility: 0.4 }, lower: { bulge: 0.45, crease: {} }, tension: { upper: 0.3, lower: -0.2 }, edge: { upperSharpness: 0.7, lowerProfile: 0.4, lowerContrast: 0.65 } },
  periocular: { visibility: 1, volume: 0.55, transition: 0.6, cheekJoin: { shadow: 0.45, lift: 0.35 } },
  canthi: { inner: { ...(e.canthi?.inner ?? {}), position: 0.2, depth: 0.4 }, outer: { ...(e.canthi?.outer ?? {}), visibility: 0.4, tension: 0.3 } },
  epicanthicFold: { ...(e.epicanthicFold ?? {}), curvature: 0.65 },
});
const head = (seed: number, yaw: number, on: boolean): string => {
  const g = generateRandomFace(seed, { id: 'f0', transform: { x: 400, y: 400, scale: 1 } } as never); (g.objects[0] as any).face = { ...(g.objects[0] as any).face, headPose: { yawDeg: yaw } };
  const objs = (g.objects as any[]).map((o) => (o.kind === 'eye' && on ? ON(o) : o));
  const r: any = compileScene({ width: 800, height: 800, background: BG, objects: objs } as never); if (!r.ok) throw new Error(JSON.stringify(r.errors ?? r.issues)); return r.svg;
};
const heads = [[23, 0, false], [23, 0, true], [7, 35, false], [7, 35, true]].map(([s, y, on]) => ({ img: cropPng(head(s as number, y as number, on as boolean), 1.4, 200, 260, 400, 330), label: `graine ${s} · lacet ${y}° · feuilles 29 ${on ? 'allumées' : 'éteintes'}` }));
sheet('04-tetes-entieres.png', heads as any, 560, 462, 2);
const wholeHead = (seed: number, on: boolean): Buffer => cropPng(head(seed, 0, on), 1.3, 190, 230, 440, 480);
sheet('05-tete-complete.png', [{ img: wholeHead(23, false), label: 'toute la tête (graine 23) — éteintes' }, { img: wholeHead(23, true), label: 'toute la tête (graine 23) — feuilles 29 allumées' }], 572, 624, 2);

// Rapports : balayages (pixels changés lo -> hi) et contrôles de vérification de la passe 29
const mine = SWEEPS.filter((s) => /^(lids\.(tension|edge)|lids\.crease\.(span|continuity)|periocular|canthi\.inner\.(position|depth)|canthi\.outer\.(visibility|tension)|epicanthicFold\.curvature)/.test(s.path));
const sweeps = mine.map((s) => ({ param: s.path, lo: s.lo ?? 'absent', hi: s.hi, pixels: sweepResult(s).changed, seuil: s.minPixels ?? 150, zone: s.region }));
const fullEye = ON({ ...now, kind: 'eye', id: 'v', shape: { ...now.shape, width: 240, height: 140 } });
const v: any = verifyEye(fullEye); const ids = /^(tension-|crease-|upper-edge|lower-edge|lower-profile|lower-contrast|periocular-|cheek-|inner-anchor|inner-lake|outer-corner|outer-tension|epicanthus-)/;
const checks = v.checks.filter((c: any) => ids.test(c.id)).map((c: any) => ({ id: c.id, couche: c.layer, severite: c.severity, ok: c.ok, valeur: +Number(c.value).toFixed(3) }));
writeFileSync(`${OUT}/rapport.json`, JSON.stringify({ balayages: sweeps, verification: checks }, null, 1));
const byLayer = (l: string) => checks.filter((c: any) => c.couche === l);
writeFileSync(`${OUT}/mesures.md`, `# Passe 29 — mesures\n\n## Balayages (pixels changés, bas → haut)\n\n| paramètre | bas | haut | pixels | seuil |\n|---|---|---|---|---|\n${sweeps.map((s) => `| ${s.param} | ${JSON.stringify(s.lo)} | ${JSON.stringify(s.hi)} | ${s.pixels} | ${s.seuil} |`).join('\n')}\n\n## Vérification (œil complet, toutes les feuilles allumées)\n\n| couche | contrôles | en échec (error) | avertissements |\n|---|---|---|---|\n${['geometry', 'anatomy', 'style'].map((l) => `| ${l} | ${byLayer(l).length} | ${byLayer(l).filter((c: any) => !c.ok && c.severite !== 'warn').length} | ${byLayer(l).filter((c: any) => !c.ok && c.severite === 'warn').length} |`).join('\n')}\n`);
console.log('balayages', sweeps.length, 'sous seuil', sweeps.filter((s) => s.pixels < s.seuil).map((s) => s.param), 'verif', checks.length, 'échecs', checks.filter((c: any) => !c.ok).map((c: any) => `${c.id}:${c.severite}`));
