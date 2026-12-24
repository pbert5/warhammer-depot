import type { EquipmentEntry, WeaponProfile } from './equipment-profile';
import { legacyTraits, legacyTraitsSource } from './traits-2023';
import { modernTraits, modernTraitsSource } from './traits-2026';

type Edition = EquipmentEntry['edition'];
export const editionName = (edition: Edition) => (edition === '2026' ? 'N26' : '2023');
export const equipmentRules =
  'https://www.necroraw.com.ru/docs/n26/rules-introduction/gang-fighters-and-their-weaponry';

export function traitList(profile: WeaponProfile) {
  return profile.traits
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t && t !== '-');
}

// Keep the printed label (including any footnotes) on the card. Look up only the
// corresponding edition and interpolate the value for this particular profile.
export function traitParts(label: string) {
  const clean = label
    .replace(/[¹²³⁴†*]+$/, '')
    .replace(/\s*\[sic\]$/i, '')
    .trim();
  const parameter = /\s*\(([^)]+)\)$/.exec(clean);
  const key = clean.slice(0, parameter?.index).trim().toLowerCase();
  return { key, value: parameter?.[1] };
}

export function traitInfo(label: string, edition: Edition, traits: string[] = []) {
  const { key, value } = traitParts(label);
  const modern = edition === '2026';
  const table = modern ? modernTraits : legacyTraits;
  const rule = Object.hasOwn(table, key) ? table[key] : undefined;
  let text =
    rule
      ?.replaceAll('{value}', value === '*' ? 'the specified size' : (value ?? 'the listed value'))
      .replaceAll(
        '{dice}',
        value === '1' ? 'one Firepower die' : (value ?? 'the listed number of') + ' Firepower dice'
      ) ??
    'No local rule is available for this trait. Check the reference for the selected edition.';
  if (modern) {
    const has = (other: string) => traits.some((t) => traitParts(t).key === other);
    if (key === 'light' && has('rapid fire'))
      text += ' Skip the Firepower dice for that attack, even with Rapid Fire.';
    if (key === 'rapid fire' && has('light'))
      text += ' In close combat, Light limits this weapon to one shot with no Rapid Fire dice.';
    if ((key === 'light' && has('template')) || (key === 'template' && has('light')))
      text +=
        ' When used in close combat, this weapon automatically hits one opponent without placing the template.';
  }
  return { title: label, details: text, source: modern ? modernTraitsSource : legacyTraitsSource };
}

const absent = (v: string) => !v || /^[-–—]$/.test(v);
function rangeText(value: string, short: boolean) {
  if (value === 'E')
    return 'Engaged. Use this profile in close combat against an engaged opponent.';
  if (value === 'T') return 'Template. Place the flame template to determine which models are hit.';
  if (absent(value))
    return 'This profile has no separate ' + (short ? 'short' : 'long') + ' range band.';
  if (/^Sx\d$/i.test(value))
    return 'Multiply the wielder’s Strength by ' + value.slice(2) + ' to get this range in inches.';
  return short
    ? 'Targets up to ' +
        value +
        ' away are at short range. Apply any short-range modifiers for this profile.'
    : 'The maximum reach is ' + value + '. Beyond the short band, use the long-range modifiers.';
}

export function rangeIcon(p: WeaponProfile) {
  const traits = traitList(p).map(traitParts);
  const template = [p.short, p.long].includes('T') || traits.some((t) => t.key === 'template');
  const melee =
    !template && (traits.some((t) => t.key === 'melee') || [p.short, p.long].includes('E'));
  const range = !absent(p.long) ? p.long : p.short;
  return {
    range,
    melee,
    template,
    blast: traits.some((t) => t.key === 'blast'),
    rapidFire: traits.find((t) => t.key === 'rapid fire')?.value ?? ''
  };
}

export function rangeKey(p: WeaponProfile, bars: boolean) {
  const icon = rangeIcon(p);
  const distance = Number(icon.range.replace(/["″]/, ''));
  const marks = bars && distance > 0 && distance <= 96 && distance % 6 === 0;
  return [
    icon.melee
      ? 'Crossed blades mark a close combat weapon. Check its reach and traits when choosing which weapons to fight with.'
      : icon.template
        ? 'The triangle marks a template attack.'
        : 'The arrow marks a ranged attack.',
    marks && !icon.melee && 'Each full bar represents 12″ and a half bar represents 6″.',
    icon.blast && 'The circle marks a Blast attack.',
    !icon.melee &&
      icon.rapidFire &&
      'The side arrows show the maximum number of Rapid Fire dice (' + icon.rapidFire + ').',
    rangeText(p.short, true),
    !absent(p.long) && rangeText(p.long, false)
  ]
    .filter(Boolean)
    .join(' ');
}

export type Stat = [label: string, value: string, title: string, details: string];

export function weaponStats(p: WeaponProfile): Stat[] {
  const stats: Stat[] = [
    ['Short', p.short, 'Short range', rangeText(p.short, true)],
    ['Long', p.long, 'Long range', rangeText(p.long, false)]
  ];
  if (p.accuracyShort || p.accuracyLong) {
    for (const [band, modifier] of [
      ['Short', p.accuracyShort],
      ['Long', p.accuracyLong]
    ]) {
      stats.push([
        'Acc ' + band[0],
        modifier,
        band + ' range accuracy',
        absent(modifier)
          ? 'There is no accuracy modifier for this band.'
          : 'Apply ' + modifier + ' to the hit roll at ' + band.toLowerCase() + ' range.'
      ]);
    }
  }
  const strength =
    absent(p.strength) || p.strength === '*'
      ? 'Use the weapon’s special rules to resolve the hit.'
      : (p.strength === 'S'
          ? 'Use the wielder’s Strength.'
          : /^(S)?\+/.test(p.strength)
            ? 'Add ' + p.strength.split('+')[1] + ' to the wielder’s Strength.'
            : 'Use Strength ' + p.strength + '.') +
        ' Compare it with the target’s Toughness to find the wound roll.';
  stats.push(
    ['S', p.strength, 'Strength', strength],
    [
      'AP',
      p.ap,
      'Armour penetration',
      absent(p.ap)
        ? 'This attack leaves the armour save unchanged.'
        : 'Apply ' +
          p.ap +
          ' to the target’s armour save roll. A negative modifier makes the save harder.'
    ]
  );
  if (p.damage)
    stats.push([
      'D',
      p.damage,
      'Damage',
      absent(p.damage)
        ? 'Use the profile’s traits to resolve the hit.'
        : 'An unsaved hit inflicts ' + p.damage + ' damage. Against a fighter this reduces Wounds.'
    ]);
  if (p.ammo)
    stats.push([
      'Ammo',
      p.ammo,
      'Ammo check',
      absent(p.ammo)
        ? 'No Ammo check target is printed for this profile.'
        : 'When an Ammo check is required, roll ' +
          p.ammo +
          ' on a D6 to pass. Failure leaves this profile Out of Ammo. Check its traits before reloading.'
    ]);
  if (p.lethality)
    stats.push([
      'Lethality',
      p.lethality,
      'Lethality',
      absent(p.lethality)
        ? 'This profile uses its traits to resolve hits.'
        : 'When this attack reduces a fighter to zero Wounds, roll ' +
          p.lethality +
          (p.lethality === '1' ? ' Injury die.' : ' Injury dice.')
    ]);
  return stats;
}
