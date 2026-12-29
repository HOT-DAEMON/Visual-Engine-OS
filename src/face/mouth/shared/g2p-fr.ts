import type { Phone } from './anatomy';

/**
 * TEXTE FRANÇAIS → PHONÈMES HORODATÉS, par règles orthographiques ordonnées (le français se lit assez régulièrement). Ce n'est pas un aligneur :
 * les durées sont des moyennes (allongement de la syllabe finale de groupe), sans liaison ni nombres en chiffres. Clés = `PHONEMES` (3D) et `VISEME_2D` (2D).
 */
/** `_` = « e » final muet : il ne s'entend pas, mais adoucit c/g, dénasalise « une » et voise « rose ». */
const V = 'aàâeéèêëiîïoôöuûùüy_';
const isV = (c: string | undefined): boolean => !!c && V.includes(c);

/** Mots que les règles liraient mal (outils grammaticaux, finales prononcées ou muettes par exception). */
const WORDS: Readonly<Record<string, string>> = {
  et: 'e', est: 'E', les: 'l e', des: 'd e', mes: 'm e', tes: 't e', ses: 's e', ces: 's e', le: 'l @', je: 'j @', de: 'd @', ne: 'n @', me: 'm @', te: 't @', se: 's @', ce: 's @', que: 'k @',
  un: 'in', une: 'ue n', femme: 'f a m', monsieur: 'm @ s y eu', ville: 'v i l', mille: 'm i l', tranquille: 't R an k i l', fils: 'f i s', souvent: 's ou v an', argent: 'a R j an',
  vent: 'v an', dent: 'd an', cent: 's an', lent: 'l an', content: 'k on t an', exact: 'E g z a k t', pied: 'p y e', assez: 'a s e', accent: 'a k s an', serpent: 's E R p an', mer: 'm E R', fer: 'f E R', ver: 'v E R', hier: 'y E R', bonjour: 'b on j ou R',
};

/** [motif, phonèmes, condition(suite, précédent)] — la PREMIÈRE règle qui s'applique gagne : les graphies longues sont en tête. */
type Rule = readonly [string, string, ((next: string | undefined, prev: string | undefined) => boolean)?];
const nasal = (next: string | undefined): boolean => !isV(next) && next !== 'n' && next !== 'm';
const soft = (next: string | undefined): boolean => !!next && 'eéèêiîy_'.includes(next);
const RULES: readonly Rule[] = [
  ['_', ''], ['ex', 'E g z', isV], ['euill', 'eu y'], ['ueill', 'eu y'], ['eaux', 'o'], ['eau', 'o'], ['oeu', 'eu'], ['euil', 'eu y'], ['ueil', 'eu y'], ['aill', 'a y'], ['eill', 'E y'], ['ouill', 'ou y'],
  ['oin', 'w in', nasal], ['ain', 'in', nasal], ['aim', 'in', nasal], ['ein', 'in', nasal], ['ien', 'y in', nasal], ['ail', 'a y', (n) => !n], ['eil', 'E y', (n) => !n],
  ['an', 'an', nasal], ['am', 'an', nasal], ['en', 'an', nasal], ['em', 'an', nasal], ['on', 'on', nasal], ['om', 'on', nasal],
  ['in', 'in', nasal], ['im', 'in', nasal], ['yn', 'in', nasal], ['ym', 'in', nasal], ['un', 'in', nasal], ['um', 'in', nasal],
  ['eu', 'eu'], ['oû', 'ou'], ['où', 'ou'], ['ou', 'w', isV], ['ou', 'ou'], ['oi', 'w a'], ['oî', 'w a'], ['oy', 'w a y'], ['au', 'o'], ['ai', 'E'], ['aî', 'E'], ['ay', 'E y'], ['ei', 'E'],
  ['ill', 'i y', (_, p) => !!p && !isV(p)], ['ill', 'y'],
  ['ch', 'ch'], ['ph', 'f'], ['th', 't'], ['gn', 'gn'], ['qu', 'k'], ['q', 'k'], ['gu', 'g', soft], ['ge', 'j', (n) => !!n && 'aoâô'.includes(n)],
  ['sc', 's', soft], ['cc', 'k s', soft], ['cc', 'k'], ['c', 's', soft], ['c', 'k'], ['ç', 's'], ['g', 'j', soft], ['g', 'g'], ['j', 'j'],
  ['ss', 's'], ['s', 'z', (n, p) => isV(p) && isV(n)], ['s', 's'], ['x', 'k s'], ['h', ''], ['w', 'w'],
  ['y', 'y', isV], ['y', 'i'], ['u', 'ui', (n) => n === 'i' || n === 'î'], ['u', 'ue', () => true], ['i', 'y', (n) => isV(n)], ['i', 'i'],
  ['é', 'e'], ['è', 'E'], ['ê', 'E'], ['ë', 'E'], ['a', 'a'], ['à', 'a'], ['â', 'a'], ['o', 'o'], ['ô', 'o'], ['ö', 'eu'], ['û', 'ue'], ['ù', 'ue'], ['ü', 'ue'], ['î', 'i'], ['ï', 'i'],
  ['r', 'R'],
];

export function wordToPhonemes(word: string): string[] {
  const w = word.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'e');
  if (WORDS[w]) return WORDS[w]!.split(' ');
  // Finales muettes : e, es, -ent verbal (pas -ment), consonnes s t d x z p ; -er / -ez / -et se lisent « é » ou « è ».
  let body = w, tail = '';
  if ((/([^aeiou]|i)er$/.test(body) && body.length > 3) || (/ez$/.test(body) && body.length > 2)) { body = body.slice(0, -2); tail = 'e'; }
  else if (/et$/.test(body)) { body = body.slice(0, -2); tail = 'E'; }
  else {
    if (body.length > 4 && /ent$/.test(body) && !/ment$/.test(body)) body = body.slice(0, -3) + 'e';
    else if (body.length > 2) body = body.replace(/[stdxzp]{1,2}$/, '');
    if (body.length > 2 && /e$/.test(body) && /[aeiouyéè]/.test(body.slice(0, -1))) body = body.slice(0, -1) + '_';
  }
  const out: string[] = [];
  const push = (p: string): void => { for (const k of p.split(' ')) if (k && out[out.length - 1] !== k) out.push(k); };
  for (let i = 0; i < body.length;) {
    const c = body[i]!;
    if (c === 'e' && !RULES.some(([pat, , when]) => pat.length > 1 && pat.startsWith('e') && body.startsWith(pat, i) && (!when || when(body[i + pat.length], body[i - 1])))) {
      // « e » : ouvert devant deux consonnes ou une finale, muet (schwa) devant une seule consonne suivie d'une voyelle.
      const a = body[i + 1], b = body[i + 2];
      push(a && !isV(a) && (!b || !isV(b)) && !(b === 'r' || b === 'l') ? 'E' : '@'); i++; continue;
    }
    const rule = RULES.find(([pat, , when]) => body.startsWith(pat, i) && (!when || when(body[i + pat.length], body[i - 1])));
    if (rule) { push(rule[1]); i += rule[0].length; } else { if (/[bdfklmnptvz]/.test(c)) push(c); i++; }
  }
  if (tail) { if (tail === 'e' && out[out.length - 1] === 'i') out[out.length - 1] = 'y'; push(tail); }
  return out;
}

const VOWELS = new Set(['a', 'e', 'E', 'i', 'o', 'u', 'ou', 'ue', 'eu', '@', 'an', 'on', 'in']), GLIDES = new Set(['w', 'y', 'ui']);
/** `rate` > 1 parle plus vite. La ponctuation ouvre une pause ; la dernière voyelle de chaque groupe est allongée (accent français). */
export function textToPhones(text: string, rate = 1): Phone[] {
  const out: Phone[] = [];
  let t = 0.08;
  for (const group of text.split(/[.,;:!?…\n]+/)) {
    const seq = group.split(/[^A-Za-zÀ-ÿœŒ]+/).filter(Boolean).flatMap(wordToPhonemes);
    if (!seq.length) continue;
    const last = seq.map((p) => VOWELS.has(p)).lastIndexOf(true);
    seq.forEach((p, i) => {
      const dur = (VOWELS.has(p) ? (p.length === 2 && p.endsWith('n') ? 0.14 : 0.11) * (i === last ? 1.5 : 1) : GLIDES.has(p) ? 0.055 : 0.075) / rate;
      out.push({ p, start: Math.round(t * 1000) / 1000, dur: Math.round(dur * 1000) / 1000 });
      t += dur;
    });
    t += 0.24 / rate;
  }
  return out;
}
