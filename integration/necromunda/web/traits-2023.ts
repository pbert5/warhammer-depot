/** Verified edition specific reference for the N17 to N23 weapon traits. */
export const legacyTraitsSource =
  'https://www.necroraw.com.ru/docs/n17-n23/gang-fighters-and-their-weaponry/weapon-traits';

// The Hystrar energy shield is listed simply as “Shield” in the Trading Post.
const shield =
  'Against attacks from the front arc, improve the armour save by 2 in melee or 1 at range, up to 2+. For Blast, check the centre of the marker. The shield needs a facing to work.';

// Short reminders for cards, not replacements for the full rules.
// Parameterised traits use {value} when the profile carries the number.
export const legacyTraits: Record<string, string> = {
  'additional attacks':
    'Adds {value} attacks when making a Basic Attack or Reaction attacks. It cannot make normal attacks by itself.',
  'assault shield': shield,
  shield,
  backstab: 'Attacks from outside the target vision arc gain 1 Strength.',
  blast: 'Use a Blast marker of {value}.',
  blaze:
    'After a hit that leaves the target in play, roll a D6. On 4+ the target gains the Blaze condition.',
  burrowing:
    'May fire beyond line of sight by placing a 3 inch Blast marker, scattering it 2D6 inches, then resolving hits in the End phase.',
  'chem delivery':
    'Choose a carried chem or use Gas or Toxin if the weapon has that trait, then resolve the chem test.',
  combi:
    'Choose one profile when firing. Each half tracks ammunition separately, while an Ammo test uses the worse of two rolls.',
  concussion:
    'A hit reduces a fighter Initiative by 2 for the round. A vehicle suffers minus 2 to Handling tests for the round.',
  cursed: 'A fighter hit by this weapon must pass a Willpower test or gain the Insane condition.',
  defoliate:
    'Carnivorous Plants suffer D3 Damage. Brainleaf Zombies lose a wound when an Out of Action result removes them.',
  demolitions:
    'May make one automatic hit with a grenade against scenery such as a locked door or objective.',
  digi: 'May be used with another Melee weapon for one extra close combat attack and does not count toward the weapon limit. A fighter may carry up to 10.',
  disarm:
    'A natural 6 to hit stops the target using weapons for Reaction attacks this round. The target fights unarmed instead.',
  drag: 'After a non fatal hit, roll against the target Strength. On success, pull the target D3 inches toward the attacker.',
  entangle:
    'Hits cannot be negated by Parry. A natural 6 to hit gives the target Reaction attacks an additional minus 2 modifier.',
  esoteric: 'Cannot receive weapon accessories, upgrades, or modifications.',
  exclusive: 'Can only be purchased when it appears on the gang equipment list.',
  fear: 'Replace an Injury roll with a Nerve test at minus 2. Failure makes the target Broken.',
  firestorm:
    'A hit scores the bullet hole count on the Firepower dice against the closest target. Roll up to {value} Firepower dice and check Ammo symbols.',
  fixed:
    'Is represented by a separate weapon model. It can only be moved by a fighter in base contact using Move Weapon.',
  flare:
    'In darkness, a hit or touched Blast marker Reveals the target. A Blast marker remains until a later End phase roll removes it.',
  flash:
    'Makes no wound roll. A failed Initiative or Handling test gives the target Blind and prevents normal attacks until activation.',
  force: 'Has no extra effect for a non Psyker. A Psyker gains Power and Sever.',
  gas: 'Replace the wound roll with a Toughness test. Success causes an Injury roll and ignores saves.',
  'graviton pulse':
    'Blast targets test against Strength and cannot use armour saves. The marker slows movement until the End phase.',
  grenade:
    'Can be thrown as a Shoot Basic action. Long range is Strength times the listed value and a failed automatic Ammo test ends further use.',
  gunk: 'Gives Gunked, reducing Movement by 1 and Initiative checks by 1. The fighter catches fire from Blaze on 2+.',
  haemophagic: 'A Toxin attack gains plus 1 when this weapon has previously hit the target.',
  haywire:
    'Against a vehicle, a D6 roll of 4+ wounds it instead of a wound roll. Strength * causes no fighter damage or Pinning.',
  hexagrammatic: 'Ignores saves from psychic powers and inflicts double Damage against Psykers.',
  impale:
    'After an unsaved wound, the attack can continue in a straight line. Each further target is hit on 3+ at 1 less Strength.',
  knockback:
    'A hit roll equal to or above the target Strength moves it 1 inch away. Blocked movement adds 1 Damage.',
  lance: 'While Mounted, adds 1 Strength to attacks made during Ride By or Charge.',
  'lance-bomb':
    'The first hit each battle uses the Primed profile. Later hits use the Spent profile.',
  limited:
    'A failed Ammo test deletes this ammo type from the card until it is purchased again. Other profiles can still reload normally.',
  melee: 'Can be used for close combat attacks.',
  melta:
    'At Short range, a fighter reduced to zero Wounds goes Out of Action instead of rolling Injury dice. A vehicle takes an extra Damage die.',
  paired:
    'Counts as dual Melee weapons for Attack dice and doubles Attacks on a Charge. Mounted fighters gain no benefit.',
  parry:
    'After enemy close combat attacks, force one successful hit to be re rolled. Two Parry weapons force two re rolls.',
  phase: 'Ignores armour and Field armour saves. Special rule saves can still apply.',
  plentiful: 'Reloads automatically without an Ammo test.',
  power:
    'Cannot be Parried except by Power. A natural 6 to hit denies normal saves and adds 1 Damage.',
  'power pack':
    'Does not count toward the weapon limit. Up to two can be carried and a Melee or Sidearm version grants an extra close combat attack.',
  pulverise:
    'After an Injury roll, a Toughness test can change one Flesh Wound to Serious Injury. Against vehicles, it adds a Damage die.',
  'rad-phage':
    'After resolving hits on a fighter, roll a D6. On 4+ the fighter suffers an additional Flesh Wound.',
  'rapid fire':
    'Roll up to {dice}. On a hit, count the bullet holes for the total hits. You can split extra hits among eligible targets within 3″ of the first. Make an Ammo check for each ammo symbol. Two failed checks jam the weapon for the battle.',
  reckless:
    'Randomly choose the target from every eligible model in range and line of sight, including friendlies.',
  rending:
    'A natural 6 to wound adds 1 Damage against a fighter or an extra Damage die against a vehicle.',
  scarce: 'Cannot be reloaded after running Out of Ammo.',
  scattershot: 'Each successful hit makes D6 wound rolls instead of one.',
  seismic:
    'A Standing and Active fighter hit becomes Prone and Pinned. A vehicle tests for Loss of Control and a natural 6 to wound ignores saves.',
  sever:
    'If a wound reduces a fighter to zero Wounds, skip Injury dice and take an automatic Out of Action result.',
  'shield breaker':
    'Ignores Assault Shield and Energy Shield. Field armour saves roll two dice and keep the lower result.',
  shock: 'A natural 6 to hit automatically succeeds on the wound roll.',
  shred: 'A natural 6 to wound doubles the weapon Armour Penetration.',
  sidearm:
    'Can make ranged attacks or one close combat attack. Accuracy bonuses apply only to ranged attacks.',
  silent:
    'In Sneak Attack scenarios, firing does not raise the alarm. A Hidden shooter stays Hidden under Pitch Black visibility rules.',
  'single shot':
    'Can be used once per battle, then counts as failing an Ammo test. Firepower is not rolled unless it also has Rapid Fire.',
  smoke:
    'Causes no hits, Pinning, or wounds. It places dense smoke that blocks line of sight and can dissipate in the End phase.',
  template: 'Use the Flame template to determine how many targets are hit.',
  toxin:
    'Replace the wound roll with a Toughness test. Success causes an Injury roll and this trait has no effect on vehicles.',
  'twin-linked': 'May re roll any number of Ammo dice, but must accept each re roll.',
  unstable:
    'An Ammo symbol can also harm the wielder. On 1 to 3 the attacker goes Out of Action or the vehicle suffers a Catastrophic Hit.',
  unwieldy:
    'A Shoot action is Double. In close combat, it requires both hands and prevents using a second weapon.',
  versatile:
    'May engage and make close combat attacks from up to the weapon Long range during the wielder activation.',
  vortex:
    'A fighter hit makes an Initiative test or goes Out of Action. Vehicles are Wrecked and the Blast marker persists with End phase movement.',
  web: 'A successful wound against a fighter causes Webbed instead of a wound, save, or Injury roll.',
  whispering:
    'Cannot be unequipped or upgraded and ignores Disarm. After taking an enemy Out of Action with Fight Basic, the wielder may Fight Basic again.'
};
