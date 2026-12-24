import type { ReactNode } from 'react';
import {
  Backpack,
  Bomb,
  Crosshair,
  ExternalLink,
  Hammer,
  Shield,
  Swords,
  Truck
} from 'lucide-react';
import { Tag } from '@/components/ui';
import catalogue from './catalogue.json';
import {
  equipmentFor,
  profilesFor,
  unqualifiedName,
  type EquipmentEntry,
  type WeaponProfile
} from './equipment-profile';
import { availabilityLabel } from './equipment-search';
import { personal } from './goliath-rules';
import type { Fighter, Item } from './model';
import { Picture } from './photos';

interface IconProps {
  name: string;
  entry?: EquipmentEntry;
  vehicle?: boolean;
}

// Side views stay legible even at search-result size. Only catalogue weapons get a firearm icon.
export function EquipmentIcon({ name, entry, vehicle }: IconProps) {
  const weapon = entry?.itemClass === 'Weapons';
  const category = entry?.category ?? '';
  const Icon =
    vehicle || category === 'Mounts'
      ? Truck
      : /armour|field/i.test(category)
        ? Shield
        : /sight|accessories/i.test(category)
          ? Crosshair
          : !weapon
            ? Backpack
            : /hammer|maul|spud-jacker/i.test(name)
              ? Hammer
              : /grenades|explosives/i.test(category)
                ? Bomb
                : entry.profiles.some((p) => /\bmelee\b/i.test(p.traits)) ||
                    /melee|combat weapons|primitive/i.test(category) ||
                    /\b(hooks|saw|axe|servo arm)\b/i.test(name)
                  ? Swords
                  : null;
  if (Icon) return <Icon aria-hidden="true" className="size-[1em] shrink-0 text-accent" />;
  const pistol = /pistol|stub gun/i.test(name);
  return (
    <svg
      viewBox="0 0 48 36"
      className="h-[1em] w-[1.2em] shrink-0 text-accent"
      aria-hidden="true"
      fill="currentColor"
      fillRule="evenodd"
    >
      <path
        d={
          pistol
            ? 'M5 7h3V4h5v3h21V5h4v4h2v12H26l-2 5h-8l-1 6H5l3-13H4V9h1z M17 20l-1 4h6l2-4h-3l-1 2h-2l1-2z M8 11v2h7v-2z M27 11v5h2v-5z M32 11v5h2v-5z M41 11h4v7h-4z M28 22h8l1 7h-8z'
            : 'M1 12h12V9h3V6h9v3h-4v2h14l2 2h8v-2h2v9h-2v-2h-8v3h-7l1 7-7 1-1-8h-4l-3 8h-5l2-9-3-1-9 6z M25 14v2h8v-2z M15 14v2h4v-2z'
        }
      />
    </svg>
  );
}

type Stat = [label: string, value: string, description?: string];

function StatLine({ stats }: { stats: Stat[] }) {
  // A sheet can be phone-sized even on a desktop. Fit the grid to its actual container.
  const layout =
    stats.length === 8
      ? 'grid-cols-4 @min-[23rem]:grid-cols-8'
      : stats.length === 5
        ? 'grid-cols-[1.1fr_1fr_.75fr_.75fr_1.4fr]'
        : 'auto-cols-fr grid-flow-col';
  return (
    <dl
      className={
        'grid gap-px overflow-hidden rounded-xs border border-border-subtle bg-border-subtle ' +
        layout
      }
    >
      {stats.map(([label, value, description]) => (
        <div
          key={label}
          className="grid min-w-0 content-start gap-0.5 bg-surface-base px-0.5 py-1 text-center"
        >
          <dt
            title={description}
            aria-label={description}
            className="text-[10px] leading-tight font-semibold text-muted"
          >
            {label}
          </dt>
          <dd className="font-mono text-[13px] leading-tight font-bold tabular-nums text-foreground">
            {value || '–'}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ProfileLine({
  profile: p,
  name,
  multiple
}: {
  profile: WeaponProfile;
  name: string;
  multiple: boolean;
}) {
  const stats: Stat[] = [
    ['Short', p.short, 'Short range'],
    ['Long', p.long, 'Long range']
  ];
  if (p.accuracyShort || p.accuracyLong) {
    stats.push(
      ['Acc S', p.accuracyShort, 'Short range accuracy'],
      ['Acc L', p.accuracyLong, 'Long range accuracy']
    );
  }
  stats.push(['S', p.strength, 'Strength'], ['AP', p.ap, 'Armour penetration']);
  if (p.damage) stats.push(['D', p.damage, 'Damage']);
  if (p.ammo) stats.push(['Ammo', p.ammo]);
  if (p.lethality) stats.push(['Lethality', p.lethality]);
  const traits = p.traits
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && s !== '-');
  const label = p.name === name ? 'Standard' : p.name;
  const price = p.priceText && p.priceText !== '+0' ? p.priceText + ' cr' : '';
  return (
    <div data-testid="weapon-profile" className="grid min-w-0 gap-1.5">
      {(multiple || label !== 'Standard') && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-1 text-xs">
          <strong className="text-body">{label}</strong>
          <span className="text-muted">{[price, p.availability].filter(Boolean).join(' · ')}</span>
        </div>
      )}
      <StatLine stats={stats} />
      {traits.length > 0 && (
        <ul aria-label="Weapon traits" className="flex min-w-0 flex-wrap gap-1">
          {traits.map((trait, index) => (
            <li className="inline-flex min-w-0" key={index}>
              <Tag size="sm" variant="primary" className="px-1.5 text-[11px]">
                {trait}
              </Tag>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface CardProps {
  item: Item;
  entry?: EquipmentEntry;
  house?: string;
  edition?: Fighter['edition'];
  actions?: ReactNode;
  showCost?: boolean;
  vehicle?: boolean;
}

export function EquipmentCard({
  item,
  entry: offer,
  edition,
  house,
  actions,
  showCost = true,
  vehicle
}: CardProps) {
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
  return (
    <div
      data-testid="equipment-card"
      className="@container grid min-w-0 content-start gap-2 rounded-sm border border-border-subtle bg-surface-muted p-2 text-sm text-body [overflow-wrap:anywhere]"
    >
      <div className="flex min-w-0 items-center gap-2">
        <Picture
          name={base}
          size="item"
          fallback={
            <span className="grid size-10 shrink-0 place-items-center rounded-sm border border-border-subtle bg-surface-base text-[26px]">
              <EquipmentIcon name={base} entry={entry} vehicle={vehicle} />
            </span>
          }
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-bold leading-snug text-foreground">{item.name}</h3>
          <p className="text-[11px] leading-snug text-muted">{subtitle}</p>
        </div>
        {showCost && (
          <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-accent">
            {offer?.priceText || (offer?.variable ? 'Variable' : item.cost + ' cr')}
          </span>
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
      {entry?.restriction && <p className="text-xs text-muted">{entry.restriction}</p>}
      {entry?.itemClass === 'Weapons' && !profiles.length && (
        <p className="text-xs text-muted">No weapon profile listed for this offer.</p>
      )}
      {profiles.map((profile, i) => (
        <ProfileLine key={i} profile={profile} name={base} multiple={profiles.length > 1} />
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
          stats={[
            ['M', chassis.movement + '″', 'Movement'],
            ['Hnd', chassis.handling + '+', 'Handling'],
            ['Sv', chassis.save + '+', 'Save'],
            ['Hull', String(chassis.hull), 'Hull points'],
            ['Front', String(chassis.armour[0])],
            ['Side', String(chassis.armour[1])],
            ['Rear', String(chassis.armour[2])]
          ]}
        />
      )}
      {actions}
    </div>
  );
}
