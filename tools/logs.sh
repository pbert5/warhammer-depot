#!/bin/sh
set -eu

case "${1:-}" in
    -h|--help|help)
        printf '%s\n' "Usage: $0 [OPTIONS] [SERVICE...]

Show the last 100 log lines per parent Compose container by default.
Omit SERVICE to see logs for all services.

  -f, --follow  Stream new log lines until interrupted.
  --tail N      Show the last N lines per container.

Example: $0 -f depot-api

  -h, --help, help  Show this message."
        exit 0
        ;;
esac

CDPATH= cd -- "$(dirname -- "$0")/.."
. ./scripts/compose-common.sh
compose logs --tail 100 "$@"
