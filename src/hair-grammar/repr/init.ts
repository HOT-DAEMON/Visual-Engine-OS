import { inventory } from './build';
import { ALL_BUILTIN } from './builtin';
import { getRepresentation, listRepresentations, registerRepresentation } from './registry';
import type { HairRepresentation } from './types';

/**
 * INITIALISATION EXPLICITE du registre des représentations (docs/HAIR-REPR-INIT.md). Avant : le registre n'était rempli que PAR EFFET DE BORD de l'import de `builtin.ts` ; un hôte qui n'importait pas ce module
 * obtenait, en silence, le rendu procédural (`referenceHair` rend `null` quand l'id est inconnu) — la même scène donnait deux images selon l'ordre des imports.
 *
 * Choix (mesuré, pas supposé) : `src/index.ts` n'importe PAS ce module. Les profils extraits pèsent ≈ 2,2 Mo de JSON ; les importer depuis le point d'entrée les mettrait dans CHAQUE bundle, y compris pour
 * un hôte qui n'utilise aucune référence (le registre vide garantit un rendu identique à l'octet près quand `hair.reference` est absent). L'hôte qui veut les profils appelle `ensureBuiltinRepresentations()`
 * UNE fois (application, script de génération, test, bundle) : l'appel est idempotent, ne remplace jamais une représentation que l'hôte a déclarée sous le même id, et rend l'inventaire de ce qui est chargé.
 */
export interface LoadedRepresentation {
  readonly id: string;
  readonly tiers: HairRepresentation['tiers'];
  readonly pose: HairRepresentation['anchor']['pose'];
  readonly provenance: string;
  /** Couches exploitables par `hair.reference.layers` : `ribbons` (squelette de creux) et/ou `bands` (bandes iso-ton). */
  readonly layers: readonly ('ribbons' | 'bands')[];
  readonly hairRibbons: number;
  readonly hairSolids: number;
  readonly bands: number;
  readonly builtin: boolean;
}
export interface RepresentationInventory {
  readonly loaded: readonly LoadedRepresentation[];
  /** Ids attendus (profils extraits du dépôt) qui ne sont PAS dans le registre : vide après `ensureBuiltinRepresentations()`, sauf si l'hôte a vidé le registre depuis. */
  readonly missing: readonly string[];
  /** Ids déclarés par l'hôte en plus des profils du dépôt. */
  readonly hostDeclared: readonly string[];
  readonly complete: boolean;
}

const BUILTIN_IDS: ReadonlySet<string> = new Set(ALL_BUILTIN.map((r) => r.id));

function describe(rep: HairRepresentation): LoadedRepresentation {
  const inv = rep.faithful ? inventory(rep.faithful) : null;
  const layers: ('ribbons' | 'bands')[] = [];
  if (inv && (inv.ribbons.hair > 0 || inv.solids.hair > 0)) layers.push('ribbons');
  if (inv && inv.bands > 0) layers.push('bands');
  return {
    id: rep.id, tiers: rep.tiers, pose: rep.anchor.pose, provenance: `${rep.provenance.kind} : ${rep.provenance.source}`, layers,
    hairRibbons: inv?.ribbons.hair ?? 0, hairSolids: inv?.solids.hair ?? 0, bands: inv?.bands ?? 0, builtin: BUILTIN_IDS.has(rep.id),
  };
}

/** Inventaire de l'état COURANT du registre (lecture seule : ne charge rien). */
export function representationInventory(): RepresentationInventory {
  const ids = listRepresentations();
  const loaded = ids.map((id) => describe(getRepresentation(id) as HairRepresentation));
  const missing = ALL_BUILTIN.filter((r) => getRepresentation(r.id) === undefined).map((r) => r.id);
  return { loaded, missing, hostDeclared: loaded.filter((l) => !l.builtin).map((l) => l.id), complete: missing.length === 0 };
}

/**
 * Charge les profils du dépôt. IDEMPOTENT (un second appel ne change rien) ; RÉPARE un registre vidé (`clearRepresentations`) ; ne remplace jamais ce que l'hôte a déclaré sous le même id.
 * Rend l'inventaire du registre après chargement.
 */
export function ensureBuiltinRepresentations(): RepresentationInventory {
  for (const rep of ALL_BUILTIN) if (getRepresentation(rep.id) === undefined) registerRepresentation(rep);
  return representationInventory();
}

/** Garde pour les hôtes qui exigent une référence : lève une erreur qui LISTE les ids disponibles, au lieu du repli silencieux sur le procédural. */
export function requireRepresentation(id: string): HairRepresentation {
  const rep = getRepresentation(id);
  if (!rep) throw new Error(`représentation capillaire « ${id} » absente du registre ; chargées : [${listRepresentations().join(', ') || 'aucune'}] — appeler ensureBuiltinRepresentations() ou registerRepresentation()`);
  return rep;
}

/** Diagnostic d'une référence demandée par `hair.reference` : pourquoi le rendu principal restituerait ou non (sans rendre : le test de lacet et de contour reste dans `referenceHair`). */
export type ReferenceAvailability = 'ready' | 'unregistered' | 'no-faithful-layer';
export function referenceAvailability(id: string): ReferenceAvailability {
  const rep = getRepresentation(id);
  if (!rep) return 'unregistered';
  return rep.faithful ? 'ready' : 'no-faithful-layer';
}
