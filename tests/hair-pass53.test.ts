import { describe, expect, it } from 'vitest';
import { resolveAppearance } from '../src/appearance';
import { Appearance } from '../src/schema';
import { generatedRepresentation } from '../src/hair-grammar/puff/generated';
import { tintedPalette, tintOf } from '../src/hair-grammar/repr/palette-tint';
import { LQ, lacquerPalette } from '../src/hair-grammar/repr/palette-lacquer';
import { SWEEP_FINISH, finishOf } from '../src/hair-grammar/sweep/finish';
import { sweepShape } from '../src/hair-grammar/sweep/shape';
import { sampleSweepHair } from '../src/hair-grammar/sweep/spec';
import { swing } from '../src/hair-grammar/sweep/turn/motion';
import { turnSvg } from '../src/hair-grammar/sweep/turn/scene';
import { sheenShift, turnSweep } from '../src/hair-grammar/sweep/turn/turn';
import { cameraMatrix, headMatrix, type HeadPose, type V3 } from '../src/hair-grammar/sweep/turn/space';
import { checkPose } from '../src/hair-grammar/sweep/turn/verify';

const S = sampleSweepHair(2);
const H = sweepShape(S);
const rest = checkPose(S, H, {});

describe('passe 53 : le dessin 2D tourne sans être redessiné', () => {
  it('à rotation nulle, les anneaux et les dégradés du dessin sont rendus tels quels, sans pièce de flanc ni de dos', () => {
    const T = turnSweep(S, H, {});
    const rings = new Set([...H.pieces, ...H.under].map((q) => q.ring));
    const kept = T.front.filter((q) => rings.has(q.polys[0]!));
    expect(kept.length).toBeGreaterThanOrEqual(H.pieces.filter((q) => q.kind !== 'cast').length);
    expect([...T.back, ...T.front].filter((q) => /^(side-|rear-|flank|outline|turn-shade|lining|scalp|top-|below-)/.test(q.kind))).toEqual([]);
  });
  it('un centième de degré ne change presque rien (aucun saut entre le dessin et sa rotation)', () => {
    for (const pose of [{ yaw: 0.01 }, { pitch: 0.01 }, { roll: 0.01 }]) expect(Math.abs(checkPose(S, H, pose).area - rest.area) / rest.area).toBeLessThan(0.02);
  });
});

describe('passe 53 : anatomie et géométrie à tout angle (échantillon ; balayage complet dans scripts/)', () => {
  const poses = [{ yaw: 30 }, { yaw: -90 }, { yaw: 180 }, { pitch: 90 }, { pitch: -90 }, { roll: 90 }, { roll: 180 }, { yaw: 120, pitch: -40, roll: 70 }, { elevation: 80, persp: 5 }, { elevation: -60, azimuth: 140, persp: 5 }];
  it('coordonnées finies et bornées, calotte jamais nue quand elle est tournée vers nous', () => {
    for (const pose of poses) {
      const r = checkPose(S, H, pose);
      expect(r.out, JSON.stringify(pose)).toBe(0);
      if (r.scalp >= 0) expect(r.scalp, JSON.stringify(pose)).toBeGreaterThan(0.95);
    }
  }, 120000);
  it('de face à ±40° de lacet, le visage reste dégagé comme dans le dessin', () => {
    for (const yaw of [-40, -20, 20, 40]) expect(checkPose(S, H, { yaw }).face).toBeLessThanOrEqual(rest.face + 0.08);
  }, 60000);
  it('tête renversée, la chevelure pend sous la calotte (elle ne reste pas nouée autour du visage)', () => {
    const r = checkPose(S, H, { roll: 180 });
    expect(r.face).toBeLessThan(0.1);
    expect(r.bbox[3]).toBeGreaterThan(2);
  });
  it('renversée ET penchée, aucune rupture au demi-tour : de 170° à −170° l’aire varie par degrés', () => {
    const at = (yaw: number) => checkPose(S, H, { yaw, pitch: 160 }).area;
    expect(Math.abs(at(179.9) - at(-179.9)) / at(179.9)).toBeLessThan(0.02);
    const steps = [170, 175, 180, -175, -170].map(at);
    steps.slice(1).forEach((v, i) => expect(Math.abs(v - steps[i]!) / steps[i]!).toBeLessThan(0.15));
  });
  it('tête renversée, le crâne reste de la chevelure (cuir chevelu), et son intérieur est fermé par un fond sombre', () => {
    // poses renversées où le crâne se voit (à yaw −170° / tangage 160° il ne montre que 2 points de mesure : rien à juger)
    for (const pose of [{ pitch: 160 }, { yaw: 170, pitch: -160 }, { yaw: 180, roll: 180 }]) expect(checkPose(S, H, pose).scalp, JSON.stringify(pose)).toBeGreaterThan(0.99);
    const T = turnSweep(S, H, { pitch: 100 });
    expect(T.front.some((q) => q.kind === 'scalp')).toBe(true);
    expect(T.back.filter((q) => q.kind === 'lining' && q.polys.length).length).toBeGreaterThanOrEqual(3);
  });
  it('menton levé et roulis, aucune nappe ne se tend en travers du visage : d’un pas au suivant l’aire varie par degrés', () => {
    for (const roll of [-140, -130, 130, 140]) {
      const [a, b] = [60, 70].map((pitch) => checkPose(S, H, { pitch, roll }).area);
      expect(Math.abs(b! - a!) / a!, `roulis ${roll}°`).toBeLessThan(0.35);
    }
  });
  it('menton levé, le dos ne s’allume pas d’un coup : de 80° à 110° l’aire croît par degrés', () => {
    const areas = [80, 90, 100, 110].map((pitch) => checkPose(S, H, { pitch }).area);
    areas.slice(1).forEach((a, i) => expect(Math.abs(a - areas[i]!) / areas[i]!, `${80 + i * 10}°`).toBeLessThan(0.35));
  });
  it('la vue de dessus n’apparaît que lorsque le sommet se tourne vers le lecteur, et couvre le crâne', () => {
    const top = (pose: HeadPose) => turnSweep(S, H, pose).front.filter((q) => q.kind.startsWith('top-') && q.kind !== 'top-plug');
    for (const pose of [{}, { yaw: 90 }, { pitch: 40 }, { elevation: 20 }]) expect(top(pose), JSON.stringify(pose)).toEqual([]);
    for (const pose of [{ pitch: -90 }, { elevation: 80, persp: 5 }]) {
      const kinds = new Set(top(pose).filter((q) => q.polys.length).map((q) => q.kind));
      for (const k of ['top-base', 'top-flow', 'top-sheen', 'top-part']) expect(kinds.has(k), `${JSON.stringify(pose)} ${k}`).toBe(true);
    }
  });
  it('tête couchée (roulis ±90°), la retombée garde son épaisseur : aucune mèche ne devient un fil', () => {
    const rest = checkPose(S, H, {}).area;
    for (const roll of [-90, 90]) expect(checkPose(S, H, { roll }).area, `${roll}°`).toBeGreaterThan(0.9 * rest);
  });
  it('contre-plongée presque verticale : on change de dessin (vue par les pointes) ; en deçà, les vues de face et de dos restent', () => {
    const kinds = (pose: HeadPose) => { const T = turnSweep(S, H, pose); return new Set([...T.back, ...T.front].map((q) => q.kind)); };
    for (const pose of [{ elevation: -80 }, { elevation: -90, azimuth: 135 }]) {
      const k = kinds(pose);
      expect([...k].every((x) => x.startsWith('below-')), JSON.stringify(pose)).toBe(true);
      expect(k.has('below-mid') && k.has('below-dome')).toBe(true);
    }
    for (const pose of [{}, { elevation: -60 }, { pitch: 100 }, { elevation: 80 }]) expect([...kinds(pose)].some((x) => x.startsWith('below-')), JSON.stringify(pose)).toBe(false);
  });
  it('le profil porte des pièces de flanc des DEUX côtés de la ligne de profil (aucune bande vide)', () => {
    const T = turnSweep(S, H, { yaw: 90 });
    const xs = T.front.filter((q) => q.kind === 'side-flow' || q.kind === 'side-lock').flatMap((q) => q.polys.flat().map((p) => p[0]));
    expect(Math.min(...xs)).toBeLessThan(-0.08);
    expect(Math.max(...xs)).toBeGreaterThan(0.08);
  });
});

describe('passe 53 : la lumière suit la rotation', () => {
  const L = [0.45, -0.55, 0.7].map((v) => v / Math.hypot(0.45, 0.55, 0.7)) as unknown as V3;
  const shift = (pose: HeadPose) => sheenShift({ R: headMatrix(pose), C: cameraMatrix(pose), L });
  it('nul de face ; le reflet glisse sur les trois axes, à contre-sens en lacet, sans saut d’un dixième de degré', () => {
    expect(Math.abs(shift({}).across) + Math.abs(shift({}).along)).toBeLessThan(1e-9);
    expect(shift({ yaw: 30 }).across).toBeLessThan(-0.3);
    expect(shift({ pitch: 30 }).along).toBeGreaterThan(0.2);
    expect(Math.abs(shift({ roll: 60 }).across) + Math.abs(shift({ roll: 60 }).along)).toBeGreaterThan(0.3);
    for (const a of [-170, -90, 0, 90, 170]) expect(Math.abs(shift({ roll: a + 0.1 }).across - shift({ roll: a }).across)).toBeLessThan(0.01);
  });
});

describe('passe 53 : inertie et pivot', () => {
  it('après un coup de roulis, la pose en retard dépasse puis revient, sans saut d’une image à l’autre', () => {
    const frames = swing((t) => ({ roll: t < 0.5 ? 60 * Math.min(1, t / 0.5) : 60 }), 48);
    const lags = frames.map((f) => f.lag.roll ?? 0);
    expect(Math.max(...lags)).toBeGreaterThan(61);
    expect(Math.abs(lags[47]! - 60)).toBeLessThan(2);
    for (let i = 1; i < lags.length; i++) expect(Math.abs(lags[i]! - lags[i - 1]!)).toBeLessThan(12);
  });
});

describe('passe 53 : teintes par groupe et sous-groupe, reflets réglables', () => {
  it('les clés se composent : rôle partout, masse, clé exacte', () => {
    expect(tintOf({ '*/sheen': { hue: 10 }, far: { hue: 5, chroma: 0.5 }, 'far/sheen': { light: 0.1 } }, 'far/sheen')).toEqual({ hue: 15, chroma: 0.5, light: 0.1 });
    const pal = lacquerPalette(resolveAppearance('#ee3b01', Appearance.parse({}), { model: 'hair' })); const t = tintedPalette(pal, { far: { hue: 40 } });
    expect(t.group!('near/body').gray(LQ.lit)).toBe(pal.gray(LQ.lit));
    expect(t.group!('far/body').gray(LQ.lit)).not.toBe(pal.gray(LQ.lit));
  });
  it('sans teinte utile le rendu est identique ; une teinte colore son groupe, même de dos', () => {
    for (const pose of [{}, { yaw: 180 }]) {
      const plain = turnSvg(2, pose);
      expect(turnSvg(2, pose, { tints: { absent: { hue: 90 } } })).toBe(plain);
      expect(turnSvg(2, pose, { tints: { far: { hue: 90 } } })).not.toBe(plain);
    }
  });
  it('les lois de reflet de la nappe et de la mèche se règlent séparément', () => {
    const sheen = (fin: Parameters<typeof sweepShape>[1]) => sweepShape(S, fin);
    const area = (kind: string, h: ReturnType<typeof sweepShape>): string => JSON.stringify([...h.pieces, ...h.under].filter((q) => q.group === kind).map((q) => [q.ring, q.opacity]));
    const narrow = sheen({ sheet: { width: 0.6 } });
    expect(area('far/sheen', narrow)).not.toBe(area('far/sheen', H));
    expect(area('flick/sheen', narrow)).toBe(area('flick/sheen', H));
    expect(finishOf({ sheet: { width: 99 } }).sheet.width).toBeLessThanOrEqual(2);
    expect(finishOf({}).surfaces).toBe(SWEEP_FINISH.surfaces);
    expect(generatedRepresentation('sweep', 2, { sheet: { intensity: 0 } })).toBeTruthy();
  });
});
