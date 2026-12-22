# Depot miniature photos

The parent build inserts a thumbnail into the default datasheet card and a larger photo beside the unit lore when that text is visible. Roster pickers with custom cards are unchanged. Photos are decorative. The name, points and tags remain readable if an image is unavailable.

The Orks list uses photographs from the [Adeptus Ars miniature catalogue](https://www.adeptusars.com/miniatures/orks) and [Warhammer Community](https://www.warhammer-community.com/en-gb/articles/dmmfaihb/warhammer-40000-armageddon-unboxing-the-orks/). Some show a kit or group, including the shared Runtherd and Gretchin set. Photos illustrate models and do not specify legal loadouts. See [photos.txt](../integration/unit-art/photos.txt) for exact sources and SHA-256 digests. The image files stay out of Git. Check permissions before redistributing the cache or a built image.

## Build

Run `./scripts/cache-unit-photos.sh` from the parent root before building. The script verifies existing files, fetches missing ones and rejects changed content. A build without the cache still works with text cards. The browser only requests bundled assets from Depot.

For the parent stack, use the normal Depot web build. For an existing standalone installation with its original `depot:local` image available, run the following from the parent root. The override reuses that image’s data and nginx settings. Keep the override on subsequent standalone web recreations.

```sh
docker compose --env-file vendor/depot/.env -f vendor/depot/compose.yaml -f compose.unit-art.yaml up -d --build --no-deps --wait web
docker compose --env-file vendor/depot/.env -f vendor/depot/compose.yaml run --rm --no-deps -T \
  -v "$PWD/integration/tests/unit-photos.mjs:/app/packages/web/unit-photos.mjs:ro" \
  depot-test node packages/web/unit-photos.mjs
```

To revert the standalone frontend, omit the override and run `up -d --no-build --no-deps --wait web` with the original Compose file.

## Extend coverage

Use the exact faction and datasheet slugs from Depot. Place a reviewed JPEG or WebP under `integration/unit-art/<faction>/<datasheet>.jpg` or `.webp` and rebuild. For repeatable downloads, add a line to the manifest containing the relative path, SHA-256 digest and HTTPS source separated by spaces. Prefer small, square photographs. Review the actual miniature before assigning it, especially for multi-build kits.
