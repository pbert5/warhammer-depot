// Apply to the disposable build tree only. Fail loudly on upstream markup changes.
import { readFileSync, writeFileSync } from 'node:fs';

function integrate(file, replacements) {
  const path = new URL('../components/shared/' + file, import.meta.url);
  let source = readFileSync(path, 'utf8');
  for (const [marker, replacement] of replacements) {
    if (source.split(marker).length !== 2) throw Error(`Review unit art integration in ${file}: ${marker}`);
    source = source.replace(marker, replacement);
  }
  writeFileSync(path, "import UnitArt from '@/unit-art/unit-art';\n" + source);
}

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
  ['          {datasheet.legend}', `          <UnitArt sheet={datasheet} variant="detail" />
          {datasheet.legend}`],
  ['        </p>\n      ) : null}', `        </p>
      ) : <UnitArt sheet={datasheet} variant="editor" />}`]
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
  ['<div className="flex items-start gap-2.5">', `<div className="flex items-start gap-2.5">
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
  ['    <div className="line-clamp-2', `    {bookmark.kind === 'datasheet' && bookmark.factionSlug && bookmark.datasheetSlug && (
      <UnitArt
        interactive={false}
        variant="bookmark"
        sheet={{ name: bookmark.name, factionSlug: bookmark.factionSlug, slug: bookmark.datasheetSlug }}
      />
    )}
    <div className="line-clamp-2`]
]);
