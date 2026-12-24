import { useMemo, useState, type ReactNode } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Alert, Button, Card, SectionHeader, Sheet, Tag } from '@/components/ui';
import catalogue from './catalogue.json';
import { createId as newId } from '@/utils/id';
import { armyPoints, detachmentPoints, type EpicArmy, type EpicDetachment, type EpicEntry } from './epic-model';

type EditorProps = { army: EpicArmy; busy: boolean; save: (next: EpicArmy) => Promise<boolean>; error: string };
type Panel =
  | { kind: 'detachment'; detachment?: EpicDetachment; template?: string }
  | { kind: 'entry'; detachment: EpicDetachment; entry?: EpicEntry }
  | { kind: 'remove-detachment'; detachment: EpicDetachment };

const input = 'input-base w-full';
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
const clean = (value: unknown, max: number) => String(value ?? '').trim().slice(0, max);
const catalogueDetachments = catalogue.detachments as Array<{
  id: string; faction: string; name: string; url: string;
  entries: Array<{ name: string; role: string; points: number }>;
}>;

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="grid min-w-0 gap-1 text-sm font-medium text-body"><span>{label}</span>{children}{hint && <span className="text-xs font-normal text-muted">{hint}</span>}</label>;
}

function EntryForm({ initial, busy, onCancel, onSave }: { initial?: EpicEntry; busy: boolean; onCancel: () => void; onSave: (entry: EpicEntry) => Promise<void> }) {
  return <form className="grid gap-4 text-sm" onSubmit={(event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget); const value = (name: string) => data.get(name);
    void onSave({ id: initial?.id ?? newId(), name: clean(value('name'), 100), role: clean(value('role'), 60), quantity: clamp(Number(value('quantity')), 1, 999), points: clamp(Number(value('points')), 0, 999999), notes: clean(value('notes'), 4000) });
  }}>
    <Field label="Unit name"><input className={input} name="name" required maxLength={100} defaultValue={initial?.name} autoFocus /></Field>
    <div className="grid grid-cols-2 gap-3">
      <Field label="Role"><input className={input} name="role" maxLength={60} defaultValue={initial?.role} placeholder="Core, support…" /></Field>
      <Field label="Points each"><input className={input} name="points" type="number" required min="0" max="999999" defaultValue={initial?.points ?? 0} /></Field>
    </div>
    <Field label="Quantity"><input className={input} name="quantity" type="number" required min="1" max="999" defaultValue={initial?.quantity ?? 1} /></Field>
    <Field label="Notes"><textarea className={`${input} h-24 py-2`} name="notes" maxLength={4000} defaultValue={initial?.notes} placeholder="Unit options, reminders or composition" /></Field>
    <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? 'Saving…' : initial ? 'Save unit' : 'Add unit'}</Button></div>
  </form>;
}

function DetachmentForm({ initial, template = '', army, busy, onCancel, onSave }: { initial?: EpicDetachment; template?: string; army: EpicArmy; busy: boolean; onCancel: () => void; onSave: (detachment: EpicDetachment) => Promise<void> }) {
  const [selectedTemplate, setSelectedTemplate] = useState(initial?.template ?? template);
  const selected = catalogueDetachments.find((d) => d.id === selectedTemplate);
  const [entries, setEntries] = useState<EpicEntry[]>(() => initial?.entries ?? (catalogueDetachments.find((d) => d.id === template)?.entries ?? []).map((item) => ({ ...item, id: newId(), quantity: 1, notes: '' })));
  const [entryPanel, setEntryPanel] = useState<EpicEntry | 'new' | undefined>();
  const [entryBusy, setEntryBusy] = useState(false);
  const [entryError, setEntryError] = useState('');
  const total = entries.reduce((sum, item) => sum + item.quantity * item.points, 0);
  const setPreset = (id: string) => {
    setSelectedTemplate(id);
    const preset = catalogueDetachments.find((d) => d.id === id);
    if (preset && entries.length === 0) setEntries(preset.entries.map((item) => ({ ...item, id: newId(), quantity: 1, notes: '' })));
  };
  const entrySave = async (entry: EpicEntry) => { setEntryBusy(true); setEntryError(''); try { setEntries((current) => entryPanel === 'new' ? [...current, entry] : current.map((item) => item.id === entry.id ? entry : item)); setEntryPanel(undefined); } catch { setEntryError('Unable to update this unit.'); } finally { setEntryBusy(false); } };
  return <>
    <form className="grid gap-4 text-sm" onSubmit={(event) => {
      event.preventDefault(); const data = new FormData(event.currentTarget); const value = (name: string) => data.get(name);
      void onSave({ id: initial?.id ?? newId(), name: clean(value('name'), 100), template: selectedTemplate, notes: clean(value('notes'), 4000), entries });
    }}>
      <Field label="Detachment name"><input className={input} name="name" required maxLength={100} defaultValue={initial?.name} autoFocus placeholder="1st Company" /></Field>
      <Field label="Detachment template" hint="Choose a reference template to prefill units, or keep Custom.">
        <select className={input} value={selectedTemplate} onChange={(event) => setPreset(event.target.value)}>
          <option value="">Custom detachment</option>
          {catalogueDetachments.filter((d) => !d.faction || d.faction.toLowerCase() === army.faction.toLowerCase()).map((d) => <option value={d.id} key={d.id}>{d.name}</option>)}
        </select>
      </Field>
      {selected && <p className="text-xs text-muted">Reference: {selected.name}{selected.url ? ` · ${selected.url}` : ''}</p>}
      <Field label="Notes"><textarea className={`${input} h-20 py-2`} name="notes" maxLength={4000} defaultValue={initial?.notes} placeholder="Battle plan or formation notes" /></Field>
      <div className="grid gap-2 border-t border-border-subtle pt-3">
        <div className="flex items-center justify-between gap-2"><SectionHeader title="Units" count={entries.length} /><span className="font-mono text-sm font-bold text-accent">{total.toLocaleString()} pts</span></div>
        {entries.length === 0 && <p className="text-sm text-muted">No units yet. Add a reference unit or enter one manually.</p>}
        {entries.map((entry) => <div key={entry.id} className="flex min-w-0 items-start gap-2 rounded-sm border border-border-subtle bg-surface-soft p-2">
          <div className="min-w-0 flex-1"><p className="font-bold text-foreground">{entry.quantity}× {entry.name}</p><p className="text-xs text-muted">{[entry.role, `${(entry.quantity * entry.points).toLocaleString()} pts`].filter(Boolean).join(' · ')}</p>{entry.notes && <p className="mt-1 whitespace-pre-wrap text-xs text-body">{entry.notes}</p>}</div>
          <Button type="button" size="sm" variant="secondary" aria-label={`Edit ${entry.name}`} onClick={() => setEntryPanel(entry)}><Pencil size={14} /></Button>
          <Button type="button" size="sm" variant="ghost" aria-label={`Remove ${entry.name}`} onClick={() => setEntries((current) => current.filter((item) => item.id !== entry.id))}><Trash2 size={14} /></Button>
        </div>)}
        <Button type="button" variant="secondary" onClick={() => { setEntryError(''); setEntryPanel('new'); }}><Plus size={16} />Add unit manually</Button>
      </div>
      <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? 'Saving…' : initial ? 'Save detachment' : 'Add detachment'}</Button></div>
    </form>
    {entryPanel && <Sheet open title={entryPanel === 'new' ? 'Add unit' : 'Edit unit'} onClose={() => !entryBusy && setEntryPanel(undefined)}>
      {entryError && <Alert role="alert" variant="error" title="Unit"><p className="text-sm">{entryError}</p></Alert>}
      <EntryForm initial={entryPanel === 'new' ? undefined : entryPanel} busy={entryBusy} onCancel={() => setEntryPanel(undefined)} onSave={entrySave} />
    </Sheet>}
  </>;
}

export default function ArmyEditor({ army, busy, save, error }: EditorProps) {
  const [panel, setPanel] = useState<Panel>();
  const [saveError, setSaveError] = useState('');
  const [presetSearch, setPresetSearch] = useState('');
  const total = armyPoints(army); const over = army.budget > 0 && total > army.budget;
  const filteredPresets = useMemo(() => catalogueDetachments.filter((d) => (!d.faction || d.faction.toLowerCase() === army.faction.toLowerCase()) && d.name.toLowerCase().includes(presetSearch.toLowerCase())), [army.faction, presetSearch]);
  const commit = async (next: EpicArmy) => { setSaveError(''); if (await save(next)) setPanel(undefined); else setSaveError(error || 'Depot could not save these changes.'); };
  const updateDetachment = (next: EpicDetachment) => void commit({ ...army, detachments: panel?.kind === 'detachment' && panel.detachment ? army.detachments.map((item) => item.id === next.id ? next : item) : [...army.detachments, next] });
  return <div className="grid min-w-0 gap-4 [overflow-wrap:anywhere]">
    {(error || saveError) && <Alert role="alert" variant="error" title="Army editor"><p className="text-sm">{saveError || error}</p></Alert>}
    <Card className="grid gap-3" padding="sm">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3"><div><span className="type-label">Army total</span><p className={`text-xl font-bold ${over ? 'text-danger-fg' : 'text-foreground'}`}>{total.toLocaleString()} pts</p></div><div><span className="type-label">Budget</span><p className="text-xl font-bold text-foreground">{army.budget > 0 ? `${army.budget.toLocaleString()} pts` : 'No limit'}</p></div><div><span className="type-label">Detachments</span><p className="text-xl font-bold text-foreground">{army.detachments.length}</p></div></div>
      {army.budget > 0 && <div className="grid gap-1"><div className="h-1.5 overflow-hidden rounded-xs bg-surface-soft"><div className={`h-full ${over ? 'bg-danger-fg' : 'bg-accent-500'}`} style={{ width: `${Math.min(100, total * 100 / army.budget)}%` }} /></div><p className={`text-xs ${over ? 'font-bold text-danger-fg' : 'text-muted'}`}>{over ? `${(total - army.budget).toLocaleString()} pts over budget` : `${(army.budget - total).toLocaleString()} pts remaining`}</p></div>}
      {army.notes && <p className="whitespace-pre-wrap text-sm text-body">{army.notes}</p>}
    </Card>
    <div className="flex flex-wrap items-center justify-between gap-2"><SectionHeader title="Detachments" count={army.detachments.length} /><Button onClick={() => { setSaveError(''); setPresetSearch(''); setPanel({ kind: 'detachment' }); }} disabled={busy}><Plus size={16} />Add detachment</Button></div>
    {army.detachments.length === 0 && <Card padding="sm"><p className="text-sm text-muted">Add a detachment to start building this army. Choose a faction template or create a custom formation.</p></Card>}
    {army.detachments.map((detachment) => <Card key={detachment.id} className="grid gap-3" padding="sm"><div className="flex items-start gap-2"><div className="min-w-0 flex-1"><h3 className="font-bold text-foreground">{detachment.name}</h3><p className="text-xs text-muted">{detachment.entries.length} {detachment.entries.length === 1 ? 'unit' : 'units'}{detachment.template ? ` · ${catalogueDetachments.find((item) => item.id === detachment.template)?.name ?? 'Template'}` : ' · Custom'}</p></div><Tag variant="primary" size="sm">{detachmentPoints(detachment).toLocaleString()} pts</Tag></div>{detachment.notes && <p className="whitespace-pre-wrap text-sm text-body">{detachment.notes}</p>}<div className="flex flex-wrap justify-end gap-2"><Button size="sm" variant="secondary" onClick={() => { setSaveError(''); setPanel({ kind: 'detachment', detachment }); }}><Pencil size={14} />Edit</Button><Button size="sm" variant="ghost" onClick={() => setPanel({ kind: 'remove-detachment', detachment })}><Trash2 size={14} />Remove</Button></div></Card>)}
    {panel?.kind === 'detachment' && (panel.detachment || panel.template !== undefined) && <Sheet open title={panel.detachment ? 'Edit detachment' : 'Add detachment'} onClose={() => !busy && setPanel(undefined)}><DetachmentForm initial={panel.detachment} template={panel.template} army={army} busy={busy} onCancel={() => setPanel(undefined)} onSave={updateDetachment} /></Sheet>}
    {panel?.kind === 'remove-detachment' && <Sheet open title="Remove detachment" onClose={() => !busy && setPanel(undefined)}><div className="grid gap-4"><p className="text-sm text-body">Remove <strong>{panel.detachment.name}</strong> and all of its units? This cannot be undone until you save a new copy.</p><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setPanel(undefined)}>Cancel</Button><Button variant="error" disabled={busy} onClick={() => void commit({ ...army, detachments: army.detachments.filter((item) => item.id !== panel.detachment.id) })}>Remove detachment</Button></div></div></Sheet>}
    {panel?.kind === 'detachment' && !panel.detachment && panel.template === undefined && <Sheet open title="Choose a detachment template" onClose={() => !busy && setPanel(undefined)}><div className="grid gap-3"><label className="relative"><Search size={16} className="absolute top-3 left-3 text-muted" /><input className={`${input} pl-9`} aria-label="Search detachment templates" placeholder="Search templates" value={presetSearch} onChange={(event) => setPresetSearch(event.target.value)} /></label><Button variant="secondary" onClick={() => setPanel({ kind: 'detachment', template: '' })}>Create custom detachment</Button>{filteredPresets.map((item) => <button type="button" key={item.id} className="focus-ring-primary grid min-h-11 gap-1 rounded-sm border border-border-subtle p-3 text-left hover:border-border-accent" onClick={() => setPanel({ kind: 'detachment', template: item.id })}><span className="font-bold text-foreground">{item.name}</span><span className="text-xs text-muted">{item.entries.length} reference units</span></button>)}{filteredPresets.length === 0 && <p className="text-sm text-muted">No templates match this search. Create a custom detachment instead.</p>}</div></Sheet>}
  </div>;
}
