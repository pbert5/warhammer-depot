import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui';
import { type Army, type AosCollection, type Unit, newId, regimentName } from './army-model';
import { stockBalance } from './collection-model';
import { factions, normalize, type Profile } from './catalogue';
import { OptionField, readOptions } from './option-field';
import { AosPortrait, aosPhotoFor } from './aos-art';

const inputClass = 'input-base min-w-0 w-full';
const fieldClass = 'grid min-w-0 gap-1';
const integer = (value: FormDataEntryValue | null, fallback: number) => {
  const number = Number(String(value ?? ''));
  return Number.isFinite(number) ? Math.max(0, Math.trunc(number)) : fallback;
};

export interface ArmyEditorProps {
  initial?: Army;
  faction?: string;
  collections?: AosCollection[];
  collectionId?: string;
  busy: boolean;
  onSave: (army: Army) => void;
}

export function ArmyEditor({
  initial,
  faction = '',
  collections,
  collectionId,
  busy,
  onSave
}: ArmyEditorProps) {
  const requestedFaction = initial?.faction ?? faction;
  const initialFaction =
    requestedFaction && !factions.some((f) => f.name === requestedFaction)
      ? 'custom'
      : requestedFaction;
  const [selectedFaction, setSelectedFaction] = useState(initialFaction);
  const [selectedCollectionId, setSelectedCollectionId] = useState(
    initial?.collectionId ?? collectionId ?? ''
  );
  const [customFaction, setCustomFaction] = useState(
    initialFaction === 'custom' ? requestedFaction : ''
  );
  const effectiveFaction = selectedFaction === 'custom' ? customFaction.trim() : selectedFaction;
  const defaults = selectedFaction === initialFaction ? initial : undefined;
  const [error, setError] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const armyFaction =
      selectedFaction === 'custom'
        ? String(data.get('custom-faction') ?? '').trim()
        : selectedFaction;
    const name = String(data.get('name') ?? '').trim();
    if (!armyFaction) return setError('Choose a faction or enter a custom faction.');
    if (!name) return setError('Give this army a name.');
    setError('');
    const linkedCollectionId = collections
      ? String(data.get('collectionId') ?? '').trim()
      : (initial?.collectionId ?? collectionId ?? '');
    onSave({
      gameSystem: 'age-of-sigmar',
      version: 1,
      id: initial?.id ?? newId(),
      revision: initial?.revision ?? 0,
      name,
      faction: armyFaction,
      limit: integer(data.get('limit'), initial?.limit ?? 2000),
      ...readOptions(data, 'army'),
      notes: String(data.get('notes') ?? '').trim(),
      units: initial?.units ?? [],
      ...(linkedCollectionId ? { collectionId: linkedCollectionId } : {})
    });
  };
  return (
    <form className="grid gap-4 text-sm text-body" onSubmit={submit} data-testid="aos-army-editor">
      <label className={fieldClass} htmlFor="aos-army-name">
        <span className="font-medium">Army name</span>
        <input
          id="aos-army-name"
          name="name"
          required
          maxLength={120}
          className={inputClass}
          defaultValue={initial?.name}
          placeholder="Dawnbringer crusade"
        />
      </label>
      <div className="flex min-w-0 items-end gap-2">
        <AosPortrait asset={aosPhotoFor('faction', effectiveFaction)} name={effectiveFaction} />
        <label className={`${fieldClass} min-w-0 flex-1`} htmlFor="aos-faction">
          <span className="font-medium">Faction</span>
          <select
            id="aos-faction"
            className={inputClass}
            value={selectedFaction}
            onChange={(event) => {
              const next = event.target.value;
              setSelectedFaction(next);
              const nextFaction = next === 'custom' ? customFaction.trim() : next;
              if (
                selectedCollectionId &&
                collections &&
                !collections.some(
                  (collection) =>
                    collection.id === selectedCollectionId && collection.faction === nextFaction
                )
              )
                setSelectedCollectionId('');
            }}
            required
          >
            <option value="" disabled>
              Choose a faction…
            </option>
            {['Order', 'Chaos', 'Death', 'Destruction'].map((alliance) => (
              <optgroup key={alliance} label={alliance}>
                {factions
                  .filter((f) => f.alliance === alliance)
                  .map((f) => (
                    <option key={f.name} value={f.name}>
                      {f.name}
                      {f.units.every((u) => u.legends) ? ' (Legends)' : ''}
                    </option>
                  ))}
              </optgroup>
            ))}
            <option value="custom">Custom faction…</option>
          </select>
        </label>
      </div>
      {selectedFaction === 'custom' ? (
        <label className={fieldClass} htmlFor="aos-custom-faction">
          <span className="font-medium">Custom faction</span>
          <input
            id="aos-custom-faction"
            name="custom-faction"
            required
            maxLength={120}
            className={inputClass}
            value={customFaction}
            onChange={(event) => {
              const next = event.target.value;
              setCustomFaction(next);
              if (
                selectedCollectionId &&
                collections &&
                !collections.some(
                  (collection) =>
                    collection.id === selectedCollectionId && collection.faction === next.trim()
                )
              )
                setSelectedCollectionId('');
            }}
          />
        </label>
      ) : null}
      {collections ? (
        <label className={fieldClass} htmlFor="aos-collection">
          <span className="font-medium">Model collection</span>
          <select
            id="aos-collection"
            name="collectionId"
            className={inputClass}
            value={selectedCollectionId}
            onChange={(event) => setSelectedCollectionId(event.target.value)}
          >
            <option value="">No collection linked</option>
            {collections
              .filter((collection) => collection.faction === effectiveFaction)
              .map((collection) => (
                <option key={collection.id} value={collection.id}>
                  {collection.name}
                </option>
              ))}
            {selectedCollectionId &&
            !collections.some((collection) => collection.id === selectedCollectionId) ? (
              <option value={selectedCollectionId}>Unavailable collection</option>
            ) : null}
          </select>
          <span className="text-xs text-muted">Only collections for this faction are shown.</span>
        </label>
      ) : null}
      <label className={fieldClass} htmlFor="aos-limit">
        <span className="font-medium">Points limit</span>
        <input
          id="aos-limit"
          name="limit"
          required
          type="number"
          min="1"
          max="99999"
          className={inputClass}
          defaultValue={initial?.limit ?? 2000}
        />
      </label>
      <OptionField
        key={selectedFaction + 'formation'}
        faction={selectedFaction}
        field="formation"
        initial={defaults}
      />
      <details open={Boolean(initial)} className="border-t border-border-subtle pt-3">
        <summary className="cursor-pointer font-bold text-foreground">
          Faction rules &amp; notes
        </summary>
        <div className="mt-3 grid gap-3">
          <OptionField
            key={selectedFaction + 'spellLore'}
            faction={selectedFaction}
            field="spellLore"
            initial={defaults}
          />
          <OptionField
            key={selectedFaction + 'prayerLore'}
            faction={selectedFaction}
            field="prayerLore"
            initial={defaults}
          />
          <OptionField
            key={selectedFaction + 'manifestationLore'}
            faction={selectedFaction}
            field="manifestationLore"
            initial={defaults}
          />
          <OptionField
            key={selectedFaction + 'terrain'}
            faction={selectedFaction}
            field="terrain"
            initial={defaults}
          />
          <label className={fieldClass} htmlFor="aos-army-notes">
            <span className="font-medium">Army notes</span>
            <textarea
              id="aos-army-notes"
              name="notes"
              maxLength={4000}
              className={`${inputClass} h-24 py-2`}
              defaultValue={initial?.notes}
              placeholder="Battle traits and campaign notes"
            />
          </label>
        </div>
      </details>
      {error && (
        <p role="alert" className="text-sm text-danger-fg">
          {error}
        </p>
      )}
      <Button disabled={busy} type="submit">
        {busy ? 'Saving…' : initial ? 'Save army' : 'Create army'}
      </Button>
    </form>
  );
}

interface UnitEditorProps {
  army: Army;
  initial?: Unit;
  collection?: AosCollection;
  regiment?: number;
  busy: boolean;
  onSave: (unit: Unit) => void;
}

function Picker({
  profiles,
  choose,
  faction,
  collection,
  used
}: {
  profiles: Profile[];
  choose: (preset: Profile | null) => void;
  faction: string;
  collection?: AosCollection;
  used: Map<string, { owned: number; used: number }>;
}) {
  const [search, setSearch] = useState('');
  const [legends, includeLegends] = useState(profiles.every((p) => p.legends));
  const [heroes, onlyHeroes] = useState(false);
  const [ownedOnly, onlyOwned] = useState(Boolean(collection));
  const available = (profile: Profile) => {
    if (!collection) return true;
    const balance = used.get(profile.name.trim());
    return (balance?.owned ?? 0) - (balance?.used ?? 0) >= profile.size;
  };
  const availableCount = (profile: Profile) => {
    const balance = used.get(profile.name.trim());
    return Math.max(0, (balance?.owned ?? 0) - (balance?.used ?? 0));
  };
  const results = profiles.filter(
    (p) =>
      (legends || !p.legends) &&
      (!heroes || p.hero) &&
      (!ownedOnly || available(p)) &&
      normalize(p.name + ' ' + p.keywords).includes(normalize(search))
  );
  return (
    <div className="grid min-w-0 gap-3 text-sm">
      <input
        aria-label="Search units"
        placeholder="Search units or keywords"
        type="search"
        className={inputClass}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={heroes} onChange={(e) => onlyHeroes(e.target.checked)} />{' '}
          Heroes only
        </label>
        {collection ? (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={ownedOnly}
              onChange={(e) => onlyOwned(e.target.checked)}
            />{' '}
            Owned models only
          </label>
        ) : null}
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={legends}
            onChange={(e) => includeLegends(e.target.checked)}
          />{' '}
          Include Legends
        </label>
      </div>
      <Button variant="secondary" onClick={() => choose(null)}>
        Custom unit
      </Button>
      {results.length === 0 && (
        <p role="status" className="text-muted">
          No matching units. Clear the filters or enter a custom unit.
        </p>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        {results.map((p) => (
          <div
            key={p.name}
            className="surface-card flex min-w-0 items-center gap-2 p-3 hover:border-border-accent"
          >
            <AosPortrait
              asset={aosPhotoFor('unit', faction, p.name)}
              name={p.name}
              className="size-16"
            />
            <button
              type="button"
              className="focus-ring-primary flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 text-left"
              onClick={() => choose(p)}
            >
              <span className="grid min-w-0 gap-1">
                <span className="font-bold text-foreground [overflow-wrap:anywhere]">{p.name}</span>
                <span className="text-xs text-muted">
                  {[
                    p.hero && 'Hero',
                    p.size + (p.size === 1 ? ' model' : ' models'),
                    p.legends && 'Legends'
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  {collection ? ` · ${availableCount(p)} available` : ''}
                </span>
              </span>
              <span className="shrink-0 font-mono font-bold text-accent">{p.points} pts</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function UnitEditor({
  army,
  initial,
  collection,
  regiment = 1,
  busy,
  onSave
}: UnitEditorProps) {
  const profiles = factions.find((f) => f.name === army.faction)?.units ?? [];
  const [picked, choose] = useState<Profile | null | undefined>(() =>
    initial
      ? (profiles.find((p) => p.name === initial.name) ?? null)
      : profiles.length
        ? undefined
        : null
  );
  const used = collection
    ? stockBalance(
        collection,
        army.units.filter((unit) => unit.id !== initial?.id)
      )
    : new Map<string, { owned: number; used: number }>();
  if (picked === undefined)
    return (
      <Picker
        profiles={profiles}
        choose={choose}
        faction={army.faction}
        collection={collection}
        used={used}
      />
    );
  return (
    <UnitForm
      army={army}
      initial={initial}
      regiment={regiment}
      busy={busy}
      onSave={onSave}
      preset={picked}
      collection={collection}
      back={profiles.length && !initial ? () => choose(undefined) : undefined}
    />
  );
}

function UnitForm({
  army,
  initial,
  regiment = 1,
  collection,
  busy,
  onSave,
  preset,
  back
}: UnitEditorProps & { preset: Profile | null; back?: () => void }) {
  const base = initial ?? preset;
  const [number, setNumber] = useState(initial?.regiment ?? regiment);
  const [hero, setHero] = useState(base?.hero ?? false);
  const [reinforced, reinforce] = useState(initial?.reinforced ?? false);
  const [points, setPoints] = useState(String(base?.points ?? 0));
  const [size, setSize] = useState(String(base?.size ?? 1));
  const [unitName, setUnitName] = useState(base?.name ?? '');
  const [error, setError] = useState('');
  const canReinforce = Number(size) > 1 && (initial?.reinforced || (preset?.reinforceable ?? true));
  const occupied = (n: number) =>
    army.units.some((u) => u.id !== initial?.id && u.regiment === n && u.leader);
  const canLead = hero && number > 0 && !occupied(number);
  const [leader, setLeader] = useState(initial?.leader ?? canLead);
  const isReinforced = canReinforce && reinforced;
  const factor = isReinforced ? 2 : 1;
  const stock = collection
    ? stockBalance(
        collection,
        army.units.filter((unit) => unit.id !== initial?.id)
      ).get(unitName.trim())
    : undefined;
  const required = Math.max(0, Number(size) || 0) * factor;
  const remaining = stock ? stock.owned - stock.used : undefined;
  const shortage = remaining !== undefined && required > remaining;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    if (!name) return setError('Enter a unit name.');
    onSave({
      id: initial?.id ?? newId(),
      name,
      points: Number(points),
      size: Number(size),
      unique: data.has('unique'),
      legends: data.has('legends'),
      hero,
      leader: canLead && leader,
      regiment: number,
      reinforced: isReinforced,
      ...readOptions(data, 'unit'),
      notes: String(data.get('notes') ?? '').trim()
    });
  };
  return (
    <form onSubmit={submit} className="grid min-w-0 gap-4 text-sm text-body">
      {initial?.reinforced && preset && !preset.reinforceable && (
        <p className="text-warning-fg">
          This saved unit is reinforced. Check the current battle profile before using it.
        </p>
      )}
      {back && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-self-start"
          onClick={back}
        >
          ← Choose another unit
        </Button>
      )}
      <AosPortrait
        key={unitName}
        asset={aosPhotoFor('unit', army.faction, unitName)}
        name={unitName || 'unit'}
        className="size-20"
      />
      <label className={fieldClass}>
        Unit name
        <input
          name="name"
          required
          maxLength={120}
          value={unitName}
          onChange={(event) => setUnitName(event.target.value)}
          className={inputClass}
        />
      </label>
      {preset?.keywords && (
        <p className="text-xs text-muted">
          {preset.hero ? 'Regiment options · ' : ''}
          {preset.keywords}
        </p>
      )}
      {collection && stock ? (
        <div
          className={
            'rounded-sm border p-3 text-xs ' +
            (shortage
              ? 'border-warning-border bg-warning-surface text-warning-fg'
              : 'border-border-subtle bg-surface-muted text-muted')
          }
          role={shortage ? 'status' : undefined}
        >
          Collection stock: {stock.owned} owned · {Math.max(0, remaining ?? 0)} remaining ·{' '}
          {required} required
          {shortage ? ` · Short by ${required - (remaining ?? 0)} models` : ''}
        </div>
      ) : collection && unitName.trim() ? (
        <div
          className="rounded-sm border border-warning-border bg-warning-surface p-3 text-xs text-warning-fg"
          role="status"
        >
          Collection has no stock recorded for this unit. Add it anyway and check the shortage
          before playing.
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <label className={fieldClass}>
          Base points
          <input
            required
            type="number"
            min={0}
            max={99999}
            className={inputClass}
            value={points}
            onChange={(e) => setPoints(e.target.value)}
          />
        </label>
        <label className={fieldClass}>
          Unit size
          <input
            required
            type="number"
            min={1}
            max={999}
            className={inputClass}
            value={size}
            onChange={(e) => setSize(e.target.value)}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={hero}
            onChange={(e) => {
              setHero(e.target.checked);
              setLeader(e.target.checked && number > 0 && !occupied(number));
            }}
          />{' '}
          Hero
        </label>
        <label className="flex items-center gap-2">
          <input name="unique" type="checkbox" defaultChecked={base?.unique} /> Unique
        </label>
        <label className="flex items-center gap-2">
          <input name="legends" type="checkbox" defaultChecked={base?.legends} /> Legends
        </label>
        {canReinforce && (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isReinforced}
              onChange={(e) => reinforce(e.target.checked)}
            />{' '}
            Reinforced
          </label>
        )}
      </div>
      <div
        className="rounded-sm bg-surface-muted p-3 font-mono text-xs font-bold text-foreground"
        aria-live="polite"
      >
        {Number(size) * factor} {Number(size) * factor === 1 ? 'model' : 'models'} ·{' '}
        {Number(points) * factor} pts before enhancements
      </div>
      <label className={fieldClass}>
        Regiment
        <select
          className={inputClass}
          value={number}
          onChange={(event) => {
            const n = Number(event.target.value);
            setNumber(n);
            setLeader(hero && n > 0 && !occupied(n));
          }}
        >
          {[1, 2, 3, 4, 5, 0].map((n) => (
            <option key={n} value={n}>
              {regimentName(n)}
            </option>
          ))}
        </select>
      </label>
      {hero &&
        number > 0 &&
        (canLead ? (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              aria-label="Regiment leader"
              checked={leader}
              onChange={(e) => setLeader(e.target.checked)}
            />{' '}
            Regiment leader{number === 1 && ' (general)'}
          </label>
        ) : (
          <p className="text-xs text-muted">
            This regiment already has a leader. Check whether this hero can join it.
          </p>
        ))}
      <details
        open={Boolean(initial?.trait || initial?.artefact || initial?.notes)}
        className="border-t border-border-subtle pt-3"
      >
        <summary className="cursor-pointer font-bold text-foreground">
          Enhancements &amp; notes
        </summary>
        <div className="mt-3 grid gap-3">
          <OptionField faction={army.faction} field="trait" initial={initial} />
          <OptionField faction={army.faction} field="artefact" initial={initial} />
          <label className={fieldClass}>
            Unit notes
            <textarea
              name="notes"
              maxLength={4000}
              defaultValue={initial?.notes}
              placeholder="Loadout, abilities or model notes"
              className="input-base h-20 py-2"
            />
          </label>
        </div>
      </details>
      {error && (
        <p role="alert" className="text-danger-fg">
          {error}
        </p>
      )}
      <Button disabled={busy} type="submit">
        {busy ? 'Saving…' : 'Save unit'}
      </Button>
    </form>
  );
}
