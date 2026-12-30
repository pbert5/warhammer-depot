#!/bin/sh
set -eu

# Bound a hung build or test too. The timer handles SIGKILL and host restarts.
if [ "${1:-}" != --timed ]; then
    exec timeout --kill-after=60s "${WARHAMMER_E2E_TIMEOUT:-1h}" "$0" --timed
fi

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"
[ -f .env.e2e ] || { echo "Missing .env.e2e; copy .env.e2e.example." >&2; exit 1; }
set -a
. ./.env.e2e
set +a

case "${COMPOSE_PROJECT_NAME:-}" in
    warhammer-e2e|warhammer-e2e-*) ;;
    *) echo "COMPOSE_PROJECT_NAME must be warhammer-e2e or warhammer-e2e-*" >&2; exit 2 ;;
esac
[ "${WARHAMMER_E2E_PARENT_USER_ID:-}" = 00000000-0000-0000-0000-000000000002 ] || {
    echo "WARHAMMER_E2E_PARENT_USER_ID must be the reserved disposable Depot identity" >&2
    exit 2
}

compose() {
    docker compose --project-name "$COMPOSE_PROJECT_NAME" --env-file .env.e2e \
        -f compose.yaml -f compose.e2e.yaml "$@"
}

compose config --quiet
umask 0002
mkdir -p runtime/e2e-locks
exec 9>"runtime/e2e-locks/$COMPOSE_PROJECT_NAME"
flock -n 9 || { echo "E2E project busy: $COMPOSE_PROJECT_NAME" >&2; exit 1; }
cleanup() {
    status=$?
    trap - EXIT
    compose --profile "*" down --volumes --remove-orphans --rmi local || status=1
    exit "$status"
}
trap cleanup EXIT
trap "exit 130" INT
trap "exit 143" TERM
trap "exit 129" HUP
compose --profile e2e up -d --build --wait --wait-timeout 180 depot-db depot-api depot-web
compose --profile e2e run --rm --no-deps depot-e2e-bootstrap
./scripts/purge-e2e.sh --apply
compose --profile e2e run --rm --build depot-e2e pnpm --filter @depot/web exec playwright test
echo "Isolated Depot E2E passed for Compose project $COMPOSE_PROJECT_NAME"
