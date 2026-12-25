import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button, Card, Sheet } from '@/components/ui';
import { factions } from './catalogue';
import { newId, type AosCollection, type CollectionItem, buildStates } from './army-model';
import { mergeItems, stateLabel } from './collection-model';
import { AosPortrait, aosPhotoFor } from './aos-art';

type Props = {
  collection: AosCollection;
  busy: boolean;
  onSave: (next: AosCollection) => Promise<boolean>;
  error: string;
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

const cap = (value: string, max: number) => value.slice(0, max);
const quantity = (value: string) => Number(value);

export function CollectionStock({ collection, busy, onSave, error }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<CollectionItem['state'] | ''>('');
  const [panel, setPanel] = useState<'add' | 'edit' | 'remove' | undefined>();
  const [selected, setSelected] = useState<CollectionItem>();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [faction, setFaction] = useState(collection.faction);
  const [custom, setCustom] = useState(false);
  const [localError, setLocalError] = useState('');

  const total = collection.items.reduce((sum, item) => sum + item.quantity, 0);
  const totals = useMemo(
    () => buildStates.map((state) => ({ state, quantity: collection.items.filter((i) => i.state === state).reduce((sum, i) => sum + i.quantity, 0) })),
    [collection.items]
  );
  const profiles = factions.find((entry) => entry.name === faction)?.units ?? [];
  const normalized = query.trim().toLocaleLowerCase();
  const visible = collection.items.filter((item) => {
    const matchesText = !normalized || `${item.name} ${item.loadout} ${item.notes}`.toLocaleLowerCase().includes(normalized);
    return matchesText && (!filter || item.state === filter);
  });

  const openAdd = () => {
    setSelected(undefined);
    setDraft(emptyDraft());
    setFaction(collection.faction);
    setCustom(false);
    setLocalError('');
    setPanel('add');
  };
  const openEdit = (item: CollectionItem) => {
    setSelected(item);
    setDraft({ name: item.name, quantity: String(item.quantity), state: item.state, loadout: item.loadout, notes: item.notes });
    setLocalError('');
    setPanel('edit');
  };
  const close = () => { if (!busy) setPanel(undefined); };
  const saveItem = async () => {
    const n = quantity(draft.quantity);
    if (!draft.name.trim() || !Number.isSafeInteger(n) || n < 1 || n > 99999) {
      setLocalError('Enter a model name and a whole quantity from 1 to 99,999.');
      return;
    }
    if (draft.name.length > 120 || draft.loadout.length > 500 || draft.notes.length > 4000) {
      setLocalError('One or more fields are too long.');
      return;
    }
    if (selected && n > selected.quantity) {
      setLocalError(`This group contains ${selected.quantity}; use Add models for a larger quantity.`);
      return;
    }
    const nextItem: CollectionItem = { id: selected?.id ?? newId(), name: draft.name.trim(), quantity: n, state: draft.state, loadout: draft.loadout.trim(), notes: draft.notes.trim() };
    let items: CollectionItem[];
    if (!selected) items = [...collection.items, nextItem];
    else if (n < selected.quantity) {
      // Editing a partial quantity creates a new group and leaves the remainder intact.
      items = collection.items.flatMap((item) => item.id === selected.id ? [nextItem, { ...item, quantity: item.quantity - n, id: newId() }] : [item]);
    } else items = collection.items.map((item) => item.id === selected.id ? nextItem : item);
    setLocalError('');
    try {
      const saved = await onSave({ ...collection, items: mergeItems(items) });
      if (saved) setPanel(undefined);
      else setLocalError('Could not save these models. Check the message above and try again.');
    } catch {
      setLocalError('Could not save these models. Try again.');
    }
  };
  const removeItem = async () => {
    if (!selected) return;
    const n = quantity(draft.quantity);
    if (!Number.isSafeInteger(n) || n < 1 || n > selected.quantity) {
      setLocalError(`Enter a quantity from 1 to ${selected.quantity}.`);
      return;
    }
    const items = collection.items.flatMap((item) => item.id !== selected.id ? [item] : item.quantity === n ? [] : [{ ...item, quantity: item.quantity - n }]);
    try {
      const saved = await onSave({ ...collection, items });
      if (saved) setPanel(undefined);
      else setLocalError('Could not save these models. Check the message above and try again.');
    } catch {
      setLocalError('Could not save these models. Try again.');
    }
  };
  const formError = localError || error;
  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Physical collection</h2>
          <p className="text-sm text-muted">{total} {total === 1 ? 'model' : 'models'} tracked · {collection.faction || 'Choose a faction'}</p>
        </div>
        <Button onClick={openAdd}><Plus size={16} aria-hidden="true" /> Add models</Button>
      </div>
      <Card padding="sm" className="grid gap-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {totals.map(({ state, quantity: count }) => (
            <button key={state} type="button" className="focus-ring-primary rounded-sm bg-surface-muted p-2 text-left" onClick={() => setFilter(filter === state ? '' : state)} aria-pressed={filter === state}>
              <span className="block text-xs text-muted">{stateLabel[state]}</span><strong className="text-xl">{count}</strong>
            </button>
          ))}
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-surface-soft" aria-label={`${total} models by build state`}>
          <div className="flex h-full">{totals.map(({ state, quantity: count }) => <span key={state} className="h-full bg-accent-500 first:bg-stone-500 [&:nth-child(3)]:bg-amber-500 [&:nth-child(4)]:bg-emerald-500" style={{ width: `${total ? count / total * 100 : 0}%` }} />)}</div>
        </div>
      </Card>
      <div className="grid gap-2 sm:grid-cols-[1fr_12rem]">
        <label className="relative"><span className="sr-only">Search models</span><Search size={16} className="pointer-events-none absolute top-3 left-3 text-muted" aria-hidden="true" /><input aria-label="Search models" className="input-base w-full pl-9" placeholder="Search models, loadouts or notes" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <select aria-label="Filter by build state" className="input-base" value={filter} onChange={(event) => setFilter(event.target.value as CollectionItem['state'] | '')}><option value="">All build states</option>{buildStates.map((state) => <option key={state} value={state}>{stateLabel[state]}</option>)}</select>
      </div>
      {visible.length === 0 ? <p className="py-6 text-center text-sm text-muted">{total ? 'No models match those filters.' : 'Your physical collection is empty. Add models to start tracking it.'}</p> : <div className="grid gap-2 sm:grid-cols-2">{visible.map((item) => <Card key={item.id} padding="sm" className="flex min-w-0 gap-3"><AosPortrait asset={aosPhotoFor('unit', collection.faction, item.name)} name={item.name} className="size-16" /><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><div><h3 className="font-bold break-words">{item.name}</h3><p className="text-sm text-muted">{item.quantity} · {stateLabel[item.state]}</p></div><div className="flex shrink-0 gap-1"><Button size="sm" variant="ghost" aria-label={`Edit ${item.name}`} onClick={() => openEdit(item)}><Pencil size={15} aria-hidden="true" /></Button><Button size="sm" variant="ghost" aria-label={`Remove ${item.name}`} onClick={() => { setSelected(item); setDraft({ ...emptyDraft(), quantity: String(item.quantity) }); setLocalError(''); setPanel('remove'); }}><Trash2 size={15} aria-hidden="true" /></Button></div></div>{item.loadout && <p className="mt-1 text-xs text-body">{item.loadout}</p>}{item.notes && <p className="mt-1 line-clamp-2 text-xs text-muted">{item.notes}</p>}</div></Card>)}</div>}
      {panel && <Sheet open title={panel === 'add' ? 'Add models' : panel === 'edit' ? 'Edit models' : 'Remove models'} onClose={close}>
        <div className="grid min-w-0 gap-4">
          {panel === 'remove' ? <><p className="text-sm">Remove physical models from <strong>{selected?.name}</strong>? This cannot be undone.</p><label className="grid gap-1 text-sm font-medium">Quantity<input aria-label="Quantity to remove" className="input-base" type="number" min="1" max={selected?.quantity} value={draft.quantity} onChange={(event) => setDraft({ ...draft, quantity: event.target.value })} /></label><Button variant="error" disabled={busy} onClick={() => void removeItem()}><Trash2 size={16} aria-hidden="true" /> Remove models</Button></> : <>
            <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1 text-sm font-medium sm:col-span-2">Faction<select aria-label="Faction profile picker" className="input-base" value={faction} onChange={(event) => { setFaction(event.target.value); setCustom(false); }} disabled={Boolean(selected)}><option value="">Choose a faction…</option>{factions.map((entry) => <option key={entry.name} value={entry.name}>{entry.name}</option>)}</select></label><label className="grid gap-1 text-sm font-medium sm:col-span-2">Model profile<select aria-label="Model profile" className="input-base" value={custom ? '__custom' : draft.name} onChange={(event) => { if (event.target.value === '__custom') { setCustom(true); setDraft({ ...draft, name: '' }); } else { const profile = profiles.find((p) => p.name === event.target.value); setCustom(false); setDraft({ ...draft, name: profile?.name ?? '', quantity: profile ? String(profile.size) : draft.quantity }); } }} disabled={Boolean(selected)}><option value="">Choose a profile…</option>{profiles.map((profile) => <option key={profile.name} value={profile.name}>{profile.name} · {profile.size} models</option>)}<option value="__custom">Custom model or conversion</option></select></label></div>
            {custom && <label className="grid gap-1 text-sm font-medium">Model name<input aria-label="Custom model name" className="input-base" maxLength={120} value={draft.name} onChange={(event) => setDraft({ ...draft, name: cap(event.target.value, 120) })} placeholder="e.g. Converted Lord-Celestant" /></label>}
            <div className="grid grid-cols-2 gap-3"><label className="grid gap-1 text-sm font-medium">Quantity<input aria-label="Quantity" className="input-base" type="number" inputMode="numeric" min="1" max={selected?.quantity ?? 99999} value={draft.quantity} onChange={(event) => setDraft({ ...draft, quantity: event.target.value })} /></label><label className="grid gap-1 text-sm font-medium">Build state<select aria-label="Build state" className="input-base" value={draft.state} onChange={(event) => setDraft({ ...draft, state: event.target.value as CollectionItem['state'] })}>{buildStates.map((state) => <option key={state} value={state}>{stateLabel[state]}</option>)}</select></label></div>
            <label className="grid gap-1 text-sm font-medium">Loadout / identifying details<textarea aria-label="Loadout" className="input-base min-h-20" maxLength={500} value={draft.loadout} onChange={(event) => setDraft({ ...draft, loadout: cap(event.target.value, 500) })} placeholder="Weapons, unit variant, or custom details" /></label><label className="grid gap-1 text-sm font-medium">Notes<textarea aria-label="Notes" className="input-base min-h-24" maxLength={4000} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: cap(event.target.value, 4000) })} placeholder="Paint, basing, storage, or reminders" /></label><Button disabled={busy} onClick={() => void saveItem()}>{panel === 'add' ? 'Add models' : 'Save changes'}</Button>
          </>}
          {formError && <p role="alert" className="text-sm text-danger-fg">{formError}</p>}
        </div>
      </Sheet>}
    </div>
  );
}

export default CollectionStock;
