/** Noms courts des chemins pilotés (évite 60 chaînes dupliquées et les fautes de frappe : un test vérifie que chacun existe dans `PATH_RANGES`). */
export const K = {
  open: 'mouth.open', curve: 'mouth.curve', asym: 'mouth.cornerAsym', wave: 'mouth.lineWave', folds: 'mouth.cornerFolds',
  tU: 'mouth.teeth.upper', tL: 'mouth.teeth.lower', gums: 'mouth.gums', tongue: 'mouth.tongue', cavity: 'mouth.cavity',
  span: 'mouth.aperture.span', shape: 'mouth.aperture.shape', center: 'mouth.aperture.centerBias', edge: 'mouth.aperture.edge',
  irreg: 'mouth.aperture.irregularity', line: 'mouth.aperture.lineWeight', locAt: 'mouth.aperture.local.at', locAmt: 'mouth.aperture.local.amount',
  cDepth: 'mouth.commissure.depth', pinch: 'mouth.commissure.pinch', dimple: 'mouth.commissure.dimple', crease: 'mouth.commissure.crease',
  tension: 'mouth.lips.tension', roll: 'mouth.lips.roll', sag: 'mouth.lips.sag', proj: 'mouth.lips.projection', vermH: 'mouth.lips.vermilion.height', lowC: 'mouth.lips.lower.center',
  sulcus: 'mouth.lips.sublabial.sulcus', subC: 'mouth.lips.sublabial.center', bumpL: 'mouth.lips.sublabial.bumpLeft', bumpR: 'mouth.lips.sublabial.bumpRight',
  furD: 'mouth.lips.furrows.depth', furN: 'mouth.lips.furrows.density', furI: 'mouth.lips.furrows.irregularity', tOut: 'mouth.oral.tongue.out',
  smile: 'deform.expression.smile', grimace: 'deform.expression.grimace', anger: 'deform.expression.anger', surprise: 'deform.expression.surprise',
  pucker: 'mouth.shape.pucker',
  disgust: 'deform.expression.disgust', disdain: 'deform.expression.disdain', ooh: 'deform.expression.ooh', caric: 'deform.expression.caricature',
  clench: 'deform.articulation.clench', jaw: 'deform.articulation.jawShift', protr: 'deform.articulation.protrusion',
  tPos: 'mouth.oral.tongue.position', tuck: 'mouth.dentition.tuck', dFam: 'mouth.dentition.family',
} as const;
