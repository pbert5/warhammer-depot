import { Fragment, useState } from 'react';
import { ModelGlyph } from '@/unit-art/model-glyph';
import { WeaponIcon } from '@/weapon-icons/weapon-icon';
import { eligibleBearers, equippedModels, separateWargearByType } from '@depot/core/utils/wargear';
import { Button } from '@/components/ui';
import QuantityStepper from '@/components/ui/quantity-stepper';
import { slugify } from '@depot/core/utils/slug';
import { cx } from '@/utils/cx';
import type { useLoadout } from './use-loadout';

type Editor = ReturnType<typeof useLoadout>;
const label = 'font-mono text-[11px] font-medium uppercase tracking-wide text-subtle';
const row = 'flex items-center justify-between gap-2 py-1 text-sm';
const panel = 'min-w-0 rounded-sm border border-border-subtle bg-surface-card px-3 py-2';

function ManualCounts({ faction, catalogue, equipment, selected, setManual, price }: Editor) {
  const { rangedWargear, meleeWargear, mixedWargear } = separateWargearByType(
    catalogue.flatMap((item) => ('ability' in item ? [] : [item]))
  );
  return (
    <>
      <p className="text-sm text-body">
        Manual counts · Check limits and replacements against the datasheet.
      </p>
      {Object.entries({
        Ranged: rangedWargear,
        Mixed: mixedWargear,
        Melee: meleeWargear,
        Abilities: equipment
      }).map(
        ([title, weapons]) =>
          weapons.length > 0 && (
            <div className={panel} key={title}>
              <h4 className={label}>{title}</h4>
              <div className="divide-y divide-border-subtle">
                {weapons.map((weapon) => {
                  const item = selected.find((w) => w.id === weapon.id);
                  const count = item?.bearers?.length ?? (item ? 1 : 0);
                  return (
                    <div className={row} key={weapon.id}>
                      <button
                        type="button"
                        aria-pressed={!!count}
                        data-testid={
                          'ability' in weapon
                            ? `wargear-ability-pill-${slugify(weapon.name)}`
                            : `wargear-pill-${weapon.id}`
                        }
                        className={cx(
                          'min-h-11 min-w-0 cursor-pointer text-left font-bold break-words focus-ring-primary',
                          count ? 'text-accent' : 'text-foreground'
                        )}
                        onClick={() => setManual(weapon, count ? 0 : 1)}
                      >
                        {'ability' in weapon ? null : (
                          <WeaponIcon
                            name={weapon.name}
                            faction={faction}
                            kind={title === 'Melee' ? 'melee' : title === 'Ranged' ? 'ranged' : undefined}
                          />
                        )}
                        {weapon.name}
                        {price(weapon.name) > 0 && (
                          <span className="ml-1 text-xs text-subtle">
                            +{price(weapon.name)} pts
                          </span>
                        )}
                      </button>
                      <QuantityStepper
                        value={count}
                        decreaseLabel={`Decrease ${weapon.name}`}
                        increaseLabel={`Increase ${weapon.name}`}
                        onDecrease={() => setManual(weapon, count - 1)}
                        onIncrease={() => setManual(weapon, count + 1)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )
      )}
    </>
  );
}

function Guided({ faction, unitName, plan, catalogue, draft, setPicks, price }: Editor) {
  const [target, setTarget] = useState('');
  const picks = draft.picks!;
  const models = equippedModels(plan, picks);
  const roles = [...new Set(models.map((m) => m.role))];
  const items = new Map(catalogue.map((item) => [item.id, item]));
  const bundle = (ids: string[]) => [...new Set(ids)].map((id) => {
    const count = ids.filter((weaponId) => weaponId === id).length;
    const item = items.get(id);
    return { id, item, name: String(item?.name), prefix: count > 1 ? count + '× ' : '' };
  });
  const bundleText = (ids: string[]) =>
    bundle(ids).map(({ prefix, name }) => prefix + name).join(' + ');
  const bundleWithIcons = (ids: string[]) =>
    bundle(ids).map(({ id, item, name, prefix }, index) => (
      <Fragment key={id}>
        {index > 0 && ' + '}
        {item && !('ability' in item) && (
          <WeaponIcon
            name={name}
            faction={faction}
            kind={item.type === 'Melee' ? 'melee' : item.type === 'Ranged' ? 'ranged' : undefined}
          />
        )}
        {prefix}{name}
      </Fragment>
    ));
  const groups = new Map<string, { role: string; weapons: string[]; count: number }>();
  for (const model of models) {
    const key = model.role + ':' + bundleText(model.weapons);
    const group = groups.get(key) ?? { role: model.role, weapons: model.weapons, count: 0 };
    group.count++;
    groups.set(key, group);
  }
  const eligible = models.filter((m) => plan.options.some((o) => !o.role || o.role === m.role));
  const focus = eligible.find((m) => m.key === target);
  return (
    <>
      <div className={panel} data-testid="equipped-models">
        <h3 className={label}>
          Equipped · {models.length} {models.length === 1 ? 'model' : 'models'}
        </h3>
        <div className="mt-1.5 grid gap-2 sm:grid-cols-2" aria-live="polite">
          {[...groups].map(([key, g]) => (
            <div key={key} className="flex items-start gap-2 text-sm">
              <span className="min-w-6 font-mono font-bold text-accent">{g.count}×</span>
              <div className="min-w-0 break-words">
                <div className="font-bold text-foreground">
                  <ModelGlyph faction={faction} unitName={unitName} role={g.role} roles={roles} /> {g.role}
                </div>
                <div className="text-body">{bundleWithIcons(g.weapons)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {plan.unparsed.length > 0 && (
        <p className="text-sm text-info-fg">
          Some rules need a manual check. See the datasheet below.
        </p>
      )}
      {eligible.length > 1 && (
        <label className="flex min-h-11 items-center gap-3 text-sm font-bold text-body">
          Assign to
          <select
            className="min-w-0 flex-1 rounded-sm border border-border-strong bg-surface-card px-2 h-11 text-foreground focus-ring-primary"
            value={focus?.key ?? ''}
            onChange={(e) => setTarget(e.target.value)}
          >
            <option value="">Auto · first eligible model</option>
            {eligible.map((m) => (
              <option key={m.key}>{m.key}</option>
            ))}
          </select>
        </label>
      )}
      {focus && (
        <p className="text-sm text-body">
          <ModelGlyph faction={faction} unitName={unitName} role={focus.role} roles={roles} /> {focus.key} · {bundleWithIcons(focus.weapons)}
        </p>
      )}
      {plan.options.map((rule, option) => {
        if (focus && rule.role && rule.role !== focus.role) return null;
        const assigned = picks.filter((p) => p.option === option);
        const allowed = eligibleBearers(plan, picks, option);
        const bearer = focus ? allowed.find((key) => key === focus.key) : allowed[0];
        const full = assigned.length >= rule.limit;
        const reason = full
          ? 'Limit reached'
          : focus && assigned.some((p) => p.bearer === focus.key)
            ? 'Already assigned'
            : 'No eligible model';
        return (
          <div key={option} className={panel}>
            <div className="flex items-start justify-between gap-2">
              <h4 className={label}>
                {rule.role || (models.length === 1 ? models[0].role : 'Unit')} ·{' '}
                {rule.from.length ? <>Replace {bundleWithIcons(rule.from)}</> : 'Add'}
                {rule.choices.length > 1 ? ' · choose one' : ''}
              </h4>
              <span
                data-testid={`option-count-${option}`}
                className={cx(
                  'shrink-0 font-mono text-xs font-bold',
                  full ? 'text-accent' : 'text-body'
                )}
                aria-live="polite"
              >
                {assigned.length} / {rule.limit}
              </span>
            </div>
            <div className="divide-y divide-border-subtle">
              {rule.choices.map((ids, choice) => {
                const name = bundleText(ids);
                const fee =
                  ids.reduce((sum, id) => sum + price(items.get(id)?.name ?? ''), 0) -
                  rule.from.reduce((sum, id) => sum + price(items.get(id)?.name ?? ''), 0);
                const matching = assigned.filter(
                  (p) => p.choice === choice && (!focus || p.bearer === focus.key)
                );
                const last = matching.at(-1);
                return (
                  <div key={choice} className={row}>
                    <div className="min-w-0 break-words">
                      <div className={cx('font-bold', last ? 'text-accent' : 'text-foreground')}>
                        {bundleWithIcons(ids)}
                        {fee !== 0 && (
                          <span className="ml-2 font-mono text-xs text-body">
                            {fee > 0 ? '+' : ''}
                            {fee} pts
                          </span>
                        )}
                      </div>
                      {!focus && matching.length > 0 && models.length > 1 && (
                        <span className="text-xs text-body">
                          {matching.length > 3
                            ? matching.length + ' models equipped'
                            : matching.map((p) => p.bearer).join(', ')}
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end sm:flex-row sm:items-center">
                      {!focus &&
                        !rule.repeat &&
                        rule.limit >= 3 &&
                        (allowed.length > 1 || matching.length > 1) && (
                          <Button
                            variant="ghost"
                            aria-label={
                              allowed.length > 1
                                ? 'Fill remaining with ' + name
                                : 'Clear all ' + name
                            }
                            onClick={() =>
                              setPicks(
                                allowed.length > 1
                                  ? [
                                      ...picks,
                                      ...allowed
                                        .slice(0, rule.limit - assigned.length)
                                        .map((bearer) => ({ option, choice, bearer }))
                                    ]
                                  : picks.filter((p) => !matching.includes(p))
                              )
                            }
                          >
                            {allowed.length > 1 ? 'Fill' : 'Clear'}
                          </Button>
                        )}
                      <QuantityStepper
                        value={matching.length}
                        max={bearer ? undefined : matching.length}
                        increaseDisabledReason={bearer ? undefined : reason}
                        decreaseLabel={`Decrease ${name}`}
                        increaseLabel={`Increase ${name}`}
                        onDecrease={() => setPicks(picks.filter((p) => p !== last))}
                        onIncrease={() =>
                          bearer && setPicks([...picks, { option, choice, bearer }])
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            {!bearer && (
              <p className="text-xs text-body">
                {reason}
                {full && rule.choices.length > 1 && assigned.length
                  ? ' · remove a choice to switch'
                  : ''}
              </p>
            )}
          </div>
        );
      })}
    </>
  );
}

export default function LoadoutEditor(props: Editor) {
  if (!props.catalogue.length)
    return (
      <p className="text-sm text-subtle" data-testid="no-wargear-available">
        No wargear available for this unit.
      </p>
    );
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="wargear-table">
      {props.undo && (
        <div role="status" className="flex items-center justify-between gap-2 text-sm text-info-fg">
          {props.undo.message}
          <Button variant="ghost" onClick={props.undo.restore}>
            Undo
          </Button>
        </div>
      )}
      {props.draft.manual ? (
        <ManualCounts {...props} />
      ) : (
        <Guided key={props.draft.cost.line} {...props} />
      )}
      <div className="flex flex-wrap justify-between gap-1">
        <Button variant="ghost" onClick={props.reset}>
          Reset weapons
        </Button>
        {!props.draft.manual && (
          <Button variant="ghost" onClick={props.manualMode}>
            Manual counts
          </Button>
        )}
      </div>
    </div>
  );
}
