import type { HairRepresentation } from './types';

/**
 * REGISTRE des représentations disponibles pour le rendu (`hair.reference.id`). Vide par défaut : le moteur principal ne charge AUCUN profil tant qu'un hôte n'en a pas déclaré
 * (aucun poids dans le bundle, rendu identique octet pour octet quand `hair.reference` est absent). `repr/builtin.ts` déclare les profils extraits du dépôt.
 */
const REG = new Map<string, HairRepresentation>();
export function registerRepresentation(rep: HairRepresentation): void { REG.set(rep.id, rep); }
export const getRepresentation = (id: string): HairRepresentation | undefined => REG.get(id);
export const listRepresentations = (): string[] => [...REG.keys()];
export function clearRepresentations(): void { REG.clear(); }
