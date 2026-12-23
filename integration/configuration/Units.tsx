import { useMemo, useState } from 'react';
import { assetsForRole } from '../unit-art/unit-assets';
import generatedCatalogue from './units.json';

const thumbnails = import.meta.glob<string>('../unit-art/**/*.{jpg,webp}', {
  eager: true, query: '?url', import: 'default'
});

export type CatalogueRole = {
  name: string;
  profile?: string;
  modelCount?: number;
};

/** The only count used by the presentation layer is the priced composition count. */
export type CatalogueUnit = {
  faction: string;
  unit: string;
  name: string;
  roles: CatalogueRole[];
  compositionCount: number;
  photoCount?: number;
};

export type UnitRow = {
  key: string;
  faction: string;
  unit: string;
  name: string;
  modelCount: number;
  layout: 'single' | 'grouped';
  roles: string[];
  images: Array<[role: string, assetId: string]>;
  unresolvedRoles: string[];
};

export type UnitPresentation = Pick<UnitRow, 'images' | 'unresolvedRoles'>;

const imageKey = (unit: CatalogueUnit, role: string) =>
  `image:${unit.faction}/${unit.unit}/${role}`;

/** Resolve only reviewed image assignments. An absent assignment is reviewable, never guessed. */
export function resolveUnitPresentation(
  unit: CatalogueUnit,
  values: Record<string, string | undefined>
): UnitPresentation {
  const images: Array<[string, string]> = [];
  const unresolvedRoles: string[] = [];
  for (const role of unit.roles) {
    // Explicit workbook mappings take precedence over the curated gallery index.
    // The index is an approved presentation fallback, never a source of counts.
    const assetId = values[imageKey(unit, role.name)]?.trim() ??
      assetsForRole(unit.faction, unit.unit, role.name)[0]?.id;
    if (assetId) images.push([role.name, assetId]);
    else unresolvedRoles.push(role.name);
  }
  return { images, unresolvedRoles };
}

export function getUnitRows(
  catalogue: CatalogueUnit[],
  values: Record<string, string | undefined> = {}
): UnitRow[] {
  return catalogue.map(unit => {
    const presentation = resolveUnitPresentation(unit, values);
    const roles = unit.roles.map(role => role.name);
    return {
      key: `${unit.faction}/${unit.unit}`,
      faction: unit.faction,
      unit: unit.unit,
      name: unit.name,
      modelCount: unit.compositionCount,
      layout: unit.compositionCount > 1 ? 'grouped' : 'single',
      roles,
      ...presentation
    };
  });
}

type SheetProps = {
  values?: Record<string, string>;
  layer?: Record<string, string>;
  set?: (changes: Record<string, string | null>) => void;
  /** Supplied by the catalogue adapter; kept optional for isolated sheet tests. */
  catalogue?: CatalogueUnit[];
  filter?: string;
};

function fieldValue(props: SheetProps, key: string, fallback: string) {
  return props.values?.[key] ?? props.layer?.[key] ?? fallback;
}

function thumbnailFor(photo: string) {
  return thumbnails[`../unit-art/${photo}`];
}

/** Editable unit layout/role sheet. Gameplay model identities and composition remain read-only. */
export default function Units(props: SheetProps) {
  const [query, setQuery] = useState(props.filter ?? '');
  const catalogue = props.catalogue ?? (generatedCatalogue as CatalogueUnit[]);
  const values = props.values ?? {};
  const rows = useMemo(() => getUnitRows(catalogue, values), [catalogue, values]);
  const visible = rows.filter(row =>
    !query.trim() || `${row.name} ${row.faction} ${row.unit}`.toLowerCase().includes(query.trim().toLowerCase())
  );
  const update = (key: string, value: string | null) => props.set?.({ [key]: value });

  return (
    <section aria-labelledby="configuration-units-heading" data-testid="configuration-units">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="configuration-units-heading" className="text-xl font-semibold">Units</h2>
          <p className="text-sm text-muted">Presentation roles and portraits. Composition counts are catalogue data.</p>
        </div>
        <label className="flex min-w-48 flex-col gap-1 text-sm">
          <span>Search units</span>
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Boyz, Breaka…" />
        </label>
      </div>
      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <thead><tr><th>Unit</th><th>Models</th><th>Layout</th><th>Roles</th><th>Portrait status</th></tr></thead>
          <tbody>
            {visible.map(row => {
              const layoutKey = `layout:${row.key}`;
              const rolesKey = `roles:${row.key}`;
              const layout = fieldValue(props, layoutKey, row.layout) as UnitRow['layout'];
              return (
                <tr key={row.key} data-testid={`unit-row-${row.unit}`}>
                  <th scope="row">{row.name}<div className="text-xs text-muted">{row.faction}/{row.unit}</div></th>
                  <td>{row.modelCount}</td>
                  <td>
                    <select aria-label={`${row.name} layout`} value={layout}
                      onChange={event => update(layoutKey, event.target.value)}>
                      <option value="auto">Auto</option><option value="single">Single</option><option value="grouped">Grouped</option>
                    </select>
                  </td>
                  <td>
                    <input aria-label={`${row.name} roles`} value={fieldValue(props, rolesKey, row.roles.join(' | '))}
                      onChange={event => update(rolesKey, event.target.value)} />
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-2">
                      {row.roles.map(role => {
                        const key = `image:${row.faction}/${row.unit}/${role}`;
                        const assigned = fieldValue(props, key, row.images.find(([name]) => name === role)?.[1] ?? '');
                        const options = assetsForRole(row.faction, row.unit, role);
                        const selected = options.find(asset => asset.id === assigned);
                        return (
                          <label key={role} className="flex items-center gap-1 rounded border border-border p-1">
                            {selected && thumbnailFor(selected.photo) && (
                              <img src={thumbnailFor(selected.photo)} alt="" className="size-8 rounded object-cover" />
                            )}
                            <span className="sr-only">{role} portrait</span>
                            <select aria-label={`${row.name} ${role} portrait`} value={assigned}
                              onChange={event => update(key, event.target.value || null)}>
                              <option value="">Review: none</option>
                              {options.map(asset => <option key={asset.id} value={asset.id}>{asset.wargear ? `${role} · ${asset.wargear}` : role}</option>)}
                            </select>
                            {assigned && <button type="button" aria-label={`Reset ${row.name} ${role} portrait`}
                              onClick={() => update(key, null)}>Reset</button>}
                          </label>
                        );
                      })}
                    </div>
                    {row.unresolvedRoles.length > 0 && <span role="status" className="text-amber-700">Review: {row.unresolvedRoles.join(', ')}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export { imageKey };
