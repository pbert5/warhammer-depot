# Nyan 3D models

The [Nyan Cat Asset Library](https://nyancatcollection.com/guide/) supplies the
models. Credit [Nyan Cat by Chris Torres](https://www.nyan.cat). The library
welcomes free fan projects. Its VRM pack requires a license from Chris Torres
for paid, sponsored, or advertising use.

The Nyan collection includes all 455 GLBs from the library's 73 model packs
and all 280 VRMs. The catalogue stores both VRM versions and their still and
animated downloads. The scene displays the VRM geometry and materials. The
GLB animations play when motion is enabled.

The original files are kept in the shared checkout's ignored
`runtime/live/neon-models/` directory. The static server mounts that directory
read-only at `/neon-models/`. To populate or repair the directory with the
pinned public sources, run this from the Warhammer checkout.

```sh
umask 0002
docker compose --env-file .env.local -p warhammer-neon-model-sync run --rm --no-deps depot-data-test node integration/neon-models/sync.mjs
docker compose --env-file .env.local -p warhammer-neon-model-sync down
./tools/pack-neon.sh
```

The sync validates each binary container before replacing an asset and also
checks each VRM against the published byte length and file digest. It keeps
the library's original GLBs after unpacking the website's compressed wrappers.

## Picker thumbnails

Render missing 144-pixel WebPs after synchronizing the original models. Run
the temporary render service and connect the Compose Chrome DevTools MCP to
it. The page renders the local models and reports any failed thumbnails.

```sh
mkdir -p integration/neon-art/previews/models
export NEON_PREVIEW_UID="$(id -u)" NEON_PREVIEW_GID="$(id -g)"
docker compose -p warhammer-neon-previews -f integration/neon-models/compose.previews.yaml up -d model-previews
docker compose -p warhammer-neon-previews -f integration/neon-models/compose.previews.yaml run --rm --no-deps -T chrome-devtools-mcp
```

Send the MCP `navigate_page` tool to `http://model-previews:8080/` and keep
the browser connected until the page reports completion. Then close the
browser conversation and tear down the render service.

```sh
docker compose -p warhammer-neon-previews -f integration/neon-models/compose.previews.yaml down
```

The generator keeps the original filename and extension before appending
`.webp`. For example, `og.glb` renders to `previews/models/glb/og.glb.webp`
inside `integration/neon-art`.

`pack-neon.sh` builds the combined art and model archive linked in Nyan effects.
Run it after syncing the model directory or changing the bundled artwork.
