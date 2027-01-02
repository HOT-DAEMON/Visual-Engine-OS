import type { IrisKit, IrisRecipe, Photo5IrisFamily } from './eye-iris-families-photo5';

/** Recettes « photo 5 » (passe 54), références 26 à 39 et sous-iris pluie / neige de la 42. Voir `eye-iris-families-photo5.ts`. */
export function buildIrisB(f: Photo5IrisFamily, k: IrisKit): IrisRecipe | null {
  const { M, j, pick, at, ring, dab, spark, crescent, disc, det } = k;
  const lines = (count: number, from: number, to: number, width: number, light: number, delta: number, opacity: number, color: string | null = null, clump = 0.45) => ({ count, from, to, width, curl: 0, clump, light, delta, branch: 0, opacity, color });
  switch (f) {
    case 'scarlet-cross': {   // 26 : écarlate, grande croix pointue sombre, éclat blanc déchiqueté en haut, bas orange et bleu pâle
      return {
        layers: [{ color: M.dark[0], mask: 'spot', angleDeg: 0, inner: 0.5, outer: 0.8, spotRadius: 0.6, feather: 0.4, opacity: 0.85 }, { color: '#f07a4a', mask: 'spot', angleDeg: 180, inner: 0.5, outer: 0.8, spotRadius: 0.55, feather: 0.5, opacity: 0.8 }],
        highlights: [dab(j(-0.55, 0.04), j(0.02, 0.04), 0.08, 0.9), dab(0.6, 0.28, 0.05, 0.85)],
        detail: det({ density: 0.3, contrast: 0.45, topShade: 0.8, filaments: [lines(70, 0.3, 0.92, 0.009, 0.75, 0.5, 0.7)], ornaments: [
          at(0.02, -0.56, { shape: 'star', points: 5, arms: [1.3, 0.7, 1, 0.8, 1.1], length: j(0.27, 0.03), width: 0.1, color: '#fff6f4', opacity: 0.96, glow: 0.4 }),
          at(0, 0.08, { shape: 'star', points: 4, arms: [0.85, 0.75, 1.3, 0.75], length: j(0.5, 0.03), width: 0.09, color: '#6a0612', opacity: 0.98 }),
          { shape: 'drop', path: 'arc', count: 6, radius: 0.55, heading: 180, span: 200, length: 0.17, width: 0.045, orient: 'inward', irregularity: 0.7, color: '#9fd4ee', opacity: 0.7 },
          { shape: 'bar', path: 'scatter', count: pick([8, 10, 12]), radius: 0.95, length: 0.2, width: 0.008, irregularity: 0.6, color: '#fff2ee', opacity: 0.75 }] }),
        pupil: { shape: 'round', size: 0.1, squash: 0 }, pupilStyle: { visible: false }, centered: true, limbalRing: 0.7, fibers: 24, glow: null, lift: 0.05, vibrance: 0.25,
      };
    }
    case 'pearl-burst': {   // 27 : nacre — rayons éclatés depuis un cœur brûlé, couronne lavande / bleu, étoiles irisées
      return {
        base: [{ offset: 0, color: '#ffffff' }, { offset: 0.55, color: M.vivid[1] }, { offset: 1, color: M.vivid[0] }],
        layers: [{ color: '#fffaf0', mask: 'ring', inner: 0, outer: 0.34, feather: 0.9, opacity: 0.98, glow: 0.5 }, { color: '#f4eefc', mask: 'spot', angleDeg: 180, inner: 0.55, outer: 0.85, spotRadius: 0.6, feather: 0.6, opacity: 0.85 }],
        highlights: [spark(j(0.5, 0.05), j(-0.52, 0.04), 0.3, { tint: '#fff0c8', rays: 1.6 }), spark(j(-0.62, 0.05), j(-0.14, 0.05), 0.13, { tint: '#e8dcff' }), dab(-0.3, -0.5, 0.06, 0.9)],
        detail: det({ density: 0.35, contrast: 0.45, topShade: 0.35, bottomGlow: { color: '#fff6ea', strength: 0.8 }, filaments: [lines(170, 0.14, 0.92, 0.007, 0.9, 0.55, 0.75, null, 0.6), lines(60, 0.45, 0.96, 0.011, 0.2, 0.35, 0.6, '#7e86d8', 0.7)],
          grain: [{ count: 60, size: 0.03, spread: 0.8, zone: 'rim', tone: 'light', delta: 0.6, opacity: 0.75, soft: 0.1, ragged: 0.9, cluster: 0.4, color: '#c4d8ff' }, { count: 40, size: 0.022, spread: 0.8, zone: 'all', tone: 'light', delta: 0.6, opacity: 0.7, soft: 0.2, ragged: 0.6, cluster: 0.4, color: pick(['#ffd8e8', '#d8fff0', '#ffe9b0']) }],
          ornaments: [{ shape: 'bar', path: 'ring', count: pick([18, 22, 26]), radius: 0.36, length: 0.24, width: 0.014, irregularity: 0.95, color: '#ffffff', opacity: 0.8, glow: 0.3 }] }),
        pupil: { shape: 'round', size: 0.12, squash: 0 }, pupilStyle: { visible: false }, centered: true, limbalRing: 0.25, fibers: 60, glow: { color: '#f0eaff', strength: 0.35 }, lift: 0.3, vibrance: 0.1,
      };
    }
    case 'ocean-halo': {   // 28 : bleu électrique, disques sombres concentriques autour de la pupille, fibres claires, lumière d'eau en bas
      const cyan = pick(['#8ff2ff', '#a4f4ff', '#7ce8ff']);
      return {
        base: [{ offset: 0, color: M.dark[1] }, { offset: 0.55, color: M.vivid[1] }, { offset: 1, color: M.dark[2] }],
        layers: [{ color: M.dark[2], mask: 'ring', inner: 0.78, outer: 1, feather: 0.35, opacity: 0.95 }, { color: '#e8fdff', mask: 'spot', angleDeg: 180, inner: 0.45, outer: 0.75, spotRadius: 0.55, feather: 0.6, opacity: 0.95, glow: 0.4 }],
        highlights: [dab(j(0.02, 0.03), j(-0.6, 0.02), 0.2, 1, { shape: 'diamond', aspect: 1, softness: 0 }), dab(0.04, -0.22, 0.07, 0.95, { shape: 'diamond' }), dab(0.02, 0.4, 0.09, 0.9, { shape: 'diamond', role: 'secondary' }), spark(0.03, 0.68, 0.2, { tint: '#d8f8ff' })],
        detail: det({ density: 0.5, contrast: 0.6, topShade: 0.9, bottomGlow: { color: cyan, strength: 0.8 }, filaments: [lines(190, 0.36, 0.86, 0.006, 0.85, 0.55, 0.75)],
          ornaments: [ring(0.42, 0.05, '#0a2c7a', 0.9), ring(0.32, 0.012, '#2c6cd8', 0.9), ring(0.56, 0.01, cyan, 0.8), ring(0.72, 0.022, '#0c3c96', 0.65, { span: 300 }), { shape: 'bar', path: 'scatter', count: pick([14, 18]), radius: 0.9, length: 0.09, width: 0.008, irregularity: 1, color: '#ffffff', opacity: 0.85 }],
          grain: [{ count: 50, size: 0.01, spread: 0.9, zone: 'lower', tone: 'light', delta: 0.85, opacity: 0.9, soft: 0.1, ragged: 0, cluster: 0.4, color: '#ffffff' }] }),
        pupil: { shape: 'round', size: 0.18, squash: 0 }, pupilStyle: { fill: { type: 'solid', color: '#040a20' } }, centered: true, limbalRing: 0.8, fibers: 90, glow: { color: cyan, strength: 0.35 }, lift: 0.15, vibrance: 0.35,
      };
    }
    case 'dragon-ember': {   // 29 : braise — bord rouge sombre, or au bas, flammes, étincelles, fente verticale
      return {
        layers: [{ color: M.bright[2], mask: 'spot', angleDeg: 180, inner: 0.5, outer: 0.8, spotRadius: 0.6, feather: 0.5, opacity: 0.9, glow: 0.4 }, { color: M.dark[1], mask: 'spot', angleDeg: 0, inner: 0.35, outer: 0.8, spotRadius: 0.6, feather: 0.45, opacity: 0.96 }, { color: M.dark[0], mask: 'spot', angleDeg: 310, inner: 0.55, outer: 0.95, spotRadius: 0.55, feather: 0.5, opacity: 0.85 }, { color: M.dark[2], mask: 'ring', inner: 0.9, outer: 1, feather: 0.2, opacity: 0.85 }],
        highlights: [dab(j(-0.02, 0.03), j(-0.46, 0.03), 0.11, 1), dab(j(-0.55, 0.04), j(-0.05, 0.05), 0.24, 0.55, { shape: 'ellipse', aspect: 2, rotationDeg: 18, softness: 0.4 })],
        detail: det({ density: 0.6, contrast: 0.7, topShade: 0.95, collarette: { radius: 0.5, irregularity: 0.9, opacity: 0.5 }, filaments: [lines(170, 0.22, 0.84, 0.008, 0.85, 0.6, 0.8), lines(60, 0.62, 1, 0.02, 1, 0.3, 0.6, '#ffc23a', 0.85)],
          accent: { color: '#ffb02a', reach: j(0.45, 0.05), spikes: pick([28, 34, 40]), opacity: 0.8 }, embers: { count: pick([36, 48, 60]), ringRho: 0.7, spread: 0.28, size: 0.016, streak: 0.7, opacity: 0.9, color: '#ffe28a', shape: 'lance', scatter: 0.4 },
          ornaments: [ring(0.62, 0.03, '#a01806', 0.55)] }),
        pupil: { shape: 'slit_vertical', size: j(0.46, 0.02), squash: 0 }, pupilStyle: { fill: { type: 'solid', color: '#1c0204' }, depth: { rim: '#ff7a1a', rimWidth: 0.14, rimOpacity: 0.8 } }, centered: true, limbalRing: 0.6, fibers: 110, glow: { color: '#ff8a20', strength: 0.4 }, lift: 0.2, vibrance: 0.4,
      };
    }
    case 'jade-dew': {   // 31 : jade mouillé — haut presque noir-vert, bas menthe lumineux, anneau intérieur, reflets verticaux
      const mint = pick(['#8ffbe8', '#7af4dc', '#a2ffee']);
      return {
        base: [{ offset: 0, color: M.dark[1] }, { offset: 0.55, color: '#2f8c74' }, { offset: 1, color: M.dark[0] }],
        layers: [{ color: M.dark[1], mask: 'spot', angleDeg: 0, inner: 0.4, outer: 0.8, spotRadius: 0.6, feather: 0.45, opacity: 0.85 }, { color: mint, mask: 'spot', angleDeg: 180, inner: 0.5, outer: 0.8, spotRadius: 0.6, feather: 0.45, opacity: 0.95, glow: 0.2 }],
        highlights: [dab(j(-0.5, 0.04), j(-0.2, 0.04), 0.2, 0.95, { shape: 'ellipse', aspect: 0.5, rotationDeg: 62 }), dab(j(0.6, 0.03), j(0.02, 0.04), 0.09, 0.9, { shape: 'ellipse', aspect: 2.2 }), dab(0.48, 0.3, 0.05, 0.85)],
        detail: det({ density: 0.45, contrast: 0.55, topShade: 0.95, filaments: [lines(130, 0.4, 0.92, 0.009, 0.6, 0.5, 0.75), lines(70, 0.5, 0.96, 0.006, 0.85, 0.75, 0.85, null, 0.65)], grain: [{ count: 70, size: 0.012, spread: 0.9, zone: 'all', tone: 'mix', delta: 0.6, opacity: 0.8, soft: 0.1, ragged: 0.4, cluster: 0.5, color: null }], bottomGlow: { color: mint, strength: 0.6 },
          ornaments: [ring(0.5, 0.045, '#123c30', 0.75), ring(0.33, 0.014, '#9af0d8', 0.55, { span: 250, tilt: 30 }), { shape: 'dot', path: 'arc', count: pick([6, 8]), radius: 0.44, heading: 80, span: 90, length: 0.022, width: 0.022, color: '#f2e66a', opacity: 0.85 }] }),
        pupil: { shape: 'round', size: 0.22, squash: 0 }, pupilStyle: { fill: { type: 'solid', color: '#0c241c' } }, limbalRing: 0.65, fibers: 50, glow: { color: mint, strength: 0.25 }, lift: 0.1, vibrance: 0.25,
      };
    }
    case 'honey-blossom': {   // 32 : miel de poupée — or dégradé doux, pupille orange en goutte large, fleur blanche en reflet
      const petal = pick(['#fffdf2', '#fff8e0']);
      return {
        base: [{ offset: 0, color: M.vivid[0] }, { offset: 0.55, color: M.vivid[1] }, { offset: 1, color: M.dark[2] }],
        layers: [{ color: '#fff0a4', mask: 'spot', angleDeg: 180, inner: 0.55, outer: 0.82, spotRadius: 0.6, feather: 0.7, opacity: 0.9 }, { color: M.dark[2], mask: 'ring', inner: 0.9, outer: 1, feather: 0.2, opacity: 0.8 }],
        highlights: [dab(j(-0.3, 0.03), j(-0.46, 0.03), 0.09, 0.85, { softness: 0.7 }), dab(-0.62, 0.3, 0.05, 0.8)],
        detail: det({ density: 0, contrast: 0, topShade: 0.25, bottomGlow: { color: '#fff4b0', strength: 0.6 }, motifs: [disc(0.5, '#ec9200', 0.55, { shade: 0.4 }), crescent('#fff8c8', 0.74, 0.16, 150, 0.8)],
          ornaments: [{ shape: 'dot', path: 'ring', count: 5, radius: 0.19, heading: j(0, 30), length: 0.14, width: 0.12, color: petal, opacity: 0.97 }] }),
        pupil: { shape: 'round', size: 0.3, squash: 0 }, pupilStyle: { visible: false }, limbalRing: 0.2, fibers: 0, glow: { color: '#ffd24a', strength: 0.3 }, lift: 0.15, vibrance: 0.2,
      };
    }
    case 'ink-wash': {   // 35 : lavis d'encre indigo, cernes d'eau, point blanc cerné, mouchetures
      const ink = pick(['#1c1c34', '#22203c', '#181a2c']);
      return {
        base: [{ offset: 0, color: M.bright[0] }, { offset: 0.55, color: M.vivid[1] }, { offset: 1, color: M.dark[2] }],
        layers: [{ color: ink, mask: 'ring', inner: 0.84, outer: 1, feather: 0.3, opacity: 0.85, irregularity: 0.8 }],
        highlights: [dab(j(-0.12, 0.03), j(-0.5, 0.03), 0.07, 1), dab(-0.14, -0.33, 0.035, 0.95)],
        detail: det({ density: 0, contrast: 0, topShade: 0.6, motifs: [disc(0.62, null, 0.55, { stroke: '#9a9ab6', strokeWidth: 0.03, continuity: 0.6 }), disc(0.4, null, 0.6, { stroke: '#b4b4cc', strokeWidth: 0.022 })],
          grain: [{ count: 40, size: 0.09, spread: 0.8, zone: 'all', tone: 'dark', delta: 0.45, opacity: 0.45, soft: 0.6, ragged: 0.9, cluster: 0.6, color: ink }, { count: 260, size: 0.011, spread: 0.7, zone: 'all', tone: 'light', delta: 0.85, opacity: 0.82, soft: 0, ragged: 0.55, cluster: 0.65, color: '#e6e6f2' }, { count: 150, size: 0.016, spread: 0.85, zone: 'rim', tone: 'dark', delta: 0.8, opacity: 0.82, soft: 0, ragged: 0.9, cluster: 0.7, color: '#0e0e1a' }],
          ornaments: [ring(0.16, 0.05, ink, 0.98), at(0, 0, { shape: 'dot', length: 0.085, width: 0.085, color: '#ffffff', opacity: 1 })] }),
        pupil: { shape: 'round', size: 0.12, squash: 0 }, pupilStyle: { visible: false }, centered: true, limbalRing: 0.6, fibers: 0, glow: null, lift: 0, vibrance: 0,
      };
    }
    case 'pen-sketch': {   // 39 : croquis à la plume — anneaux tracés, hachures radiales, pupille hachurée, grand reflet rond
      const ink = pick(['#141414', '#1c1c1c']);
      return {
        base: [{ offset: 0, color: M.bright[0] }, { offset: 0.55, color: M.bright[1] }, { offset: 1, color: M.bright[2] }],
        layers: [],
        highlights: [dab(j(-0.42, 0.03), j(-0.38, 0.03), 0.34, 1, { softness: 0 }), dab(0.08, 0.06, 0.07, 0.95, { shape: 'ellipse', aspect: 1.5 })],
        detail: det({ density: 0, contrast: 0, topShade: 0.3, filaments: [lines(190, 0.56, 0.9, 0.009, 0, 0.9, 0.96, ink, 0.6), lines(40, 0.12, 0.34, 0.008, 0, 0.8, 0.9, ink)],
          motifs: [disc(0.92, null, 0.98, { stroke: ink, strokeWidth: 0.07 }), disc(0.8, null, 0.85, { stroke: ink, strokeWidth: 0.02, continuity: 0.7 }), disc(0.3, '#6e6e6e', 0.9, { stroke: ink, strokeWidth: 0.075 })],
          ornaments: [{ shape: 'bar', path: 'arc', count: 26, radius: 0.72, heading: 190, span: 210, length: 0.13, width: 0.012, irregularity: 0.6, color: ink, opacity: 0.85 }, ring(0.52, 0.006, '#4a4a4a', 0.7, { span: 220, tilt: j(120, 30) })] }),
        pupil: { shape: 'round', size: 0.1, squash: 0 }, pupilStyle: { visible: false }, centered: true, limbalRing: 0.2, fibers: 0, glow: null, lift: 0, vibrance: 0,
      };
    }
    case 'rain-ring': {   // 42 pluie : calotte jaune brisée en éclairs, bas bleu nuit, pupille en anneau d'or
      const gold = pick(['#e8c634', '#f0ca2c', '#d8bc48']);
      const olive = pick(['#8f7c30', '#9a8434', '#857430']);
      return {
        base: [{ offset: 0, color: '#1a1e5c' }, { offset: 0.55, color: '#23245e' }, { offset: 1, color: M.dark[1] }],
        layers: [{ color: M.dark[2], mask: 'ring', inner: 0.82, outer: 1, feather: 0.25, opacity: 0.75 }],
        highlights: [dab(j(0.52, 0.03), j(-0.14, 0.04), 0.14, 0.8, { shape: 'ellipse', aspect: 0.3 }), dab(-0.5, 0.2, 0.05, 0.75)],
        detail: det({ density: 0, contrast: 0, topShade: 0.2, motifs: [
          crescent(gold, 0.74, 0.3, 190, 1, -90), crescent(gold, 0.6, 0.24, 150, 1, -90), crescent('#2a30a0', 0.62, 0.24, 200, 0.95, 90)],
          ornaments: [{ shape: 'diamond', path: 'arc', count: pick([5, 6, 7]), radius: 0.5, heading: 0, span: 170, length: 0.3, width: 0.085, orient: 'radial', tilt: 38, irregularity: 0.8, color: '#101018', opacity: 0.98 },
            { shape: 'diamond', path: 'arc', count: pick([7, 9]), radius: 0.34, heading: 0, span: 190, length: 0.12, width: 0.06, orient: 'inward', irregularity: 0.6, color: gold, opacity: 1 },
            at(0, 0.24, { shape: 'ring', length: 0.24, width: 0.05, color: olive, opacity: 0.95 }), at(0, 0.24, { shape: 'dot', length: 0.14, width: 0.1, color: '#14141c', opacity: 1 })] }),
        pupil: { shape: 'round', size: 0.12, squash: 0 }, pupilStyle: { visible: false }, centered: true, limbalRing: 0.5, fibers: 0, glow: null, lift: 0, vibrance: 0.15,
      };
    }
    case 'snow-dots': {   // 42 neige : globe blanc-gris ombré sur les côtés, trois points noirs empilés (bonhomme de neige)
      const dot = pick(['#17181e', '#1e2026', '#20242c']);
      return {
        base: [{ offset: 0, color: '#fbfbfd' }, { offset: 0.55, color: M.bright[0] }, { offset: 1, color: M.dark[2] }],
        layers: [{ color: '#aeb0ba', mask: 'spot', angleDeg: 90, inner: 0.7, outer: 1, spotRadius: 0.5, feather: 0.5, opacity: 0.75 }, { color: '#aeb0ba', mask: 'spot', angleDeg: 270, inner: 0.7, outer: 1, spotRadius: 0.5, feather: 0.5, opacity: 0.75 }],
        highlights: [dab(j(-0.45, 0.04), j(-0.28, 0.04), 0.1, 0.95)],
        detail: det({ density: 0, contrast: 0, topShade: 0.4 }),
        pupil: { shape: 'round', size: j(0.16, 0.01), squash: 0 }, pupilStyle: { fill: { type: 'solid', color: dot }, multiple: { count: 3, layout: 'stack', spread: j(0.45, 0.04), scale: 0.95 } }, centered: true, limbalRing: 0.35, fibers: 0, glow: null, lift: 0, vibrance: 0,
      };
    }
    default: return null;
  }
}
