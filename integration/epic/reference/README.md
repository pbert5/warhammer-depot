# Refreshing Epic 40,000

The editor uses the [Armyforge third-edition lists](https://ijw.on-rev.com/armyforge_temp/index_e40k.html). Each detachment in `../web/catalogue.json` records its source URL. The import includes Firepower supplements and skips the separate IJW and Tau fan lists.

The extractor treats unpriced headings as groups of choices. It uses the priced options from required upgrade groups, removes duplicate options and skips unresolved zero-cost rows. The price covers the whole named choice. The [composition summaries](composition.md) include available command costs, formation limits and support ratios.

The [Epic 40,000 Compendium](https://thehobby.zone/resources/e40k-compendium/Content/Armies/Armies.htm) supplies the unit summaries. The six source links are in `../web/profiles.json`. The extractor keeps self-contained stat lines. The 57 inherited variants in `../web/variants.json` are curated from the same tables. Match them to the parent faction, group and name when updating. The snapshot excludes complex war engine sheets and commentary. Keep the [rule explanations](rules-sources.md) and their chips in sync with the profile and variant terms. The application reads bundled data and routes every reference link within Depot.

## Updating the snapshot

Web and test images validate the checked-in files offline. For a deliberate refresh, start from a clean worktree. Run these commands from the parent root with the usual Compose environment configured.

```sh
docker compose --env-file .env.local --profile data run --rm --no-deps -T depot-data-test \
  sh -ec 'cd integration/epic && node reference/extract.mjs && node reference/extract-profiles.mjs && node reference/extract-composition.mjs && node reference/validate.mjs'
git diff -- 'integration/epic/web/*.json'
```

Review the resulting changes against the source tables. If the inventory has changed, update the expected counts and representative values in `validate.mjs` and the browser tests. Existing armies keep their saved names, quantities and prices.
