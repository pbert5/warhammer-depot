# Depot miniature photos

The parent build inserts a thumbnail into the default datasheet card and a larger photo beside the unit lore when that text is visible. Roster pickers with custom cards are unchanged. Photos are decorative. The name, points and tags remain readable if an image is unavailable.

Most photos come from the [Adeptus Ars miniature catalogue](https://www.adeptusars.com/miniatures) and [Warhammer Community](https://www.warhammer-community.com/). A few come from specialist retailers and hobby sites. Some show a kit or group, including the shared Runtherd and Gretchin set. Photos illustrate models and do not specify legal loadouts. See [photos.txt](../integration/unit-art/photos.txt) for exact sources and SHA-256 digests. The image files stay out of Git. Check permissions before redistributing the cache or a built image.

## Build

Run `./scripts/cache-unit-photos.sh` from the parent root before building. The script verifies existing files, reuses shared photos by digest, and downloads missing ones. A changed or unreachable photo produces a nonzero exit after the remaining downloads finish. A build without the cache still works with text cards. The browser only requests bundled assets from Depot.

For the parent stack, use the normal Depot web build. For an existing standalone installation with its original `depot:local` image available, run the following from the parent root. The override reuses that image’s data and nginx settings. Keep the override on subsequent standalone web recreations.

```sh
docker compose --env-file vendor/depot/.env -f vendor/depot/compose.yaml -f compose.unit-art.yaml up -d --build --no-deps --wait web
docker compose --env-file vendor/depot/.env -f vendor/depot/compose.yaml run --rm --no-deps -T \
  -v "$PWD/integration/unit-art/photos.txt:/app/packages/web/photos.txt:ro" \
  -v "$PWD/integration/tests/unit-photos.mjs:/app/packages/web/unit-photos.mjs:ro" \
  depot-test node packages/web/unit-photos.mjs
```

To revert the standalone frontend, omit the override and run `up -d --no-build --no-deps --wait web` with the original Compose file.

## Extend coverage

Use the exact faction and datasheet slugs from Depot. Place a reviewed JPEG or WebP under `integration/unit-art/<faction>/<datasheet>.jpg` or `.webp` and rebuild. For repeatable downloads, add a line to the manifest containing the relative path, SHA-256 digest and HTTPS source separated by spaces. Prefer small, square photographs. Review the actual miniature before assigning it, especially for multi-build kits.

## Coverage on the September 23, 2026 catalogue

The deployed catalogue has 1,077 photos across 1,096 default entries. Enabling Legends and Forge World brings coverage to 1,152 of 1,659. These entries share 845 distinct photos. All four Adeptus Titanicus units require the Forge World toggle.

| Faction slug | Default filters | Including Legends and Forge World |
| --- | ---: | ---: |
| adepta-sororitas | 33 / 33 | 36 / 38 |
| adeptus-custodes | 17 / 18 | 17 / 31 |
| adeptus-mechanicus | 34 / 34 | 34 / 38 |
| adeptus-titanicus | — | 4 / 4 |
| aeldari | 74 / 74 | 75 / 99 |
| astra-militarum | 69 / 70 | 71 / 135 |
| chaos-daemons | 72 / 74 | 72 / 101 |
| chaos-knights | 18 / 18 | 18 / 37 |
| chaos-space-marines | 58 / 58 | 64 / 111 |
| death-guard | 36 / 36 | 42 / 71 |
| drukhari | 37 / 37 | 37 / 46 |
| emperor-s-children | 23 / 23 | 23 / 23 |
| genestealer-cults | 87 / 87 | 88 / 139 |
| grey-knights | 20 / 25 | 20 / 31 |
| imperial-agents | 28 / 29 | 31 / 46 |
| imperial-knights | 19 / 19 | 22 / 28 |
| leagues-of-votann | 22 / 22 | 22 / 22 |
| necrons | 50 / 51 | 53 / 64 |
| orks | 54 / 54 | 58 / 67 |
| space-marines | 173 / 181 | 200 / 291 |
| t-au-empire | 39 / 39 | 39 / 62 |
| thousand-sons | 34 / 34 | 40 / 60 |
| tyranids | 50 / 50 | 50 / 57 |
| world-eaters | 30 / 30 | 36 / 58 |
