/**
 * Preuves de la diversité du pipeline principal → `artefacts/face-diversity/`.
 * Usage : `npx tsx scripts/artefacts-face-diversity.ts [planches|visibilite|frequences]` (sans argument : tout).
 *  - planches   : têtes entières, ancien tirage (`diversity: null`) puis nouveau, mêmes graines, traits écrits sous chaque visage ;
 *  - visibilite : pour chaque trait, part des visages qui le portent sur lesquels l'image CHANGE quand on le retire ;
 *  - frequences : part des visages tirés qui portent chaque trait.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { compileScene, generateRandomFace } from '../src';
import type { FaceFeatures } from '../src/generation/face-diversity';
import { board } from './lib/board';
import { rasterPixels, rasterPng } from './lib/raster';

const OUT = 'artefacts/face-diversity';
mkdirSync(OUT, { recursive: true });
const only = process.argv[2];
const want = (k: string): boolean => !only || only === k;

const TRAITS = ['sculptedChin', 'cleftChin', 'chinDimple', 'chinGroove', 'doubleChin', 'chinDeviation', 'prognathicChin', 'recedingChin', 'deepMentolabial', 'fleshyChin', 'jowls', 'detailedLips', 'lipColor', 'fantasyEars', 'richEyes'] as const;
type Trait = (typeof TRAITS)[number];
const SHORT: Record<Trait, string> = { sculptedChin: 'menton', cleftChin: 'fente', chinDimple: 'fossette', chinGroove: 'sillon', doubleChin: 'double', chinDeviation: 'dévié', prognathicChin: 'galoche', recedingChin: 'fuyant', deepMentolabial: 'pli', fleshyChin: 'houppe', jowls: 'bajoues', detailedLips: 'lèvres', lipColor: 'fard', fantasyEars: 'oreilles', richEyes: 'yeux' };

const W = 800, H = 900;
const svgOf = (seed: number, diversity?: Partial<FaceFeatures> | null): { svg: string; features: FaceFeatures | null } => {
  const f = generateRandomFace(seed, diversity === undefined ? {} : { diversity });
  const host = { ...f.objects[0]!, transform: { x: W / 2, y: H * 0.47 } };
  const r = compileScene({ width: W, height: H, background: '#3b4157', objects: [host, ...f.objects.slice(1)] } as never);
  if (!r.ok) throw new Error(r.issues.join('\n'));
  return { svg: r.svg, features: f.features };
};

if (want('planches')) {
  const small = (svg: string): Buffer => rasterPng(svg.replace(`width="${W}" height="${H}"`, 'width="320" height="360"'));
  const label = (seed: number, f: FaceFeatures | null): string => {
    if (!f) return `${seed}`;
    const on = TRAITS.filter((t) => f[t] && t !== 'sculptedChin' && t !== 'richEyes').map((t) => SHORT[t]);
    return `${seed} ${f.faceType ?? ''} ${f.persona ? (f.persona.sex === 'female' ? 'F' : 'H') + f.persona.age : ''} ${f.sculptedChin ? '●' : '○'} ${on.join(' ')}`.slice(0, 46);
  };
  for (const [name, title, diversity, first] of [['01-avant', 'Ancien tirage (diversity: null), graines 1 à 24', null, 1], ['02-apres', 'Nouveau tirage, graines 1 à 24 (● menton sculpté)', undefined, 1], ['03-apres-suite', 'Nouveau tirage, graines 25 à 48', undefined, 25]] as const) {
    const cells = Array.from({ length: 24 }, (_, i) => {
      const s = svgOf(first + i, diversity);
      return { png: small(s.svg), label: label(first + i, s.features) };
    });
    writeFileSync(`${OUT}/${name}.png`, board(title, cells, 6, 320, 360));
    console.log(name);
  }
}

if (want('frequences')) {
  const N = 600;
  const count = new Map<string, number>();
  const add = (k: string): void => void count.set(k, (count.get(k) ?? 0) + 1);
  for (let seed = 1; seed <= N; seed++) {
    const f = generateRandomFace(seed).features!;
    for (const t of TRAITS) if (f[t]) add(t);
    add(`morphologie ${f.morphology ?? 'historique'}`);
    add(f.persona ? `persona ${f.persona.sex}` : 'sans persona');
  }
  const rows = [...count].sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${((100 * v) / N).toFixed(1)} % |`);
  writeFileSync(`${OUT}/FREQUENCES.md`, [`# Présence de chaque trait sur ${N} visages tirés`, '', '| Trait | Visages |', '|---|---:|', ...rows, ''].join('\n'));
  console.log('FREQUENCES.md');
}

if (want('visibilite')) {
  // Un trait « se voit » sur un visage si le retirer change au moins 150 pixels d'une tête de 800 × 900 (écart de canal > 10/255).
  const changed = (a: string, b: string): number => {
    const x = rasterPixels(a).pixels, y = rasterPixels(b).pixels;
    let n = 0;
    for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i]! - y[i]!) > 10 || Math.abs(x[i + 1]! - y[i + 1]!) > 10 || Math.abs(x[i + 2]! - y[i + 2]!) > 10) n++;
    return n;
  };
  const PER = 6;
  const rows: string[] = [];
  for (const t of TRAITS) {
    const px: number[] = [];
    for (let seed = 1; seed <= 1500 && px.length < PER; seed++) {
      if (!generateRandomFace(seed).features![t]) continue;
      // Témoin : le même visage, seul le trait retiré.
      px.push(changed(svgOf(seed, {}).svg, svgOf(seed, { ...generateRandomFace(seed).features!, [t]: false }).svg));
    }
    const sorted = [...px].sort((a, b) => a - b);
    rows.push(`| ${t} | ${px.filter((v) => v >= 150).length} / ${px.length} | ${sorted[sorted.length >> 1] ?? 0} |`);
    console.log(rows[rows.length - 1]);
  }
  writeFileSync(`${OUT}/VISIBILITE.md`, ['# Chaque trait se voit-il sur les visages qui le portent ?', '', `${PER} visages par trait, comparés au même visage sans le trait. « Visible » : au moins 150 pixels changés sur une tête de 800 × 900.`, '', '| Trait | Visibles | Pixels changés (médiane) |', '|---|---:|---:|', ...rows, ''].join('\n'));
}
