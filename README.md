# Warhammer Depot

Private self-hosted deployment of Ash's [Depot fork](https://github.com/pbert5/depot), with personal Warhammer data kept in a separate private submodule.

This repository is the deployment layer. See `AGENTS.md` for project boundaries and the deployment documentation for the Docker workflow.

See [Depot configuration](docs/configuration.md) for display packs, personal settings, symbol usage, unit portraits and CSV round trips.

## Collecting individual models

Turn on **Include Legends** in **Add models** or **Bulk add by unit** to find legacy entries such as Lootas. This uses Depot’s existing **Settings → Factions → Legends Units** preference. Switching it off hides those catalogue entries and leaves models you already own visible.

Use **Collections → Add models → Bulk add by unit** to pick preconfigured units. Choose a size and tap **Add** for each copy. You can mix different units in the same selection. Open **Review models** to check the breakdown per squad, then use **Split one** to give a specialist a different loadout. For example, two 10-model Boyz units with one Rokkit Launcha each add 2 Nobz, 16 other Boyz and 2 rokkit carriers. Equipment starts unsorted. When the catalogue cannot determine the mix, enter the model groups manually. The default save adds individual models only. Select **Keep as configured units instead** if you need intact units for the roster editor.

In **Collections → Add models**, search by model, equipment or a visual clue. For Orks, try `Rocket Boy`, `Burna Boy` or `backpack`. Choose the source that offers the equipment you need. A Nob from Boyz and a Nob from Nobz share one inventory total. Their equipment, build state and original rules references stay separate.

Use **Model details** for visible features such as a grot backpack or a bayonet. Searching models on hand uses the details you recorded. For a conversion, choose **Custom loadout** and repeat weapons as needed. To sort a mixed batch, search the exact unit name, add the unsorted models, then use **Sort models** on part of the batch.

When building a roster, another unit can use a model if its type and full equipment match a unique loadout there. Each miniature can be allocated once per draft. Existing configured units remain separate. Avoid entering the same miniatures in both places.

## Choosing a game

Use **Game system** in the desktop sidebar or at the top of a mobile tab. The default route `/` opens Warhammer 40,000. Bookmark `/necromunda` for gangs, `/necromunda/reference` for the searchable catalogue, or `/age-of-sigmar` for armies and `/age-of-sigmar/reference` for battle profiles. Epic 40,000 armies are at `/epic-40k`.

### Playing a Warhammer 40,000 model

Tap **?** on a roster card, beside a miniature on the unit sheet, or in **Rules**. Choose the model if prompted. The guide opens only when you ask for it. For a practice run, open the Stompa datasheet and tap **?** beside **Play this model**. A datasheet uses starting equipment. A roster uses the selected equipment, transport assignments and local wound tracker.

The guide opens on **Walkthrough contents**. Tap anywhere on a turn or phase heading to expand or collapse its options. Choose an entry marked ▶ to begin. **Full turn** guides you through the entire turn. Under **Shooting**, choose **All shooting steps** or a single weapon such as the Stompa’s **Supa-gatler**. Choose **Point Blank** for automatic hits. The guide asks about any earlier decisions it needs to check eligibility.

Answer one question or tick the checks, then tap **Next**. Tap **Contents** in the top right to return to the list with your headings still expanded. Tap outside the guide at any time or use **×** on the list to close it. Open, started and done markers show what you have covered. Skipping ahead leaves the other paths intact. Tap a previous question to review it. Changing an answer clears the later steps that depended on it.

Tap an underlined rule or the small **?** beside a section to read its definition. You can follow a related term, such as **OC** inside **Battle-shock**, and go back without changing a choice. **Rules and sources** opens the relevant 11th edition references.

Close to pause. Open the same model in this browser tab and tap **Resume** to return to your place. **Finish** closes the guide and keeps your completion marks. **Repeat section** starts just that path again. **Start over** clears all paths for this model’s current configuration. Changes to its wounds or equipment start a separate set of answers. The guide leaves your roster unchanged. Record CP, damage and casualties separately.

The guide asks for confirmation when a profile, weapon bearer or exception is uncertain. Check mission timing, active effects and conditional modifiers at the table. Some rules appear as reminders with expandable text. A reminder does not automatically change a dice target.

### Managing an Age of Sigmar collection

Open **Age of Sigmar → Collections → New collection** and choose a faction. **Add models** starts with the quantity on the battle profile. Change it to the number of miniatures you own, choose their build state and record their equipment or other details. Use **Custom model or conversion** for unlisted models.

To split a group, edit the quantity you want to change and give those models a different build state, loadout or note. The rest stay in their original group. Identical groups combine. **Remove models** reduces the total after confirmation.

Choose **Create army from collection** or select a **Model collection** when editing an army. The picker initially shows units with enough models available. Clear **Owned models only** to plan additions. The check matches exact unit names, includes every build state and counts reinforced units twice. Check equipment and variants manually. Removing a unit frees the models for another choice in that army. Army edits never change the collection.

**Export collection** and **Import collection** transfer one collection as a separate copy. Profile backups preserve collection IDs and army links through the optional `aosCollections` array. Migration `011_aos_collections.sql` adds profile-scoped storage. Older backups leave collections intact.

### Building an Age of Sigmar army

Open **Age of Sigmar → New army** to choose a faction and points limit. In an empty library you can also pick a Grand Alliance and faction directly. **Reference** searches units, keywords and hero regiment options. **Start army** preselects the faction and adds that unit when you save. Turn on **Include Legends** for discontinued units.

Use **Add unit** to choose a battle profile or enter a custom unit. Assign a hero as the leader of the general’s regiment, then add other regiments or auxiliaries. Reinforcement doubles the base models and points. The editor also counts priced formations, terrain, lores, heroic traits and artefacts. Review the editable costs when changing a name or using house rules. The general, regiment capacity, Unique flags, Legends and points checks are planning aids. Check warscrolls, eligibility, linked units and battlepack restrictions before play.

**Export army** saves a Depot JSON file. **Import army** previews that file and creates a fresh copy. **Text list** produces a readable roster. Armies are private to the selected profile and need the Depot API to save. Migration `009_aos_armies.sql` adds profile-scoped storage with revision checks. Version 1 JSON and YAML profile backups include an optional `aosArmies` array. Restoring an older backup leaves existing armies intact.

The catalogue uses the [December 2026 Battle Profiles](https://assets.warhammer-community.com/eng_aos_battle_profiles_and_rules_updates_december_2026_profiles-3w1uzxhjsl-2dxdlebyik.pdf). Saved armies keep their own costs when the catalogue changes. See the [snapshot guide](integration/aos/reference/README.md) for coverage and regeneration.

### Building an Epic 40,000 army

Choose **Game system → Epic 40,000** or open `/epic-40k`. This is third edition (1997). Choose **New army**, a faction and an optional first detachment. Use 0 for an unlimited budget. **Add unit** shows the detachment’s priced choices. Change the quantity, cost, role or notes before saving. For an unlisted force, choose a custom faction and enter units manually.

Open **Reference** at `/epic-40k/reference` and choose Chaos, Eldar, Imperium, Orks, Squats or Tyranids. Each faction has **Unit profiles** and **Detachments** tabs. Search across factions from the opening screen, or within a faction from its tabs. Tap a unit name for its full profile, variants and related choices. Tap any stat or special rule for an explanation. The [local reference](integration/epic/reference/README.md) includes 138 profiles, 57 variants and 48 detachment lists.

Open a detachment to see its composition and tap a choice to inspect its cost and related profiles. **Start an army** opens a new army with that detachment. Each price covers the entire named choice. Add command costs and upgrades separately. The editor totals points and flags overspending. You still need to check mandatory choices and restrictions.

Armies save to the active profile through the Depot API. **Export army** downloads a single JSON file. **Import army** creates a new copy after review. Profile JSON and YAML backups include an optional `epicArmies` array. Restoring a backup without it leaves Epic armies untouched. Migration `010_epic_armies.sql` creates a separate table with revision checks.

### Managing a Necromunda gang

Open **Collection** to track fighters, vehicles and equipment you own, including models outside your gangs. Record quantities, hobby progress and notes for each entry. Each profile has its own inventory. Gang edits and campaign casualties leave it unchanged. Profile backups include the optional `necromundaCollection` field. Restoring a backup without it preserves your inventory.

Choose **New gang**, select a house or a custom gang type, then use **Add fighter**. The picker starts with **2026 presets** for new fighters. Choose **2023 presets** for legacy profiles.

**Include loadouts** starts on where suggestions are available. Choose a style on a fighter card to preview the equipment and total cost, or turn it off to keep only the profile’s included gear and starting skills. **Choose** opens an editable draft. The same selection applies to matching collection shortcuts. Check any specialist restrictions before saving. The fighter keeps the selected equipment and prices, and you can change them later under **Manage loadout**.

Track XP, status, skills and equipment on each fighter. **Manage gang, stash & vehicles** also holds campaign notes, credits and reputation. The roster total counts the stash, vehicles and all fighters except dead or retired ones. Your credit limit is a planning aid. Set your starting balance in **Credits on hand**. Adding or removing equipment in a roster editor changes the roster value without spending campaign credits.

Open **Reference → The House of Chains** or bookmark `/necromunda/reference?guide=goliath`. Search all 17 House Goliath fighter profiles, compare the three gang lists, or browse the armoury, gene-smithing, skills, tactics, campaign tables and heraldry. Tap a portrait to see the model and use the arrows to compare alternate builds.

For an N26 Goliath gang, leave **Gang variant** blank for the standard list or choose **Furnace Brutes** or **Unborn**. In **Add fighter**, pick a fighter from the N26 group. The N26 equipment choices and recruitment prices follow the selected list and fighter. Changing the gang variant leaves saved fighters and costs intact. Check gang composition and apply campaign effects and gene-smithing changes manually.

**Reference** opens the N26 fighter catalogue. Use **Fighter edition** to browse the 2023 profiles or search both editions. Choose **Trading Post** or open a fighter’s equipment list to browse by class, category, availability and price without a gang. Select a gang to trade directly from an item card or manage the stash. Bookmark `/necromunda/reference?section=trading-post` for direct access. Reference also lists vehicles, skills, campaigns and gang variants.

Open **Trading Post** on a gang to buy equipment for the stash or a fighter, transfer individual items between them, or sell from the stash at a price you enter. **Save Trading Post** saves the revised inventory and credits together. Cancel discards the draft. Record other campaign income and expenses in **Edit gang**.

Browse equipment by class, category, gang list, edition, availability and price. The build combines Munda Manager presets with local equipment data from the NecroRAW [2017–23 Trading Post](https://www.necroraw.com.ru/docs/n17-n23/trading-post/), [Nomad Trading Post](https://www.necroraw.com.ru/docs/n17-n23/nomad-trading-post/), [2026 Trading Post](https://www.necroraw.com.ru/docs/n26/trading-post/) and gang lists. Each listing represents an offer. Prices can differ by edition and gang. A plus sign marks an add-on. Enter variable costs manually. Verify eligibility, prerequisites and campaign restrictions using the source links. Saved equipment retains its original name and price.

Select a house photo in an empty library to start a gang with that house. Tap a photo in the reference or editor for a larger view. Photos show examples, including shared gang kits and representative equipment. Arbelesta Raen Catallus is illustrated by her weapon. The [photo guide](docs/unit-photos.md#necromunda) covers local storage and verification.

The web build reads the pinned Munda Manager reference seed at `vendor/mundamanager/supabase/seed.sql`. Its 2023 sample covers Cawdor, Delaque, Escher, Goliath and Orlock, with a hired gun, a selection of weapons, gear, skills and vehicles. Verify house rules, costs and restrictions for your edition. The reference page links to official downloads and the separate 2026 NecroRAW guide. No rulebooks are mirrored. When changing the pinned seed, review the edition, source columns and counts in `integration/necromunda/reference/`. Both the web and test image builds run the extraction tests.

**Import gang** previews one Depot gang JSON file or one Munda Manager gang-detail object, including the single-row JSON array returned by its local `get_gang_details` function. It creates a separate copy with fresh IDs. This is a partial conversion. Keep your original for effects, alternate loadouts, vehicle stats and full campaign history. It does not sign into Munda Manager or sync live records. The standalone Munda Manager app remains separate.

Gang saves require the Depot API. Migration `007_necromunda_gangs.sql` adds a table scoped to the active profile. Gangs are private to that profile and use revision checks to prevent stale edits. Use the download button on a gang for an individual JSON file, or **Settings → Backups** for a profile's JSON or YAML backup. Version 1 bundles include an optional `gangs` array. Restoring an older bundle leaves gangs untouched. Use PostgreSQL dumps for recovery across all profiles.

### Gorkamunda

Open **Necromunda → Gorkamunda** to start an Ork mob or a Gretchin Revolutionary Committee mob. The [Gorkamorkamunda 26 supplement](https://gorkamorka.co.uk/uploads/gorkamunda-26.pdf) supplies the profiles and prices. The [community site](https://gorkamorka.co.uk) and the two Community Edition documents are available under **Field guide → Sources**. Those alternative pricing and activation rules are separate from N26.

- Select **Rules PDF** in **Reference → Gorkamunda** or in a mob’s field guide to read the original supplement. It loads from the community site on demand. Use **Open PDF in new tab** if your browser cannot display it inline.
- Choose Gork or Mork and a warpaint colour, or choose a revolutionary philosophy. The editor keeps these choices fixed for the campaign. Set the Teef limit agreed for your game.
- Use **Add fighter** for the mob’s N26 cards. Pick the free starting skill when prompted. Assign Squigs to their owners on the pet card. Recruit pets separately to avoid counting their cost twice.
- **Mob checks** flags composition issues while you work. You can save a partial roster. Custom entries, succession, situational modifiers and battle effects still need player review. At 13 Skars, edit a Yoof or Recruit and choose a specialisation to promote them. Saving adds 15 Teef to their value and keeps their existing characteristics and kit.
- Use **Manage gang, stash & vehicles** to build a vehicle. Choose the chassis, locomotion, gun, mounting and upgrades. Select **Add vehicle to roster**, then **Save gang**. To change a loadout, remove and rebuild it before saving.
- Open **Field guide & campaign tools** on a mob or bookmark `/necromunda/reference?section=gorkamunda`. Campaign rolls are temporary. Record results and update **Teef on hand** manually. Exports and profile backups include mob choices, vehicle configurations and Squig assignments.

## Profile sharing

Open a roster or collection and choose **Manage access**. Choose **All profiles** to include current and future regular profiles, or **Selected profiles** to choose recipients individually. New grants default to **Can edit**. Choose **View only** to allow browsing without editing. Choose **Only me** to revoke access. The owner manages access and can delete the original.

Shared items appear in the recipient’s regular library and use the same server copy. Profiles are selectable within this installation. PostgreSQL backups preserve sharing permissions along with documents. Depot’s JSON and YAML exports are portable documents and omit permissions.

## Clone and update

Clone all pinned dependencies with:

```sh
git clone --recurse-submodules https://github.com/pbert5/warhammer-depot.git
```

For an existing checkout, initialize and update the pinned commits with:

```sh
git submodule sync --recursive
git submodule update --init --recursive
```

The Depot submodule tracks Ash's fork at `https://github.com/pbert5/depot.git` (currently the same pinned commit as upstream). Private lists are maintained at `https://github.com/pbert5/warhammer-lists.git` and are accessed over HTTPS using the GitHub CLI credential helper.

## Deployment

The parent repository builds the pinned Depot submodule as a production nginx
image. The image uses Node 24, pnpm 10.20.0, `pnpm install --frozen-lockfile`,
and `pnpm build`. The upstream build generates Wahapedia data and places it in
`packages/web/dist/data`, which is served as static JSON.

Reference CSVs are kept in the parent-owned, hashed snapshot at
`data/depot-source/`. Normal image and Compose test builds validate and use
that snapshot without network access. To intentionally fetch a new snapshot,
run the isolated Compose refresh service:

```sh
DEPOT_POSTGRES_PASSWORD=cache-test \
DEPOT_TAILSCALE_IPV4_ADDR=127.0.0.1 DEPOT_TAILSCALE_ADDR=127.0.0.1 \
docker compose --profile data run --rm depot-data-refresh
```

The refresh stages every expected CSV, records its URL, timestamp, size, and
SHA-256 in `manifest.json`, validates the staged directory, and swaps it into
place only after validation. A failed download therefore leaves the previous
known-good snapshot untouched.

### Integrated development startup

For the live sites on `/mypool`, use the [shared live commands](#shared-live-operation).

Build from the `vendor/depot` commit recorded by the parent repository's
gitlink; that gitlink is the authoritative deployment input. The historical
parity oracle `6d424fc55820d773bb20866a999750d9462f16e1` is for parity
comparison only and must not replace the parent gitlink before building.
Private `data/lists` remains a separate submodule and is not copied into the
image.

```sh
cp .env.local.example .env.local
# Set DEPOT_TAILSCALE_ADDR to the host's address from `tailscale ip -6`.
./tools/up.sh
./scripts/smoke.sh
```

### Container commands

Run these directly from the repo root. They also work by absolute path from
another directory and use this checkout's `.env.local` and parent Compose project.
Pass `-h`, `--help`, or `help` after any command for usage details.

| Command | What it does |
| --- | --- |
| `./tools/up.sh` | Starts local Supabase, builds the apps with Docker's cache, and brings up the stack with health and network-guard checks. |
| `./tools/down.sh` | Stops both stacks and keeps their data volumes. |
| `./tools/pull.sh` | Refreshes registry images for the parent Compose stack. Pass a service name such as `depot-db` to pull just that image. |
| `./tools/build.sh [SERVICE...]` | Builds app images from the current checkout. Use `./tools/build.sh depot-web` for a single image. |
| `./tools/rebuild.sh` | Runs the startup flow with the build cache disabled and replaces the running containers. |
| `./tools/recreate.sh [SERVICE...]` | Replaces parent Compose containers using existing images. Local Supabase should already be running. |
| `./tools/ps.sh` | Lists parent Compose containers, including stopped ones. |
| `./tools/status.sh` | Checks app health, running source revisions, and the network guard. |
| `./tools/logs.sh [SERVICE...]` | Shows the last 100 lines per parent Compose container. Use `./tools/logs.sh -f depot-api` to follow one service. |

### Shared live operation

Trusted operators can deploy from `/mypool/code/warhammer` with access to the
`home-share` and `docker` groups. Attach an agent to that path. The shortcut
`/mypool/code/depot` opens the Depot submodule in the same checkout. Use the
parent for deployment. After group membership changes, sign in again and
confirm `id -nG` and `docker compose version` from the account that will run it.

Set `umask 0002` for shared work. If Git reports dubious ownership, trust the
exact paths in that account's Git configuration. For a first attachment to
this shared checkout, run the following once under that account.

```sh
cd /mypool/code/warhammer
umask 0002
for repo in . vendor/depot vendor/mundamanager data/lists data/rules-archive data/unit-art; do
  repo_dir=$(cd "$repo" && pwd -P) || continue
  git config --global --get-all safe.directory | grep -Fxq "$repo_dir" ||
    git config --global --add safe.directory "$repo_dir"
done
git status --short --branch
git submodule status
```

Use the existing submodule checkouts. Fetch and push with the operator's own
Git credentials. The private submodule remotes require their own access grants.
Keep the `home-share` group and setgid bit on shared checkout directories. Keep
local environment files group-readable with no access for other users. The
host deployment already has `.env.local`, `runtime/live/depot-configuration/`
and `runtime/backups/depot/live/`. The standalone project uses `.env.local`
and the checked-in live overlay. Preserve those runtime directories and back
them up before changing the deployment. For Munda, `MUNDA_SHARED_RUNTIME=1` in
`.env.local` enables group-readable generated credentials in the setgid
`runtime/munda-supabase/` directory. Keep environment files out of Git.

Check the live projects and apply a reviewed release from the shared checkout.

```sh
./tools/live-depot.sh config --quiet
./tools/live-depot.sh ps
./tools/live-munda.sh status

# Deploy all Depot services from the current checkout.
./tools/live-depot.sh up -d --build --wait

# Deploy Munda and the launcher using their existing project and Supabase data.
./tools/live-munda.sh deploy

curl -fsSL -o /dev/null http://127.0.0.1:19095/
curl -fsSL -o /dev/null http://127.0.0.1:19096/
curl -fsSL -o /dev/null http://127.0.0.1:19097/
```

For a Depot web-only release, run
`./tools/live-depot.sh up -d --build --no-deps --wait web`.

Use `./tools/live-depot.sh up -d --no-build --wait` and
`./tools/live-munda.sh start` to start the deployed images. Munda uses the existing
Supabase network guard and its local Supabase data. The launcher serves port
`19095`. The projects are named `depot` and `warhammer`. Keep those names and
their named volumes. The integrated `./tools/up.sh` uses the same host ports
and is for development in a separate environment.

### Binding and access

Compose publishes the same container port three times: explicitly on
`127.0.0.1`, the host's specific Tailscale IPv4 address, and its specific
Tailscale IPv6 address. Set `DEPOT_TAILSCALE_IPV4_ADDR` from `tailscale ip -4`
and `DEPOT_TAILSCALE_ADDR` from `tailscale ip -6` (without brackets). Compose
refuses to start if either address is not configured, avoiding accidental
wildcard exposure. `DEPOT_PORT` defaults to `19096`.

**Settings → Network access → LAN access** controls the optional local
network listener. Open Settings through Depot's Tailscale or localhost URL
to change it. Tailscale access is always available, including when LAN access
is off. When LAN access is on, Settings shows the URL to open on another
device on the same local network. The server remembers the setting across
container restarts.

For a standalone Depot deployment, include `compose.depot-lan.yaml` after
the site's usual Compose files. Set `DEPOT_LAN_IPV4_ADDR` to one private IPv4
address assigned to the host. Set `DEPOT_LAN_CONTROL_ORIGINS` to the exact
localhost and Tailscale URLs used to administer Depot, including the published
port and brackets around any IPv6 address. Separate the URLs with commas and
omit trailing slashes. Docker publishes the relay on the specified LAN
address and the relay forwards to Depot over the Compose network when enabled.
Remove any direct LAN publication from the site's Compose files so the relay
controls all LAN access.

For the Nix Arbor HTTPS front door, keep the normal LAN relay on `19096` and
add the live Compose override's `127.0.0.1:19099 -> web:82` publication. It is
the scheme-specific upstream for the Nix terminator and is never a LAN or
Tailscale listener. The Nix server must proxy the exact
external origin `https://depot.arbor.home.arpa` to `127.0.0.1:19099`, overwrite
`Host` and `X-Forwarded-Proto` from its own request, strip client forwarding
headers, and preserve `Origin` unchanged. Add that exact HTTPS origin (with
the existing localhost and LAN-admin origins) to `DEPOT_LAN_CONTROL_ORIGINS`.
The HTTPS relay reaches the same guarded control socket, so turning LAN access
off still closes `19096` and does not expose the LAN path through HTTPS.

Arbor's Authentik gateway handles sign-in for this HTTPS hostname. If the
cached Depot app opens after the session expires, Settings → Profile offers
**Sign in to Arbor** and returns to Settings after sign-in. Depot's profile
picker remains available to members of the gateway's Warhammer access group.

To roll back, restore the previous Nix generation and remove the HTTPS origin
from `DEPOT_LAN_CONTROL_ORIGINS`, then recreate the Depot web and relay
services with the prior Compose files. Record the prior relay switch state and
verify both the direct HTTP URL and the HTTPS origin after rollback; do not
publish `19099` on a non-loopback address.

Stop the service with:

```sh
./tools/down.sh
```

The supported topology is a small launcher on `19095`, Depot on `19096`, and
Munda Manager on `19097`. Depot's mutable rosters, collections, gangs, Age of Sigmar armies and collections, and Epic armies are stored
by its internal Node API in the named `depot-db-data` PostgreSQL volume;
Wahapedia reference data remains generated and static in the Depot web image.
Normal saves never require GitHub or the private lists repository.

Depot portable backups are produced automatically under the ignored
`runtime/backups/depot/` bind mount. Run `./scripts/backup-depot.sh` for an
explicit JSON snapshot and `./scripts/backup-postgres.sh` for a custom-format
database dump. Restore SQL dumps only after review with
`./scripts/restore-postgres.sh path/to/file.dump`.

JSON is the canonical versioned `depot-user-data` format (format version 1);
the API also exports/imports the same bundle as safe YAML. Existing
`depot-offline` IndexedDB roster and collection stores are retained as a
recovery source and copied once the API is available; the migration marker is
stored in IndexedDB and no old data is deleted automatically.

For deterministic browser checks, copy `.env.e2e.example` to `.env.e2e` and
run `./scripts/e2e.sh`. This uses a separate Compose project, a dedicated
Depot database volume, and loopback-only ports. The parent Depot API is wired
to the reserved E2E UUID
`00000000-0000-0000-0000-000000000002`; a Compose bootstrap service inserts
that users row after the API migration. It is intentionally distinct from
Depot's default `...0001` identity. The E2E database and host bindings are
namespaced and never use the normal project volume or Tailscale bindings.

`scripts/e2e.sh` locks the project during the run and removes its containers,
volumes, network and local builds on exit, including failed tests. The default
run limit is one hour. Set `WARHAMMER_E2E_TIMEOUT=2h` in the calling shell for
a longer suite. Use a unique `warhammer-e2e-*` project for manual checks.

On the shared host a user timer checks every minute. Unlocked `warhammer-e2e`
and `warhammer-e2e-*` projects expire five minutes after the newest resource
was created. This measures age, not browser activity. Set
`WARHAMMER_E2E_TTL_SECONDS=1800` before creating a manual stack for a longer
preview. One-off runners get an hour, including test and browser jobs on the
live projects where only those individual containers are removed. Custom tags,
external storage and shared build cache are outside the timer's scope.

Preview with `./scripts/reap-e2e.sh`. To install or refresh the timer as the
operator in the shared checkout, run

```sh
mkdir -p ~/.config/systemd/user
install -m 644 systemd/warhammer-e2e-cleanup.* ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now warhammer-e2e-cleanup.timer
```

For a non-destructive checkout and Codex environment check, run
`./scripts/codex-doctor.sh`. It reports PASS/WARN/FAIL for the repository,
tools, agents, plugin, Compose MCP service, and a focused doctor contract test.
Set `CODEX_DOCTOR_MCP=1` when the browser tools image already exists and a
transport startup probe is desired.

`./scripts/purge-e2e.sh` is a dry-run by default. Use
`./scripts/purge-e2e.sh --apply` to remove only the reserved parent's rosters,
collections, gangs, Age of Sigmar armies and collections, and Epic armies. The script verifies the bootstrap row before mutation and
the zero-document postcondition afterward; it never removes a volume and
refuses non-`warhammer-e2e*` project names.

Munda Manager is pinned as `vendor/mundamanager` and remains on its own
Supabase/Postgres schema. `./scripts/up.sh` downloads the pinned Supabase CLI
release (with a checksum), starts the checked-in local project and seed files,
sets N26 as the current edition, generates an ignored runtime credential file,
builds Munda with the current public anon key, and starts the application. The browser uses the restricted
`http://localhost:54321` gateway; container-side server calls use Docker's
`host.docker.internal` route. Set `MUNDA_ACCEPTANCE_EMAIL` and
`MUNDA_ACCEPTANCE_PASSWORD` in `.env.local` only when an ephemeral local test
user should be created automatically. Local email confirmation is disabled in
the CLI project only. No SES, Discord, or hosted webhook is required.

Use `./scripts/down.sh` to stop both stacks while retaining their volumes.
`RESET_MUNDA_LOCAL_CONFIRM=RESET ./scripts/reset-munda-local.sh` is the
explicit destructive local database reset. The committed placeholder
Turnstile values are only for private local development; production auth
semantics remain unchanged.

The application ports are published only on `127.0.0.1`, the configured
Tailscale IPv4, and the configured Tailscale IPv6. PostgreSQL and the Depot
API are internal Compose services and are not published to the host.

Normal interactive start from the canonical checkout:

```sh
cd /mypool/code/warhammer
git switch main
git pull --ff-only
git submodule update --init --recursive
./scripts/codex-doctor.sh
codex
```

Worker changes belong in isolated worktrees. Browser acceptance uses the
repository Chrome DevTools plugin backed by disposable Compose Chromium;
Docker Compose remains the runtime and test authority.

### Supabase publication guard

Supabase CLI publishes its local gateway and PostgreSQL ports on wildcard
Docker host bindings. `scripts/up.sh` applies a tagged, idempotent host
iptables/ip6tables guard after the Docker network is up. Because Docker uses
the userland proxy on this host, the guard is installed in both `INPUT` and
`DOCKER-USER`: 54321 permits loopback, `tailscale0`, and only this project's
Munda host-gateway path; 54322 permits loopback only. No default policy,
unrelated chain, or other Docker publication is changed. `scripts/down.sh`
removes only the tagged project rules.

The guard requires root/CAP_NET_ADMIN. For host reboot persistence, the host
owner should add a root-owned NixOS oneshot ordered after Docker, for example:

```nix
systemd.services.warhammer-depot-network-guard = {
  wantedBy = [ "multi-user.target" ];
  after = [ "docker.service" ];
  wants = [ "docker.service" ];
  serviceConfig = {
    Type = "oneshot";
    RemainAfterExit = true;
    WorkingDirectory = "/mypool/code/warhammer";
    ExecStart = "/mypool/code/warhammer/scripts/apply-network-guard.sh";
    ExecStop = "/mypool/code/warhammer/scripts/remove-network-guard.sh";
  };
};
```

Do not add this snippet to the repository automatically: `/etc/nixos` is the
host's authoritative configuration. Until it is installed there, run
`./scripts/up.sh` after boot and verify with
`./scripts/check-network-guard.sh`.

### nginx routing

`/data/` is served only when the requested generated file exists and otherwise
returns 404. All other missing paths fall back to `index.html` for React
BrowserRouter direct navigation.

### Guarded Arbor releases

Use the existing shared checkout on R640 as a trusted Docker operator.
Run `./tools/arbor-app status`, then `./tools/arbor-app build depot` or
`./tools/arbor-app deploy depot`. Substitute `munda` (includes launcher)
or `warhammer` (both, sequentially). From either vendor repository run
`./tools/arbor-app status` and `./tools/arbor-app deploy` directly.
Commit the component, then pin it in the clean parent first. Publish
dependencies before the parent when publication is authorized.

The live scripts serialize guarded builds and releases under runtime/live.
They compare actual image labels for web, API and Munda against both Git
histories, content submodule pins and the release floor in runtime/live/*.release. The
guard requires existing containers, local history and a clean checkout.
Use start to resume existing containers. Reconcile skips matching images.
A failed or partial rollout requires inspection of each service. Check ps,
logs, image IDs and the three HTTP probes above before retrying. Recover
code with a forward revert commit in the affected repositories, retaining
database backups and the release records. Never delete a record to force
a downgrade. Raw Docker commands bypass this protection. Launcher files
are live bind mounts, so edits to those files take effect immediately.

The combined command locks both releases and verifies ancestry, health
and Compose configuration for both before a build. The rollouts themselves
are sequential. Raw Docker and scripts from before the guard can still
replace live images. Never check out historical scripts into the live
directory. Inspect old revisions in a separate development checkout.

Depot records a conservative minimum revision before Compose can replace
its unlabelled relay. Even a partial failure may advance this floor. Retry
at the same revision or a descendant after inspecting service health.
