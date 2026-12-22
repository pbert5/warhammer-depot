#!/usr/bin/env bash
# Cache only the reviewed files. Rerun to retry failures or restore missing photos.
set -euo pipefail
cd "$(dirname "$0")/../integration/unit-art"
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
while read -r path digest url; do
  if [[ -f $path ]] && echo "$digest  $path" | sha256sum --check --status; then
    continue
  fi
  mkdir -p "$(dirname "$path")"
  curl --fail --silent --show-error --location --retry 2 --max-time 30 --proto '=https' "$url" -o "$tmp"
  echo "$digest  $tmp" | sha256sum --check --status || { echo "Changed photo for $path" >&2; exit 1; }
  install -m 644 "$tmp" "$path"
done < photos.txt
