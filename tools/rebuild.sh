#!/bin/sh
set -eu

case "$#:${1:-}" in
    0:) ;;
    1:-h|1:--help|1:help)
        printf '%s\n' "Usage: $0

Build the application images without the Docker build cache and recreate
the running stack. Keep the database volumes.

  -h, --help, help  Show this message."
        exit 0
        ;;
    *) echo "Usage: $0" >&2; exit 2 ;;
esac

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
exec "$ROOT/scripts/up.sh" --no-cache
