import type { IrisKit, IrisRecipe, Photo5IrisFamily } from './eye-iris-families-photo5';

/** Recettes « photo 5 » (passe 54), références 11 à 25 : un iris par référence, écrit avec les atomes en place. Voir `eye-iris-families-photo5.ts`. */
const r2 = (n: number): number => Math.round(n * 100) / 100;

export function buildIrisA(f: Photo5IrisFamily, k: IrisKit): IrisRecipe | null {
  const { M, j, pick, at, ring, dab, spark, crescent, disc, det } = k;
  switch (f) {
    case 'koi-flame': {   // 11 : haut brun-noir, grande pupille, couronne de flammes orange, bas jaune d'or au centre et émeraude sur les flancs, fenêtre reflétée en haut à droite
      const flame = pick(['#f8a81c', '#f59a18', '#fbb624']);
      return {
        layers: [{ color: '#2fc99a', mask: 'spot', angleDeg: 112, inner: 0.6, outer: 0.95, spotRadius: 0.45, feather: 0.55, opacity: 0.92 }, { color: '#2fc99a', mask: 'spot', angleDeg: 248, inner: 0.6, outer: 0.95, spotRadius: 0.45, feather: 0.55, opacity: 0.92 }, { color: '#e8da52', mask: 'spot', angleDeg: 180, inner: 0.6, outer: 0.95, spotRadius: 0.5, feather: 0.6, opacity: 0.92 }, { color: M.dark[2], mask: 'spot', angleDeg: 0, inner: 0.55, outer: 0.95, spotRadius: 0.6, feather: 0.45, opacity: 0.94 }, { color: '#150408', mask: 'ring', inner: 0, outer: 0.55, feather: 0.45, opacity: 0.75 }],
        highlights: [dab(j(0.24, 0.02), j(-0.62, 0.02), 0.13, 0.9, { shape: 'diamond', aspect: 1.15, rotationDeg: 40 }), dab(j(0.48, 0.02), j(-0.5, 0.02), 0.12, 0.82, { shape: 'diamond', aspect: 1.15, rotationDeg: 40 }), dab(0.22, -0.12, 0.09, 0.95), dab(0.36, -0.04, 0.05, 0.85), dab(-0.2, 0.34, 0.035, 0.8)],
        detail: det({ density: 0.55, contrast: 0.6, topShade: 0.95, motifs: [crescent('#8a1c22', 0.46, 0.2, 210, 0.7, -90), crescent('#fff07a', 0.72, 0.16, 100, 0.85)], filaments: [
          { count: 150, from: 0.5, to: 0.96, width: 0.008, curl: 0, clump: 0.55, light: 0.85, delta: 0.55, branch: 0, opacity: 0.8, color: null },
          { count: 60, from: 0.66, to: 0.94, width: 0.008, curl: 0, clump: 0.6, light: 1, delta: 0.3, branch: 0, opacity: 0.7, color: '#eef27a' },
          { count: 90, from: 0.46, to: j(0.72, 0.04), width: 0.012, curl: 0, clump: 0.75, light: 1, delta: 0.3, branch: 0, opacity: 0.9, color: flame }],
          accent: { color: flame, reach: j(0.66, 0.04), spikes: pick([30, 36, 42]), opacity: 0.95 },
          ornaments: [{ shape: 'bar', path: 'arc', count: pick([34, 40, 46]), radius: 0.62, heading: 190, span: 290, length: 0.16, width: 0.018, irregularity: 0.95, color: flame, color2: '#e2461c', opacity: 0.9 },
            { shape: 'diamond', path: 'arc', count: pick([16, 20]), radius: 0.74, heading: 215, span: 170, length: 0.1, width: 0.035, irregularity: 1, color: '#ff7a14', color2: '#ffd23a', opacity: 0.85 }],
          grain: [{ count: 40, size: 0.01, spread: 0.85, zone: 'lower', tone: 'light', delta: 0.8, opacity: 0.85, soft: 0.1, ragged: 0.3, cluster: 0.5, color: '#d6fff0' }] }),
        pupil: { shape: 'round', size: j(0.45, 0.015), squash: 0 }, pupilStyle: { fill: { type: 'solid', color: '#240308' } }, limbalRing: 0.25, fibers: 90, glow: null, lift: 0.1, vibrance: 0.3,
      };
    }
    case 'kaleido-star': {   // 18 : kaléidoscope d'éclats rouge / orange / turquoise, grande étoile blanche à quatre branches
      const star = pick(['#fffaf0', '#fff6e6']);
      return {
        layers: [{ color: '#e8382a', mask: 'ring', inner: 0.8, outer: 1, feather: 0.1, opacity: 0.75 }],
        highlights: [dab(j(-0.38, 0.04), j(-0.62, 0.03), 0.13, 0.95)],
        detail: det({ density: 0.1, contrast: 0.2, motifs: [
          { kind: 'rosette', petals: 14, inner: 0.55, outer: 0.93, sharp: 2.6, twist: j(12, 8), fill: '#d9364a', opacity: 0.6 },
          { kind: 'rosette', petals: 10, inner: 0.4, outer: 0.82, sharp: 2, twist: j(-20, 8), fill: '#62b9b4', opacity: 0.8 },
          { kind: 'rosette', petals: 8, inner: 0.25, outer: 0.66, sharp: 1.4, twist: j(10, 8), fill: '#f08a2c', opacity: 0.8 },
          { kind: 'beads', count: pick([7, 9, 11]), rho: 0.6, spread: 0.08, size: 0.08, elong: 1.9, taper: 0.9, jitter: 0.6, twist: j(0, 30), fill: '#c57fd8', opacity: 0.6 },
          crescent('#ffe6a0', 0.6, 0.2, 130, 0.75)],
          ornaments: [
            { shape: 'bar', path: 'ring', count: 16, radius: 0.8, length: 0.16, width: 0.012, irregularity: 0.9, color: '#b3122e', opacity: 0.85 },
            { shape: 'diamond', path: 'scatter', count: pick([20, 24]), radius: 0.96, length: 0.19, width: 0.07, irregularity: 1, color: '#f6d9dc', color2: '#d8475a', opacity: 0.72, stroke: '#c0344a', strokeWidth: 0.012 },
            { shape: 'diamond', path: 'scatter', count: pick([8, 10]), radius: 0.92, length: 0.15, width: 0.06, irregularity: 1, color: '#f7e9bf', color2: '#8fd0c8', opacity: 0.7 },
            at(0.03, -0.02, { shape: 'star', points: 4, arms: [1.18, 0.95, 1.18, 0.95], length: j(0.96, 0.04), width: 0.23, color: star, stroke: '#f4c8a0', strokeWidth: 0.016, opacity: 0.99, glow: 0.6 })] }),
        pupil: { shape: 'round', size: 0.14, squash: 0 }, pupilStyle: { visible: false }, centered: true, limbalRing: 0.35, fibers: 0, glow: null, lift: 0.15, vibrance: 0.2,
      };
    }
    case 'amber-rings': {   // 19 : bague brune, anneaux et pastilles d'or, pupille annulaire à cœur ambré
      const gold = pick(['#ffd23c', '#f8c62e', '#ffda52']);
      return {
        layers: [{ color: M.dark[2], mask: 'ring', inner: 0.8, outer: 1, feather: 0.08, opacity: 0.95 }, { color: M.dark[1], mask: 'spot', angleDeg: 0, inner: 0.55, outer: 0.9, spotRadius: 0.6, feather: 0.4, opacity: 0.85 }],
        highlights: [dab(j(-0.08, 0.03), j(-0.68, 0.02), 0.17, 1), dab(j(-0.05, 0.04), j(0.52, 0.02), 0.19, 0.95), dab(0.55, 0.46, 0.09, 0.8)],
        detail: det({ density: 0.05, contrast: 0.2, topShade: 0.6, bottomGlow: { color: '#ffe66a', strength: 0.55 }, motifs: [
          disc(0.72, null, 0.85, { stroke: '#9a5410', strokeWidth: 0.05 }),
          { kind: 'beads', count: pick([8, 10, 12]), rho: 0.56, spread: 0.06, size: 0.1, elong: 1, taper: 0, jitter: 0.55, twist: j(0, 40), fill: gold, stroke: '#a85c0c', strokeWidth: 0.018, opacity: 0.85 },
          disc(0.38, null, 0.9, { stroke: '#8a4808', strokeWidth: 0.04 })],
          grain: [{ count: 26, size: 0.04, spread: 0.8, zone: 'rim', tone: 'light', delta: 0.6, opacity: 0.8, soft: 0, ragged: 0.8, cluster: 0.4, color: '#e8a640' }, { count: 8, size: 0.035, spread: 0.6, zone: 'all', tone: 'light', delta: 0.5, opacity: 0.85, soft: 0, ragged: 0.4, cluster: 0.2, color: '#7ed63c' }],
          ornaments: [at(0, 0.02, { shape: 'ring', length: 0.27, width: 0.045, color: '#140c06', opacity: 1 }), at(0.02, 0.07, { shape: 'dot', length: 0.075, width: 0.085, color: gold, opacity: 1 })] }),
        pupil: { shape: 'round', size: 0.19, squash: 0 }, pupilStyle: { fill: { type: 'solid', color: '#1a120a' } }, limbalRing: 0.7, fibers: 16, glow: null, lift: 0.1, vibrance: 0.2,
      };
    }
    case 'astrolabe-moon': {   // 20 : anneaux concentriques argent sur bleu nuit, croissant et étoile au centre, poussière d'étoiles
      const silver = pick(['#e8ecff', '#f2efe0', '#dfe8ff']); const spokes = pick([8, 12, 16]);
      return {
        layers: [{ color: M.dark[1], mask: 'ring', inner: 0, outer: 0.36, feather: 0.35, opacity: 0.95 }, { color: '#0c1440', mask: 'ring', inner: 0.9, outer: 1, feather: 0.2, opacity: 0.9 }],
        highlights: [spark(j(0.02, 0.02), j(-0.82, 0.02), 0.22, { tint: '#fff2cc' }), spark(0.03, 0.8, 0.26, { tint: '#ffe9c0' }), dab(-0.5, -0.34, 0.07, 0.85)],
        detail: det({ density: 0.15, contrast: 0.35, bottomGlow: { color: '#f4ecff', strength: 0.7 }, motifs: [disc(0.6, null, 0.8, { stroke: '#b9c6ff', strokeWidth: 0.03 }), disc(0.8, null, 0.9, { stroke: silver, strokeWidth: 0.045 })],
          ornaments: [
            ring(0.93, 0.012, silver, 0.85), ring(0.7, 0.006, '#ffffff', 0.7), ring(0.45, 0.014, '#d9c79a', 0.8), ring(0.33, 0.006, silver, 0.7),
            { shape: 'bar', path: 'ring', count: spokes, radius: 0.64, length: 0.2, width: 0.007, color: silver, opacity: 0.55 },
            { shape: 'star', path: 'ring', count: spokes, radius: 0.71, heading: r2(180 / spokes), points: 4, length: 0.075, width: 0.016, orient: 'fixed', irregularity: 0.35, color: '#ffffff', glow: 0.5, opacity: 0.95 },
            at(0, -0.14, { shape: 'moon', length: 0.25, width: 0.15, tilt: 90, color: '#fff9e8', opacity: 0.98, glow: 0.6 }),
            at(0.02, -0.15, { shape: 'star', points: 4, length: 0.11, width: 0.02, color: '#ffffff', glow: 0.7 })],
          grain: [{ count: 190, size: 0.011, spread: 0.95, zone: 'all', tone: 'light', delta: 0.85, opacity: 0.9, soft: 0.1, ragged: 0, cluster: 0.45, color: '#ffffff' }] }),
        pupil: { shape: 'round', size: 0.14, squash: 0 }, pupilStyle: { visible: false }, centered: true, limbalRing: 0.45, fibers: 0, glow: { color: '#c4d2ff', strength: 0.3 }, lift: 0.2, vibrance: 0.2,
      };
    }
    case 'ruby-shard': {   // 21 : rouge sang, éclats sombres en pointes, pupille étoilée à branches concaves, bas rosé
      return {
        layers: [{ color: M.dark[0], mask: 'spot', angleDeg: 0, inner: 0.5, outer: 0.9, spotRadius: 0.6, feather: 0.45, opacity: 0.9 }, { color: M.dark[2], mask: 'ring', inner: 0.9, outer: 1, feather: 0.2, opacity: 0.85 }],
        highlights: [dab(j(-0.5, 0.04), j(0.34, 0.04), 0.07, 0.8), dab(0.55, -0.42, 0.05, 0.55)],
        detail: det({ density: 0.1, contrast: 0.3, topShade: 0.85, bottomGlow: { color: '#ee7488', strength: 0.75 },
          facets: { count: pick([11, 13, 15]), rings: 2, contrast: 0.22, cut: 0.7, shard: 0.5 },
          ornaments: [{ shape: 'drop', path: 'ring', count: pick([9, 11, 13]), radius: 0.66, length: 0.2, width: 0.048, orient: 'inward', irregularity: 0.8, color: '#5a020c', color2: '#e0556c', opacity: 0.75 }] }),
        pupil: { shape: 'star', size: j(0.42, 0.025), squash: 0 }, pupilStyle: { fill: { type: 'solid', color: '#280006' }, lobes: { count: 4, inner: 0.3, rounding: 0, curve: -0.45 } }, centered: true, limbalRing: 0.55, fibers: 0, glow: null, lift: 0, vibrance: 0.25,
      };
    }
    case 'ember-target': {   // 22 : cible incandescente — anneaux rouge / jaune / orange, noyau rouge, traits blancs
      const hot = pick(['#fff24a', '#ffee30', '#fff76a']);
      return {
        base: [{ offset: 0, color: M.bright[2] }, { offset: 0.55, color: M.vivid[1] }, { offset: 1, color: M.vivid[0] }],
        layers: [{ color: M.vivid[0], mask: 'ring', inner: 0.82, outer: 1, feather: 0.03, opacity: 0.98 }, { color: hot, mask: 'spot', angleDeg: 180, inner: 0.5, outer: 0.75, spotRadius: 0.6, feather: 0.3, opacity: 0.9 }],
        highlights: [dab(j(-0.55, 0.05), j(0.3, 0.05), 0.15, 0.85), dab(0.05, -0.55, 0.05, 0.95)],
        detail: det({ density: 0, contrast: 0, topShade: 0.2, motifs: [disc(j(0.54, 0.02), null, 0.95, { stroke: '#f2760c', strokeWidth: 0.055 }), disc(0.3, M.dark[0], 0.96), disc(0.14, '#ffb012', 0.95)],
          ornaments: [{ shape: 'bar', path: 'scatter', count: pick([7, 9, 11]), radius: 0.95, length: 0.2, width: 0.012, irregularity: 0.8, color: '#ffffff', opacity: 0.92 }, ring(0.82, 0.008, '#8c0c02', 0.8)] }),
        pupil: { shape: 'round', size: 0.09, squash: 0 }, pupilStyle: { visible: false }, centered: true, limbalRing: 0.45, fibers: 0, glow: { color: '#ffb030', strength: 0.3 }, lift: 0.1, vibrance: 0.3,
      };
    }
    case 'hanging-moon': {   // 23a : or pâle au cœur laiteux, croissant indigo et étoiles suspendues à leurs fils
      const ink = M.vivid[1];
      const hung = (x: number, y0: number, y1: number, s: number) => [at(x, (y0 + y1) / 2, { shape: 'bar', length: r2((y1 - y0) / 2), width: 0.005, color: ink, opacity: 0.95 }), at(x, y1, { shape: 'star', points: 5, length: s, width: r2(s * 0.45), color: ink, opacity: 0.98 })];
      return {
        base: [{ offset: 0, color: M.bright[1] }, { offset: 0.55, color: M.bright[2] }, { offset: 1, color: '#c99a1c' }],
        layers: [{ color: '#e8ded0', mask: 'spot', angleDeg: 255, inner: 0.2, outer: 0.5, spotRadius: 0.55, feather: 0.45, opacity: 0.75 }, { color: '#4a3aa0', mask: 'spot', angleDeg: 30, inner: 0.5, outer: 0.8, spotRadius: 0.6, feather: 0.8, opacity: 0.6 }],
        highlights: [dab(j(-0.45, 0.03), j(-0.5, 0.03), 0.08, 0.9), dab(j(0.45, 0.03), j(0.55, 0.03), 0.07, 0.8, { role: 'secondary' })],
        detail: det({ density: 0, contrast: 0, topShade: 0.2, ornaments: [
          at(0.92, j(0.18, 0.03), { shape: 'dot', length: 0.19, width: 0.21, color: '#3a3018', opacity: 0.96 }),
          ...hung(0.06, -0.55, -0.12, 0.09), ...hung(j(-0.3, 0.03), 0.12, j(0.42, 0.04), 0.13), ...hung(0.05, 0.14, j(0.74, 0.04), 0.11), ...hung(j(0.3, 0.03), 0.06, 0.34, 0.09),
          at(-0.06, -0.3, { shape: 'moon', length: 0.4, width: 0.27, tilt: -18, color: ink, opacity: 0.98 })] }),
        pupil: { shape: 'round', size: 0.1, squash: 0 }, pupilStyle: { visible: false }, centered: true, limbalRing: 0.2, fibers: 0, glow: { color: '#ffd860', strength: 0.3 }, lift: 0.05, vibrance: 0.1,
      };
    }
    case 'spiral-sun': {   // 23b : iris indigo, soleil d'or à flammes ondulées et spirale centrale
      const gold = pick(['#f2b31e', '#eea818', '#f6bf34']); const rays = pick([14, 16, 18]);
      return {
        base: [{ offset: 0, color: '#6a5ac8' }, { offset: 0.55, color: '#4a32d0' }, { offset: 1, color: M.vivid[2] }],
        layers: [{ color: M.dark[2], mask: 'ring', inner: 0.9, outer: 1, feather: 0.05, opacity: 0.98 }, { color: '#a99ad6', mask: 'ring', inner: 0, outer: 0.6, feather: 0.8, opacity: 0.55 }],
        highlights: [dab(-0.55, -0.4, 0.05, 0.4)],
        detail: det({ density: 0, contrast: 0, topShade: 0.25, motifs: [
          { kind: 'beads', count: rays, rho: 0.46, spread: 0.02, size: 0.062, elong: 2.6, taper: 0.95, wave: 0.9, jitter: 0.45, twist: j(0, 12), fill: gold, opacity: 0.98 },
          disc(0.27, gold, 0.98, { stroke: '#a0620c', strokeWidth: 0.014 })],
          ornaments: [{ shape: 'dot', path: 'spiral', count: 120, radius: 0.22, span: 900, heading: j(90, 40), length: 0.02, width: 0.02, color: '#7a3c7c', opacity: 0.95 }] }),
        pupil: { shape: 'round', size: 0.08, squash: 0 }, pupilStyle: { visible: false }, centered: true, limbalRing: 0.5, fibers: 0, glow: { color: '#5a40ff', strength: 0.25 }, lift: 0, vibrance: 0.15,
      };
    }
    case 'gold-gem': {   // 24 : gemme d'or à facettes triangulaires, fente en losange sombre, losanges de lumière
      return {
        layers: [{ color: M.dark[1], mask: 'ring', inner: 0.86, outer: 1, feather: 0.3, opacity: 0.55 }, { color: '#fff6b0', mask: 'ring', inner: 0, outer: 0.7, feather: 0.8, opacity: 0.72, glow: 0.25 }, { color: '#fff8c8', mask: 'spot', angleDeg: 180, inner: 0.5, outer: 0.8, spotRadius: 0.55, feather: 0.6, opacity: 0.75 }],
        highlights: [dab(j(0.02, 0.02), -0.7, 0.19, 1, { shape: 'diamond', aspect: 1.3, softness: 0 }), dab(0.01, 0.72, 0.25, 0.92, { shape: 'diamond', aspect: 1.2, softness: 0.35 }), spark(j(0.55, 0.05), -0.36, 0.13)],
        detail: det({ density: 0, contrast: 0.2, topShade: 0.35, bottomGlow: { color: '#fff2a4', strength: 0.6 },
          facets: { count: pick([24, 27, 30]), rings: 4, contrast: j(0.88, 0.05), cut: 1, shard: 0.3, dust: 0.35, depth: 0.22, lit: '#fffbd8' },
          ornaments: [ring(0.6, 0.008, '#b06a08', 0.55), { shape: 'diamond', path: 'scatter', count: pick([44, 52, 60]), radius: 0.9, length: 0.04, width: 0.024, irregularity: 1, color: '#fffbe0', opacity: 0.9, glow: 0.35 },
            { shape: 'star', points: 4, path: 'scatter', count: pick([7, 9]), radius: 0.8, length: 0.085, width: 0.016, irregularity: 0.8, color: '#ffffff', opacity: 0.95, glow: 0.4 }] }),
        pupil: { shape: 'round', size: j(0.46, 0.02), squash: 0 }, pupilStyle: { shape: 'lens', fill: { type: 'solid', color: '#2c1a02' }, depth: { rim: '#c99410', rimWidth: 0.12, rimOpacity: 0.85 } }, centered: true, limbalRing: 0.6, fibers: 0, glow: { color: '#ffd23a', strength: 0.3 }, lift: 0.45, vibrance: 0.3,
      };
    }
    case 'confetti-mosaic': {   // 25 : mosaïque de confettis magenta / cyan / or sur fond sombre, gros reflets ronds blancs
      const dots = (color: string, count: number, size: number, zone: 'all' | 'upper' | 'lower') => ({ count, size, spread: 0.85, zone, tone: 'light' as const, delta: 0.7, opacity: 0.9, soft: 0, ragged: 0.15, cluster: 0.35, color });
      return {
        layers: [{ color: '#141040', mask: 'spot', angleDeg: 20, inner: 0.35, outer: 0.7, spotRadius: 0.6, feather: 0.5, opacity: 0.85 }, { color: '#f0548c', mask: 'spot', angleDeg: 235, inner: 0.45, outer: 0.8, spotRadius: 0.6, feather: 0.5, opacity: 0.85 }, { color: '#5a0c28', mask: 'ring', inner: 0.9, outer: 1, feather: 0.1, opacity: 0.95 }],
        highlights: [dab(j(0.46, 0.03), j(-0.04, 0.03), 0.3, 1, { softness: 0.04 }), dab(j(-0.5, 0.03), j(-0.46, 0.03), 0.17, 0.95), dab(0.02, -0.3, 0.07, 0.85), dab(-0.18, 0.62, 0.05, 0.8)],
        detail: det({ density: 0.2, contrast: 0.4, topShade: 0.3, grain: [dots('#22c8e0', pick([30, 38]), 0.062, 'all'), dots('#ff3c78', pick([28, 36]), 0.055, 'all'), dots(pick(['#ffd84a', '#8ae06a', '#c86af0']), pick([40, 55]), 0.04, 'all')],
          ornaments: [{ shape: 'dot', path: 'scatter', count: pick([60, 80]), radius: 0.85, length: 0.022, width: 0.022, irregularity: 1, color: '#ffffff', color2: '#0e0a2c', opacity: 0.8 },
            at(-0.14, 0.02, { shape: 'dot', length: 0.2, width: 0.2, color: '#27b8d8', opacity: 0.82 }), at(0.05, -0.04, { shape: 'dot', length: 0.15, width: 0.15, color: '#8a8296', opacity: 0.9 }), at(-0.14, 0.42, { shape: 'dot', length: 0.17, width: 0.17, color: '#aef0ff', opacity: 0.85 }),
            { shape: 'bar', path: 'ring', count: 60, radius: 0.82, length: 0.1, width: 0.006, irregularity: 0.8, color: '#ffffff', color2: '#7a1030', opacity: 0.6 }] }),
        pupil: { shape: 'round', size: 0.14, squash: 0 }, pupilStyle: { visible: false }, centered: true, limbalRing: 0.45, fibers: 30, glow: null, lift: 0.1, vibrance: 0.3,
      };
    }
    default: return null;
  }
}
