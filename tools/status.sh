#!/bin/sh
set -eu

case "${1:-}" in
    -h|--help|help)
        printf '%s\n' "Usage: $0

Check app health, running source revisions, and the network guard.
Print the configured URLs when the checks pass.

  -h, --help, help  Show this message."
        exit 0
        ;;
esac

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
exec "$ROOT/scripts/status.sh"
