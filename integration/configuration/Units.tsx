import { useMemo, useState } from 'react';
import { assetsForRole, unitAssetIndex } from '../unit-art/unit-assets';
import generatedCatalogue from './units.json';
import './units.css';

type Asset = {
  id: string;
  faction: string;
  unit: string;
  role: string;
  wargear?: string | null;
  thumbnail?: string;
  photo?: string;
  file?: string;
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
  composition?: string;
  photoCount?: number;
  id?: string;
};

export type UnitRow = {
  key: string;
  faction: string;
  unit: string;
  name: string;
  modelCount: number;
  composition?: string;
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
  'orks/boyz/Nob',
  'orks/boyz/Boy',
  'orks/beast-snagga-boyz/Nob',
  'orks/beast-snagga-boyz/Beast Snagga Boy',
  'orks/nobz/Nob',
  'orks/gretchin/Gretchin'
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
    const assetId =
      values[imageKey(unit, role.name)]?.trim() ||
      assetsForRole(unit.faction, unit.unit, role.name)[0]?.id ||
      curatedAsset(unit, role.name);
    if (assetId) images.push([role.name, assetId]);
    else if (values['headings:' + unit.faction + '/' + unit.unit] !== 'hide')
      unresolvedRoles.push(role.name);
  }
  return { images, unresolvedRoles };
}

export function getUnitRows(
  catalogue: CatalogueUnit[],
  values: Record<string, string | undefined> = {}
): UnitRow[] {
  return catalogue.map((unit) => {
    const presentation = resolveUnitPresentation(unit, values);
    const roles = unit.roles.map((role) => role.name);
    return {
      key: `${unit.faction}/${unit.unit}`,
      faction: unit.faction,
      unit: unit.unit,
      name: unit.name,
      modelCount: unit.compositionCount,
      composition: unit.composition,
      layout:
        (values[`layout:${unit.faction}/${unit.unit}`] as UnitRow['layout']) ||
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
  return props.layer?.[key] ?? props.values?.[key] ?? fallback;
}

export function orderedRoles(value: string, available: string[]): string[] {
  const selected = value
    .split('|')
    .map((role) => role.trim())
    .filter((role) => available.includes(role));
  return [...new Set(selected)];
}

export function roleOrderValue(roles: string[]) {
  return roles.join('|');
}

function ImagesSheet({
  props,
  assets,
  catalogue
}: {
  props: SheetProps;
  assets: Asset[];
  catalogue: CatalogueUnit[];
}) {
  const [query, setQuery] = useState(props.filter ?? '');
  const [page, setPage] = useState(0);
  const [selection, selectRole] = useState<Record<string, string>>({});
  const pageSize = 48;
  const filtered = assets.filter(
    (asset) =>
      !query.trim() ||
      `${asset.id} ${asset.role} ${asset.unit} ${asset.faction} ${asset.wargear ?? ''}`
        .toLowerCase()
        .includes(query.trim().toLowerCase())
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const update = (key: string, value: string | null) => props.set?.({ [key]: value });
  return (
    <section
      className="units-sheet images-sheet"
      aria-labelledby="configuration-images-heading"
      data-testid="configuration-images"
    >
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="configuration-images-heading" className="text-xl font-semibold">
            Images
          </h2>
          <p className="text-sm text-muted">
            Reviewed catalogue assets. Assign by logical ID; URLs remain deployment-owned.
          </p>
        </div>
        <label className="flex min-w-48 flex-col gap-1 text-sm">
          <span>Search images</span>
          <input
            value={query}
            onChange={(event) => {
              setPage(0);
              setQuery(event.target.value);
            }}
            placeholder="Breaka, Spanner…"
          />
        </label>
      </div>
      <div className="units-image-grid">
        {visible.map((asset) => {
          const unit = catalogue.find(
            (candidate) => candidate.faction === asset.faction && candidate.unit === asset.unit
          );
          const validRoles = unit?.roles.map((role) => role.name) ?? [];
          const orphan = !unit || !validRoles.includes(asset.role);
          const role = selection[asset.id] ?? (validRoles.includes(asset.role) ? asset.role : '');
          const key = role ? `image:${asset.faction}/${asset.unit}/${role}` : '';
          const assigned = key ? fieldValue(props, key, '') : '';
          const thumbnail = asset.thumbnail;
          return (
            <article
              key={asset.id}
              className="min-w-0 rounded border border-border p-2"
              data-testid="configuration-image-card"
            >
              {thumbnail ? (
                <img
                  src={thumbnail}
                  alt=""
                  loading="lazy"
                  className="mb-1 aspect-square w-full rounded object-cover"
                />
              ) : (
                <div className="mb-1 grid aspect-square place-items-center rounded bg-surface-muted text-xs text-muted">
                  No thumbnail
                </div>
              )}
              <div className="truncate text-sm font-medium" title={asset.role}>
                {asset.role}
              </div>
              <div className="truncate text-xs text-muted">{asset.wargear || asset.unit}</div>
              <details className="text-[11px] text-muted">
                <summary>Metadata</summary>
                <div className="break-all">ID: {asset.id}</div>
                {asset.file && <div className="break-all">File: {asset.file}</div>}
              </details>
              {orphan && (
                <div role="status" className="mt-1 text-xs text-amber-700">
                  No matching role
                </div>
              )}
              {validRoles.length > 0 && (
                <>
                  <label className="mt-1 block text-xs">
                    <span>Assign to role</span>
                    <select
                      aria-label={`Assign ${asset.role || 'asset'} role`}
                      value={role}
                      onChange={(event) => {
                        const next = event.target.value;
                        selectRole((old) => ({ ...old, [asset.id]: next }));
                      }}
                    >
                      <option value="">Choose a role</option>
                      {validRoles.map((validRole) => (
                        <option key={validRole} value={validRole}>
                          {validRole}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="mt-1 w-full"
                    disabled={!role}
                    onClick={() => update(key, asset.id)}
                  >
                    {assigned === asset.id ? 'Assigned' : 'Assign role'}
                  </button>
                </>
              )}
              {role && assigned === asset.id && (
                <>
                  <label className="mt-1 block text-xs">
                    <span>Reason</span>
                    <input
                      aria-label={`Reason for ${asset.role}`}
                      value={fieldValue(props, `reason:${key}`, '')}
                      onChange={(event) => update(`reason:${key}`, event.target.value || null)}
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={`Reset ${asset.role} image`}
                    onClick={() => update(key, null)}
                  >
                    Reset
                  </button>
                </>
              )}
            </article>
          );
        })}
      </div>
      <Pagination page={page} pageCount={pageCount} onPage={setPage} />
    </section>
  );
}

function Pagination({
  page,
  pageCount,
  onPage
}: {
  page: number;
  pageCount: number;
  onPage: (page: number) => void;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-3 flex items-center justify-between gap-2 text-sm">
      <button type="button" disabled={page === 0} onClick={() => onPage(page - 1)}>
        Previous
      </button>
      <span>
        Page {page + 1} of {pageCount}
      </span>
      <button type="button" disabled={page + 1 >= pageCount} onClick={() => onPage(page + 1)}>
        Next
      </button>
    </nav>
  );
}

/** Editable unit layout/role sheet. Gameplay model identities and composition remain read-only. */
export default function Units(props: SheetProps) {
  const [query, setQuery] = useState(props.filter ?? '');
  const [status, setStatus] = useState<'all' | 'missing' | 'assigned' | 'multi'>('all');
  const [expanded, setExpanded] = useState<string | null>();
  const [page, setPage] = useState(0);
  const catalogue = props.catalogue ?? (generatedCatalogue as CatalogueUnit[]);
  const values = props.values ?? {};
  const rows = useMemo(() => getUnitRows(catalogue, values), [catalogue, values]);
  const filtered = rows.filter((row) => {
    const matchesQuery =
      !query.trim() ||
      `${row.name} ${row.faction} ${row.unit}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesStatus =
      status === 'all' || status === 'multi'
        ? status !== 'multi' || row.modelCount > 1
        : status === 'missing'
          ? row.unresolvedRoles.length > 0
          : row.unresolvedRoles.length === 0;
    return matchesQuery && matchesStatus;
  });
  const pageSize = 48;
  const visible = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const images = (unitAssetIndex as { assets?: Asset[] }).assets ?? [];
  if (props.sheet === 'images' || props.sheet === 'image')
    return <ImagesSheet props={props} assets={images} catalogue={catalogue} />;
  const update = (key: string, value: string | null) => props.set?.({ [key]: value });

  return (
    <section
      className="units-sheet"
      aria-labelledby="configuration-units-heading"
      data-testid="configuration-units"
    >
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="configuration-units-heading" className="text-xl font-semibold">
            Units
          </h2>
          <p className="text-sm text-muted">
            Presentation roles and portraits. Composition counts are catalogue data.
          </p>
        </div>
        <label className="flex min-w-48 flex-col gap-1 text-sm">
          <span>Search units</span>
          <input
            value={query}
            onChange={(event) => {
              setPage(0);
              setExpanded(undefined);
              setQuery(event.target.value);
            }}
            placeholder="Boyz, Breaka…"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span>Status</span>
          <select
            value={status}
            onChange={(event) => {
              setPage(0);
              setExpanded(undefined);
              setStatus(event.target.value as typeof status);
            }}
          >
            <option value="all">All units</option>
            <option value="multi">Multi-model</option>
            <option value="missing">Missing portraits</option>
            <option value="assigned">Assigned portraits</option>
          </select>
        </label>
      </div>
      <div className="units-table-wrap rounded-md border border-border">
        <table className="units-table w-full text-left text-sm">
          <thead>
            <tr>
              <th>Unit</th>
              <th>Max models</th>
              <th>Source composition</th>
              <th>Layout</th>
              <th>Heading / cover</th>
              <th>Roles</th>
              <th>Portrait status</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => {
              const layoutKey = `layout:${row.key}`;
              const rolesKey = `roles:${row.key}`;
              const layout = fieldValue(props, layoutKey, 'auto') as UnitRow['layout'];
              const selectedRoles = orderedRoles(
                fieldValue(props, rolesKey, row.roles.join('|')),
                row.roles
              );
              const toggleRole = (role: string) =>
                update(
                  rolesKey,
                  roleOrderValue(
                    selectedRoles.includes(role)
                      ? selectedRoles.filter((item) => item !== role)
                      : [...selectedRoles, role]
                  )
                );
              const moveRole = (role: string, direction: -1 | 1) => {
                const index = selectedRoles.indexOf(role);
                const next = index + direction;
                if (index < 0 || next < 0 || next >= selectedRoles.length) return;
                const reordered = [...selectedRoles];
                [reordered[index], reordered[next]] = [reordered[next], reordered[index]];
                update(rolesKey, roleOrderValue(reordered));
              };
              const isExpanded =
                expanded === undefined
                  ? !!query.trim() && filtered.length === 1
                  : expanded === row.key;
              return (
                <tr
                  key={row.key}
                  className={isExpanded ? 'is-expanded' : undefined}
                  data-testid={`unit-row-${row.unit}`}
                >
                  <th scope="row">
                    <span className="units-row-title">
                      <span>{row.name}</span>
                      <button
                        type="button"
                        className="units-edit-button"
                        aria-expanded={isExpanded}
                        aria-label={`${isExpanded ? 'Collapse' : 'Edit'} ${row.name}`}
                        onClick={() => setExpanded(isExpanded ? null : row.key)}
                      >
                        {isExpanded ? 'Done' : 'Edit'}
                      </button>
                    </span>
                    <div className="text-xs text-muted">{row.faction.replaceAll('-', ' ')}</div>
                  </th>
                  <td>{row.modelCount}</td>
                  <td className="text-xs text-muted">
                    {row.composition || 'Catalogue composition unavailable'}
                  </td>
                  {isExpanded && (
                    <>
                      <td className="unit-option">
                        <strong>Layout</strong>
                        <select
                          aria-label={`${row.name} layout`}
                          value={layout}
                          onChange={(event) => update(layoutKey, event.target.value)}
                        >
                          <option value="auto">Auto</option>
                          <option value="single">Single</option>
                          <option value="grouped">Grouped</option>
                        </select>
                        <button
                          type="button"
                          className="ml-1"
                          aria-label={`Reset ${row.name} layout`}
                          onClick={() => update(layoutKey, null)}
                        >
                          Reset
                        </button>
                        <label className="mt-1 flex flex-col gap-1 text-xs">
                          <span>Reason</span>
                          <input
                            aria-label={`${row.name} layout reason`}
                            value={fieldValue(props, `reason:${layoutKey}`, '')}
                            onChange={(event) =>
                              update(`reason:${layoutKey}`, event.target.value || null)
                            }
                          />
                        </label>
                      </td>
                      <td>
                        <div className="unit-option">
                          <strong>Heading</strong>
                          <select
                            aria-label={`${row.name} headings`}
                            value={fieldValue(props, `headings:${row.key}`, row.headings)}
                            onChange={(event) => update(`headings:${row.key}`, event.target.value)}
                          >
                            <option value="auto">Auto</option>
                            <option value="show">Show</option>
                            <option value="hide">Hide</option>
                          </select>

                          <button
                            type="button"
                            className="mt-1"
                            aria-label={`Reset ${row.name} heading`}
                            onClick={() => update(`headings:${row.key}`, null)}
                          >
                            Reset
                          </button>
                          <label className="mt-1 flex flex-col gap-1">
                            <span className="text-xs">Reason</span>
                            <input
                              aria-label={`${row.name} heading reason`}
                              value={fieldValue(props, `reason:headings:${row.key}`, '')}
                              onChange={(event) =>
                                update(`reason:headings:${row.key}`, event.target.value || null)
                              }
                            />
                          </label>
                        </div>
                        <div className="unit-option">
                          <strong>Cover image</strong>
                          <select
                            aria-label={`${row.name} cover`}
                            value={fieldValue(props, `cover:${row.key}`, '')}
                            onChange={(event) =>
                              update(`cover:${row.key}`, event.target.value || null)
                            }
                          >
                            <option value="">Automatic</option>
                            {images
                              .filter(
                                (asset) => asset.faction === row.faction && asset.unit === row.unit
                              )
                              .map((asset) => (
                                <option key={asset.id} value={asset.id}>
                                  {asset.role}
                                  {asset.wargear ? ` · ${asset.wargear}` : ''}
                                </option>
                              ))}
                          </select>

                          <button
                            type="button"
                            className="mt-1"
                            aria-label={`Reset ${row.name} cover`}
                            onClick={() => update(`cover:${row.key}`, null)}
                          >
                            Reset
                          </button>
                          <label className="mt-1 flex flex-col gap-1">
                            <span className="text-xs">Reason</span>
                            <input
                              aria-label={`${row.name} cover reason`}
                              value={fieldValue(props, `reason:cover:${row.key}`, '')}
                              onChange={(event) =>
                                update(`reason:cover:${row.key}`, event.target.value || null)
                              }
                            />
                          </label>
                        </div>
                      </td>
                      <td>
                        <strong>Roles</strong>
                        <div className="mt-1 space-y-1">
                          {[
                            ...selectedRoles,
                            ...row.roles.filter((role) => !selectedRoles.includes(role))
                          ].map((role) => {
                            const labelKey = `label:${row.faction}/${row.unit}/${role}`;
                            const label = fieldValue(props, labelKey, '');
                            return (
                              <label key={role} className="flex items-center gap-1 text-xs">
                                <input
                                  type="checkbox"
                                  aria-label={`Include ${row.name} ${role}`}
                                  disabled={
                                    selectedRoles.length === 1 && selectedRoles.includes(role)
                                  }
                                  checked={selectedRoles.includes(role)}
                                  onChange={() => toggleRole(role)}
                                />
                                <span className="w-20 truncate">{role}</span>
                                <button
                                  type="button"
                                  aria-label={`Move ${row.name} ${role} up`}
                                  disabled={
                                    !selectedRoles.includes(role) ||
                                    selectedRoles.indexOf(role) === 0
                                  }
                                  onClick={() => moveRole(role, -1)}
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Move ${row.name} ${role} down`}
                                  disabled={
                                    !selectedRoles.includes(role) ||
                                    selectedRoles.indexOf(role) === selectedRoles.length - 1
                                  }
                                  onClick={() => moveRole(role, 1)}
                                >
                                  ↓
                                </button>
                                <input
                                  aria-label={`${row.name} ${role} label`}
                                  placeholder="Display label"
                                  maxLength={160}
                                  value={label}
                                  onChange={(event) => update(labelKey, event.target.value || null)}
                                />
                                <span aria-label={`${label.length} of 160 characters`}>
                                  {label.length}/160
                                </span>
                                {label && (
                                  <button
                                    type="button"
                                    aria-label={`Reset ${row.name} ${role} label`}
                                    onClick={() => update(labelKey, null)}
                                  >
                                    Reset
                                  </button>
                                )}
                              </label>
                            );
                          })}
                        </div>
                      </td>
                      <td>
                        <strong>Portraits</strong>
                        <div className="grid gap-2">
                          {row.roles.map((role) => {
                            const key = `image:${row.faction}/${row.unit}/${role}`;
                            const assigned = fieldValue(
                              props,
                              key,
                              row.images.find(([name]) => name === role)?.[1] ?? ''
                            );
                            const unitForRole = {
                              faction: row.faction,
                              unit: row.unit,
                              name: row.name,
                              roles: [],
                              compositionCount: row.modelCount
                            };
                            const fallbackId = curatedAsset(unitForRole, role);
                            const options = images.filter(
                              (asset) => asset.faction === row.faction && asset.unit === row.unit
                            );
                            if (fallbackId && !options.some((asset) => asset.id === fallbackId)) {
                              options.push({
                                id: fallbackId,
                                faction: row.faction,
                                unit: row.unit,
                                role,
                                wargear: null
                              });
                            }
                            const selected = options.find(
                              (asset) => asset.id === assigned
                            ) as unknown as Asset | undefined;
                            return (
                              <label
                                key={role}
                                className="flex items-center gap-1 rounded border border-border p-1"
                              >
                                {selected?.thumbnail && (
                                  <img
                                    src={selected.thumbnail}
                                    alt=""
                                    className="size-8 rounded object-cover"
                                  />
                                )}
                                <span className="sr-only">{role} portrait</span>
                                <select
                                  aria-label={`${row.name} ${role} portrait`}
                                  value={assigned}
                                  onChange={(event) => update(key, event.target.value || null)}
                                >
                                  <option value="">Review: none</option>
                                  {options.map((asset) => (
                                    <option key={asset.id} value={asset.id}>
                                      {[asset.role || 'Unlabelled', asset.wargear]
                                        .filter(Boolean)
                                        .join(' · ')}
                                    </option>
                                  ))}
                                </select>
                                {assigned && (
                                  <button
                                    type="button"
                                    aria-label={`Reset ${row.name} ${role} portrait`}
                                    onClick={() => update(key, null)}
                                  >
                                    Reset
                                  </button>
                                )}
                              </label>
                            );
                          })}
                        </div>
                        {row.unresolvedRoles.length > 0 && (
                          <div role="status" className="text-amber-700">
                            <span>Review: {row.unresolvedRoles.join(', ')}</span>
                            {row.unresolvedRoles.map((role) => (
                              <label key={role} className="mt-1 block text-xs">
                                <span>Reason for {role}</span>
                                <input
                                  aria-label={`Reason for ${row.name} ${role}`}
                                  value={fieldValue(
                                    props,
                                    `reason:image:${row.faction}/${row.unit}/${role}`,
                                    ''
                                  )}
                                  onChange={(event) =>
                                    update(
                                      `reason:image:${row.faction}/${row.unit}/${role}`,
                                      event.target.value || null
                                    )
                                  }
                                />
                              </label>
                            ))}
                          </div>
                        )}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination
        page={page}
        pageCount={pageCount}
        onPage={(next) => {
          setExpanded(undefined);
          setPage(next);
        }}
      />
    </section>
  );
}

export { imageKey };
