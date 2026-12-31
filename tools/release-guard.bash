# Shared by the live Compose entry points. Caller has changed to the project root.
release_error() { echo "Warhammer release blocked: $*" >&2; exit 1; }

require_forward() {
    local repo=$1 old=$2 next=$3
    if [[ ! $old =~ ^[0-9a-f]{40}$ ]] ||
        ! git -C "$repo" merge-base --is-ancestor "$old" "$next"; then
        release_error "$repo cannot prove $old is an ancestor of $next"
    fi
}

check_parent() {
    local previous_parent=$1 path before after links
    require_forward . "$previous_parent" "$candidate"
    # A forward parent commit can still point at an older content repository.
    links=$(git ls-tree "$previous_parent" -- data/)
    while read -r mode _ before path; do
        [[ $mode == 160000 ]] || continue
        after=$(git rev-parse "$candidate:$path") || release_error "missing $path pin"
        require_forward "$path" "$before" "$after"
        [[ $(git -C "$path" rev-parse HEAD) == "$after" ]] ||
            release_error "$path differs from the release pin"
    done <<< "$links"
}

image_revisions() {
    docker image inspect --format "{{index .Config.Labels \"org.opencontainers.image.source.revision\"}} {{index .Config.Labels \"com.warhammer.$app.revision\"}}" "$1"
}

check_images() {
    local service image revisions parent child
    current=true
    for service in "${services[@]}"; do
        image=$(docker container inspect --format '{{.Image}}' "$service") ||
            release_error "missing $service, inspect existing deployment before recovery"
        revisions=$(image_revisions "$image") || release_error "cannot inspect $image"
        echo "$service image=$image parent/source=$revisions"
        read -r parent child <<< "$revisions"
        check_parent "$parent"
        require_forward "$vendor" "$child" "$source_revision"
        if [[ $revisions != "$candidate $source_revision" ]]; then current=false; fi
    done
}

check_checkout() {
    local changes
    changes=$(git status --porcelain --ignore-submodules=none --untracked-files=normal)
    [[ -z $changes ]] || release_error "commit source and submodule pointers first; git status --short lists pending work"
    [[ $(git rev-parse HEAD) == "$candidate" &&
       $(git -C "$vendor" rev-parse HEAD) == "$source_revision" &&
       $(git rev-parse "HEAD:$vendor") == "$source_revision" ]] ||
        release_error 'checkout changed during release'
}

lock_release() {
    # The stack command passes the same open directory descriptor to both children.
    if [[ ! /proc/$$/fd/9 -ef runtime/live ]]; then exec 9<runtime/live; fi
    flock -n 9 || release_error "another release holds the shared runtime lock"
}

check_health() {
    local name state
    local -a required=("${services[@]}")
    if [[ $app == munda ]]; then required+=(warhammer-home-1); fi
    for name in "${required[@]}"; do
        state=$(docker container inspect --format '{{.State.Status}} {{if .State.Health}}{{.State.Health.Status}}{{end}}' "$name")
        [[ $state == 'running healthy' ]] || release_error "$name is $state"
    done
}

begin_release() {
    app=$1
    if [[ $app == depot ]]; then
        vendor=vendor/depot
        services=(depot-web-1 depot-api-1)
    else
        vendor=vendor/mundamanager
        services=(warhammer-munda-web-1)
    fi
    lock_release
    candidate=$(git rev-parse HEAD)
    [[ ${ARBOR_EXPECTED_WARHAMMER:-$candidate} == "$candidate" ]] ||
        release_error "shared checkout changed since Arbor preflight"
    source_revision=$(git -C "$vendor" rev-parse HEAD)
    echo "$app candidate=$candidate source=$source_revision"
    floor=runtime/live/$app.release
    if [[ -e $floor ]]; then
        read -r previous previous_source < "$floor" || release_error "invalid $floor"
        check_parent "$previous"
        require_forward "$vendor" "$previous_source" "$source_revision"
    fi
    check_images
    if [[ $2 == status ]]; then
        git status --short
        check_health
        exit 0
    fi
    check_checkout
    if [[ $2 == preflight || $2 == reconcile ]]; then
        check_health
        if [[ $2 == preflight || $current == true ]]; then exit 0; fi
    fi
    export WARHAMMER_PARENT_REVISION=$candidate
    if [[ $app == depot ]]; then
        export DEPOT_SOURCE_REVISION=$source_revision
    else
        export MUNDA_SOURCE_REVISION=$source_revision
    fi
}

finish_release() {
    check_checkout
    check_images
    [[ $current == true ]] || release_error 'running images differ from build inputs'
    check_health
    record_release
}

record_release() {
    local record
    record=$(mktemp "$floor.XXXXXX")
    printf '%s %s\n' "$candidate" "$source_revision" > "$record"
    chmod 660 "$record"
    mv -f "$record" "$floor"
}

verify_build() {
    local tag
    check_checkout
    for tag in "$@"; do
        [[ $(image_revisions "$tag") == "$candidate $source_revision" ]] ||
            release_error "$tag has unexpected revision labels"
    done
}
