/** Réglages de nez des campagnes (docs/NOSE-VOLUME-CAMPAIGN.md) : base | lo | hi (extrêmes des leviers d'anatomie) | asym (combinaison asymétrique tirée de la graine). */
const rng = (seed: number): (() => number) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export function settingNose(setting: string, seed: number): Record<string, unknown> {
  if (setting === 'base') return { volume: {} };
  if (setting === 'lo') return { volume: { depthSkew: -1, columella: { thickness: 0 } }, alae: { thickness: 0, attachment: 0 } };
  if (setting === 'hi') return { volume: { depthSkew: 1, columella: { thickness: 1 } }, alae: { thickness: 1, attachment: 1 } };
  if (setting === 'asym') {
    const r = rng(seed), u = (): number => 2 * r() - 1;
    return { volume: { septum: u(), depthSkew: u(), columella: { thickness: r() }, skin: r(), depth: r() }, morph: { alae: { asymmetry: u() } }, nostrils: { asymmetry: u() }, alae: { thickness: r(), attachment: r() } };
  }
  throw new Error(`réglage inconnu : ${setting}`);
}

