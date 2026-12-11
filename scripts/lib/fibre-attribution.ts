import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { withFibresAblated } from '../../src/render/eye/fibre-ablation';
import { renderEyePng } from './eye-iris-atoms';

/**
 * ISOLATION DES FIBRES PAR ABLATION (passe 38) — remplace l'inférence à partir d'une seule image (passes 35-37) par une mesure exacte sur le moteur :
 * le même œil est rendu avec et sans le composant, seul le tracé de ce composant disparaît (voir `src/render/eye/fibre-ablation.ts`), et le MÊME détecteur Python
 * (`fibre_attribution`, cohérence radiale) mesure ce que la différence contient. Outil de campagne (≈ 2 s par rendu) : il ne remplace pas `verifyEye`, qui reste sans rendu.
 *
 * Composants ablatables SANS décalage des tirages : `fibres` (crochet), `layers` (couches de couleur), `slits`, `arcs`, `facets`, `rainbow`, `embers`, `bubbles` (graines propres).
 * Les couches du détail qui partagent le flux de tirage des fibres (cryptes, flammes, collerette, scintillements) ne sont pas ablatées une à une : elles tombent dans `reste`.
 */
export interface Share { readonly ampFull: number | null; readonly ampWithout: number | null; readonly ampFibres: number | null; readonly fibreShare: number | null; readonly withoutShare: number | null; readonly removedShare: number | null; readonly ampFullWide?: number | null; readonly ampWithoutWide?: number | null; readonly withoutShareWide?: number | null }
export interface Attribution {
  readonly fibres: Share;
  /** Part de l'énergie radiale qui disparaît quand on retire le composant (`removedShare`), par composant ablaté. */
  readonly composants: Record<string, number | null>;
  /** Plus grand contributeur hors fibres, et sa part. */
  readonly premierHorsFibres: { readonly nom: string; readonly part: number } | null;
  /**
   * Passe 39 — RÉSIDU après retrait de chaque composant : `withoutShare` (part de l'énergie radiale qui subsiste sans fibres) de l'œil SANS ce composant. `removedShare` est trompeur quand le composant MASQUE les fibres
   * (valeur négative : retirer les facettes de #14 / #31 augmente l'énergie des fibres) ; le résidu ne l'est pas. Calculé seulement sur demande (`withResidual`, 2 rendus de plus par composant).
   */
  readonly residuel?: Record<string, number | null>;
  /** Composant dont le retrait ramène la part hors fibres sous la moitié de sa valeur : il EXPLIQUE ce que le détecteur lit comme stries radiales non fibreuses. */
  readonly explique?: { readonly nom: string; readonly avant: number; readonly apres: number } | null;
}
type Eye = Record<string, any>;
const COMPONENTS: Record<string, (e: Eye) => Eye | null> = {
  layers: (e) => ((e.iris?.layers?.length ?? 0) > 0 ? { ...e, iris: { ...e.iris, layers: [] } } : null),
  slits: (e) => (e.iris?.detail?.slits ? { ...e, iris: { ...e.iris, detail: { ...e.iris.detail, slits: undefined } } } : null),
  arcs: (e) => (e.iris?.detail?.arcs ? { ...e, iris: { ...e.iris, detail: { ...e.iris.detail, arcs: undefined } } } : null),
  facets: (e) => (e.iris?.detail?.facets ? { ...e, iris: { ...e.iris, detail: { ...e.iris.detail, facets: undefined } } } : null),
  rainbow: (e) => (e.iris?.detail?.rainbow ? { ...e, iris: { ...e.iris, detail: { ...e.iris.detail, rainbow: undefined } } } : null),
  embers: (e) => (e.iris?.detail?.embers ? { ...e, iris: { ...e.iris, detail: { ...e.iris.detail, embers: undefined } } } : null),
  bubbles: (e) => (e.iris?.detail?.bubbles ? { ...e, iris: { ...e.iris, detail: { ...e.iris.detail, bubbles: undefined } } } : null),
};

function shareOf(full: ReturnType<typeof renderEyePng>, other: Buffer, light?: { azimuthDeg: number; elevationDeg: number }): Share {
  const dir = mkdtempSync(join(tmpdir(), 'attr-')); const a = join(dir, 'full.png'); const b = join(dir, 'abl.png'); writeFileSync(a, full.png); writeFileSync(b, other);
  void light;
  return JSON.parse(execFileSync('python3', ['scripts/eye-refs/extract_iris_atoms.py', '--png', a, String(full.cx), String(full.cy), String(full.rx), String(full.ry), 'attribution', b], { encoding: 'utf8' })) as Share;
}

/** Attribution des stries radiales d'un œil : fibres isolées (crochet) puis chaque composant ablatable. `light` : lumière de la scène (comme `fibreEvidence`). */
export function fibreAttribution(eye: Eye, light?: { azimuthDeg: number; elevationDeg: number }, withComponents = true, withResidual = false): Attribution {
  const full = renderEyePng(eye, undefined, light);
  const without = withFibresAblated(() => renderEyePng(eye, undefined, light));
  const fibres = shareOf(full, without.png);
  const composants: Record<string, number | null> = {};
  if (withComponents) for (const [name, ablate] of Object.entries(COMPONENTS)) { const e2 = ablate(eye); if (e2) composants[name] = shareOf(full, renderEyePng(e2, undefined, light).png).removedShare; }
  const best = Object.entries(composants).filter(([, v]) => v !== null).sort((x, y) => (y[1] as number) - (x[1] as number))[0];
  const out: Attribution = { fibres, composants, premierHorsFibres: best ? { nom: best[0], part: best[1] as number } : null };
  if (!withResidual) return out;
  const residuel: Record<string, number | null> = {};
  for (const [name, ablate] of Object.entries(COMPONENTS)) { const e2 = ablate(eye); if (e2) residuel[name] = fibreAttribution(e2, light, false).fibres.withoutShare; }
  const base = fibres.withoutShare; const low = Object.entries(residuel).filter(([, v]) => v !== null).sort((x, y) => (x[1] as number) - (y[1] as number))[0];
  const explique = base !== null && low && (low[1] as number) < 0.5 * base ? { nom: low[0], avant: base, apres: low[1] as number } : null;
  return { ...out, residuel, explique };
}
