/**
 * Itération 21 : MATRICE de teinte (visage ↔ peau du corps) avec les RÉGLAGES PAR DÉFAUT de `backFigure` (tête entière, nuque, contour du corps actif). Une ligne JSON par cas.
 * 90° : fenêtres de profil (mesure, et contrôle écarté non utilisé pour le réglage) ; 135° / 180° : `backTint` (nuque de la tête contre cou du corps, mesure et contrôle). `dE76` = null : mesure NON CONCLUANTE (< 100 px de peau de nuque).
 * Usage : tsx tint-matrix.ts '[archétypes]' '[hôtes]' '[lacets]' [sortie.jsonl] ['{"sex":"female","age":30}'].
 */
import { appendFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { bodyHost } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
import { skinPick } from '../lib/skin-pick';
import { backTint } from '../lib/tint-back';
import { profileWindows, skinTintMeasureMasked } from '../../src/verify/skin-tint';
import { ARCHETYPE_NAMES } from '../../src/body/archetypes';
const archs: string[] = JSON.parse(process.argv[2] ?? 'null') ?? ARCHETYPE_NAMES, hosts: number[] = JSON.parse(process.argv[3] ?? '[3]'), yaws: number[] = JSON.parse(process.argv[4] ?? '[90,135,180]'), out = process.argv[5] ?? '/tmp/w/tint.jsonl', persona = process.argv[6] ? JSON.parse(process.argv[6]) : undefined, VB = '40 -10 300 330';
const r2 = (v: number | null): number | null => (v === null || Number.isNaN(v) ? null : +v.toFixed(2));
for (const seed of hosts) for (const yaw of yaws) for (const arch of archs) {
  const t0 = Date.now(), o = { skinAnchor: 'seam' as const, neckForward: 'auto' as const, vol: { torso: { neckLean: 1 } }, ...(persona ? { persona } : {}), ...(process.env.NAPE_FROM ? { napeTargetFrom: Number(process.env.NAPE_FROM) } : {}) };
  let row: Record<string, unknown>;
  try {
    const f = backFigure(arch, seed, yaw, VB, 900, 'auto', o);
    if (yaw >= 135) { const m = backTint(f, seed, VB); row = { dE76: r2(m.dE76), heldOutDE76: r2(m.heldOutDE76), headSkinPx: m.headSkinPx, bodySkinPx: m.bodySkinPx, headRgb: m.headRgb, bodyRgb: m.bodyRgb }; }
    else {
      const r = new Resvg(f.svg).render(), img = { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, a = bodyHost(seed, undefined, persona).a, hPx = a.h * T.scale * 3;
      const w = profileWindows(450, Math.round((T.y + T.scale * a.chinY + 10) * 3), hPx, Math.max(yaw, 20), 1), pick = skinPick(f, VB, 900), m = skinTintMeasureMasked({ img, ...w, bodyPick: pick }), cr = w.body.x1 - w.body.x0;
      const held = { x0: w.body.x0 - Math.round(cr * 0.6), x1: w.body.x1 + Math.round(cr * 0.6), y0: w.body.y0 + Math.round(0.04 * hPx), y1: w.body.y1 + Math.round(0.08 * hPx) }, h = skinTintMeasureMasked({ img, face: w.face, body: held, bodyPick: pick });
      row = { dE76: r2(m.dE), heldOutDE76: r2(h.dE), heldOutDL: r2(h.dL), heldOutDAB: r2(h.dAB), bodySkinPx: m.n };
    }
  } catch (e) { row = { error: String((e as Error).message).slice(0, 120) }; }
  const line = JSON.stringify({ arch, seed, yaw, persona: persona ?? null, ...row, ms: Date.now() - t0 }); appendFileSync(out, line + '\n'); console.log(line);
}
