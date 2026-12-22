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
  ['<Card.Header className="gap-4">', `<Card.Header className="gap-3 items-center">
          <UnitArt sheet={datasheet} />`],
  ['<div className="min-w-0 flex-1">\n            <Card.Title className="truncate text-base">{datasheet.name}</Card.Title>\n          </div>',
   `<div className="flex min-w-0 flex-1 flex-col gap-2">
            <Card.Title className="text-lg [overflow-wrap:anywhere]">{datasheet.name}</Card.Title>`],
  ['        </Card.Header>', '          </div>\n        </Card.Header>']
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
