# Refreshing Epic 40,000

The editor uses the [Armyforge third-edition lists](https://ijw.on-rev.com/armyforge_temp/index_e40k.html). Each detachment in `../web/catalogue.json` records its source URL. The import includes Firepower supplements and skips the separate IJW and Tau fan lists.

The extractor treats unpriced headings as groups of choices. It uses the priced options from required upgrade groups, removes duplicate options and skips unresolved zero-cost rows. The price covers the whole named choice. Command costs, minimum unit quantities, support ratios and upgrade eligibility need checking against the source.

The [Epic 40,000 Compendium](https://thehobby.zone/resources/e40k-compendium/Content/Armies/Armies.htm) supplies the unit summaries. The six source links are in `../web/profiles.json`. The import keeps self-contained stat lines. It skips inherited profiles, complex war engine sheets and commentary. Use the linked tables for special cases.

## Updating the snapshot

Web and test images validate the checked-in files offline. For a deliberate refresh, start from a clean worktree. Run these commands from the parent root with the usual Compose environment configured.

```sh
docker compose --env-file .env.local --profile data run --rm --no-deps -T depot-data-test \
  sh -ec 'cd integration/epic && node reference/extract.mjs && node reference/extract-profiles.mjs && node reference/validate.mjs'
git diff -- integration/epic/web/catalogue.json integration/epic/web/profiles.json
```

Review the resulting changes against the source tables. If the inventory has changed, update the expected counts and representative values in `validate.mjs` and the browser tests. Existing armies keep their saved names, quantities and prices.
