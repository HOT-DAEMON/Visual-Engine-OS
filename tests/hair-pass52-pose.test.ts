import { describe, expect, it } from 'vitest';
import { hairAppearance } from '../src/render/face/hair-look';
import { eyeCover, issuesOf, measure, renderShot } from '../scripts/hair-grammar/lib-render-verify';
import { faceLandmarks } from '../src/face/landmarks';
import { posedFace } from '../src/face/pose';
import { generateRandomFace } from '../src/generation/random-face';
import { ensureGenerated } from '../src/hair-grammar/puff/generated';
import { hairSway, poseRepresentation, profilePoint } from '../src/hair-grammar/repr/pose-profile';
import { refMapFromFace } from '../src/hair-grammar/repr/restitute';
import { referenceHair } from '../src/render/face/hair-reference';
import { FaceParams } from '../src/schema/face';

const host = generateRandomFace(321, { id: 'h', transform: { x: 430, y: 470, scale: 0.62 }, hair: { style: 'bald', color: '#2a1d18', seed: 4 } } as never).objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height);
const skull = posedFace(lm, 0).skull;
const H = skull.chinY - skull.topY;
const rep = ensureGenerated('sweep', 1);
const map = refMapFromFace(rep.faithful!, rep.anchor, lm, posedFace(lm, 0));
/** Coude maximal admis (variation de pente entre deux pas de 0,02) : la projection brute montait à 0,84 (raie en zigzag), la projection adoucie reste ≤ 0,31. */
const BEND = 0.4;
const hairAt = (yaw: number): string | null => {
  const face = FaceParams.parse({ ...host.face, hair: { ...(host.face.hair as object), reference: { id: rep.id, layers: 'ribbons' } } });
  const out = referenceHair('t', face, lm, hairAppearance(face.hair), yaw === 0 ? null : posedFace(lm, yaw));
  return out === null ? null : JSON.stringify(out);
};

describe('passe 52 : la coiffure de face suit la tête', () => {
  it('reste présente à tout lacet (avant : crâne nu dès 1°)', () => {
    for (const yaw of [-75, -45, -30, -15, -5, 0, 5, 15, 30, 45, 75]) expect(hairAt(yaw), `lacet ${yaw}`).not.toBeNull();
  });
  it('à lacet nul la représentation est rendue telle quelle', () => {
    expect(poseRepresentation(rep, map, skull, 0, lm.W)).toBe(rep);
    expect(poseRepresentation(rep, map, skull, 20, lm.W)).not.toBe(rep);
  });
  it('au-delà de 30° le dessin reste à la pose de 30°', () => {
    const front = (yaw: number): string => hairAt(yaw)!.replace(/<mask .*?<\/mask>/g, '');
    expect(front(30)).not.toBe(front(15));
    expect(front(60)).toBe(front(30));
    expect(front(-60)).toBe(front(-30));
  });
  it('le sommet et les longueurs ne bougent pas, le front suit', () => {
    expect(hairSway(skull, skull.topY - 0.1 * H)).toBe(0);
    expect(hairSway(skull, skull.topY + 0.1 * H)).toBeLessThan(hairSway(skull, skull.topY + 0.2 * H));
    expect(hairSway(skull, skull.topY + 0.2 * H)).toBeGreaterThan(0.9);
    expect(hairSway(skull, skull.jawY + 0.35 * H)).toBe(0);
  });
  it('aucun repli : chaque rangée reste croissante à ±30°', () => {
    const P = rep.faithful!;
    for (const yaw of [-30, 30]) {
      const f = profilePoint(P, map, skull, yaw);
      for (let v = -0.4; v <= 2.6; v += 0.05) {
        let prev = -Infinity;
        for (let u = -1.5; u <= 1.5; u += 0.01) { const x = f([u, v])[0]; expect(x, `lacet ${yaw}, u ${u.toFixed(2)}, v ${v.toFixed(2)}`).toBeGreaterThan(prev); prev = x; }
      }
    }
  });
  it('la raie et la frange restent des courbes : la projection adoucie ne crée pas de cassure', () => {
    const P = rep.faithful!;
    for (const yaw of [-30, 30]) {
      const f = profilePoint(P, map, skull, yaw);
      for (const u of [-0.6, -0.3, 0, 0.3, 0.6]) {
        const xs: number[] = [];
        for (let v = -0.5; v <= 1.2; v += 0.02) xs.push(f([u, v])[0]);
        const turn = xs.slice(2).map((x, i) => Math.abs(x - 2 * xs[i + 1]! + xs[i]!) / 0.02);
        expect(Math.max(...turn), `lacet ${yaw}, u ${u}`).toBeLessThan(BEND);
      }
    }
  });
  it('le contour de la masse arrière ne se retire pas (aucun jour à la tempe) ; seul son modelé glisse', () => {
    const posed = poseRepresentation(rep, map, skull, -30, lm.W);
    expect(posed.jawBacking).toBe(rep.jawBacking);
    expect(posed.jawBackingBands![0]).toBe(rep.jawBackingBands![0]);
    expect(posed.jawBackingBands![1]!.ring).not.toEqual(rep.jawBackingBands![1]!.ring);
  });
  it('la masse arrière part à l’opposé de la face', () => {
    const P = rep.faithful!;
    const { ox, unit, oy } = P.frame;
    const mid: [number, number] = [((skull.cx - map.tx) / map.k - ox) / unit, ((skull.topY + 0.4 * H - map.ty) / map.k - oy) / unit];
    expect(profilePoint(P, map, skull, 25)(mid)[0]).toBeGreaterThan(mid[0]);
    expect(profilePoint(P, map, skull, -25)(mid)[0]).toBeLessThan(mid[0]);
  });
  it('chaque détail de la masse arrière est découpé à sa silhouette', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const bands = ensureGenerated('sweep', seed).jawBackingBands!;
      const [ink, ...details] = bands;
      expect(ink!.ink).toBe(true);
      for (const b of details) expect(b.clip, `graine ${seed}`).toBe(details[0]!.clip);
      expect(details[0]!.clip).toEqual(ink!.ring);
    }
  });
});

describe('passe 52 : pixels, tête tournée', () => {
  it('aucune alerte géométrique ni anatomique, yeux dégagés', () => {
    for (const faceSeed of [321, 900]) for (const seed of [1, 2]) for (const yawDeg of [-75, -30, 30, 75]) {
      const A = renderShot('sweep', seed, false, { faceSeed, yawDeg });
      const B = renderShot('sweep', seed, true, { faceSeed, yawDeg });
      const tag = `visage ${faceSeed}, graine ${seed}, lacet ${yawDeg}`;
      expect(issuesOf(measure(A, B), 'sweep', { gradient: true }), tag).toEqual([]);
      expect(eyeCover(A, B, faceSeed, yawDeg), tag).toBeLessThan(0.02);
    }
  }, 120_000);
  it('le contrôle des yeux mord : une coiffure factice sur l’œil est vue', () => {
    const A = renderShot('sweep', 1, false, { yawDeg: 30 });
    const B = renderShot('sweep', 1, true, { yawDeg: 30 });
    const painted = { ...A, rgba: Uint8Array.from(A.rgba, (c, i) => (i % 4 === 3 ? c : 20)) };
    expect(eyeCover(painted, B, 321, 30)).toBeGreaterThan(0.9);
  });
});
