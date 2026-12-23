#!/bin/sh
set -eu

case "$#:${1:-}" in
    0:) ;;
    1:-h|1:--help|1:help)
        printf '%s\n' "Usage: $0

Stop the parent stack and local Supabase, then remove the network guard.
Keep the database volumes for the next startup.

  -h, --help, help  Show this message."
        exit 0
        ;;
    *) echo "Usage: $0" >&2; exit 2 ;;
esac

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
exec "$ROOT/scripts/down.sh"
