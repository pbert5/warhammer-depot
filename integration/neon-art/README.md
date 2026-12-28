# Neon visual asset library

The [Nyan Cat Asset Library guide](https://nyancatcollection.com/guide/) welcomes free
fan projects and requests credit to [www.nyan.cat](https://www.nyan.cat).
Nyan Cat® art is © Chris Torres.

The library includes the original PNGs and GIFs, including
the library's named backgrounds and skies, its downloadable desktop
resolutions, and all 75 PNGs in the [Pattern Pack](https://nyancatcollection.com/assets/packs/nyan-cat-pattern-pack.zip?v=01385a1614).
Files keep their original dimensions and bytes. The two listings that use the same
Winky GIF share the same file. The picker omits frame sheets. **Show backgrounds** in search reveals variants with built-in scenery. Selected variants remain visible.

Most relative paths match the original URL under
`https://nyancatcollection.com/assets/`. The `patterns/` folder uses readable slugs for
the archive's image names and preserves their listed resolutions.

The library generates additional sizes of the same artwork in the browser. The local
library keeps the original published file for each of those designs. Its update history
also lists earlier revisions that have no public file URL. This snapshot includes the
revisions that still have a published URL.

## Gallery previews

The gallery uses static lossless WebP previews at up to 192 × 160 pixels. GIF
previews use the first composed frame. Regenerate the previews from the checkout
root with ImageMagick 7 and WebP support.

```sh
jq -r 'map(.path) | unique[] | ltrimstr("/neon-art/")' integration/configuration/neon/neon-art.json |
while IFS= read -r relative; do
    original="integration/neon-art/$relative"
    preview="integration/neon-art/previews/art/$relative.webp"
    mkdir -p "${preview%/*}"
    magick -limit thread 1 "${original}[0]" -coalesce -sample '192x160>' \
        -strip -define webp:lossless=true "$preview" || exit
done
```
