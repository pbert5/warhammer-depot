import InfoChip from '@/components/shared/info-chip';
import { ArrowUp, Swords } from 'lucide-react';
import { Glyph, type GlyphKind } from './glyph';
import catalogue from './catalogue.json';
import { statLabels } from './model';
import { tradingPostUrl, tradingPostWeapons, guideWeapons } from './guide-armoury';
import { guideFor } from './gang-guide-data';

const skills: Record<string, [string, string]> = {
  'Nerves of Steel': [
    '4-nerves-of-steel',
    'Pass a Cool test after a ranged hit to resist pinning.'
  ],
  'Iron Jaw': ['6-iron-jaw', 'Gain two Toughness against melee weapons with AP –.'],
  Sprint: ['6-sprint', 'Double your movement on the second of two Move actions.'],
  Dodge: ['3-dodge', 'Roll a six to evade a wound. Blasts and templates allow movement instead.'],
  'Precision Shot': [
    '5-precision-shot',
    'A natural six to hit at range bypasses armour unless the weapon has Blast.'
  ],
  'Trick Shot': [
    '6-trick-shot',
    'Ignore partial cover and engagement penalties when shooting. Full cover imposes only −1.'
  ],
  Infiltrate: [
    '4-infiltrate',
    'Deploy just before round one, out of sight and more than 6″ from enemies.'
  ]
};

const statNames = [
  'Movement',
  'Weapon Skill',
  'Ballistic Skill',
  'Strength',
  'Toughness',
  'Wounds',
  'Initiative',
  'Attacks',
  'Leadership',
  'Cool',
  'Willpower',
  'Intelligence',
  'Save'
];
const rulesRoot = 'https://www.necroraw.com.ru/docs/n17-n23/gang-fighters-and-their-weaponry/';
type Props = {
  name: string;
  kind: GlyphKind;
  house?: string;
  role?: string;
  url?: string;
  edition?: string;
};

export function Credits({
  value,
  signed,
  income
}: {
  value: number;
  signed?: boolean;
  income?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
      <Glyph kind="cost" name="Credits" className="size-3 shrink-0" />
      <span>
        {signed && value > 0 ? '+' : ''}
        {value} cr{income && ' income'}
      </span>
    </span>
  );
}

export function WeaponRangeMark({ melee }: { melee: boolean }) {
  const Icon = melee ? Swords : ArrowUp;
  return (
    <InfoChip
      title={melee ? 'Melee profile' : 'Ranged profile'}
      subtitle="Weapon key"
      tagClassName="border-0 bg-transparent p-0"
      details={
        melee
          ? 'Crossed blades identify a close combat attack. E indicates engagement range. Use any reach listed on the profile.'
          : 'The arrow identifies a ranged attack. Read the short and long ranges in order and use the matching accuracy modifier when listed.'
      }
    >
      <Icon
        aria-hidden="true"
        data-symbol-color={melee ? 'red' : 'blue'}
        className="size-4 shrink-0"
      />
      <span className="sr-only">{melee ? 'Melee profile' : 'Ranged profile'}</span>
    </InfoChip>
  );
}

export function WeaponKey() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
      <strong>Weapon key</strong>
      <div>
        <WeaponRangeMark melee={false} /> Ranged · short / long
      </div>
      <div>
        <WeaponRangeMark melee /> Melee · E means engagement
      </div>
    </div>
  );
}

export function WeaponProfileFields({
  profile: p,
  accuracyLabel = 'Accuracy'
}: {
  profile: (typeof catalogue.equipment)[number]['profiles'][number];
  accuracyLabel?: string;
}) {
  const melee = p.short === 'E' || p.long === 'E';
  return (
    <>
      <div>
        <WeaponRangeMark melee={melee} /> {melee ? 'Melee' : 'Range'} {p.short} / {p.long} ·{' '}
        {accuracyLabel} {p.accuracyShort} / {p.accuracyLong}
      </div>
      <p>
        S {p.strength} · AP {p.ap} · D {p.damage} · Ammo {p.ammo}
      </p>
      {p.traits && p.traits !== '-' && (
        <div className="flex flex-wrap gap-1">
          {p.traits.split(', ').map((trait) => (
            <Detail key={trait} name={trait} kind="trait" />
          ))}
        </div>
      )}
    </>
  );
}

export function N26WeaponFields({ profile }: { profile: (typeof tradingPostWeapons)[number] }) {
  const melee = profile.short === 'E' || profile.traits.includes('Melee');
  return (
    <>
      <p className="tabular-nums">
        <WeaponRangeMark melee={melee} /> {profile.short} / {profile.long} · S {profile.strength} ·
        AP {profile.ap} · Lethality {profile.lethality}
      </p>
      <p className="text-xs text-muted">{profile.traits}</p>
    </>
  );
}

export function RelatedNames({
  names,
  kind,
  separator = ' · '
}: {
  names: string[];
  kind: GlyphKind;
  separator?: string;
}) {
  return names.map((name, i) => (
    <span key={name}>
      {i > 0 && separator}
      <Glyph kind={kind} name={name} /> {name}
    </span>
  ));
}

function Details({ name, kind, house, url, edition }: Props) {
  if (kind === 'stat') return <strong>{statNames[[...statLabels, 'Sv'].indexOf(name)]}</strong>;
  if (edition === '2026' || (!edition && url?.includes('/n26/'))) {
    const guide = house ? guideFor(house) : undefined;
    const matches = (profile: (typeof tradingPostWeapons)[number]) =>
      profile.name.toLowerCase().replace(/\*$/, '') === name.toLowerCase();
    const local = guide ? guideWeapons(guide).filter(matches) : [];
    const profiles =
      kind === 'equipment' || kind === 'weapon'
        ? (local.length ? local : tradingPostWeapons.filter(matches))
        : [];
    const source =
      url ??
      (kind === 'skill'
        ? 'https://www.necroraw.com.ru/docs/n26/skills/'
        : kind === 'rule'
          ? 'https://www.necroraw.com.ru/docs/n26/intro'
          : tradingPostUrl);
    return (
      <div className="grid gap-2">
        {profiles.map((profile) => (
          <N26WeaponFields key={profile.name} profile={profile} />
        ))}
        {profiles.length === 0 && <p>No local N26 profile for this entry.</p>}
        <a className="text-accent underline" href={source} target="_blank" rel="noreferrer">
          Open N26 source ↗
        </a>
      </div>
    );
  }
  if (kind === 'gang') {
    const fighters = catalogue.fighters.filter((f) => f.house === name);
    const stock = catalogue.equipment.filter((item) => item.houses.includes(name));
    return (
      <>
        <p className="type-label">Fighters · {fighters.length}</p>
        <div className="flex flex-wrap gap-1">
          {fighters.map((f) => (
            <Detail key={f.name} name={f.name} house={f.house} kind="fighter" role={f.role} />
          ))}
        </div>
        <p className="type-label mt-3">Trading Post · {stock.length}</p>
        <div className="flex flex-wrap gap-1">
          {stock.map((item) => (
            <Detail key={item.name} name={item.name} kind="equipment" />
          ))}
        </div>
      </>
    );
  }
  const fighter = catalogue.fighters.find((f) => f.name === name && (!house || house === f.house));
  if (kind === 'fighter' && fighter)
    return (
      <>
        <p>
          <Glyph kind="gang" name={fighter.house} /> {fighter.house} · {fighter.role} ·{' '}
          <Credits value={fighter.cost} />
        </p>
        <dl className="mt-2 grid grid-cols-2 gap-x-3">
          {fighter.stats.map((value, i) => (
            <div key={i} className="flex justify-between gap-1 border-b border-border-subtle py-1">
              <dt className="flex items-center gap-1">
                <Glyph kind="stat" name={statLabels[i]} className="size-3 shrink-0" />
                {statNames[i]}
              </dt>
              <dd className="font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        {fighter.freeSkill && <p>Choose one free skill.</p>}
        <div className="mt-2 flex flex-wrap gap-1">
          {fighter.equipment.map((item) => (
            <Detail key={item} name={item} kind="equipment" />
          ))}
          {fighter.skills.map((skill) => (
            <Detail key={skill} name={skill} kind="skill" />
          ))}
          {fighter.rules.map((rule) => (
            <Detail key={rule} name={rule} kind="rule" />
          ))}
        </div>
      </>
    );
  const vehicle = catalogue.vehicles.find((v) => v.name === name);
  if (vehicle && kind === 'vehicle')
    return (
      <>
        <p>
          <Credits value={vehicle.cost} /> · {vehicle.hull} hull points
        </p>
        <p>
          Movement {vehicle.movement}″ · Handling {vehicle.handling}+ · Save {vehicle.save}+
        </p>
        <p>Front / side / rear · {vehicle.armour.join(' / ')}</p>
      </>
    );
  const gear = kind === 'equipment' && catalogue.equipment.find((e) => e.name === name);
  const skill = kind === 'skill' && Object.hasOwn(skills, name) && skills[name];
  const users = catalogue.fighters.filter((f) => [...f.rules, ...f.skills].includes(name));
  const weapons = catalogue.equipment.filter((e) =>
    e.profiles.some((p) => p.traits.split(', ').includes(name))
  );
  const source = skill
      ? rulesRoot + 'skills/#' + skill[0]
      : kind === 'trait'
        ? rulesRoot + 'weapon-traits/'
        : (url ?? rulesRoot);
  return (
    <div className="grid gap-2">
      {gear && (
        <>
          <p>
            2023 catalogue · {gear.category} · <Credits value={gear.cost} /> · {gear.availability}
          </p>
          {gear.profiles.map((p) => (
            <div key={p.name} className="rounded-sm bg-surface-muted p-2">
              <strong>
                <Glyph kind="equipment" name={name} /> {p.name}
              </strong>
              <WeaponProfileFields profile={p} accuracyLabel="Hit" />
            </div>
          ))}
          <p>
            Linked gangs ·{' '}
            {gear.houses.length ? <RelatedNames kind="gang" names={gear.houses} /> : 'None listed'}
          </p>
        </>
      )}
      {skill && <p>{skill[1]}</p>}
      {users.length > 0 && (
        <p>
          Fighters · <RelatedNames kind="fighter" names={users.map((f) => f.name)} />
        </p>
      )}
      {kind === 'trait' && (
        <p>
          Weapons · <RelatedNames kind="weapon" names={weapons.map((e) => e.name)} />
        </p>
      )}
      {!url && !gear && !skill && !users.length && !weapons.length && (
        <p>No profile in the starter catalogue.</p>
      )}
      {source && (
        <a className="text-accent underline" href={source} target="_blank" rel="noreferrer">
          Read {name} rules ↗
        </a>
      )}
    </div>
  );
}

export function Detail(props: Props) {
  const { kind, name, role } = props;
  const compact = kind === 'stat';
  const primary = ['fighter', 'gang', 'equipment', 'vehicle'].includes(kind);
  return (
    <InfoChip
      title={name}
      subtitle={kind}
      details={<Details {...props} />}
      className="pointer-events-auto max-w-full"
      tagClassName={
        compact
          ? 'gap-px border-0 bg-transparent p-0 text-[10px]'
          : 'min-h-7 gap-1 [overflow-wrap:anywhere]'
      }
      variant={primary ? 'primary' : 'default'}
    >
      <Glyph
        name={name}
        kind={kind}
        role={role}
        className={compact ? 'size-3 shrink-0' : undefined}
      />
      {name}
    </InfoChip>
  );
}
