import type { RuleDefinition } from './roster-rules-glossary';

const armyRules = {
  label: 'Codex: Orks army rules',
  href: 'https://www.warhammer-community.com/en-gb/articles/ckwgwgyx/new-codex-orks-army-rules-to-get-you-riled-up/'
};

const stompaDatasheet = {
  label: 'Stompa datasheet',
  href: 'https://wahapedia.ru/wh40k11ed/factions/orks/Stompa'
};

export const orkGlossary = {
  waaagh: {
    title: 'Waaagh!',
    kind: 'ability',
    description: 'Friendly Orks units with Waaagh! can re-roll their Advance rolls throughout the battle. Abilities such as War Cry can also make these units riled up.',
    source: armyRules,
    related: ['advance', 're-roll', 'war-cry', 'riled-up']
  },
  'war-cry': {
    title: 'War Cry',
    kind: 'ability',
    description: 'Your army gets one War Cry per battle. Use it as either player’s Command phase begins. Every friendly Orks unit with Waaagh! is riled up for the rest of that turn and through the end of the next player turn.',
    source: armyRules,
    related: ['command-phase', 'once-per-battle', 'waaagh', 'riled-up']
  },
  'riled-up': {
    title: 'Riled up',
    kind: 'ability',
    description: 'A riled-up unit with Waaagh! gains a 5+ invulnerable save and Assault on its ranged attacks. It can use Assault Shooting and still declare a charge after Advancing if it meets the other requirements. Check the ability that riled it up to know when the effect ends.',
    source: armyRules,
    related: ['war-cry', 'invulnerable-save', 'assault', 'assault-shooting', 'charge']
  },
  'makari-banner': {
    title: 'Makari, Hoist Dat Banner!',
    kind: 'ability',
    description: 'Use Ghazghkull’s banner once per battle for the army during your Movement phase. Pick up to as many friendly Orks units as the current battle round number. For example, in round 3 you can pick up to three units. They stay riled up until your next turn begins. Remove the Makari token when you use the ability.',
    source: {
      label: 'Ghazghkull Thraka datasheet',
      href: 'https://wahapedia.ru/wh40k11ed/factions/orks/Ghazghkull-Thraka'
    },
    related: ['movement-phase', 'battle-round', 'once-per-battle', 'riled-up']
  },
  'waaagh-effigy': {
    title: 'Waaagh! Effigy',
    kind: 'ability',
    description: 'The Stompa is riled up throughout the battle. You can save the army’s War Cry for other units.',
    source: stompaDatasheet,
    related: ['riled-up', 'idol-of-belligerence']
  },
  'idol-of-belligerence': {
    title: 'Idol of Belligerence',
    kind: 'ability',
    description: 'In your Movement phase, a unit selected to disembark from the Stompa becomes riled up until your next turn begins. Check the disembark rules for whether it can charge.',
    source: stompaDatasheet,
    related: ['disembark', 'riled-up', 'waaagh-effigy']
  },
  'intimidating-motivation': {
    title: 'Intimidating Motivation',
    kind: 'ability',
    description: 'Your army can use this once per battle round. In your Movement phase, when the unit using this ability starts or ends a move, pick one friendly Orks unit within 6″ of it. The selected unit clears Battle-shock and stays riled up until your next turn begins.',
    source: {
      label: 'Warboss datasheet',
      href: 'https://wahapedia.ru/wh40k11ed/factions/orks/Warboss'
    },
    related: ['movement-phase', 'once-per-battle-round', 'battle-shock', 'riled-up']
  },
  'krumpin-time': {
    title: 'Krumpin’ Time',
    kind: 'ability',
    description: 'Add 1 to the Meganobz unit’s Hit rolls during the Fight phase while that unit is riled up.',
    source: {
      label: 'Meganobz datasheet',
      href: 'https://wahapedia.ru/wh40k11ed/factions/orks/Meganobz'
    },
    related: ['fight-phase', 'hit-roll', 'riled-up']
  }
} satisfies Record<string, RuleDefinition>;
