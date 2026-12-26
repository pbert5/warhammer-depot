import type { EquipmentEntry, WeaponProfile } from './equipment-profile';
import { legacyTraits, legacyTraitsSource } from './traits-2023';
import { modernTraits, modernTraitsSource } from './traits-2026';
import { statLabels, type Fighter } from './model';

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

// An unlabelled bar represents a normal half/full split only when both printed
// distances confirm it. Otherwise keep the actual pair beside the arrow.
export function compactRange(p: WeaponProfile) {
  const { melee, template } = rangeIcon(p);
  if (melee || template)
    return [p.short, p.long].filter((v) => !absent(v) && v !== 'E' && v !== 'T').join(' / ');
  const inches = (v: string) => Number(/^(\d+(?:\.\d+)?)["″]$/.exec(v)?.[1]);
  const max = inches(p.long);
  if (max > 0 && max <= 96 && max % 6 === 0 && inches(p.short) * 2 === max) return '';
  if (absent(p.short) && absent(p.long)) return '–';
  return [p.short, p.long].map((v) => (absent(v) ? '–' : v)).join(' / ');
}

export function compactStats(stats: Stat[], bars: boolean) {
  return stats.filter(([label, value]) => {
    if (label === 'Short' || label === 'Long') return !bars;
    if (label === 'AP') return !absent(value) && value !== '0';
    if (label === 'D') return value !== '1';
    if (label === 'Ammo' || label.startsWith('Acc ')) return !absent(value);
    return true;
  });
}

function modernAmmoStat(p: WeaponProfile): Stat | undefined {
  const traits = traitList(p);
  const parts = traits.map(traitParts);
  const check = parts.findIndex(({ key }) => key === 'ammo');
  if (check !== -1)
    return ['Ammo', parts[check].value ?? 'Check', 'Ammo', traitInfo(traits[check], '2026').details];
  if (parts.some(({ key }) => key === 'single shot'))
    return ['Ammo', 'Single Shot', 'Ammo', modernTraits['single shot']];
  if (parts.some(({ key }) => key === 'rapid fire')) {
    const closeCombat = parts.some(({ key }) => key === 'light')
      ? ' Light weapons skip Firepower dice in close combat.'
      : '';
    return [
      'Ammo',
      'Firepower',
      'Ammo',
      'An ammo symbol on a Firepower die puts this profile Out of Ammo, even on a miss. Multiple ammo symbols jam it for the battle.' +
        closeCombat
    ];
  }
}

export function weaponStats(
  p: WeaponProfile,
  fighter?: Pick<Fighter, 'stats'>,
  edition?: Edition
): Stat[] {
  const stats: Stat[] = [
    ['Short', p.short, 'Short range', rangeText(p.short, true)],
    ['Long', p.long, 'Long range', rangeText(p.long, false)]
  ];
  // The attacker's target number belongs beside the profile when a weapon is
  // shown on a fighter sheet. Keep the catalogue/reference cards independent
  // of a bearer by only adding it when a fighter was supplied.
  const { melee, template } = rangeIcon(p);
  if (fighter && !template) {
    const label = melee ? 'WS' : 'BS';
    const value = fighter.stats[statLabels.indexOf(label)];
    stats.push([
      label,
      value == null ? '' : value + '+',
      melee ? 'Weapon Skill' : 'Ballistic Skill',
      melee
        ? value == null
          ? 'No Weapon Skill is recorded for this fighter.'
          : 'Use Weapon Skill ' + value + '+ when rolling to hit in close combat with this weapon.'
        : value == null
          ? 'No Ballistic Skill is recorded for this fighter.'
          : 'Use Ballistic Skill ' +
            value +
            '+ when rolling to hit with this ranged weapon. Check the range band and hit modifiers.'
    ]);
  }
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
  stats.push(strengthStat(p.strength, fighter), [
    'AP',
    p.ap,
    'Armour penetration',
    absent(p.ap)
      ? 'This attack leaves the armour save unchanged.'
      : 'Apply ' +
        p.ap +
        ' to the target’s armour save roll. A negative modifier makes the save harder.'
  ]);
  if (p.damage)
    stats.push([
      'D',
      p.damage,
      'Damage',
      absent(p.damage)
        ? 'Use the profile’s traits to resolve the hit.'
        : 'An unsaved hit inflicts ' + p.damage + ' damage. Against a fighter this reduces Wounds.'
    ]);
  const modernAmmo = edition === '2026' ? modernAmmoStat(p) : undefined;
  if (modernAmmo) stats.push(modernAmmo);
  else if (p.ammo)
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

function strengthStat(value: string, fighter?: Pick<Fighter, 'stats'>): Stat {
  if (absent(value) || value === '*')
    return ['S', value, 'Strength', 'Use the weapon’s special rules to resolve the hit.'];
  const formula = /^(?:S)?([+−-]|[x×])?(\d+)?$/i.exec(value.replaceAll(' ', ''));
  const base = fighter?.stats[statLabels.indexOf('S')];
  let shown = value;
  let details = 'Printed Strength is ' + value + '.';
  if (value === 'S' || (formula?.[1] && formula[2])) {
    const operator = formula?.[1];
    const n = Number(formula?.[2]);
    details += ' Use the wielder’s Strength';
    if (base == null) details += operator ? ' with the listed modifier.' : '.';
    else {
      const result = !operator
        ? base
        : /[x×]/i.test(operator)
          ? base * n
          : operator === '+'
            ? base + n
            : base - n;
      shown = String(result);
      details += ' ' + base + (operator ? ' ' + operator + n + ' = ' + shown : '') + '.';
    }
  }
  return [
    'S',
    shown,
    'Strength',
    details + ' Compare it with the target’s Toughness to find the wound roll.'
  ];
}
