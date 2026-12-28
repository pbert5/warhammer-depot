import { orks, supplement } from './gork';
import { gorkGear } from './gork-gear';
import { useMemo, useState } from 'react';
import { Profile, SkillButton } from '../necromunda/fighter-context';
import { RuleText } from '../necromunda/rule-text';
import { Button } from '@/components/ui';
import type { Item } from './model';
import { MobPhoto } from './gork-photos';
import { Glyph } from './glyph';
import { ContextButton } from '../necromunda/context';
import { GorkProfile } from './gork-armoury';

/** Vehicle reference and builder for Gorkamorkamunda 26 (pp. 28–32). */
type Chassis = 'Light' | 'Medium' | 'Heavy';
type Locomotion = 'Wheeled' | 'Tracked' | 'Walker';
type Mount = 'front' | 'turret';

const CHASSIS: Record<
  Chassis,
  {
    cost: number;
    move: number;
    toughness: number;
    wounds: number;
    save: string;
    slots: number;
    gun: string;
    eligible: string;
    note: string;
  }
> = {
  Light: {
    cost: 85,
    move: 9,
    toughness: 4,
    wounds: 3,
    save: '6+',
    slots: 2,
    gun: 'Shoota',
    eligible: 'Rebel Grot mobs',
    note: 'Manoeuvrable; includes Shoota and Standard Ram.'
  },
  Medium: {
    cost: 140,
    move: 8,
    toughness: 5,
    wounds: 3,
    save: '6+',
    slots: 3,
    gun: 'Twin Shoota',
    eligible: 'Ork mobs or Rebel Grot mobs',
    note: 'Includes Twin Shoota and Standard Ram.'
  },
  Heavy: {
    cost: 195,
    move: 7,
    toughness: 6,
    wounds: 4,
    save: '5+',
    slots: 4,
    gun: 'Twin Shoota',
    eligible: 'Ork mobs',
    note: 'Includes Twin Shoota, Standard Ram and one melee mount.'
  }
};

const GUNS = [
  ['Shoota', 20, 'Light'],
  ['Twin Shoota', 30, 'Light'],
  ['Big Shoota', 70, 'Medium, Heavy'],
  ['Burna', 70, 'Medium, Heavy'],
  ['Harpoon Launcher', 80, 'Medium, Heavy'],
  ['Rokkit Launcha', 110, 'Medium, Heavy'],
  ['Splatapult', 80, 'Medium (GRC only)']
] as const;
const UPGRADES = [
  ['Armour Plating', 25, 'All'],
  ['Reinforced Ram', 25, 'Medium/Heavy Wheeled or Tracked'],
  ['Wheel Slashas', 35, 'Wheeled or Tracked'],
  ['Skullz', 40, 'All'],
  ['Burna Exhaust', 40, 'Medium/Heavy'],
  ['Grabbin’ Claw', 30, 'Heavy'],
  ['Spikey Feet', 25, 'Walker']
] as const;
const MELEE = [
  ['Wreckin’ Ball', 40],
  ['Buzzsaw', 70]
] as const;
const ram =
  'Only during the Fight granted by a Charge. Strength is whole inches charged, with −2 for Light, +0 for Medium or +1 for Heavy, minimum 1. Damage 1.';
const feet =
  'Use for melee and Reaction Attacks. During a Move, a Walker may cross enemy bases if it clears them and finishes legally. Roll one Stompa attack with these feet per enemy crossed, once per enemy per activation.';
const EFFECTS: Record<string, string> = {
  'Standard Ram': ram + ' AP – and Lethality 1 with Knockback (3+).',
  'Stompy Feet': feet + ' Use the Walker’s Strength, AP – and Lethality 1 with Concussive (5+).',
  'Armour Plating': 'Improve Save by 1 against ranged, Blast and Template attacks.',
  'Reinforced Ram': ram + ' Replaces the Standard Ram. AP −1 and Lethality 2 with Knockback (3+).',
  'Wheel Slashas': 'Two additional melee attacks. Wheeled or Tracked only.',
  Skullz: 'The vehicle gains Fearsome.',
  'Burna Exhaust': 'Rear Arc Template, Strength 5, AP −1, Blaze (5+), Single Shot.',
  'Grabbin’ Claw':
    'A vehicle hit in close combat cannot voluntarily move away until the end of its next activation.',
  'Spikey Feet':
    feet + ' Replaces Stompy Feet. Use the Walker’s Strength, AP −1 and Breaching (5+).'
};

// The GM26 record stores indices into GUNS, UPGRADES and MELEE. Append new options only.
const vehicleProfiles: Record<string, string> = {
  'Twin Shoota': 'SR8 LR24 · S4 AP– L1 · Ammo (3+), Rapid Fire (2)',
  Splatapult: 'SR12 LR24 · S5 AP−1 L1 · Ammo (5+), Blast (5″), Knockback (6+)',
  'Wreckin’ Ball': 'S6 AP−1 L1 · one extra melee attack, Knockback (4+)',
  Buzzsaw:
    'S+4 AP−3 L3 · one extra melee attack, Breaching (6+), Concussive (5+), Damage (2), Unwieldy'
};
const gunSurcharge = (chassis: Chassis, gun: string, house: string) => {
  if (!gun || gun === CHASSIS[chassis].gun) return 0;
  if (chassis === 'Light' && gun === 'Twin Shoota') return 10;
  if (gun === 'Splatapult' && house === 'Gretchin Revolutionary Committee') return 50;
  return (
    (
      { 'Big Shoota': 40, Burna: 40, 'Harpoon Launcher': 50, 'Rokkit Launcha': 80 } as Record<
        string,
        number
      >
    )[gun] ?? 0
  );
};

/** Compact, reversible storage for a configured vehicle. */
export function encodeVehicle(config: {
  label: string;
  chassis: Chassis;
  locomotion: Locomotion;
  gun: string;
  mount: Mount;
  upgrades: string[];
  melee: string;
}) {
  const gunIndex = GUNS.findIndex((g) => g[0] === config.gun);
  const meleeIndex = MELEE.findIndex((m) => m[0] === config.melee);
  const upgradeIndexes = config.upgrades
    .map((u) => UPGRADES.findIndex((x) => x[0] === u))
    .filter((i) => i >= 0)
    .join(',');
  return [
    'GM26',
    config.label,
    config.chassis[0],
    config.locomotion === 'Walker' ? 'K' : config.locomotion[0],
    gunIndex < 0 ? '-' : gunIndex,
    config.mount[0].toUpperCase(),
    upgradeIndexes || '-',
    meleeIndex < 0 ? '-' : meleeIndex
  ].join('|');
}

/** Human-readable label for a stored vehicle, including legacy free-form names. */
function vehicleParts(name: string) {
  const fields = name.split('|');
  if (fields.length > 8) fields.splice(1, fields.length - 7, fields.slice(1, -6).join('|'));
  if (fields.length !== 8 || fields[0] !== 'GM26') return { label: name, chassis: name, kit: [] };
  const chassis =
    ({ L: 'Light', M: 'Medium', H: 'Heavy' } as Record<string, string>)[fields[2]] ?? fields[2];
  const locomotion =
    ({ W: 'Wheeled', T: 'Tracked', K: 'Walker' } as Record<string, string>)[fields[3]] ?? fields[3];
  const gun = fields[4] === '-' ? '' : (GUNS[Number(fields[4])]?.[0] ?? '');
  const mount = fields[5] === 'T' && gun ? `Turreted ${gun}` : gun;
  const upgrades =
    fields[6] === '-'
      ? []
      : fields[6]
          .split(',')
          .map((i) => UPGRADES[Number(i)]?.[0])
          .filter(Boolean);
  const melee = fields[7] === '-' ? '' : (MELEE[Number(fields[7])]?.[0] ?? '');
  const label = fields[1];
  const kit = [
    { name: gun, label: mount, category: 'ranged' },
    ...upgrades.map((name) => ({ name, label: name, category: 'upgrade' })),
    { name: melee, label: melee, category: 'melee' }
  ].filter((part) => part.name);
  const frame = `${chassis} ${locomotion}`;
  return { label: [label, frame].filter(Boolean).join(' · '), chassis: frame, kit };
}

export function vehicleLabel(name: string) {
  const { label, kit } = vehicleParts(name);
  return [label, ...kit.map((part) => part.label)].join(' · ');
}

function VehicleStats({ chassis, locomotion }: { chassis: Chassis; locomotion: string }) {
  const base = CHASSIS[chassis];
  const move = base.move - (locomotion === 'Wheeled' ? 0 : 2);
  return (
    <div className="grid gap-1">
      <Profile
        name={chassis + ' ' + locomotion}
        edition="2026"
        stats={[
          move,
          4,
          4,
          chassis === 'Light' ? 4 : 5,
          base.toughness,
          base.wounds,
          base.move - 5,
          1,
          6,
          7,
          5,
          6
        ]}
        save={parseInt(base.save, 10)}
        source={supplement + '#page=28'}
      />
      <div className="flex flex-wrap items-center gap-1">
        <SkillButton name="Juggernaut" edition="2026" compact />
        Primary <SkillButton name="Brawn" edition="2026" compact />
        Secondary <SkillButton name="Shooting" edition="2026" compact />
        {chassis === 'Light' && (
          <ContextButton
            className="min-h-7 text-accent underline"
            info={{
              title: 'Manoeuvrable',
              subject: 'N26 · Vehicle subtype',
              details: 'Make one extra 90° turn during a Charge or Dash.',
              source:
                'https://www.necroraw.com.ru/docs/n26/rules-introduction/model-types#manoeuvrable'
            }}
          >
            Manoeuvrable
          </ContextButton>
        )}
      </div>
    </div>
  );
}

function VehiclePart({ name, category }: { name: string; category: string }) {
  if (EFFECTS[name]) return <RuleText text={EFFECTS[name]} edition="2026" />;
  const detail = vehicleProfiles[name] ?? gorkGear(orks).find((item) => item.name === name)?.detail;
  if (!detail) return null;
  return (
    <GorkProfile
      item={{ category: category === 'melee' ? 'melee' : 'basic', detail }}
      subject={name}
    />
  );
}

export function VehicleLoadout({ name }: { name: string }) {
  const { label, chassis, kit } = vehicleParts(name);
  const [frame, locomotion] = chassis.split(' ');
  if (!name.startsWith('GM26|') || !Object.hasOwn(CHASSIS, frame)) return <span>{label}</span>;
  return (
    <span className="min-w-0 break-words">
      <ContextButton
        className="text-left"
        label={label}
        info={{
          title: label,
          subject: 'Gorkamorkamunda ’26 · vehicle loadout',
          details: <VehicleStats chassis={frame as Chassis} locomotion={locomotion} />,
          source: supplement + '#page=28'
        }}
      >
        <Glyph kind="vehicle" name={chassis} /> {label}
      </ContextButton>
      {kit.map((part, index) => (
        <ContextButton
          key={index}
          className="text-left"
          label={part.name}
          info={{
            title: part.name,
            subject: 'Gorkamorkamunda ’26 · saved vehicle kit',
            details: <VehiclePart name={part.name} category={part.category} />,
            source: supplement + '#page=30'
          }}
        >
          {' · '}
          <Glyph
            kind={part.category === 'upgrade' ? 'equipment' : 'weapon'}
            name={part.name}
            category={part.category}
          />{' '}
          {part.label}
        </ContextButton>
      ))}
    </span>
  );
}

const vehicleTopics = [
  'Rams and feet',
  'Movement',
  'Upgrade slots',
  'Melee attachments',
  'Eligible passengers',
  'Firing from vehicles',
  'Loss of a transport'
];

/** Structured reference data for the catalogue and rule-detail screens. */
export const gorkVehicleReference = {
  rules: [
    'Wheeled and Tracked vehicles use a Standard Ram. Walkers use Stompy Feet and cannot Ram.',
    'Tracked and Walker chassis reduce the chassis Movement by 2 inches.',
    'A Light chassis can take two upgrades, Medium three, and Heavy four. Main guns and Heavy melee attachments use no upgrade slots.',
    'A Heavy chassis may take one melee attachment. Walker feet and a melee attachment follow normal N26 Primary and Secondary weapon selection.',
    'All chassis are open-topped. The driver uses no passenger space. Brutes, Swarms, Mounted Fighters and Killa Kans cannot ride.',
    'Passengers fire their own weapons in their own activations and suffer −1 to ranged Hit rolls if the carrier moved this round.',
    'When a carrier goes Out of Action, resolve the N26 Transport passenger procedure.'
  ],
  chassis: CHASSIS,
  guns: GUNS.map(([name, cost, availability]) => ({ name, cost, availability })),
  upgrades: UPGRADES.map(([name, cost, availability]) => ({ name, cost, availability })),
  melee: MELEE.map(([name, cost]) => ({ name, cost }))
} as const;

const chassisPhoto: Record<Chassis, string> = {
  Light: 'grot-tanks/01-grot-tanks-4922268e80.webp',
  Medium: 'trukk.jpg',
  Heavy: 'gunwagon.jpg'
};

const chassisDescriptor: Record<Chassis, string> = {
  Light: 'Rebel Grot only. Starts with Manoeuvrable and can swap its Shoota for a Twin Shoota.',
  Medium: 'Available to either mob. Rebel Grots can swap the Twin Shoota for a Splatapult.',
  Heavy: 'A tough Ork platform with a larger upgrade allowance and room for one melee attachment.'
};

function ChassisCards({
  house,
  selected,
  onSelect
}: {
  house: string;
  selected?: Chassis;
  onSelect?: (chassis: Chassis) => void;
}) {
  const choices = (Object.keys(CHASSIS) as Chassis[]).filter((chassis) => allowed(house, chassis));
  return (
    <section aria-labelledby="gork-vehicle-chassis" className="grid gap-3">
      <div>
        <p className="type-label text-accent">Vehicle reference · pp. 28–32</p>
        <h3 id="gork-vehicle-chassis" className="mt-1 text-lg font-bold text-foreground">
          Choose a chassis
        </h3>
        <p className="mt-1 text-sm text-muted">
          Compare the complete chassis profiles before choosing a loadout. Ork mobs can field Medium
          and Heavy chassis. Rebel Grot mobs can field Light and Medium chassis.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {choices.map((chassis) => {
          const data = CHASSIS[chassis];
          const active = selected === chassis;
          return (
            <article
              key={chassis}
              className={`min-w-0 overflow-hidden rounded-sm border ${active ? 'border-border-accent bg-surface-accent' : 'border-border-subtle bg-surface-card'}`}
            >
              <MobPhoto
                model={chassisPhoto[chassis]}
                name={`${chassis} chassis`}
                className="h-36 w-full"
              />
              <button
                type="button"
                aria-pressed={active}
                aria-label={`Choose ${chassis} chassis`}
                onClick={() => onSelect?.(chassis)}
                className="focus-ring-primary w-full cursor-pointer text-left hover:bg-surface-soft"
              >
                <span className="grid gap-2 p-3">
                  <span className="flex items-center justify-between gap-2">
                    <strong className="flex items-center gap-1.5 text-base text-foreground">
                      <Glyph kind="vehicle" name={`${chassis} chassis`} />
                      <span>{chassis} chassis</span>
                    </strong>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-sm font-bold text-accent">
                      <Glyph kind="cost" name="Teef" />
                      {data.cost} Teef
                    </span>
                  </span>
                  <span className="text-xs text-muted">{chassisDescriptor[chassis]}</span>
                  <span className="grid grid-cols-3 gap-1 rounded-xs border border-border-subtle bg-surface-muted p-2 text-center text-xs">
                    <span>
                      <b className="block text-foreground">M {data.move}″</b>
                      <span>Wheeled</span>
                    </span>
                    <span>
                      <b className="block text-foreground">T {data.toughness}</b>
                      <span>Wounds {data.wounds}</span>
                    </span>
                    <span>
                      <b className="block text-foreground">Sv {data.save}</b>
                      <span>{data.slots} slots</span>
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-accent">
                    Included · <Glyph kind="weapon" name={data.gun} category="basic" /> {data.gun} ·{' '}
                    {data.slots} upgrades
                  </span>
                </span>
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function allowed(house: string, chassis: Chassis) {
  return house === 'Gretchin Revolutionary Committee' ? chassis !== 'Heavy' : chassis !== 'Light';
}
function optionAllowed(name: string, chassis: Chassis, locomotion: Locomotion, house: string) {
  if (name === 'Splatapult')
    return house === 'Gretchin Revolutionary Committee' && chassis === 'Medium';
  if (name === 'Shoota') return chassis === 'Light';
  if (name === 'Twin Shoota') return true;
  if (
    name === 'Big Shoota' ||
    name === 'Burna' ||
    name === 'Harpoon Launcher' ||
    name === 'Rokkit Launcha'
  )
    return chassis !== 'Light';
  if (name === 'Wheel Slashas') return locomotion !== 'Walker';
  if (name === 'Reinforced Ram') return locomotion !== 'Walker' && chassis !== 'Light';
  if (name === 'Spikey Feet') return locomotion === 'Walker';
  if (name === 'Burna Exhaust') return chassis !== 'Light';
  if (name === 'Grabbin’ Claw') return chassis === 'Heavy';
  return true;
}

export interface GorkVehiclesProps {
  house: string;
  items?: Item[];
  onChange?: (items: Item[]) => void;
}

export function GorkVehicles({ house, items = [], onChange }: GorkVehiclesProps) {
  const [chassis, setChassis] = useState<Chassis>(
    house === 'Gretchin Revolutionary Committee' ? 'Light' : 'Medium'
  );
  const [locomotion, setLocomotion] = useState<Locomotion>('Wheeled');
  const [gun, setGun] = useState<string>('');
  const [mount, setMount] = useState<Mount>('front');
  const [upgrades, setUpgrades] = useState<string[]>([]);
  const [melee, setMelee] = useState<string>('');
  const [name, setName] = useState('Custom vehicle');
  const base = CHASSIS[chassis];
  const mainGun = gun || base.gun;
  const mainGunGear = gorkGear(orks).find((item) => item.name === mainGun);
  const gunProfile = vehicleProfiles[mainGun] ?? mainGunGear?.detail;
  const ramOrFeet =
    locomotion === 'Walker'
      ? upgrades.includes('Spikey Feet')
        ? 'Spikey Feet'
        : 'Stompy Feet'
      : upgrades.includes('Reinforced Ram')
        ? 'Reinforced Ram'
        : 'Standard Ram';
  const total =
    base.cost +
    gunSurcharge(chassis, gun, house) +
    upgrades.reduce((s, u) => s + (UPGRADES.find((x) => x[0] === u)?.[1] ?? 0), 0) +
    (MELEE.find((x) => x[0] === melee)?.[1] ?? 0);
  const validChassis = useMemo(
    () => (Object.keys(CHASSIS) as Chassis[]).filter((c) => allowed(house, c)),
    [house]
  );
  const chooseChassis = (value: Chassis) => {
    const next = allowed(house, value) ? value : validChassis[0];
    setChassis(next);
    setGun('');
    setUpgrades((current) =>
      current
        .filter((upgrade) => optionAllowed(upgrade, next, locomotion, house))
        .slice(0, CHASSIS[next].slots)
    );
    if (next !== 'Heavy') setMelee('');
  };
  const chooseLocomotion = (value: Locomotion) => {
    setLocomotion(value);
    setUpgrades((current) =>
      current.filter((upgrade) => optionAllowed(upgrade, chassis, value, house))
    );
  };
  const toggleUpgrade = (value: string) =>
    setUpgrades((current) =>
      current.includes(value)
        ? current.filter((v) => v !== value)
        : current.length < base.slots
          ? [...current, value]
          : current
    );
  const add = () =>
    onChange?.([
      ...items,
      {
        name: encodeVehicle({
          label: name.trim() || `${chassis} chassis`,
          chassis,
          locomotion,
          gun: gun || base.gun,
          mount,
          upgrades,
          melee
        }),
        cost: total
      }
    ]);
  return (
    <div className="grid gap-4" aria-label="Gorkamunda vehicle reference">
      {!onChange && <ChassisCards house={house} selected={chassis} onSelect={chooseChassis} />}
      <section
        className="grid gap-3 rounded-lg border border-border-subtle p-3"
        aria-label="Gorkamunda vehicle builder"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-1.5 font-bold text-foreground">
              <Glyph kind="vehicle" name={`${chassis} ${locomotion}`} />
              <span>Build a custom vehicle</span>
            </h3>
            <p className="text-xs text-muted">
              Gorkamorkamunda 26 · pp. 28–32 · {house || 'Choose a mob first'}
            </p>
          </div>
          <strong className="inline-flex shrink-0 items-center gap-1 text-xl tabular-nums text-accent">
            <Glyph kind="cost" name="Teef" />
            {total} Teef
          </strong>
        </div>
        <label className="grid gap-1 text-sm font-medium">
          Vehicle name
          <input
            className="input-base"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <span className="text-xs font-normal text-muted">
            Up to 60 characters keeps the compact loadout within Depot’s 100-character item limit.
          </span>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="grid gap-1 text-sm font-medium">
            Chassis
            <select
              className="input-base"
              value={chassis}
              onChange={(e) => chooseChassis(e.target.value as Chassis)}
            >
              {validChassis.map((c) => (
                <option key={c} value={c}>
                  {c} · {CHASSIS[c].cost} Teef
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Locomotion
            <select
              className="input-base"
              value={locomotion}
              onChange={(e) => chooseLocomotion(e.target.value as Locomotion)}
            >
              {(['Wheeled', 'Tracked', 'Walker'] as Locomotion[]).map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="rounded bg-surface-muted p-2 text-xs tabular-nums text-muted">
          <VehicleStats chassis={chassis} locomotion={locomotion} />
          <ContextButton
            className="min-h-7 text-accent underline"
            info={{
              title: ramOrFeet,
              subject: 'Gorkamunda · N26 · Vehicle melee',
              details: <VehiclePart name={ramOrFeet} category="melee" />,
              source: supplement + '#page=29'
            }}
          >
            <Glyph kind="weapon" name={ramOrFeet} category="melee" /> {ramOrFeet}
          </ContextButton>{' '}
          · {base.slots} upgrade slots
        </div>
        <label className="grid gap-1 text-sm font-medium">
          Main gun
          <select className="input-base" value={gun} onChange={(e) => setGun(e.target.value)}>
            <option value="">Keep included {base.gun}</option>
            {GUNS.filter(
              (g) => g[0] !== base.gun && optionAllowed(g[0], chassis, locomotion, house)
            ).map((g) => (
              <option key={g[0]} value={g[0]}>
                {g[0]} · +{gunSurcharge(chassis, g[0], house)} Teef
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Mounting
          <select
            className="input-base"
            value={mount}
            onChange={(e) => setMount(e.target.value as Mount)}
          >
            <option value="front">Fixed front arc</option>
            <option value="turret">Clearly modelled turret · 360° arc</option>
          </select>
        </label>
        <div className="text-sm text-muted">
          <div className="flex flex-wrap items-center gap-1">
            <Glyph kind="weapon" name={mainGun} category={mainGunGear?.category} />{' '}
            <strong>{mainGun}</strong> ·{' '}
            {gunProfile ? (
              <GorkProfile
                item={{ category: mainGunGear?.category ?? 'basic', detail: gunProfile }}
                subject={`${mainGun} · vehicle weapon`}
              />
            ) : (
              'No local profile'
            )}
          </div>
          {melee && (
            <div className="flex flex-wrap items-center gap-1">
              <Glyph kind="weapon" name={melee} category="melee" /> <strong>{melee}</strong> ·{' '}
              <GorkProfile
                item={{ category: 'melee', detail: vehicleProfiles[melee] }}
                subject={`${melee} · vehicle melee attachment`}
              />
            </div>
          )}
          <a
            href={supplement + '#page=30'}
            target="_blank"
            rel="noreferrer"
            className="text-accent underline"
          >
            Vehicle profiles · p. 30
          </a>
        </div>
        <fieldset className="grid gap-1">
          <legend className="text-sm font-medium">
            Vehicle equipment · {upgrades.length}/{base.slots} slots
          </legend>
          {UPGRADES.filter((u) => optionAllowed(u[0], chassis, locomotion, house)).map((u) => (
            <div key={u[0]} className="flex items-start gap-2 text-sm">
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={upgrades.includes(u[0])}
                  onChange={() => toggleUpgrade(u[0])}
                  disabled={!upgrades.includes(u[0]) && upgrades.length >= base.slots}
                />
                <span>{u[0]}</span>
              </label>
              <ContextButton
                className="text-left"
                label={`${u[0]} vehicle upgrade explanation`}
                info={{
                  title: u[0],
                  subject: 'Gorkamorkamunda ’26 · vehicle upgrade',
                  value: `${u[1]} Teef`,
                  details: (
                    <p>
                      <RuleText text={EFFECTS[u[0]]} edition="2026" /> Available to {u[2]}.
                    </p>
                  ),
                  source: supplement + '#page=31'
                }}
              >
                <Glyph kind="equipment" name={u[0]} />{' '}
                <span className="text-muted">
                  {u[1]} Teef · {u[2]}
                </span>
                <small className="block text-muted">{EFFECTS[u[0]]}</small>
              </ContextButton>
            </div>
          ))}
        </fieldset>
        {chassis === 'Heavy' && (
          <label className="grid gap-1 text-sm font-medium">
            Melee attachment
            <select className="input-base" value={melee} onChange={(e) => setMelee(e.target.value)}>
              <option value="">None</option>
              {MELEE.map((m) => (
                <option key={m[0]} value={m[0]}>
                  {m[0]} · {m[1]} Teef
                </option>
              ))}
            </select>
          </label>
        )}
        {onChange && (
          <Button type="button" variant="secondary" onClick={add}>
            Add vehicle to roster · {total} Teef
          </Button>
        )}
        <details className="border-t border-border-subtle pt-2">
          <summary className="cursor-pointer text-sm font-bold">
            <Glyph kind="fighter" name="Vehicle crew" role="Crew" /> Vehicle rules and passengers
          </summary>
          <ul className="mt-2 grid gap-1 pl-5 text-xs text-muted">
            {gorkVehicleReference.rules.map((rule, index) => (
              <li key={rule}>
                <ContextButton
                  className="text-left"
                  label={vehicleTopics[index]}
                  info={{
                    title: vehicleTopics[index],
                    subject: 'Gorkamorkamunda ’26 · vehicle rules',
                    details: <p>{rule}</p>,
                    source: supplement + '#page=29'
                  }}
                >
                  {rule}
                </ContextButton>
              </li>
            ))}
          </ul>
        </details>
        {!!items.length && (
          <div className="grid gap-1 border-t border-border-subtle pt-2">
            <h4 className="text-sm font-bold">Roster vehicles</h4>
            {items.map((item, index) => {
              const label = vehicleLabel(item.name);
              return (
                <div
                  key={`${item.name}-${index}`}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span className="flex min-w-0 flex-1 items-start gap-1.5">
                    <VehicleLoadout name={item.name} />
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
                    <Glyph kind="cost" name="Teef" />
                    {item.cost} Teef
                  </span>
                  {onChange && (
                    <button
                      type="button"
                      className="text-danger-fg"
                      aria-label={`Remove ${label}`}
                      onClick={() => onChange(items.filter((_, i) => i !== index))}
                    >
                      Remove
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default GorkVehicles;
