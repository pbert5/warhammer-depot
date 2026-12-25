# Depot configuration, shared packs and personal overrides

Design for review · 23 December 2026

## Goal

Open **Settings → Configuration** to see what Depot displays, why it displays it, and where an edit will take effect. Review related rows together, change an individual cell or a selection, preview the result on real catalogue records, and take the editable tables through a Git round trip. A presentation change must leave rules, points, legal model counts, rosters, collections and inventory untouched.

The selected approach combines shared defaults, named packs and personal overrides. Implementation choices below are proposed defaults.

## Everyday use

A pack selector in Settings and Configuration offers **Shared defaults**, **Compact** and **Tabletop**, plus user-created named packs. Switching changes the current profile only. Compact uses smaller portraits and tighter spacing. Tabletop enlarges glyphs and text. Both are ordinary editable rows. New profiles start on Shared defaults, which preserves current display settings except for the deliberate portrait coverage improvement below.

```text
Configuration    Pack [Tabletop ▾]    Editing [My overrides ▾]    Review changes
Directory         Appearance / Sizes                      Preview [Breaka Boyz ▾]
  Overview        Setting           Shared   Pack   Mine   Effective    Source
  Appearance      Catalogue glyph    22 px   28 px  32 px    32 px      Mine
  Symbols         Weapon glyph      1.5 em    2 em    —       2 em      Tabletop
  Units
  Images          [Reset selected]     [Import] [Export]      [Save to my profile]
  Packs
```

The preview values are illustrative. A blank override inherits. False, zero where allowed, and explicitly hidden are distinct from inheritance. Reset removes only the selected layer's value. Show the winning source, any masked change and an optional reason for an exception. The preview can temporarily ignore personal overrides to compare packs without clearing anything.

**My overrides** is the initial edit target. The other targets are **This shared pack** and **Shared defaults**. The shared targets show a persistent scope banner, number of affected catalogue targets, and a review step before publishing. A personal save cannot write shared files. Changing pack, scope or profile with a draft offers save, discard or stay. An externally forced profile change keeps the unsaved draft isolated under its original identity.

Named packs are shared by everyone using this Depot installation. Personal choices consist of the active pack, favourites and individual overrides. The proposal preserves the existing trusted-network policy for Symbol assignments. Anyone who can currently publish shared symbols can explicitly publish defaults or create, change and archive packs. Profile names are selectable and do not authenticate an administrator. Scope controls prevent accidental edits. Keep separate write endpoints and payloads for personal and shared data, with the personal endpoint unable to change pack definitions.

## Approaches

- A single shared workbook simplifies publication but forces everyone to use the same layout.
- Copying the whole workbook per profile lets users customize everything but makes shared fixes hard to propagate.
- **Selected combination**. Shared defaults supply the base. One named pack changes selected cells. Personal overrides sit above it. Sparse changes keep Git diffs small and allow new defaults to reach profiles that inherit them.

Use an embedded grid with Depot-specific editors. React Datasheet Grid and Fuse.js are candidates for keyboard editing, clipboard operations and ranked search. Verify React compatibility, focus, touch behavior and licensing in Compose before adopting them. Keep the workbook independent of the grid so a different editor can use it. A separate database admin application would need to duplicate Depot's preview, profile selection and symbol resolution.

## Resolution and pack lifecycle

Resolve each field independently. Apply built-in values, shared defaults, the selected pack, then the profile's personal changes. Within a layer prefer the most specific matching target, from global through faction, unit and exact role or weapon profile. Use explicit typed targets and reject ambiguous duplicate keys. A broader personal choice can therefore override a narrower pack choice. The inspector shows that chain. Use the same resolver for previews, audit counts and the running app.

Personal overrides apply across packs, so a user's readable text size survives a switch. For example, a 32 px personal catalogue glyph stays 32 px when switching from Tabletop to Compact. Resetting that cell reveals Compact's value. Resetting all personal changes requires a review and never changes a shared pack.

Packs have immutable IDs and editable unique names. Create from defaults, duplicate another pack's overrides, rename, export, import or archive. A duplicate excludes personal values unless explicitly promoted in a reviewed shared edit. Packs inherit only from shared defaults. Archive keeps an ID recoverable and hides it for new selections. A missing or archived selection falls back to shared defaults with a visible warning, retaining the requested ID and personal edits. Never silently relink by name.

Profiles follow the latest validated revision of their selected pack. Refresh on activation, app focus and successful publication. Show the revision in the inspector. An override that loses its target after a catalogue or pack update stays available for export and repair. Skip only that override and show the affected cell in Review. Never lose an old draft when late requests complete.

## Directory and linked sheets

Every sheet supports search, column filters, stable sorting, range selection, copy, paste, bulk edit, undo before save and links to related rows. Directory subsets such as Orks → Multi-model → Missing portraits are saved filters over the same rows. On phones, provide a searchable row list, a full-width editor and an optional scrollable grid. Preserve keyboard navigation, labelled controls, focus return and readable names alongside symbols.

| Section | Editable fields and relationships |
| --- | --- |
| Overview | Derived counts and drill-downs for missing, ambiguous, inherited, deliberately hidden, overridden and unused entries. Show exactly which surfaces and catalogue revision were checked. |
| Appearance | Approved font families, type scale, icon, glyph and portrait sizes by surface and viewport, spacing, theme colours, label visibility, dice order and weapon range display. Include existing Settings controls as shortcuts to the same personal fields. |
| Symbols | Library families, aliases, categories and ordered variants. Link models, weapons, factions and interface actions to symbols. Show actual assignments, rules and fallbacks alongside a reverse index of uses. |
| Units | Source composition and stat profiles alongside editable display grouping, ordered roles, role labels, heading layout and portrait visibility. A presentation role may reference a profile or a composition role. Multiple roles can share a profile. |
| Images | Thumbnail, asset ID, source, crop, role, wargear, display order and usage. Link approved assets to unit covers, model portraits and equipment. Review missing files and unmatched names. |
| Packs and history | Compare layers, inspect pending changes, save, restore a previous shared revision as a draft, and import or export one sheet, a pack or the complete shared set. |

The symbol editor opens on the current family with every available variant side by side. Mark the active form and show a reset action. Fuzzy search across names, aliases, classes and meanings. Allow category filters, favourites, family grouping and an all-variants grid. Show usage counts, jump to matching rows and preview the impact of replacing a selection. Preserve ordered pairs such as Kombi-skorcha. Distinguish guide previews from real assignments. An empty overrides file must still show all default uses.

## Unit art and labels

The catalogue currently infers heading roles from a small portrait list in `integration/unit-art/model-glyph.tsx`. Breaka Boyz already has a Nob and three Breaka Boy portraits in the published gallery. The two sources need a common index.

Build a lightweight index from the actual catalogue, composition, published manifests, existing frames and Boyz wargear references. Use stable source IDs for faction, datasheet and profile, with explicit aliases for renamed records. Key assets by durable logical IDs independent of hashed deployment URLs. Keep the image bytes in `data/unit-art`. The image picker assigns existing assets and crops. CSV exports contain references and metadata only.

Default multi-model detection uses composition and priced counts, following the photo coverage script. Profile count and photo count are insufficient. Support auto, single and grouped presentation. Prefer reviewed role assignments, then existing curated crops, then exact unit and role matches from the gallery. Display one representative per role on catalogue cards and the corresponding series beside the profile heading. Keep existing Boyz loadout closeups and gallery zoom. Load only necessary thumbnails. An unresolved role retains its text and glyph and appears in Review. Never guess a role from an unlabelled image or duplicate pictures to imply model counts.

Use one role and image lookup across catalogue, datasheet, loadout, inventory, roster and battle wherever each displays these assets. Only presentation consumes the mappings. Keep roster allocation, loadout generation, rule eligibility and casualty tracking on original model identities. A missing optional image falls back locally. A deliberate gallery-only choice suppresses the heading warning and records the reason. Test Boyz and Breaka Boyz together, plus Burna Boyz or Lootas where Spanners may share a stat profile.

## Workbook and publication

The parent owns the integration. Keep upstream Depot and both private data repositories untouched by configuration saves. Keep the existing Symbol assignments URL as a link into the new sheet.

- Store shared configuration in `data/configuration/` as a schema-versioned manifest and deterministic UTF-8 CSV tables. Register packs, appearance, symbol families and aliases, assignments, layouts, display roles and image mappings. Use a pack ID on sparse rows, reserving a base ID for shared defaults. Keys combine pack, target type, source ID, field and slot where needed. Use one row per ordered relationship. Avoid nested lists in a cell.
- Generate catalogue reference tables, effective values and usage views at build or read time. Mark them read-only in exports. These tables support inspection and joins without committing thousands of redundant defaults. Personal overrides and favourites stay out of the shared export. A separate explicit personal export contains only the active profile's choices and no identity data.
- Download a sheet or a ZIP of the manifest and tables. A single-sheet import merges by key and requires explicit removals. Whole-pack replacement shows removals before applying. Validate IDs, relationships, variants, units, permitted ranges, colours, filenames, version and duplicates on client and server. Reject unknown writes, unsafe paths, excessive archives and executable content. Escape spreadsheet formulas reversibly. Support quoted commas, line breaks, Unicode, leading zeros and deterministic ordering. Report sheet, row, column and repair hints. No partial publish.
- Extend the existing symbol service behind the same front door. Use a shared revision tag, same-origin checks and conditional writes. Validate the entire candidate, stage a complete generation and atomically switch the active manifest. Keep previous generations outside the editable working set for recovery. A stale save retains the draft and offers a comparison. Reconcile Git edits through the same validation path. A save updates repository files. Git commit and push remain separate operator actions.
- Bootstrap version 1 assignments into shared defaults, retaining Ork role scope and the current cross-faction weapon name behavior. Preserve the original JSON and support its import and export for representable rows. After cutover, serve legacy reads from the shared view and reject legacy writes with an upgrade message. Never overwrite newer configuration from stale JSON. Offline use falls back to the last validated snapshot, then bundled defaults, with clear status.

Bind only the parent working tree's configuration directory into the internal service for shared writes in both integrated and standalone Compose. Keep the legacy file read-only and use a disposable volume for E2E. A read-only deployment still supports preview and download. The service owns a validated runtime snapshot and rollback copy on a separate persistent volume. Publish that snapshot atomically after staging all tables and writing the working files, with the manifest and content digests written last. On restart or explicit reload after Git edits, accept a complete validated set or retain the last good snapshot and show diagnostics. Block publication over unreviewed external file changes.

Record the catalogue revision for comparison. Packs follow catalogue refreshes. Revalidate references during a refresh and quarantine stale mappings for review without disabling the rest of the pack. Reject new or changed dangling references on import and save. Allow unrelated edits to round-trip existing quarantined rows unchanged. Show any required remapping before importing an older bundle.

## Profile persistence and recovery

Existing settings are browser-wide. The proposed profile API stores the selected pack ID, sparse overrides, favourites and revision in an additive PostgreSQL table keyed by the existing user ID. Use Depot's existing profile resolution, explicit profile header and origin checks. Apply parent-owned integration changes to the disposable build tree. Keep migrations idempotent and the old schema usable on rollback. Preserve existing browser settings and offer a reviewed one-time copy of relevant preferences into the chosen profile. Never broadcast a browser's existing choices to every profile.

On the first confirmed profile with legacy settings on a browser, offer to copy theme, Forge World, Legends, unaligned factions, lore visibility, W1 label visibility, dice order and weapon range display. Show stored values beside the proposed inherited values. Preselect differences only. Allow skip, and keep a manual import available. Scope this prompt decision to the browser and preserve the legacy record. Leave sharing and export preferences, installation state, cached content and device-specific popup placement alone.

Cache personal snapshots by confirmed profile ID. Clear the previous profile's effective state immediately on a switch. Discard late responses for earlier identities. When identity is unknown use shared values only. Offline drafts remain local and require review after reconnecting. Never report an unsuccessful write as saved. Profile separation follows Depot's existing trust model and confers no new administrative permissions.

Before cutover, back up the shared files and database, verify a restore in a disposable environment and compare migrated assignments. Keep the old application and original JSON available for rollback. Export current representable assignments before reverting. Retain new pack files and personal rows for later recovery. Extend disposable fixture cleanup for profile configuration without touching main profiles.

Keep roster and collection backup formats unchanged. Label their scope explicitly and link to the two configuration exports. Include personal settings in full database dumps. Archive the shared directory separately with its active revision. Test recovery from interruptions before and after publication.

## Delivery and verification

1. Define schemas, resolution, audit generation, migration and round-trip fixtures. Prove bootstrapping and recovery before writes.
2. Build shared and personal storage in parallel with the grid, directory, pack selector and symbol picker against those contracts.
3. Integrate appearance, symbol usage, portraits and unit layouts. Verify that changing a row updates every listed consumer and leaves gameplay data intact.
4. Run Compose unit tests, type checks, build and isolated Playwright. Verify stale saves, invalid imports, rollback, two profiles on one browser, one profile across browsers, pack renaming, missing packs, reset and offline recovery. Check export → import → export stability and absence of personal data in shared files.
5. Through Compose-hosted Chrome DevTools MCP, inspect desktop, 390 px and 360 px views, keyboard and touch behavior, focus, styles, console and network, followed by front-door acceptance. Preserve existing network bindings.

The builder may choose grid internals, CSV and archive adapters, concrete numeric bounds, caching strategy and test fixture organization within these contracts. Future work may add new image ingestion and additional typed presentation settings. Arbitrary code, raw CSS, credentials, network settings and rules editing are outside this workbook.
