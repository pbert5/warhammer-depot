#!/bin/sh
set -eu

case "${1:-}" in
    -h|--help|help)
        printf '%s\n' "Usage: $0 [--no-cache]

Start local Supabase, build the application images, and bring up the stack.
Wait for health checks and verify the network guard.

  --no-cache  Rebuild the application images without the Docker build cache.

  -h, --help, help  Show this message."
        exit 0
        ;;
esac

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
exec "$ROOT/scripts/up.sh" "$@"
