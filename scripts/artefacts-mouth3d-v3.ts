/**
 * Preuves de la version 3 du moteur volumétrique. `npx tsx scripts/artefacts-mouth3d-v3.ts <section…>` (sans argument : tout).
 * Comparaisons avant/après : `git worktree add /tmp/avant 1cbd1228` puis `AVANT=/tmp/avant`. La campagne croisée se lance en deux moitiés
 * (`matrice1`, `matrice2`) pour rester courte.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { generateRandomProfile } from '../src/generation/random-skull';
import { headSpecFromProfile } from '../src/head-turntable/engines/from-face';
import { defaultFrame } from '../src/head-turntable';
import * as now from '../src/mouth3d';
import { FAMILIES } from '../src/face/mouth/grammar/families';
import { crossedCases, crossedCampaign, crossedInput } from '../src/mouth3d/verify/crossed';
import { poseAt, toMouth } from '../src/mouth3d/speech';
import { encodeApng } from '../src/mouth3d/render/apng';
import { board } from './lib/board';

type Engine = typeof now;
type Cell = { label: string; png: Buffer };
const OUT = resolve('artefacts/mouth3d-v3');
mkdirSync(OUT, { recursive: true });
const head = (s: number) => headSpecFromProfile(generateRandomProfile(s), undefined, { knots: [[0, -1], [180, -1]] });
const save = (name: string, title: string, cells: Cell[], cols: number, w: number, h: number): void => { writeFileSync(`${OUT}/${name}`, board(title, cells, cols, w, h)); console.log(name, cells.length); };
const frame = defaultFrame(420);
const onHead = (E: Engine, seed: number, mouth: now.Mouth3DInput, yaw: number, pitch = 0): Buffer => E.renderHeadWithMouth(head(seed), mouth, { yaw, pitch }, { frame }).png;
const view = { width: 420, height: 340, span: 80, focusY: 7 };
const shot = (label: string, mouth: now.Mouth3DInput, o: object = {}): Cell => ({ label, png: now.renderMouth(mouth, { ...view, ...o }).png });
const smile = (): now.Mouth3DInput => now.express({}, [{ name: 'broadSmile' }]);
const teethView = { width: 420, height: 270, span: 52, focusY: 1 };

const SECTIONS: Record<string, () => void | Promise<void>> = {
  async avant() {
    const dir = process.env.AVANT;
    if (!dir) { console.log('avant : définir AVANT=<copie de la version précédente>'); return; }
    const old = (await import(resolve(dir, 'src/mouth3d/index.ts'))) as Engine;
    const rows: [string, (E: Engine) => Buffer][] = [
      ['tête, profil, cri', (E) => onHead(E, 7, E.express(E.generateMouth(7).mouth, [{ name: 'shout' }]), 90)],
      ['ouverture maximale', (E) => E.renderMouth({ jaw: { open: 0.95 } }, { ...view, width: frame.w, height: frame.h }).png],
      ['sourire : contact 11/21', (E) => E.renderMouth(E.express({}, [{ name: 'broadSmile' }]), { width: frame.w, height: frame.h, span: 46, focusY: 0 }).png],
      ['peau foncée, mode trait', (E) => E.renderMouth({ look: { skin: '#4b2e24', preset: 'dramatic' }, repr: { mode: 'minimal' } }, { width: frame.w, height: frame.h }).png],
      ['contre-jour, bouche ouverte', (E) => E.renderMouth({ jaw: { open: 0.6 }, look: { preset: 'backlit' } }, { width: frame.w, height: frame.h }).png],
    ];
    save('01-avant-apres.png', 'Avant (à gauche) · après (à droite)', rows.flatMap(([label, f]) => [{ label: `avant : ${label}`, png: f(old) }, { label: `après : ${label}`, png: f(now) }]), 2, frame.w, frame.h);
  },
  tetes() {
    const poses: [string, string | null, number, number][] = [['repos', null, 0, 0], ['sourire', 'broadSmile', 0, 0], ['rire 3/4', 'laugh', 35, 0], ['cri profil', 'shout', 90, 0], ['surprise', 'surprise', -35, -12], ['baiser', 'kiss', 60, 0]];
    save('02-tetes-entieres.png', 'Têtes entières : repos, sourire, rire, cri, surprise, baiser', [7, 21, 48, 90].flatMap((s) => poses.map(([label, name, yaw, pitch]) => {
      const m = now.generateMouth(s).mouth;
      return { label: `graine ${s} · ${label}`, png: onHead(now, s, name ? now.express(m, [{ name: name as now.ExpressionName }]) : m, yaw, pitch) };
    })), 6, frame.w, frame.h);
    const g = [['smile', 'asymmetric'], ['anger', 'snarl'], ['fear', 'scream'], ['disgust', 'gag'], ['contempt', 'smirk'], ['pain', 'grit'], ['sadness', 'crying'], ['surprise', 'oh'], ['defiance', 'pursed'], ['laugh', 'roar'], ['speech', 'OO'], ['caricature', 'grin']] as const;
    save('03-tetes-grammaire.png', 'La grammaire expressive 2D jouée par la bouche volumétrique, sur tête', g.map(([family, variant], i) => ({ label: `${family} · ${variant}`, png: onHead(now, [7, 21, 48, 90][i % 4]!, now.express(now.generateMouth([7, 21, 48, 90][i % 4]!).mouth, [{ family, variant, intensity: 1 }]), i % 3 === 2 ? 30 : 0) })), 6, frame.w, frame.h);
  },
  oral() {
    const open = { jaw: { open: 0.9 } };
    save('04-oropharynx.png', 'Isthme du gosier et articulation de la langue', [
      shot('ouverture maximale', { jaw: { open: 1 } }), shot('voile abaissé, amygdales', { ...open, palate: { velum: 0, tonsils: 1, uvula: 1 } }), shot('voile relevé, sans amygdales', { ...open, palate: { velum: 1, tonsils: 0 } }),
      shot('dos levé /k/', { jaw: { open: 0.5 }, tongue: { back: 1, tip: -0.6 } }), shot('pointe levée /l/', { jaw: { open: 0.5 }, tongue: { tip: 1 } }), shot('tangage -25°', { jaw: { open: 0.8 } }, { pitch: -25 }),
    ], 3, view.width, view.height);
    const base = smile(), tooth = (label: string, teeth: object): Cell => shot(label, { ...base, teeth }, teethView);
    save('05-dents.png', 'Anomalies, cassures, dépôts, forme d’arcade, translucidité', [
      tooth('naturel : les centrales se touchent', {}), tooth('11 bord cassé · 21 encoche', { each: { '11': { chip: 0.6, chipKind: 'edge' }, '21': { chip: 0.8, chipKind: 'notch' } } }), tooth('12/22 conoïdes · 21 fêlée', { each: { '12': { form: 'peg' }, '22': { form: 'peg' }, '21': { crack: 0.8 } } }),
      tooth('incisives de Hutchinson', { each: { '11': { form: 'notched' }, '21': { form: 'notched' } } }), tooth('gémination · hypoplasie', { each: { '11': { form: 'geminated' }, '21': { form: 'hypoplastic' }, '22': { form: 'hypoplastic' } } }), tooth('tartre', { stain: 0.8, yellowing: 0.4 }),
      tooth('arcade en V, étroite', { arch: { form: 'tapered', width: -1 } }), tooth('arcade carrée, large', { arch: { form: 'square', width: 1 } }), tooth('relief et translucidité', { each: { '11': { relief: 1, translucency: 1 }, '21': { relief: 1, translucency: 1 } } }),
    ], 3, teethView.width, teethView.height);
    const gummy = now.express({ lips: { upperFollow: 1.5 }, muscles: { upperRaise: 0.8 } }, [{ name: 'broadSmile' }]);
    save('06-gencives.png', 'Gencives : mélanine, biotype, inflammation, récession', ([['sourire gingival', {}], ['pigmentation mélanique', { melanin: 0.8 }], ['biotype fin', { thickness: 0 }], ['biotype épais', { thickness: 1 }], ['inflammation', { inflammation: 1 }], ['récession', { recession: 0.7, thickness: 0.2 }]] as [string, object][]).map(([l, gums]) => shot(l, { ...gummy, gums }, teethView)), 3, teethView.width, teethView.height);
    const wet = (label: string, saliva: object): Cell => shot(label, { jaw: { open: 0.5 }, saliva }, { span: 66 });
    save('07-salive.png', 'Salive : réfraction, adhérence au menton, continuité, épaisseur', [
      wet('gouttes jusqu’au menton', { state: 'drops', droplets: 24, dropletSize: 1.8, dropletsAt: [{ s: -0.3, t: 0.5, size: 2.2 }, { s: 0.35, t: 1.5, size: 2 }] }), wet('écoulement', { state: 'flowing' }), wet('accumulation', { state: 'pooling', pool: 1 }),
      wet('film déchiré (continuité 0)', { state: 'wet', continuity: 0 }), wet('film épais', { state: 'wet', thickness: 1, continuity: 1 }), wet('filaments', { state: 'strings', strings: 5 }),
    ], 3, view.width, view.height);
  },
  parole() {
    const text = 'Bonjour, la bouche parle. Ma langue touche les dents !', phones = now.textToPhones(text, 0.9);
    const pick = phones.filter((_, i) => i % 2 === 0).slice(0, 18);
    save('08-parole.png', `Texte → phonèmes → visèmes : « ${text} »`, pick.map((p) => shot(`/${p.p}/ à ${p.start.toFixed(2)} s`, toMouth({}, poseAt(phones, p.start + p.dur / 2)), { width: 280, height: 220 })), 6, 280, 220);
    const fps = 14, total = phones.at(-1)!.start + phones.at(-1)!.dur + 0.15, base = now.generateMouth(21).mouth, spec = head(21), f = defaultFrame(340);
    const frames = Array.from({ length: Math.ceil(total * fps) }, (_, i) => now.renderHeadWithMouth(spec, toMouth(base, poseAt(phones, i / fps)), { yaw: 14, pitch: 0 }, { frame: f }).rgba);
    writeFileSync(`${OUT}/09-parole-tete.png`, encodeApng(f.w, f.h, frames, fps));
    console.log('09-parole-tete.png', frames.length, 'images');
  },
  grammaire() {
    const all = Object.entries(FAMILIES).flatMap(([family, d]) => Object.keys(d.variants).map((variant) => ({ family, variant })));
    save('10-grammaire-55.png', 'Les 55 variantes de la grammaire 2D, en volume', all.map((l) => shot(`${l.family} · ${l.variant}`, now.express({}, [{ ...l, intensity: 1 } as never]), { width: 210, height: 170, span: 92, focusY: 5 })), 8, 210, 170);
  },
  variete() {
    save('11-variete-muscles.png', 'Muscles par côté, buccinateur, masséter', [
      shot('élévateur droit seul', { muscles: { upperRaiseR: 1 } }), shot('abaisseur gauche seul', { muscles: { lowerDepressL: 1, part: 0.3 } }), shot('buccinateur', { muscles: { buccinator: 1 } }),
      { label: 'tête : masséters effacés', png: onHead(now, 48, { cheeks: { masseter: 0 } }, 0) }, { label: 'tête : masséters forts, dents serrées', png: onHead(now, 48, { cheeks: { masseter: 1 }, jaw: { clench: 1 } }, 0) }, shot('moue : volume conservé', { muscles: { pucker: 1 } }),
    ], 3, view.width, view.height);
    save('12-variete-graines.png', '24 graines : arcade, biotype, mélanine, anomalies corrélés à la morphologie', Array.from({ length: 24 }, (_, i) => shot(`graine ${i + 1}`, now.express(now.generateMouth(i + 1).mouth, [{ name: i % 2 ? 'broadSmile' : 'shout', intensity: 0.8 }]), { width: 280, height: 220, span: 76, focusY: 6 })), 6, 280, 220);
  },
  matrice1: () => campaign(0),
  matrice2: () => campaign(1),
};

function campaign(half: 0 | 1): void {
  const all = crossedCases(), mid = Math.ceil(all.length / 2), part = half ? all.slice(mid) : all.slice(0, mid), r = crossedCampaign(part);
  const report = `lot ${half + 1}/2 : ${r.cases} cas sur ${all.length}, ${r.checks} contrôles, ${r.failures.length} échec(s) ; ${r.pairs} paires de facteurs couvertes par le plan complet\n${r.failures.map((f) => JSON.stringify(f)).join('\n')}`;
  writeFileSync(`${OUT}/matrice-lot${half + 1}.txt`, `${report}\n`);
  console.log(report);
  if (!half) save('13-matrice-croisee.png', 'Échantillon de la matrice croisée (morphologie × expression × rotation × dentition × lumière × rendu)', all.filter((_, i) => i % 9 === 0).map((c) => {
    const { mouth, view: v } = crossedInput(c);
    return { label: `m${c.morphology} ${c.expression} ${c.yaw}° ${c.light}`, png: now.renderMouth(mouth, { ...v, width: 280, height: 233 }).png };
  }), 5, 280, 233);
}

const wanted = process.argv.slice(2);
for (const name of wanted.length ? wanted : Object.keys(SECTIONS)) await SECTIONS[name]!();
