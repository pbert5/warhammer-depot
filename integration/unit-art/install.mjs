// Apply to the disposable build tree only. Fail loudly on upstream markup changes.
import { readFileSync, writeFileSync } from 'node:fs';

function integrate(file, replacements) {
  const path = new URL('../components/shared/datasheet/' + file, import.meta.url);
  let source = readFileSync(path, 'utf8');
  for (const [marker, replacement] of replacements) {
    if (source.split(marker).length !== 2) throw Error(`Review unit art integration in ${file}: ${marker}`);
    source = source.replace(marker, replacement);
  }
  writeFileSync(path, "import UnitArt from '@/unit-art/unit-art';\n" + source);
}

integrate('datasheet-list-item-card.tsx', [
  ['      <div className="flex flex-col gap-2">', `      <div className="flex items-center gap-3 whitespace-normal">
        <UnitArt sheet={datasheet} />
        <div className="flex min-w-0 flex-col gap-2">`],
  ['    </LinkCard>', '      </div>\n    </LinkCard>']
]);

integrate('datasheet-profile.tsx', [
  ['          {datasheet.legend}', `          <UnitArt sheet={datasheet} detail />
          {datasheet.legend}`]
]);
