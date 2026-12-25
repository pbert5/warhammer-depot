import { itemCost, newId, validateGang, type Fighter, type Gang } from './model';

type RecordValue = Record<string, unknown>;

const record = (value: unknown): RecordValue | null =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as RecordValue) : null;

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const number = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value)
    ? value
    : typeof value === 'string' && value.trim() && Number.isFinite(Number(value))
      ? Number(value)
      : null;
const bounded = (value: unknown, warnings: string[], label: string, max = 9999999) => {
  const parsed = number(value);
  if (value === undefined || value === null || value === '') return 0;
  if (parsed === null || parsed < 0 || parsed > max) {
    warnings.push(`Ignored invalid ${label} value.`);
    return 0;
  }
  if (!Number.isInteger(parsed)) throw new Error(`Expected a whole number for ${label}.`);
  return parsed;
};
const array = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const requiredArray = (source: RecordValue, key: string): unknown[] => {
  const value = source[key];
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new Error(`The imported gang has a malformed ${key} field.`);
  return value;
};

const asRows = (input: unknown): RecordValue | null => {
  if (Array.isArray(input)) {
    if (input.length !== 1) throw new Error('The gang import must contain exactly one gang row.');
    return record(input[0]);
  }
  const source = record(input);
  if (!source) return null;
  // RPC exports commonly wrap the gang row in `data` or `gang`.
  if (Array.isArray(source.data)) return asRows(source.data);
  return record(source.gang) ?? record(source.data) ?? source;
};

const stringList = (value: unknown): string[] => array(value).map(text).filter(Boolean);

const status = (fighter: RecordValue): Fighter['status'] => {
  if (fighter.killed === true) return 'Dead';
  if (fighter.retired === true) return 'Retired';
  if (fighter.enslaved === true) return 'Enslaved';
  if (fighter.captured === true) return 'Captured';
  if (fighter.starved === true) return 'Starved';
  if (fighter.recovery === true) return 'Recovery';
  return 'Active';
};

const stat = (fighter: RecordValue, warnings: string[], ...keys: string[]): number | null => {
  for (const key of keys) {
    const value = number(fighter[key]);
    if (value !== null) {
      if (!Number.isInteger(value) || value < 0 || value > 99) {
        warnings.push(`Ignored invalid fighter ${key} stat.`);
        return null;
      }
      return value;
    }
  }
  return null;
};

const stats = (fighter: RecordValue, warnings: string[]): (number | null)[] => [
  stat(fighter, warnings, 'movement'),
  stat(fighter, warnings, 'weapon_skill'),
  stat(fighter, warnings, 'ballistic_skill'),
  stat(fighter, warnings, 'strength'),
  stat(fighter, warnings, 'toughness'),
  stat(fighter, warnings, 'wounds'),
  stat(fighter, warnings, 'initiative'),
  stat(fighter, warnings, 'attacks'),
  stat(fighter, warnings, 'leadership'),
  stat(fighter, warnings, 'cool'),
  stat(fighter, warnings, 'willpower'),
  stat(fighter, warnings, 'intelligence')
];

const equipment = (fighter: RecordValue, warnings: string[]): Fighter['equipment'] => {
  const values = [
    ...array(fighter.equipment),
    ...array(fighter.wargear),
    ...array(fighter.weapons),
    ...array(fighter.loadout)
  ];
  return values
    .map((value) => {
      const item = record(value);
      if (!item) return { name: text(value), cost: 0 };
      return {
        name:
          text(item.equipment_name) ||
          text(item.name) ||
          text(item.weapon_name) ||
          text(item.wargear_name) ||
          text(item.profile_name),
        cost: bounded(item.purchase_cost ?? item.cost ?? item.credits, warnings, 'equipment cost')
      };
    })
    .filter((item) => item.name);
};

const skills = (fighter: RecordValue): string[] => {
  const skillValues = record(fighter.skills);
  const values = skillValues
    ? Object.entries(skillValues).map(([key, value]) => text(record(value)?.name) || key)
    : array(fighter.skills).map(
        (entry) => text(entry) || text(record(entry)?.name) || text(record(entry)?.skill_name)
      );
  values.push(...stringList(fighter.advancements));
  return [...new Set(values)].filter(Boolean);
};

const fighterFromMunda = (
  input: unknown,
  warnings: string[],
  edition: Fighter['edition']
): Fighter | null => {
  const source = record(input);
  if (!source) {
    warnings.push('Skipped a fighter row that was not an object.');
    return null;
  }
  const name = text(source.fighter_name) || text(source.name);
  if (!name) {
    warnings.push('Skipped a Munda Manager fighter without a name.');
    return null;
  }
  // Both GangFighter.credits and get_gang_details.credits include equipment.
  // Keep any other adjustments in the base so the imported total survives a round trip.
  const gear = equipment(source, warnings);
  const total = bounded(
    source.credits ?? source.base_credits ?? source.cost,
    warnings,
    'fighter cost'
  );
  const cost = source.credits == null ? total : total - itemCost(gear);
  if (cost < 0) {
    warnings.push(`Equipment exceeds the reported cost for ${name}. Check the imported prices.`);
  }
  const save = edition === '2026' ? stat(source, warnings, 'save') : null;
  const fighter: Fighter = {
    id: newId(),
    name,
    type: text(source.fighter_type) || text(source.type) || 'Custom fighter',
    role: stringList(source.fighter_subtypes).join(', '),
    cost: Math.max(0, cost),
    xp: bounded(source.xp, warnings, 'fighter XP'),
    status: status(source),
    stats: stats(source, warnings),
    equipment: gear,
    skills: skills(source),
    notes: text(source.note) || text(source.notes),
    ...(edition && { edition }),
    ...(save !== null && { save })
  };
  if (
    source.effects &&
    typeof source.effects === 'object' &&
    Object.keys(source.effects).length > 0
  )
    warnings.push(`Dropped effects for ${name}.`);
  if (source.active_loadout_id || (Array.isArray(source.loadouts) && source.loadouts.length > 0))
    warnings.push(`Dropped alternate loadouts for ${name}.`);
  if (Array.isArray(source.vehicles) && source.vehicles.length > 0)
    warnings.push(`Dropped fighter-attached vehicles for ${name}.`);
  return fighter;
};

const copyGang = (source: unknown): { gang: Gang; warnings: string[] } => {
  const gang = validateGang(source);
  const ids = new Map(gang.fighters.map((f) => [f.id, newId()]));
  return {
    gang: {
      ...gang,
      id: newId(),
      revision: 0,
      fighters: gang.fighters.map((fighter) => ({
        ...fighter,
        id: ids.get(fighter.id)!,
        ...(fighter.ownerId ? { ownerId: ids.get(fighter.ownerId) } : {})
      })),
      vehicles: gang.vehicles.map((vehicle) => ({ ...vehicle })),
      stash: gang.stash.map((item) => ({ ...item }))
    },
    warnings: []
  };
};

/** Convert one Munda Manager gang detail row, or clone one Depot gang JSON object. */
export const importGang = (input: unknown): { gang: Gang; warnings: string[] } => {
  const source = asRows(input);
  if (!source) throw new Error('The gang import must be a JSON object or a single-row JSON array.');
  if (source.gameSystem !== undefined && source.gameSystem !== 'necromunda') {
    throw new Error('Unsupported game system in gang import.');
  }
  if (source.gameSystem === 'necromunda' && source.version !== 1) {
    throw new Error('Unsupported Necromunda gang format version.');
  }
  if (source.gameSystem === 'necromunda') return copyGang(source);
  const warnings: string[] = [];
  const name = text(source.name);
  const house =
    text(source.gang_type) || text(source.house) || text(record(source.gang_types)?.gang_type);
  if (!name) throw new Error('The imported gang has no name.');
  if (!house) throw new Error('The imported gang has no gang or house type.');

  const slug = text(source.edition_slug);
  const edition = slug === 'n26' ? '2026' : slug === 'n23' ? '2023' : undefined;
  if (slug && !edition) {
    warnings.push('The source edition is unavailable. Check the imported profiles against its rules.');
  }
  const rawFighters = requiredArray(source, 'fighters');
  const fighters = rawFighters
    .map((fighter) => fighterFromMunda(fighter, warnings, edition))
    .filter((fighter): fighter is Fighter => fighter !== null);
  if (rawFighters.length && fighters.length === 0)
    warnings.push('No usable fighters were found in the source export.');
  if (!rawFighters.length)
    warnings.push('The source export did not include fighters. Add them manually.');

  const rawVehicles = requiredArray(source, 'vehicles');
  const vehicles = rawVehicles
    .map((value) => {
      const vehicle = record(value);
      if (
        vehicle &&
        Object.keys(vehicle).some((key) =>
          ['movement', 'front', 'side', 'rear', 'hull_points'].includes(key)
        )
      ) {
        warnings.push(
          `Imported vehicle ${text(vehicle.vehicle_name) || text(vehicle.name) || 'without a name'} without vehicle stats.`
        );
      }
      return {
        name: vehicle
          ? text(vehicle.vehicle_name) || text(vehicle.name) || text(vehicle.vehicle_type)
          : text(value),
        cost: vehicle ? bounded(vehicle.cost ?? vehicle.credits, warnings, 'vehicle cost') : 0
      };
    })
    .filter((vehicle) => vehicle.name);
  const rawStash = requiredArray(source, 'stash');
  const stash = rawStash
    .map((value) => {
      const item = record(value);
      return {
        name: item ? text(item.equipment_name) || text(item.name) : text(value),
        cost: item ? bounded(item.purchase_cost ?? item.cost, warnings, 'stash item cost') : 0
      };
    })
    .filter((item) => item.name);
  const rawCampaigns = source.campaigns === undefined ? [] : requiredArray(source, 'campaigns');
  if (rawCampaigns.length > 1)
    warnings.push(`Dropped ${rawCampaigns.length - 1} additional campaigns.`);
  const campaign =
    text(source.campaign) ||
    text(record(rawCampaigns[0])?.campaign_name) ||
    text(record(rawCampaigns[0])?.name);
  const rawVariants = source.gang_variants ?? source.variants;
  const variantValues = Array.isArray(rawVariants)
    ? rawVariants.map((value) => text(value) || text(record(value)?.variant)).filter(Boolean)
    : record(rawVariants)
      ? Object.keys(rawVariants as RecordValue)
      : [];
  const variant = [...new Set(variantValues)].join(', ');
  if (
    (Array.isArray(source.effects) && source.effects.length > 0) ||
    (record(source.effects) && Object.keys(source.effects as RecordValue).length > 0)
  ) {
    warnings.push('Dropped gang effects.');
  }
  if (rawVariants !== undefined && !Array.isArray(rawVariants) && !record(rawVariants)) {
    warnings.push('Dropped malformed gang variants.');
  }
  const gang: Gang = {
    gameSystem: 'necromunda',
    version: 1,
    id: newId(),
    name,
    house,
    revision: 0,
    budget: bounded(source.budget ?? source.starting_credits, warnings, 'gang budget'),
    credits: bounded(source.credits, warnings, 'gang credits'),
    reputation: bounded(source.reputation, warnings, 'gang reputation'),
    campaign,
    variant,
    notes: text(source.note) || text(source.notes) || text(source.note_backstory),
    fighters,
    vehicles,
    stash
  };
  return { gang: validateGang(gang), warnings };
};

export default importGang;
