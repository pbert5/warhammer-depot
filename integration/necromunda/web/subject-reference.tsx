import { Glyph } from './glyph';
import { ContextButton } from './context';
import { OfferComparison } from './equipment-card';
import { equipmentFor } from './equipment-profile';
import { Picture } from './photos';

export function SubjectReference({ name, house }: { name: string; house: string }) {
  const entry = equipmentFor(name, '2023', house);
  return (
    <ContextButton
      className="inline-flex min-h-10 items-center gap-1 text-left font-semibold text-accent hover:underline"
      info={{
        title: name,
        subject: '2023 · Included equipment',
        source: entry?.source,
        details: (
          <>
            <Picture name={name} size="preview" fallback={null} />
            {entry ? (
              <OfferComparison entry={entry} />
            ) : (
              <p>No matching profile in the starter catalogue.</p>
            )}
          </>
        )
      }}
    >
      <Glyph name={name} kind="equipment" /> {name}
    </ContextButton>
  );
}
