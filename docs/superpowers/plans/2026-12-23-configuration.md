# Depot Configuration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver linked editable Depot configuration sheets, shared packs, profile overrides, audits and a safe CSV round trip.

**Architecture:** The current symbols service publishes shared CSV tables. An additive profile endpoint persists personal selections. An embedded editor and all display components consume one resolver.

**Tech Stack:** TypeScript, React, Node 24, PostgreSQL, Compose, Vitest, Playwright.

**Spec:** docs/superpowers/specs/2026-12-23-depot-configuration-design.md

## Global Constraints

- Keep upstream clean. Only patch disposable Compose build trees. No new network bindings.
- Preserve legal model counts and all user documents. Leave image bytes in data/unit-art.
- Default edits are personal. Shared writes require explicit review and a revision match.
- Verify at desktop, 390 px and 360 px.

## Review Focus

- Zero and false must survive inheritance, reset and CSV.
- Late reads after profile switches must never leak the previous choices.
- Paired glyphs must survive export and rendering.
- Art without a matching role needs review, never an inferred model count.
- A failed write, stale revision or invalid import must preserve the last good data.

## Shared interfaces

All web files in integration/configuration/ are copied to packages/web/src/configuration/. Use relative imports within that folder. The lead supplies schema.ts (no imports, usable by Node type stripping, API and web).

```ts
type Values = Record<string,string>
type Pack = {id:string, name:string, archived:boolean, values:Values}
type Workbook = {version:1, base:Values, packs:Pack[]}
type Personal = {version:1, packId:string, values:Values, favourites:string[]}
type Scope = 'personal'|'pack'|'base'
// packId 'base' means shared defaults. No inherited rows in values.
const initialBook: Workbook, initialPersonal: Personal, defaults: Values
function validateBook(value:unknown): Workbook // throws detailed Error
function validatePersonal(value:unknown): Personal
function resolve(book:Workbook, personal:Personal): Values // includes defaults
function validateCell(key:string,value:string):void
```

Flat keys use a colon between kind and target. Appearance keys are bare. Defaults include font, monoFont, textScale (percent), modelSize, orkSize, catalogueSize (px), weaponSize (em), portraitSize, narrowPortraitSize, cardPortraitSize, spacing (px), accent (hex), groupUnitSymbols and theme, showForgeWorld, showLegends, showUnaligned, showFluff, hideSingleWoundLabels, attackDiceFirst, weaponRange (Depot string values including 'true'/'false'). Symbol keys model:<slug>, weapon:<lowercase name>, faction:<slug>, action:<name>, alias:<family ID>. Symbol values use existing assignment format, ordered pairs separated by |. Unit keys layout:<faction/unit> = auto|single|grouped, headings:<faction/unit> = auto|show|hide, roles:<faction/unit> = ordered role names separated by |, label:<faction/unit/role>, image:<faction/unit/role> = asset ID, cover:<faction/unit> = asset ID. reason:<key> holds a note.

Provider.tsx exports ConfigurationProvider, useConfiguration() returning {book:Workbook,personal:Personal,values:Values,loading:boolean,error:string,saveBook:(b:Workbook)=>Promise<void>,savePersonal:(p:Personal)=>Promise<void>,reload:()=>void}. Default context for tests outside provider. GET/PUT /api/configuration and /api/profile-configuration return raw Workbook and Personal with ETag and PUT If-Match. GET /api/configuration/previous returns previous book.

Editor.tsx default export. Subsheet.tsx components receive SheetProps from schema.ts {book:Workbook,personal:Personal,values:Values,scope:Scope,layer:Values,set:(changes:Record<string,string|null>)=>void,updatePersonal:(p:Personal)=>void,go:(sheet:string,filter?:string)=>void,filter:string}. Changes go to the current draft only. Sheet IDs overview, appearance, symbols, usage, units, images, packs. Symbols.tsx and Units.tsx default exports take SheetProps plus sheet:string. Transfer.tsx default export takes SheetProps plus sheet:string and updateBook:(b:Workbook)=>void. All providers and sheets use named exports only where specified.

## Execution DAG

Tasks 1–6 run in parallel on the above contracts. Task 7 integrates completed checkpoints continuously, then task 8 verifies them.

### 1. Resolver and validation
- [ ] Add integration/configuration/schema.test.ts for `expect(resolve(book,p).showFluff).toBe('false')`, masked values, invalid sizes, duplicate IDs and resets.
- [ ] Run the test before creating schema.ts. Implement the shared signatures and starter packs, then rerun and commit.

### 2. Shared publication
- [ ] Write integration/symbol-store/server.test.mjs for v1 bootstrap, CSV round trip, stale PUT (412), interrupted save recovery and validation (400). Run in Compose against the old service.
- [ ] Implement server.mjs, service Dockerfile, shared CSV seed files and integration/configuration/csv.ts with encodeBook(book:Workbook):Record<string,string> and decodeBook(files:Record<string,string>):Workbook plus encodeCSV(rows:string[][]):string and decodeCSV(text:string):string[][]. Verify and commit.

### 3. Profile storage and provider
- [ ] Test stale profile responses and sparse personal draft saves in integration/configuration/Provider.test.tsx.
- [ ] Add integration/configuration/Provider.tsx, personal endpoint, idempotent migration and parent patches under integration/configuration-api/, Dockerfile.api and purge handling. Verify profile isolation, refresh and conflicts, then commit.

### 4. Configuration workspace
- [ ] Cover inherited edits and switching packs in integration/configuration/Editor.test.tsx.
- [ ] Implement Editor.tsx, Appearance.tsx and editor.css with scope, pack management, change review, history, undo, grid keyboard and bulk edits, mobile layout and previews. Verify and commit.

### 5. Symbol and unit sheets
- [ ] Test paired glyphs, family search and accurate usage in Symbols.test.tsx. Implement Symbols.tsx, symbol index, picker and runtime in integration/weapon-icons/. Verify and commit.
- [ ] Test Boyz, Breaka Boyz and unresolved roles in Units.test.tsx. Implement Units.tsx, asset index and integration/unit-art/ display integration. Verify and commit.

### 6. Transfer
- [ ] Test merge, invalid foreign IDs, quoted content, ZIP round trip and personal exclusion in Transfer.test.tsx.
- [ ] Implement Transfer.tsx and archive handling. Run focused tests and commit.

### 7. Integration
- [ ] Wire provider and routes using integration/ork-symbol-guide/settings.patch. Supply shared catalogue and generated indices via Dockerfile. Update compose.yaml, compose.e2e.yaml, compose.unit-art.yaml and both nginx files.
- [ ] Add tests for live appearance and preference changes. Apply resolved settings and CSS consistently. Verify old routes and deployed assets.

### 8. Acceptance
- [ ] Run docker compose --profile test run --rm depot-test pnpm test, pnpm typecheck and pnpm build in isolation.
- [ ] Use integration/battle/e2e/configuration.spec.ts for profile persistence, import, scope switching and catalogue art. Run Compose Playwright and disposable MCP at all three widths.
- [ ] Document restore, publication and verification in docs/configuration.md. Review gitlinks and changes before pushing checkpoints.
