import { useMemo, useState } from 'react';
import { assetsForRole, unitAssetIndex } from '../unit-art/unit-assets';
import generatedCatalogue from './units.json';

type Asset = {
  id: string; faction: string; unit: string; role: string; wargear?: string | null;
  thumbnail?: string; photo?: string;
};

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
  id?: string;
};

export type UnitRow = {
  key: string;
  faction: string;
  unit: string;
  name: string;
  modelCount: number;
  layout: 'auto' | 'single' | 'grouped';
  roles: string[];
  images: Array<[role: string, assetId: string]>;
  unresolvedRoles: string[];
  headings: 'auto' | 'show' | 'hide';
};

export type UnitPresentation = Pick<UnitRow, 'images' | 'unresolvedRoles'>;

const imageKey = (unit: CatalogueUnit, role: string) =>
  `image:${unit.faction}/${unit.unit}/${role}`;

// These reviewed crops predate the generated gallery manifest and remain
// valid presentation assets for Boyz. They must not affect composition counts.
const curatedRoles = new Set([
  'orks/boyz/Nob', 'orks/boyz/Boy',
  'orks/beast-snagga-boyz/Nob', 'orks/beast-snagga-boyz/Beast Snagga Boy',
  'orks/nobz/Nob', 'orks/gretchin/Gretchin'
]);
const curatedAsset = (unit: CatalogueUnit, role: string): string | undefined =>
  curatedRoles.has(`${unit.faction}/${unit.unit}/${role}`)
    ? `${unit.faction}/${unit.unit}/${role.toLowerCase().replaceAll(' ', '-')}`
    : undefined;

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
    const assetId = values[imageKey(unit, role.name)]?.trim() ||
      assetsForRole(unit.faction, unit.unit, role.name)[0]?.id ||
      curatedAsset(unit, role.name);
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
      layout: (values[`layout:${unit.faction}/${unit.unit}`] as UnitRow['layout']) ||
        (unit.compositionCount > 1 ? 'grouped' : 'single'),
      roles,
      headings: (values[`headings:${unit.faction}/${unit.unit}`] as UnitRow['headings']) || 'auto',
      ...presentation
    };
  });
}

type SheetProps = {
  sheet?: string;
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

function ImagesSheet({ props, assets }: { props: SheetProps; assets: Asset[] }) {
  const [query, setQuery] = useState(props.filter ?? '');
  const [page, setPage] = useState(0);
  const pageSize = 48;
  const filtered = assets.filter(asset => !query.trim() ||
    `${asset.id} ${asset.role} ${asset.unit} ${asset.faction} ${asset.wargear ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()));
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const update = (key: string, value: string | null) => props.set?.({ [key]: value });
  return (
    <section aria-labelledby="configuration-images-heading" data-testid="configuration-images">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div><h2 id="configuration-images-heading" className="text-xl font-semibold">Images</h2>
          <p className="text-sm text-muted">Reviewed catalogue assets. Assign by logical ID; URLs remain deployment-owned.</p></div>
        <label className="flex min-w-48 flex-col gap-1 text-sm"><span>Search images</span>
          <input value={query} onChange={event => { setPage(0); setQuery(event.target.value); }} placeholder="Breaka, Spanner…" /></label>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {visible.map(asset => {
          const key = `image:${asset.faction}/${asset.unit}/${asset.role}`;
          const assigned = fieldValue(props, key, '');
          const thumbnail = asset.thumbnail;
          return <article key={asset.id} className="min-w-0 rounded border border-border p-2" data-testid="configuration-image-card">
            {thumbnail ? <img src={thumbnail} alt="" loading="lazy" className="mb-1 aspect-square w-full rounded object-cover" /> :
              <div className="mb-1 grid aspect-square place-items-center rounded bg-surface-muted text-xs text-muted">No thumbnail</div>}
            <div className="truncate text-sm font-medium" title={asset.role}>{asset.role}</div>
            <div className="truncate text-xs text-muted">{asset.wargear || asset.unit}</div>
            <button type="button" className="mt-1 w-full" onClick={() => update(key, asset.id)}>
              {assigned === asset.id ? 'Assigned' : 'Assign role'}
            </button>
            {assigned === asset.id && <>
              <label className="mt-1 block text-xs"><span>Reason</span><input aria-label={`Reason for ${asset.role}`} value={fieldValue(props, `reason:${key}`, '')}
                onChange={event => update(`reason:${key}`, event.target.value || null)} /></label>
              <button type="button" aria-label={`Reset ${asset.role} image`} onClick={() => update(key, null)}>Reset</button>
            </>}
          </article>;
        })}
      </div>
      <Pagination page={page} pageCount={pageCount} onPage={setPage} />
    </section>
  );
}

function Pagination({ page, pageCount, onPage }: { page: number; pageCount: number; onPage: (page: number) => void }) {
  if (pageCount <= 1) return null;
  return <nav aria-label="Pagination" className="mt-3 flex items-center justify-between gap-2 text-sm">
    <button type="button" disabled={page === 0} onClick={() => onPage(page - 1)}>Previous</button>
    <span>Page {page + 1} of {pageCount}</span>
    <button type="button" disabled={page + 1 >= pageCount} onClick={() => onPage(page + 1)}>Next</button>
  </nav>;
}

/** Editable unit layout/role sheet. Gameplay model identities and composition remain read-only. */
export default function Units(props: SheetProps) {
  const [query, setQuery] = useState(props.filter ?? '');
  const [status, setStatus] = useState<'all' | 'missing' | 'assigned'>('all');
  const [page, setPage] = useState(0);
  const catalogue = props.catalogue ?? (generatedCatalogue as CatalogueUnit[]);
  const values = props.values ?? {};
  const rows = useMemo(() => getUnitRows(catalogue, values), [catalogue, values]);
  const filtered = rows.filter(row => {
    const matchesQuery = !query.trim() || `${row.name} ${row.faction} ${row.unit}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesStatus = status === 'all' || (status === 'missing' ? row.unresolvedRoles.length > 0 : row.unresolvedRoles.length === 0);
    return matchesQuery && matchesStatus;
  });
  const pageSize = 48;
  const visible = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const images = (unitAssetIndex as { assets?: Asset[] }).assets ?? [];
  if (props.sheet === 'images' || props.sheet === 'image') return <ImagesSheet props={props} assets={images} />;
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
          <input value={query} onChange={event => { setPage(0); setQuery(event.target.value); }} placeholder="Boyz, Breaka…" />
        </label>
        <label className="flex flex-col gap-1 text-sm"><span>Status</span><select value={status} onChange={event => { setPage(0); setStatus(event.target.value as typeof status); }}>
          <option value="all">All units</option><option value="missing">Missing portraits</option><option value="assigned">Assigned portraits</option>
        </select></label>
      </div>
      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <thead><tr><th>Unit</th><th>Models</th><th>Layout</th><th>Heading / cover</th><th>Roles</th><th>Portrait status</th></tr></thead>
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
                    <label className="flex flex-col gap-1"><span className="text-xs">Heading</span>
                      <select aria-label={`${row.name} headings`} value={fieldValue(props, `headings:${row.key}`, row.headings)} onChange={event => update(`headings:${row.key}`, event.target.value)}>
                        <option value="auto">Auto</option><option value="show">Show</option><option value="hide">Hide</option>
                      </select>
                    </label>
                    <label className="mt-1 flex flex-col gap-1"><span className="text-xs">Cover asset ID</span>
                      <select aria-label={`${row.name} cover`} value={fieldValue(props, `cover:${row.key}`, '')} onChange={event => update(`cover:${row.key}`, event.target.value || null)}>
                        <option value="">Automatic</option>
                        {(images.filter(asset => asset.faction === row.faction && asset.unit === row.unit)).map(asset => <option key={asset.id} value={asset.id}>{asset.role}{asset.wargear ? ` · ${asset.wargear}` : ''}</option>)}
                      </select>
                    </label>
                  </td>
                  <td>
                    <select aria-label={`${row.name} layout`} value={layout}
                      onChange={event => update(layoutKey, event.target.value)}>
                      <option value="auto">Auto</option><option value="single">Single</option><option value="grouped">Grouped</option>
                    </select>
                  </td>
                  <td>
                    <input aria-label={`${row.name} roles`} value={fieldValue(props, rolesKey, row.roles.join('|'))}
                      onChange={event => update(rolesKey, event.target.value.split('|').map(role => role.trim()).filter(Boolean).join('|'))} />
                    <div className="mt-1 space-y-1">
                      {row.roles.map(role => {
                        const labelKey = `label:${row.faction}/${row.unit}/${role}`;
                        const label = fieldValue(props, labelKey, '');
                        return <label key={role} className="flex items-center gap-1 text-xs">
                        <span className="w-20 truncate">{role}</span>
                        <input aria-label={`${row.name} ${role} label`} placeholder="Display label" maxLength={160} value={label}
                          onChange={event => update(labelKey, event.target.value || null)} />
                        <span aria-label={`${label.length} of 160 characters`}>{label.length}/160</span>
                        {label && <button type="button" aria-label={`Reset ${row.name} ${role} label`} onClick={() => update(labelKey, null)}>Reset</button>}
                      </label>; })}
                    </div>
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-2">
                      {row.roles.map(role => {
                        const key = `image:${row.faction}/${row.unit}/${role}`;
                        const assigned = fieldValue(props, key, row.images.find(([name]) => name === role)?.[1] ?? '');
                        const unitForRole = { faction: row.faction, unit: row.unit, name: row.name, roles: [], compositionCount: row.modelCount };
                        const fallbackId = curatedAsset(unitForRole, role);
                        const options = assetsForRole(row.faction, row.unit, role) as unknown as Asset[];
                        if (fallbackId && !options.some(asset => asset.id === fallbackId)) {
                          options.push({ id: fallbackId, faction: row.faction, unit: row.unit, role, wargear: null });
                        }
                        const selected = options.find(asset => asset.id === assigned) as unknown as Asset | undefined;
                        return (
                          <label key={role} className="flex items-center gap-1 rounded border border-border p-1">
                            {selected?.thumbnail && (
                              <img src={selected.thumbnail} alt="" className="size-8 rounded object-cover" />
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
                    {row.unresolvedRoles.length > 0 && <div role="status" className="text-amber-700">
                      <span>Review: {row.unresolvedRoles.join(', ')}</span>
                      {row.unresolvedRoles.map(role => <label key={role} className="mt-1 block text-xs"><span>Reason for {role}</span>
                        <input aria-label={`Reason for ${row.name} ${role}`} value={fieldValue(props, `reason:image:${row.faction}/${row.unit}/${role}`, '')}
                          onChange={event => update(`reason:image:${row.faction}/${row.unit}/${role}`, event.target.value || null)} />
                      </label>)}
                    </div>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageCount={pageCount} onPage={setPage} />
    </section>
  );
}

export { imageKey };
