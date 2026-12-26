import { installRulesViews } from './install-rules-views.mjs';
import { installEditorViews } from './install-editor-views.mjs';
// Apply to the disposable build tree only. Fail loudly on upstream markup changes.
import { copyFileSync, cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { installEpicArt } from './install-epic-art.mjs';
import { installAosArt } from './install-aos-art.mjs';

function integrate(file, replacements, imports = "import UnitArt from '@/unit-art/unit-art';") {
  const path = new URL('../components/shared/' + file, import.meta.url);
  let source = readFileSync(path, 'utf8');
  for (const [marker, replacement] of replacements) {
    if (source.split(marker).length !== 2) throw Error(`Review unit art integration in ${file}: ${marker}`);
    source = source.replace(marker, replacement);
  }
  writeFileSync(path, imports + "\n" + source);
}

const publishedPhotos = new URL('./model-photo-public/', import.meta.url);
const publishedCatalogue = new URL('published-model-photos.json', publishedPhotos);
if (existsSync(publishedCatalogue)) {
  copyFileSync(publishedCatalogue, new URL('./published-model-photos.json', import.meta.url));
  const catalogue = JSON.parse(readFileSync(publishedCatalogue, 'utf8'));
  if (Object.keys(catalogue).length) {
    cpSync(new URL('assets/', publishedPhotos), new URL('../../public/model-photos/', import.meta.url), {
      recursive: true
    });
  }
}
await installEpicArt();

installAosArt();

// The photo and the link are siblings so each remains a separate focus target.
integrate('datasheet/datasheet-list-item-card.tsx', [
  ['      showArrow\n', ''],
  ['className="font-medium text-foreground group-hover/link:text-accent"', 'className="text-[clamp(1.125rem,5cqw,1.25rem)] font-semibold leading-tight text-foreground group-hover/link:text-accent"'],
  ['    <LinkCard', `    <div className="unit-catalogue-card relative h-full" data-testid="unit-catalogue-card">
      <UnitArt sheet={datasheet} variant="catalogue" />
      <LinkCard`],
  ['      <div className="flex flex-col gap-2">', `      <div className="flex flex-col gap-2 whitespace-normal [overflow-wrap:anywhere]">`],
  ['    </LinkCard>', '      </LinkCard>\n    </div>']
]);

integrate('datasheet/datasheet-profile.tsx', [
  ['          {datasheet.legend}', `          <UnitArt sheet={datasheet} variant="detail" expandOnPhotoClick />
          {datasheet.legend}`],
  ['        </p>\n      ) : null}', `        </p>
      ) : <UnitArt sheet={datasheet} variant="editor" expandOnPhotoClick />}`]
]);

integrate('datasheet/datasheet-selection-card.tsx', [
  ['<div className="flex flex-1 flex-col gap-2">', `<div className="unit-picker-row flex flex-1 items-center gap-3">
        <UnitArt sheet={datasheet} />
        <div className="unit-picker-details flex min-w-0 flex-1 flex-col gap-2">`],
  ['<Card.Header className="gap-4">', '<div className="flex flex-wrap items-center justify-between gap-2">'],
  ['<div className="min-w-0 flex-1">\n            <Card.Title className="truncate text-base">',
   '<div className="min-w-0 flex-auto basis-28">\n            <Card.Title className="text-base [overflow-wrap:anywhere]">'],
  ['        </Card.Header>', '        </div>'],
  ['<Card.Content className="flex flex-1 h-full flex-col gap-2 text-sm md:text-base">', ''],
  ['<div className="flex min-w-0 flex-col gap-1">', '<div className="flex min-w-0 flex-col gap-1 empty:hidden">'],
  ['<div className="mt-auto flex flex-wrap items-center gap-2">', '<div className="flex items-center gap-2">'],
  ['<SelectField\n                fullWidth={false}\n                className="max-w-[14rem] md:max-w-[18rem]"',
   `<div className="unit-size-picker">
                <span aria-hidden="true">
                  {modelCostOptions.find(({ value }) => value === selectedModelCost?.line)?.label.replace(/ [(][^()]+ pts[)]$/, '')}
                </span>
              <SelectField`],
  ['aria-label={`Select ${datasheet.name} loadout`}\n              />', 'aria-label={`Select ${datasheet.name} loadout`}\n              />\n              </div>'],
  ['size="sm"\n                variant="accent"', 'size="md"\n                variant="accent"'],
  ['        </Card.Content>', '        </div>']
]);

integrate('roster/roster-unit-card-compact.tsx', [
  ['relative flex h-full min-w-0 flex-col gap-1.5', 'unit-compact relative flex h-full min-w-0 flex-col gap-1.5'],
  ['<div className="flex items-start gap-2.5">', `<div className="unit-compact-head flex items-start gap-2.5">
        <UnitArt sheet={unit.datasheet} interactive={role !== 'checkbox'} />`],
  ['text-[13.5px] leading-tight', 'text-base leading-tight [overflow-wrap:anywhere]'],
  ['text-[12.5px] leading-none', 'text-sm leading-none']
]);

integrate('selection-summary.tsx', [
  ['                  <div className="flex flex-col gap-1">', `                  <UnitArt sheet={datasheet} variant="summary" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1 break-words">`]
]);

integrate('unit-edit/unit-edit-shell.tsx', [
  ['        {beforeModelCost}', `        <div className="flex items-start gap-3">
          <UnitArt sheet={unit.datasheet} variant="editor" />
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            {beforeModelCost}`],
  ['        {attachmentTargets?.length ? (', `          </div>
        </div>
        {attachmentTargets?.length ? (`]
]);

// A bookmark is a single navigation link. Keep its thumbnail inside that link.
integrate('../../routes/home/_components/bookmark-card.tsx', [
  ['    <div className="line-clamp-2', `    <LibraryMark kind="bookmark" />
    {bookmark.kind === 'datasheet' && bookmark.factionSlug && bookmark.datasheetSlug && (
      <UnitArt
        interactive={false}
        variant="bookmark"
        sheet={{ name: bookmark.name, factionSlug: bookmark.factionSlug, slug: bookmark.datasheetSlug }}
      />
    )}
    <div className="line-clamp-2`]
], `import UnitArt from '@/unit-art/unit-art';
import { LibraryMark } from '@/unit-art/library-view';`);

// Keep the same React children mounted across layout changes. In particular,
// the picker owns its current size, and expanded units own their open state.
function layout(file, replacements, symbols = 'UnitViewSwitch') {
  integrate('../../' + file + '.tsx', replacements,
    `import { ${symbols} } from '@/unit-art/unit-view';`);
}

layout('index', [['<Routes />', '<UnitViewProvider><Routes /></UnitViewProvider>']], 'UnitViewProvider');

layout('components/shared/datasheet/datasheet-browser', [
  ['        <Search\n', '        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">\n          <Search\n'],
  ['          clearTestId="datasheet-search-clear"\n        />',
   '          clearTestId="datasheet-search-clear"\n          />\n          <UnitViewSwitch selector="#datasheet-results" />\n        </div>']
]);

layout('routes/collections/[collectionId]/index', [
  ['          {hasModels && !selectionMode && (', '          {hasContents && <UnitViewSwitch />}\n          {hasModels && !selectionMode && (']
]);
integrate('../../routes/rosters/[rosterId]/_components/units-tab.tsx', [
  ['className="flex flex-col gap-4" data-testid="units-tab"', 'className="roster-tiles flex flex-col gap-4" data-testid="units-tab"'],
  ['<RosterSection key={role}', '<RosterSection className="roster-role" key={role}']
], '');
layout('routes/rosters/[rosterId]/edit/index', [
  ['<div className="flex flex-col gap-3">\n        <div className="surface-card', '<div className="roster-tiles flex flex-col gap-3">\n        <div className="surface-card'],
  ['<RosterSection\n              key={role}', '<RosterSection className="roster-role"\n              key={role}'],
  ['        {sections.length > 0 ? (', '        {sections.length > 0 && <UnitViewSwitch />}\n        {sections.length > 0 ? ('],
  ['className="grid gap-1 lg:grid-cols-2"', 'className="unit-group grid gap-1 lg:grid-cols-2"']
]);

layout('components/shared/selection-summary', [
  ['          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-2">',
   '          <UnitViewSwitch />\n          <div className="unit-summary min-h-0 flex-1 space-y-3 overflow-y-auto pr-2">']
]);
layout('inventory/assembly-builder', [
  ['          {units.map((unit, index) => (', '          {units.length > 0 && <UnitViewSwitch />}\n          <div className="unit-draft flex flex-col gap-3">\n          {units.map((unit, index) => ('],
  ['          {shortage && <p role="alert"', '          </div>\n          {shortage && <p role="alert"']
]);

layout('routes/home/index', [
  ['        <InstallBanner />', '        <InstallBanner />\n        {(bookmarks.length + rosters.length + collections.length > 0) && <UnitViewSwitch />}']
]);
layout('routes/armies/index', [
  ['        {loading ? (', '        {(collections.length + rosters.length > 0) && <UnitViewSwitch />}\n        {loading ? ('],
  ['collection={collection} />', 'collection={collection} showUnitPreview />'],
  ['roster={roster}\n', 'roster={roster}\n                  showUnitPreview\n']
]);

for (const noun of ['collection', 'roster']) {
  const source = noun === 'collection'
    ? 'collection.inventory?.[0]?.datasheet ?? collection.items[0]?.datasheet'
    : 'roster.units[0]?.datasheet';
  const panel = noun === 'collection' ? 'collections-panel' : 'lists-panel';
  layout(`routes/${noun}s/_components/${panel}`, [
    [`data-testid="${noun}s-grid"`, `data-testid="${noun}s-grid" data-library-grid`],
    [`{${noun}s.map((${noun}) => {`, `<UnitViewSwitch />\n          {${noun}s.map((${noun}) => {`],
    [`key={${noun}.id}\n`, `key={${noun}.id}\n                cover={<UnitCover sheet={${source}} />}\n`]
  ], 'UnitCover, UnitViewSwitch');
  integrate(`../../routes/home/_components/${noun}-row.tsx`, [
    ['      <div className="min-w-0 flex-1">', `      <LibraryMark kind="${noun}" />\n      <UnitCover sheet={${source}} />\n      <div className="min-w-0 flex-1">`]
  ], `import { UnitCover } from '@/unit-art/unit-view';
import { LibraryMark } from '@/unit-art/library-view';`);
}

integrate('../../routes/home/_components/collection-row.tsx', [
  ['FC<{ collection: depot.Collection }> = ({ collection })',
    'FC<{ collection: depot.Collection; showUnitPreview?: boolean }> = ({ collection, showUnitPreview })'],
  ['        <div className="mt-2 h-1',
    '        {showUnitPreview && <UnitPreview entries={[...(collection.inventory ?? []), ...collection.items]} />}\n        <div className="mt-2 h-1']
], "import { UnitPreview } from '@/unit-art/unit-preview';");

integrate('../../routes/home/_components/roster-row.tsx', [
  ['  invalid: boolean;', '  invalid: boolean;\n  showUnitPreview?: boolean;'],
  ['({ roster, invalid })', '({ roster, invalid, showUnitPreview })'],
  ["            .join(' · ')}\n        </div>", "            .join(' · ')}\n        </div>\n        {showUnitPreview && <UnitPreview entries={roster.units} />}"]
], "import { UnitPreview } from '@/unit-art/unit-preview';");

integrate('library-card.tsx', [
  ['  name: string;', '  name: string;\n  cover?: ReactNode;'],
  ['  name,\n', '  name,\n  cover,\n'],
  ['      <div className="flex items-start gap-2.5">', `      {cover}
      <div className="unit-library-heading flex items-start gap-2.5">
        <LibraryMark kind={noun === 'roster' ? 'roster' : 'collection'} />`],
  ['>{name}</h3>', '><Link to={viewPath} className="focus-ring-primary" onClick={event => event.stopPropagation()}>{name}</Link></h3>'],
  ['<span className="truncate font-mono', '<span className="library-meta truncate font-mono'],
  ['      <div className="mt-auto flex justify-end">', '      <LibraryActions name={name} readOnly={readOnly}>'],
  ['      </div>\n    </Card>', '      </LibraryActions>\n    </Card>']
], `import { LibraryActions, LibraryMark } from '@/unit-art/library-view';
import { Link } from '@/lib/navigation';`);

layout('routes/factions/index', [
  ['        <Filters', '        <UnitViewSwitch />\n        <Filters']
]);
integrate('../../routes/factions/_components/alliance-section.tsx', [
  ['grid grid-cols-2 gap-1 lg:grid-cols-4', 'faction-tiles grid grid-cols-2 gap-1 lg:grid-cols-4']
], '');
layout('routes/factions/_components/faction-card', [
  ['    <h3 ', '    <FactionCover faction={faction} />\n    <h3 ']
], 'FactionCover');
layout('routes/factions/[factionSlug]/_components/faction-detachments', [
  ['      <Grid>', '      <UnitViewSwitch features={["details"]} />\n      <Grid className="detachment-tiles">']
]);

// Rules cards use the lightweight catalogue. Full profiles pair each stat
// line with its own model name, glyph and available individual portraits.
integrate('datasheet/datasheet-list-item-card.tsx', [
  ['          {datasheet.name}', '          <CatalogueModels sheet={datasheet} /> {datasheet.name}']
], "import { CatalogueModels } from '@/unit-art/model-glyph';");

integrate('../../routes/factions/_components/faction-card.tsx', [
  ['{faction.name}</h3>', '<ModelGlyph faction={faction.slug} role={faction.name} size={22} /> {faction.name}</h3>']
], "import { ModelGlyph } from '@/unit-art/model-glyph';");

integrate('../ui/stats-row/index.tsx', [['  title: string;', '  title: ReactNode;']], '');
integrate('model-stats-row.tsx', [
  ['  model: depot.Model;', '  model: depot.Model;\n  heading?: React.ReactNode;'],
  ['({ model, datasheet }) => {', '({ model, datasheet, heading }) => {'],
  ['title={model.name} subtitle={model.baseSize}', 'title={heading ?? model.name} subtitle={heading ? undefined : model.baseSize}']
], '');
integrate('datasheet/datasheet-profile.tsx', [
  ['  const { settings } = useSettingsContext();', `  const { settings } = useSettingsContext();
  const { byModel, unmatched } = useProfilePortraits(datasheet);`],
  [`      {datasheet.models.map((model) => (
        <ModelStatsRow key={model.line} model={model} />
      ))}`, `      <PublishedPortraitStrip photos={unmatched} name={datasheet.name} />
      {datasheet.models.map((model) => {
        const photos = byModel.get(model.name);
        return (
          <ModelStatsRow
            key={model.line}
            model={model}
            datasheet={datasheet}
            heading={
              <RulesModelTitle
                sheet={datasheet}
                model={model}
                publishedPortraits={photos && <PublishedPortraitStrip photos={photos} name={datasheet.name} />}
              />
            }
          />
        );
      })}`]
], `import { RulesModelTitle } from '@/unit-art/model-glyph';
import { PublishedPortraitStrip, useProfilePortraits } from '@/unit-art/model-photo-gallery';`);

integrate('datasheet/datasheet-wargear.tsx', [
  ['        {/* Wargear Tables */}', '        <BoyzWargear sheet={datasheet} />\n\n        {/* Wargear Tables */}']
], "import { BoyzWargear } from '@/unit-art/boyz-wargear';");

// Each chevron follows its own disclosure when sections are nested.
integrate('../ui/collapsible-section/index.tsx', [
  ['className="text-subtle transition-transform duration-200 group-open:rotate-180"',
   "className={cx('text-subtle transition-transform duration-200', open && 'rotate-180')}"]
], '');
installEditorViews(integrate);
installRulesViews(integrate);
