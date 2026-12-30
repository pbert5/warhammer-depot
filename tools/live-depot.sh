#!/bin/sh
set -eu

case "${1:-}" in
    ''|-h|--help|help)
        echo "Usage: $0 <compose-command> [arguments...]"
        echo 'Examples: ps, config --quiet, up -d --build --wait, logs --tail=50 web'
        exit 0
        ;;
    -*) echo 'Specify a Compose command before its options.' >&2; exit 2 ;;
esac

umask 0002
CDPATH= cd -- "$(dirname -- "$0")/.."
if [ ! -r .env.local ]; then
    echo 'The live Depot project requires a readable .env.local in the Warhammer checkout.' >&2
    exit 1
fi

WARHAMMER_PARENT_REVISION=$(git rev-parse HEAD)
DEPOT_SOURCE_REVISION=$(git -C vendor/depot rev-parse HEAD)
export WARHAMMER_PARENT_REVISION DEPOT_SOURCE_REVISION

# Preserve the operator's chosen LAN inspection overlay on subsequent runs.
protection=runtime/live/depot-protection.yaml
if [ -e "$protection" ] || [ -L "$protection" ]; then
    [ -s "$protection" ] || { echo 'Invalid Depot protection overlay' >&2; exit 1; }
    set -- -f "$protection" "$@"
fi

exec docker compose --project-name depot --env-file .env.local \
    -f vendor/depot/compose.yaml -f compose.unit-art.yaml -f compose.depot-live.yaml "$@"
