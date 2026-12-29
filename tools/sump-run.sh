#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"
umask 0002

compose() {
    docker compose --project-name warhammer-sump-run -f compose.sump-run.yaml "$@"
}

godot() {
    compose run --rm --no-deps "$@"
}

export_game() {
    # Godot can return zero on script import errors. Verify its output and
    # only switch the launcher's read-only bind mount to a complete release.
    staging=$(mktemp -d launcher/.sump-run-staging-XXXXXXXX)
    chmod 2775 "$staging"
    log=$(mktemp)
    trap 'rm -f "$log"; rm -rf "$staging"' EXIT
    if ! godot --volume "$ROOT/$staging:/output" sump-run-build \
        --headless --path /tmp/sump-run-project --export-release Web /output/game.html >"$log" 2>&1 ||
        grep -q 'ERROR:' "$log"; then
        cat "$log" >&2
        exit 1
    fi
    for file in game.js game.wasm game.pck; do
        if [ ! -s "$staging/$file" ]; then
            echo "Missing $file in Godot export" >&2
            exit 1
        fi
    done
    # Only the hand-authored shell sets up the game's browser interface.
    rm -f "$staging/game.html" "$staging/game.png" "$staging/game.icon.png" "$staging/game.apple-touch-icon.png"
    old="$staging-previous"
    if [ -d launcher/sump-run ]; then mv launcher/sump-run "$old"; fi
    if ! mv "$staging" launcher/sump-run; then
        if [ -d "$old" ]; then mv "$old" launcher/sump-run; fi
        exit 1
    fi
    rm -rf "$old"
    echo 'Published Sump Run to the launcher.'
}

case "${1:-}" in
    build) compose build sump-run-build ;;
    test) godot sump-run-build --headless --path /tmp/sump-run-project --script res://tests/run.gd ;;
    export) export_game ;;
    clean) compose down --remove-orphans ;;
    *) echo "Usage: $0 {build|test|export|clean}" >&2; exit 2 ;;
esac
