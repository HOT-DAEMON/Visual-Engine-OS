import { writeFileSync } from 'node:fs';
import { board, cell, cellSvg } from './lib/board';
import { OUT, mix2, OPEN_SMILE, CLOSED, save, type Cell } from './lib/mouth-boards';
import { blob, line, poly } from './lib/overlays-structure';
import { mouthExt, mouthExtDraw, type VarietyLevel } from '../src/face/mouth/ext';
import { mouthGeometry } from '../src/face/mouth';
import { mouthExtAnatomyChecks, mouthExtGeometryChecks } from '../src/verify/mouth-ext';
import { diversity } from './lib/diversity';

/**
 * Artefacts 2/2 : têtes entières, surcouche de vérification, variété à trois niveaux (mesurée sur les images).
 * `npx tsx scripts/artefacts-mouth-ext-2.ts [heads|verif|variety]`
 */
const want = process.argv.slice(2);
const on = (k: string): boolean => !want.length || want.includes(k);
const S = { anatomyEngine: 'structured' };

if (on('heads')) {
  // Têtes ENTIÈRES : identités différentes (graines), tirages « controlled » de la bouche, éclairages et expressions variés.
  const heads: Cell[] = [11, 42, 77, 128, 205, 321, 404, 512].map((seed, i) => {
    const d = mouthExtDraw(seed, 'controlled');
    return { seed, focus: 'face', label: `identité ${seed} · ${(d.mouth.dentition as { family: string }).family} · ${(d.mouth.finish as { preset: string }).preset}`, patch: { ...S, ...d, deform: { expression: { ...d.deform.expression, smile: 0.2 + 0.1 * i } } } } as Cell;
  });
  const t = Date.now();
  const cells = heads.map((s) => ({ ...cell({ ...s, patch: s.patch }, 300, 420), label: s.label }));
  writeFileSync(`${OUT}/09-tetes-entieres.png`, board('Têtes entières : 8 identités, bouche étendue (tirages « controlled »)', cells, 4, 300, 420));
  console.log(`09-tetes-entieres.png  ${((Date.now() - t) / 1000).toFixed(0)} s`);
}

if (on('verif')) {
  // Surcouche de vérification : la géométrie calculée, exposée (régions des lèvres, cavité, dents numérotées, langue) + verdict des contrôles.
  const spec = (label: string, patch: Record<string, unknown>) => ({ label, focus: 'mouth' as const, patch: { ...S, ...patch }, overlay: undefined as never });
  const cases: [string, Record<string, unknown>][] = [
    ['lèvres : régions + bords', mix2(CLOSED, { lips: { mode: 'detailed', roll: 0.3, cleft: { amount: 0.5, offset: 0.4 } } }, {})],
    ['dents (vert droite, orange gauche) + cavité', mix2(OPEN_SMILE, { dentition: { mode: 'individual', family: 'natural', missing: [3] }, oral: { mode: 'anatomical' } })],
    ['dents requin + langue tordue', mix2(OPEN_SMILE, { dentition: { mode: 'individual', family: 'shark' }, oral: { mode: 'anatomical', tongue: { twist: 1, curl: 1, lift: 0.8 } } })],
  ];
  const out = cases.map(([label, patch]) => {
    const probe = cellSvg({ seed: 321, focus: 'mouth', patch: { ...S, ...patch }, label: '' }, 380, 300).meta;
    const base = mouthGeometry(probe.params, probe.lm);
    const ext = mouthExt(probe.params, probe.lm, base, probe.nose);
    const ctx = { p: probe.params, lm: probe.lm, nose: probe.nose, base, ext };
    const checks = [...mouthExtGeometryChecks(ctx), ...mouthExtAnatomyChecks(ctx)];
    const bad = checks.filter((c) => !c.ok);
    const overlay = (m: typeof probe): string => {
      const parts: string[] = [line(m, base.cavity, '#00e5ff', 1.4)];
      if (ext.lips) { const R = ext.lips.regions; parts.push(poly(m, R.upper.left, '#ff5a5a', 0.25), poly(m, R.upper.center, '#5aff7a', 0.28), poly(m, R.upper.right, '#5a8aff', 0.25), poly(m, R.lower.center, '#ffd45a', 0.2), line(m, ext.lips.vermilion.upperBorder, '#ffffff', 1), line(m, ext.lips.vermilion.lowerBorder, '#ffffff', 1), ...(ext.lips.cleft ? [poly(m, ext.lips.cleft.fissure, '#ff00aa', 0.4)] : [])); }
      for (const t of [...(ext.dentition?.upper ?? []), ...(ext.dentition?.lower ?? [])]) parts.push(poly(m, t.poly, t.slot < 0 ? '#ff9a3c' : '#3cff9a', 0.3), line(m, t.poly, '#ffffff', 0.8));
      if (ext.oral?.tongue) parts.push(poly(m, ext.oral.tongue.body, '#ff4d9a', 0.3), line(m, ext.oral.tongue.groove, '#ffffff', 1.2, '3 3'));
      if (ext.oral?.palate) parts.push(poly(m, ext.oral.palate.poly, '#9a7aff', 0.25));
      if (ext.oral?.tongue) for (const b of ext.oral.tongue.papillae.slice(0, 0)) parts.push(blob(m, b, '#fff'));
      return parts.join('');
    };
    return { ...cell({ seed: 321, focus: 'mouth', patch: { ...S, ...patch }, overlay, label: '' }, 380, 300), label: `${label} — ${checks.length} contrôles, ${bad.length} échec(s)` };
  });
  void spec;
  writeFileSync(`${OUT}/10-verification-surcouche.png`, board('Vérification : géométrie calculée (cyan cavité · vert/orange dents · rose langue · violet palais)', out, 3, 380, 300));
  console.log('10-verification-surcouche.png');
}

if (on('variety')) {
  const N = 40;
  const report: Record<string, unknown>[] = [];
  const levels: VarietyLevel[] = ['controlled', 'combinatorial', 'experimental'];
  const svgs: Record<string, string[]> = {};
  for (const lv of levels) {
    const specs: Cell[] = Array.from({ length: N }, (_, i) => { const d = mouthExtDraw(1000 + i, lv); return { seed: 321, focus: 'mouth', label: `${lv} #${i}`, patch: { ...S, ...d } } as Cell; });
    const rs = specs.map((s) => cellSvg(s, 200, 150));
    svgs[lv] = rs.map((r) => r.svg);
    const probes = rs.map((r) => r.meta);
    let errors = 0, warns = 0;
    for (const m of probes) { const b = mouthGeometry(m.params, m.lm); const e = mouthExt(m.params, m.lm, b, m.nose); const ch = [...mouthExtGeometryChecks({ p: m.params, lm: m.lm, nose: m.nose, base: b, ext: e }), ...mouthExtAnatomyChecks({ p: m.params, lm: m.lm, nose: m.nose, base: b, ext: e })]; errors += ch.filter((c) => !c.ok && c.severity === 'error').length; warns += ch.filter((c) => !c.ok && c.severity === 'warn').length; }
    const d = diversity(svgs[lv] as string[]);
    report.push({ level: lv, samples: N, ...d, verifyErrors: errors, verifyWarnings: warns });
    save(`11-variete-${lv}`, `Variété « ${lv} » : ${N} tirages, ${(d.meanPairwise).toFixed(1)} de distance moyenne (0–255)`, specs.slice(0, 24), 6, 250, 190);
  }
  // Référence : la population HISTORIQUE (seuls les paramètres d'avant : épaisseurs, largeur, courbure, ouverture, dents, gencive, langue, expression).
  const LEG = ['upperLip', 'lowerLip', 'width', 'curve', 'open', 'cornerAsym', 'lineWave', 'gums', 'tongue', 'cavity', 'cupid'];
  const legacy = Array.from({ length: N }, (_, i) => { const d = mouthExtDraw(1000 + i, 'combinatorial'); return cellSvg({ seed: 321, focus: 'mouth', label: '', patch: { ...S, mouth: Object.fromEntries(Object.entries(d.mouth).filter(([k]) => LEG.includes(k))), deform: d.deform } } as Cell, 200, 150).svg; });
  report.unshift({ level: 'historique (référence)', samples: N, ...diversity(legacy), verifyErrors: 0, verifyWarnings: 0 });
  writeFileSync(`${OUT}/variete-mesures.json`, JSON.stringify(report, null, 2));
  console.log(report.map((r) => `${r.level}: moy ${(r.meanPairwise as number).toFixed(1)} · plus proche voisin min ${(r.minNearest as number).toFixed(1)} · quasi-doublons ${r.nearDuplicates} · erreurs ${r.verifyErrors}`).join('\n'));
}

if (on('expressions')) {
  // Intégration avec la grammaire d'expressions EXISTANTE (sourire, grimace, colère, surprise, dégoût, dédain, « ooh ») : la bouche étendue suit l'ouverture
  // et les déformations sans perdre ses dents ni sa langue. Ce n'est PAS la nouvelle grammaire expressive (T4, non faite).
  const X: [string, Record<string, number>][] = [['sourire large', { smile: 1 }], ['sourire retenu', { smile: 0.35 }], ['grimace', { grimace: 1 }], ['colère', { anger: 1 }], ['surprise', { surprise: 1 }], ['dégoût', { disgust: 1 }], ['dédain', { disdain: 1 }], ['« ooh »', { ooh: 1 }]];
  const base = { dentition: { mode: 'individual', family: 'natural' }, oral: { mode: 'anatomical' }, lips: { mode: 'detailed' }, aperture: { span: 0.9 }, gums: 0.7, tongue: 0.7 };
  const cells = X.map(([label, e]) => ({ seed: 321, focus: 'mouth', label, patch: { ...S, mouth: { open: e.surprise || e.ooh ? 0.7 : 0.45, ...base }, deform: { expression: e } } }) as Cell);
  save('12-expressions-integration', 'Intégration : les 7 axes d\'expression existants avec dents, langue et lèvres détaillées', cells, 4, 300, 230);
}

if (on('dentition100')) {
  // 100 configurations de dentition (graines fixes 2000…2099) : 9 familles × paramètres indépendants tirés dans le flux dérivé « combinatorial », bouche ouverte.
  const cells = Array.from({ length: 100 }, (_, i) => { const d = mouthExtDraw(2000 + i, 'combinatorial'); const m = d.mouth as Record<string, unknown>; return { seed: 321, focus: 'mouth', label: `#${i} ${(m.dentition as { family: string }).family}`, patch: { ...S, mouth: { ...m, open: 0.85, gums: 0.8, repr: { mode: 'volumetric' }, lips: { mode: 'detailed' } }, deform: { expression: { smile: 0.8 } } } } as Cell; });
  const t = Date.now();
  writeFileSync(`${OUT}/13-dentition-100.png`, board('Dentition : 100 configurations (graines fixes 2000-2099)', cells.map((s) => ({ ...cell(s, 190, 130), label: s.label })), 10, 190, 130));
  console.log(`13-dentition-100.png  ${((Date.now() - t) / 1000).toFixed(0)} s`);
}
