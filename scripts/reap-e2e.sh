#!/usr/bin/env bash
# Run once per minute. Never use host-wide prune or trust a name alone.
set -euo pipefail
umask 0002
cd "$(dirname "$0")/.."
mkdir -p runtime/e2e-locks
project_label=com.docker.compose.project
now=$(date +%s)
case ${1:-} in
    --apply) apply=true ;;
    '') apply=false ;;
    *) echo "Usage: $0 [--apply]" >&2; exit 2 ;;
esac

remove() {
    echo "$@"
    if $apply; then "$@"; fi
}

# A browser or test invoked against a live stack can outlive its client.
# Only expire those individual Compose run containers, never the stack.
runners=$(docker ps -aq --no-trunc --filter label=com.docker.compose.oneoff=True)
for id in $runners; do
    read -r project service started < <(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}} {{index .Config.Labels "com.docker.compose.service"}} {{.Created}}' "$id")
    case "$project/$service" in
        depot/chrome-devtools-mcp|warhammer/chrome-devtools-mcp|depot/depot-test|warhammer/depot-test|warhammer/depot-e2e)
            timestamp=$(date -d "$started" +%s)
            if (( now - timestamp >= 3600 )); then remove docker rm -fv "$id"; fi ;;
    esac
done

# Include projects whose last container already disappeared with run --rm.
projects=$({
    docker ps -a --format '{{.Label "com.docker.compose.project"}}'
    docker network ls --format '{{.Label "com.docker.compose.project"}}'
    docker volume ls --format '{{.Label "com.docker.compose.project"}}'
    docker image ls -q --filter 'reference=warhammer-e2e*:latest' --filter label="$project_label" |
        xargs -r docker image inspect -f '{{index .Config.Labels "com.docker.compose.project"}}'
} | awk '/^warhammer-e2e(-[a-z0-9_.-]+)?$/' | sort -u)

reap() (
    exec 9>"runtime/e2e-locks/$1"
    flock -n 9 || exit 0
    filter="label=$project_label=$1"
    containers=$(docker ps -aq --no-trunc --filter "$filter")
    networks=$(docker network ls -q --no-trunc --filter "$filter")
    volumes=$(docker volume ls -q --filter "$filter")
    images=$(docker image ls --filter "$filter" --filter "reference=$1-*:latest" --format '{{.Repository}}:{{.Tag}}')
    ttl=300
    newest=0
    for network in $networks; do
        read -r created limit < <(docker network inspect -f '{{.Created.Unix}} {{index .Labels "com.warhammer.e2e.ttl"}}' "$network")
        if [[ $limit =~ ^[1-9][0-9]{0,7}$ ]]; then ttl=$limit; fi
        if (( created > newest )); then newest=$created; fi
    done
    for id in $containers; do
        read -r created oneoff < <(docker inspect -f '{{.Created}} {{index .Config.Labels "com.docker.compose.oneoff"}}' "$id")
        created=$(date -d "$created" +%s)
        if [[ $oneoff == True ]] && (( now - created < 3600 )); then exit 0; fi
        if (( created > newest )); then newest=$created; fi
    done
    if (( now - newest < ttl )); then exit 0; fi
    for volume in $volumes; do
        [[ $volume == "$1"_* ]] || continue
        created=$(docker volume inspect -f '{{.CreatedAt}}' "$volume")
        timestamp=$(date -d "$created" +%s)
        if (( now - timestamp < ttl )); then exit 0; fi
    done
    for tag in $images; do
        created=$(docker image inspect -f '{{.Created}}' "$tag")
        timestamp=$(date -d "$created" +%s)
        if (( now - timestamp < ttl )); then exit 0; fi
    done
    for id in $containers; do remove docker rm -fv "$id"; done
    for network in $networks; do remove docker network rm "$network"; done
    for volume in $volumes; do
        if [[ $volume == "$1"_* ]]; then remove docker volume rm "$volume"; fi
    done
    for tag in $images; do remove docker image rm --no-prune "$tag"; done
)

for project in $projects; do reap "$project"; done
