import { useMemo, useState } from 'react';
import type { depot } from '@depot/core';
import { groupBy } from '@depot/core/utils/common';
import { inventoryOptions } from '@depot/core/utils/collection';
import { Button } from '@/components/ui';
import { ModelGlyph, ModelPortrait } from '@/unit-art/model-glyph';
import UnitArt from '@/unit-art/unit-art';
import { UnitViewSwitch } from '@/unit-art/unit-view';
import { QuickEntry } from '@/unit-art/quick-entry';
import { InventoryCard } from './stock';
import { matchesModel, modelName, type ModelOrigin } from './model-identity';

export default function ModelPicker({
  sheets,
  collection,
  onAdd
}: {
  sheets: depot.Datasheet[];
  collection: depot.Collection;
  onAdd: (
    sheet: depot.Datasheet,
    role?: string,
    loadout?: string,
    origins?: ModelOrigin[]
  ) => void;
}) {
  const [query, setQuery] = useState('');
  const catalogue = useMemo(
    () =>
      sheets.map((sheet) => ({
        sheet,
        roles: inventoryOptions(sheet)
      })),
    [sheets]
  );
  // Search decides which cards to display, without removing other origins
  // from a matching model's editor.
  const models = useMemo(() => groupBy(
    catalogue.flatMap(({ sheet, roles }) =>
      roles.map(({ role, variants }) => ({
        sheet, role, variants, roles: roles.map((r) => r.role)
      }))
    ),
    ({ sheet, role }) => modelName(sheet, role)
  ), [catalogue]);
  const groups = [...models].flatMap(([name, origins]) => {
    const matches = origins.flatMap(({ sheet, role, variants, roles }) => {
      const direct = matchesModel(sheet, role, '', [], query);
      const kits = direct
        ? variants
        : variants.filter((v) => matchesModel(sheet, role, v.loadout, v.equipment, query));
      return direct || kits.length ? [{ sheet, role, roles, kits, direct }] : [];
    });
    return matches.length ? [{ name, origins, matches }] : [];
  }).sort(({ name: a }, { name: b }) => {
    const exact = (name: string) => Number(name.toLowerCase() === query.trim().toLowerCase());
    return exact(b) - exact(a) || a.localeCompare(b);
  });
  const bulk = catalogue.filter(
    ({ sheet, roles }) =>
      roles.length > 1 && query.trim().toLowerCase() === sheet.name.toLowerCase()
  );

  return (
    <>
      <input
        type="search"
        className="input-base w-full"
        aria-label="Search model types"
        data-testid="datasheet-search"
        placeholder="Search by model, weapon or feature"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <UnitViewSwitch selector=".model-picker-tiles" />
      {sheets[0]?.factionSlug === 'orks' && !query && (
        <p className="text-sm text-muted">
          Try Burna Boy, Rocket Boy or backpack. Search Boyz to add a mixed batch.
        </p>
      )}
      {bulk.map(({ sheet }) => (
        <div key={sheet.id}>
          <p className="mb-1 text-sm text-muted">Mixed or unsorted models</p>
          <InventoryCard sheet={sheet} collection={collection} onAdd={() => onAdd(sheet)} />
        </div>
      ))}
      {!groups.length && <p>No matching models.</p>}
      <div className="model-picker-tiles grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
        {groups.map(({ name, origins, matches }) => {
          const first = matches[0];
          const { sheet, role, roles, kits, direct } = first;
          const shared = origins.length > 1;
          const preset = matches.length === 1 && !direct && kits.length === 1 ? kits[0].loadout : undefined;
          const photoSheet = origins.find(({ sheet }) => sheet.name === name)?.sheet ?? first.sheet;
          const owned = (collection.inventory ?? []).reduce(
            (sum, lot) => (modelName(lot.datasheet, lot.role) === name ? sum + lot.quantity : sum),
            0
          );
          return (
            <QuickEntry key={name} sheet={first.sheet} name={name} detail={owned + ' on hand'}>
            <article
              data-testid={'model-type-' + name}
              className="surface-card flex min-w-0 flex-col gap-2 p-3"
            >
              <div className="flex items-center gap-3">
                <span className="grid min-h-16 w-16 shrink-0 place-items-center [&>.model-portrait-trigger]:size-16">
                  <ModelPortrait
                    sheet={first.sheet}
                    modelKey={first.role}
                    role={first.role}
                    roles={first.roles}
                    interactive
                    fallback={
                      <UnitArt
                        sheet={photoSheet}
                        variant="cover"
                        expandOnPhotoClick
                        caption="Unit photo"
                        fallback={
                          <ModelGlyph
                            faction={first.sheet.factionSlug}
                            role={first.role}
                            unitName={first.sheet.name}
                            roles={first.roles}
                            size={40}
                          />
                        }
                      />
                    }
                  />
                </span>
                <div className="min-w-0 break-words">
                  <h3 className="font-bold">{name}</h3>
                  {owned > 0 && <p className="text-sm text-muted">{owned} on hand</p>}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-2">
                <div className="min-w-0 break-words text-sm">
                  {shared
                    ? origins.length + ' unit origins'
                    : sheet.name !== name
                      ? sheet.name
                      : kits.length
                        ? kits.length + (kits.length === 1 ? ' loadout' : ' loadouts')
                        : 'Custom loadout'}
                  {!shared && sheet.isLegends && <span className="text-xs text-muted"> · Legends</span>}
                  {!direct && (
                    <p className="text-muted">
                      {kits.slice(0, 3).map((k) =>
                        k.loadout === 'Standard'
                          ? k.equipment.map((w) => w.name).join(' + ')
                          : k.loadout
                      ).join(' · ')}
                      {kits.length > 3 && ' + ' + (kits.length - 3) + ' more'}
                    </p>
                  )}
                </div>
                <Button
                  variant="accent"
                  aria-label={'Add ' + name + (shared ? '' : ' from ' + sheet.name)}
                  data-testid={!shared && roles.length === 1 ? 'add-datasheet-' + sheet.slug : undefined}
                  onClick={() => onAdd(sheet, role, preset, shared ? origins : undefined)}
                >
                  Add
                </Button>
              </div>
            </article>
            </QuickEntry>
          );
        })}
      </div>
    </>
  );
}
