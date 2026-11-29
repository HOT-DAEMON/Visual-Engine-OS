import { DEFAULT_HEAD } from '../head';
import { range as R, type FamilySpec, type HairProfile } from '../grammar';
import { v3 } from '../vec';
import { backCover, sideCover } from './frame';
import { HIME } from './hime';

/**
 * « Lob » à FRANGE RIDEAU légère (cheveux mi-longs droits, mèches fines et effilées, frange transparente partagée au milieu qui s'arrête juste au-dessus des yeux, côtés qui tombent sur les épaules).
 * Cible : référence 28. Lectures sur planche à grille (ancres posées à la main, ±10 px sur une image de 1 024 px, non mesurées pixel par pixel — le fond noir se confond avec les cheveux, voir `docs/HAIR-PASS13-REMAINING.md`) :
 * bas de frange ≈ −0,11 H par rapport à la ligne des yeux ; retombée latérale ≈ +0,9 H ; demi-largeur côté droit ≈ 0,86 H.
 * Cadre repris de la hime (`hime.ts`, rien n'est recopié) : dôme, flancs, tempes, nappes de dessous ; la frange, l'arrière et les mèches latérales sont redéfinis (pointes effilées au lieu du bord franc).
 */
const KEEP = ['underL', 'underR', 'dome', 'mass', 'templeL', 'templeR'];
const base = { follow: 0, fan: 0.1, bend: R(0, 0.1), waveAmp: R(0.01, 0.05), waveFreq: R(0.8, 1.4), flickAmt: R(0.05, 0.2), flickLen: R(0.1, 0.2), lift0: R(0.015, 0.03), lift1: R(0.03, 0.07), liftPow: R(1.2, 1.6), gravity: R(0.85, 1), width: R(0.06, 0.1), peak: R(0.3, 0.45), taper: R(1.5, 2.2), tone: R(-0.2, 1), strands: R(1, 3), layer: 'auto' as const };
const kept = HIME.families.filter((f) => KEEP.includes(f.id));
const fringe = (id: string, az: [number, number], x: number): FamilySpec => ({ ...base, id, group: 'fringe', count: 46, el: R(50, 80), az: R(...az), aim: v3(x, 1, 0.42), fan: 0.06, length: R(0.42, 0.62), width: R(0.045, 0.07), peak: R(0.15, 0.3), bend: R(0.02, 0.12), tone: R(0.1, 1) });

const families: FamilySpec[] = [
  ...kept,
  // Couverture de l'arrière du crâne (de profil il restait nu entre les mèches latérales et le rideau arrière, vu sur planche à 60°).
  backCover(20),
  ...sideCover(14),
  // Frange rideau : deux moitiés qui s'écartent d'une raie centrale ; mèches fines, pointes effilées, ouvertes (la peau se lit entre elles).
  fringe('fringeL', [-56, 0], -0.16), fringe('fringeR', [0, 56], 0.16),
  // Arrière : rideau mi-long, UNE famille dominante (comme la hime) mais aux pointes effilées.
  { ...base, id: 'back', count: 16, el: R(0, 58), az: R(100, 260), aim: v3(0, 1, -0.1), length: R(0.84, 0.94), width: R(0.16, 0.24), lift0: R(0.03, 0.05), lift1: R(0.04, 0.09), taper: R(1.1, 1.6), tone: R(-0.4, 0.3) },
  // Mèches latérales : longues et fines devant les oreilles (jusqu'aux épaules).
  { ...base, id: 'sideL', count: 9, el: R(24, 46), az: R(-80, -62), aim: v3(-0.05, 1, 0.14), length: R(0.85, 1.0), width: R(0.05, 0.08), lift0: R(0.03, 0.04), lift1: R(0.05, 0.09), tone: R(0.2, 1) },
  { ...base, id: 'sideR', count: 9, el: R(24, 46), az: R(62, 80), aim: v3(0.05, 1, 0.14), length: R(0.85, 1.0), width: R(0.05, 0.08), lift0: R(0.03, 0.04), lift1: R(0.05, 0.09), tone: R(0.2, 1) },
];

export const LOB_WISPY: HairProfile = { name: 'lob_wispy', head: DEFAULT_HEAD, field: HIME.field, families };
