#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"
umask 0002

usage() {
    printf '%s\n' "Usage: $0 {start|deploy|game|stop|restart|status|config}"
}

compose() {
    [ -r .env.local ] && [ -r runtime/munda-supabase/env ] || {
        echo 'The live Munda project requires readable .env.local and runtime/munda-supabase/env files.' >&2
        return 1
    }
    docker compose --project-name warhammer \
        --env-file .env.local \
        --env-file runtime/munda-supabase/env \
        -f compose.yaml -f compose.munda-live.yaml "$@"
}

release_game() {
    ./tools/sump-run.sh build
    ./tools/sump-run.sh test
    ./tools/sump-run.sh export
}

reload_launcher() {
    compose exec -T home nginx -t
    compose exec -T home nginx -s reload
}

start() {
    [ -r .env.local ] || { echo 'The live Munda project requires a readable .env.local.' >&2; return 1; }
    if [ ! -r runtime/munda-supabase/env ] ||
        [ "$(docker inspect --format '{{.State.Running}}' supabase_kong_mundamanager-standalone 2>/dev/null || true)" != true ]; then
        ./scripts/check-network-guard.sh >/dev/null
        ./scripts/munda-supabase.sh start
    fi
    if [ "$1" = deploy ] || ! docker image inspect warhammer-munda:live >/dev/null 2>&1; then
        WARHAMMER_PARENT_REVISION=$(git rev-parse HEAD)
        MUNDA_SOURCE_REVISION=$(git -C vendor/mundamanager rev-parse HEAD)
        export WARHAMMER_PARENT_REVISION MUNDA_SOURCE_REVISION
        compose build munda-web
    fi
    if [ "$1" = deploy ] || [ ! -s launcher/sump-run/game.pck ] || [ ! -s launcher/sump-run/game.wasm ] || [ ! -s launcher/sump-run/game.js ]; then
        release_game
    fi
    compose up -d --no-build --wait home munda-web
    reload_launcher
}

stop() {
    compose stop home munda-web
    ./scripts/munda-supabase.sh stop
}

status() {
    compose ps --all home munda-web
    docker network inspect supabase_network_mundamanager-standalone >/dev/null 2>&1 || {
        echo "Supabase network is not present" >&2
        return 1
    }
}

case "${1:-}" in
    start|deploy) start "$1" ;;
    game) release_game; compose up -d --no-build --no-deps --wait home; reload_launcher ;;
    stop) stop ;;
    restart) stop; start start ;;
    status) status ;;
    config) compose config --quiet ;;
    -h|--help|help) usage ;;
    *) usage >&2; exit 2 ;;
esac
