import InfoChip from '@/components/shared/info-chip';
import { ArrowUp, Swords } from 'lucide-react';
import { Glyph, type GlyphKind } from './glyph';
import catalogue from './catalogue.json';
import { statLabels } from './model';
import { gorkExplanation } from './gork-rules';
import { FighterRule } from '../necromunda/fighter-rule';
import { traitInfo } from '../necromunda/weapon-context';
import { ContextButton } from '../necromunda/context';
import { RuleText } from '../necromunda/rule-text';
import { SkillButton } from '../necromunda/fighter-context';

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
  const modern = edition === '2026' || url?.includes('/n26/');
  const gear = kind === 'equipment' && catalogue.equipment.find((e) => e.name === name);
  const users = catalogue.fighters.filter((f) => [...f.rules, ...f.skills].includes(name));
  const weapons = catalogue.equipment.filter((e) =>
    e.profiles.some((p) => p.traits.split(', ').includes(name))
  );
  const source = url ?? (modern ? undefined : rulesRoot);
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
      {!modern && users.length > 0 && (
        <p>
          Fighters · <RelatedNames kind="fighter" names={users.map((f) => f.name)} />
        </p>
      )}
      {kind === 'trait' && (
        <p>
          Weapons · <RelatedNames kind="weapon" names={weapons.map((e) => e.name)} />
        </p>
      )}
      {!url && !gear && !users.length && !weapons.length && (
        <p>No local explanation is recorded for this term in the selected edition.</p>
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
  const edition =
    props.edition === '2026' || props.url?.includes('gorkamunda-26.pdf') ? '2026' : '2023';
  if (kind === 'skill') return <SkillButton name={name} edition={edition} />;
  if (kind === 'rule' && edition === '2023')
    return <FighterRule name={name} edition={edition} source={props.url} />;
  if (kind === 'rule' || kind === 'trait') {
    const info =
      kind === 'trait'
        ? { ...traitInfo(name, edition), subject: edition + ' · Weapon trait' }
        : {
            title: name,
            subject: 'Gorkamunda · N26 · Fighter rule',
            source: props.url,
            details: (
              <RuleText
                text={
                  gorkExplanation(name) ??
                  'No local rule matches this name. Check your campaign notes.'
                }
                edition="2026"
                exclude={name}
              />
            )
          };
    return (
      <ContextButton
        info={info}
        className="inline-flex min-h-7 items-center gap-1 text-left text-xs font-bold text-accent underline decoration-dotted underline-offset-2"
      >
        <Glyph name={name} kind={kind} /> {name}
      </ContextButton>
    );
  }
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
