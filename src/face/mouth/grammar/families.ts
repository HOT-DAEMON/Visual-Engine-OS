import { anger, laugh, sadness, smile } from './families-a';
import { contempt, disgust, fear, surprise } from './families-b';
import { caricature, defiance, pain } from './families-c';
import type { ExpressionFamily, FamilyDef } from './types';
import { speech } from './visemes';

/** Table des 12 familles demandées (docs/MOUTH-ENGINE-GRAMMAR-FAMILIES.md). Ajouter une variante = ajouter une ligne ici, sans toucher à la composition. */
export const FAMILIES: Readonly<Record<ExpressionFamily, FamilyDef>> = { smile, laugh, sadness, anger, contempt, surprise, fear, disgust, defiance, speech, pain, caricature };
export const variantsOf = (f: ExpressionFamily): string[] => Object.keys(FAMILIES[f].variants);
