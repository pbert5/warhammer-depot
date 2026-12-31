#!/usr/bin/env bash
set -euo pipefail

ROOT=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"
umask 0002
source tools/release-guard.bash

usage() {
    printf '%s\n' "Usage: $0 {start|build|deploy|reconcile|stop|restart|status|config}"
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

start() {
    [ -r .env.local ] || { echo 'The live Munda project requires a readable .env.local.' >&2; return 1; }
    if [ ! -r runtime/munda-supabase/env ] ||
        [ "$(docker inspect --format '{{.State.Running}}' supabase_kong_mundamanager-standalone 2>/dev/null || true)" != true ]; then
        ./scripts/check-network-guard.sh >/dev/null
        ./scripts/munda-supabase.sh start
    fi
    if [[ $1 == start ]]; then compose start --wait home munda-web; return; fi
    compose build munda-web
    verify_build warhammer-munda:live
    compose up -d --no-build --pull never --wait home munda-web
    finish_release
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
    preflight) begin_release munda preflight ;;
    deploy|reconcile) begin_release munda "$1"; start "$1" ;;
    start) start start ;;
    build) begin_release munda build; compose build munda-web; verify_build warhammer-munda:live ;;
    stop) stop ;;
    restart) stop; start start ;;
    status) status; begin_release munda status ;;
    config) compose config --quiet ;;
    -h|--help|help) usage ;;
    *) usage >&2; exit 2 ;;
esac
