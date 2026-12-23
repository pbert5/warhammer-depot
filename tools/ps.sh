#!/bin/sh
set -eu

case "${1:-}" in
    -h|--help|help)
        printf '%s\n' "Usage: $0 [OPTIONS] [SERVICE...]

List parent Compose containers, including stopped ones.

Example: $0 depot-web

  -h, --help, help  Show this message."
        exit 0
        ;;
esac

CDPATH= cd -- "$(dirname -- "$0")/.."
. ./scripts/compose-common.sh
compose ps --all "$@"
