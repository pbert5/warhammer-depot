import { useState } from 'react';
import { Bug, Crosshair, Flame, Mountain, Orbit, Shield, Skull } from 'lucide-react';
import { Button } from '@/components/ui';
import { createId } from '@/utils/id';
import catalogue from './catalogue.json';
import type { EpicArmy } from './epic-model';
import { EpicPortrait, epicPhotoFor } from './epic-art';

export const factions = [...new Set(catalogue.detachments.map((d) => d.faction))].sort();
const icons: Record<string, typeof Shield> = {
  Chaos: Flame,
  Eldar: Orbit,
  Imperium: Shield,
  Orks: Skull,
  Squats: Mountain,
  Tyranids: Bug
};

export function FactionChooser({ choose }: { choose: (faction: string) => void }) {
  return (
    <section className="relative isolate overflow-hidden rounded-sm bg-slate-950 px-4 py-5 text-white sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-15"
        style={{
          backgroundImage:
            'linear-gradient(#94a3b8 1px,transparent 1px),linear-gradient(90deg,#94a3b8 1px,transparent 1px)',
          backgroundSize: '32px 32px'
        }}
      />
      <Crosshair
        size={184}
        strokeWidth={0.6}
        aria-hidden="true"
        className="absolute -top-10 right-4 -z-10 text-orange-300/20"
      />
      <div className="grid max-w-md gap-2">
        <span className="font-mono text-[10px] font-bold tracking-widest text-orange-300 uppercase">
          Army builder
        </span>
        <h2 className="text-xl font-bold">Choose your faction</h2>
        <p className="text-sm leading-relaxed text-slate-200">
          Start with a detachment list or build your own. Depot adds up the points as you choose
          units and upgrades.
        </p>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {factions.map((faction) => {
          const Icon = icons[faction] ?? Shield;
          const count = catalogue.detachments.filter((d) => d.faction === faction).length;
          return (
            <div key={faction} className="flex min-w-0 items-center gap-2 rounded-sm border border-slate-700 bg-slate-900 p-2 hover:border-orange-300">
              <EpicPortrait
                asset={epicPhotoFor(faction, 'detachment', catalogue.detachments.find((d) => d.faction === faction)?.id ?? '')}
                name={faction}
                className="size-14 shrink-0"
              />
              <button
                type="button"
                onClick={() => choose(faction)}
                aria-label={'Start an army with ' + faction}
                className="focus-ring-primary flex min-w-0 flex-1 cursor-pointer flex-col gap-2 p-1 text-left sm:flex-row sm:items-center sm:gap-3"
              >
                <Icon size={24} aria-hidden="true" className="shrink-0 text-orange-300" />
                <span className="grid gap-0.5">
                  <span className="text-sm font-bold">{faction}</span>
                  <span className="text-xs text-slate-300">{count} detachments</span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

interface FormProps {
  initial?: EpicArmy;
  faction?: string;
  template?: string;
  busy: boolean;
  save: (army: EpicArmy) => Promise<boolean>;
}

export function ArmyForm({ initial, faction, template, busy, save }: FormProps) {
  const [selected, select] = useState(
    initial ? (factions.includes(initial.faction) ? initial.faction : 'custom') : (faction ?? '')
  );
  return (
    <form
      className="grid gap-4 text-sm font-medium text-body"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const field = (name: string) => String(data.get(name) ?? '').trim();
        const first = catalogue.detachments.find(
          (d) => d.id === field('template') && d.faction === selected
        );
        void save({
          gameSystem: 'epic-40k',
          version: 1,
          id: initial?.id ?? createId(),
          revision: initial?.revision ?? 0,
          name: field('name'),
          faction: selected === 'custom' ? field('custom') : selected,
          budget: Number(field('budget')),
          notes: field('notes'),
          detachments:
            initial?.detachments ??
            (first
              ? [
                  {
                    id: createId(),
                    name: first.name,
                    template: first.id,
                    notes: '',
                    entries: []
                  }
                ]
              : [])
        });
      }}
    >
      <label className="grid gap-1">
        Army name
        <input
          name="name"
          className="input-base"
          required
          maxLength={100}
          defaultValue={initial?.name}
        />
      </label>
      <label className="grid gap-1">
        Faction
        <select
          name="faction"
          className="input-base"
          required
          value={selected}
          onChange={(e) => select(e.target.value)}
        >
          <option value="" disabled>
            Choose a faction
          </option>
          {factions.map((f) => (
            <option key={f}>{f}</option>
          ))}
          <option value="custom">Custom faction…</option>
        </select>
      </label>
      {selected === 'custom' && (
        <input
          aria-label="Custom faction"
          name="custom"
          className="input-base"
          required
          maxLength={100}
          defaultValue={initial?.faction}
        />
      )}
      {!!initial?.detachments.length && (
        <p className="text-xs text-muted">
          Changing faction keeps your existing detachments and units.
        </p>
      )}
      {!initial && selected && selected !== 'custom' && (
        <label className="grid min-w-0 gap-1">
          First detachment
          <select
            key={selected}
            name="template"
            className="input-base min-w-0"
            defaultValue={template ?? ''}
          >
            <option value="">Choose later</option>
            {catalogue.detachments
              .filter((d) => d.faction === selected)
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
          </select>
        </label>
      )}
      <label className="grid gap-1">
        Points limit
        <input
          className="input-base"
          name="budget"
          type="number"
          required
          min="0"
          max="9999999"
          defaultValue={initial?.budget ?? 0}
        />
        <span className="text-xs font-normal text-muted">Use 0 for no limit.</span>
      </label>
      <label className="grid gap-1">
        Army notes
        <textarea
          name="notes"
          className="input-base h-20 py-2"
          maxLength={4000}
          defaultValue={initial?.notes}
        />
      </label>
      <Button disabled={busy} type="submit">
        {busy ? 'Saving…' : initial ? 'Save army' : 'Create army'}
      </Button>
    </form>
  );
}
