import { useShowN23 } from './edition-settings';
import { Picture } from './photos';
import { useState } from 'react';
import { Button } from '@/components/ui';
import catalogue from './catalogue.json';
import { newId, type Gang } from './model';
import { Items } from './items';
import { guides, guideFor } from './gang-guide-data';

interface EditorProps {
  initial?: Gang;
  defaultHouse?: string;
  onSave: (gang: Gang) => void;
  busy: boolean;
}

export function GangEditor({ initial, defaultHouse = '', onSave, busy }: EditorProps) {
  const showN23 = useShowN23();
  const [house, setHouse] = useState(
    initial
      ? (catalogue.houses.includes(initial.house) || !!guideFor(initial.house)
        ? initial.house
        : 'custom')
      : defaultHouse
  );
  const [stash, setStash] = useState(initial?.stash ?? []);
  const [vehicles, setVehicles] = useState(initial?.vehicles ?? []);
  return (
    <form
      className="grid gap-4 text-sm text-body"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const field = (name: string) => String(data.get(name) ?? '').trim();
        onSave({
          gameSystem: 'necromunda',
          version: 1,
          id: initial?.id ?? newId(),
          revision: initial?.revision ?? 0,
          name: field('name'),
          house: house === 'custom' ? field('custom') : house,
          budget: Number(field('budget')),
          credits: Number(field('credits')),
          reputation: Number(field('reputation')),
          campaign: field('campaign'),
          variant: field('variant'),
          notes: field('notes'),
          fighters: initial?.fighters ?? [],
          stash,
          vehicles
        });
      }}
    >
      <label className="grid gap-1 font-medium">
        Gang name
        <input
          name="name"
          required
          maxLength={100}
          className="input-base"
          defaultValue={initial?.name}
        />
      </label>
      <label className="grid gap-1 font-medium">
        Gang type
        <select
          name="gang-type"
          required
          className="input-base"
          value={house}
          onChange={(e) => setHouse(e.target.value)}
        >
          <option value="" disabled>
            Choose a house
          </option>
          {Array.from(new Set([...catalogue.houses, ...guides.map((g) => g.house)])).map((h) => (
            <option key={h}>{h}</option>
          ))}
          <option value="custom">Custom gang type…</option>
        </select>
      </label>
      <Picture name={house} size="preview" />
      {(house === 'House Goliath' || guideFor(house)) && (
        <label className="grid gap-1 font-medium">
          Gang variant
          <input
            className="input-base"
            name="variant"
            list={house === 'House Goliath' ? 'goliath-variants' : 'gang-guide-variants'}
            maxLength={100}
            key={house}
            defaultValue={initial?.house === house ? initial.variant : undefined}
            placeholder={house === 'House Goliath' ? 'Standard House Goliath' : 'Standard gang list'}
          />
          <datalist id="goliath-variants">
            <option value="Furnace Brutes" />
            <option value="Unborn" />
          </datalist>
          <span className="text-xs font-normal text-muted">
            Leave blank for the standard list or choose a listed N26 variant.
          </span>
        </label>
      )}
      <datalist id="gang-guide-variants">
        {guideFor(house)?.lists.slice(1).map((entry) => (
          <option value={entry.name} key={entry.name} />
        ))}
      </datalist>
      {house === 'custom' && (
        <input
          name="custom"
          aria-label="Custom gang type"
          placeholder="Gang type"
          required
          maxLength={100}
          className="input-base"
          defaultValue={initial?.house}
        />
      )}
      <label className="grid gap-1 font-medium">
        Credit limit
        <input
          className="input-base"
          name="budget"
          type="number"
          required
          min="0"
          max="9999999"
          defaultValue={initial?.budget ?? 1000}
        />
        <span className="text-xs font-normal text-muted">
          Set to 0 for no limit. The roster total includes fighters, equipment, stash and vehicles.
          It excludes dead and retired fighters.
        </span>
      </label>
      <details open={!!initial} className="min-w-0 border-t border-border-subtle pt-3">
        <summary className="cursor-pointer font-bold text-foreground">Campaign &amp; notes</summary>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="min-w-0">
            Credits on hand
            <input
              className="input-base"
              type="number"
              min="0"
              max="9999999"
              name="credits"
              defaultValue={initial?.credits ?? 0}
            />
          </label>
          <label className="min-w-0">
            Reputation
            <input
              className="input-base"
              type="number"
              min="0"
              max="9999999"
              name="reputation"
              defaultValue={initial?.reputation ?? 0}
            />
          </label>
          <p className="col-span-2 text-xs text-muted">
            Trading Post sales and purchases update credits on hand. Record other income and
            expenses here.
          </p>
          <label className="col-span-2">
            Campaign
            <input
              className="input-base"
              list="campaigns"
              name="campaign"
              maxLength={100}
              defaultValue={initial?.campaign}
            />
          </label>
          <datalist id="campaigns">
            {showN23 && catalogue.campaigns.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          {house !== 'House Goliath' && !guideFor(house) && (
            <label className="col-span-2">
              Gang variant
              <input
                className="input-base"
                list="variants"
                name="variant"
                maxLength={100}
                key={house}
                defaultValue={initial?.house === house ? initial.variant : undefined}
              />
            </label>
          )}
          <datalist id="variants">
            {showN23 && catalogue.variants.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
          <label className="col-span-2">
            Gang notes
            <textarea
              className="input-base h-24 py-2"
              name="notes"
              maxLength={4000}
              defaultValue={initial?.notes}
              placeholder="Territories, battles and campaign history"
            />
          </label>
        </div>
      </details>
      {initial && (
        <>
          <h3 className="font-bold text-foreground">Stash</h3>
          <Items
            label="Stash item"
            house={house}
            browser
            items={stash}
            options={catalogue.equipment}
            onChange={setStash}
          />
          <h3 className="font-bold text-foreground">Vehicles</h3>
          <Items
            label="Vehicle"
            vehicle
            items={vehicles}
            options={showN23 ? catalogue.vehicles : []}
            onChange={setVehicles}
          />
        </>
      )}
      <Button disabled={busy} type="submit">
        {busy ? 'Saving…' : initial ? 'Save gang' : 'Create gang'}
      </Button>
    </form>
  );
}
