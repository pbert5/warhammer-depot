import type { Explanation } from './wargear-reference';
import { getWeaponRule } from './weapon-rules';

type Stat = 'range' | 'attacks' | 'skill' | 'strength' | 'ap' | 'damage';

export interface WeaponReferenceProfile {
  name: string;
  weaponName?: string;
  type: 'Ranged' | 'Melee';
  range: string;
  keywords: readonly string[];
}

export function weaponEffects(profile: WeaponReferenceProfile): string[] {
  const range = Number(profile.range.match(/^(\d+(?:\.\d+)?)\s*["″]?$/)?.[1]);
  return profile.keywords.flatMap((keyword) => {
    const rule = getWeaponRule(keyword);
    if (!rule) return [];
    const restriction = rule.restriction ? ' ' + rule.restriction : '';
    const halfRange = rule.usesHalfRange && range > 0 ? ` Half range is ${range / 2}″.` : '';
    return [`${keyword}. ${rule.description}${restriction}${halfRange}`];
  });
}

export function hasTorrent(keywords: readonly string[]) {
  return keywords.some((keyword) => /\btorrent\b/i.test(keyword));
}

export function rangeEffects(description: string) {
  const bonus = description.match(/\bRAPID\s+FIRE\s+([0-9]+|D[36](?:\s*\+\s*[0-9]+)?)\b/i);
  return {
    blast: /\bBLAST\b/i.test(description),
    torrent: /\bTORRENT\b/i.test(description),
    rapidFire: bonus?.[1]?.replace(/\s+/g, '').toUpperCase() ?? ''
  };
}

export function hitValue(value: string | undefined, keywords: readonly string[]) {
  if (hasTorrent(keywords)) return 'Auto';
  const skill = value?.trim();
  return skill && /^\d+$/.test(skill) ? skill + '+' : skill || '–';
}

function diceExpression(value: string) {
  const match = /^(\d*)D([36])(?:\s*([+−-])\s*(\d+))?$/i.exec(value);
  if (!match) return undefined;
  const [, quantity, sides, sign, modifier] = match;
  const count = Number(quantity || '1');
  const rolls =
    sides === '3'
      ? `Roll ${count === 1 ? 'one D6' : `${count} D6`}, halve each result and round it up.`
      : `Roll ${count === 1 ? 'one D6' : `${count} D6`}.`;
  const sum = count > 1 ? ' Add the results together.' : '';
  const adjustment = modifier
    ? sign === '+'
      ? ` Add ${modifier} to the result.`
      : ` Subtract ${modifier} from the result.`
    : '';
  return `${value}. ${rolls}${sum}${adjustment}`;
}

export function weaponStatReference(
  stat: Stat,
  value: string,
  profile: WeaponReferenceProfile,
  extra: readonly string[] = []
): Explanation {
  const melee = profile.type === 'Melee';
  const modifier = Number(value.replace('−', '-'));
  const dice = diceExpression(value);
  let title: string;
  let paragraphs: string[];

  switch (stat) {
    case 'range':
      title = 'Range';
      paragraphs = [melee
        ? 'This is a melee profile. Select a target engaged with the attacking model.'
        : 'The maximum shooting distance from the model carrying this weapon to the target unit.'];
      break;
    case 'attacks':
      title = 'Attacks';
      paragraphs = [
        'Each attack uses one D6. The Attacks characteristic gives the base number of attack dice per weapon.',
        ...(dice ? [dice] : [])
      ];
      break;
    case 'skill':
      if (hasTorrent(profile.keywords)) {
        title = 'Automatic hits';
        paragraphs = ['Torrent. These attacks hit without a hit roll. Proceed to the wound roll. Automatic hits cannot be critical hits.'];
        break;
      }
      title = melee ? 'Weapon Skill' : 'Ballistic Skill';
      paragraphs = [
        /^\d+\+$/.test(value)
          ? `Roll one D6 per attack. A result of ${value.slice(0, -1)} or higher hits before modifiers. An unmodified 1 always fails and an unmodified 6 is a critical hit.`
          : 'This profile has no listed hit threshold. Check its rules for how its attacks resolve.'
      ];
      break;
    case 'strength':
      title = 'Strength';
      paragraphs = [
        'Compare Strength with target Toughness. Double or more wounds on 2+, higher on 3+, equal on 4+, lower on 5+, and half or less on 6+.'
      ];
      break;
    case 'ap':
      title = 'Armour Penetration';
      paragraphs = [
        'Apply AP to the target’s armour save roll. Invulnerable saves ignore AP.',
        ...(modifier < 0
          ? [`Subtract ${-modifier} from the armour save roll.`]
          : modifier === 0 ? ['AP 0 leaves the save roll unchanged.'] : [])
      ];
      break;
    case 'damage':
      title = 'Damage';
      paragraphs = [
        'Each unsaved attack removes this many wounds from the model it was allocated to.',
        ...(dice ? [dice] : [])
      ];
      break;
  }

  return {
    type: 'explanation',
    title,
    subject: profile.name,
    weaponName: profile.weaponName ?? profile.name,
    value,
    paragraphs: [...paragraphs, ...extra]
  };
}

export function weaponIconReference(profile: WeaponReferenceProfile): Explanation {
  return {
    type: 'explanation',
    title: `${profile.type} weapon icon`,
    subject: profile.name,
    weaponName: profile.weaponName ?? profile.name,
    paragraphs: [
      profile.type === 'Ranged'
        ? 'This glyph identifies the weapon on the ranged profile. Use this profile when shooting.'
        : 'This glyph identifies the weapon on the melee profile. Use this profile when fighting.',
      ...weaponEffects(profile)
    ]
  };
}
