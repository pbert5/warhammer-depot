import { useRef, useState } from 'react';
import { ArrowRight, Check, ChevronRight, Download, RotateCcw, Save, Upload } from 'lucide-react';
import { useSettingsContext } from '@/contexts/settings/context';
import { slugify } from '@depot/core/utils/slug';
import AppLayout from '@/components/layout';
import { Button, Search, SelectField, ToggleSwitch } from '@/components/ui';
import { Link } from '@/lib/navigation';
import { downloadFile, readJsonFile } from '@/utils/file';
import { AssignedSymbol, AssignedSymbols, DefaultModelGlyph, defaultsToGroupSymbol } from '@/unit-art/model-glyph';
import { orkGlyphRoles } from '@/unit-art/ork-glyph';
import { orkModelAssignment, orkModelKeys } from '@/unit-art/ork-model-names';
import { DefaultWeaponIcon } from './weapon-icon';
import { aeldariWeaponSymbol } from './aeldari-defaults';
import { byValue, defaultSymbol, symbolGroups, parseAssignments, roleName, useAssignments, type Assignments, type SymbolAssignment } from './assignments';
import catalogue from './catalogue.json';
import drukhariSymbols from './drukhari-symbols.json';
import { canUseDrukhariSymbol, defaultDrukhariSymbol, getDrukhariSymbol, isSharedDrukhariTransport } from './drukhari-defaults';

type Group = 'models' | 'weapons';
const categories = [
  { value: '', label: 'All symbols' },
  { value: 'clans and groups', label: 'Clans and groups' },
  { value: 'glyphs', label: 'Glyphs' },
  { value: 'runes', label: 'Runes and numerals' },
  { value: 'models', label: 'Model icons' }
];
const models = new Map(orkGlyphRoles.flatMap(([, roles]) =>
  roles.map((role) => [role, roleName(role)] as const)
));
for (const name of catalogue.models) models.set(slugify(name), name);
const weapons = new Map(Object.keys(catalogue.weapons).map((name) => [name.toLowerCase(), name]));
const aeldariWeapons = new Map(Object.entries(catalogue.aeldariWeapons).filter(([name]) => aeldariWeaponSymbol(name)));
for (const name of aeldariWeapons.keys()) {
  if (!weapons.has(name.toLowerCase())) weapons.set(name.toLowerCase(), name);
}
const normalize = (text: string) => text.toLowerCase().replace(/[’']/g, '').trim();
type Unit = (typeof catalogue.units)[number];
const orksByModel = new Map<string, Unit[]>();
for (const unit of catalogue.units) {
  if (unit.factionName !== 'Orks') continue;
  const [key] = orkModelKeys(slugify(unit.name));
  const units = orksByModel.get(key) ?? [];
  units.push(unit);
  orksByModel.set(key, units);
}
const factions = [...new Set(catalogue.units.map((unit) => unit.factionName))].sort();
const factionOptions = factions.map((name) => ({ value: name, label: name }));

export function SymbolSettingsLink() {
  const { settings, updateSettings } = useSettingsContext();
  return (
    <div className="surface-card flex flex-col gap-3 p-4">
      <Link to="/settings/symbols" className="focus-ring-primary rounded-md flex min-w-0 items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-md bg-surface-muted text-accent">
          <AssignedSymbol value="glyph:bad-moons:0" size={34} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <strong className="text-foreground">Symbol assignments</strong>
          <span className="text-sm text-muted">Customize model and weapon icons</span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-muted" />
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3">
        <div className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground">
          <span>Color symbols</span>
          <span className="flex items-center gap-1.5 rounded-full bg-surface-muted px-2 py-1 text-muted" aria-hidden="true">
            <AssignedSymbol value="glyph:bad-moons:0" size={22} />
            <AssignedSymbol value="glyph:evil-sunz:0" size={22} />
            <AssignedSymbol value="glyph:deathskullz:0" size={22} />
          </span>
        </div>
        <ToggleSwitch label="" ariaLabel="Color symbols" enabled={!!settings.colorSymbols} onChange={(enabled) => void updateSettings({ ...settings, colorSymbols: enabled })} />
      </div>
    </div>
  );
}

function Preview({ group, name, value, faction = 'orks' }: {
  group: Group; name: string; value?: SymbolAssignment; faction?: string;
}) {
  const orkKind = (catalogue.weapons as Record<string, string>)[name];
  const aeldariKind = aeldariWeapons.get(name)?.kind;
  const kind = orkKind ?? aeldariKind;
  return (
    <AssignedSymbols value={value} size={30} renderDefault={(size) => group === 'models'
      ? <DefaultModelGlyph faction={faction} role={name} size={size} />
      : <DefaultWeaponIcon name={name} faction={!orkKind && aeldariKind ? 'aeldari' : undefined}
          kind={kind === 'melee' ? 'melee' : 'ranged'} />}
    />
  );
}

function UnitGroupToggle({ unit, override, onChange }: {
  unit: Unit;
  override?: boolean;
  onChange: (id: string, grouped: boolean | undefined) => void;
}) {
  return (
    <div role="group" aria-label={unit.sourceLabel ? `${unit.name} · ${unit.sourceLabel}` : unit.name}
      className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-surface-muted p-2">
      <ToggleSwitch label="Show as a group"
        enabled={override ?? defaultsToGroupSymbol(unit.id)} onChange={(enabled) => onChange(unit.id, enabled)} />
      <span className="text-sm text-muted">{unit.name}{unit.sourceLabel && ` · ${unit.sourceLabel}`}</span>
      {override !== undefined && (
        <Button variant="ghost" size="sm" onClick={() => onChange(unit.id, undefined)}>Use automatic</Button>
      )}
    </div>
  );
}

function DrukhariSymbolPicker({ name, value: saved, onChange }: {
  name: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
}) {
  const transport = isSharedDrukhariTransport(name);
  const fallback = defaultDrukhariSymbol(name);
  if (!fallback && !transport) return null;
  const value = saved && canUseDrukhariSymbol(name, saved) ? saved : undefined;
  const active = getDrukhariSymbol(value ?? fallback ?? '');
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted">{active?.label ?? 'Drukhari faction symbol'}</p>
      {transport && <p className="text-sm text-muted">Choose the owner’s or passengers’ branch. This choice applies to every {name}.</p>}
      <div role="group" aria-label="Drukhari insignia" className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" aria-pressed={!value} onClick={() => onChange(undefined)}>
          Use automatic
        </Button>
        {Object.entries(drukhariSymbols).filter(([id]) => canUseDrukhariSymbol(name, id)).map(([id, { label, meaning }]) => (
          <Button key={id} size="sm" variant="secondary" aria-pressed={value === id}
            className="h-auto min-h-9 whitespace-normal" title={meaning}
            onClick={() => onChange(id)}>
            <DefaultModelGlyph faction="drukhari" role={name} drukhariSymbol={id} size={20} />
            {label}
          </Button>
        ))}
      </div>
      <a href="https://spalanz.com/2018/01/25/dark-eldar-transfers/" className="w-fit text-sm text-accent underline">
        Drukhari transfer sheet guide
      </a>
    </div>
  );
}

export default function SymbolEditor() {
  const { data, loading, etag, save } = useAssignments();
  const [draft, setDraft] = useState<Assignments | null>(null);
  const [group, setGroup] = useState<Group>('models');
  const [faction, setFaction] = useState('Orks');
  const [selection, setSelection] = useState('boy');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [customOnly, setCustomOnly] = useState(false);
  const [secondTarget, setSecondTarget] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const current = draft ?? data;
  const custom = current[group];
  const unitLayoutsOnly = group === 'models' && faction !== 'Orks';
  const factionSlug = slugify(faction);
  const drukhariModels = group === 'models' && factionSlug === 'drukhari';
  const targets = new Map(group === 'models' ? models : weapons);
  for (const key of Object.keys(custom)) {
    if (!targets.has(key)) targets.set(key, group === 'models' ? roleName(key) : key);
  }
  const targetKeys = new Set([...targets.keys()].map((key) => group === 'models' ? orkModelKeys(key)[0] : key));
  const entries = unitLayoutsOnly
    ? catalogue.units.filter((unit) => unit.factionName === faction).map((unit) => ({
        key: unit.id, keys: [unit.id], label: unit.name, aliases: unit.sourceLabel ? [unit.sourceLabel] : [],
        value: undefined, mixed: false, units: [unit], customized: current.unitGroups?.[unit.id] !== undefined ||
          (drukhariModels && Boolean(current.drukhariModels?.[slugify(unit.name)]))
      }))
    : [...targetKeys].map((key) => {
        const keys = group === 'models' ? orkModelKeys(key) : [key];
        const [label, ...aliases] = keys.map((alias) => targets.get(alias) ?? roleName(alias));
        const value = group === 'models' ? orkModelAssignment(custom, key) : custom[key];
        const mixed = new Set(keys.filter((alias) => custom[alias]).map((alias) => JSON.stringify(custom[alias]))).size > 1;
        const units = group === 'models' ? orksByModel.get(key) ?? [] : [];
        const customized = Boolean(value) || units.some((unit) => current.unitGroups?.[unit.id] !== undefined);
        return { key, keys, label, aliases, value, mixed, units, customized };
      });
  const rows = entries.filter(({ label, aliases, customized }) =>
    (!customOnly || customized) && [label, ...aliases].some((name) => normalize(name).includes(normalize(query)))
  ).sort((a, b) => a.label.localeCompare(b.label));
  const symbolQuery = normalize(search);
  const matches = symbolGroups.filter((item) => (!category || item.category === category) &&
    (normalize(`${item.label} ${item.meaning}`).includes(symbolQuery) ||
      item.options.some((option) => normalize(`${option.label} ${item.meaning}`).includes(symbolQuery))));
  const selected = rows.find(({ key }) => key === selection) ?? rows[0];
  const value = selected?.mixed ? undefined : selected?.value;
  const [first, second] = typeof value === 'string' ? [value] : value ?? [];
  const firstLabel = first && first !== defaultSymbol ? byValue.get(first)?.label : 'Default symbol';
  const symbolLabel = second ? `${firstLabel} + ${byValue.get(second)?.label}` : firstLabel;
  const target = selected ? `${group}:${selected.key}` : '';
  const editingSecond = Boolean(selected && !selected.mixed && secondTarget === target);
  const activeSymbol = editingSecond ? second : first;
  const changed = JSON.stringify(parseAssignments(current)) !== JSON.stringify(parseAssignments(data));

  function assign(symbol?: SymbolAssignment) {
    if (!selected) return;
    const next = { ...custom };
    for (const key of selected.keys) delete next[key];
    if (symbol) next[selected.key] = symbol;
    setDraft({ ...current, [group]: next });
    setMessage('');
  }

  function setUnitGroup(id: string, grouped: boolean | undefined) {
    const unitGroups = { ...current.unitGroups };
    if (grouped === undefined) delete unitGroups[id];
    else unitGroups[id] = grouped;
    setDraft({ ...current, unitGroups });
    setMessage('');
  }

  function setDrukhariSymbol(name: string, symbol: string | undefined) {
    const key = slugify(name);
    const next = { ...current.drukhariModels };
    if (symbol === undefined) delete next[key];
    else next[key] = symbol;
    setDraft({ ...current, drukhariModels: next });
    setMessage('');
  }

  function chooseSymbol(symbol: string) {
    if (editingSecond) assign([first ?? defaultSymbol, symbol]);
    else assign(second ? [symbol, second] : symbol);
  }

  function selectFirst() {
    setSecondTarget('');
  }

  async function persist() {
    setBusy(true);
    try {
      await save(current);
      setDraft(null);
      setMessage('Saved to data/symbols/assignments.json');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Save failed. Retry or export JSON.');
    } finally {
      setBusy(false);
    }
  }

  async function loadFile(input: File) {
    setBusy(true);
    try {
      const imported = parseAssignments(await readJsonFile(input));
      setDraft(imported);
      setMessage('Imported as a draft. Saving will replace the shared assignments.');
    } catch {
      setMessage('Could not import this file. Choose a valid assignments JSON file.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppLayout title="Symbol assignments" back={{ to: '/settings', label: 'Settings' }}>
      <fieldset disabled={loading || busy} className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Symbol assignments</h1>
            <p className="text-sm text-muted">Shared across profiles. Weapon changes apply to matching names in every faction.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input hidden ref={file} type="file" accept=".json,application/json" aria-label="Assignments file"
              onChange={(event) => {
                const input = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (input) void loadFile(input);
              }} />
            <Button variant="secondary" onClick={() => file.current?.click()}><Upload size={16} />Import</Button>
            <Button variant="secondary" onClick={() => downloadFile('assignments.json', JSON.stringify(parseAssignments(current), null, 2) + '\n')}>
              <Download size={16} />Export JSON
            </Button>
            <Button disabled={!changed || !etag} onClick={persist}><Save size={16} />Save to repo</Button>
          </div>
        </div>
        <div role="status" className="flex flex-wrap items-center gap-2 text-sm text-muted">
          {message || (loading ? 'Loading assignments…' : !etag ? 'Repo unavailable. Export JSON to keep edits.' :
            changed ? 'Unsaved changes' : 'data/symbols/assignments.json')}
          {changed && <Button variant="ghost" size="sm" onClick={() => { setDraft(null); setMessage(''); }}>Discard changes</Button>}
        </div>
        <div className="flex max-w-96 rounded-md bg-surface-muted p-1" role="group" aria-label="Assignment type">
          {(['models', 'weapons'] as const).map((key) => (
            <button key={key} type="button" aria-pressed={group === key}
              className="focus-ring-primary min-h-10 flex-1 cursor-pointer rounded-sm text-sm font-semibold capitalize text-muted aria-pressed:bg-surface-card aria-pressed:text-accent"
              onClick={() => {
                setGroup(key);
                setSelection(key === 'weapons' ? 'shoota' : 'boy');
                selectFirst();
                setQuery('');
                setCustomOnly(false);
              }}>{key}</button>
          ))}
        </div>
        <div className="grid min-w-0 gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <section className="surface-card flex min-w-0 flex-col gap-2 p-3" aria-label="Assignment targets">
            {group === 'models' && (
              <SelectField aria-label="Model faction" options={factionOptions} value={faction}
                onChange={(event) => { setFaction(event.target.value); setQuery(''); selectFirst(); }} />
            )}
            <input className="input-base focus-ring-primary" type="search" placeholder={`Find ${group}`}
              aria-label={`Find ${group}`} value={query} onChange={(e) => { setQuery(e.target.value); selectFirst(); }} />
            <label className="flex items-center gap-2 py-1 text-sm text-muted">
              <input type="checkbox" checked={customOnly} onChange={(e) => setCustomOnly(e.target.checked)} />
              Customized only ({entries.filter(({ customized }) => customized).length})
            </label>
            <div key={group + query + customOnly} className="flex max-h-40 flex-col overflow-y-auto lg:max-h-[52vh]">
              {!rows.length && <p className="p-2 text-sm text-muted">No matching {group}.</p>}
              {rows.map(({ key, label, aliases, value, mixed, customized }) => (
                <button key={key} aria-pressed={selected?.key === key} onClick={() => { setSelection(key); selectFirst(); }}
                  className="focus-ring-primary flex shrink-0 cursor-pointer items-center gap-3 rounded-sm p-2 text-left text-sm text-body hover:bg-surface-soft aria-pressed:bg-surface-muted aria-pressed:text-accent">
                  <span className="grid min-w-10 shrink-0 place-items-center">
                    {drukhariModels ? (
                      <DefaultModelGlyph faction="drukhari" role={label} size={30}
                        drukhariSymbol={current.drukhariModels?.[slugify(label)]} />
                    ) : <Preview group={group} name={label} faction={factionSlug} value={mixed ? undefined : value} />}
                  </span>
                  <span className="flex-1 [overflow-wrap:anywhere]">
                    {label}
                    {aliases.length > 0 && <span className="block text-xs text-muted">{aliases.join(', ')}</span>}
                  </span>
                  {customized && <Check size={14} aria-label="Customized" />}
                </button>
              ))}
            </div>
          </section>
          {selected && <section aria-label={unitLayoutsOnly ? 'Unit symbol' : 'Choose symbol'} className="surface-card flex min-w-0 flex-col gap-3 p-3">
            {unitLayoutsOnly ? <h2 className="font-bold text-foreground">{selected.label}</h2> : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex shrink-0 items-center gap-2 text-muted">
                    <Preview group={group} name={selected.label} />
                    <ArrowRight size={16} />
                    <span className="grid min-h-12 min-w-12 place-items-center rounded-md bg-surface-muted text-accent">
                      <Preview group={group} name={selected.label} value={value} />
                    </span>
                  </span>
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <h2 className="font-bold text-foreground">{selected.label}</h2>
                    <p className="text-sm text-muted">
                      {selected.mixed ? 'Multiple saved symbols' : symbolLabel || 'Default symbol'}
                    </p>
                  </div>
                </div>
                <Button size="sm" variant="ghost" disabled={!selected.value} onClick={() => { assign(); selectFirst(); }}><RotateCcw size={14} />Reset</Button>
              </div>
            )}
            {drukhariModels && <DrukhariSymbolPicker name={selected.label}
              value={current.drukhariModels?.[slugify(selected.label)]}
              onChange={(symbol) => setDrukhariSymbol(selected.label, symbol)} />}
            {selected.units.map((unit) => (
              <UnitGroupToggle key={unit.id} unit={unit} override={current.unitGroups?.[unit.id]} onChange={setUnitGroup} />
            ))}
            {!unitLayoutsOnly && <>
              {!selected.mixed && (
                <div role="group" aria-label="Symbol slots" className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" className="aria-pressed:border-border-strong aria-pressed:text-accent"
                    aria-pressed={!editingSecond} onClick={selectFirst}>
                    First symbol
                  </Button>
                  <Button size="sm" variant="secondary" className="aria-pressed:border-border-strong aria-pressed:text-accent"
                    aria-pressed={editingSecond} onClick={() => setSecondTarget(target)}>
                    {second ? 'Second symbol' : 'Add second symbol'}
                  </Button>
                  {second && <Button size="sm" variant="ghost" onClick={() => { assign(first === defaultSymbol ? undefined : first); selectFirst(); }}>
                    Remove second symbol
                  </Button>}
                </div>
              )}
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_11rem]">
                <Search label="Search symbols" placeholder="Search symbols or meanings" value={search} onChange={setSearch} clearable />
                <SelectField aria-label="Symbol category" options={categories} value={category} onChange={(e) => setCategory(e.target.value)} />
              </div>
              <div key={category + search} className="grid max-h-[55vh] grid-cols-[repeat(auto-fill,minmax(min(100%,16.5rem),1fr))] gap-2 overflow-y-auto p-1">
                {!matches.length && <p className="col-span-full text-sm text-muted">No matching symbols.</p>}
                {matches.map((item) => (
                  <div key={item.id} role="group" aria-label={item.label} className="flex min-w-0 flex-col items-start gap-2 rounded-md border border-border-subtle p-3">
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">{item.label}</h3>
                      {item.meaning && <p className="text-xs text-muted">{item.meaning}</p>}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {item.options.map((option) => (
                        <button key={option.value} type="button" aria-pressed={option.value === activeSymbol} aria-label={option.label}
                          title={option.label} onClick={() => chooseSymbol(option.value)}
                          className="focus-ring-primary relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-md border border-border-subtle text-foreground hover:bg-surface-muted aria-pressed:border-border-strong aria-pressed:bg-surface-muted aria-pressed:text-accent">
                          <AssignedSymbol value={option.value} size={30} />
                          {option.value === activeSymbol && <Check aria-hidden="true" className="absolute right-0.5 top-0.5" size={12} />}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>}
          </section>}
        </div>
      </fieldset>
    </AppLayout>
  );
}
