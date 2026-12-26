/** GÉNÉRÉ par scripts/eye-refs/extract_envelopes.py (ne pas éditer) : ouverture et iris relevés sur les PIXELS de references/eyes.
 * Repère : x en fraction de la distance entre canthi (0 = interne), y en fraction de la hauteur de la boîte de l'ouverture ; rayons d'iris en fraction de la largeur. */
export const TRACED_FAMILIES = ['upswept', 'tall', 'tareme', 'fierce', 'wave', 'sleepy', 'feline', 'doll', 'flame', 'hooded', 'crown', 'petal', 'keen', 'wedge', 'sidelong', 'fringe', 'glamour', 'velvet', 'calm', 'bright'] as const;
export type TracedFamily = (typeof TRACED_FAMILIES)[number];
type P = readonly [number, number];
export interface TracedShape { readonly ref: string; readonly pi: P; readonly po: P; readonly u1: P; readonly u2: P; readonly l1: P; readonly l2: P; readonly aspect: number; readonly iris: { readonly cx: number; readonly cy: number; readonly rx: number; readonly ry: number } }
export const TRACED_SHAPES: Record<TracedFamily, TracedShape> = {
  'upswept': { ref: '14', pi: [0.0, 0.7255], po: [1.0, 0.0276], u1: [-0.0846, 0.6045], u2: [0.7744, -0.1528], l1: [1.0796, 0.96], l2: [0.2433, 1.284], aspect: 0.8346, iris: { cx: 0.6023, cy: 0.3293, rx: 0.3778, ry: 0.4328 } },
  'tall': { ref: '14', pi: [0.0, 0.4635], po: [1.0, 0.3857], u1: [0.396, -0.2644], u2: [0.4995, -0.0121], l1: [0.7393, 1.1825], l2: [0.1426, 1.1996], aspect: 0.8101, iris: { cx: 0.5074, cy: 0.4708, rx: 0.322, ry: 0.3927 } },
  'tareme': { ref: '14', pi: [0.0, 0.3705], po: [1.0, 0.6713], u1: [0.1529, -0.5053], u2: [1.0472, 0.4122], l1: [0.7637, 1.2693], l2: [0.4044, 0.9807], aspect: 0.7556, iris: { cx: 0.5067, cy: 0.4014, rx: 0.2899, ry: 0.325 } },
  'fierce': { ref: '14', pi: [0.0, 0.5425], po: [1.0, 0.2931], u1: [0.4238, -0.1202], u2: [0.476, -0.1415], l1: [1.0132, 0.3364], l2: [0.3957, 1.6834], aspect: 0.4863, iris: { cx: 0.5787, cy: 0.1898, rx: 0.3205, ry: 0.3205 } },
  'wave': { ref: '14', pi: [0.0, 0.3529], po: [1.0, 0.7252], u1: [0.4368, -0.6046], u2: [0.2453, 0.6853], l1: [0.3214, 1.2011], l2: [-0.088, 1.0474], aspect: 0.5706, iris: { cx: 0.5156, cy: 0.4702, rx: 0.2932, ry: 0.3258 } },
  'sleepy': { ref: '14', pi: [0.0, 0.4552], po: [1.0, 0.3167], u1: [0.0193, -0.142], u2: [0.7704, -0.1124], l1: [1.0514, 1.3441], l2: [0.0891, 1.0622], aspect: 0.53, iris: { cx: 0.5497, cy: 0.253, rx: 0.3164, ry: 0.3302 } },
  'feline': { ref: '33', pi: [-0.0, 0.868], po: [1.0, 0.0846], u1: [0.0726, 0.3085], u2: [0.6158, -0.208], l1: [0.5908, 1.5558], l2: [0.4354, 0.7933], aspect: 0.4124, iris: { cx: 0.4418, cy: 0.5294, rx: 0.261, ry: 0.2502 } },
  'doll': { ref: '34', pi: [-0.0, 0.6742], po: [1.0, 0.1896], u1: [0.1568, -0.4005], u2: [0.7899, 0.1128], l1: [0.9361, 0.9397], l2: [0.3364, 1.3123], aspect: 0.5864, iris: { cx: 0.4458, cy: 0.4263, rx: 0.3518, ry: 0.3284 } },
  'flame': { ref: '36a', pi: [0.0, 0.3038], po: [1.0, 0.7719], u1: [0.5084, -0.5959], u2: [0.9729, 0.7913], l1: [0.5426, 1.0356], l2: [0.1962, 1.26], aspect: 0.5654, iris: { cx: 0.3814, cy: 0.4418, rx: 0.2806, ry: 0.2806 } },
  'hooded': { ref: '38', pi: [0.0, 0.0], po: [1.0, 0.7364], u1: [0.1851, 0.1081], u2: [0.6116, 0.0598], l1: [0.4978, 1.222], l2: [0.2214, 1.0701], aspect: 0.5089, iris: { cx: 0.502, cy: 0.3987, rx: 0.3189, ry: 0.3299 } },
  'crown': { ref: '13', pi: [0.0, 0.7863], po: [1.0, 0.2427], u1: [0.1308, -0.3408], u2: [0.6728, 0.0052], l1: [0.7243, 1.2386], l2: [0.4856, 1.0579], aspect: 0.634, iris: { cx: 0.5266, cy: 0.3866, rx: 0.3554, ry: 0.3554 } },
  'petal': { ref: '13', pi: [0.0, 0.509], po: [1.0, 0.5183], u1: [0.4506, -0.2486], u2: [0.4598, -0.0886], l1: [0.7249, 1.1024], l2: [0.3634, 1.2196], aspect: 0.6037, iris: { cx: 0.5574, cy: 0.493, rx: 0.3653, ry: 0.3131 } },
  'keen': { ref: '13', pi: [0.0, 0.7036], po: [1.0, 0.2255], u1: [0.1202, -0.3011], u2: [0.5171, -0.0019], l1: [0.8605, 0.9489], l2: [0.1681, 1.2858], aspect: 0.5598, iris: { cx: 0.3046, cy: 0.4788, rx: 0.2755, ry: 0.2897 } },
  'wedge': { ref: '13', pi: [0.0, 0.4179], po: [1.0, 0.4424], u1: [0.4554, -0.2174], u2: [0.9129, -0.0624], l1: [0.79, 0.9639], l2: [0.4587, 1.39], aspect: 0.8118, iris: { cx: 0.6022, cy: 0.4564, rx: 0.3365, ry: 0.3587 } },
  'sidelong': { ref: '13', pi: [-0.0, 0.325], po: [1.0, 0.9445], u1: [0.7673, -0.385], u2: [0.8506, 0.1809], l1: [0.001, 1.0848], l2: [0.2131, 0.9872], aspect: 0.4349, iris: { cx: 0.271, cy: 0.3758, rx: 0.2635, ry: 0.2635 } },
  'fringe': { ref: '13', pi: [0.0, 0.6813], po: [1.0, 0.4103], u1: [0.023, -0.1803], u2: [0.6989, -0.1716], l1: [0.8815, 1.0053], l2: [0.4552, 1.243], aspect: 0.669, iris: { cx: 0.4402, cy: 0.5916, rx: 0.33, ry: 0.3218 } },
  'glamour': { ref: '13', pi: [0.0, 0.6029], po: [1.0, 0.4139], u1: [0.1259, 0.0068], u2: [0.7802, -0.3003], l1: [0.8144, 1.1228], l2: [0.5143, 1.1921], aspect: 0.697, iris: { cx: 0.5664, cy: 0.4573, rx: 0.332, ry: 0.332 } },
  'velvet': { ref: '13', pi: [0.0, 0.7316], po: [1.0, 0.4619], u1: [0.2196, -0.183], u2: [0.8723, -0.2016], l1: [0.8348, 1.0263], l2: [0.5894, 1.1963], aspect: 0.6607, iris: { cx: 0.5898, cy: 0.4632, rx: 0.3288, ry: 0.3206 } },
  'calm': { ref: '13', pi: [0.0, 0.7097], po: [1.0, 0.4468], u1: [0.4335, -0.0832], u2: [0.7363, -0.2693], l1: [0.5984, 1.203], l2: [0.6046, 1.0741], aspect: 0.4809, iris: { cx: 0.521, cy: 0.3778, rx: 0.3261, ry: 0.2928 } },
  'bright': { ref: '13', pi: [0.0, 0.5542], po: [1.0, 0.5112], u1: [0.2105, -0.2462], u2: [0.704, -0.1073], l1: [0.8616, 1.1734], l2: [0.1802, 1.1381], aspect: 0.7608, iris: { cx: 0.4519, cy: 0.4805, rx: 0.3405, ry: 0.3476 } },
};
/** Couleurs d'habillage MESURÉES sur la référence : `halo` = fard autour des paupières, `line` = liner du bas, `cast` = ombre portée teintée sur le globe. */
export const TRACED_PAINT: Partial<Record<TracedFamily, { readonly halo?: string; readonly line?: string; readonly cast?: string }>> = {
  'upswept': { cast: '#9d9bcb' },
  'tall': { cast: '#9e99ca' },
  'tareme': { cast: '#9b98c8' },
  'fierce': { cast: '#9c9bcc' },
  'wave': { cast: '#9e9acc' },
  'sleepy': { cast: '#9d9aca' },
  'feline': { halo: '#b54289', line: '#9e367a' },
  'doll': { halo: '#c4c6e7' },
  'flame': { halo: '#d86213' },
  'hooded': { halo: '#989297' },
};
