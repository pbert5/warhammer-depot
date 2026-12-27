#!/bin/sh
set -eu

umask 0002
cd "$(dirname "$0")/.."
library="$PWD/runtime/live/neon-models"
staging=$(mktemp -d "$PWD/runtime/live/.neon-pack.XXXXXX")
trap 'rm -rf -- "$staging"' EXIT HUP INT TERM

# A complete catalogue is required before updating the public download.
cp -al integration/neon-art "$staging/artwork"
cp -al "$library/glb" "$library/vrm" "$staging/"
cp integration/neon-models/README.md "$staging/3D-models.md"
cp integration/configuration/neon/neon-art.json "$staging/artwork-catalogue.json"
cp integration/configuration/neon/neon-models.json "$staging/model-catalogue.json"
(
    cd "$staging"
    find artwork glb vrm -type f -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
    tar -czf neon-artwork.tar.gz artwork glb vrm 3D-models.md artwork-catalogue.json model-catalogue.json SHA256SUMS
    tar -tzf neon-artwork.tar.gz > /dev/null
)
mv "$staging/neon-artwork.tar.gz" "$library/neon-artwork.tar.gz"
printf '%s\n' "$library/neon-artwork.tar.gz"
