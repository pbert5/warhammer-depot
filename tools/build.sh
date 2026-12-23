#!/bin/sh
set -eu

case "${1:-}" in
    -h|--help|help)
        printf '%s\n' "Usage: $0 [OPTIONS] [SERVICE...]

Build application images from this checkout. Running containers stay in place.
Omit SERVICE to build all enabled services with a build definition.

Example: $0 depot-web

  -h, --help, help  Show this message."
        exit 0
        ;;
esac

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
exec "$ROOT/scripts/build.sh" "$@"
