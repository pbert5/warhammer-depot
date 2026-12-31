#!/usr/bin/env bash
set -euo pipefail
umask 0002
cd "$(dirname "$0")/.."
source tools/release-guard.bash

compose() (
    # Preserve the operator's chosen LAN inspection overlay on subsequent runs.
    protection=runtime/live/depot-protection.yaml
    if [ -e "$protection" ] || [ -L "$protection" ]; then
        [ -s "$protection" ] || { echo 'Invalid Depot protection overlay' >&2; exit 1; }
        set -- -f "$protection" "$@"
    fi

    docker compose --project-name depot --env-file .env.local \
        -f vendor/depot/compose.yaml -f compose.unit-art.yaml -f compose.depot-live.yaml "$@"
)

case "${1:-}" in
    config|ps|logs|images|top|exec|stop|start|restart) compose "$@"; exit ;;
    build|status|deploy|reconcile|preflight) action=$1 ;;
    up)
        case "$*" in
            "up -d --no-build --wait") compose start --wait; exit ;;
            'up -d --build --wait') action=deploy ;;
            'up -d --build --no-deps --wait web') action=web ;;
            'up -d --build --no-deps --wait depot-lan depot-protection') action=relay ;;
            *) release_error 'use tools/arbor-app deploy depot' ;;
        esac ;;
    -h|--help|'') echo "Usage: $0 {status|build|deploy|reconcile|config|ps|logs|images|top|exec|stop|start|restart}"; exit ;;
    *) release_error 'use tools/arbor-app deploy depot or standalone development Compose' ;;
esac
begin_release depot "$action"
if [[ $action == relay ]]; then
    compose build depot-lan
    check_checkout
    # Compose can replace the unlabelled relay before another service fails.
    record_release
    compose up -d --no-build --pull never --no-deps --wait depot-lan depot-protection
    exit
elif [[ $action == web ]]; then
    compose build web
    verify_build warhammer-depot:live
    compose up -d --no-build --pull never --no-deps --wait web
    services=(depot-web-1)
else
    compose build
    verify_build warhammer-depot:live warhammer-depot-api:live
    if [[ $action == build ]]; then exit 0; fi
    record_release
    compose up -d --no-build --pull never --wait
fi
finish_release
