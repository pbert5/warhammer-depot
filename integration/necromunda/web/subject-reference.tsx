import { Glyph } from './glyph';
import { ContextButton } from './context';
import { OfferComparison } from './equipment-card';
import { equipmentFor } from './equipment-profile';
import { Picture } from './photos';

export function SubjectReference({ name, house, edition = '2023' }: { name: string; house: string; edition?: '2023' | '2026' }) {
  const entry = equipmentFor(name, edition, house);
  return (
    <ContextButton
      className="inline-flex min-h-10 items-center gap-1 text-left font-semibold text-accent hover:underline"
      info={{
        title: name,
        subject: edition + ' · Included equipment',
        source: entry?.source,
        details: (
          <>
            <Picture name={name} size="preview" fallback={null} />
            {entry ? (
              <OfferComparison entry={entry} />
            ) : (
              <p>No matching equipment profile in the selected edition. Check the fighter’s equipment list.</p>
            )}
          </>
        )
      }}
    >
      <Glyph name={name} kind="equipment" /> {name}
    </ContextButton>
  );
}
