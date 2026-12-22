/** Cas de lèvres confrontés aux références (`references/levres/`) : même identifiants dans le rendu, la mesure et les planches. */
export interface LipCase { readonly id: string; readonly cls: 'aplat' | 'satin' | 'gloss' | 'veryGloss'; readonly patch: Record<string, unknown> }
const sc = (kind: string, extra: Record<string, unknown> = {}): Record<string, unknown> => ({ mode: 'on', specular: { kind }, ...extra });
const mk = (preset: string, palette: string, sculpt: Record<string, unknown> | null, open = 0.22, plump = false): Record<string, unknown> => ({ mouth: { open, ...(plump ? { upperLip: 0.9, lowerLip: 0.25 } : {}), lips: { mode: 'detailed' }, finish: { preset, palette, ...(sculpt ? { sculpt } : {}) } } });
export const LIP_CASES: readonly LipCase[] = [
  { id: 'old-matte-red', cls: 'aplat', patch: mk('matte', 'red', null) },
  { id: 'old-satin-red', cls: 'satin', patch: mk('satin', 'red', null) },
  { id: 'old-gloss-red', cls: 'gloss', patch: mk('gloss', 'red', null) },
  { id: 'old-veryGloss-red', cls: 'veryGloss', patch: mk('veryGloss', 'red', null) },
  { id: 'new-matte-red', cls: 'aplat', patch: mk('matte', 'red', sc('streak')) },
  { id: 'new-satin-red', cls: 'satin', patch: mk('satin', 'red', sc('soft')) },
  { id: 'new-gloss-red', cls: 'gloss', patch: mk('gloss', 'red', sc('streak')) },
  { id: 'new-gloss-rose-window', cls: 'gloss', patch: mk('gloss', 'rose', sc('window')) },
  { id: 'new-veryGloss-red-multi', cls: 'veryGloss', patch: mk('veryGloss', 'red', sc('multi')) },
  { id: 'new-veryGloss-coral-streak', cls: 'veryGloss', patch: mk('veryGloss', 'coral', sc('streak', { planes: 0.7 })) },
  { id: 'plump-gloss-red', cls: 'gloss', patch: mk('gloss', 'red', sc('multi'), 0.22, true) },
  { id: 'plump-veryGloss-rose', cls: 'veryGloss', patch: mk('veryGloss', 'rose', sc('window', { planes: 0.6 }), 0.22, true) },
];
