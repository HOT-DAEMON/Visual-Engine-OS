import { faceLandmarks, noseGeometry, halfWidthAt, rightSamples, type FaceLandmarks } from '../face';
import { applyStylization } from '../face/stylize';
import { lightVector } from '../lighting/light';
import { lin } from '../relief/oklab';
import { parseHex } from '../core/color';
import { FaceParams, SkinComplexion, SKIN_STYLES, type SkinComplexionInput } from '../schema';
import { faceChart, zoneWeight } from '../skin/chroma/chart';
import { FAMILIES } from '../skin/chroma/marks';
import { createSampler } from '../skin/chroma/compose';
import { skinLab, BASE_COMPOSITION } from '../skin/chroma/optics';
import { rasterizeComplexion } from '../skin/chroma/raster';
import { compositeLab, detailEnergy, diffImages } from './skin-chroma-image';

/**
 * VÉRIFICATION DE RENDU de la complexion : cohérence GÉOMÉTRIQUE, ANATOMIQUE et de STYLE, mesurée sur le champ réellement rasterisé d'un visage donné.
 * Un constat faux désigne un défaut ; il ne prouve pas la beauté (la validation visuelle sur planches reste nécessaire).
 */
export interface Finding { readonly id: string; readonly category: 'geometry' | 'anatomy' | 'style'; readonly ok: boolean; readonly value: number; readonly rule: string }
export interface VerifyInput { readonly face?: unknown; readonly complexion: SkinComplexionInput; readonly skin?: string; readonly width?: number; readonly height?: number }

export function verifySkinChroma(i: VerifyInput): Finding[] {
  const p = applyStylization(FaceParams.parse(i.face ?? {})), lm: FaceLandmarks = faceLandmarks(p, i.width ?? 340, i.height ?? 420), nose = noseGeometry(p, lm);
  const skin = i.skin ?? '#c99a76', L = lightVector({ azimuthDeg: 325, elevationDeg: 48, color: '#ffffff', intensity: 1 });
  const cx = SkinComplexion.parse({ ...i.complexion, translation: { resolution: 1, ...i.complexion.translation } });
  const raster = (c: SkinComplexion) => rasterizeComplexion({ p, lm, nose, complexion: c, skin, L });
  const out: Finding[] = [], add = (id: string, category: Finding['category'], ok: boolean, value: number, rule: string): void => { out.push({ id, category, ok, value: Math.round(value * 1e4) / 1e4, rule }); };
  const im = raster(cx), lab = compositeLab(im, skin), sampler = im.sampler, chart = faceChart(lm, p.headPose.yawDeg);

  // ── Géométrie ────────────────────────────────────────────────────────────
  const samples = rightSamples(lm.outline);
  let err = 0;
  for (let y = -lm.H * 0.4; y < lm.chinY - 4; y += lm.H / 23) for (const f of [-0.85, -0.4, 0, 0.4, 0.85]) {
    const x = f * halfWidthAt(lm.outline, y, samples), q = chart.toPixel(chart.toSkin(x, y));
    err = Math.max(err, Math.hypot(q.x - x, q.y - y));
  }
  add('chart.round-trip-px', 'geometry', err < 1, err, 'pixel → peau → pixel < 1 px (marques stables)');
  const outside = sampler.marks.filter((m) => { const q = chart.toPixel(m); return q.visible && (q.y < -lm.H / 2 - 1 || q.y > lm.neck.bottomY + 1 || Math.abs(q.x) > Math.max(halfWidthAt(lm.outline, q.y, samples), q.y > lm.neck.topY ? lm.neck.half : 0) + 2); }).length;
  add('marks.on-surface', 'geometry', outside === 0, outside, 'aucune marque hors de la tête et du cou');
  let seam = 0;
  const plain = createSampler(SkinComplexion.parse({ identity: cx.identity, vascular: cx.vascular }), parseHex(skin).map(lin) as [number, number, number], { mmPerPx: 1 });
  for (const theta of [-30, -15, 0, 15, 30]) { const a = plain.sample({ theta, v: 0.99 }).albedo, b = plain.sample({ theta, v: 1.01 }).albedo; seam = Math.max(seam, Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])); }
  add('seam.head-neck', 'geometry', seam < 0.08, seam, 'continuité de l’albédo au passage menton → cou');
  let hMax = 0;
  for (let theta = -80; theta <= 80; theta += 4) for (let v = 0.05; v < 1.4; v += 0.025) { const h = sampler.height({ theta, v }).h; hMax = Math.max(hMax, Number.isFinite(h) ? Math.abs(h) : Infinity); }
  add('relief.bounded-mm', 'geometry', hMax <= 3.5, hMax, 'relief fini et ≤ 3,5 mm (la peau ne déforme pas la silhouette)');

  // ── Anatomie ─────────────────────────────────────────────────────────────
  const onMucosa = sampler.marks.filter((m) => zoneWeight(m, 'lips') > 0.5 || zoneWeight(m, 'lidUpper') > 0.8).length;
  add('marks.off-mucosa', 'anatomy', onMucosa === 0, onMucosa, 'aucun centre de marque sur les lèvres ni la paupière mobile');
  const freckles = sampler.marks.filter((m) => m.family === 'freckles'), group = cx.pigmentation.marks.find((g) => g.family === 'freckles');
  if (freckles.length > 30 && group && !group.zones) {
    const share = freckles.filter((m) => Math.max(zoneWeight(m, 'cheek'), zoneWeight(m, 'noseBridge'), zoneWeight(m, 'cheekbone'), zoneWeight(m, 'underEye'), zoneWeight(m, 'noseTip')) > 0.2).length / freckles.length;
    add('freckles.predilection', 'anatomy', share > 0.6, share, '> 60 % des éphélides sur nez et joues (zones photo-exposées)');
  }
  const bad = sampler.marks.filter((m) => m.rs < 0.2 || m.rs > 80).length;
  add('marks.scale-mm', 'anatomy', bad === 0, bad, 'tailles de marque entre 0,2 et 80 mm');
  const ref = (t: number) => createSampler(SkinComplexion.parse({ ...cx, states: { ...cx.states, time: t } }), parseHex(skin).map(lin) as [number, number, number], { mmPerPx: 1, transient: false }).sample({ theta: 30, v: 0.58 }).albedo;
  const drift = Math.abs(ref(0)[0] - ref(5000)[0]);
  add('identity.stable', 'anatomy', drift < 1e-9, drift, 'la référence d’identité ignore les états temporaires');
  const blush = (mel: number): number => skinLab({ ...BASE_COMPOSITION, mel }).L - skinLab({ ...BASE_COMPOSITION, mel, blood: BASE_COMPOSITION.blood + 0.02 }).L;
  add('vascular.masked-by-melanin', 'anatomy', blush(0.4) < blush(0.05), blush(0.4) / blush(0.05), 'un même afflux sanguin contraste moins sur peau riche en mélanine');

  // ── Style artistique ─────────────────────────────────────────────────────
  let peak = 0;
  for (const c of lab) if (c) peak = Math.max(peak, c.L);
  add('style.no-clipping', 'style', peak < 0.995, peak, 'aucune haute lumière écrêtée au blanc pur');
  const styled = new Map(SKIN_STYLES.filter((s) => s !== 'auto').map((s) => { const c = { ...cx, translation: { ...cx.translation, style: s } }; const r = raster(c); return [s, { r, lab: compositeLab(r, skin) }] as const; }));
  const eReal = detailEnergy(styled.get('realistic')!.r, styled.get('realistic')!.lab);
  if (cx.surface.pores.density > 0 || cx.surface.microrelief > 0) {
    const eAnime = detailEnergy(styled.get('anime')!.r, styled.get('anime')!.lab);
    add('style.anime-simplifies', 'style', eAnime < eReal, eAnime / Math.max(eReal, 1e-9), 'l’anime retire le microdétail (énergie fine < réaliste)');
  }
  const manga = styled.get('manga')!.lab.reduce((m, c) => (c ? Math.max(m, Math.hypot(c.a, c.b)) : m), 0);
  add('style.manga-values-only', 'style', manga < 1e-6, manga, 'manga : aucune chroma sur la peau');
  // Les marques d'identité survivent à TOUS les styles : mesuré sur le rendu, avec puis sans elles.
  const others = cx.pigmentation.marks.filter((g) => FAMILIES[g.family].salience < 1);
  if (others.length < cx.pigmentation.marks.length) for (const [name, s] of styled) {
    const without = raster({ ...cx, pigmentation: { ...cx.pigmentation, marks: others }, translation: { ...cx.translation, style: name } });
    const d = diffImages(s.lab, compositeLab(without, skin));
    add(`style.identity-kept.${name}`, 'style', d.changed > 3e-4, d.changed, 'les marques d’identité restent visibles (part de pixels qu’elles changent)');
  }
  return out;
}

/** Visibilité d'un réglage : écart mesuré entre le rendu avec et sans lui. Un réglage sans pixel changé est un paramètre ORPHELIN. */
export function measureEffect(on: SkinComplexionInput, off: SkinComplexionInput, skin = '#c99a76'): { changed: number; mean: number; peak: number } {
  const p = applyStylization(FaceParams.parse({})), lm = faceLandmarks(p, 340, 420), nose = noseGeometry(p, lm), L = lightVector({ azimuthDeg: 325, elevationDeg: 48, color: '#ffffff', intensity: 1 });
  const lab = (c: SkinComplexionInput) => compositeLab(rasterizeComplexion({ p, lm, nose, L, skin, complexion: SkinComplexion.parse({ ...c, translation: { resolution: 1.2, ...c.translation } }) }), skin);
  return diffImages(lab(on), lab(off));
}
