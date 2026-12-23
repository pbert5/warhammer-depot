#!/bin/sh
set -eu

case "${1:-}" in
    -h|--help|help)
        printf '%s\n' "Usage: $0 [SERVICE...]

Replace containers using existing images and keep the database volumes.
Start local Supabase first with ./tools/up.sh if the stack is down.
Omit SERVICE to recreate the parent stack.

Example: $0 depot-web

  -h, --help, help  Show this message."
        exit 0
        ;;
esac

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
exec "$ROOT/scripts/recreate.sh" "$@"
