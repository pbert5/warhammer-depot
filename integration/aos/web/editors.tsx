import { useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui';
import { newId } from '@/utils/id';
import type { Army, Unit } from './army-model';
import type { Profile } from './catalogue';

/** The small catalogue profile used by the AoS reference page and unit picker. */
type UnitDraft = Unit;

const FACTION_GROUPS = [
  ['Order', ['Cities of Sigmar', 'Fyreslayers', 'Idoneth Deepkin', 'Kharadron Overlords', 'Lumineth Realm-lords', 'Seraphon', 'Stormcast Eternals', 'Sylvaneth']],
  ['Chaos', ['Blades of Khorne', 'Disciples of Tzeentch', 'Hedonites of Slaanesh', 'Maggotkin of Nurgle', 'Skaven', 'Slaves to Darkness']],
  ['Death', ['Flesh-eater Courts', 'Nighthaunt', 'Ossiarch Bonereapers', 'Soulblight Gravelords']],
  ['Destruction', ['Gloomspite Gitz', 'Ironjawz', 'Kruleboyz', 'Ogor Mawtribes', 'Sons of Behemat']]
] as const;

const inputClass = 'input-base min-w-0 w-full';
const fieldClass = 'grid min-w-0 gap-1';
const numberValue = (value: FormDataEntryValue | null, fallback = 0) => {
  const parsed = Number(String(value ?? ''));
  return Number.isFinite(parsed) && parsed >= 0 ? Math.trunc(parsed) : fallback;
};

export interface ArmyEditorProps {
  initial?: Army;
  faction?: string;
  busy: boolean;
  onSave: (army: Army) => void;
}

export function ArmyEditor({ initial, faction = '', busy, onSave }: ArmyEditorProps) {
  const [selectedFaction, setSelectedFaction] = useState(initial?.faction ?? faction);
  const [error, setError] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const armyFaction = selectedFaction === 'custom' ? String(data.get('custom-faction') ?? '').trim() : selectedFaction;
    if (!armyFaction) return setError('Choose a faction or enter a custom faction.');
    const name = String(data.get('name') ?? '').trim();
    if (!name) return setError('Give this army a name.');
    setError('');
    onSave({
      gameSystem: 'age-of-sigmar', version: 1, id: initial?.id ?? newId(), revision: initial?.revision ?? 0,
      name, faction: armyFaction, limit: numberValue(data.get('points-limit'), 2000),
      formation: String(data.get('formation') ?? '').trim(), spellLore: String(data.get('spell-lore') ?? '').trim(),
      prayerLore: String(data.get('prayer-lore') ?? '').trim(), manifestationLore: String(data.get('manifestation-lore') ?? '').trim(),
      terrain: String(data.get('terrain') ?? '').trim(), notes: String(data.get('notes') ?? '').trim(),
      units: initial?.units ?? []
    });
  };
  return <form className="grid gap-4 text-sm text-body" onSubmit={submit} data-testid="aos-army-editor">
    <label className={fieldClass} htmlFor="aos-army-name"><span className="font-medium">Army name</span>
      <input id="aos-army-name" name="name" required maxLength={200} className={inputClass} defaultValue={initial?.name} placeholder="Dawnbringer crusade" />
    </label>
    <label className={fieldClass} htmlFor="aos-faction"><span className="font-medium">Faction</span>
      <select id="aos-faction" className={inputClass} value={selectedFaction} onChange={(event) => setSelectedFaction(event.target.value)} required>
        <option value="" disabled>Choose a faction…</option>
        {FACTION_GROUPS.map(([alliance, factions]) => <optgroup key={alliance} label={alliance}>{factions.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</optgroup>)}
        <option value="custom">Custom faction…</option>
      </select>
    </label>
    {selectedFaction === 'custom' && <label className={fieldClass} htmlFor="aos-custom-faction"><span className="font-medium">Custom faction</span><input id="aos-custom-faction" name="custom-faction" required maxLength={200} className={inputClass} defaultValue={initial?.faction} /></label>}
    <div className="grid grid-cols-2 gap-3">
      <label className={fieldClass} htmlFor="aos-points-limit"><span className="font-medium">Points limit</span><input id="aos-points-limit" name="points-limit" type="number" min="0" max="999999" className={inputClass} defaultValue={initial?.limit ?? 2000} /></label>
      <label className={fieldClass} htmlFor="aos-formation"><span className="font-medium">Battle formation</span><input id="aos-formation" name="formation" maxLength={200} className={inputClass} defaultValue={initial?.formation} placeholder="Battle formation" /></label>
    </div>
    <details open={Boolean(initial)} className="border-t border-border-subtle pt-3"><summary className="cursor-pointer font-bold text-foreground">Faction rules &amp; notes</summary><div className="mt-3 grid gap-3"><label className={fieldClass} htmlFor="aos-spell-lore"><span className="font-medium">Spell lore</span><input id="aos-spell-lore" name="spell-lore" className={inputClass} defaultValue={initial?.spellLore} /></label><label className={fieldClass} htmlFor="aos-prayer-lore"><span className="font-medium">Prayer lore</span><input id="aos-prayer-lore" name="prayer-lore" className={inputClass} defaultValue={initial?.prayerLore} /></label><label className={fieldClass} htmlFor="aos-manifestation-lore"><span className="font-medium">Manifestation lore</span><input id="aos-manifestation-lore" name="manifestation-lore" className={inputClass} defaultValue={initial?.manifestationLore} /></label><label className={fieldClass} htmlFor="aos-terrain"><span className="font-medium">Faction terrain</span><input id="aos-terrain" name="terrain" className={inputClass} defaultValue={initial?.terrain} /></label><label className={fieldClass} htmlFor="aos-army-notes"><span className="font-medium">Army notes</span><textarea id="aos-army-notes" name="notes" maxLength={4000} className={`${inputClass} h-24 py-2`} defaultValue={initial?.notes} placeholder="Battle traits and campaign notes" /></label></div></details>
    {error && <p role="alert" className="text-sm text-danger-fg">{error}</p>}
    <Button disabled={busy} type="submit">{busy ? 'Saving…' : initial ? 'Save army' : 'Create army'}</Button>
  </form>;
}

export interface UnitEditorProps {
  army: Army;
  initial?: Unit;
  regiment?: number;
  preset?: Profile;
  busy: boolean;
  onSave: (unit: Unit) => void;
}

export function UnitEditor({ initial, regiment = 1, preset, busy, onSave }: UnitEditorProps) {
  const initialDraft = initial as UnitDraft | undefined;
  const [name, setName] = useState(initial?.name ?? preset?.name ?? '');
  const [error, setError] = useState('');
  const [legends, setLegends] = useState(Boolean(preset?.legends));
  const total = useMemo(() => numberValue(String(initial?.points ?? preset?.points ?? 0)), [initial?.points, preset?.points]);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const unitName = name.trim();
    if (!unitName) return setError('Choose a warscroll or enter a unit name.');
    const points = numberValue(data.get('points'), preset?.points ?? 0);
    const models = numberValue(data.get('models'), preset?.size ?? 1);
    setError('');
    onSave({
      id: initial?.id ?? newId(), name: unitName,
      points, size: models, hero: preset?.hero ?? initial?.hero ?? false, unique: preset?.unique ?? initial?.unique ?? false,
      legends, reinforced: data.get('reinforced') === 'on', regiment: numberValue(data.get('regiment'), regiment),
      leader: data.get('leader') === 'on', trait: String(data.get('trait') ?? '').trim(), artefact: String(data.get('artefact') ?? '').trim(),
      notes: String(data.get('notes') ?? '').trim()
    });
  };
  return <form className="grid gap-4 text-sm text-body" onSubmit={submit} data-testid="aos-unit-editor">
    <div className="flex items-center justify-between gap-3"><div><p className="type-label">{preset?.name ? 'Warscroll preset' : 'Custom unit'}</p><p className="text-lg font-bold text-foreground">{total} points</p></div><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={legends} onChange={(event) => setLegends(event.target.checked)} /> Legends</label></div>
    <label className={fieldClass} htmlFor="aos-unit-name"><span className="font-medium">Unit name</span><input id="aos-unit-name" className={inputClass} value={name} onChange={(event) => setName(event.target.value)} maxLength={200} required list="aos-unit-presets" placeholder="Search warscrolls or enter a custom unit" /><datalist id="aos-unit-presets">{preset?.name && <option value={preset.name} />}</datalist></label>
    <label className={fieldClass} htmlFor="aos-unit-regiment"><span className="font-medium">Regiment</span><input id="aos-unit-regiment" name="regiment" type="number" min="0" max="20" className={inputClass} defaultValue={initialDraft?.regiment ?? regiment} /></label>
    <div className="grid grid-cols-2 gap-3"><label className={fieldClass} htmlFor="aos-unit-points"><span className="font-medium">Points</span><input id="aos-unit-points" name="points" type="number" min="0" max="999999" className={inputClass} defaultValue={initial?.points ?? preset?.points ?? 0} /></label><label className={fieldClass} htmlFor="aos-unit-models"><span className="font-medium">Models</span><input id="aos-unit-models" name="models" type="number" min="1" max="999" className={inputClass} defaultValue={initial?.size ?? preset?.size ?? 1} /></label></div>
    <div className="flex flex-wrap gap-4"><label className="flex items-center gap-2"><input name="leader" type="checkbox" defaultChecked={initialDraft?.leader} /> Leader</label><label className="flex items-center gap-2"><input name="reinforced" type="checkbox" defaultChecked={initialDraft?.reinforced} /> Reinforced</label></div>
    <div className="grid grid-cols-2 gap-3"><label className={fieldClass} htmlFor="aos-unit-trait"><span className="font-medium">Command trait</span><input id="aos-unit-trait" name="trait" className={inputClass} defaultValue={initialDraft?.trait} /></label><label className={fieldClass} htmlFor="aos-unit-artefact"><span className="font-medium">Artefact</span><input id="aos-unit-artefact" name="artefact" className={inputClass} defaultValue={initialDraft?.artefact} /></label></div>
    <label className={fieldClass} htmlFor="aos-unit-notes"><span className="font-medium">Unit notes</span><textarea id="aos-unit-notes" name="notes" maxLength={4000} className={`${inputClass} h-20 py-2`} defaultValue={initial?.notes} placeholder="Loadout or model notes" /></label>
    {error && <p role="alert" className="text-sm text-danger-fg">{error}</p>}
    <Button disabled={busy} type="submit">{busy ? 'Saving…' : initial ? 'Save unit' : 'Add unit'}</Button>
  </form>;
}
