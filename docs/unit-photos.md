# Depot miniature photos

Depot shows real miniature photos in faction lists, datasheets (including when lore is hidden), datasheet bookmarks, unit pickers, selection summaries, collection and roster cards, and unit editors. Click the expand arrows to enlarge a unit photo. Clicking the photo itself on a catalogue card or bookmark opens the datasheet. On the datasheet, click anywhere on the photo to enlarge it. Escape, the close button or a click outside the photo dialog returns focus to the expand button. During bulk selection, clicking the image selects the unit. Units without a photo still show their usual details.

Use the List and Grid buttons to switch card layouts. List keeps photos and controls side by side. Grid places the full miniature or squad above the name, with two tiles across on a typical phone and four on desktop. Long names and controls can increase the height. The choice is shared across Depot and remembered in this browser. If local storage is unavailable the choice lasts for the current visit. Switching layouts preserves filters, entered quantities, pending units and expanded details.

The Rules directory uses one representative miniature per faction. In Grid, a roster uses its first unit as its cover and a collection uses its first physical inventory entry or first configured unit. Cards without a matching photo keep their text and controls.

Most photos come from the [Adeptus Ars miniature catalogue](https://www.adeptusars.com/miniatures) and [Warhammer Community](https://www.warhammer-community.com/). A few come from specialist retailers and hobby sites. Photos illustrate models and do not specify legal loadouts. See [photos.txt](../integration/unit-art/photos.txt) and [previews.txt](../integration/unit-art/previews.txt) for download URLs and SHA-256 digests. The images are stored in the private `data/unit-art` submodule. Check permissions before redistributing the photos or a built image.

The Gretchin squad image places the two five-model [Armageddon studio photos](https://www.warhammer-community.com/en-gb/articles/dmmfaihb/warhammer-40000-armageddon-unboxing-the-orks/) side by side. Runtherd has a separate [studio photo](https://miniset.net/sets/gw-99120103092?language=en). The private art checkout includes the composite, its thumbnail and the resized Runtherd, Boyz and Beast Snagga Boyz thumbnails. The two Gretchin originals are recorded in [models/sources.txt](../integration/unit-art/models/sources.txt).

The private art checkout also includes the two additional Breaka Boy fighters extracted from page 12 of the [Wrecka Krew rules](https://assets.warhammer-community.com/eng_17-12_killteam_wrecka_krew_online_rules-ffhgdt7oid-iedfbitevh.pdf#page=12). The source manifest records the PDF as provenance for these extracted WebPs. Restore the extracted files from the art checkout when rebuilding the cache.

The browser loads the [larger photo index](../integration/unit-art/previews.txt) on the first enlargement and requests only the selected image. The thumbnail stays visible while loading and serves as the offline fallback. Three entries use their original full-sized file at both sizes.

## Epic 40,000

Epic uses its own scale-appropriate library in the private art checkout. Reference profiles, detachment templates and unit choices have thumbnails with an on-demand enlargement. The same photos appear in the army builder and on compatible saved entries. The viewer credits the source and identifies representative photos and proxies.

Keep each faction's `catalogue.json` under `data/unit-art/epic/<faction>/` with its `thumbs/` and `large/` WebP pairs. The manifest maps profile group and name, detachment ID, and detachment ID plus choice role and name to photo IDs. Identical subjects can share a photo across detachment choices. Store the credited subject, source page, original image URL and packaged detail dimensions with each photo. Cap the thumbnail at 256 pixels and the detail at 4096 pixels on the long edge. The detail image must be larger than 256 pixels on its long edge. Preserve the subject and aspect ratio at both sizes. Compare the native pixels of the individual model or stand inside its frame when choosing a replacement. A wider group photo can still leave less detail per model.

Define the views for each photo in `integration/unit-art/epic-frames/<faction>.json`. Each ID maps to a list of `[left, top, width, height]` rectangles in pixels of the original large WebP. Put the clearest single model or stand first. Use additional rectangles for other complete models or angles. Check overlapping bases at card size and in the viewer. Keep each infantry stand together.

With the Epic library present, the offline build validates coverage, dimensions and frame bounds. It uses the Sharp dependency already locked for PWA artwork to render a 224 px square thumbnail and an on-demand square WebP of up to 1440 px for each view. It publishes the view counts and photo credits in the disposable build tree. The private originals remain unchanged. The viewer loads details on demand and supports the previous and next buttons and arrow keys.

Run `integration/epic/e2e/epic-art.spec.ts` through the disposable Compose test service with `DEPOT_EXPECT_EPIC_ART=1` to check the packaged images and viewer.

On the Boyz datasheet, open **Wargear & Options**, then expand **Wargear portraits** to see four Boy loadouts and seven Nob combinations. Click an individual portrait to enlarge it. Entries marked **Two reference photos** show each weapon separately. The photos come from Warhammer Community’s [Boyz kit guide](https://www.warhammer-community.com/en-gb/articles/yld1t2w1/mix-and-match-your-ork-bits-in-the-new-boyz-kit/) and [Armageddon unboxing](https://www.warhammer-community.com/en-gb/articles/dmmfaihb/warhammer-40000-armageddon-unboxing-the-orks/).

Depot serves the original photographs in both themes. Dark mode blends each image against a soft grey gradient within its own frame. Enlarged photos have a lighter centre to keep paint details visible. Light mode uses the original on white. There is no automatic cutout or background removal.

## Age of Sigmar

Open **Age of Sigmar → Reference** and select a thumbnail to inspect the miniature. Select the enlarged photo again to see its native size. Scroll to inspect details and select the photo once more to fit it to the screen. Escape or **Close photo** returns focus to the thumbnail. The large file downloads only when the viewer opens.

The private `data/unit-art/aos` pack covers all 28 factions, 959 unit profiles including Legends, and 409 catalogue options. Faction covers feature a unit from that faction. Some variants share a model or a group shot. **Representative photo** identifies illustrations for abstract rules, examples from manifestation lores and related models. Custom names without a catalogue match keep their text.

The pack contains 906 distinct pairs. Each `thumbs/{id}.webp` is 240 pixels on its longest side. The corresponding `large/{id}.webp` retains up to 1,900 pixels, with a minimum long edge of 800 pixels. `catalogue.json` records the source, original URL, label, dimensions, SHA-256 digests and mappings. The photos come primarily from [Lexicanum](https://ageofsigmar.lexicanum.com/), [Miniset](https://miniset.net/) and [MiniCompare](https://minicompare.info/). Open **Source** for the individual credit.

When refreshing profiles, update the private mappings and both sizes together. The web build checks the entire pack against the catalogue, including shared `*/manifestationLore` entries, and creates the browser index in the disposable build tree. An absent pack leaves the app usable. An incomplete pack fails the build. The Compose Playwright suite checks every published image with Chromium when the pack is present.

Run the installer checks from the parent repository with the usual Compose environment.

```sh
docker compose --profile test run --rm --no-deps -T \
  -v "$PWD/integration:/integration:ro" depot-test \
  node --test /integration/aos/reference/install-aos-art.test.mjs
```

## Necromunda

The private art submodule stores the original files in `necromunda/photos/` and the source URLs, captions and checksums in `necromunda/sources.tsv`. [The photo map](../integration/necromunda/web/pictures.json) associates them with houses, fighters, equipment and vehicles. A fighter without a dedicated picture can use its house photo. Unrecognized custom types keep their text. The browser loads bundled assets from Depot and never contacts source sites.

[The House of Chains gallery](../integration/necromunda/web/goliath-art.ts) matches N26 profiles, equipment and heraldry to 40 details cropped from the owner’s journal photos and six supplementary model images. The private manifest records each source and checksum. Keep the original pages and phone screenshots outside the repository. A portrait can have several examples. Select the photo and use the previous and next controls or the arrow keys to compare them. The equipment shown on a model does not change its starting gear.

After initializing the art submodule, verify the Necromunda files from the parent root.

```sh
(
  cd data/unit-art/necromunda
  tail -n +2 sources.tsv | awk -F '\t' '{print $2 "  photos/" $1}' | sha256sum --check --quiet
)
```

## Build

With access to the art repository, run `git submodule update --init data/unit-art` from the parent root before building. The checkout includes thumbnails, large previews and the packaged model gallery.

Run `./scripts/cache-unit-photos.sh` to verify cached files, reuse shared photos by digest, and download missing ones. The script writes to the initialized submodule or to the local cache under `integration/unit-art` when the submodule is unavailable. A changed or unreachable photo produces a nonzero exit after the remaining downloads finish. A build without the cache still works with text cards. The browser only requests bundled assets from Depot.

For the parent stack, use the normal Depot web build. On first upgrade follow the [configuration and recovery guide](configuration.md) and rebuild the API and symbols services too. For an existing standalone installation with its original `depot:local` image available, run the following from the parent root. The override reuses that image’s data and nginx settings. Keep the override on subsequent standalone web recreations.

```sh
docker compose --env-file vendor/depot/.env -f vendor/depot/compose.yaml -f compose.unit-art.yaml up -d --build --wait api symbols web
docker compose --env-file vendor/depot/.env -f vendor/depot/compose.yaml run --rm --no-deps -T \
  -v "$PWD/integration/unit-art/photos.txt:/app/packages/web/photos.txt:ro" \
  -v "$PWD/integration/unit-art/previews.txt:/app/packages/web/previews.txt:ro" \
  -v "$PWD/integration/tests/unit-photos.mjs:/app/packages/web/unit-photos.mjs:ro" \
  depot-test node packages/web/unit-photos.mjs
```

To revert the standalone frontend, omit the override and run `up -d --no-build --no-deps --wait web` with the original Compose file.

## Extend coverage

Use the exact faction and datasheet slugs from Depot. Place a reviewed JPEG or WebP under `data/unit-art/<faction>/<datasheet>.jpg` or `.webp` and rebuild. For repeatable downloads, add a line to the manifest containing the relative path, SHA-256 digest and HTTPS source separated by spaces. For a larger preview, use the same filename under `large/` and add its digest and source to `previews.txt`. Prefer small, square thumbnails. Review the actual miniature before assigning it, especially for multi-build kits.

## Individual model photo library

The faction manifests in [integration/unit-art/models](../integration/unit-art/models) record reviewed individual miniature crops for other multi-model datasheets. Each entry points to a source photo and a rectangle in its original pixel coordinates. The manifests include roles and wargear where the photos support those labels. The [source manifest](../integration/unit-art/models/sources.txt) records additional original URLs and SHA-256 hashes. The private submodule contains the source photos and packaged crops. The renderer writes its working output to `runtime/model-photos`.

The renderer exports lossless WebP crops at their original resolution to `runtime/model-photos/<faction>/<datasheet>/` and copies at up to 256 pixels into each unit's `thumbnails` folder. It preserves the native size of smaller crops. The `index.json` records each crop's source, dimensions and both output paths. The `coverage.tsv` lists each multi-model datasheet, including Legends and Forge World, and the largest crop edge in pixels. `individuals` means at least one reviewed crop is available. `source-to-review` means the unit has a squad photo that needs a closer look. `missing` means no source is available in the cache. Boyz already has its own gallery and is outside this export.

Run the following from the parent root for a standalone Depot installation.

```sh
./scripts/cache-unit-photos.sh --models
mkdir -p runtime/model-photos/catalogue
docker compose --env-file vendor/depot/.env -f vendor/depot/compose.yaml -f compose.unit-art.yaml \
  cp web:/usr/share/nginx/html/data/. runtime/model-photos/catalogue
MODEL_PHOTO_USER="$(id -u):$(id -g)" docker compose -f compose.model-photos.yaml run --rm -T model-photos
```

For web publication, package the rendered library into an empty `integration/unit-art/model-photo-public` directory before building the web image.

```sh
mkdir -p integration/unit-art/model-photo-public
MODEL_PHOTO_USER="$(id -u):$(id -g)" docker compose -f compose.model-photos.yaml run --rm -T \
  -v "$PWD/scripts/prepare-model-photo-gallery.mjs:/workspace/scripts/prepare-model-photo-gallery.mjs:ro" \
  -v "$PWD/integration/unit-art/model-photo-public:/publish" \
  model-photos node /workspace/scripts/prepare-model-photo-gallery.mjs /output /publish
```

Individual portrait thumbnails sit beside their model's stat line at the top of the datasheet. Photos without a matching profile appear immediately above the stat lines. Click a thumbnail to open the full-resolution portrait. Boyz loadout photos are under **Wargear & Options**. Builds with an empty photo cache can still serve datasheets.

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
