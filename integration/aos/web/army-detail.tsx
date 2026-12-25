import { BookOpen, Copy, Crown, Download, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button, Card, SectionHeader } from '@/components/ui';
import { Link } from '@/lib/navigation';
import { downloadFile } from '@/utils/file';
import {
  armyOptions,
  armyCost,
  regimentName,
  unitOptions,
  modelCount,
  unitCost,
  type Army,
  type Unit
} from './army-model';
import { groups, labels, role, rosterText, suggestions } from './roster';
import { home } from './library';
import { factions, source } from './catalogue';
import { AosPortrait, aosPhotoFor } from './aos-art';
import { AosCoverageChip, AosFactChip, AosTypeGlyph, aosFact } from './aos-info';

interface Props {
  army: Army;
  add: (regiment?: number) => void;
  view: (unit: Unit) => void;
  edit: (unit: Unit) => void;
  remove: (unit: Unit) => void;
  duplicate: () => void;
  destroy: () => void;
}

export function UnitDetails({ unit, faction }: { unit: Unit; faction?: string }) {
  const models = modelCount(unit);
  return (
    <div className="grid min-w-0 gap-2 text-sm">
      <div className="flex flex-wrap items-center gap-1 text-muted">
        <AosFactChip {...aosFact.regiment(regimentName(unit.regiment), unit.name)}>
          <span className="inline-flex items-center gap-1"><AosTypeGlyph type="regiment" />{regimentName(unit.regiment)}</span>
        </AosFactChip>
        <AosFactChip {...aosFact.models(models, unit.name, unit.reinforced)}>
          {models} {models === 1 ? 'model' : 'models'}
        </AosFactChip>
        <AosFactChip {...aosFact.savedPoints(unitCost(unit), unit.name)} variant="primary">
          <span className="font-mono font-bold">{unitCost(unit)} pts</span>
        </AosFactChip>
      </div>
      {faction && (
        <AosPortrait
          asset={aosPhotoFor('unit', faction, unit.name)}
          name={unit.name}
          className="size-24"
        />
      )}
      <UnitConfiguration unit={unit} faction={faction} />
    </div>
  );
}

function UnitConfiguration({ unit, faction }: { unit: Unit; faction?: string }) {
  const unitRole = role(unit);
  return (
    <>
      {(unitRole || unit.unique || unit.legends) && (
        <div className="flex flex-wrap gap-1">
          {unitRole && (
            <AosFactChip
              title={unitRole}
              subtitle={unit.name}
              details={unitRole === 'General'
                ? 'This hero is assigned as the army general in the saved roster. Confirm the general and regiment requirements in the current battlepack.'
                : 'This role comes from the saved roster assignment and source flags. It is not a substitute for checking warscroll eligibility.'}
              variant="primary"
            >
              {unitRole}
            </AosFactChip>
          )}
          {unit.unique && (
            <AosFactChip title="Unique" subtitle={unit.name} details="This catalogue entry is marked Unique. The current battlepack determines whether duplicate selections are prohibited and how exceptions apply.">
              Unique
            </AosFactChip>
          )}
          {unit.legends && (
            <AosFactChip title="Legends" subtitle={unit.name} details="This entry is marked Legends. Availability depends on the battlepack or event; check the current official rules before including it." variant="warning">
              Legends
            </AosFactChip>
          )}
        </div>
      )}
      {unitOptions.map(
        (key) =>
          unit[key] && (
            <div key={key} className="flex items-center gap-2 text-xs text-body">
              {faction && (
                <AosPortrait
                  asset={aosPhotoFor('option', faction, unit[key], key)}
                  name={unit[key] ?? key}
                  className="size-11"
                />
              )}
              <AosFactChip
                {...aosFact.option(labels[key], unit[key]!, unit.costs?.[key], unit.name)}
              >
                {labels[key]} · {unit[key]}
                {unit.costs?.[key] ? ' · ' + unit.costs[key] + ' pts' : ''}
              </AosFactChip>
            </div>
          )
      )}
      {unit.notes && <p className="text-sm whitespace-pre-wrap text-body">{unit.notes}</p>}
      {faction && (
        <div className="grid gap-1 border-t border-border-subtle pt-2 text-xs text-muted">
          <AosCoverageChip subject={unit.name} sourceUrl={source} />
          <Link
            className="focus-ring-primary inline-flex w-fit items-center gap-1 font-bold text-accent hover:underline"
            to={home + '/reference?' + new URLSearchParams({ faction, unit: unit.name })}
          >
            <BookOpen size={14} aria-hidden="true" /> Reference · Age of Sigmar 4th edition
          </Link>
          <span>Battle-profile data here covers identity, size, points and flags. Check the linked warscroll for abilities, weapons and regiment eligibility.</span>
        </div>
      )}
    </>
  );
}

export function ArmyDetail({ army, add, view, edit, remove, duplicate, destroy }: Props) {
  const total = armyCost(army);
  const remaining = army.limit - total;
  const models = army.units.reduce((count, u) => count + modelCount(u), 0);
  const regiments = groups(army);
  const hints = suggestions(army);
  const faction = factions.find((f) => f.name === army.faction);
  return (
    <>
      <Card className="grid min-w-0 gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <AosFactChip
            {...aosFact.savedPoints(total, army.name)}
            variant={remaining < 0 ? 'danger' : 'primary'}
          >
            <span className="font-mono text-foreground"><strong className="text-2xl">{total}</strong> / {army.limit} pts</span>
          </AosFactChip>
          <AosFactChip
            title={remaining < 0 ? 'Points over limit' : 'Points remaining'}
            subtitle={army.name}
            details={`The army limit is ${army.limit} points. This saved roster is ${Math.abs(remaining)} points ${remaining < 0 ? 'over the limit' : 'below the limit'}. Reinforcement and recorded enhancement costs are included in the total.`}
            variant={remaining < 0 ? 'danger' : 'primary'}
          >
            <span className="text-sm font-bold">{Math.abs(remaining)} pts {remaining < 0 ? 'over limit' : 'remaining'}</span>
          </AosFactChip>
        </div>
        <div className="h-1.5 overflow-hidden rounded-xs bg-surface-soft">
          <div
            className={'h-full ' + (remaining < 0 ? 'bg-danger-fg' : 'bg-accent-500')}
            style={{ width: Math.min(100, (total / army.limit) * 100) + '%' }}
          />
        </div>
        <dl className="grid grid-cols-3 gap-2">
          {([
            ['Regiments', regiments.filter((r) => r.number).length],
            ['Units', army.units.length],
            ['Models', models]
          ] as Array<[string, number]>).map(([label, n]) => (
            <div key={label}>
              <dt className="type-label">{label}</dt>
              <dd>
                <AosFactChip
                  title={label}
                  subtitle={army.name}
                  details={label === 'Regiments'
                    ? 'Regiments group units for the roster preview. Leaders and eligibility still need to be checked against the current battlepack.'
                    : label === 'Models'
                      ? 'The model count is the sum of each saved unit size, doubled for reinforced units.'
                      : 'The unit count is the number of saved unit entries in this roster.'}
                >
                  <span className="text-lg font-bold text-foreground">{n}</span>
                </AosFactChip>
              </dd>
            </div>
          ))}
        </dl>
        {armyOptions.some((key) => army[key]) && (
          <dl className="grid gap-2 border-t border-border-subtle pt-3 text-sm sm:grid-cols-2">
            {armyOptions.map(
              (key) =>
                army[key] && (
                  <div key={key}>
                    <dt className="type-label">{labels[key]}</dt>
                    <dd className="flex items-center gap-2">
                      <AosPortrait
                        asset={aosPhotoFor('option', army.faction, army[key], key)}
                        name={army[key]}
                        className="size-11"
                      />
                      <AosFactChip
                        {...aosFact.option(labels[key], army[key]!, army.costs?.[key], army.name)}
                      >
                        {army[key]}
                        {army.costs?.[key] ? ' · ' + army.costs[key] + ' pts' : ''}
                      </AosFactChip>
                    </dd>
                  </div>
                )
            )}
          </dl>
        )}
        {army.notes && <p className="text-sm whitespace-pre-wrap text-body">{army.notes}</p>}
      </Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionHeader title="Army list" />
        <Button onClick={() => add()}>
          <Plus size={16} />
          Add unit
        </Button>
      </div>
      {!army.units.length ? (
        <p className="text-sm text-muted">
          Start with a hero to lead your general’s regiment. You can also add units now and assign
          their leader later.
        </p>
      ) : (
        hints.length > 0 && (
          <ul className="grid list-inside list-disc gap-1 rounded-sm border border-warning-border bg-warning-surface p-3 text-sm text-warning-fg">
            {hints.map((hint) => (
              <li key={hint}>{hint}</li>
            ))}
          </ul>
        )
      )}
      {regiments.map(({ number, name, members, points }) => (
        <Card key={number} padding="none" className="min-w-0">
          <div className="flex items-center gap-2 border-b border-border-subtle bg-surface-muted px-3 py-2">
            {number === 1 && (
              <Crown
                className="shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
                size={16}
              />
            )}
            <h2 className="flex flex-1 items-center gap-1 text-sm font-bold"><AosTypeGlyph type="regiment" />{name}</h2>
            <AosFactChip {...aosFact.savedPoints(points, name)}>
              <span className="type-label">{points} pts</span>
            </AosFactChip>
            <Button
              variant="ghost"
              size="sm"
              aria-label={'Add unit to ' + name}
              onClick={() => add(number)}
            >
              <Plus size={16} />
            </Button>
          </div>
          <div className="divide-y divide-border-subtle">
            {members.map((u) => (
              <div key={u.id} className="grid min-w-0 gap-2 p-3">
                <div className="flex items-start gap-2">
                  <AosPortrait asset={aosPhotoFor('unit', army.faction, u.name)} name={u.name} />
                  <div className="grid min-w-0 flex-1 gap-1">
                    <h3 className="text-sm font-bold text-foreground">
                      <button
                        type="button"
                        className="focus-ring-primary text-left text-accent [overflow-wrap:anywhere] hover:underline"
                        onClick={() => view(u)}
                      >
                        {u.name}
                      </button>
                    </h3>
                    <span className="text-xs text-muted">
                      {modelCount(u)} {modelCount(u) === 1 ? 'model' : 'models'}
                      {u.reinforced ? ' · Reinforced' : ''}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-bold text-accent">
                    {unitCost(u)} pts
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label={'Edit ' + u.name}
                    onClick={() => edit(u)}
                  >
                    <Pencil size={14} />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={'Remove ' + u.name}
                    onClick={() => remove(u)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
                <UnitConfiguration unit={u} faction={army.faction} />
              </div>
            ))}
          </div>
        </Card>
      ))}
      <div className="grid gap-2 text-xs leading-relaxed text-muted">
        <p>
          Check regiment eligibility, enhancements and unit restrictions against your battlepack
          before playing.
        </p>
        <Link
          className="focus-ring-primary flex items-center gap-2 justify-self-start text-sm font-bold text-accent"
          to={
            home +
            '/reference' +
            (faction ? '?' + new URLSearchParams({ faction: faction.name }) : '')
          }
        >
          <BookOpen size={16} />
          Battle profiles and rules
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-4">
        <Button size="sm" variant="secondary" onClick={duplicate}>
          <Copy size={15} />
          Duplicate army
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            downloadFile(army.name + '.txt', rosterText(army), 'text/plain;charset=utf-8')
          }
        >
          <Download size={15} />
          Text list
        </Button>
        <Button size="sm" variant="error" className="sm:ml-auto" onClick={destroy}>
          <Trash2 size={15} />
          Delete army
        </Button>
      </div>
    </>
  );
}
