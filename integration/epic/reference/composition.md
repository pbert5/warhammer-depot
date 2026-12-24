# Epic 40,000 detachment composition

`../web/composition.json` is an offline, app-ready summary of the composition
constraints published by each checked-in Armyforge list. The extractor keeps
the source list's chain-of-command and special notes, then translates its
formation and upgrade constraints into readable lines. Counts retain the
source's meaning, including per-main-force limits and optional upgrades.

The summary is a planning aid. It does not replace the complete third-edition
army and scenario rules. Lists whose source data does not publish a limit do
not receive an inferred one. Refresh it from the parent root with the normal
Compose data image after reviewing the resulting diff.

```sh
docker compose --profile data run --rm --no-deps -T depot-data-test \
  node integration/epic/reference/extract-composition.mjs
```
