import { generateRandomFace, compileScene } from '../src';
/** Statistiques de la passe 50 sur N visages 'rich' : part des yeux avec fard / marge / pli renforcé, familles d'iris de la photo 4, et compilation sans erreur. Usage : `tsx scripts/eye-stats50.ts [N=80]`. */
const N = Number(process.argv[2] ?? 80); let eyes = 0, shadow = 0, margin = 0, weight = 0, echo = 0, dots = 0, flower = 0, motifs = 0, whorl = 0, errors = 0; const bySeed: number[] = []; const detail: string[] = [];
for (let s = 1; s <= N; s++) {
  const f: any = generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 440, scale: 1 }, eyePreset: 'full' } as never);
  for (const o of f.objects.filter((x: any) => x.kind === 'eye')) {
    eyes++; const l = o.lids ?? {}; if (l.shadow) shadow++; if (l.margin) margin++; if (l.crease?.weight > 0) weight++; if (l.crease?.echo > 0) echo++; if (l.shadow?.dots > 0) dots++;
    const d = o.iris?.detail ?? {}; if (d.flower) flower++; if (d.motifs?.length) { motifs++; bySeed.push(s); } if (o.lids?.shadow || d.motifs?.length) detail.push(`${s}:${o.lids?.shadow ? 'fard' : ''}${d.motifs?.length ? '+motifs' : ''}${o.pupil?.visible === false ? '+sanspupille' : ''}`); if (d.flower?.whorl) whorl++;
  }
  try { compileScene({ width: 800, height: 900, background: '#f4ede6', objects: f.objects } as never); } catch (e) { errors++; console.log('ERREUR seed', s, String(e).slice(0, 160)); }
}
console.log(JSON.stringify({ visages: N, yeux: eyes, fard: shadow, marge: margin, pliRenforce: weight, doublePli: echo, pointsPigment: dots, fleurs: flower, fleursWhorl: whorl, motifs, erreurs: errors, graines: [...new Set(detail)].join(' ') }));
