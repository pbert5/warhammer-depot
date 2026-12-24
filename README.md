# Warhammer Depot

Private self-hosted deployment of Ash's [Depot fork](https://github.com/pbert5/depot), with personal Warhammer data kept in a separate private submodule.

This repository is the deployment layer. See `AGENTS.md` for project boundaries and the deployment documentation for the Docker workflow.

## Collecting individual models

Turn on **Include Legends** in **Add models** or **Bulk add by unit** to find legacy entries such as Lootas. This uses Depot’s existing **Settings → Factions → Legends Units** preference. Switching it off hides those catalogue entries and leaves models you already own visible.

Use **Collections → Add models → Bulk add by unit** to pick preconfigured units. Choose a size and tap **Add** for each copy. You can mix different units in the same selection. Open **Review models** to check the breakdown per squad, then use **Split one** to give a specialist a different loadout. For example, two 10-model Boyz units with one Rokkit Launcha each add 2 Nobz, 16 other Boyz and 2 rokkit carriers. Equipment starts unsorted. When the catalogue cannot determine the mix, enter the model groups manually. The default save adds individual models only. Select **Keep as configured units instead** if you need intact units for the roster editor.

In **Collections → Add models**, search by model, equipment or a visual clue. For Orks, try `Rocket Boy`, `Burna Boy` or `backpack`. Choose the source that offers the equipment you need. A Nob from Boyz and a Nob from Nobz share one inventory total. Their equipment, build state and original rules references stay separate.

Use **Model details** for visible features such as a grot backpack or a bayonet. Searching models on hand uses the details you recorded. For a conversion, choose **Custom loadout** and repeat weapons as needed. To sort a mixed batch, search the exact unit name, add the unsorted models, then use **Sort models** on part of the batch.

When building a roster, another unit can use a model if its type and full equipment match a unique loadout there. Each miniature can be allocated once per draft. Existing configured units remain separate. Avoid entering the same miniatures in both places.

## Choosing a game

Use **Game system** in the desktop sidebar or at the top of a mobile tab. The default route `/` opens Warhammer 40,000. Bookmark `/necromunda` for gangs, `/necromunda/reference` for the searchable catalogue, or `/age-of-sigmar` for rules and download links. Age of Sigmar has no roster editor.

### Managing a Necromunda gang

In **Reference**, select **All** to browse every fighter and Trading Post entry. Choose a house or **Hired Guns** to see its fighters and the equipment linked to their profiles or starting kits. Search and sort by name or credits, or filter the Trading Post by category. Tap a glyph or name for details. Vehicles stay visible across gangs because the sample has no vehicle eligibility lists.

Choose **New gang**, select a house or a custom gang type, then use **Add fighter**. Choose **Add custom** for a blank profile or switch between **2023 presets** and **2026 presets**. Tap a photo, stat, skill or rule for details. Choose a fighter to edit its profile, roll the die beside its name, or upload a portrait. Included equipment starts at zero extra credits. Switching to a different preset keeps the name and photo and resets the rest of the draft.

Open **Reference → The House of Chains** or bookmark `/necromunda/reference?guide=goliath`. Search all 17 House Goliath fighter profiles, compare the three gang lists, or browse the armoury, gene-smithing, skills, tactics, campaign tables and heraldry. Tap a portrait to see the model and use the arrows to compare alternate builds.

For House Goliath, leave **Gang variant** blank for the standard list or choose **Furnace Brutes** or **Unborn**. In **Add fighter**, select **2026 presets**. The N26 equipment choices and recruitment prices follow the selected list and fighter. Changing the gang variant leaves saved fighters and costs intact. Check gang composition and apply campaign effects and gene-smithing changes manually.

Portraits accept JPEG, PNG and WebP files up to 10 MB. Depot resizes them to fit within 440 pixels and stores the compressed image in the gang, including exports and backups. Each gang JSON file has a 1 MB limit.

Track XP, status, skills and equipment on each fighter. **Manage gang, stash & vehicles** also holds campaign notes, credits and reputation. The roster total counts the stash, vehicles and all fighters except dead or retired ones. Your credit limit is a planning aid. Record campaign income and expenses manually in **Credits on hand**.

Select a house photo in an empty library to start a gang with that house. Tap a photo in the reference or editor for a larger view. Photos show examples, including shared gang kits and representative equipment. Arbelesta Raen Catallus is illustrated by her weapon. The [photo guide](docs/unit-photos.md#necromunda) covers local storage and verification.

The web build reads the pinned Munda Manager reference seed at `vendor/mundamanager/supabase/seed.sql`. Its 2023 sample covers Cawdor, Delaque, Escher, Goliath and Orlock, with a hired gun, a selection of weapons, gear, skills and vehicles. Verify house rules, costs and restrictions for your edition. The 2026 picker uses 57 profiles from the five [NecroRAW house lists](https://www.necroraw.com.ru/docs/n26/gangs/), with source links on each card. Optional equipment for the other four houses uses editable 2023 sample prices. The reference page links to official downloads. No rulebooks are mirrored. When changing the pinned seed, review the edition, source columns and counts in `integration/necromunda/reference/`. Both the web and test image builds run the extraction tests.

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

### First deployment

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

### Binding and access

Compose publishes the same container port three times: explicitly on
`127.0.0.1`, the host's specific Tailscale IPv4 address, and its specific
Tailscale IPv6 address. Set `DEPOT_TAILSCALE_IPV4_ADDR` from `tailscale ip -4`
and `DEPOT_TAILSCALE_ADDR` from `tailscale ip -6` (without brackets). Compose
refuses to start if either address is not configured, avoiding accidental
wildcard exposure. `DEPOT_PORT` defaults to `19096`.

Stop the service with:

```sh
./tools/down.sh
```

The supported topology is a small launcher on `19095`, Depot on `19096`, and
Munda Manager on `19097`. Depot's mutable rosters, collections and gangs are stored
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

For a non-destructive checkout and Codex environment check, run
`./scripts/codex-doctor.sh`. It reports PASS/WARN/FAIL for the repository,
tools, agents, plugin, Compose MCP service, and a focused doctor contract test.
Set `CODEX_DOCTOR_MCP=1` when the browser tools image already exists and a
transport startup probe is desired.

`./scripts/purge-e2e.sh` is a dry-run by default. Use
`./scripts/purge-e2e.sh --apply` to remove only the reserved parent's rosters,
collections and gangs. The script verifies the bootstrap row before mutation and
the zero-document postcondition afterward; it never removes a volume and
refuses non-`warhammer-e2e*` project names.

Munda Manager is pinned as `vendor/mundamanager` and remains on its own
Supabase/Postgres schema. `./scripts/up.sh` downloads the pinned Supabase CLI
release (with a checksum), starts the checked-in local project and seed files,
generates an ignored runtime credential file, builds Munda with the current
public anon key, and starts the application. The browser uses the restricted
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
    WorkingDirectory = "/home/ash/documents/code/warhammer";
    ExecStart = "/home/ash/documents/code/warhammer/scripts/apply-network-guard.sh";
    ExecStop = "/home/ash/documents/code/warhammer/scripts/remove-network-guard.sh";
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
