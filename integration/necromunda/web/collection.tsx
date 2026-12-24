import { goliathFighters } from './goliath-fighters';
import { goliathGear } from './goliath-art';
import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import AppLayout from '@/components/layout';
import { Alert, Button, Card, Loader, SectionHeader, Sheet, Tag } from '@/components/ui';
import { Picture } from './photos';
import catalogue from './catalogue.json';
import type { CollectionItem, NecromundaCollection } from './model';
import { newId } from './model';

const states = ['Unbuilt', 'Built', 'Primed', 'Painted'] as const;
const kinds = ['Fighter', 'Vehicle', 'Equipment'] as const;
const houses = [...catalogue.houses, 'Hired Guns', 'Custom'];

type State = (typeof states)[number];
type Kind = (typeof kinds)[number];
type Draft = Omit<CollectionItem, 'id'>;

const blank: Draft = {
  kind: 'Fighter',
  house: catalogue.houses[0] ?? 'Custom',
  name: '',
  quantity: 1,
  state: 'Unbuilt',
  notes: ''
};

const message = (error: unknown) =>
  error instanceof Error ? error.message : 'Unable to reach Depot. Check your connection.';

async function request<T>(profileId: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch('/api/necromunda/collection', {
    ...options,
    cache: 'no-store',
    headers: {
      'content-type': 'application/json',
      'x-depot-profile-id': profileId,
      ...options.headers
    }
  });
  if (response.status === 412)
    throw new Error('This collection changed in another window. Reload before editing.');
  if (!response.ok)
    throw new Error(
      (await response.json().catch(() => null))?.error ||
        'Depot could not complete the request. Please try again.'
    );
  return response.json();
}

function totalModels(items: CollectionItem[]) {
  return items.reduce((sum, item) => sum + Math.max(0, item.quantity), 0);
}

function Progress({ items }: { items: CollectionItem[] }) {
  const total = totalModels(items);
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {states.map((state) => {
        const count = items
          .filter((item) => item.state === state)
          .reduce((sum, item) => sum + item.quantity, 0);
        return (
          <Card key={state} padding="sm" className="flex flex-col gap-1">
            <span className="type-label">{state}</span>
            <strong className="text-xl font-semibold text-foreground">{count}</strong>
            <span className="text-xs text-muted">
              {total ? Math.round((count / total) * 100) : 0}%
            </span>
          </Card>
        );
      })}
    </div>
  );
}

function EditForm({
  value,
  editing,
  busy,
  onChange,
  onCancel,
  onSubmit,
  error
}: {
  value: Draft;
  editing: boolean;
  busy: boolean;
  onChange: (value: Draft) => void;
  onCancel: () => void;
  onSubmit: () => void;
  error: string;
}) {
  const customHouse = !houses.includes(value.house);
  const suggestions =
    value.kind === 'Fighter'
      ? catalogue.fighters
          .filter((fighter) =>
            value.house === 'Hired Guns'
              ? fighter.hired
              : fighter.house === value.house || fighter.hired
          )
          .map((fighter) => fighter.name)
      : value.kind === 'Vehicle'
        ? catalogue.vehicles.map((vehicle) => vehicle.name)
        : catalogue.equipment.map((item) => item.name);
  if (value.house === 'House Goliath') {
    if(value.kind === 'Fighter') suggestions.push(...goliathFighters.map(f=>f.name));
    if(value.kind === 'Equipment') suggestions.push(...goliathGear);
  }
  const set = <K extends keyof Draft>(key: K, next: Draft[K]) =>
    onChange({ ...value, [key]: next });
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-foreground">Model name</span>
        <input
          aria-label="Model name"
          name="collection-name"
          className="input-base"
          required
          maxLength={100}
          value={value.name}
          onChange={(event) => set('name', event.target.value)}
          placeholder="e.g. Road Captain"
          list="necromunda-collection-models"
        />
        <datalist id="necromunda-collection-models">
          {[...new Set(suggestions)].map((suggestion) => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-foreground">Type</span>
          <select
            aria-label="Collection type"
            name="collection-kind"
            className="input-base"
            value={value.kind}
            onChange={(event) => set('kind', event.target.value as Kind)}
          >
            {kinds.map((kind) => (
              <option key={kind}>{kind}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-foreground">Quantity</span>
          <input
            aria-label="Quantity"
            name="collection-quantity"
            className="input-base"
            type="number"
            min={1}
            max={999}
            required
            value={value.quantity || ''}
            onChange={(event) => set('quantity', Number(event.target.value))}
          />
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-foreground">House or faction</span>
        <select
          aria-label="House or faction"
          name="collection-house"
          className="input-base"
          value={customHouse ? 'Custom' : value.house}
          onChange={(event) =>
            set('house', event.target.value === 'Custom' ? '' : event.target.value)
          }
        >
          {houses.map((house) => (
            <option key={house}>{house}</option>
          ))}
        </select>
      </label>
      {customHouse && (
        <input
          aria-label="Custom house or faction"
          name="collection-custom-house"
          className="input-base"
          required
          maxLength={100}
          value={value.house}
          onChange={(event) => set('house', event.target.value)}
          placeholder="Custom house or faction"
        />
      )}
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-foreground">Build state</span>
        <select
          aria-label="Build state"
          name="collection-state"
          className="input-base"
          value={value.state}
          onChange={(event) => set('state', event.target.value as State)}
        >
          {states.map((state) => (
            <option key={state}>{state}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-foreground">Notes</span>
        <textarea
          aria-label="Notes"
          name="collection-notes"
          className="input-base min-h-24 resize-y"
          maxLength={4000}
          value={value.notes}
          onChange={(event) => set('notes', event.target.value)}
          placeholder="Paint scheme, storage location, or anything else to remember"
        />
      </label>
      <div className="flex flex-wrap justify-end gap-2 border-t border-border-subtle pt-4">
        {error && <p role="alert" className="mr-auto self-center text-sm text-danger-fg">{error}</p>}
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy || !value.name.trim() || !value.house.trim()}>
          {editing ? 'Save changes' : 'Add to collection'}
        </Button>
      </div>
    </form>
  );
}

export default function Collection({ profileId }: { profileId: string }) {
  const [collection, setCollection] = useState<NecromundaCollection>();
  const [panel, setPanel] = useState<CollectionItem | 'new'>();
  const [draft, setDraft] = useState<Draft>(blank);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<Kind | ''>('');
  const [house, setHouse] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setCollection(undefined);
    request<NecromundaCollection>(profileId)
      .then((next) => active && setCollection(next))
      .catch((cause) => active && setError(message(cause)));
    return () => {
      active = false;
    };
  }, [profileId]);

  const items = collection?.items ?? [];
  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return items.filter(
      (item) =>
        (!term || `${item.name} ${item.house} ${item.notes}`.toLowerCase().includes(term)) &&
        (!kind || item.kind === kind) &&
        (!house || item.house === house)
    );
  }, [items, query, kind, house]);
  const availableHouses = useMemo(
    () => [...new Set(items.map((item) => item.house))].sort(),
    [items]
  );

  const openNew = () => {
    setError('');
    setDraft(blank);
    setPanel('new');
  };
  const openEdit = (item: CollectionItem) => {
    setError('');
    const { id: _id, ...rest } = item;
    setDraft(rest);
    setPanel(item);
  };
  const save = async () => {
    if (busy || !collection || !panel || !draft.name.trim() || !draft.house.trim()) return;
    setBusy(true);
    setError('');
    const nextItem: CollectionItem = { ...draft, id: panel === 'new' ? newId() : panel.id };
    const nextItems =
      panel === 'new'
        ? [...collection.items, nextItem]
        : collection.items.map((item) => (item.id === panel.id ? nextItem : item));
    try {
      const next = await request<NecromundaCollection>(profileId, {
        method: 'PUT',
        body: JSON.stringify({ ...collection, items: nextItems })
      });
      setCollection(next);
      if (house && !next.items.some((item) => item.house === house)) setHouse('');
      setPanel(undefined);
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  };
  const remove = async (item: CollectionItem) => {
    if (busy || !collection || !window.confirm(`Remove ${item.name} from your collection?`)) return;
    setBusy(true);
    setError('');
    try {
      const next = await request<NecromundaCollection>(profileId, {
        method: 'PUT',
        body: JSON.stringify({
          ...collection,
          items: collection.items.filter((entry) => entry.id !== item.id)
        })
      });
      setCollection(next);
      if (house && !next.items.some((item) => item.house === house)) setHouse('');
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppLayout
      title="Necromunda collection"
      heading={{ title: 'Collection', subtitle: 'Necromunda' }}
    >
      <div className="flex flex-col gap-6" data-testid="necromunda-collection">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="mt-1 max-w-xl text-sm text-muted">
              Track fighters, vehicles and equipment independently of gang rosters.
            </p>
          </div>
          <Button onClick={openNew} disabled={!collection || busy}>
            <Plus size={16} aria-hidden="true" /> Add model
          </Button>
        </div>
        {error && !panel && (
          <Alert variant="error" title="Collection unavailable">
            {error}
          </Alert>
        )}
        {collection ? (
          <>
            <Progress items={items} />
            <SectionHeader
              title="Inventory"
              count={`${totalModels(items)} owned · ${items.length} entries`}
            />
            <div className="flex flex-col gap-3">
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                <label className="relative block">
                  <Search
                    size={16}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    aria-label="Search collection"
                    name="collection-search"
                    className="input-base pl-9"
                    placeholder="Search models, houses, notes…"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </label>
                <select
                  aria-label="Filter collection type"
                  name="collection-kind-filter"
                  className="input-base"
                  value={kind}
                  onChange={(event) => setKind(event.target.value as Kind | '')}
                >
                  <option value="">All types</option>
                  {kinds.map((entry) => (
                    <option key={entry}>{entry}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter collection house"
                  name="collection-house-filter"
                  className="input-base"
                  value={house}
                  onChange={(event) => setHouse(event.target.value)}
                >
                  <option value="">All houses</option>
                  {availableHouses.map((entry) => (
                    <option key={entry}>{entry}</option>
                  ))}
                </select>
              </div>
              {visible.length === 0 ? (
                <Card className="flex flex-col items-center gap-3 py-12 text-center">
                  <p className="font-medium text-foreground">
                    {items.length ? 'No models match those filters' : 'Your collection is empty'}
                  </p>
                  <p className="max-w-md text-sm text-muted">
                    {items.length
                      ? 'Try a different search or clear the filters.'
                      : 'Add your first Necromunda model to start tracking its build and paint progress.'}
                  </p>
                  {!items.length && (
                    <Button onClick={openNew} disabled={!collection || busy}>
                      <Plus size={16} aria-hidden="true" /> Add your first model
                    </Button>
                  )}
                </Card>
              ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                  {visible.map((item) => (
                    <Card
                      key={item.id}
                      padding="sm"
                      data-testid="collection-item"
                      className="flex gap-3"
                    >
                      <Picture
                        name={item.name}
                        house={item.kind === 'Fighter' ? item.house : undefined}
                        size="portrait"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="break-words font-semibold text-foreground">
                              {item.name}
                            </h3>
                            <p className="break-words text-sm text-muted">
                              {item.house} · {item.kind}
                              {item.quantity > 1 ? ` · ×${item.quantity}` : ''}
                            </p>
                          </div>
                          <Tag>{item.state}</Tag>
                        </div>
                        {item.notes && (
                          <p className="mt-2 break-words line-clamp-2 text-sm text-muted">
                            {item.notes}
                          </p>
                        )}
                        <div className="mt-3 flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() => openEdit(item)}
                          >
                            <Pencil size={14} aria-hidden="true" /> Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() => remove(item)}
                          >
                            <Trash2 size={14} aria-hidden="true" /> Remove
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : !error ? (
          <Loader />
        ) : null}
        <Sheet
          open={panel !== undefined}
          onClose={() => !busy && setPanel(undefined)}
          title={panel === 'new' ? 'Add model' : 'Edit model'}
          subtitle={<Tag>Necromunda collection</Tag>}
          data-testid="collection-editor"
        >
          <EditForm
            value={draft}
            editing={panel !== 'new'}
            busy={busy}
            error={error}
            onChange={setDraft}
            onCancel={() => !busy && setPanel(undefined)}
            onSubmit={save}
          />
        </Sheet>
      </div>
    </AppLayout>
  );
}
