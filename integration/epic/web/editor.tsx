import { useState, type ReactNode } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Alert, Button, Card, Search, SectionHeader, Sheet, Tag } from '@/components/ui';
import { Link } from '@/lib/navigation';
import { createId as newId } from '@/utils/id';
import catalogue from './catalogue.json';
import {
  armyPoints,
  detachmentPoints,
  type EpicArmy,
  type EpicDetachment,
  type EpicEntry
} from './epic-model';
import { choiceModels } from './choice-models';
import { EpicPortrait, epicFactionForTemplate, epicPhotoFor } from './epic-art';
import { profilesForChoice, type EpicProfile } from './relations';
import { detachmentPath, unitPath } from './reference-model';
import { ProfileStats } from './unit-profile';

function choiceProfiles(template: string, entry: EpicEntry, faction: string): EpicProfile[] {
  const detachment = catalogue.detachments.find((item) => item.id === template);
  const choice = detachment?.entries.find(
    (item) => item.name === entry.name && item.role === entry.role
  );
  return choice ? profilesForChoice(faction, choice.name, template) : [];
}

function ProfileReference({
  template,
  entry,
  faction,
  compact = false,
  className = ''
}: {
  template: string;
  entry: EpicEntry;
  faction: string;
  compact?: boolean;
  className?: string;
}) {
  const matches = choiceProfiles(template, entry, faction);
  const referenceDetachment = catalogue.detachments.find((item) => item.id === template);
  if (matches.length === 1)
    return (
      <div className={'grid min-w-0 gap-1 ' + className}>
        <Link
          to={unitPath(matches[0])}
          target="_blank"
          rel="noreferrer"
          className="focus-ring-primary justify-self-start rounded-sm text-xs font-bold text-accent hover:underline"
          aria-label={'Open ' + matches[0].name + ' full reference'}
        >
          Open full {matches[0].name} reference
        </Link>
        <ProfileStats unit={matches[0]} />
        {entry.name !== matches[0].name && (
          <p className="text-xs text-muted">
            Base profile shown; this catalogue choice may change its rules. Inspect the full entry before play.
          </p>
        )}
      </div>
    );
  return (
    <div className={'grid gap-1 ' + className} role="status">
      <p className="text-xs text-muted">
        {matches.length > 1
          ? 'Multiple profiles match this choice; inspect each candidate before play.'
          : compact
            ? 'No linked profile for this catalogue choice.'
            : 'No linked profile for this custom choice.'}
      </p>
      {!matches.length && referenceDetachment && (
        <Link
          to={detachmentPath(referenceDetachment)}
          target="_blank"
          rel="noreferrer"
          className="focus-ring-primary text-xs font-bold text-accent hover:underline"
        >
          Review {referenceDetachment.name} composition and source
        </Link>
      )}
      {matches.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {matches.map((profile) => (
            <Link
              key={unitPath(profile)}
              to={unitPath(profile)}
              target="_blank"
              rel="noreferrer"
              className="focus-ring-primary text-xs font-bold text-accent hover:underline"
            >
              Inspect {profile.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function DetachmentReference({ detachment }: { detachment: EpicDetachment }) {
  const referenceDetachment = catalogue.detachments.find((item) => item.id === detachment.template);
  return referenceDetachment ? (
    <h3 className="font-bold text-foreground">
      <Link
        to={detachmentPath(referenceDetachment)}
        target="_blank"
        rel="noreferrer"
        className="focus-ring-primary hover:text-accent hover:underline"
      >
        {detachment.name}
      </Link>
    </h3>
  ) : (
    <h3 className="font-bold text-foreground">{detachment.name}</h3>
  );
}

type Props = {
  army: EpicArmy;
  busy: boolean;
  save: (next: EpicArmy) => Promise<boolean>;
  error: string;
};
type Panel =
  | { title: 'Add detachment' | 'Edit detachment'; detachment?: EpicDetachment }
  | { title: 'Add unit'; detachment: EpicDetachment; entry?: EpicEntry }
  | { title: 'Edit unit'; detachment: EpicDetachment; entry: EpicEntry; fromDetails?: boolean }
  | { title: 'Unit details'; detachmentId: string; entryId: string }
  | { title: 'Remove detachment' | 'Remove unit'; detachment: EpicDetachment; entry?: EpicEntry };
const input = 'input-base w-full';

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="grid min-w-0 gap-1 text-sm font-medium text-body">
      <span>{label}</span>
      {children}
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

function UnitForm({
  template,
  initial,
  busy,
  onCancel,
  onSave
}: {
  template: string;
  initial?: EpicEntry;
  busy: boolean;
  onCancel: () => void;
  onSave: (entry: EpicEntry) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [role, setRole] = useState(initial?.role || 'Main force');
  const [quantity, setQuantity] = useState(initial?.quantity ?? 1);
  const models =
    Number.isInteger(quantity) && quantity > 0 && quantity <= 999
      ? choiceModels(template, { name: name.trim(), role: role.trim(), quantity })
      : undefined;
  return (
    <form
      className="grid gap-4 text-sm"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const value = (name: string) => data.get(name);
        onSave({
          id: initial?.id ?? newId(),
          name: String(value('name')).trim(),
          role: String(value('role')).trim(),
          quantity: Number(value('quantity')),
          points: Number(value('points')),
          notes: String(value('notes')).trim()
        });
      }}
    >
      <Field label="Unit name">
        <input
          className={input}
          name="name"
          required
          maxLength={100}
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoFocus
        />
      </Field>
      <Field label="Role">
        <input
          className={input}
          name="role"
          required
          maxLength={60}
          value={role}
          onChange={(event) => setRole(event.target.value)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quantity">
          <input
            className={input}
            name="quantity"
            type="number"
            required
            min="1"
            max="999"
            defaultValue={initial?.quantity ?? 1}
            onChange={(event) => setQuantity(event.target.valueAsNumber)}
          />
        </Field>
        <Field label="Points each">
          <input
            className={input}
            name="points"
            type="number"
            required
            min="0"
            max="999999"
            defaultValue={initial?.points ?? 0}
          />
        </Field>
      </div>
      <div aria-live="polite" className="empty:hidden">
        {models && <p className="text-sm font-semibold">{models}</p>}
      </div>
      <Field label="Notes">
        <textarea
          className={`${input} h-24 py-2`}
          name="notes"
          maxLength={4000}
          defaultValue={initial?.notes}
          placeholder="Unit options or reminders"
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Save unit'}
        </Button>
      </div>
    </form>
  );
}

function DetachmentForm({
  initial,
  faction,
  busy,
  onSave
}: {
  initial?: EpicDetachment;
  faction: string;
  busy: boolean;
  onSave: (detachment: EpicDetachment) => void;
}) {
  const presets = catalogue.detachments.filter(
    (d) => d.faction === faction || d.id === initial?.template
  );
  const [template, select] = useState(initial?.template ?? '');
  const [name, setName] = useState(initial?.name ?? '');
  return (
    <form
      className="grid gap-4 text-sm"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({
          id: initial?.id ?? newId(),
          name,
          template,
          notes: String(new FormData(event.currentTarget).get('notes') ?? ''),
          entries: initial?.entries ?? []
        });
      }}
    >
      {presets.length > 0 && (
        <Field label="Detachment template">
          <select
            className={input}
            value={template}
            onChange={(event) => {
              const next = event.target.value;
              if (!name || name === presets.find((d) => d.id === template)?.name)
                setName(presets.find((d) => d.id === next)?.name ?? '');
              select(next);
            }}
          >
            <option value="">Custom detachment</option>
            {presets.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field label="Detachment name">
        <input
          className={input}
          required
          maxLength={100}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      <Field label="Notes">
        <textarea
          className={input + ' h-20 py-2'}
          name="notes"
          maxLength={4000}
          defaultValue={initial?.notes}
        />
      </Field>
      <Button type="submit" disabled={busy}>
        {initial ? 'Save detachment' : 'Create detachment'}
      </Button>
    </form>
  );
}

function UnitPicker({
  detachment,
  faction,
  select
}: {
  detachment: EpicDetachment;
  faction: string;
  select: (entry: EpicEntry) => void;
}) {
  const [query, setQuery] = useState('');
  const preset = catalogue.detachments.find((d) => d.id === detachment.template);
  const matches = preset?.entries.filter((e) =>
    (e.name + ' ' + e.role).toLowerCase().includes(query.trim().toLowerCase())
  );
  return (
    <div className="grid gap-3">
      {preset && (
        <>
          <p className="text-sm text-muted">
            {preset.name} · Points are per listed choice. Include any required command and upgrade
            costs.
          </p>
          <Search
            label="Search units"
            placeholder="Search by name or role"
            value={query}
            onChange={setQuery}
            clearable
          />
        </>
      )}
      <Button
        variant="secondary"
        onClick={() =>
          select({ id: newId(), name: '', role: 'Main force', points: 0, quantity: 1, notes: '' })
        }
      >
        Enter unit manually
      </Button>
      {matches?.length === 0 && <p className="text-sm text-muted">No units match this search.</p>}
      <div className="grid gap-1">
        {matches?.map((e) => (
          <div
            key={[e.name, e.role, e.points].join('/')}
            className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-sm border border-border-subtle p-2 hover:border-border-accent"
          >
            <EpicPortrait
              asset={epicPhotoFor(
                catalogue.detachments.find((item) => item.id === detachment.template)?.faction ?? faction,
                'choice',
                `${detachment.template}/${e.role}/${e.name}`
              )}
              name={e.name}
              className="size-12 shrink-0"
            />
            <button
              type="button"
              className="focus-ring-primary flex min-w-0 flex-1 items-center justify-between gap-3 text-left"
              onClick={() => select({ ...e, id: newId(), quantity: 1, notes: '' })}
            >
              <span className="grid min-w-0">
                <span className="type-label">{e.role}</span>
                <strong className="text-sm text-foreground">{e.name}</strong>
                <span className="text-xs text-muted">{choiceModels(detachment.template, e)}</span>
              </span>
              <span className="shrink-0 font-mono text-sm font-bold text-accent">
                {e.points} pts
              </span>
            </button>
            <ProfileReference
              template={detachment.template}
              entry={{ ...e, id: '', quantity: 1, notes: '' }}
              faction={catalogue.detachments.find((item) => item.id === detachment.template)?.faction ?? faction}
              compact
              className="col-span-full"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ArmyEditor({ army, busy, save, error }: Props) {
  const [panel, open] = useState<Panel>();
  const detailDetachment =
    panel?.title === 'Unit details'
      ? army.detachments.find((detachment) => detachment.id === panel.detachmentId)
      : undefined;
  const detailEntry =
    panel?.title === 'Unit details'
      ? detailDetachment?.entries.find((entry) => entry.id === panel.entryId)
      : undefined;
  const detailModels =
    detailEntry && detailDetachment && choiceModels(detailDetachment.template, detailEntry);
  const returnPanel: Panel | undefined =
    panel?.title === 'Edit unit' && panel.fromDetails
      ? { title: 'Unit details', detachmentId: panel.detachment.id, entryId: panel.entry.id }
      : undefined;
  const closePanel = () => {
    if (!busy) open(returnPanel);
  };
  const total = armyPoints(army);
  const over = army.budget > 0 && total > army.budget;
  const commit = async (detachments: EpicDetachment[], nextPanel?: Panel) => {
    if (await save({ ...army, detachments })) open(nextPanel);
  };
  const update = (d: EpicDetachment, nextPanel?: Panel) =>
    void commit(
      army.detachments.some((item) => item.id === d.id)
        ? army.detachments.map((item) => (item.id === d.id ? d : item))
        : [...army.detachments, d],
      nextPanel
    );
  const saveUnit = (d: EpicDetachment, e: EpicEntry) =>
    update(
      {
        ...d,
        entries:
          panel?.title === 'Edit unit'
            ? d.entries.map((item) => (item.id === e.id ? e : item))
            : [...d.entries, e]
      },
      returnPanel
    );
  return (
    <div className="grid min-w-0 gap-4 [overflow-wrap:anywhere]">
      <Card className="grid gap-3" padding="sm">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="type-label">Army total</span>
            <p className={'text-xl font-bold ' + (over ? 'text-danger-fg' : 'text-foreground')}>
              {total.toLocaleString()} pts
            </p>
          </div>
          <span className="text-sm text-muted">
            {army.budget > 0 ? army.budget.toLocaleString() + ' pts limit' : 'No limit'}
          </span>
        </div>
        {army.budget > 0 && (
          <div className="grid gap-1">
            <div className="h-1.5 overflow-hidden rounded-xs bg-surface-soft">
              <div
                className={'h-full ' + (over ? 'bg-danger-fg' : 'bg-accent-500')}
                style={{ width: Math.min(100, (total * 100) / army.budget) + '%' }}
              />
            </div>
            <p className={over ? 'text-xs font-bold text-danger-fg' : 'text-xs text-muted'}>
              {Math.abs(army.budget - total).toLocaleString()} pts{' '}
              {over ? 'over budget' : 'remaining'}
            </p>
          </div>
        )}
        {army.notes && <p className="whitespace-pre-wrap text-sm text-body">{army.notes}</p>}
      </Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionHeader title="Detachments" count={army.detachments.length} />
        <Button disabled={busy} onClick={() => open({ title: 'Add detachment' })}>
          <Plus size={16} />
          Add detachment
        </Button>
      </div>
      {army.detachments.length === 0 && (
        <p className="text-sm text-muted">Add a detachment to start choosing units.</p>
      )}
      {army.detachments.map((d) => (
        <Card key={d.id} className="grid gap-3" padding="sm">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <EpicPortrait
                asset={epicPhotoFor(
                  epicFactionForTemplate(d.template) ?? army.faction,
                  'detachment',
                  d.template
                )}
                name={d.name}
                className="size-14 shrink-0"
              />
              <DetachmentReference detachment={d} />
            </div>
            <Tag variant="primary" size="sm" className="shrink-0">
              {detachmentPoints(d).toLocaleString()} pts
            </Tag>
          </div>
          {d.notes && <p className="whitespace-pre-wrap text-sm text-body">{d.notes}</p>}
          {d.entries.map((e) => (
            <div
              key={e.id}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1 border-t border-border-subtle pt-2 text-sm"
            >
              <EpicPortrait
                asset={epicPhotoFor(
                  epicFactionForTemplate(d.template) ?? army.faction,
                  'choice',
                  `${d.template}/${e.role}/${e.name}`
                )}
                name={e.name}
                className="size-12 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="type-label">{e.role}</p>
                <button
                  type="button"
                  className="focus-ring-primary cursor-pointer text-left font-bold hover:underline"
                  aria-haspopup="dialog"
                  onClick={() => open({ title: 'Unit details', detachmentId: d.id, entryId: e.id })}
                >
                  {e.quantity}× {e.name}
                </button>
                <p className="text-xs text-muted empty:hidden">{choiceModels(d.template, e)}</p>
                {e.notes && <p className="whitespace-pre-wrap text-xs text-muted">{e.notes}</p>}
              </div>
              <ProfileReference
                template={d.template}
                entry={e}
                faction={catalogue.detachments.find((item) => item.id === d.template)?.faction ?? army.faction}
                compact
                className="col-span-full"
              />
              <span className="font-mono text-xs">
                {(e.quantity * e.points).toLocaleString()} pts
              </span>
              <Button
                size="sm"
                variant="ghost"
                aria-label={'Edit ' + e.name}
                onClick={() => open({ title: 'Edit unit', detachment: d, entry: e })}
              >
                <Pencil size={14} />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-label={'Remove ' + e.name}
                onClick={() => open({ title: 'Remove unit', detachment: d, entry: e })}
              >
                <Trash2 size={14} />
              </Button>
            </div>
          ))}
          <div className="flex flex-wrap justify-between gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => open({ title: 'Add unit', detachment: d })}
            >
              <Plus size={14} />
              Add unit
            </Button>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="ghost"
                aria-label={'Edit detachment ' + d.name}
                onClick={() => open({ title: 'Edit detachment', detachment: d })}
              >
                <Pencil size={14} /> Edit
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-label={'Remove detachment ' + d.name}
                onClick={() => open({ title: 'Remove detachment', detachment: d })}
              >
                <Trash2 size={14} />
              </Button>
            </div>
          </div>
        </Card>
      ))}
      <p className="text-xs text-muted">
        Check command costs, unit limits and upgrades against your army list. Depot calculates
        points but doesn’t enforce list restrictions.
      </p>
      {panel && (
        <Sheet
          key={panel.title === 'Unit details' ? 'unit-details' : 'editor'}
          open
          title={detailEntry?.name ?? panel.title}
          onClose={closePanel}
        >
          {error && (
            <Alert role="alert" variant="error" title="Save failed">
              <p className="text-sm">{error}</p>
            </Alert>
          )}
          {detailEntry && detailDetachment && (
            <div className="grid gap-3 text-sm">
              <EpicPortrait
                asset={epicPhotoFor(
                  epicFactionForTemplate(detailDetachment.template) ?? army.faction,
                  'choice',
                  [detailDetachment.template, detailEntry.role, detailEntry.name].join('/')
                )}
                name={detailEntry.name}
                className="size-24"
              />
              <p className="text-muted">
                {detailDetachment.name} · {detailEntry.role}
              </p>
              <ProfileReference
                template={detailDetachment.template}
                entry={detailEntry}
                faction={epicFactionForTemplate(detailDetachment.template) ?? army.faction}
              />
              <p>
                {detailEntry.quantity} × {detailEntry.points.toLocaleString()} pts ·{' '}
                {(detailEntry.quantity * detailEntry.points).toLocaleString()} pts total
              </p>
              {detailModels && (
                <div className="grid gap-1">
                  <strong className="type-label">Model breakdown</strong>
                  <p className="font-semibold">{detailModels}</p>
                </div>
              )}
              {detailEntry.notes && (
                <p className="whitespace-pre-wrap text-body">{detailEntry.notes}</p>
              )}
              <Button
                className="justify-self-start"
                autoFocus
                disabled={busy}
                onClick={() =>
                  open({
                    title: 'Edit unit',
                    detachment: detailDetachment,
                    entry: detailEntry,
                    fromDetails: true
                  })
                }
              >
                <Pencil size={16} aria-hidden />
                Edit unit
              </Button>
            </div>
          )}
          {(panel.title === 'Add detachment' || panel.title === 'Edit detachment') && (
            <DetachmentForm
              initial={panel.detachment}
              faction={army.faction}
              busy={busy}
              onSave={update}
            />
          )}
          {(panel.title === 'Add unit' || panel.title === 'Edit unit') &&
            (panel.entry ? (
              <UnitForm
                template={panel.detachment.template}
                initial={panel.entry}
                busy={busy}
                onCancel={closePanel}
                onSave={(e) => saveUnit(panel.detachment, e)}
              />
            ) : panel.title === 'Add unit' ? (
              <UnitPicker
                detachment={panel.detachment}
                faction={army.faction}
                select={(entry) => open({ ...panel, entry })}
              />
            ) : null)}
          {(panel.title === 'Remove detachment' || panel.title === 'Remove unit') && (
            <div className="grid gap-4">
              <p className="text-sm text-body [overflow-wrap:anywhere]">
                Remove <strong>{panel.entry?.name ?? panel.detachment.name}</strong>
                {!panel.entry && ' and all of its units'}?
              </p>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" disabled={busy} onClick={() => open(undefined)}>
                  Cancel
                </Button>
                <Button
                  variant="error"
                  disabled={busy}
                  onClick={() =>
                    panel.entry
                      ? update({
                          ...panel.detachment,
                          entries: panel.detachment.entries.filter(
                            (item) => item.id !== panel.entry?.id
                          )
                        })
                      : void commit(army.detachments.filter((d) => d.id !== panel.detachment.id))
                  }
                >
                  {panel.title}
                </Button>
              </div>
            </div>
          )}
        </Sheet>
      )}
    </div>
  );
}
