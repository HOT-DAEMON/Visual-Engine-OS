import { z } from 'zod';
import { LIP_FINISHES, LIP_REPRESENTATIONS } from '../schema/face-mouth-ext';
import { MouthSurface, MouthVis, PALETTE_NAMES } from '../schema/face-mouth-ext2';

/**
 * MATIÈRE, REPRÉSENTATION et VISIBILITÉ de la bouche volumétrique. Palettes, finitions, modes graphiques et visibilité à 4 canaux sont
 * IMPORTÉS du contrat 2D (source unique : un rouge ajouté là-bas existe ici). Défauts neutres.
 */
const U = (d: number) => z.number().min(0).max(1).default(d);
const S = (d: number) => z.number().min(-1).max(1).default(d);
const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const Seed = z.number().int().min(0).max(0xffffffff).default(1);

/** Priorité des couleurs : `upperColor`/`lowerColor` > `palette` > `lips.color`. */
export const Finish = z.object({
  preset: z.enum(LIP_FINISHES).default('natural'),
  palette: z.enum(PALETTE_NAMES).nullable().default(null),
  upperColor: Hex.nullable().default(null), lowerColor: Hex.nullable().default(null),
  /** Dégradé : `center` −1 périphérie plus colorée … +1 centre plus coloré. */
  gradient: z.object({ to: Hex.nullable().default(null), amount: U(0.5), center: S(0) }).strict().default({}),
  liner: z.object({ color: Hex.nullable().default(null), width: U(0.3), opacity: U(0.6) }).strict().default({}),
  luminosity: S(0), saturation: S(0),
  /** Grain, sécheresse (squames et gerçures), microrelief, zone sèche (−1 bords … +1 centre). */
  surface: MouthSurface.default({}),
}).strict();

export const Repr = z.object({ mode: z.enum(LIP_REPRESENTATIONS).default('volumetric'), lineWeight: U(0.5), lineColor: Hex.nullable().default(null), coverage: U(0.55), accent: U(0.5), seed: Seed }).strict();

/** Composants dont la présence du relief (`geo`), du trait (`ink`) et du modelé (`light`) se règle séparément. */
export const VIS_PARTS = ['cupid', 'tubercle', 'philtrum', 'nasolabial', 'mentolabial', 'furrows', 'border', 'closure', 'commissure', 'cleft', 'gloss', 'pigment', 'teeth', 'gums', 'tongue', 'saliva'] as const;
export type VisPart = (typeof VIS_PARTS)[number];
export const Vis = z.record(z.enum(VIS_PARTS), MouthVis.partial()).default({});

/** Nez dessiné UNIQUEMENT en gros plan (sans tête hôte) : il donne l'échelle et le philtrum. `width` = largeur des ailes, `projection` = saillie. */
export const Nose = z.object({ show: z.boolean().default(true), width: U(0.5), projection: U(0.5), tip: U(0.5) }).strict();
