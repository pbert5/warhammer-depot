import { detachments } from './catalogue.json';
import { profilesForChoice } from './relations';
import { profileCount } from './model-count';

type Choice = {
  name: string;
  role: string;
  quantity?: number;
};

const numberOfUnits = (name: string) => {
  const match = name.match(/^\s*(\d+)\s*x?\s+/i);
  return match ? Number(match[1]) : 1;
};

// A price may cover several bases. Trailing "(2 units)" repeats a leading
// multiplier, so only the first number participates in the total.
export function choiceModels(template: string, entry: Choice): string | undefined {
  const detachment = detachments.find((item) => item.id === template);
  const { name, role } = entry;
  if (!detachment?.entries.some((item) => item.role === role && item.name === name)) return;

  const units = numberOfUnits(name) * (entry.quantity ?? 1);
  const plural = units === 1 ? '' : 's';
  if (name === 'Command' || name === 'Detachment HQ') return 'Command cost · no extra model';

  // Some upgrades purchase extra units. A trait or a change to a unit's
  // existing transport does not specify a new standalone unit count.
  if (role === 'Upgrade' && /mount in |upgrade to /i.test(name)) return;
  if (/\bCavalry\b|^Rough Rider| on (?:Bike|Boar)\b/.test(name))
    return `${units} stand${plural} · ${3 * units} models`;
  const profiles = profilesForChoice(detachment.faction, name, template);
  // A character riding in a vehicle uses the vehicle profile for the model.
  const base = profiles.find((p) => p.name !== 'Inquisitor Lord') ?? profiles[0];
  if (base) return profileCount(base, units);

  // Allied and chapter lists often name a familiar model without providing
  // a separate matching stat line in their own faction.
  if (/^(Marauder|Thunderbolt)$/.test(name)) return `${units} aircraft model${plural}`;
  if (/^(Squat Thudd Gun|Support Weapon)$/.test(name)) return `${units} artillery piece${plural}`;
  if (
    /^(?:\d+ (?:Berserker|Squat|Thunderer)|Hearthguard|White Scars|Ratling|Cultist Heavy Weapon)/.test(
      name
    )
  )
    return `${units} stand${plural} · typically ${5 * units} models`;
  if (
    /\bTitan$|Gargant$|Battlecar$|^Ordinatus |^Dominatrix|^Khorne Lord of Battle|^Nurgle Plague Tower/.test(
      name
    )
  )
    return `${units} model${plural}`;
  if (
    /^(?:Baneblade|Basilisk|Battle Fortress|Bombard|Chimera|Cobra|Colossus|Cyclops|Deff Dread|Demolisher|Griffon|Hellbore|Hellhound|Hydra|Land Train|Leman Russ|Leviathan|Sentinel|Shadowsword|Tempest)|Battle Tower$/.test(
      name
    )
  )
    return `${units} vehicle model${plural}`;
  if (role === 'Upgrade') return;
  return `${units} unit${plural} · model count varies`;
}
