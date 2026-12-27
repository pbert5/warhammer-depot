# Neon 3D models

The [Nyan Cat Asset Library](https://nyancatcollection.com/guide/) supplies the
models. Credit [Nyan Cat by Chris Torres](https://www.nyan.cat). The library
welcomes free fan projects. Its VRM pack requires a license from Chris Torres
for paid, sponsored, or advertising use.

The Neon collection includes all 455 GLBs from the library's 73 model packs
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

`pack-neon.sh` builds the combined art and model archive linked in Neon effects.
Run it after syncing the model directory or changing the bundled artwork.
