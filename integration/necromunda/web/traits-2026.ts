// Short N26 weapon-trait reminders for the equipment browser. They are not a
// replacement for the rulebook. Source checked 2026-12-24.
export const modernTraitsSource = 'https://www.necroraw.com.ru/docs/n26/weapon-traits/';

// Trait names are normalized to lowercase and omit printed values. For example
// `Rapid Fire (2)` is looked up as `rapid fire`.
export const modernTraits: Record<string, string> = {
  'additional attack':
    'Make {value} extra close-combat attacks during this model’s activation. This only applies when the weapon is neither Primary nor Secondary.',
  'additional attacks':
    'Make {value} extra close-combat attacks during this model’s activation. This only applies when the weapon is neither Primary nor Secondary.',
  ammo:
    'After firing, roll a D6. A result of {value} or more leaves ammo in the weapon. A lower result gives Out of Ammo, even without Firepower dice. If that happens alongside an Out of Ammo symbol on the Firepower dice, the weapon jams for the battle.',
  assault:
    'After the bearer performs Dash, they may Shoot with this weapon as a Free action.',
  auxiliary:
    'This weapon must be attached to another weapon. It cannot be bought alone and does not use one of the three weapon slots.',
  backstab:
    'Gain +1 Strength when the target is Engaged with more than one model.',
  blast:
    'Place the printed {value} Blast marker centred on the target. A miss scatters it. Each model under the final marker suffers one automatic Hit. Rapid Fire adds further Blast markers from its Firepower results.',
  blaze:
    'If the Wound roll is at least {value}, the target suffers one additional Hit with the same profile. Roll that Hit separately. It cannot create another Blaze Hit.',
  breaching:
    'If the attack Wounds and the Wound roll is at least {value}, the attack allows no Armour save.',
  combi:
    'Choose one profile for a Shoot or Aimed Shot. You may fire both profiles at the same model with -1 to each Hit roll, resolving them simultaneously.',
  concussive:
    'If the attack Wounds and the Wound roll is at least {value}, reduce the target’s Initiative by 1 until the end of its next activation.',
  cursed:
    'A model hit must pass a Willpower check or gain Insanity. A natural 1 on this weapon’s Hit roll also makes its bearer take that check.',
  damage:
    'A Wounded model loses {value} Wounds instead of one. If this causes Injury dice, roll the weapon’s Lethality number rather than the Wounds lost.',
  drag:
    'After a Hit that does not take the target Out of Action, choose whether to drag it. Roll a D6 and succeed on the target’s Strength. On success move it D3” toward the attacker, stopping at terrain.',
  flash:
    'The Hit causes no Wound roll. The target makes an Initiative check and gains Blind on a failure. A Blind model loses its Ready marker and close-combat attacks only Hit on natural 6 until it activates.',
  gas:
    'The attack allows no Armour save. A model with a respirator gets a 5+ Invulnerable save against Wounds from this weapon.',
  'graviton pulse':
    'Do not roll to Wound. Models in the Blast area make Strength checks and a failed check causes a Wound with no Armour save. Leave the marker as difficult terrain, then roll each End phase and keep it on 5+.',
  heavy:
    'A ranged weapon can only fire with Braced Shot. A close-combat weapon cannot be Secondary and prevents a Secondary weapon being used alongside it.',
  knockback:
    'If the Hit roll is at least {value}, move a Hit Fighter 1” directly away. Check for a fall. With Blast, roll against {value} for each model under the final marker and push from its centre.',
  light:
    'In close combat this may be Primary or Secondary, but makes only one attack regardless of Attacks, skills or traits. A Light Template weapon makes one automatic Hit without placing the template. Shooting still uses its normal profile and Firepower rules.',
  limited:
    'After this weapon runs Out of Ammo, it cannot be reloaded and cannot be used again this battle.',
  melee:
    'Use this weapon for attacks while Engaged.',
  paired:
    'This weapon cannot be Secondary and prevents a Secondary weapon being used alongside it. As Primary, increase the bearer’s Attacks by {value}.',
  parry:
    'When this is Primary or Secondary in a combat, increase the model’s Save by 1. Multiple Parry weapons do not add further benefit.',
  'power pack':
    'This weapon does not count toward the maximum weapons carried. A Fighter can have no more than two Power Pack weapons.',
  'rad-phage':
    'An unsaved Wound gives the target Rad Poisoned. While that condition lasts, reduce its Toughness by 1 to a minimum of 1.',
  'rapid fire':
    'When shooting, follow Rapid Fire and roll Firepower dice up to {value}. Bullet holes create additional Hits and the Firepower results are resolved by the shooting rules. An Out of Ammo symbol is separate from the Ammo trait roll, but together with a failed Ammo roll it can jam the weapon. Multiple symbols also jam it. In close combat, a Light weapon makes only one attack and does not use Rapid Fire Firepower dice.',
  reliable:
    'Ignore the first Out of Ammo symbol rolled on Firepower dice each round.',
  rending:
    'If the natural Wound roll is at least {value}, improve the attack’s AP by 1. For example, AP -1 becomes AP -2.',
  scarce:
    'When Reload is used, roll a D6 instead of automatically restoring ammo. A result of {value} or more reloads the weapon. Failure leaves it Out of Ammo, but another activation may try again.',
  shield:
    'If the model has at least one Shield weapon, improve its Save by 1 against shooting attacks. Additional Shield weapons give no further benefit.',
  shock:
    'If the Hit roll is at least {value}, the attack automatically Wounds and counts as a natural 6 Wound roll for other traits.',
  shred:
    'If the weapon Wounds and the Wound roll is at least {value}, increase its Lethality by 1 for that attack.',
  'single shot':
    'Fire this weapon only once per battle. It then goes Out of Ammo automatically and cannot be reloaded.',
  smoke:
    'Target a point instead of an enemy. Leave the final Blast marker in place as an infinitely tall line-of-sight blocking smoke column. It remains on a 5+ in each End phase. A model hit by the grenade is never Wounded or Suppressed.',
  template:
    'Place the teardrop template with its narrow end at the bearer and the target under it. Every model under it is automatically Hit. A Template Rapid Fire weapon Hits the closest model according to its Firepower results and other models once each.',
  toxin:
    'Against a Fighter, replace the Strength versus Toughness Wound roll with a roll that Wounds on {value}. Against a Vehicle, it only Wounds on a natural 6.',
  unstable:
    'A natural 1 on the Hit roll gives the bearer an automatic Hit with this profile and no other model is hit. For a weapon without a Hit roll, roll a D6 before resolving the attack.',
  unwieldy:
    'When used in close combat, set the attacker’s Initiative to 1 before modifiers.',
  web:
    'The attack allows no Armour save, though Invulnerable saves work. A Wounded Fighter gains Webbed instead of losing a Wound.',
};
