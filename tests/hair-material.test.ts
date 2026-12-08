import { describe, expect, it } from 'vitest';
import { describeMaterial } from '../src/hair-grammar/descriptors/material';
import { ensureBuiltinRepresentations } from '../src/hair-grammar/repr/init';
import { getRepresentation } from '../src/hair-grammar/repr/registry';
import { sampleTwin, twinProfile } from '../src/hair-grammar/puff/twin';

ensureBuiltinRepresentations();
const P = (id: string) => getRepresentation(id)!.faithful!;
describe('descripteur de matière (palette observée, passe 24)', () => {
  it('h16 blonde : bi-tonale (brun sombre / crème), teinte chaude, chaque champ étiqueté', () => {
    const m = describeMaterial(P('ref-h16-blond_curl_crown')); expect(m.stops).toEqual({ state: 'observed', value: 9 }); expect(m.shadow).toEqual({ state: 'observed', value: '#412f20' }); expect(m.light.value).toBe('#fef9b9');
    expect(m.bitonal.value).toBe(true); expect(m.hue.state).toBe('derived'); expect(m.hue.value).toBeGreaterThan(40); expect(m.hue.value).toBeLessThan(65); expect(m.lumRange.value![1]).toBeGreaterThan(220);
  });
  it('h41 brun-noir : pas de saut de luminance, teinte inconnue ou très sombre ; racine→pointe et reflets TOUJOURS inconnus', () => {
    const m = describeMaterial(P('ref-h41-braided_locks_center')); expect(m.bitonal.value).toBe(false); expect(m.lumRange.value![1]).toBeLessThan(80); expect(m.rootTip.state).toBe('unknown'); expect(m.highlights.state).toBe('unknown');
  });
  it('profil sans palette (génération) : tout est inconnu, jamais inventé', () => {
    const m = describeMaterial(twinProfile(sampleTwin(1))); for (const k of ['stops', 'shadow', 'light', 'lumRange', 'hue', 'saturation', 'bitonal'] as const) expect(m[k].state).toBe('unknown');
  });
});
