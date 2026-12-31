# Shared by the live Compose entry points. Caller has changed to the project root.
release_error() { echo "Warhammer release blocked: $*" >&2; exit 1; }

require_forward() {
    local repo=$1 old=$2 next=$3
    [[ $old =~ ^[0-9a-f]{40}$ ]] &&
        git -C "$repo" merge-base --is-ancestor "$old" "$next" ||
        release_error "$repo cannot prove $old is an ancestor of $next"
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
        require_forward . "$parent" "$candidate"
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

begin_release() {
    app=$1
    if [[ $app == depot ]]; then
        vendor=vendor/depot
        services=(depot-web-1 depot-api-1)
    else
        vendor=vendor/mundamanager
        services=(warhammer-munda-web-1)
    fi
    exec 9<runtime/live
    flock -n 9 || release_error "another release holds the shared runtime lock"
    candidate=$(git rev-parse HEAD)
    [[ ${ARBOR_EXPECTED_WARHAMMER:-$candidate} == "$candidate" ]] ||
        release_error "shared checkout changed since Arbor preflight"
    source_revision=$(git -C "$vendor" rev-parse HEAD)
    echo "$app candidate=$candidate source=$source_revision"
    floor=runtime/live/$app.release
    if [[ -e $floor ]]; then
        read -r previous previous_source < "$floor" || release_error "invalid $floor"
        require_forward . "$previous" "$candidate"
        require_forward "$vendor" "$previous_source" "$source_revision"
    fi
    check_images
    if [[ $2 == status ]]; then
        git status --short
        exit 0
    fi
    if [[ $2 == reconcile && $current == true ]]; then exit 0; fi
    check_checkout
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
