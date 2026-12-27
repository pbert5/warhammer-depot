import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Boxes, Copy, Download, Pencil, Plus, Swords, Trash2 } from 'lucide-react';
import AppLayout from '@/components/layout';
import { puppyConfirmation } from '@/configuration/puppy-copy';
import { CollectionPointEstimate } from '@/components/shared/collection-point-estimate';
import ImportButton from '@/components/shared/import-button';
import { Alert, Button, Card, Loader, Search, Sheet } from '@/components/ui';
import { Link, useNavigate } from '@/lib/navigation';
import { downloadFile } from '@/utils/file';
import { AosPortrait, aosPhotoFor } from './aos-art';
import {
  buildStates,
  newId,
  validateArmy,
  validateCollection,
  type AosCollection,
  type Army
} from './army-model';
import { date, edition, normalize } from './catalogue';
import { collectionTotal, copyCollection, stateLabel } from './collection-model';
import { estimateAosCollectionPoints } from './collection-points';
import { CollectionStock } from './collection-stock';
import { ArmyEditor, FactionOptions } from './editors';
import { detail, home } from './library';
import { requestArmy, requestCollection } from './request';

export const collectionHome = home + '/collections';
const collectionPath = (id: string) => collectionHome + '/' + encodeURIComponent(id);
const states = buildStates.map((value) => ({ value, label: stateLabel[value] }));

function AosCollectionPoints({ collection }: { collection: AosCollection }) {
  const load = useCallback(
    async (state: string) =>
      estimateAosCollectionPoints(
        collection,
        state,
        (unit) => home + '/reference?' + new URLSearchParams({ faction: collection.faction, unit })
      ),
    [collection]
  );
  return (
    <CollectionPointEstimate
      load={load}
      states={states}
      description={`Uses ${edition} battle profiles (${date}) to price complete units. Check composition and paid options when building an army.`}
      className="justify-self-start"
    />
  );
}

function CollectionEditor({
  initial,
  busy,
  save
}: {
  initial?: AosCollection;
  busy: boolean;
  save: (next: AosCollection) => void;
}) {
  const [faction, setFaction] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save({
      gameSystem: 'age-of-sigmar',
      kind: 'collection',
      version: 1,
      id: initial?.id ?? newId(),
      revision: initial?.revision ?? 0,
      name: String(form.get('name')).trim(),
      faction:
        initial?.faction ?? (faction === 'custom' ? String(form.get('custom')).trim() : faction),
      notes: String(form.get('notes')).trim(),
      items: initial?.items ?? []
    });
  };
  return (
    <form onSubmit={submit} className="grid min-w-0 gap-4 text-sm">
      <label className="grid gap-1">
        Collection name
        <input
          className="input-base min-w-0"
          name="name"
          required
          maxLength={120}
          defaultValue={initial?.name}
        />
      </label>
      {initial ? (
        <p className="text-muted">{initial.faction}</p>
      ) : (
        <>
          <label className="grid min-w-0 gap-1">
            Faction
            <select
              required
              className="input-base w-full min-w-0"
              value={faction}
              onChange={(e) => setFaction(e.target.value)}
            >
              <FactionOptions />
            </select>
          </label>
          {faction === 'custom' && (
            <label className="grid gap-1">
              Custom faction
              <input name="custom" required className="input-base min-w-0" maxLength={120} />
            </label>
          )}
        </>
      )}
      <label className="grid gap-1">
        Collection notes
        <textarea
          name="notes"
          maxLength={4000}
          className="input-base h-24 min-w-0 py-2"
          defaultValue={initial?.notes}
        />
      </label>
      <Button type="submit" disabled={busy}>
        {initial ? 'Save collection' : 'Create collection'}
      </Button>
    </form>
  );
}

function CollectionList({ collections }: { collections: AosCollection[] }) {
  const [query, setQuery] = useState('');
  const search = normalize(query);
  const results = collections.filter((entry) =>
    [entry.name, entry.faction, ...entry.items.map((item) => item.name)].some((name) =>
      normalize(name).includes(search)
    )
  );
  if (!collections.length)
    return (
      <Card className="grid justify-items-center gap-2 py-8 text-center">
        <Boxes className="text-accent" size={32} aria-hidden="true" />
        <h2 className="font-bold">Track your miniatures</h2>
        <p className="max-w-sm text-sm text-muted">
          Create a collection for a faction, record build progress and see which units you can
          field.
        </p>
      </Card>
    );
  return (
    <>
      {collections.length > 1 && (
        <Search
          label="Search collections"
          placeholder="Find a collection, faction or unit"
          value={query}
          onChange={setQuery}
          clearable
        />
      )}
      {!results.length && <p className="text-sm text-muted">No collections match that search.</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {results.map((entry) => {
          const total = collectionTotal(entry);
          const asset = aosPhotoFor('faction', entry.faction);
          return (
            <Card interactive key={entry.id} className="flex min-w-0 items-center gap-3">
              {asset ? (
                <AosPortrait asset={asset} name={entry.faction} className="size-16" />
              ) : (
                <Boxes aria-hidden="true" className="shrink-0 text-accent" />
              )}
              <Link
                className="focus-ring-primary flex min-w-0 flex-1 items-center gap-2"
                to={collectionPath(entry.id)}
              >
                <div className="grid min-w-0 flex-1 gap-1">
                  <span className="type-label">{entry.faction}</span>
                  <h2 className="font-bold text-foreground">{entry.name}</h2>
                  <p className="text-xs text-muted">
                    {total} {total === 1 ? 'model' : 'models'}
                  </p>
                </div>
                <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-accent" />
              </Link>
            </Card>
          );
        })}
      </div>
    </>
  );
}

type Panel =
  | {
      title:
        'New collection' | 'Edit collection' | 'Delete collection' | 'Create army from collection';
    }
  | { title: 'Duplicate collection' | 'Import collection'; copy: AosCollection };

export function Collections({
  profileId,
  collectionId
}: {
  profileId: string;
  collectionId?: string;
}) {
  const navigate = useNavigate();
  const [rows, setRows] = useState<AosCollection[]>();
  const [panel, setPanel] = useState<Panel>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const active = useRef(false);
  const collection = collectionId ? rows?.[0] : undefined;
  useEffect(() => {
    active.current = true;
    const controller = new AbortController();
    const { signal } = controller;
    const load = collectionId
      ? requestCollection<AosCollection>(profileId, collectionId, { signal }).then((one) => [one])
      : requestCollection<AosCollection[]>(profileId, undefined, { signal });
    load
      .then((items) => {
        if (!signal.aborted) setRows(items);
      })
      .catch((cause) => {
        if (!signal.aborted) setError(cause.message);
      });
    return () => {
      active.current = false;
      controller.abort();
    };
  }, [profileId, collectionId]);

  const show = (next?: Panel) => {
    setError('');
    setPanel(next);
  };
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
      return true;
    } catch (cause) {
      if (active.current)
        setError(cause instanceof Error ? cause.message : 'Could not reach Depot. Try again.');
      return false;
    } finally {
      if (active.current) setBusy(false);
    }
  };
  const save = (next: AosCollection) =>
    run(async () => {
      const edit = next.id === collectionId;
      const saved = await requestCollection<AosCollection>(
        profileId,
        edit ? collectionId : undefined,
        {
          method: edit ? 'PUT' : 'POST',
          body: JSON.stringify(validateCollection(next))
        }
      );
      if (!active.current) return;
      show();
      if (edit) setRows([saved]);
      else navigate(collectionPath(saved.id));
    });
  const remove = (target: AosCollection) =>
    run(async () => {
      await requestCollection(profileId, target.id, {
        method: 'DELETE',
        headers: { 'If-Match': String(target.revision) }
      });
      if (active.current) navigate(collectionHome, { replace: true });
    });
  const startArmy = (army: Army) =>
    run(async () => {
      const saved = await requestArmy<Army>(profileId, undefined, {
        method: 'POST',
        body: JSON.stringify(validateArmy(army))
      });
      if (active.current) navigate(detail(saved.id));
    });
  const preview = ([file]: File[]) =>
    run(async () => {
      if (file.size > 10000000)
        throw new Error('Choose a single collection JSON file under 10 MB.');
      const raw = await file.text();
      let data: unknown;
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error('Choose a valid JSON file containing one Age of Sigmar collection.');
      }
      if (active.current)
        show({ title: 'Import collection', copy: copyCollection(validateCollection(data)) });
    });
  const warning = error && (
    <Alert title="Collection management" role="alert" variant="error">
      <p className="text-sm">{error}</p>
      <Button className="mt-2" size="sm" variant="secondary" onClick={() => location.reload()}>
        Reload
      </Button>
    </Alert>
  );
  const title = collection?.name ?? (collectionId ? 'Collection' : 'Collections');
  return (
    <AppLayout
      title={title + ' · Age of Sigmar'}
      heading={{ title, subtitle: collection?.faction ?? 'Age of Sigmar' }}
      back={collectionId ? { to: collectionHome, label: 'Collections' } : undefined}
      toolbar={
        !collectionId && rows ? (
          <Button disabled={busy} onClick={() => show({ title: 'New collection' })}>
            <Plus size={16} aria-hidden="true" />
            New collection
          </Button>
        ) : undefined
      }
      actions={
        collection
          ? [
              {
                icon: <Pencil size={16} />,
                ariaLabel: 'Edit collection',
                onClick: () => show({ title: 'Edit collection' })
              }
            ]
          : undefined
      }
    >
      <div className="grid min-w-0 gap-4 [overflow-wrap:anywhere]">
        {!panel && warning}
        {!rows && !error && <Loader className="mx-auto my-8" />}
        {rows && !collectionId && (
          <>
            <CollectionList collections={rows} />
            <div className="flex flex-wrap items-center gap-3">
              <ImportButton
                disabled={busy}
                label="Import collection"
                accept="application/json,.json"
                onFilesSelected={preview}
              />
              <p className="text-xs text-muted">
                Preview a Depot collection JSON file and save a separate copy.
              </p>
            </div>
          </>
        )}
        {collection && (
          <>
            {collection.notes && (
              <p className="text-sm whitespace-pre-wrap text-body">{collection.notes}</p>
            )}
            <AosCollectionPoints key={collection.id} collection={collection} />
            <CollectionStock
              collection={collection}
              busy={busy}
              error={error}
              clearError={() => setError('')}
              onSave={save}
            />
            <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-4">
              <Button
                variant="secondary"
                onClick={() => show({ title: 'Create army from collection' })}
              >
                <Swords size={16} />
                Create army from collection
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  downloadFile(collection.name + '.json', JSON.stringify(collection, null, 2))
                }
              >
                <Download size={16} />
                Export collection
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  show({
                    title: 'Duplicate collection',
                    copy: {
                      ...copyCollection(collection),
                      name: collection.name.slice(0, 113) + ' (copy)'
                    }
                  })
                }
              >
                <Copy size={16} />
                Duplicate collection
              </Button>
              <Button variant="error" onClick={() => show({ title: 'Delete collection' })}>
                <Trash2 size={16} />
                Delete collection
              </Button>
            </div>
          </>
        )}
      </div>
      {panel && (
        <Sheet
          open
          title={panel.title}
          onClose={() => {
            if (!busy) show();
          }}
        >
          <div className="grid min-w-0 gap-3 text-sm [overflow-wrap:anywhere]">
            {(panel.title === 'New collection' || panel.title === 'Edit collection') && (
              <CollectionEditor initial={collection} busy={busy} save={save} />
            )}
            {collection && panel.title === 'Create army from collection' && (
              <>
                <p className="text-muted">
                  Add units from your owned models after creating the army. The collection stays
                  unchanged.
                </p>
                <ArmyEditor
                  faction={collection.faction}
                  collections={[collection]}
                  collectionId={collection.id}
                  busy={busy}
                  onSave={startArmy}
                />
              </>
            )}
            {'copy' in panel && (
              <>
                <p>
                  <strong>{panel.copy.name}</strong> · {panel.copy.faction} ·{' '}
                  {collectionTotal(panel.copy)} models
                </p>
                <p className="text-muted">This saves a separate copy with its own inventory.</p>
                <Button disabled={busy} onClick={() => void save(panel.copy)}>
                  {panel.title === 'Import collection' ? 'Import as new collection' : 'Save copy'}
                </Button>
              </>
            )}
            {collection && panel.title === 'Delete collection' && (
              <>
                <p data-puppy-original="">
                  {puppyConfirmation('Permanently delete')}{' '}
                  <strong>{collection.name}</strong> and all its model records?
                  Linked armies will keep their units.
                </p>
                <Button variant="error" disabled={busy} onClick={() => void remove(collection)}>
                  Delete collection
                </Button>
              </>
            )}
            <Button variant="ghost" disabled={busy} onClick={() => show()}>
              Cancel
            </Button>
            {warning}
          </div>
        </Sheet>
      )}
    </AppLayout>
  );
}
