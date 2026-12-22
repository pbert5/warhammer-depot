#!/usr/bin/env bash
# Reuse verified shared kits and keep going if one remote photo has changed.
set -euo pipefail
cd "$(dirname "$0")/../integration/unit-art"
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
declare -A verified
failed=0
while read -r path digest url; do
  if [[ -f $path ]] && echo "$digest  $path" | sha256sum --check --status; then
    verified[$digest]=$path
    continue
  fi
  mkdir -p "$(dirname "$path")"
  if [[ -n ${verified[$digest]:-} ]]; then
    install -m 644 "${verified[$digest]}" "$path"
  elif curl --fail --silent --show-error --location --retry 2 --max-time 30 --proto '=https' "$url" -o "$tmp" &&
      echo "$digest  $tmp" | sha256sum --check --status; then
    install -m 644 "$tmp" "$path"
    verified[$digest]=$path
  else
    echo "Missing or changed photo for $path" >&2
    failed=1
  fi
done < <(cat photos.txt previews.txt)
exit "$failed"
