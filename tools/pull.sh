#!/bin/sh
set -eu

case "${1:-}" in
    -h|--help|help)
        printf '%s\n' "Usage: $0 [OPTIONS] [SERVICE...]

Refresh registry images for the parent stack. Services built from this
checkout are skipped. Running containers stay in place.

Example: $0 depot-db

  -h, --help, help  Show this message."
        exit 0
        ;;
esac

CDPATH= cd -- "$(dirname -- "$0")/.."
. ./scripts/compose-common.sh
compose pull --ignore-buildable --policy always "$@"
