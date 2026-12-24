#!/usr/bin/env python3
"""Correspondance PIXEL PAR PIXEL moteur ↔ référence : réextrait l'encre, rend chaque famille au même cadrage, mesure le recouvrement (IoU)
et l'écart de contour (pixels SOURCE), écrit artefacts/eyes-pass51/correspondance-pixels.png et references/eyes/envelope-fidelity.json."""
import json, os, subprocess, sys, tempfile
import numpy as np, cv2

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
shapes = json.load(open(os.path.join(ROOT, 'references/eyes/shape-contours.json')))['shapes']
tmp = tempfile.mkdtemp()
run = lambda *a: subprocess.run(a, cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
run(sys.executable, 'scripts/eye-refs/extract_envelopes.py', '--debug', tmp)
run('npx', 'tsx', 'scripts/eye-refs/render-envelope-ink.ts', tmp)

def edge(m): return (m & ~cv2.erode(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool))
def gap(a, b):
    """Distances des pixels de contour de a au contour de b."""
    d = cv2.distanceTransform((~edge(b)).astype(np.uint8), cv2.DIST_L2, 3); return d[edge(a)]

report, rows = {}, []
for name, s in shapes.items():
    k = json.load(open(os.path.join(tmp, f'norm-{name}.json')))['k']
    ref = cv2.imread(os.path.join(tmp, f'mask-{name}.png'), 0) < 128
    r = cv2.imread(os.path.join(tmp, f'ink-only-{name}.png'))
    got = (r[:, :, 0] > 150) & (r[:, :, 1] < 110) & (r[:, :, 2] > 150)
    iou = float((ref & got).sum() / max(1, (ref | got).sum()))
    d = np.concatenate([gap(ref, got), gap(got, ref)]) / k
    report[name] = {'ref': s['ref'], 'iou': round(iou, 3), 'meanGapPx': round(float(d.mean()), 3), 'p95GapPx': round(float(np.percentile(d, 95)), 3)}
    diff = np.full(r.shape, 255, np.uint8); diff[ref & got] = (30, 30, 30); diff[ref & ~got] = (40, 40, 230); diff[got & ~ref] = (230, 130, 30)
    cells = []
    for img, label in ((cv2.imread(os.path.join(tmp, f'ref-{name}.png')), f"ref {s['ref']}"), (cv2.imread(os.path.join(tmp, f'full-{name}.png')), f'moteur : {name}'),
                       (diff, f"IoU {iou:.3f}  ecart {d.mean():.2f} px")):
        f = min(420/img.shape[1], 320/img.shape[0]); small = cv2.resize(img, None, fx=f, fy=f, interpolation=cv2.INTER_AREA)
        cell = np.full((346, 420, 3), 255, np.uint8); cell[22:22+small.shape[0], :small.shape[1]] = small
        cv2.putText(cell, label, (6, 16), cv2.FONT_HERSHEY_SIMPLEX, 0.48, (0, 0, 0), 1, cv2.LINE_AA); cells.append(cell)
    rows.append(np.hstack(cells))
    print(f"{name:12s} IoU {iou:.3f}  ecart moyen {d.mean():.2f} px  p95 {np.percentile(d, 95):.2f} px")
out = os.path.join(ROOT, 'artefacts/eyes-pass51'); os.makedirs(out, exist_ok=True)
half = (len(rows) + 1)//2
for i, part in enumerate((rows[:half], rows[half:])):
    cv2.imwrite(os.path.join(out, f'correspondance-pixels-{i+1}.png'), np.vstack(part))
json.dump(report, open(os.path.join(ROOT, 'references/eyes/envelope-fidelity.json'), 'w'), indent=1)
