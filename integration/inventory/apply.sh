#!/bin/sh
# Run only inside Depot's disposable source tree, after the loadout overlay.
set -eu
src=$(dirname "$0")
cp "$src"/core/*.ts packages/core/src/utils/
mkdir -p packages/web/src/inventory
cp "$src"/web/* packages/web/src/inventory/
cp "$src"/shared/collection-point-estimate.tsx packages/web/src/components/shared/
cp "$src"/e2e/*.ts packages/web/e2e/
for part in data import summaries detail editor builder acceptance; do
  patch --batch --forward --fuzz=0 -p1 -i "$src/$part.patch"
done
