import type { Shot } from './kit';

/** Chaque paramètre du nez volumétrique : réglage bas, réglage haut, famille et vue où il DOIT se voir (preuves : artefacts/nose-volume/). */
export interface ParamProof { readonly id: string; readonly family: string; readonly lo: Record<string, unknown>; readonly hi: Record<string, unknown>; readonly view: Shot }
const vol = (o: object): Record<string, unknown> => ({ volume: o });
export const PARAMS: readonly ParamProof[] = [
  { id: 'volume.skin', family: 'charnu', lo: vol({ skin: 0 }), hi: vol({ skin: 1 }), view: { yaw: 30 } },
  { id: 'volume.depth', family: 'droit', lo: vol({ depth: 0 }), hi: vol({ depth: 1 }), view: { pitch: 40 } },
  { id: 'volume.septum', family: 'droit', lo: vol({ septum: -1 }), hi: vol({ septum: 1 }), view: { pitch: 40 } },
  { id: 'volume.gloss', family: 'droit', lo: vol({ gloss: 0 }), hi: vol({ gloss: 1 }), view: { yaw: 30 } },
  { id: 'volume.vault.bone', family: 'droit', lo: vol({ vault: { bone: -1 } }), hi: vol({ vault: { bone: 1 } }), view: { zoom: 1.5 } },
  { id: 'volume.vault.cartilage', family: 'droit', lo: vol({ vault: { cartilage: -1 } }), hi: vol({ vault: { cartilage: 1 } }), view: { yaw: 30 } },
  { id: 'volume.alarRim', family: 'fin', lo: vol({ alarRim: -1 }), hi: vol({ alarRim: 1 }), view: { pitch: 25 } },
  { id: 'volume.material.bounce', family: 'charnu', lo: vol({ material: { bounce: 0 } }), hi: vol({ material: { bounce: 1 } }), view: { pitch: 40 } },
  { id: 'volume.material.roughness.tip', family: 'droit', lo: vol({ material: { roughness: { tip: 0 } } }), hi: vol({ material: { roughness: { tip: 1 } } }), view: {} },
  { id: 'volume.material.roughness.alae', family: 'droit', lo: vol({ material: { roughness: { alae: 0 } } }), hi: vol({ material: { roughness: { alae: 1 } } }), view: { yaw: 35, pitch: 15 } },
  { id: 'volume.shadow', family: 'droit', lo: vol({ shadow: 0 }), hi: vol({ shadow: 1 }), view: {} },
  { id: 'nostrils.visibility', family: 'droit', lo: { nostrils: { visibility: 0 } }, hi: { nostrils: { visibility: 1 } }, view: {} },
  { id: 'nostrils.opening', family: 'droit', lo: { nostrils: { opening: 0 } }, hi: { nostrils: { opening: 1 } }, view: { pitch: 40 } },
  { id: 'nostrils.shape', family: 'droit', lo: { nostrils: { shape: 0 } }, hi: { nostrils: { shape: 1 } }, view: { pitch: 40 } },
  { id: 'nostrils.rim', family: 'droit', lo: { nostrils: { rim: 0 } }, hi: { nostrils: { rim: 1 } }, view: { pitch: 40 } },
  { id: 'morph.alae.asymmetry', family: 'droit', lo: { morph: { alae: { asymmetry: -1 } } }, hi: { morph: { alae: { asymmetry: 1 } } }, view: { pitch: 25 } },
  { id: 'morph.alae.arch', family: 'droit', lo: { morph: { alae: { arch: -1 } } }, hi: { morph: { alae: { arch: 1 } } }, view: { yaw: 60 } },
  { id: 'morph.columella.drop', family: 'droit', lo: { morph: { columella: { drop: -1 } } }, hi: { morph: { columella: { drop: 1 } } }, view: { yaw: 90 } },
  { id: 'morph.tip.point', family: 'bouton', lo: { morph: { tip: { point: -1 } } }, hi: { morph: { tip: { point: 1 } } }, view: {} },
  { id: 'morph.tip.cleft', family: 'bouton', lo: { morph: { tip: { cleft: 0 } } }, hi: { morph: { tip: { cleft: 1 } } }, view: {} },
  { id: 'groove.depth', family: 'charnu', lo: { groove: { depth: 0 } }, hi: { groove: { depth: 1 } }, view: { yaw: 45 } },
  { id: 'groove.length', family: 'droit', lo: { groove: { length: 0 } }, hi: { groove: { length: 1 } }, view: { yaw: 45 } },
  { id: 'domes.prominence', family: 'charnu', lo: { domes: { prominence: 0 } }, hi: { domes: { prominence: 1 } }, view: { yaw: 30 } },
  { id: 'domes.separation', family: 'charnu', lo: { domes: { separation: 0 } }, hi: { domes: { separation: 1 } }, view: { pitch: 40 } },
  { id: 'sidewall.slope', family: 'droit', lo: { sidewall: { slope: 0 } }, hi: { sidewall: { slope: 1 } }, view: {} },
  { id: 'sidewall.concavity', family: 'droit', lo: { sidewall: { concavity: 0 } }, hi: { sidewall: { concavity: 1 } }, view: {} },
  { id: 'junction.cheek', family: 'droit', lo: { junction: { cheek: 0 } }, hi: { junction: { cheek: 1 } }, view: { yaw: 30 } },
  { id: 'alae.volume', family: 'droit', lo: { alae: { volume: 0 } }, hi: { alae: { volume: 1 } }, view: { yaw: 30 } },
  { id: 'alae.thickness', family: 'charnu', lo: { alae: { thickness: 0 } }, hi: { alae: { thickness: 1 } }, view: { yaw: 30, zoom: 2.4 } },
  { id: 'alae.attachment', family: 'charnu', lo: { alae: { attachment: 0 } }, hi: { alae: { attachment: 1 } }, view: { yaw: 45, zoom: 2.4 } },
  { id: 'volume.columella.thickness', family: 'droit', lo: vol({ columella: { thickness: 0 } }), hi: vol({ columella: { thickness: 1 } }), view: { yaw: 60, zoom: 2.4 } },
  { id: 'volume.depthSkew', family: 'epate', lo: vol({ depthSkew: -1 }), hi: vol({ depthSkew: 1 }), view: { pitch: 55, lit: false, zoom: 3 } },
];
