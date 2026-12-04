import { buildSync } from 'esbuild';
import { beforeEach, describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace, type SceneInput } from '../src';
import { faceLandmarks } from '../src/face';
import { ALL_BUILTIN } from '../src/hair-grammar/repr/builtin';
import { clearRepresentations, getRepresentation, listRepresentations, registerRepresentation } from '../src/hair-grammar/repr/registry';
import { fitYaw } from '../src/hair-grammar/repr/restitute';
import { ensureBuiltinRepresentations, referenceAvailability, representationInventory, requireRepresentation } from '../src/hair-grammar/repr/init';
import type { HairRepresentation } from '../src/hair-grammar/repr/types';
import { FaceParams } from '../src/schema';

/** Initialisation explicite du registre (docs/HAIR-REPR-INIT.md) : idempotente, réparatrice, respectueuse des déclarations de l'hôte, et le point d'entrée du moteur reste sans poids. */
const ID = 'ref-03-swept_back';
const face = (yaw: number, reference: unknown): string => {
  const f = generateRandomFace(321, { id: 'f0', transform: { x: 0, y: 0, scale: 1 }, hair: { style: 'short' as never, color: '#2b1d14', seed: 4 } });
  const host = f.objects[0] as unknown as { face: Record<string, unknown> };
  host.face = { ...host.face, headPose: { yawDeg: yaw }, hair: { ...(host.face.hair as object), reference } };
  const r = compileScene({ width: 500, height: 500, background: '#ffffff', objects: f.objects } as SceneInput);
  if (!r.ok) throw new Error(r.issues.join('\n'));
  return r.svg;
};
const fittedYaw = (): number => {
  const f = generateRandomFace(321, { id: 'f0', transform: { x: 0, y: 0, scale: 1 }, hair: { style: 'short' as never, color: '#2b1d14', seed: 4 } });
  const h = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number }; const rep = ALL_BUILTIN.find((r) => r.id === ID) as HairRepresentation;
  return fitYaw(rep.faithful!, rep.anchor, faceLandmarks(FaceParams.parse(h.face), h.width, h.height)).yawDeg;
};

beforeEach(() => { clearRepresentations(); });

describe('registre : état de départ', () => {
  it('vide : inventaire incomplet, tous les profils du dépôt manquants, aucun chargé', () => {
    const inv = representationInventory();
    expect(inv.loaded).toEqual([]); expect(inv.complete).toBe(false); expect(inv.missing).toEqual(ALL_BUILTIN.map((r) => r.id)); expect(referenceAvailability(ID)).toBe('unregistered');
  });
});

describe('ensureBuiltinRepresentations', () => {
  it('charge TOUS les profils du dépôt et en rend l\'inventaire', () => {
    const inv = ensureBuiltinRepresentations();
    expect(inv.complete).toBe(true); expect(inv.missing).toEqual([]); expect(inv.hostDeclared).toEqual([]);
    expect(inv.loaded.map((l) => l.id).sort()).toEqual(ALL_BUILTIN.map((r) => r.id).sort()); expect(inv.loaded.length).toBe(ALL_BUILTIN.length);
    for (const l of inv.loaded) { expect(l.builtin).toBe(true); expect(l.layers.length).toBeGreaterThan(0); expect(l.hairRibbons + l.hairSolids + l.bands).toBeGreaterThan(0); }
  });
  it('idempotent : un second appel ne change ni la liste, ni les objets, ni l\'inventaire', () => {
    const a = ensureBuiltinRepresentations(); const objs = listRepresentations().map((id) => getRepresentation(id));
    const b = ensureBuiltinRepresentations(); const c = ensureBuiltinRepresentations();
    expect(b).toEqual(a); expect(c).toEqual(a); expect(listRepresentations().map((id) => getRepresentation(id))).toEqual(objs);
    listRepresentations().forEach((id, i) => expect(getRepresentation(id)).toBe(objs[i]));
  });
  it('répare un registre vidé en cours de route', () => {
    ensureBuiltinRepresentations(); clearRepresentations(); expect(listRepresentations()).toEqual([]);
    expect(ensureBuiltinRepresentations().complete).toBe(true); expect(listRepresentations().length).toBe(ALL_BUILTIN.length);
  });
  it('ne remplace JAMAIS une représentation déclarée par l\'hôte sous le même id, et la distingue dans l\'inventaire', () => {
    const base = ALL_BUILTIN.find((r) => r.id === ID) as HairRepresentation; const custom: HairRepresentation = { ...base, provenance: { kind: 'derived', source: 'hôte', note: 'variante' } };
    const own: HairRepresentation = { ...base, id: 'hote-perso' };
    registerRepresentation(custom); registerRepresentation(own);
    const inv = ensureBuiltinRepresentations();
    expect(getRepresentation(ID)).toBe(custom); expect(inv.hostDeclared).toEqual(['hote-perso']); expect(inv.complete).toBe(true);
  });
  it('les couches annoncées sont celles que le profil porte réellement (crayon h09 : bandes ; planche : rubans)', () => {
    const inv = ensureBuiltinRepresentations(); const by = (id: string) => inv.loaded.find((l) => l.id === id)!;
    expect(by('ref-h09-braided_updo').layers).toContain('bands'); expect(by(ID).layers).toContain('ribbons');
    expect(by('ref-h14-curly_afro_crown').pose).toBe('frontal'); expect(by(ID).pose).toBe('three-quarter');
  });
});

describe('requireRepresentation / referenceAvailability', () => {
  it('absente : erreur qui LISTE les ids chargés (au lieu du repli silencieux) ; présente : la représentation', () => {
    expect(() => requireRepresentation(ID)).toThrow(/absente du registre.*aucune/s);
    ensureBuiltinRepresentations();
    expect(requireRepresentation(ID).id).toBe(ID); expect(referenceAvailability(ID)).toBe('ready');
    expect(() => requireRepresentation('inconnue')).toThrow(new RegExp(ID));
    expect(referenceAvailability('inconnue')).toBe('unregistered');
  });
  it('une représentation purement procédurale (sans couche fidèle) est signalée', () => {
    const base = ALL_BUILTIN[0] as HairRepresentation; const { faithful: _f, ...procedural } = base; registerRepresentation({ ...procedural, id: 'proc-seul', tiers: ['procedural'] });
    expect(referenceAvailability('proc-seul')).toBe('no-faithful-layer');
  });
});

describe('effet réel sur le rendu principal (le défaut d\'origine)', () => {
  it('SANS initialisation : la référence demandée est ignorée en silence (SVG historique) ; AVEC : elle est restituée', () => {
    const y = fittedYaw(); const ref = { id: ID };
    const sans = face(y, ref); expect(sans).not.toContain('data-repr=');
    expect(ensureBuiltinRepresentations().complete).toBe(true);
    const avec = face(y, ref); expect(avec).toContain(`data-repr="${ID}"`); expect(avec).not.toBe(sans);
  });
  it('un second appel d\'initialisation ne change pas l\'image (déterminisme)', () => {
    const y = fittedYaw(); ensureBuiltinRepresentations(); const a = face(y, { id: ID }); ensureBuiltinRepresentations(); expect(face(y, { id: ID })).toBe(a);
  });
});

describe('poids du point d\'entrée', () => {
  it('src/index.ts n\'embarque AUCUN profil extrait (le registre vide garantit un rendu identique sans `hair.reference`)', () => {
    const r = buildSync({ entryPoints: ['src/index.ts'], bundle: true, write: false, metafile: true, platform: 'node', format: 'esm', logLevel: 'silent', external: ['zod', '@resvg/resvg-js'] });
    const inputs = Object.keys(r.metafile.inputs);
    expect(inputs.filter((p) => /hair-grammar\/profiles\/.*\.json$/.test(p))).toEqual([]);
    expect(inputs.filter((p) => /hair-grammar\/repr\/(builtin|init)/.test(p))).toEqual([]);
  });
});
