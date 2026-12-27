import { useEffect, useMemo, useRef, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button, Card, Sheet } from '@/components/ui';
import { factions, normalize, type Profile } from './catalogue';
import { newId, type AosCollection, type CollectionItem, buildStates } from './army-model';
import { collectionTotal, mergeItems, stateLabel } from './collection-model';
import { AosPortrait, aosPhotoFor } from './aos-art';
import { FilterChoices } from '@/configuration/FilterChoices';

type Props = {
  collection: AosCollection;
  busy: boolean;
  onSave: (next: AosCollection) => Promise<boolean>;
  error: string;
  clearError: () => void;
};

type Draft = {
  name: string;
  quantity: string;
  state: CollectionItem['state'];
  loadout: string;
  notes: string;
};

const emptyDraft = (): Draft => ({
  name: '',
  quantity: '1',
  state: 'sprue',
  loadout: '',
  notes: ''
});

export function CollectionStock({ collection, busy, onSave, error, clearError }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Set<CollectionItem['state']>>(new Set());
  const [panel, setPanel] = useState<'add' | 'edit' | 'remove' | undefined>();
  const [selected, setSelected] = useState<CollectionItem>();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [custom, setCustom] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [profileSearch, setProfileSearch] = useState('');
  const [localError, setLocalError] = useState('');

  const nextField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (panel) nextField.current?.focus();
  }, [panel, pickerOpen, custom]);

  const total = collectionTotal(collection);
  const totals = useMemo(
    () =>
      buildStates.map((state) => ({
        state,
        quantity: collection.items
          .filter((i) => i.state === state)
          .reduce((sum, i) => sum + i.quantity, 0)
      })),
    [collection.items]
  );
  const profiles = factions.find((entry) => entry.name === collection.faction)?.units ?? [];
  const filteredProfiles = profiles.filter((profile) =>
    normalize(`${profile.name} ${profile.keywords}`).includes(normalize(profileSearch))
  );
  const normalized = query.trim().toLocaleLowerCase();
  const visible = collection.items.filter((item) => {
    const matchesText =
      !normalized ||
      `${item.name} ${item.loadout} ${item.notes}`.toLocaleLowerCase().includes(normalized);
    return matchesText && (filter.size === 0 || filter.has(item.state));
  });

  const openAdd = () => {
    setSelected(undefined);
    setDraft(emptyDraft());
    setCustom(false);
    setPickerOpen(true);
    setProfileSearch('');
    setLocalError('');
    setPanel('add');
  };
  const openEdit = (item: CollectionItem) => {
    setProfileSearch('');
    setSelected(item);
    setDraft({
      name: item.name,
      quantity: String(item.quantity),
      state: item.state,
      loadout: item.loadout,
      notes: item.notes
    });
    setLocalError('');
    setCustom(!profiles.some((profile) => profile.name === item.name));
    setPickerOpen(false);
    setPanel('edit');
  };
  const close = () => {
    if (!busy) {
      clearError();
      setPanel(undefined);
    }
  };
  const chooseProfile = (profile: Profile | null) => {
    setLocalError('');
    setCustom(!profile);
    setPickerOpen(false);
    setDraft((current) => ({
      ...current,
      name: profile?.name ?? (selected ? current.name : ''),
      quantity: selected ? current.quantity : String(profile?.size ?? current.quantity)
    }));
  };
  const saveItem = async () => {
    clearError();
    const n = Number(draft.quantity);
    if (!draft.name.trim() || !Number.isSafeInteger(n) || n < 1 || n > 99999) {
      setLocalError('Enter a model name and a whole quantity from 1 to 99,999.');
      return;
    }
    if (draft.name.length > 120 || draft.loadout.length > 500 || draft.notes.length > 4000) {
      setLocalError('One or more fields are too long.');
      return;
    }
    if (selected && n > selected.quantity) {
      setLocalError(
        `This group contains ${selected.quantity} models. Use Add models for a larger quantity.`
      );
      return;
    }
    const nextItem: CollectionItem = {
      id: selected?.id ?? newId(),
      name: draft.name.trim(),
      quantity: n,
      state: draft.state,
      loadout: draft.loadout.trim(),
      notes: draft.notes.trim()
    };
    let items: CollectionItem[];
    if (!selected) items = [...collection.items, nextItem];
    else if (n < selected.quantity) {
      // Editing a partial quantity creates a new group and leaves the remainder intact.
      items = collection.items.flatMap((item) =>
        item.id === selected.id
          ? [nextItem, { ...item, quantity: item.quantity - n, id: newId() }]
          : [item]
      );
    } else items = collection.items.map((item) => (item.id === selected.id ? nextItem : item));
    setLocalError('');
    if (await onSave({ ...collection, items: mergeItems(items) })) setPanel(undefined);
  };
  const removeItem = async () => {
    if (!selected) return;
    clearError();
    const n = Number(draft.quantity);
    if (!Number.isSafeInteger(n) || n < 1 || n > selected.quantity) {
      setLocalError(`Enter a quantity from 1 to ${selected.quantity}.`);
      return;
    }
    const items = collection.items.flatMap((item) =>
      item.id !== selected.id
        ? [item]
        : item.quantity === n
          ? []
          : [{ ...item, quantity: item.quantity - n }]
    );
    setLocalError('');
    if (await onSave({ ...collection, items })) setPanel(undefined);
  };
  const formError = error || localError;
  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Physical collection</h2>
          <p className="text-sm text-muted">
            {total} {total === 1 ? 'model' : 'models'} tracked · {collection.faction}
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus size={16} aria-hidden="true" /> Add models
        </Button>
      </div>
      <Card padding="sm" className="grid gap-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {totals.map(({ state, quantity: count }) => (
            <button
              key={state}
              type="button"
              className="focus-ring-primary rounded-sm border border-transparent bg-surface-muted p-2 text-left aria-pressed:border-border-accent aria-pressed:bg-surface-accent"
              onClick={() =>
                setFilter((current) => {
                  const next = new Set(current);
                  if (next.has(state)) next.delete(state);
                  else next.add(state);
                  return next;
                })
              }
              aria-pressed={filter.has(state)}
            >
              <span className="block text-xs text-muted">{stateLabel[state]}</span>
              <strong className="text-xl">{count}</strong>
            </button>
          ))}
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-surface-soft"
          aria-label={`${total} models by build state`}
        >
          <div className="flex h-full">
            {totals.map(({ state, quantity: count }) => (
              <span
                key={state}
                className="h-full bg-accent-500 first:bg-stone-500 [&:nth-child(3)]:bg-amber-500 [&:nth-child(4)]:bg-emerald-500"
                style={{ width: `${total ? (count / total) * 100 : 0}%` }}
              />
            ))}
          </div>
        </div>
      </Card>
      <div className="grid gap-2 sm:grid-cols-[1fr_12rem]">
        <label className="relative">
          <span className="sr-only">Search models</span>
          <Search
            size={16}
            className="pointer-events-none absolute top-3 left-3 text-muted"
            aria-hidden="true"
          />
          <input
            aria-label="Search models"
            className="input-base w-full pl-9"
            placeholder="Search models, loadouts or notes"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <FilterChoices
          label="Build state"
          options={buildStates.map((state) => ({ value: state, label: stateLabel[state] }))}
          selected={[...filter]}
          onChange={(next) => setFilter(new Set(next))}
        />
      </div>
      {visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          {total
            ? 'No models match those filters.'
            : 'Your physical collection is empty. Add models to start tracking it.'}
        </p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {visible.map((item) => (
            <Card key={item.id} padding="sm" className="flex min-w-0 gap-3">
              <AosPortrait
                asset={aosPhotoFor('unit', collection.faction, item.name)}
                name={item.name}
                className="size-16"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold break-words">{item.name}</h3>
                    <p className="text-sm text-muted">
                      {item.quantity} · {stateLabel[item.state]}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Edit ${item.name}`}
                      onClick={() => openEdit(item)}
                    >
                      <Pencil size={15} aria-hidden="true" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => {
                        setSelected(item);
                        setDraft({ ...emptyDraft(), quantity: String(item.quantity) });
                        setLocalError('');
                        setPanel('remove');
                      }}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
                {item.loadout && <p className="mt-1 text-xs text-body">{item.loadout}</p>}
                {item.notes && <p className="mt-1 line-clamp-2 text-xs text-muted">{item.notes}</p>}
              </div>
            </Card>
          ))}
        </div>
      )}
      {panel && (
        <Sheet
          open
          title={
            panel === 'add' ? 'Add models' : panel === 'edit' ? 'Edit models' : 'Remove models'
          }
          onClose={close}
        >
          <div className="grid min-w-0 gap-4 [overflow-wrap:anywhere]">
            {panel === 'remove' ? (
              <>
                <p className="text-sm">
                  Remove physical models from <strong>{selected?.name}</strong>? This cannot be
                  undone.
                </p>
                <label className="grid gap-1 text-sm font-medium">
                  Quantity
                  <input
                    ref={nextField}
                    aria-label="Quantity to remove"
                    className="input-base"
                    type="number"
                    min="1"
                    max={selected?.quantity}
                    value={draft.quantity}
                    onChange={(event) => setDraft({ ...draft, quantity: event.target.value })}
                  />
                </label>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button variant="secondary" disabled={busy} onClick={close}>
                    Cancel
                  </Button>
                  <Button variant="error" disabled={busy} onClick={() => void removeItem()}>
                    <Trash2 size={16} aria-hidden="true" /> Remove models
                  </Button>
                </div>
              </>
            ) : (
              <>
                {!pickerOpen && (
                  <div className="flex items-center justify-between gap-3 rounded-sm bg-surface-muted p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <AosPortrait
                        asset={aosPhotoFor('unit', collection.faction, draft.name)}
                        name={draft.name || 'model'}
                        className="size-14"
                      />
                      <div className="min-w-0">
                        <p className="text-xs text-muted">Model profile</p>
                        <p className="break-words font-bold">{draft.name || 'Custom model'}</p>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={() => setPickerOpen(true)}
                    >
                      {panel === 'edit' ? 'Change profile' : 'Choose profile'}
                    </Button>
                  </div>
                )}
                {pickerOpen && (
                  <div className="grid min-w-0 gap-3">
                    <label className="relative">
                      <span className="sr-only">Search faction models</span>
                      <input
                        ref={nextField}
                        aria-label="Search faction models"
                        type="search"
                        className="input-base w-full"
                        placeholder="Search faction models or keywords"
                        value={profileSearch}
                        onChange={(event) => setProfileSearch(event.target.value)}
                      />
                    </label>
                    {draft.name && (
                      <Button variant="ghost" onClick={() => setPickerOpen(false)}>
                        Keep current profile
                      </Button>
                    )}
                    <Button variant="secondary" onClick={() => chooseProfile(null)}>
                      Custom model or conversion
                    </Button>
                    {filteredProfiles.length === 0 ? (
                      <p role="status" className="text-sm text-muted">
                        No matching models. Try a custom model or conversion.
                      </p>
                    ) : (
                      <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                        {filteredProfiles.map((profile) => {
                          const picked = !custom && draft.name === profile.name;
                          return (
                            <div
                              key={profile.name}
                              className={`surface-card flex min-w-0 items-center gap-2 border p-2 ${picked ? 'border-border-accent bg-surface-accent' : 'border-transparent'}`}
                            >
                              <AosPortrait
                                asset={aosPhotoFor('unit', collection.faction, profile.name)}
                                name={profile.name}
                                className="size-14"
                              />
                              <button
                                type="button"
                                className="focus-ring-primary min-w-0 flex-1 text-left"
                                aria-pressed={picked}
                                onClick={() => chooseProfile(profile)}
                              >
                                <span className="block break-words font-bold">{profile.name}</span>
                                <span className="text-xs text-muted">
                                  {profile.size} {profile.size === 1 ? 'model' : 'models'}
                                  {profile.hero ? ' · Hero' : ''}
                                  {profile.legends ? ' · Legends' : ''}
                                </span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
                {!pickerOpen && (
                  <>
                    {custom && (
                      <label className="grid gap-1 text-sm font-medium">
                        Model name
                        <input
                          ref={nextField}
                          aria-label="Custom model name"
                          className="input-base"
                          maxLength={120}
                          value={draft.name}
                          onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                          placeholder="e.g. Converted Lord-Celestant"
                        />
                      </label>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <label className="grid min-w-0 gap-1 text-sm font-medium">
                        Quantity
                        <input
                          ref={custom ? undefined : nextField}
                          aria-label="Quantity"
                          className="input-base min-w-0 w-full"
                          type="number"
                          inputMode="numeric"
                          min="1"
                          max={selected?.quantity ?? 99999}
                          value={draft.quantity}
                          onChange={(event) => setDraft({ ...draft, quantity: event.target.value })}
                        />
                      </label>
                      <label className="grid min-w-0 gap-1 text-sm font-medium">
                        Build state
                        <select
                          aria-label="Build state"
                          className="input-base w-full min-w-0"
                          value={draft.state}
                          onChange={(event) =>
                            setDraft({
                              ...draft,
                              state: event.target.value as CollectionItem['state']
                            })
                          }
                        >
                          {buildStates.map((state) => (
                            <option key={state} value={state}>
                              {stateLabel[state]}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    {selected && (
                      <p className="text-xs text-muted">
                        Editing part of this group splits the quantity and leaves the remainder
                        unchanged.
                      </p>
                    )}
                    <label className="grid gap-1 text-sm font-medium">
                      Loadout / identifying details
                      <textarea
                        aria-label="Loadout"
                        className="input-base min-h-20"
                        maxLength={500}
                        value={draft.loadout}
                        onChange={(event) => setDraft({ ...draft, loadout: event.target.value })}
                        placeholder="Weapons, unit variant, or custom details"
                      />
                    </label>
                    <label className="grid gap-1 text-sm font-medium">
                      Notes
                      <textarea
                        aria-label="Notes"
                        className="input-base min-h-24"
                        maxLength={4000}
                        value={draft.notes}
                        onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
                        placeholder="Paint, basing, storage, or reminders"
                      />
                    </label>
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button variant="secondary" disabled={busy} onClick={close}>
                        Cancel
                      </Button>
                      <Button disabled={busy} onClick={() => void saveItem()}>
                        {panel === 'add' ? 'Add models' : 'Save changes'}
                      </Button>
                    </div>
                  </>
                )}
              </>
            )}
            {formError && (
              <p role="alert" className="text-sm text-danger-fg">
                {formError}
              </p>
            )}
          </div>
        </Sheet>
      )}
    </div>
  );
}
