// Quick reference for Warhammer 40,000 (11th edition), Core Rules 24.01 and 24.03–24.38.
// https://wahapedia.ru/wh40k11ed/the-rules/core-rules/

interface WeaponRule {
  description: string;
  restriction?: string;
  usesHalfRange?: true;
}

const closeQuarters =
  'This weapon can be used for close-quarters shooting while its unit is engaged and has not Advanced this turn. In other shooting modes, each model chooses between its close-quarters weapons and its other ranged weapons, except MONSTER and VEHICLE models.';

const fixedRules: Readonly<Record<string, string>> = {
  ASSAULT:
    'An unengaged unit that Advanced this turn can use assault shooting. Only its Assault weapons can fire in that shooting mode.',
  'CLOSE-QUARTERS': closeQuarters,
  'DEVASTATING WOUNDS':
    'A critical wound skips the save and deals mortal wounds equal to the weapon’s Damage. Resolve them after normal damage. Each critical wound can damage only one model.',
  'EXTRA ATTACKS':
    'When this model fights, use all of its Extra Attacks weapons alongside one of its other melee weapons, if it has one.',
  HAZARDOUS:
    'After the unit finishes its attacks, roll one D6 for each Hazardous weapon selected. Each 1 or 2 deals 1 mortal wound to the unit, or 3 if every model in the unit is a MONSTER or VEHICLE.',
  HEAVY:
    'Add 1 to hit rolls in your Shooting phase if the firing unit is unengaged, was not set up this turn, and none of its models moved more than 3″ this turn.',
  'IGNORES COVER':
    'The target loses the benefit of cover against this attack, unless the target has Stealth.',
  'INDIRECT FIRE':
    'In indirect shooting, this weapon can target units the attacker cannot see. The target gets cover, and hit rolls cannot be re-rolled. Unmodified hit rolls of 1–5 fail, or 1–3 if the attacking unit stayed stationary and a friendly unit can see the target.',
  LANCE: 'If the attacking unit charged this turn, add 1 to its wound rolls with this weapon.',
  'LETHAL HITS':
    'On a critical hit, you may take an automatic wound instead of rolling to wound. An automatic wound cannot be a critical wound.',
  'ONE SHOT': 'Select each copy of this weapon to attack only once per battle.',
  PISTOL: closeQuarters,
  PRECISION:
    'At the start of allocation, you may direct these attacks to an allocation group containing a CHARACTER visible to an attacking model. That group takes these attacks until it is destroyed or the attacks are resolved.',
  PSYCHIC:
    'You may ignore any modifiers to the attack’s Ballistic Skill or Weapon Skill and its hit roll. These count as psychic attacks.',
  TORRENT: 'When resolving an attack, skip the hit roll. The attack automatically hits.',
  'TWIN-LINKED': 'When resolving an attack, you may re-roll its wound roll.'
};

export const weaponRuleNames = [...Object.keys(fixedRules), "BLAST", "CLEAVE", "MELTA", "RAPID FIRE", "SUSTAINED HITS"];

const targetWord = "[A-Z](?:[A-Z0-9'’-]*[A-Z0-9])?";
const targetName = `${targetWord}(?: ${targetWord})*`;
const targetKeywords = `${targetName}(?:\\s*/\\s*${targetName})*`;
const qualifiedRule = new RegExp(`^([^:]+?):\\s*(${targetKeywords})$`);
const antiRule = new RegExp(`^ANTI-(${targetKeywords}) ([2-6]\\+)$`);
const numberedRule =
  /^(BLAST|CLEAVE|MELTA|RAPID FIRE|SUSTAINED HITS) ([1-9]\d*|(?:(?:[1-9]\d*)?D[36])(?:\s*\+\s*[1-9]\d*)?)$/;

function describeTarget(keywords: string): string {
  const negative = keywords.startsWith('NON-');
  const targets = (negative ? keywords.slice(4) : keywords).split(/\s*\/\s*/);
  const targetList = targets.join(negative ? ' nor ' : ' or ');

  if (!negative) return `the target is ${targetList}`;
  return `the target is ${targets.length > 1 ? 'neither' : 'not'} ${targetList}`;
}

function describeNumberedRule(ability: string, value: string): string | undefined {
  const attackCount = value === '1' ? '1 extra attack die' : `${value} extra attack dice`;

  switch (ability) {
    case 'BLAST':
      return `Roll ${attackCount} for every full five models in the target unit when you selected it.`;
    case 'CLEAVE':
      return `If this weapon directs all its attacks at one target, roll ${attackCount} for every full five models in that unit when you selected it.`;
    case 'MELTA':
      return `Add ${value} to the weapon’s Damage against a target that was within half range when you selected it.`;
    case 'RAPID FIRE':
      return `Roll ${attackCount} if the target was within half the weapon’s range when you selected it.`;
    case 'SUSTAINED HITS':
      return `Each critical hit scores ${value === '1' ? '1 additional hit' : `${value} additional hits`}.`;
  }
}

const numberWords = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN'];

export function normalizeWeaponKeyword(keyword: string) {
  return keyword
    .trim()
    .replace(/^\[([^\[\]]+)\]$/, '$1')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[‐‑]/g, '-')
    .toUpperCase()
    .replace(/\b[A-Z]+(?=\s*:|$)/, word => {
      const index = numberWords.indexOf(word);
      return index < 0 ? word : String(index + 1);
    });
}

export function getWeaponRule(keyword: string): WeaponRule | undefined {
  const label = normalizeWeaponKeyword(keyword);
  const qualified = qualifiedRule.exec(label);
  const ability = qualified?.[1].trimEnd() ?? label;
  const anti = antiRule.exec(label);

  if (anti) {
    const [, target, threshold] = anti;
    return {
      description: `An unmodified wound roll of ${threshold} is a critical wound if ${describeTarget(target)}.`
    };
  }

  const numbered = numberedRule.exec(ability);
  const description = numbered
    ? describeNumberedRule(numbered[1], numbered[2].replace(/\s+/g, ''))
    : ability === 'BLAST'
      ? describeNumberedRule(ability, '1')
      : fixedRules[ability];

  if (!description) return undefined;
  const rule: WeaponRule = { description };
  if (numbered?.[1] === 'RAPID FIRE' || numbered?.[1] === 'MELTA') rule.usesHalfRange = true;
  if (qualified) rule.restriction = `Applies only if ${describeTarget(qualified[2])}.`;
  return rule;
}
