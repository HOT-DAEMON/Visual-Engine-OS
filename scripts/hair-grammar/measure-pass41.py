#!/usr/bin/env python3
"""Passe 41 — forme de l'OURLET : références (masque) contre moteur (contour exporté par `hem-engine.ts`), MÊME estimateur (`hem_stats.py`).
Usage : python3 -I scripts/hair-grammar/measure-pass41.py <engine-hem.json> [sortie.json]
Références mesurées : 06 (carré ondulé, de face, fond blanc : seule référence d'ourlet ancrée dans `measure-cuts.py`). Les autres (19, 21, 05) sont lues à l'œil dans docs/HAIR-PASS41-MEASURE.md.
"""
from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent


def load(name: str, f: Path):
    sp = importlib.util.spec_from_file_location(name, f)
    m = importlib.util.module_from_spec(sp)  # type: ignore[arg-type]
    sp.loader.exec_module(m)  # type: ignore[union-attr]
    return m


mc = load('measure_cuts', HERE / 'measure-cuts.py')
hs = load('hem_stats', HERE / 'hem_stats.py')


def ref_contour(rid: str) -> tuple[np.ndarray, np.ndarray]:
    cfg = mc.REFS[rid]
    m = mc.segment_ref(cfg, ROOT)
    eye, chin, cx = cfg['eye'], cfg['chin'], cfg['cx']
    H = 2.0 * (chin - eye)
    W = m.shape[1]
    s = (np.arange(W) - cx) / H
    b = np.full(W, np.nan)
    for x in range(W):
        yy = np.nonzero(m[:, x])[0]
        if len(yy):
            b[x] = (yy.max() - eye) / H + 0.5   # repère moteur : t = 0 au sommet, 1 au menton = yeux + 0,5 H
    return s, b


def q(v: list[float], p: float) -> float:
    a = np.array([x for x in v if x is not None and np.isfinite(x)])
    return float(np.percentile(a, p)) if len(a) else float('nan')


def main() -> None:
    eng = json.loads(Path(sys.argv[1]).read_text())
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else None
    res: dict = {'ref': {}, 'engine': {}}
    s, b = ref_contour('06')
    res['ref']['06'] = hs.hem_stats(s, b)
    keys = ['tips_per_H', 'prot_med', 'prot_p90', 'q_med', 'share_sharp', 'share_round']
    for fam in sorted({r['family'] for r in eng}):
        per: dict[str, list[float]] = {k: [] for k in keys + ['n', 'spacing_cv', 'hf_rms']}
        for r in (r for r in eng if r['family'] == fam):
            bb = np.array([np.nan if v is None else v for v in r['b']])
            st = hs.hem_stats(np.array(r['s']), bb, boot=0 + 1)
            if st.get('n', 0) == 0:
                for k in per:
                    per[k].append(float('nan'))
                if st.get('hf_rms') is not None:
                    per['hf_rms'][-1] = st['hf_rms']
                continue
            per['hf_rms'].append(st['hf_rms'] if st.get('hf_rms') is not None else float('nan'))
            for k in keys:
                per[k].append(st[k]['v'])
            per['n'].append(st['n'])
            per['spacing_cv'].append(st['spacing_cv'] if st.get('spacing_cv') is not None else float('nan'))
        res['engine'][fam] = {k: dict(p10=round(q(v, 10), 4), med=round(q(v, 50), 4), p90=round(q(v, 90), 4)) for k, v in per.items()}
    r6 = res['ref']['06']
    print('RÉF 06 (n bouts = %d, étendue %.2f H)' % (r6['n'], r6['span']))
    for k in keys:
        print('  %-12s %8.4f  IC90 [%.4f ; %.4f]' % (k, r6[k]['v'], r6[k]['ci90'][0], r6[k]['ci90'][1]))
    print('  spacing_med  %s   spacing_cv %s   hf_rms %s' % (r6['spacing_med'], r6['spacing_cv'], r6['hf_rms']))
    for fam, d in res['engine'].items():
        print('MOTEUR %s' % fam)
        for k in keys + ['n', 'spacing_cv', 'hf_rms']:
            print('  %-12s p10 %8.4f  méd %8.4f  p90 %8.4f' % (k, d[k]['p10'], d[k]['med'], d[k]['p90']))
    if out:
        out.write_text(json.dumps(res, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
