import InfoChip from '@/components/shared/info-chip';
import { Glyph, type GlyphKind } from './glyph';
import catalogue from './catalogue.json';
import { statLabels } from './model';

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
type Props = { name: string; kind: GlyphKind; house?: string; url?: string; edition?: string };

function Details({ name, kind, house, url, edition }: Props) {
  if (kind === 'stat') return <strong>{statNames[[...statLabels, 'Sv'].indexOf(name)]}</strong>;
  if (kind === 'gang') {
    const fighters = catalogue.fighters.filter((f) => f.house === name);
    const stock = catalogue.equipment.filter((item) => item.houses.includes(name));
    return (
      <>
        <p className="type-label">Fighters · {fighters.length}</p>
        <div className="flex flex-wrap gap-1">
          {fighters.map((f) => (
            <Detail key={f.name} name={f.name} house={f.house} kind="fighter" />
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
          {fighter.house} · {fighter.role} · {fighter.cost} cr
        </p>
        <dl className="mt-2 grid grid-cols-2 gap-x-3">
          {fighter.stats.map((value, i) => (
            <div key={i} className="flex justify-between border-b border-border-subtle py-1">
              <dt>{statNames[i]}</dt>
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
          {vehicle.cost} cr · {vehicle.hull} hull points
        </p>
        <p>
          Movement {vehicle.movement}″ · Handling {vehicle.handling}+ · Save {vehicle.save}+
        </p>
        <p>Front / side / rear · {vehicle.armour.join(' / ')}</p>
      </>
    );
  const modern = edition === '2026' || url?.includes('/n26/');
  const gear = kind === 'equipment' && catalogue.equipment.find((e) => e.name === name);
  const skill = kind === 'skill' && Object.hasOwn(skills, name) && skills[name];
  const users = catalogue.fighters.filter((f) => [...f.rules, ...f.skills].includes(name));
  const weapons = catalogue.equipment.filter((e) =>
    e.profiles.some((p) => p.traits.split(', ').includes(name))
  );
  const source = modern
    ? skill
      ? 'https://www.necroraw.com.ru/docs/n26/skills/'
      : url
    : skill
      ? rulesRoot + 'skills/#' + skill[0]
      : kind === 'trait'
        ? rulesRoot + 'weapon-traits/'
        : (url ?? rulesRoot);
  return (
    <div className="grid gap-2">
      {gear && (
        <>
          <p>
            2023 catalogue · {gear.category} · {gear.cost} cr · {gear.availability}
          </p>
          {gear.profiles.map((p) => (
            <div key={p.name} className="rounded-sm bg-surface-muted p-2">
              <strong>{p.name}</strong>
              <p>
                Range {p.short} / {p.long} · Hit {p.accuracyShort} / {p.accuracyLong}
              </p>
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
            </div>
          ))}
          <p>Linked gangs · {gear.houses.join(' · ') || 'None listed'}</p>
        </>
      )}
      {skill && !modern && <p>{skill[1]}</p>}
      {!modern && users.length > 0 && <p>Fighters · {users.map((f) => f.name).join(' · ')}</p>}
      {kind === 'trait' && <p>Weapons · {weapons.map((e) => e.name).join(' · ')}</p>}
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
  const { kind, name } = props;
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
          ? 'border-0 bg-transparent p-0 text-[10px]'
          : 'min-h-7 gap-1 [overflow-wrap:anywhere]'
      }
      variant={primary ? 'primary' : 'default'}
    >
      <Glyph name={name} kind={kind} className={compact ? 'size-3 shrink-0' : 'size-4 shrink-0'} />
      {name}
    </InfoChip>
  );
}
