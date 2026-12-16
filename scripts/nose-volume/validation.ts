import { appendFileSync, readFileSync } from 'node:fs';
import { caseSpec } from '../nose-3d/kit';
import { NOSE_FAMILIES } from '../../src/face/nose/grammar';
import { cachedRenderer } from '../../src/head-turntable/verify';
import { settingNose } from './settings';
import { noseVolumeAnatomy, noseVolumeGeometry, noseVolumeStyle } from '../../src/head-turntable/nose-volume/verify';

/**
 * CAMPAGNE DE VALIDATION du nez volumétrique (docs/NOSE-VOLUME-CAMPAIGN.md) : têtes entières générées (famille × amplitude × graine × réglage), règles des trois couches.
 * Amplitudes = `variety` du générateur (natural, wide, extreme). Réglages : base | lo | hi (extrêmes des leviers d'anatomie) | asym (combinaison asymétrique tirée de la graine).
 *   tsx scripts/nose-volume/validation.ts run <variety> <seedFrom> <seedTo> <familyFrom> <familyTo> <setting> <out.jsonl> [style]
 *   tsx scripts/nose-volume/validation.ts sum <out.jsonl> [...]
 */
const [mode = "run", ...args] = process.argv.slice(2);
if (mode === 'run') {
  const [variety = 'natural', s0 = '1', s1 = '1', f0 = '0', f1 = '14', setting = 'base', out = '/tmp/val.jsonl', style] = args, fams = Object.keys(NOSE_FAMILIES).slice(+f0, +f1);
  for (let seed = +s0; seed <= +s1; seed++) for (const family of fams) {
    const t = Date.now(), spec = caseSpec({ seed, family, variety, nose: settingNose(setting, seed) }).spec;
    const checks = [...noseVolumeGeometry(spec), ...noseVolumeAnatomy(spec), ...(style ? noseVolumeStyle(spec, cachedRenderer(spec)) : [])];
    const fails = checks.filter((c) => !c.ok).map((c) => ({ id: c.id, v: c.value, min: c.min, max: c.max, kind: c.kind }));
    appendFileSync(out, `${JSON.stringify({ variety, seed, family, setting, style: !!style, rules: checks.length, fails, ms: Date.now() - t })}\n`);
  }
} else {
  const rows = args.flatMap((f) => readFileSync(f, 'utf-8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l) as { variety: string; seed: number; family: string; setting: string; rules: number; fails: { id: string; v: number; min: number; max: number; kind: string }[] }));
  const by = new Map<string, number>(); let bad = 0;
  for (const r of rows) { if (r.fails.some((f) => f.kind === 'hard')) bad++; for (const f of r.fails) by.set(`${f.id} (${f.kind})`, (by.get(`${f.id} (${f.kind})`) ?? 0) + 1); }
  console.log(`${rows.length} têtes, ${bad} avec au moins une règle bloquante en échec`);
  for (const [k, n] of [...by].sort((a, b) => b[1] - a[1])) console.log(`  ${k} : ${n}`);
}
