import type { ResolvedAppearance } from '../../appearance';
import { checkHairLockContract } from '../interop';
import { inkIn, ISO_PX } from '../iso-verify';
import { rasterize } from '../render-fast';
import { inventory } from './build';
import { hairPalette, restituteGroup, restituteScene, scopedProfile } from './restitute';
import { GRAY_PALETTE, RIBBON_STYLE, ribbonScene } from '../ribbon-scene';
import type { RibbonProfile } from '../ribbon';
import { verifyRibbonAnatomy, verifyRibbonGeometry, verifyRibbonStyle } from '../ribbon-verify';
import type { Check, Report } from '../verify';
import type { HairRepresentation } from './types';

/**
 * COUCHE DE VÉRIFICATION DE LA REPRÉSENTATION COMMUNE : géométrie, anatomie, style (mêmes contrats que `verify.ts` / `ribbon-verify.ts`, réutilisés, pas recopiés) + FIDÉLITÉ de la restitution
 * (le test essentiel de la fusion : la référence extraite ressort du moteur principal sans perdre ses rubans, ses masses, ses tons ni sa silhouette).
 */
export interface FidelityReport { readonly layer: 'fidelity'; readonly checks: Check[]; readonly ok: boolean }
export interface ReprVerdict { readonly geometry: Report; readonly anatomy: Report; readonly style: Report; readonly fidelity: FidelityReport; readonly measures: Record<string, number>; readonly ok: boolean }
export interface ReprVerifyOpts { readonly ra?: ResolvedAppearance; readonly headW?: number }

const chk = (name: string, value: number, min: number, max: number): Check => ({ name, value, min, max, ok: Number.isFinite(value) && value >= min && value <= max });
const rep = <L extends 'geometry' | 'anatomy' | 'style'>(layer: L, checks: Check[]): Report => ({ layer, checks, ok: checks.every((c) => c.ok) });
const lum = (hex: string): number => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
const gray = (rgba: Uint8Array, i: number): number => 0.299 * (rgba[i] as number) + 0.587 * (rgba[i + 1] as number) + 0.114 * (rgba[i + 2] as number);

/** Empreinte structurelle d'un profil (FNV-1a sur son JSON) : égale avant et après restitution / conversion ⇔ la couche fidèle n'a pas été modifiée. */
export function fingerprint(P: RibbonProfile): string { const s = JSON.stringify(P); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); }
/** Étendue de la cellule d'un profil, en px (rubans, masses et tons) : cadre du rendu de vérification. */
export function profileExtent(P: RibbonProfile): { w: number; h: number } {
  let mx = 0; let my = 0; const f = P.frame;
  const eat = (u: number, v: number): void => { mx = Math.max(mx, f.ox + u * f.unit); my = Math.max(my, f.oy + v * f.unit); };
  for (const r of P.ribbons) for (const q of r.p) eat(q[0], q[1]);
  for (const s of P.solids) for (const q of s.ring) eat(q[0], q[1]);
  for (const t of P.tones) for (const r of t.rings) for (const q of r) eat(q[0], q[1]);
  return { w: Math.ceil(mx) + 4, h: Math.ceil(my) + 4 };
}

/**
 * Un ruban porte son propre dégradé si son gris mesuré dépasse 90 quelque part, qu'il a un gris par point et que ses deux bouts ne coïncident pas (≥ 0,5 px de cellule : une BOUCLE n'a pas d'axe racine → pointe).
 * Règle recopiée du constructeur à dessein (le décompte reste indépendant de lui) ; sans la condition des bouts, un ruban en boucle (ref-05) faisait compter un dégradé qui n'existe pas.
 */
const hasOwnGradient = (unit: number) => (r: RibbonProfile['ribbons'][number]): boolean => {
  if (!r.g || r.g.length !== r.p.length || r.p.length < 2 || !(Math.max(...r.g) > 90)) return false;
  const a = r.p[0] as readonly number[]; const b = r.p[r.p.length - 1] as readonly number[];
  return Math.hypot(((b[0] as number) - (a[0] as number)) * unit, ((b[1] as number) - (a[1] as number)) * unit) >= 0.5;
};

export function verifyRepresentation(rep0: HairRepresentation, o: ReprVerifyOpts = {}): ReprVerdict {
  const P = rep0.faithful; const measures: Record<string, number> = {};
  const geo: Check[] = []; const ana: Check[] = []; const sty: Check[] = []; const fid: Check[] = [];
  // — contrat des niveaux —
  geo.push(chk('niveau fidèle déclaré sans données', rep0.tiers.includes('faithful') && !P ? 1 : 0, 0, 0), chk('niveau hybride sans mèches ni liens', rep0.tiers.includes('hybrid') && !((rep0.locks?.length ?? 0) > 0 && rep0.links.length > 0) ? 1 : 0, 0, 0));
  const nLocks = rep0.locks?.length ?? 0;
  geo.push(chk('liens orphelins (ruban absent ou mèche hors plage)', rep0.links.filter((l) => !P?.ribbons.some((r) => r.id === l.ribbon) || l.lock < 0 || l.lock >= nLocks).length, 0, 0));
  const sl = rep0.solidLinks ?? [];
  geo.push(chk('liens de masses orphelins (masse absente ou mèche hors plage)', sl.filter((l) => !P?.solids[l.solid] || P.solids[l.solid]?.role !== 'hair' || l.lock < 0 || l.lock >= nLocks).length, 0, 0), chk('liens de masses qui supposent une racine ou une profondeur 3D', sl.filter((l) => (l.rootKnown as boolean) || (l.depthKnown as boolean)).length, 0, 0));
  geo.push(chk('liens qui supposent une racine ou une profondeur 3D', rep0.links.filter((l) => (l.rootKnown as boolean) || (l.depthKnown as boolean)).length, 0, 0));
  if (rep0.locks) geo.push(chk('violations du contrat HairLock', checkHairLockContract(rep0.locks, o.headW ?? 400).length, 0, 0));
  if (P) {
    for (const c of verifyRibbonGeometry(P).checks) geo.push({ ...c, name: `rubans : ${c.name}` });
    for (const c of verifyRibbonAnatomy(P).checks) ana.push({ ...c, name: `rubans : ${c.name}` });
    for (const c of verifyRibbonStyle(P).checks) sty.push({ ...c, name: `rubans : ${c.name}` });
    const before = fingerprint(P); const inv = inventory(P); const view = { ...profileExtent(P), px: ISO_PX };
    // — restitution : même rendu que la scène de référence, par le chemin du moteur principal —
    const direct = rasterize(ribbonScene(P, view), view.w * view.px, 'final');
    const via = rasterize(restituteScene(rep0, view), view.w * view.px, 'final');
    let n = 0; let both = 0; let either = 0; let dsum = 0; const hist = (b: Uint8Array): number[] => { const h = new Array<number>(8).fill(0); for (let i = 0; i < b.length; i += 4) { const k = Math.min(7, gray(b, i) >> 5); h[k] = (h[k] as number) + 1; } return h; };
    for (let i = 0; i < direct.rgba.length; i += 4) { const a = gray(direct.rgba, i); const b = gray(via.rgba, i); const ia = a < 140; const ib = b < 140; n++; if (ia && ib) both++; if (ia || ib) either++; dsum += Math.abs(a - b); }
    const ha = hist(direct.rgba); const hb = hist(via.rgba);
    measures['silhouette_iou'] = either ? both / either : 1; measures['ecart_gris_moyen'] = dsum / Math.max(1, n);
    fid.push(chk('silhouette (IoU de l\'encre) référence ↔ restitution', measures['silhouette_iou'], 0.999, 1), chk('écart moyen de gris (0-255)', measures['ecart_gris_moyen'], 0, 0.5), chk('histogramme des niveaux de gris : cases différentes', ha.filter((v, i) => Math.abs(v - (hb[i] as number)) > 0.002 * n).length, 0, 0));
    // — comptes : chemins rendus = données, comptés INDÉPENDAMMENT du constructeur —
    // Décompte sur une copie SANS place d'œil : tous les rôles sont alors peints, aucun chemin du moteur d'yeux ne se mêle au compte. La présence de l'œil est vérifiée à part.
    const Pc: RibbonProfile = { ...P, eyeSlot: undefined }; const repC: HairRepresentation = { ...rep0, faithful: Pc };
    const body = (layers: 'bands' | 'ribbons'): string => restituteGroup(repC, { k: 1, tx: 0, ty: 0 }, GRAY_PALETTE(RIBBON_STYLE.ink), 'v', { scope: 'all', layers }).markup;
    const gradients = Pc.ribbons.filter(hasOwnGradient(Pc.frame.unit)).length; const structure = body('ribbons');
    const expectStructure = inv.tones + 1 + gradients + (Pc.accessories?.length ?? 0); const gotStructure = (structure.match(/<path /g) ?? []).length;
    fid.push(chk('chemins de la structure : tons + 1 encre + dégradés (attendu − obtenu)', expectStructure - gotStructure, 0, 0));
    if (P.bands) fid.push(chk('bandes iso-ton rendues (attendu − obtenu)', inv.bands - (body('bands').match(/<path /g) ?? []).length, 0, 0));
    const inkRibbons = Pc.ribbons.filter((r) => r.p.length >= 2).length - gradients; const sub = structure.match(/<path d="([^"]*)" fill="#111111" fill-rule="nonzero"/);
    const mCount = ((sub?.[1] ?? '').match(/M/g) ?? []).length; fid.push(chk('sous-chemins d\'encre : masses + rubans non dégradés (attendu − obtenu)', Pc.solids.filter((s) => s.ring.length > 0).length + inkRibbons - mCount, 0, 0));
    if (P.eyeSlot) fid.push(chk('œil du moteur d\'yeux présent dans la restitution (défs vides = 0)', restituteGroup(rep0, { k: 1, tx: 0, ty: 0 }, GRAY_PALETTE(RIBBON_STYLE.ink), 'e', { scope: 'all', layers: 'ribbons' }).defs.join('').length > 0 ? 1 : 0, 1, 1));
    measures['trous_des_tons'] = inv.toneHoles; measures['rubans_cheveux'] = inv.ribbons.hair; measures['bandes'] = inv.bands;
    // — la couche fidèle n'a pas bougé —
    fid.push(chk('couche fidèle modifiée par la restitution (empreinte différente)', fingerprint(P) === before ? 0 : 1, 0, 0));
    // — anatomie : les cheveux restitués ne recouvrent pas les zones protégées —
    if (P.protect?.length) {
      const hairView = { ...view }; const hs = rasterize(restituteScene({ ...rep0, faithful: scopedProfile(P, 'hair') }, hairView, { scope: 'all', layers: 'ribbons' }), hairView.w * hairView.px, 'final');
      for (const z of P.protect) { const v = inkIn(hs.rgba, hs.width, P, z.box); measures[`cheveux_dans_${z.name}`] = v; ana.push(chk(`cheveux restitués dans « ${z.name} » (part d'encre)`, v, 0, 0.05)); }
    }
  }
  // — style : la palette des cheveux garde l'ordre des niveaux —
  if (o.ra) { const pal = hairPalette(o.ra); const ls = [30, 60, 90, 120, 150, 180, 210, 240].map((g) => lum(pal.gray(g))); sty.push(chk('palette des cheveux : niveaux dans le désordre', ls.filter((v, i) => i > 0 && v < (ls[i - 1] as number) - 0.01).length, 0, 0)); }
  const geometry = rep('geometry', geo); const anatomy = rep('anatomy', ana); const style = rep('style', sty); const fidelity: FidelityReport = { layer: 'fidelity', checks: fid, ok: fid.every((c) => c.ok) };
  return { geometry, anatomy, style, fidelity, measures, ok: geometry.ok && anatomy.ok && style.ok && fidelity.ok };
}
