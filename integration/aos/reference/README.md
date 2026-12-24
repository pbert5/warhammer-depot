# Age of Sigmar battle profiles

Depot builds from two local JSON files. No download or PDF reader is needed when building or using Depot. Both files record the publication date, [official source](https://assets.warhammer-community.com/eng_aos_battle_profiles_and_rules_updates_december_2026_profiles-3w1uzxhjsl-2dxdlebyik.pdf) and SHA-256 digest. New releases appear on [Warhammer Community](https://www.warhammer-community.com/en-gb/downloads/warhammer-age-of-sigmar/).

The December 2026 snapshot contains 789 regular profiles from 25 factions, 170 Legends profiles including three Legends-only factions, and 409 options. The importer reads unit size, points, base size, relevant keywords or regiment options and explicit reinforcement restrictions. Unique tags reflect the published keyword column. Heroes often list regiment options instead, so check the warscroll and set the flag manually when needed. Zero-point companions can have mandatory dependencies.

The option picker covers battle formations, spell, prayer and manifestation lores, faction terrain, heroic traits and artefacts. Special faction upgrades, Regiments of Renown and the White Dwarf page are outside this preset set. The editor accepts custom entries. Use the official rules to check eligibility and linked selections.

## Reproduce the snapshot

Download the pinned PDF outside the checkout. Run from the repository root, setting the path to that file.

```sh
export AOS_PROFILES_PDF=/absolute/path/to/battle-profiles.pdf
export AOS_UID="$(id -u)" AOS_GID="$(id -g)"
docker compose -f integration/aos/reference/compose.yaml run --rm --build extract
git diff -- integration/aos/web/catalogue.json integration/aos/web/options.json
```

The extractor checks the file digest before reading rows and writes only the two generated files. It uses column positions and the numeric size and price cells to keep wrapped names together. Review the page ranges, columns, rules and counts before updating the pin. Check faction placement and changed prices in the diff. Keep the source PDF outside Git. Run the Compose web tests in `src/aos` and the Playwright `aos` specs after a refresh.
