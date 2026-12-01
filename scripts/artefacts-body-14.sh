#!/usr/bin/env bash
# Reproduit les planches de artefacts/body-14 (itération 14). Usage : scripts/artefacts-body-14.sh [legs|fingerprints|col|age|all]
# Prérequis : npm ci, Python 3 + Pillow + numpy. Temps total ≈ 25 min sur 1 cœur (les rendus du corps de dos durent ≈ 25 s chacun).
set -euo pipefail
cd "$(dirname "$0")/.."
step="${1:-all}"
legs() { npx tsx scripts/body-14/legs-plate.ts adultMale /tmp/legs | tail -1 > /tmp/legs/meas.json; python3 scripts/body-14/plate02_legs.py "$(cat /tmp/legs/meas.json)"; }
fingerprints() {
  git worktree add /tmp/old-tree 3a0bcf4 >/dev/null 2>&1 || true
  ln -sfn "$PWD/node_modules" /tmp/old-tree/node_modules; mkdir -p /tmp/old-tree/scripts/body-14; cp scripts/body-14/fingerprint-dump.ts /tmp/old-tree/scripts/body-14/
  (cd /tmp/old-tree && npx tsx scripts/body-14/fingerprint-dump.ts /tmp/fp-old); npx tsx scripts/body-14/fingerprint-dump.ts /tmp/fp-new
  python3 scripts/body-14/plate03_fingerprints.py
}
col() {
  mkdir -p /tmp/col
  for a in adultMale veryMuscular thin; do for f in 0 1; do npx tsx scripts/body-14/collar-shot.ts "$a" 7 "/tmp/col/$a-h7-flare$f.png" "$f"; done; done
  npx tsx scripts/body-14/collar-shot.ts adultMale 11 /tmp/col/adultMale-h11.png 1
  python3 scripts/body-14/plate01_collar.py
}
age() {
  mkdir -p /tmp/age; : > /tmp/age/log.txt
  for a in baby toddler child adultMale; do for m in on off; do npx tsx scripts/body-14/age-shot.ts "$a" "$m" 180 "/tmp/age/back-$a-$m.png" >> /tmp/age/log.txt; done; done
  for a in baby child adultMale; do for m in on off; do npx tsx scripts/body-14/age-shot.ts "$a" "$m" 90 "/tmp/age/prof-$a-$m.png" >> /tmp/age/log.txt; done; done
  python3 scripts/body-14/plate04_age.py
}
case "$step" in legs) legs;; fingerprints) fingerprints;; col) col;; age) age;; all) legs; fingerprints; col; age;; *) echo "étape inconnue : $step" >&2; exit 2;; esac
