import { useShowN23 } from './edition-settings';
import { useGridSettings } from '@/unit-art/grid-settings';
import { useState, type ReactNode } from 'react';
import { Check, ChevronRight, ExternalLink } from 'lucide-react';
import { Tag } from '@/components/ui';
import { useSettingsContext } from '@/contexts/settings/context';
import { RangeArrow } from '@/battle/range-arrow';
import { ProfileMark } from '@/battle/profile-mark';
import '@/battle/battle.css';
import { ContextButton, StatCell, useExplain } from './context';
import {
  compactRange,
  compactStats,
  editionName,
  equipmentRules,
  rangeIcon,
  rangeKey,
  traitInfo,
  traitList,
  weaponStats,
  type Stat
} from './weapon-context';
import catalogue from './catalogue.json';
import {
  equipmentFor,
  offersFor,
  profilesFor,
  unqualifiedName,
  type EquipmentEntry,
  type WeaponProfile
} from './equipment-profile';
import { availabilityLabel } from './equipment-search';
import { personal } from './goliath-rules';
import type { Fighter, Item } from './model';
import { Picture } from './photos';
import { Glyph } from './glyph';

interface IconProps {
  name: string;
  entry?: EquipmentEntry;
  vehicle?: boolean;
}

export function EquipmentIcon({ name, entry, vehicle }: IconProps) {
  return (
    <Glyph
      kind={vehicle ? 'vehicle' : entry?.itemClass === 'Weapons' ? 'weapon' : 'equipment'}
      name={entry?.name ?? name}
      category={entry?.category}
      className="size-[1em]"
    />
  );
}

function StatLine({ stats, subject, source }: { stats: Stat[]; subject: string; source?: string }) {
  const layout =
    stats.length === 7
      ? 'auto-cols-fr grid-flow-col'
      : 'grid-cols-[repeat(auto-fit,minmax(3.8rem,1fr))]';
  return (
    <dl
      className={
        'grid min-w-0 flex-1 gap-px overflow-hidden rounded-xs border border-border-subtle bg-border-subtle ' +
        layout
      }
    >
      {stats.map(([label, value, title, details]) => (
        <StatCell
          key={label}
          label={label}
          info={{ title, subject, value: value || '–', details, source }}
          className="grid content-center gap-0.5 bg-surface-base px-0.5 py-1 text-center leading-tight"
          valueClass="font-mono text-[13px] font-bold tabular-nums text-foreground"
        />
      ))}
    </dl>
  );
}

export function ProfileLine({
  profile: p,
  name,
  entry,
  multiple,
  fighter,
  compact = false
}: {
  profile: WeaponProfile;
  name: string;
  entry: EquipmentEntry;
  multiple: boolean;
  fighter?: Pick<Fighter, 'stats'>;
  /** Keep the same inspectable controls while allowing catalogue grids to be denser. */
  compact?: boolean;
}) {
  const { settings } = useSettingsContext();
  const traits = traitList(p);
  const label = p.name === unqualifiedName(entry) || !p.name ? 'Standard' : p.name;
  const price = p.priceText && p.priceText !== '+0' ? p.priceText + ' cr' : '';
  const subject = [editionName(entry.edition), name, label !== 'Standard' && label]
    .filter(Boolean)
    .join(' · ');
  const icon = rangeIcon(p);
  const bars = settings.weaponRange !== 'inches';
  const ranges = rangeKey(p, bars);
  const fullStats = weaponStats(p, fighter, entry.edition);
  const stats = compactStats(fullStats, bars);
  const source = entry.edition === '2026' ? equipmentRules : entry.source;
  const mark = icon.melee ? (
    <ProfileMark kind="melee" size={20} />
  ) : (
    <RangeArrow
      range={icon.range}
      blast={icon.blast}
      torrent={icon.template}
      rapidFire={icon.rapidFire}
      iconOnly
    />
  );
  const buttons = traits.length ? (
    <ul aria-label="Weapon traits" className="flex min-w-0 flex-wrap gap-1">
      {traits.map((trait, index) => (
        <li className="inline-flex min-w-0" key={index}>
          <ContextButton
            className="group inline-flex text-left"
            info={{ ...traitInfo(trait, entry.edition, traits), subject }}
          >
            <Tag
              size="sm"
              variant="primary"
              className="min-h-7 gap-1 px-1.5 text-[11px] group-hover:bg-surface-accent"
            >
              {trait}
              <ChevronRight size={11} aria-hidden="true" />
            </Tag>
          </ContextButton>
        </li>
      ))}
    </ul>
  ) : null;
  return (
    <div data-testid="weapon-profile" className={'grid min-w-0 ' + (compact ? 'gap-1' : 'gap-1.5')}>
      {(multiple || label !== 'Standard') && (
        <ContextButton
          className="flex min-h-6 flex-wrap items-center justify-between gap-x-1 text-left text-xs"
          info={{
            title: label,
            subject: editionName(entry.edition) + ' · ' + name,
            value: [price, p.availability].filter(Boolean).join(' · '),
            details: (
              <>
                <p>
                  Use this row when attacking with{' '}
                  {label === 'Standard' ? 'the standard profile' : label}. Apply only the stats and
                  traits shown for this mode.
                </p>
                <p>{ranges}</p>
                {price && (
                  <p>The listed ammunition price is separate from the saved cost of the weapon.</p>
                )}
              </>
            ),
            source: entry.source
          }}
        >
          <strong className="underline decoration-dotted underline-offset-2">{label}</strong>
          <span className="text-muted">{[price, p.availability].filter(Boolean).join(' · ')}</span>
        </ContextButton>
      )}
      <div className="flex min-w-0 flex-wrap items-center gap-1 tabular-nums">
        <ContextButton
          className={
            'inline-flex min-w-8 items-center justify-center gap-1 text-xs font-semibold text-accent hover:underline ' +
            (compact ? 'min-h-8' : 'min-h-9')
          }
          label={'Range key for ' + subject}
          info={{
            title: 'Weapon key',
            subject,
            details: (
              <>
                <div className="flex items-start gap-3">
                  <span className="mt-1 shrink-0 text-accent">{mark}</span>
                  <p>{ranges}</p>
                </div>
                <StatLine stats={fullStats} subject={subject} source={source} />
                <p className="text-xs text-muted">
                  {bars &&
                    'Bars alone mean short range is half the maximum. Pairs show short / long. '}
                  The compact row omits unchanged saves and Damage 1. Acc S and Acc L modify short
                  and long range hit rolls. L is Lethality.
                </p>
                {buttons}
              </>
            ),
            source
          }}
        >
          {mark}
          {bars && compactRange(p)}
        </ContextButton>
        {stats.map(([label, value, title, details]) => {
          const hit = label === 'WS' || label === 'BS';
          return (
            <ContextButton
              key={label}
              label={title + ', ' + (value || '–')}
              info={{ title, subject, value: value || '–', details, source }}
              className={
                hit || label === 'S'
                  ? (compact ? 'min-h-7' : 'min-h-8') +
                    ' px-1 font-mono text-sm font-bold ' +
                    (hit ? 'text-accent' : 'text-foreground')
                  : 'weapon-stat ' + (compact ? 'min-h-6' : 'min-h-7')
              }
            >
              {label === 'Lethality' ? 'L' : label} {value || '–'}
            </ContextButton>
          );
        })}
      </div>
      {buttons}
    </div>
  );
}

function availabilityInfo(entry: EquipmentEntry) {
  const value = availabilityLabel(entry);
  if (value.startsWith('TP '))
    return value + ' is the cost in Trade Points, separate from the credit price.';
  if (value === 'Common') return 'Common equipment is readily available.';
  if (value.startsWith('Rare ')) return value + ' gives the rarity threshold for finding the item.';
  if (/^I\d/.test(value))
    return 'I marks an illegal item. The number gives its availability threshold.';
  if (value === 'House') return 'Check the fighter’s recruitment list for eligibility.';
  return 'Check the listed availability and restrictions before buying.';
}

interface CardProps {
  quick?: boolean;
  item: Item;
  entry?: EquipmentEntry;
  house?: string;
  edition?: Fighter['edition'];
  actions?: ReactNode;
  showCost?: boolean;
  vehicle?: boolean;
  choice?: { selected: boolean; select: () => void };
  fighter?: Pick<Fighter, 'stats'>;
  /** Dense, still-interactive summary for equipment lists and grids. */
  compact?: boolean;
}

export function EquipmentCard({
  quick = false,
  item,
  entry: offer,
  edition,
  house,
  actions,
  showCost = true,
  vehicle,
  choice,
  fighter,
  compact = false
}: CardProps) {
  const explain = useExplain();
  const [expanded, setExpanded] = useState(false);
  const { icons, thumbnails, details } = useGridSettings('equipmentQuick');
  const entry = vehicle ? undefined : (offer ?? equipmentFor(item.name, edition, house));
  const chassis = vehicle && catalogue.vehicles.find((v) => v.name === item.name);
  const base = entry ? unqualifiedName(entry) : item.name;
  const rule =
    entry?.edition === '2026' && entry.houses.includes('House Goliath')
      ? personal.find((r) => r.name.toLowerCase() === base.toLowerCase())
      : undefined;
  const profiles = entry ? profilesFor(entry) : [];
  const subtitle = entry
    ? [
        entry.category,
        entry.edition === '2026' ? 'N26' : entry.edition,
        availabilityLabel(entry),
        entry.market !== 'General' && entry.market !== entry.availability && entry.market
      ]
        .filter(Boolean)
        .join(' · ')
    : vehicle
      ? 'Vehicle'
      : 'No catalogue profile';
  const price = offer?.priceText || (offer?.variable ? 'Variable' : item.cost + ' cr');
  const info = {
    title: item.name,
    subject: subtitle,
    value: price,
    source: entry?.source,
    details: (
      <>
        {(entry || chassis) && <Picture name={base} size="preview" fallback={null} />}
        {chassis && (
          <p>
            Movement {chassis.movement}″ · Handling {chassis.handling}+ · Save {chassis.save}+ ·
            Hull {chassis.hull}
            <br />
            Armour · Front / side / rear · {chassis.armour.join(' / ')}
          </p>
        )}
        {entry && <OfferComparison entry={entry} />}
        <p>
          {chassis
            ? 'The standard chassis costs ' +
              chassis.cost +
              ' cr. Your gang can record a different cost for this vehicle.'
            : offer
              ? 'This is the listed price for this offer.'
              : 'This is the saved cost of this item. Changes to catalogue prices leave it unchanged.'}
        </p>
        {entry && (
          <p>
            {entry.market === 'House'
              ? 'This offer comes from a gang equipment list.'
              : entry.market === 'Nomad'
                ? 'This price is from the Nomad market.'
                : entry.market === 'Restricted'
                  ? 'This is a restricted Trading Post offer.'
                  : 'This is a general Trading Post listing.'}{' '}
            {availabilityInfo(entry)}
          </p>
        )}
        {rule && <p>{rule.text}</p>}
        {profiles.length > 1 && (
          <p>
            Choose a profile for each attack. Each row has its own range and traits. Check which
            ammunition you carry before using an alternate profile.
          </p>
        )}
        {entry?.itemClass === 'Weapons' && !profiles.length && (
          <p>
            This offer lists a price without weapon stats. Check the source before using it in a
            battle.
          </p>
        )}
        {chassis && (
          <p>Use Handling for driving tests and the armour value for the facing that was hit.</p>
        )}
        {!entry && !chassis && (
          <p>
            No matching profile was found. Check the name and edition or use your campaign notes for
            custom gear.
          </p>
        )}
      </>
    )
  };
  const card = (
    <div
      data-testid="equipment-card"
      className={
        'equipment-card @container grid min-w-0 content-start rounded-sm border bg-surface-muted text-sm text-body [overflow-wrap:anywhere] ' +
        (compact ? 'gap-1.5 p-1.5' : 'gap-2 p-2') +
        ' ' +
        (choice?.selected ? 'border-accent' : 'border-border-subtle')
      }
    >
      <div className="flex min-w-0 items-center gap-2">
        <Picture
          name={base}
          size={compact ? 'thumbnail' : 'item'}
          onInspect={choice ? undefined : (event) => explain(info, event)}
          fallback={
            <ContextButton
              info={info}
              label={'About ' + item.name}
              className={
                'grid shrink-0 place-items-center rounded-sm border border-border-subtle bg-surface-base text-[26px] hover:border-accent ' +
                (compact ? 'size-9' : 'size-10')
              }
            >
              <EquipmentIcon name={base} entry={entry} vehicle={vehicle} />
            </ContextButton>
          }
        />
        <div className="min-w-0 flex-1">
          <h3
            className={(compact ? 'text-[13px] ' : '') + 'font-bold leading-snug text-foreground'}
          >
            {choice ? (
              <button
                type="button"
                aria-pressed={choice.selected}
                aria-label={'Select ' + item.name}
                className="focus-ring-primary flex min-h-8 w-full items-center gap-1 text-left font-semibold text-accent hover:underline"
                onClick={choice.select}
              >
                <span>{item.name}</span>
                {choice.selected ? (
                  <Check size={15} aria-hidden="true" className="shrink-0" />
                ) : (
                  <ChevronRight size={15} aria-hidden="true" className="shrink-0" />
                )}
              </button>
            ) : (
              <ContextButton info={info} className="text-left hover:underline">
                {item.name}
              </ContextButton>
            )}
          </h3>
          <ContextButton
            info={info}
            className="block text-left text-[11px] leading-snug text-muted hover:underline"
          >
            {subtitle}
          </ContextButton>
        </div>
        {showCost && (
          <ContextButton
            info={info}
            label={'Cost of ' + item.name + ', ' + price}
            className="min-h-9 shrink-0 font-mono text-xs font-bold tabular-nums text-accent hover:underline"
          >
            {price}
          </ContextButton>
        )}
        {entry?.source && (
          <a
            className="focus-ring-primary grid h-9 w-7 shrink-0 place-items-center rounded-xs text-muted hover:text-accent"
            aria-label={'Source for ' + item.name}
            href={entry.source}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink aria-hidden="true" size={14} />
          </a>
        )}
      </div>
      {entry?.restriction && (
        <ContextButton info={info} className="text-left text-xs text-muted">
          {entry.restriction}
        </ContextButton>
      )}
      {entry?.itemClass === 'Weapons' && !profiles.length && (
        <ContextButton info={info} className="text-left text-xs text-muted">
          No weapon profile listed for this offer.
        </ContextButton>
      )}
      {entry &&
        profiles.map((profile, i) => (
          <ProfileLine
            key={i}
            profile={profile}
            name={item.name}
            entry={entry}
            multiple={profiles.length > 1}
            fighter={fighter}
            compact={compact}
          />
        ))}
      {rule && (
        <details className="text-xs leading-relaxed">
          <summary className="focus-ring-primary cursor-pointer font-semibold text-accent">
            {rule.timing || 'Rules'}
          </summary>
          {rule.text}
        </details>
      )}
      {chassis && (
        <StatLine
          subject={item.name}
          stats={[
            [
              'M',
              chassis.movement + '″',
              'Movement',
              'The vehicle’s standard movement distance in inches.'
            ],
            [
              'Hnd',
              chassis.handling + '+',
              'Handling',
              'Roll this number or higher on a D6 for a successful Handling test.'
            ],
            [
              'Sv',
              chassis.save + '+',
              'Save',
              'The armour save required to stop a hit after applying AP.'
            ],
            [
              'Hull',
              String(chassis.hull),
              'Hull points',
              'The vehicle’s starting Hull Points. Track the points lost to damage during the battle.'
            ],
            [
              'Front',
              String(chassis.armour[0]),
              'Front armour',
              'Use this value against attacks that strike the front.'
            ],
            [
              'Side',
              String(chassis.armour[1]),
              'Side armour',
              'Use this value against attacks that strike either side.'
            ],
            [
              'Rear',
              String(chassis.armour[2]),
              'Rear armour',
              'Use this value against attacks that strike the rear.'
            ]
          ]}
        />
      )}
      {actions}
    </div>
  );
  if (!quick) return card;
  return (
    <details
      className="equipment-quick-item min-w-0 open:col-span-full"
      open={expanded}
      onToggle={event => setExpanded(event.currentTarget.open)}
    >
      <summary className="quick-unit focus-ring-primary">
        {thumbnails && <Picture name={base} size="thumbnail" interactive={false} fallback={null} />}
        {icons && <span className="text-lg text-accent"><EquipmentIcon name={base} entry={entry} vehicle={vehicle} /></span>}
        {item.name}
        {showCost && <span className="text-accent">{price}</span>}
        {details && <small className="text-muted">{subtitle}</small>}
        {choice?.selected && <span>Selected</span>}
      </summary>
      {expanded && card}
    </details>
  );
}

export function OfferComparison({ entry }: { entry: EquipmentEntry }) {
  const showN23 = useShowN23();
  const offers = offersFor(entry).filter(offer => showN23 || offer.edition === entry.edition);
  return (
    <div className="grid min-w-0 gap-3">
      {offers.length > 1 && <h3 className="font-bold">Compare offers · {offers.length}</h3>}
      {[entry, ...offers.filter((o) => o !== entry)].map((offer) => {
        const lines = profilesFor(offer);
        return (
          <div
            key={offer.name}
            className="grid min-w-0 gap-2 rounded-sm border border-border-subtle p-2"
          >
            <strong>
              {offer.name} · {offer.priceText || (offer.variable ? 'Variable' : offer.cost + ' cr')}
            </strong>
            <p className="text-xs text-muted">
              {[offer.edition, offer.market, offer.category, availabilityLabel(offer)]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {!!offer.houses.length && <p>Gang lists · {offer.houses.join(', ')}</p>}
            {!!offer.fighterTypes.length && <p>Fighter lists · {offer.fighterTypes.join(', ')}</p>}
            {offer.restriction && <p>{offer.restriction}</p>}
            {lines.map((profile, i) => (
              <ProfileLine
                key={i}
                profile={profile}
                name={offer.name}
                entry={offer}
                multiple={lines.length > 1}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}
