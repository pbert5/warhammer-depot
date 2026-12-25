import { GuideLink } from './gang-guide';
import { guides, guideFor } from './gang-guide-data';
import { GoliathLink } from './goliath-guide';
import { MobPhoto, portraitFor } from '../gorkamunda/gork-photos';
import { Library as MobRoster } from '../gorkamunda';
import { MobLaunch } from '../gorkamunda/gork-library';
import { GangEditor as NewGangEditor } from '../gorkamunda/gang-editor';
import { currency, isMob } from '../gorkamunda/gork';
import { fighterRules, goliathFighters } from './goliath-fighters';
import { Profile, SkillButton } from './fighter-context';
import { EquipmentCard } from './equipment-card';
import { ContextProvider, ContextButton, StatCell } from './context';
import { Picture } from './photos';
import { Glyph } from './glyph';
import catalogue from './catalogue.json';
import { useEffect, useState, type ReactNode } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Download,
  Factory,
  Store,
  Pencil,
  Plus,
  Trash2,
  Wrench,
  Boxes,
  Truck
} from 'lucide-react';
import AppLayout from '@/components/layout';
import { Alert, Button, Card, Loader, SectionHeader, Sheet, Tag } from '@/components/ui';
import ImportButton from '@/components/shared/import-button';
import InfoChip from '@/components/shared/info-chip';
import { useProfileContext } from '@/contexts/profile/context';
import { Link, useNavigate } from '@/lib/navigation';
import { downloadFile } from '@/utils/file';
import { FighterEditor } from './fighter-editor';
import { CollectionFighterHints } from './collection-hints';
import { TradingPost } from './trading-post';
import Collection from './collection';
import { GangEditor } from './gang-editor';
import { importGang } from './import-gang';
import { fighterCost, itemCost, rosterCost, validateGang, type Fighter, type Gang } from './model';
import { Reference } from './reference';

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
  | { title: 'Trading Post' }
  | { title: 'Add fighter' }
  | { title: 'Fighter details'; fighterId: string }
  | { title: 'Edit fighter'; fighter: Fighter; fromDetails?: boolean; equip?: boolean }
  | { title: 'Remove fighter'; fighter: Fighter }
  | { title: 'Import gang'; preview: ReturnType<typeof importGang> };

const statusNotes: Record<Fighter['status'], string> = {
  Active: 'Available for selection when assembling the crew for a battle.',
  Recovery:
    'Recovering from an injury. Check the campaign recovery rules before fielding this fighter again.',
  Captured: 'Held by another gang. Track rescue, release or ransom in the campaign notes.',
  Enslaved: 'Held in servitude. Use the campaign rules to resolve their fate.',
  Starved:
    'Suffering from hunger. Check the campaign’s starvation effects when using this fighter.',
  Retired:
    'No longer fighting. This fighter and their equipment are excluded from the roster cost.',
  Dead: 'This fighter’s record is preserved. Neither the fighter nor their equipment counts towards the roster cost.'
};

function costInfo(f: Fighter) {
  return {
    title: 'Fighter cost',
    subject: f.name,
    value: fighterCost(f) + ' cr',
    details: (
      <div className="grid gap-1">
        <p className="flex justify-between gap-2">
          <span>{f.type || 'Fighter'} · Base cost</span>
          <b className="shrink-0">{f.cost} cr</b>
        </p>
        {f.equipment.map((item, i) => (
          <p key={i} className="flex justify-between gap-2">
            <span>{item.name}</span>
            <b className="shrink-0">{item.cost} cr</b>
          </p>
        ))}
        {(f.status === 'Dead' || f.status === 'Retired') && <p>{statusNotes[f.status]}</p>}
      </div>
    )
  };
}

function FighterType({ fighter, house }: { fighter: Fighter; house: string }) {
  const preset =
    fighter.edition === '2026' && house === 'House Goliath'
      ? goliathFighters.find((f) => f.name === fighter.type)
      : fighter.edition === "2026" ? guideFor(house)?.fighters.find((f) => f.name === fighter.type) : undefined;
  return (
    <ContextButton
      className="text-left text-muted hover:underline"
      info={{
        title: fighter.type || 'Fighter',
        subject: [house, fighter.role].filter(Boolean).join(' · '),
        details: (
          <>
            {preset && <p>{preset.guidance}</p>}
            <Profile {...fighter} />
          </>
        ),
        source: preset?.url
      }}
    >
      <Glyph kind="fighter" name={fighter.type} role={fighter.role} className="mr-1 size-3" />
      {[fighter.type, fighter.role].filter(Boolean).join(' · ') || 'Fighter'}
    </ContextButton>
  );
}

function FighterSummary({
  fighter,
  house,
  equip,
  actions,
  children
}: {
  fighter: Fighter;
  house: string;
  equip: () => void;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const modern = fighter.edition === '2026';
  const preset =
    modern && house === 'House Goliath'
      ? goliathFighters.find((f) => f.name === fighter.type)
      : fighter.edition === "2026" ? guideFor(house)?.fighters.find((f) => f.name === fighter.type) : undefined;
  return (
    <div className="@container min-w-0">
      <div className="grid min-w-0 gap-2 @min-[44rem]:grid-cols-2 @min-[44rem]:grid-rows-[auto_1fr] @min-[44rem]:gap-x-4">
        <div className="grid min-w-0 content-start gap-2">
          {children}
          <Profile {...fighter} />
        </div>
        <div className="grid min-w-0 content-start gap-2 @min-[44rem]:row-span-2 @min-[44rem]:border-l @min-[44rem]:border-border-subtle @min-[44rem]:pl-4">
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            <ContextButton
              info={costInfo(fighter)}
              className="min-h-7 text-left text-xs text-muted tabular-nums hover:underline"
            >
              {fighter.cost} cr base · {itemCost(fighter.equipment)} cr gear
            </ContextButton>
            <Button
              size="sm"
              variant="ghost"
              aria-label={'Manage loadout for ' + fighter.name}
              className="px-1 text-accent"
              onClick={equip}
            >
              <Wrench size={14} aria-hidden="true" />
              {fighter.equipment.length ? 'Edit loadout' : 'Equip fighter'}
            </Button>
          </div>
          {fighter.equipment.map((item, index) => (
            <EquipmentCard key={index} item={item} house={house} edition={fighter.edition} />
          ))}
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          {(fighter.skills.length > 0 || !!preset?.rules.length) && (
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="type-label">Skills &amp; rules</span>
              {fighter.skills.map((name, index) => (
                <SkillButton key={index} name={name} edition={fighter.edition} />
              ))}
              {preset?.rules.map((name) => (
                <InfoChip
                  key={name}
                  title={name}
                  subtitle={preset.name}
                  variant="secondary"
                  tagClassName="min-h-7"
                  details={fighterRules[name] ?? preset.guidance}
                />
              ))}
            </div>
          )}
          {fighter.notes && (
            <p className="whitespace-pre-wrap text-sm text-body">{fighter.notes}</p>
          )}
          <div className="mt-auto flex items-center gap-2 border-t border-border-subtle pt-1.5">
            <ContextButton
              className="min-h-8"
              info={{
                title: fighter.status,
                subject: fighter.name,
                details: statusNotes[fighter.status]
              }}
            >
              <Tag variant={fighter.status === 'Active' ? 'success' : 'default'} size="sm">
                <Glyph kind="status" name={fighter.status} className="mr-1 size-3" />
                {fighter.status}
              </Tag>
            </ContextButton>
            <ContextButton
              className="type-label min-h-8 hover:underline"
              info={{
                title: 'Experience',
                subject: fighter.name,
                value: fighter.xp + ' XP',
                details:
                  'Experience points track this fighter’s progress towards advancements. Record XP earned in battle and update the profile when an advancement is applied.'
              }}
            >
              {fighter.xp} XP
            </ContextButton>
            {actions}
          </div>
        </div>
      </div>
    </div>
  );
}

function Library({ profileId, gangId }: { profileId: string; gangId?: string }) {
  const navigate = useNavigate();
  const [gangs, setGangs] = useState<Gang[]>();
  const [panel, open] = useState<Panel>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const gang = gangId ? gangs?.[0] : undefined;
  const viewedFighter =
    panel?.title === 'Fighter details'
      ? gang?.fighters.find((fighter) => fighter.id === panel.fighterId)
      : undefined;
  const returnPanel: Panel | undefined =
    panel?.title === 'Edit fighter' && panel.fromDetails
      ? { title: 'Fighter details', fighterId: panel.fighter.id }
      : undefined;

  useEffect(() => {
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
  }, [profileId, gangId]);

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
  const save = (next: Gang, afterSave?: Panel) =>
    void run(async () => {
      const saved = await request<Gang>(profileId, gang ? '/' + gang.id : '', {
        method: gang ? 'PUT' : 'POST',
        body: JSON.stringify(validateGang(next))
      });
      show(afterSave);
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
  if (gang && isMob(gang.house)) return <MobRoster key={gang.id} initial={gang} profileId={profileId} gangId={gang.id} />;
  const title = gang?.name ?? (gangId ? 'Gang' : 'Gangs');
  const total = gang ? rosterCost(gang) : 0;

  return (
    <AppLayout
      title={title + ' · Necromunda'}
      heading={{
        title,
        subtitle: gang ? undefined : 'Necromunda',
        meta: gang && (
          <p className="flex min-w-0 items-center gap-1 text-xs text-muted">
            <Glyph kind="gang" name={gang.house} className="size-3" />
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
                onClick: () => downloadFile(gang.name + '.json', JSON.stringify(gang, null, 2))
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
            <MobLaunch start={house => show({ title: 'New gang', house })} />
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
                  {[...new Set([...catalogue.houses, ...guides.map(g => g.house)])].map((h) => (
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
                    <Plus size={14} /> Custom gang
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {gangs.map((g) => (
                  <Link key={g.id} to={detail(g.id)} className="min-w-0 focus-ring-primary">
                    <Card interactive className="flex h-full items-center justify-between gap-3">
                      {isMob(g.house) ? <MobPhoto name={g.house} model={portraitFor(g.house)!} className="size-16" interactive={false}/> : <Picture name={g.house} size="gang" interactive={false} />}
                      <div className="grid min-w-0 flex-1 gap-1">
                        <span className="type-label flex items-center gap-1">
                          <Glyph kind="gang" name={g.house} />
                          {g.house}
                        </span>
                        <h2 className="font-bold text-foreground">{g.name}</h2>
                        <span className="text-sm text-muted">
                          {g.fighters.length} fighters · {rosterCost(g)} {currency(g.house)}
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
                {[
                  [
                    'Roster cost',
                    total + ' cr',
                    'Fighters and gear · ' +
                      (total - itemCost(gang.stash) - itemCost(gang.vehicles)) +
                      ' cr\nStash · ' +
                      itemCost(gang.stash) +
                      ' cr\nVehicles · ' +
                      itemCost(gang.vehicles) +
                      ' cr\n\nDead and retired fighters and their gear are excluded.'
                  ],
                  [
                    'On hand',
                    gang.credits + ' cr',
                    'Credits in the gang’s treasury. Trading Post purchases use this balance. Editing the roster does not automatically spend credits.'
                  ],
                  [
                    'Reputation',
                    String(gang.reputation),
                    'The gang’s standing in the campaign. Record gains and losses from battle rewards and campaign events here.'
                  ]
                ].map(([label, value, details]) => (
                  <StatCell
                    key={label}
                    label={label}
                    info={{
                      title: label,
                      value,
                      subject: gang.name,
                      details: <p className="whitespace-pre-line">{details}</p>
                    }}
                    className="rounded-xs"
                    termClass="type-label"
                    valueClass="text-lg font-bold text-foreground"
                  />
                ))}
              </dl>
              {gang.budget > 0 && (
                <ContextButton
                  className="grid gap-1"
                  info={{
                    title: 'Roster limit',
                    subject: gang.name,
                    value: total + ' / ' + gang.budget + ' cr',
                    details:
                      'The bar compares the roster cost with the spending limit. Remaining credits are room in this budget. The treasury is tracked separately under On hand.'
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
                    <span>Limit {gang.budget} cr</span>
                    <span className={total > gang.budget ? 'font-bold text-danger-fg' : ''}>
                      {Math.abs(gang.budget - total)} cr{' '}
                      {total > gang.budget ? 'over limit' : 'remaining'}
                    </span>
                  </span>
                </ContextButton>
              )}
              {(gang.campaign || gang.variant) && (
                <p className="text-sm font-medium">
                  {[gang.campaign, gang.variant].filter(Boolean).join(' · ')}
                </p>
              )}
              <Button variant="secondary" onClick={() => show({ title: 'Trading Post' })}>
                <Store size={16} />
                Trading Post
              </Button>
              {gang.notes && <p className="whitespace-pre-wrap text-sm text-body">{gang.notes}</p>}
            </Card>
            {gang.house === 'House Goliath' && <GoliathLink />}
            {guideFor(gang.house) && <GuideLink guide={guideFor(gang.house)!} />}
            <div className="flex items-center justify-between gap-2">
              <SectionHeader title="Fighters" count={gang.fighters.length} />
              <Button onClick={() => show({ title: 'Add fighter' })}>
                <Plus size={16} />
                Add fighter
              </Button>
            </div>
            {gang.fighters.length === 0 && (
              <p className="text-sm text-muted">
                Start with an editable {gang.house === "House Goliath" || guideFor(gang.house) ? 'N26 or 2023' : '2023'}{' '}
                preset or enter a custom fighter. Check rules and prices against your edition.
              </p>
            )}
            <div className="grid min-w-0 gap-3 empty:hidden lg:grid-cols-2">
              {gang.fighters.map((f) => (
                <Card key={f.id} className="min-w-0 only:col-span-full" padding="sm">
                  <FighterSummary
                    fighter={f}
                    house={gang.house}
                    equip={() => show({ title: 'Edit fighter', fighter: f, equip: true })}
                    actions={
                      <Button
                        size="sm"
                        variant="ghost"
                        className="ml-auto"
                        aria-label={'Remove ' + f.name}
                        onClick={() => show({ title: 'Remove fighter', fighter: f })}
                      >
                        Remove
                      </Button>
                    }
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Picture
                        name={f.type}
                        house={gang.house}
                        size="portrait"
                        customPhoto={f.photo}
                      />
                      <div className="grid min-w-0 flex-1 gap-1">
                        <h3 className="font-bold text-foreground">
                          <button
                            type="button"
                            className="focus-ring-primary rounded-xs text-left text-accent underline-offset-2 hover:underline [overflow-wrap:anywhere]"
                            aria-label={'Open details for ' + f.name}
                            onClick={() => show({ title: 'Fighter details', fighterId: f.id })}
                          >
                            {f.name}
                          </button>
                        </h3>
                        <p className="text-xs text-muted">
                          <FighterType fighter={f} house={gang.house} />
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <ContextButton
                          info={costInfo(f)}
                          className="min-h-9 font-mono text-sm font-bold text-accent hover:underline"
                        >
                          {fighterCost(f)} cr
                        </ContextButton>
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
                  </FighterSummary>
                </Card>
              ))}
            </div>
            <SectionHeader
              title="Stash & vehicles"
              count={gang.stash.length + gang.vehicles.length}
            />
            <div className="grid gap-2 text-sm text-body">
              {[gang.stash, gang.vehicles].map(
                (items, group) =>
                  items.length > 0 && (
                    <div key={group} className="grid min-w-0 gap-2">
                      <ContextButton
                        className="flex min-h-8 items-center gap-2 text-xs font-semibold text-muted"
                        info={{
                          title: group ? 'Vehicles' : 'Stash',
                          subject: gang.name,
                          value: itemCost(items) + ' cr',
                          details: group
                            ? 'The combined cost of the gang’s vehicles counts towards the roster limit. Manage vehicles in the gang editor.'
                            : 'Equipment held by the gang counts towards roster cost even while unassigned. Use the Trading Post to transfer it to a fighter or sell it.'
                        }}
                      >
                        {group ? (
                          <Truck size={16} aria-hidden="true" />
                        ) : (
                          <Boxes size={16} aria-hidden="true" />
                        )}
                        {group ? 'Vehicles' : 'Stash'} · {items.length}
                        <span className="ml-auto font-mono">{itemCost(items)} cr</span>
                      </ContextButton>
                      <div className="grid min-w-0 gap-2 lg:[grid-template-columns:repeat(auto-fit,minmax(22rem,1fr))]">
                        {items.map((item, i) => (
                          <EquipmentCard
                            key={i}
                            item={item}
                            house={gang.house}
                            vehicle={group === 1}
                          />
                        ))}
                      </div>
                    </div>
                  )
              )}
              <Button variant="secondary" onClick={() => show({ title: 'Edit gang' })}>
                Manage gang, stash &amp; vehicles
              </Button>
            </div>
          </>
        )}
      </div>
      {panel && (
        <Sheet
          key={viewedFighter ? 'fighter-details' : 'gang-panel'}
          open
          onClose={() => {
            if (!busy) show(returnPanel);
          }}
          title={viewedFighter?.name ?? panel.title}
        >
          {gang && viewedFighter && (
            <div className="grid min-w-0 gap-3 [overflow-wrap:anywhere]">
              <FighterSummary
                fighter={viewedFighter}
                house={gang.house}
                equip={() =>
                  show({
                    title: 'Edit fighter',
                    fighter: viewedFighter,
                    fromDetails: true,
                    equip: true
                  })
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Picture
                    name={viewedFighter.type}
                    house={gang.house}
                    size="portrait"
                    customPhoto={viewedFighter.photo}
                  />
                  <p className="min-w-32 flex-1 text-sm text-muted">
                    <FighterType fighter={viewedFighter} house={gang.house} /> ·{' '}
                    <ContextButton info={costInfo(viewedFighter)}>
                      {fighterCost(viewedFighter)} cr
                    </ContextButton>
                  </p>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      show({ title: 'Edit fighter', fighter: viewedFighter, fromDetails: true })
                    }
                  >
                    <Pencil size={16} aria-hidden="true" /> Edit fighter
                  </Button>
                </div>
              </FighterSummary>
            </div>
          )}
          {gang && panel.title === 'Trading Post' && (
            <fieldset disabled={busy} className="min-w-0">
              <TradingPost gang={gang} onSave={save} onCancel={() => show()} />
            </fieldset>
          )}
          {panel.title === 'Import gang' && (
            <div className="grid gap-3 text-sm [overflow-wrap:anywhere]">
              <h3 className="font-bold">
                {panel.preview.gang.name} · {panel.preview.gang.house}
              </h3>
              <p>
                {panel.preview.gang.fighters.length} fighters · {rosterCost(panel.preview.gang)} {currency(panel.preview.gang.house)}
                · {panel.preview.gang.credits} {currency(panel.preview.gang.house)} on hand
              </p>
              {panel.preview.gang.fighters.map((f) => (
                <p key={f.id}>
                  {f.name} · {f.type} · {fighterCost(f)} {currency(panel.preview.gang.house)}
                </p>
              ))}
              {panel.preview.warnings.map((w, i) => (
                <p className="text-warning-fg" key={i}>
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
            gang ? <GangEditor initial={gang} onSave={save} busy={busy} /> : <NewGangEditor defaultHouse={panel.house} onSave={save} busy={busy} />
          )}
          {gang && (panel.title === 'Add fighter' || panel.title === 'Edit fighter') && (
            <>
              {panel.title === 'Add fighter' && (
                <CollectionFighterHints
                  profileId={profileId}
                  house={gang.house}
                  roster={gang.fighters}
                />
              )}
              <FighterEditor
                profileId={profileId}
                roster={gang.fighters}
                house={gang.house}
                variant={gang.variant}
                initial={panel.title === 'Edit fighter' ? panel.fighter : undefined}
                equip={panel.title === 'Edit fighter' && panel.equip}
                busy={busy}
                onCancel={() => show(returnPanel)}
                onSave={(fighter) =>
                  save(
                    {
                      ...gang,
                      fighters:
                        panel.title === 'Edit fighter'
                          ? gang.fighters.map((f) => (f.id === fighter.id ? fighter : f))
                          : [...gang.fighters, fighter]
                    },
                    returnPanel
                  )
                }
              />
            </>
          )}
          {gang && (panel.title === 'Delete gang' || panel.title === 'Remove fighter') && (
            <div className="grid gap-3">
              <p className="text-sm [overflow-wrap:anywhere]">
                Permanently remove{' '}
                {panel.title === 'Delete gang'
                  ? gang.name + ' and all of its fighters'
                  : panel.fighter?.name}
                ? This cannot be undone.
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
                          fighters: gang.fighters.filter((f) => f.id !== panel.fighter?.id)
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
  const { pathname } = useLocation();
  return (
    <ContextProvider key={pathname}>
      <NecromundaPage />
    </ContextProvider>
  );
}

function NecromundaPage() {
  const { gangId } = useParams();
  const { pathname } = useLocation();
  const { profile, loading, refresh } = useProfileContext();
  if (pathname.replace(/\/$/, '') === home + '/reference')
    return <Reference key={profile?.id} profileId={profile?.id} request={request} />;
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
  if (pathname.replace(/\/$/, '') === home + '/collection')
    return <Collection key={profile.id} profileId={profile.id} />;
  return <Library key={profile.id + '/' + (gangId ?? '')} profileId={profile.id} gangId={gangId} />;
}
