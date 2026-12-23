import { useRef, useState } from 'react';
import { ArrowRight, Check, ChevronRight, Download, RotateCcw, Save, Upload } from 'lucide-react';
import { slugify } from '@depot/core/utils/slug';
import AppLayout from '@/components/layout';
import { Button, Search, SelectField } from '@/components/ui';
import { Link } from '@/lib/navigation';
import { downloadFile, readJsonFile } from '@/utils/file';
import { AssignedSymbol, DefaultModelGlyph } from '@/unit-art/model-glyph';
import { orkGlyphRoles } from '@/unit-art/ork-glyph';
import { DefaultWeaponIcon } from './weapon-icon';
import { byValue, choices, parseAssignments, roleName, useAssignments, type Assignments } from './assignments';
import catalogue from './catalogue.json';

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
const normalize = (text: string) => text.toLowerCase().replace(/[’']/g, '').trim();

export function SymbolSettingsLink() {
  return (
    <Link to="/settings/symbols" className="surface-card focus-ring-primary flex items-center gap-3 p-4 hover:border-border-strong">
      <span className="grid size-12 shrink-0 place-items-center rounded-md bg-surface-muted text-accent">
        <AssignedSymbol value="glyph:bad-moons:0" size={34} />
      </span>
      <span className="flex flex-1 flex-col gap-1">
        <strong className="text-foreground">Symbol assignments</strong>
        <span className="text-sm text-muted">Customize Ork model and weapon icons</span>
      </span>
      <ChevronRight size={18} className="text-muted" />
    </Link>
  );
}

function Preview({ group, name, value }: { group: Group; name: string; value?: string }) {
  if (value) return <AssignedSymbol value={value} size={30} />;
  if (group === 'models') return <DefaultModelGlyph faction="orks" role={name} size={30} />;
  const kind = (catalogue.weapons as Record<string, string>)[name];
  return <DefaultWeaponIcon name={name} kind={kind === 'melee' ? 'melee' : 'ranged'} />;
}

export default function SymbolEditor() {
  const { data, loading, etag, save } = useAssignments();
  const [draft, setDraft] = useState<Assignments | null>(null);
  const [group, setGroup] = useState<Group>('models');
  const [selection, setSelection] = useState('boy');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [customOnly, setCustomOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const current = draft ?? data;
  const custom = current[group];
  const targets = new Map(group === 'models' ? models : weapons);
  for (const key of Object.keys(custom)) {
    if (!targets.has(key)) targets.set(key, group === 'models' ? roleName(key) : key);
  }
  const rows = [...targets].filter(([key, name]) =>
    (!customOnly || Object.hasOwn(custom, key)) && normalize(name).includes(normalize(query))
  ).sort((a, b) => a[1].localeCompare(b[1]));
  const matches = choices.filter((item) => (!category || item.category === category) &&
    normalize(item.label + ' ' + item.meaning).includes(normalize(search)));
  const selected = rows.some(([key]) => key === selection) ? selection : rows[0]?.[0] ?? '';
  const name = targets.get(selected);
  const value = custom[selected];
  const changed = JSON.stringify(parseAssignments(current)) !== JSON.stringify(parseAssignments(data));

  function assign(symbol?: string) {
    const next = { ...custom };
    if (symbol) next[selected] = symbol;
    else delete next[selected];
    setDraft({ ...current, [group]: next });
    setMessage('');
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
        <div className="grid min-w-0 gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <section className="surface-card flex min-w-0 flex-col gap-2 p-3" aria-label="Assignment targets">
            <div className="flex rounded-md bg-surface-muted p-1">
              {(['models', 'weapons'] as const).map((key) => (
                <button key={key} aria-pressed={group === key}
                  className="focus-ring-primary min-h-10 flex-1 cursor-pointer rounded-sm text-sm font-semibold capitalize text-muted aria-pressed:bg-surface-card aria-pressed:text-accent"
                  onClick={() => {
                    setGroup(key);
                    setSelection(key === 'models' ? 'boy' : 'shoota');
                    setQuery('');
                    setCustomOnly(false);
                  }}>{key}</button>
              ))}
            </div>
            <input className="input-base focus-ring-primary" type="search" placeholder={`Find ${group}`}
              aria-label={`Find ${group}`} value={query} onChange={(e) => setQuery(e.target.value)} />
            <label className="flex items-center gap-2 py-1 text-sm text-muted">
              <input type="checkbox" checked={customOnly} onChange={(e) => setCustomOnly(e.target.checked)} />
              Customized only ({Object.keys(custom).length})
            </label>
            <div key={group + query + customOnly} className="flex max-h-40 flex-col overflow-y-auto lg:max-h-[52vh]">
              {!rows.length && <p className="p-2 text-sm text-muted">No matching {group}.</p>}
              {rows.map(([key, label]) => (
                <button key={key} aria-pressed={selected === key} onClick={() => setSelection(key)}
                  className="focus-ring-primary flex shrink-0 cursor-pointer items-center gap-3 rounded-sm p-2 text-left text-sm text-body hover:bg-surface-soft aria-pressed:bg-surface-muted aria-pressed:text-accent">
                  <span className="grid w-10 shrink-0 place-items-center"><Preview group={group} name={label} value={custom[key]} /></span>
                  <span className="flex-1 [overflow-wrap:anywhere]">{label}</span>
                  {custom[key] && <Check size={14} aria-label="Customized" />}
                </button>
              ))}
            </div>
          </section>
          {name && <section aria-label="Choose symbol" className="surface-card flex min-w-0 flex-col gap-3 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex shrink-0 items-center gap-2 text-muted">
                  <Preview group={group} name={name} />
                  <ArrowRight size={16} />
                  <span className="grid min-h-12 min-w-12 place-items-center rounded-md bg-surface-muted text-accent">
                    <Preview group={group} name={name} value={value} />
                  </span>
                </span>
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <h2 className="font-bold text-foreground">{name}</h2>
                  <p className="text-sm text-muted">{byValue.get(value)?.label ?? 'Default symbol'}</p>
                </div>
              </div>
              <Button size="sm" variant="ghost" disabled={!value} onClick={() => assign()}><RotateCcw size={14} />Reset</Button>
            </div>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_11rem]">
              <Search label="Search symbols" placeholder="Search symbols or meanings" value={search} onChange={setSearch} clearable />
              <SelectField aria-label="Symbol category" options={categories} value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
            <div key={category + search} className="grid max-h-[55vh] grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2 overflow-y-auto p-1">
              {!matches.length && <p className="col-span-full text-sm text-muted">No matching symbols.</p>}
              {matches.map((item) => (
                <button key={item.value} aria-pressed={item.value === value} aria-label={item.label}
                  title={item.meaning} onClick={() => assign(item.value)}
                  className="focus-ring-primary relative flex cursor-pointer flex-col items-center gap-1 rounded-md border border-border-subtle p-3 text-foreground hover:bg-surface-muted aria-pressed:border-border-strong aria-pressed:bg-surface-muted aria-pressed:text-accent">
                  {item.value === value && <Check className="absolute right-2 top-2" size={16} />}
                  <AssignedSymbol value={item.value} size={40} />
                  <span className="text-sm font-semibold">{item.label}</span>
                  <span className="text-xs text-muted">{item.meaning}</span>
                </button>
              ))}
            </div>
          </section>}
        </div>
      </fieldset>
    </AppLayout>
  );
}
