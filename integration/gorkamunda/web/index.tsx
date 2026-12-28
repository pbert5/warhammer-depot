import { FighterDetail } from './fighter-detail';
import { ContextButton } from '../necromunda/context';
import { GorkText } from './gork-text';
import { RuleText } from '../necromunda/rule-text';
import { statusNotes } from '../necromunda/status-notes';
import { currency, doctrine, isMob, orks, supplement } from './gork';
import { MobLibrary, MobLaunch, GearDetail } from './gork-library';
import { gorkChecks } from './gork-checks';
import { VehicleLoadout } from './gork-vehicles';
import { presetsFor } from './presets';
import { Detail } from './details';
import { Glyph } from './glyph';
import { puppyConfirmation } from '@/configuration/puppy-copy';
import { Picture } from './photos';
import catalogue from './catalogue.json';
import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Download, Factory, Pencil, Plus, Trash2 } from 'lucide-react';
import AppLayout from '@/components/layout';
import { Alert, Button, Card, Loader, SectionHeader, Sheet, Tag } from '@/components/ui';
import ImportButton from '@/components/shared/import-button';
import { useProfileContext } from '@/contexts/profile/context';
import { Link, useNavigate } from '@/lib/navigation';
import { downloadFile } from '@/utils/file';
import { FighterEditor } from './fighter-editor';
import { GangEditor } from './gang-editor';
import { importGang } from './import-gang';
import { fighterCost, rosterCost, validateGang, type Fighter, type Gang } from './model';
import { Reference, Profile } from './reference';

const home = '/necromunda';
const detail = (id: string) => home + '/gangs/' + encodeURIComponent(id);
const message = (error: unknown) =>
  error instanceof Error ? error.message : 'Unable to reach Depot. Check your connection.';

async function request<T>(profileId: string, path = '', options: RequestInit = {}): Promise<T> {
  const response = await fetch('/api/gangs' + path, {
    ...options,
    cache: 'no-store',
    headers: {
      'content-type': 'application/json',
      'x-depot-profile-id': profileId,
      ...options.headers
    }
  });
  if (response.status === 412)
    throw new Error(
      'This gang changed in another window. Reload to see the latest version before editing.'
    );
  if (response.status === 404) throw new Error('This gang is unavailable in the current profile.');
  if (!response.ok)
    throw new Error(
      (await response.json().catch(() => null))?.error ||
        'Depot could not complete the request. Please try again.'
    );
  return response.status === 204 ? (undefined as T) : response.json();
}

type Panel =
  | { title: 'New gang' | 'Edit gang'; house?: string }
  | { title: 'Delete gang' }
  | { title: 'Add fighter' | 'Edit fighter'; fighter?: Fighter }
  | { title: 'Remove fighter'; fighter: Fighter }
  | { title: 'Import gang'; preview: ReturnType<typeof importGang> };

export function Library({
  profileId,
  gangId,
  initial
}: {
  profileId: string;
  gangId?: string;
  initial?: Gang;
}) {
  const navigate = useNavigate();
  const [gangs, setGangs] = useState<Gang[] | undefined>(initial ? [initial] : undefined);
  const [panel, open] = useState<Panel>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const gang = gangId ? gangs?.[0] : undefined;

  useEffect(() => {
    if (initial) return;
    let active = true;
    const load = gangId
      ? request<Gang>(profileId, '/' + encodeURIComponent(gangId)).then((g) => [g])
      : request<Gang[]>(profileId);
    load
      .then((result) => {
        if (active) setGangs(result);
      })
      .catch((cause) => {
        if (active) setError(message(cause));
      });
    return () => {
      active = false;
    };
  }, [profileId, gangId, initial]);

  const show = (next?: Panel) => {
    setError('');
    open(next);
  };
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  };
  const save = (next: Gang) =>
    void run(async () => {
      const body = JSON.stringify(validateGang(next));
      if (new Blob([body]).size > 1_000_000)
        throw new Error('Gang exceeds 1 MB. Remove a photo or shorten notes before saving.');
      const saved = await request<Gang>(profileId, gang ? '/' + gang.id : '', {
        method: gang ? 'PUT' : 'POST',
        body
      });
      show();
      if (gang) setGangs([saved]);
      else navigate(detail(saved.id));
    });
  const remove = (target: Gang) =>
    void run(async () => {
      await request(profileId, '/' + target.id, {
        method: 'DELETE',
        headers: { 'If-Match': String(target.revision) }
      });
      navigate(home, { replace: true });
    });
  const preview = ([file]: File[]) =>
    void run(async () => {
      if (file.size > 1_000_000) throw new Error('Choose a gang JSON file smaller than 1 MB.');
      const source = await file.text();
      let raw: unknown;
      try {
        raw = JSON.parse(source);
      } catch {
        throw new Error('Choose a valid JSON file containing one gang.');
      }
      show({ title: 'Import gang', preview: importGang(raw) });
    });
  const warning = error && (
    <Alert role="alert" variant="error" title="Gang management">
      <p className="text-sm">{error}</p>
      {!gangs && (
        <Button className="mt-2" size="sm" variant="secondary" onClick={() => location.reload()}>
          Reload
        </Button>
      )}
    </Alert>
  );
  const title = gang?.name ?? (gangId ? 'Gang' : 'Gangs');
  const mob = gang && isMob(gang.house);
  const unit = currency(gang?.house ?? '');
  const checks = gang ? gorkChecks(gang) : [];
  const mobSource = supplement + '#page=' + (gang?.house === orks ? 5 : 17);
  const total = gang ? rosterCost(gang) : 0;

  return (
    <AppLayout
      title={title + ' · Necromunda'}
      heading={{
        title,
        subtitle: gang ? undefined : 'Necromunda',
        meta: gang && (
          <p className="flex min-w-0 items-center gap-1 font-mono text-[9px] leading-tight font-medium text-muted uppercase">
            <Glyph kind="gang" name={gang.house} className="size-3 shrink-0" />
            <span className="truncate">{gang.house}</span>
          </p>
        )
      }}
      back={gangId ? { to: home, label: 'Gangs' } : undefined}
      toolbar={
        !gangId && gangs ? (
          <Button onClick={() => show({ title: 'New gang' })} disabled={busy}>
            <Plus size={16} />
            New gang
          </Button>
        ) : undefined
      }
      actions={
        gang
          ? [
              {
                icon: <Pencil size={16} />,
                ariaLabel: 'Edit gang',
                onClick: () => show({ title: 'Edit gang' })
              },
              {
                icon: <Download size={16} />,
                ariaLabel: 'Export gang',
                onClick: () => downloadFile(gang.name + '.json', JSON.stringify(gang))
              },
              {
                icon: <Trash2 size={16} />,
                ariaLabel: 'Delete gang',
                variant: 'danger',
                onClick: () => show({ title: 'Delete gang' })
              }
            ]
          : undefined
      }
    >
      <div className="grid min-w-0 gap-4 [overflow-wrap:anywhere]">
        {!panel && warning}
        {!gangs && !error && <Loader className="mx-auto my-8" />}
        {!gangId && gangs && (
          <>
            <MobLaunch start={(house) => show({ title: 'New gang', house })} />
            {gangs.length === 0 ? (
              <div className="relative overflow-hidden rounded-sm bg-slate-950 [color-scheme:dark] px-5 py-6 text-white">
                <Factory
                  size={116}
                  strokeWidth={1}
                  className="absolute top-3 right-6 hidden text-amber-400/20 sm:block"
                  aria-hidden="true"
                />
                <div className="relative grid max-w-md gap-2">
                  <p className="font-mono text-[10px] font-bold tracking-widest text-amber-400 uppercase">
                    Underhive
                  </p>
                  <h2 className="text-xl font-bold">Build your first gang</h2>
                  <p className="max-w-[40ch] text-sm leading-relaxed text-slate-200">
                    Choose a house or create your own. Recruit fighters, equip them and track their
                    progress between battles.
                  </p>
                </div>
                <div className="relative mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {catalogue.houses.map((h) => (
                    <button
                      type="button"
                      key={h}
                      onClick={() => show({ title: 'New gang', house: h })}
                      aria-label={'Start a gang with ' + h}
                      className="focus-ring-primary grid cursor-pointer gap-2 rounded-sm border border-slate-700 bg-slate-800 p-1.5 pb-2 text-xs font-bold hover:border-amber-400"
                    >
                      <Picture name={h} size="cover" interactive={false} />
                      <span className="flex items-center justify-center gap-1">
                        <Glyph kind="gang" name={h} />
                        {h}
                      </span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => show({ title: 'New gang', house: 'custom' })}
                    className="focus-ring-primary flex min-h-12 cursor-pointer items-center justify-center gap-1 rounded-sm border border-dashed border-slate-500 text-xs font-bold hover:border-amber-400 lg:col-span-5"
                  >
                    <Glyph kind="gang" name="Custom gang" /> Custom gang
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {gangs.map((g) => (
                  <Link key={g.id} to={detail(g.id)} className="min-w-0 focus-ring-primary">
                    <Card interactive className="flex h-full items-center justify-between gap-3">
                      <Picture name={g.house} size="gang" interactive={false} />
                      <div className="grid min-w-0 flex-1 gap-1">
                        <span className="type-label flex items-center gap-1">
                          <Glyph kind="gang" name={g.house} />
                          {g.house}
                        </span>
                        <h2 className="font-bold text-foreground">{g.name}</h2>
                        <span className="text-sm text-muted">
                          <Glyph kind="fighter" name="Fighters" className="mr-1 size-3" />
                          {g.fighters.length} fighters ·{' '}
                          <Glyph kind="cost" name={currency(g.house)} className="mr-1 size-3" />
                          {rosterCost(g)} {currency(g.house)}
                          {g.campaign ? ' · ' + g.campaign : ''}
                        </span>
                      </div>
                      <ArrowRight className="shrink-0 text-accent" size={16} />
                    </Card>
                  </Link>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <ImportButton
                disabled={busy}
                label="Import gang"
                accept="application/json,.json"
                onFilesSelected={preview}
              />
              <Link
                to={home + '/reference'}
                className="focus-ring-primary flex items-center gap-2 text-sm font-bold text-accent"
              >
                <BookOpen size={16} />
                Browse reference
              </Link>
            </div>
            <p className="text-xs leading-relaxed text-muted">
              Import a single Depot gang or Munda Manager gang-detail JSON file. You’ll review a new
              copy before saving.
            </p>
          </>
        )}
        {gang && (
          <>
            <Card className="grid gap-3" padding="sm">
              <dl className="grid grid-cols-3 gap-2">
                {(
                  [
                    { label: 'Roster cost', value: total + ' ' + unit, kind: 'cost', name: unit },
                    {
                      label: 'On hand',
                      value: gang.credits + ' ' + unit,
                      kind: 'cost',
                      name: unit
                    },
                    {
                      label: 'Reputation',
                      value: gang.reputation,
                      kind: 'stat',
                      name: 'Reputation'
                    }
                  ] as const
                ).map(({ label, value, kind, name }) => (
                  <div key={label} className="relative">
                    <dt className="type-label flex items-center gap-1">
                      <Glyph kind={kind} name={name} className="size-3 shrink-0" />
                      <ContextButton
                        className="text-left underline decoration-dotted underline-offset-2 before:absolute before:inset-0"
                        info={{
                          title: label,
                          value: String(value),
                          subject: gang.name,
                          details:
                            label === 'Roster cost'
                              ? 'Add the base cost and equipment of every fighter except dead or retired fighters, then add the stash and vehicles.'
                              : label === 'On hand'
                                ? 'The mob’s available Teef. Changing the planned roster does not spend this balance.'
                                : 'The gang’s standing in the campaign. Record reputation gains and losses separately from Teef and fighter experience.'
                        }}
                      >
                        {label}
                      </ContextButton>
                    </dt>
                    <dd className="text-lg font-bold text-foreground">{value}</dd>
                  </div>
                ))}
              </dl>
              {gang.budget > 0 && (
                <ContextButton
                  className="grid gap-1"
                  info={{
                    title: 'Roster limit',
                    subject: gang.name,
                    value: total + ' / ' + gang.budget + ' ' + unit,
                    details:
                      'Subtract roster cost from the spending limit to find the remaining budget. This limit is independent of the amount on hand.'
                  }}
                >
                  <span className="h-1.5 overflow-hidden rounded-xs bg-surface-soft">
                    <span
                      className={
                        total > gang.budget
                          ? 'block h-full bg-danger-fg'
                          : 'block h-full bg-accent-500'
                      }
                      style={{ width: Math.min(100, (total * 100) / gang.budget) + '%' }}
                    />
                  </span>
                  <span className="flex justify-between gap-2 text-xs text-muted">
                    <span>
                      Limit {gang.budget} {unit}
                    </span>
                    <span className={total > gang.budget ? 'font-bold text-danger-fg' : ''}>
                      {Math.abs(gang.budget - total)} {unit}{' '}
                      {total > gang.budget ? 'over limit' : 'remaining'}
                    </span>
                  </span>
                </ContextButton>
              )}
              {(gang.campaign || gang.variant) && (
                <p className="text-sm font-medium">
                  {gang.campaign}
                  {gang.campaign && gang.variant && ' · '}
                  {gang.variant && (
                    <ContextButton
                      className="min-h-8 text-left font-bold text-accent underline decoration-dotted underline-offset-2"
                      info={{
                        title: gang.variant,
                        subject: 'Gorkamunda · N26 · ' + gang.house,
                        source: mobSource,
                        details: (
                          <>
                            <p>
                              <GorkText
                                text={
                                  doctrine(gang.variant) ||
                                  'Custom mob choice. Check your campaign notes.'
                                }
                              />
                            </p>
                            {gang.house === orks ? (
                              <FighterDetail name="Warpaint" edition="2026" url={mobSource} />
                            ) : (
                              <p>
                                Killa Kans and Snotling Swarms do not benefit from this philosophy.
                              </p>
                            )}
                          </>
                        )
                      }}
                    >
                      {gang.variant}
                    </ContextButton>
                  )}
                </p>
              )}
              {gang.notes && (
                <p className="whitespace-pre-wrap text-sm text-body">
                  <GorkText text={gang.notes} />
                </p>
              )}
            </Card>
            {mob && (
              <Card className="grid gap-2 text-sm" padding="sm">
                <h2 className="type-label text-accent">Gorkamunda · N26</h2>
                <p>
                  <GorkText text={doctrine(gang.variant)} />
                </p>
                <div className="flex flex-wrap gap-2">
                  {(gang.house === orks ? ['Warpaint'] : ['Scarper!', 'Never Outnumbered!']).map(
                    (name) => (
                      <FighterDetail key={name} name={name} edition="2026" url={mobSource} />
                    )
                  )}
                </div>
                {checks.length > 0 && (
                  <div>
                    <h3 className="font-bold">Mob checks</h3>
                    <ul className="list-disc pl-5">
                      {checks.map((m, i) => (
                        <li key={i}>
                          <ContextButton
                            className="min-h-8 text-left underline decoration-dotted underline-offset-2"
                            info={{
                              title: 'Mob checks',
                              subject: 'Gorkamunda · N26 · ' + gang.house,
                              details: (
                                <>
                                  <p>
                                    <GorkText text={m} />
                                  </p>
                                  <p>
                                    Check the active roster and its equipment. Dead and retired
                                    fighters are excluded. You can save an unfinished mob and
                                    resolve this before play.
                                  </p>
                                </>
                              ),
                              source: supplement + '#page=' + (gang.house === orks ? 6 : 18)
                            }}
                          >
                            {m}
                          </ContextButton>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <details>
                  <summary className="focus-ring-primary cursor-pointer py-2 font-bold text-accent">
                    Field guide &amp; campaign tools
                  </summary>
                  <MobLibrary initial={gang.house} />
                </details>
              </Card>
            )}
            <div className="flex items-center justify-between gap-2">
              <SectionHeader title="Fighters" count={gang.fighters.length} />
              <Button onClick={() => show({ title: 'Add fighter' })}>
                <Plus size={16} />
                Add fighter
              </Button>
            </div>
            {!mob && gang.fighters.length === 0 && (
              <p className="text-sm text-muted">
                Choose a 2023 or 2026 preset or enter a custom fighter. Check rules and prices
                against your edition.
              </p>
            )}
            {gang.fighters.map((f) => (
              <Card key={f.id} className="grid min-w-0 gap-2" padding="sm">
                <div className="flex items-start justify-between gap-2">
                  <Picture name={f.type} customPhoto={f.photo} house={gang.house} size="portrait" />
                  <div className="grid min-w-0 flex-1 gap-1">
                    <h3 className="font-bold text-foreground">{f.name}</h3>
                    <p className="flex items-center gap-1 text-xs text-muted">
                      <Glyph kind="fighter" name={f.type} role={f.role} />
                      {[f.type, f.role].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="flex items-center gap-1 font-mono text-sm font-bold text-accent">
                      <Glyph kind="cost" name={unit} className="size-3 shrink-0" />
                      {fighterCost(f)} {unit}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      aria-label={'Edit ' + f.name}
                      onClick={() => show({ title: 'Edit fighter', fighter: f })}
                    >
                      <Pencil size={14} />
                    </Button>
                  </div>
                </div>
                {mob && f.ownerId && (
                  <p className="text-sm">
                    <Glyph kind="fighter" name="Owner" /> Owner ·{' '}
                    {gang.fighters.find((owner) => owner.id === f.ownerId)?.name ?? 'Unassigned'}
                  </p>
                )}
                <Profile
                  name={f.name}
                  stats={f.stats}
                  edition={mob ? '2026' : f.edition}
                  save={f.save}
                />
                {mob &&
                  presetsFor(gang.house, '2026', gang.variant)
                    .filter((p) => p.name === f.type)
                    .map((p) => (
                      <details key={p.name} className="text-sm">
                        <summary className="cursor-pointer font-bold text-accent">
                          <Glyph kind="rule" name="Fighter rules" className="mr-1 size-4" />
                          Fighter rules
                        </summary>
                        {p.guidance && (
                          <p>
                            <GorkText text={p.guidance} />
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          {p.rules?.map((name) => (
                            <FighterDetail key={name} name={name} edition="2026" url={p.url} />
                          ))}
                        </div>
                      </details>
                    ))}
                {f.equipment.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {f.equipment.map((e, i) =>
                      mob ? (
                        <GearDetail key={i} house={gang.house} name={e.name} />
                      ) : (
                        <Detail key={i} kind="equipment" name={e.name} edition={f.edition} />
                      )
                    )}
                  </div>
                )}
                {f.skills.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {f.skills.map((name, i) => (
                      <FighterDetail
                        key={i}
                        kind="skill"
                        name={name}
                        edition={mob ? '2026' : f.edition}
                      />
                    ))}
                  </div>
                )}
                {f.notes && (
                  <p className="whitespace-pre-wrap text-sm text-body">
                    <RuleText text={f.notes} edition={mob ? '2026' : f.edition} />
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <ContextButton
                    info={{ title: f.status, subject: f.name, details: statusNotes[f.status] }}
                  >
                    <Tag
                      variant={f.status === 'Active' ? 'success' : 'default'}
                      size="sm"
                      className="gap-1"
                    >
                      <Glyph kind="status" name={f.status} className="size-3 shrink-0" />
                      {f.status}
                    </Tag>
                  </ContextButton>
                  <ContextButton
                    className="type-label flex min-h-8 items-center gap-1"
                    info={{
                      title: mob ? 'Skars' : 'XP',
                      value: String(f.xp),
                      subject: f.name,
                      details:
                        'Skars track experience. At 13 Skars, promote a Yoof to a Boy or a Recruit to an Aktivist and choose a specialisation.',
                      source: supplement + '#page=' + (gang.house === orks ? 6 : 18)
                    }}
                  >
                    <Glyph kind="stat" name={mob ? 'Skars' : 'XP'} className="size-3 shrink-0" />
                    {f.xp} {mob ? 'Skars' : 'XP'}
                  </ContextButton>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-auto"
                    aria-label={'Remove ' + f.name}
                    onClick={() => show({ title: 'Remove fighter', fighter: f })}
                  >
                    Remove
                  </Button>
                </div>
              </Card>
            ))}
            <SectionHeader title="Stash & vehicles" />
            <div className="grid gap-2 text-sm text-body">
              {[...gang.stash, ...gang.vehicles].map((v, i) => {
                const isVehicle = i >= gang.stash.length;
                const name = v.name;
                return (
                  <div key={i} className="flex items-center gap-2">
                    {!mob && <Picture name={name} size="item" />}
                    <div className="min-w-0 flex-1">
                      {mob ? (
                        isVehicle ? (
                          <VehicleLoadout name={name} />
                        ) : (
                          <GearDetail house={gang.house} name={name} />
                        )
                      ) : (
                        <Detail kind={isVehicle ? 'vehicle' : 'equipment'} name={name} />
                      )}
                    </div>
                    <span className="flex items-center gap-1">
                      <Glyph kind="cost" name={unit} className="size-3 shrink-0" />
                      {v.cost} {unit}
                    </span>
                  </div>
                );
              })}
              <Button variant="secondary" onClick={() => show({ title: 'Edit gang' })}>
                Manage gang, stash &amp; vehicles
              </Button>
            </div>
          </>
        )}
      </div>
      {panel && (
        <Sheet
          open
          onClose={() => {
            if (!busy) show();
          }}
          title={panel.title}
          fullScreen={
            panel.title === 'Edit gang' ||
            panel.title === 'Add fighter' ||
            panel.title === 'Edit fighter'
          }
        >
          {panel.title === 'Import gang' && (
            <div className="grid gap-3 text-sm [overflow-wrap:anywhere]">
              <h3 className="flex items-center gap-1 font-bold">
                <Glyph kind="gang" name={panel.preview.gang.house} />
                {panel.preview.gang.name} · {panel.preview.gang.house}
              </h3>
              <p>
                {panel.preview.gang.fighters.length} fighters · {rosterCost(panel.preview.gang)}{' '}
                {currency(panel.preview.gang.house)}· {panel.preview.gang.credits}{' '}
                {currency(panel.preview.gang.house)} on hand
              </p>
              {panel.preview.gang.fighters.map((f) => (
                <p key={f.id} className="flex items-center gap-1">
                  <Glyph kind="fighter" name={f.type} role={f.role} />
                  {f.name} · {f.type} · {fighterCost(f)} {currency(panel.preview.gang.house)}
                </p>
              ))}
              {panel.preview.warnings.map((w, i) => (
                <p className="text-warning-fg" key={i}>
                  <Glyph kind="status" name="Warning" className="mr-1 size-4" />
                  {w}
                </p>
              ))}
              <p>Only this copy will be saved. Check campaign details and prices before playing.</p>
              <Button disabled={busy} onClick={() => save(panel.preview.gang)}>
                Import as new gang
              </Button>
            </div>
          )}
          {(panel.title === 'New gang' || panel.title === 'Edit gang') && (
            <GangEditor initial={gang} defaultHouse={panel.house} onSave={save} busy={busy} />
          )}
          {gang && (panel.title === 'Add fighter' || panel.title === 'Edit fighter') && (
            <FighterEditor
              house={gang.house}
              roster={gang.fighters}
              variant={gang.variant}
              initial={panel.fighter}
              busy={busy}
              onCancel={() => show()}
              onSave={(fighter) =>
                save({
                  ...gang,
                  fighters: panel.fighter
                    ? gang.fighters.map((f) => (f.id === fighter.id ? fighter : f))
                    : [...gang.fighters, fighter]
                })
              }
            />
          )}
          {gang && (panel.title === 'Delete gang' || panel.title === 'Remove fighter') && (
            <div className="grid gap-3">
              <p data-puppy-original="" className="text-sm [overflow-wrap:anywhere]">
                {puppyConfirmation(
                  `Permanently remove ${
                    panel.title === 'Delete gang'
                      ? gang.name + ' and all of its fighters'
                      : panel.fighter?.name
                  }? This cannot be undone.`
                )}
              </p>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" disabled={busy} onClick={() => show()}>
                  Cancel
                </Button>
                <Button
                  variant="error"
                  disabled={busy}
                  onClick={() =>
                    panel.title === 'Delete gang'
                      ? remove(gang)
                      : save({
                          ...gang,
                          fighters: gang.fighters
                            .filter((f) => f.id !== panel.fighter?.id)
                            .map((f) =>
                              f.ownerId === panel.fighter?.id ? { ...f, ownerId: undefined } : f
                            )
                        })
                  }
                >
                  {panel.title}
                </Button>
              </div>
            </div>
          )}
          {warning}
        </Sheet>
      )}
    </AppLayout>
  );
}

export default function Necromunda() {
  const { gangId } = useParams();
  const { pathname } = useLocation();
  const { profile, loading, refresh } = useProfileContext();
  if (pathname.replace(/\/$/, '') === home + '/reference') return <Reference />;
  if (!profile)
    return (
      <AppLayout title="Necromunda">
        {loading ? (
          <Loader />
        ) : (
          <Alert variant="warning" title="Connect to Depot to manage gangs">
            <Button variant="secondary" onClick={() => void refresh()}>
              Retry
            </Button>
          </Alert>
        )}
      </AppLayout>
    );
  return <Library key={profile.id + '/' + (gangId ?? '')} profileId={profile.id} gangId={gangId} />;
}
