import { useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui';
import { type Army, type Unit, newId } from './army-model';
import { factions, type Profile } from './catalogue';
import { OptionField, readOptions } from './option-field';

const inputClass = 'input-base min-w-0 w-full';
const fieldClass = 'grid min-w-0 gap-1';
const integer = (value: FormDataEntryValue | null, fallback: number) => {
  const number = Number(String(value ?? ''));
  return Number.isFinite(number) ? Math.max(0, Math.trunc(number)) : fallback;
};

export interface ArmyEditorProps { initial?: Army; faction?: string; busy: boolean; onSave: (army: Army) => void; }

export function ArmyEditor({ initial, faction = '', busy, onSave }: ArmyEditorProps) {
  const [selectedFaction, setSelectedFaction] = useState(initial?.faction ?? faction);
  const [error, setError] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    const armyFaction = selectedFaction === 'custom' ? String(data.get('custom-faction') ?? '').trim() : selectedFaction;
    const name = String(data.get('name') ?? '').trim();
    if (!armyFaction) return setError('Choose a faction or enter a custom faction.');
    if (!name) return setError('Give this army a name.');
    setError('');
    onSave({ gameSystem: 'age-of-sigmar', version: 1, id: initial?.id ?? newId(), revision: initial?.revision ?? 0, name, faction: armyFaction, limit: integer(data.get('limit'), initial?.limit ?? 2000), ...readOptions(data, 'army'), notes: String(data.get('notes') ?? '').trim(), units: initial?.units ?? [] });
  };
  return <form className="grid gap-4 text-sm text-body" onSubmit={submit} data-testid="aos-army-editor">
    <label className={fieldClass} htmlFor="aos-army-name"><span className="font-medium">Army name</span><input id="aos-army-name" name="name" required maxLength={120} className={inputClass} defaultValue={initial?.name} placeholder="Dawnbringer crusade" /></label>
    <label className={fieldClass} htmlFor="aos-faction"><span className="font-medium">Faction</span><select id="aos-faction" className={inputClass} value={selectedFaction === 'custom' || factions.some(f => f.name === selectedFaction) ? selectedFaction : selectedFaction ? 'custom' : ''} onChange={event => setSelectedFaction(event.target.value)} required><option value="" disabled>Choose a faction…</option>{['Order', 'Chaos', 'Death', 'Destruction'].map(alliance => <optgroup key={alliance} label={alliance}>{factions.filter(f => f.alliance === alliance).map(f => <option key={f.name} value={f.name}>{f.name}</option>)}</optgroup>)}<option value="custom">Custom faction…</option></select></label>
    {selectedFaction === 'custom' || (selectedFaction && !factions.some(f => f.name === selectedFaction)) ? <label className={fieldClass} htmlFor="aos-custom-faction"><span className="font-medium">Custom faction</span><input id="aos-custom-faction" name="custom-faction" required maxLength={120} className={inputClass} defaultValue={initial && !factions.some(f => f.name === initial.faction) ? initial.faction : ''} /></label> : null}
    <label className={fieldClass} htmlFor="aos-limit"><span className="font-medium">Points limit</span><input id="aos-limit" name="limit" type="number" min="1" max="99999" className={inputClass} defaultValue={initial?.limit ?? 2000} /></label>
    <OptionField faction={selectedFaction} field="formation" initial={initial} />
    <details open={Boolean(initial)} className="border-t border-border-subtle pt-3"><summary className="cursor-pointer font-bold text-foreground">Faction rules &amp; notes</summary><div className="mt-3 grid gap-3"><OptionField faction={selectedFaction} field="spellLore" initial={initial} /><OptionField faction={selectedFaction} field="prayerLore" initial={initial} /><OptionField faction={selectedFaction} field="manifestationLore" initial={initial} /><OptionField faction={selectedFaction} field="terrain" initial={initial} /><label className={fieldClass} htmlFor="aos-army-notes"><span className="font-medium">Army notes</span><textarea id="aos-army-notes" name="notes" maxLength={4000} className={`${inputClass} h-24 py-2`} defaultValue={initial?.notes} placeholder="Battle traits and campaign notes" /></label></div></details>
    {error && <p role="alert" className="text-sm text-danger-fg">{error}</p>}<Button disabled={busy} type="submit">{busy ? 'Saving…' : initial ? 'Save army' : 'Create army'}</Button>
  </form>;
}

export interface UnitEditorProps { army: Army; initial?: Unit; regiment?: number; preset?: Profile; busy: boolean; onSave: (unit: Unit) => void; }

export function UnitEditor({ army, initial, regiment = 1, preset, busy, onSave }: UnitEditorProps) {
  const [name, setName] = useState(initial?.name ?? preset?.name ?? '');
  const [error, setError] = useState('');
  const [legends, setLegends] = useState(initial?.legends ?? preset?.legends ?? false);
  const [reinforced, setReinforced] = useState(initial?.reinforced ?? false);
  const [points, setPoints] = useState(initial?.points ?? preset?.points ?? 0);
  const [size, setSize] = useState(initial?.size ?? preset?.size ?? 1);
  const selectedFaction = factions.find(f => f.name === army.faction);
  const profiles = useMemo(() => selectedFaction?.units.filter(p => legends || !p.legends) ?? [], [selectedFaction, legends]);
  const choose = (value: string) => { const profile = profiles.find(p => p.name === value); if (profile) { setName(profile.name); setPoints(profile.points); setSize(profile.size); } };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const data = new FormData(event.currentTarget); const unitName = name.trim();
    if (!unitName) return setError('Choose a warscroll or enter a unit name.');
    const profile = profiles.find(p => p.name === unitName) ?? preset;
    const next = { id: initial?.id ?? newId(), name: unitName, points: integer(data.get('points'), profile?.points ?? initial?.points ?? 0), size: integer(data.get('size'), profile?.size ?? initial?.size ?? 1), hero: profile?.hero ?? initial?.hero ?? false, unique: profile?.unique ?? initial?.unique ?? false, legends, reinforced, regiment: integer(data.get('regiment'), initial?.regiment ?? regiment), leader: data.get('leader') === 'on', ...readOptions(data, 'unit'), notes: String(data.get('notes') ?? '').trim() } as Unit;
    if (next.reinforced && next.size < 2) return setError('Single-model units cannot be reinforced.');
    if (next.leader && (!next.hero || !next.regiment)) return setError('Only a hero in a regiment can lead it.');
    setError(''); onSave(next);
  };
  return <form className="grid gap-4 text-sm text-body" onSubmit={submit} data-testid="aos-unit-editor">
    <label className={fieldClass} htmlFor="aos-unit-name"><span className="font-medium">Unit or warscroll</span><input id="aos-unit-name" name="unit-name" className={inputClass} value={name} onChange={event => { setName(event.target.value); choose(event.target.value); }} list="aos-unit-presets" required maxLength={120} placeholder="Search warscrolls or enter a custom unit" /><datalist id="aos-unit-presets">{profiles.map(p => <option key={p.name} value={p.name}>{p.points} points</option>)}</datalist></label>
    <label className="flex items-center gap-2"><input type="checkbox" checked={legends} onChange={event => setLegends(event.target.checked)} /> Include Legends</label>
    <div className="grid grid-cols-2 gap-3"><label className={fieldClass} htmlFor="aos-unit-points"><span className="font-medium">Points</span><input id="aos-unit-points" name="points" type="number" min="0" max="99999" className={inputClass} value={points} onChange={event => setPoints(integer(event.target.value, 0))} /></label><label className={fieldClass} htmlFor="aos-unit-size"><span className="font-medium">Models</span><input id="aos-unit-size" name="size" type="number" min="1" max="999" className={inputClass} value={size} onChange={event => setSize(integer(event.target.value, 1))} /></label></div>
    <label className={fieldClass} htmlFor="aos-unit-regiment"><span className="font-medium">Regiment</span><input id="aos-unit-regiment" name="regiment" type="number" min="0" max="5" className={inputClass} defaultValue={initial?.regiment ?? regiment} /></label>
    <div className="flex flex-wrap gap-4"><label className="flex items-center gap-2"><input name="leader" type="checkbox" defaultChecked={initial?.leader} /> Leader</label><label className="flex items-center gap-2"><input name="reinforced" type="checkbox" checked={reinforced} onChange={event => setReinforced(event.target.checked)} /> Reinforced</label></div>
    <div className="grid gap-3"><OptionField faction={army.faction} field="trait" initial={initial} /><OptionField faction={army.faction} field="artefact" initial={initial} /></div>
    <label className={fieldClass} htmlFor="aos-unit-notes"><span className="font-medium">Unit notes</span><textarea id="aos-unit-notes" name="notes" maxLength={4000} className={`${inputClass} h-20 py-2`} defaultValue={initial?.notes} placeholder="Loadout or model notes" /></label>
    {error && <p role="alert" className="text-sm text-danger-fg">{error}</p>}<Button disabled={busy} type="submit">{busy ? 'Saving…' : initial ? 'Save unit' : 'Add unit'}</Button>
  </form>;
}
