/** Empreintes sha1 du rendu sleek / carré de la passe 39 (avec p39, sans cut) : socle de rejeu de la passe 40. Usage : npx tsx scripts/hair-grammar/fingerprint-pass39.ts > tests/fixtures/hair-pass39-fingerprints.json */
import { createHash } from 'node:crypto';
import { sampleSleek } from '../../src/hair-grammar/sleek/spec';
import { sampleBob, bobToSleek } from '../../src/hair-grammar/bob/spec';
import { buildSleek } from '../../src/hair-grammar/sleek/build';
import { sleekLook } from '../../src/hair-grammar/sleek/look';
import { sleekProfileOf } from '../../src/hair-grammar/sleek/profile';
import type { SleekSpec } from '../../src/hair-grammar/sleek/spec';
const strip = (S: SleekSpec): SleekSpec => (S.p39 ? { ...S, p39: { ...S.p39, cut: undefined } } as SleekSpec : S);
export const fingerprint = (S: SleekSpec): string => { const B = buildSleek(S); return createHash('sha1').update(JSON.stringify({ bang: B.bang.map((b) => [b.clump.c, b.clump.w]), op: B.op, prof: sleekProfileOf(B), look: sleekLook(B) })).digest('hex').slice(0, 16); };
if (process.argv[1]?.endsWith('fingerprint-pass39.ts')) {
  const out: Record<string, string> = {};
  for (let s = 1; s <= 14; s++) { out[`sleek-${s}`] = fingerprint(strip(sampleSleek(s))); out[`bob-${s}`] = fingerprint(strip(bobToSleek(sampleBob(s)))); }
  console.log(JSON.stringify(out, null, 1));
}
