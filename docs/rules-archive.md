# Recovering imported rules

Depot pins a private Git repository at `data/rules-archive`. It contains the imported 40K and Necromunda reference inputs, their generated catalogues, source revisions and checksums. Only the archive URL and commit reference belong in the parent repository. The archive stays outside Docker build contexts. Routine builds continue to read the existing source paths.

Personal rosters, collections, gangs, profile data, photos and application secrets have separate storage. External rulebooks and links that Depot only points to are outside the snapshot.

## Verify a backup

With access to the private repository, initialize just this submodule.

```sh
git submodule update --init -- data/rules-archive
docker compose -f data/rules-archive/compose.yaml run --rm -T verify
```

The verifier runs offline with read-only inputs. Keep the `node:24-bookworm-slim` image locally for disconnected recovery. It checks the inventory, original CSVs, the published faction and datasheet files and a fresh extraction of the Necromunda catalogue.

## Recover without GitHub

Use an existing local checkout or a saved bundle and its checksum. From the parent root, substitute the chosen backup filename. The commands below create a new recovery directory, verify the parent pin and leave the active installation intact.

```sh
set -eu
bundle=warhammer-rules-archive-YYYYMMDD-REV.bundle
(cd runtime/backups/rules && sha256sum --check "$bundle.sha256")
work=$(mktemp -d)
git clone "$PWD/runtime/backups/rules/$bundle" "$work/archive"
git -C "$work/archive" checkout --detach "$(git rev-parse HEAD:data/rules-archive)"
docker compose -f "$work/archive/compose.yaml" run --rm --pull never -T verify
mkdir "$work/recovered"
git -C "$work/archive" archive HEAD:snapshot | tar -xC "$work/recovered"
(cd "$work/recovered" && sha256sum --check --quiet SHA256SUMS)
printf 'Recovered in %s\n' "$work/recovered"
```

In the recovery directory, `generated/40k/data/` contains the complete static JSON tree and `generated/necromunda/catalogue.json` contains the gang editor presets. For a rebuild, copy the needed files under `sources/` into the same relative paths in a separate build checkout. Treat `supabase/seed.sql` as an extractor input. Never run it against the deployed database.

## After importing new rules

Capture the matching source revision and built 40K data after a Wahapedia refresh, Munda Manager seed change or catalogue change. The archive README documents the `capture.sh` workflow. Review and push the verified private snapshot before committing the new parent gitlink. This is an explicit snapshot operation. It does not contact rules sites on a schedule.

Create a new offline bundle after each snapshot. Keep a copy on separate private storage.

```sh
set -eu
umask 077
dir="$PWD/runtime/backups/rules"
mkdir -p "$dir"
rev=$(git -C data/rules-archive rev-parse --short=8 HEAD)
bundle="warhammer-rules-archive-$(date -u +%Y%m%d)-$rev.bundle"
test ! -e "$dir/$bundle"
git -C data/rules-archive bundle create "$dir/$bundle" HEAD --branches --tags
git -C data/rules-archive bundle verify "$dir/$bundle"
(cd "$dir" && sha256sum "$bundle" > "$bundle.sha256")
```
