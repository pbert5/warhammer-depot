#!/bin/sh
set -eu
umask 0002

# Keep Godot's generated imports and script UIDs off the shared source tree.
mkdir /tmp/sump-run-project
cp -a /project/. /tmp/sump-run-project/
cd /tmp/sump-run-project
rm -rf .godot
/usr/local/bin/godot "$@"
if [ -d /output ]; then
    gzip -k -n /output/game.wasm /output/game.js
    chmod -R g+rwX /output
fi
