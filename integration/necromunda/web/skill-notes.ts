// 2023 starter skills in the fighter catalogue.
export const legacySkillNotes: Record<string, string> = {
  'Nerves of Steel': 'When hit by a ranged attack, pass a Cool check to avoid being Pinned.',
  'Iron Jaw': 'Add 2 to Toughness against close combat attacks with no armour penetration.',
  Sprint:
    'When making at least two Move actions in an activation, double Movement for the last one.',
  Dodge:
    'On suffering a wound, make an unmodified 6+ save. Against Blast or Template, a successful dodge lets the fighter move up to 2″ before checking who is hit.',
  'Precision Shot':
    'An unmodified hit roll of 6 with a ranged attack prevents armour saves. This does not apply to Blast attacks.',
  'Trick Shot':
    'Ignore the −1 hit penalty for partial cover or an Engaged target. Reduce the penalty for full cover to −1.',
  Infiltrate:
    'Set this fighter aside during deployment. Before round one, deploy them out of enemy sight and more than 6″ from every enemy fighter.'
};

// N26 skill reminders. The individual source links are in skills-2026.ts.
// The Goliath journal supplies the Muscle skills separately.
export const modernSkillNotes: Record<string, string> = {
  Catfall:
    'Count a fall or jump down as one level shorter, then pass Agility to avoid Suppressed if you survive it.',
  Clamber: 'Climbing does not halve this fighter’s movement.',
  Dodge:
    'On a 6 after suffering a Wound, ignore the attack. Against Blast or Template, move up to 2 inches instead before checking hits.',
  'Mighty Leap':
    'Ignore the first 2 inches when measuring a gap, letting this model clear gaps up to 4 inches without an Agility test.',
  'Spring Up': 'When Suppressed, pass an Agility test to stand up and take two actions as normal.',
  Sprint:
    'While Active, move with Sprint as a Double action for Movement plus twice Initiative in inches.',

  'Bull Charge': 'During a Charge, close combat weapons gain Knockback (6+) and +1 Strength.',
  'Bulging Biceps':
    'A Braced Shot can include movement equal to Initiative, and a Heavy weapon can use a non-Heavy secondary weapon in close combat.',
  Fearsome: 'This model is subject to the Fearsome condition.',
  'Iron Jaw': 'Against close combat hits with AP -, treat Toughness as 2 higher.',
  'Nerves of Steel': 'After a ranged hit, pass a Cool check to avoid becoming Suppressed.',
  Unstoppable: 'At each activation, pass Willpower to recover 1 Wound lost earlier in the battle.',

  Berserker: 'This model is subject to the Frenzy condition.',
  'Combat Master':
    'Ignore interference penalties to Hit rolls and always grant assists, regardless of how many enemies are Engaged.',
  Headbutt:
    'This fighter gains a free Headbutt weapon with Strength S+1, Damage 1, and an Additional Attack.',
  'Heavy Blows': 'Add 1 to Strength when using a Heavy weapon in close combat.',
  'Rain of Blows':
    'The first Fight action each activation can be followed by another Fight as a Free action if still Engaged.',
  'Two-Weapon Fighter':
    'Make two attacks with the Secondary weapon instead of one in close combat.',

  Backstab:
    'Melee weapons gain Backstab, adding 1 Strength when attacking from outside the target’s vision arc, or 2 if already granted.',
  'Counter-Attack':
    'When an enemy Fights this model, make one extra attack at the enemy’s Initiative.',
  'Cut-throat': 'During Coup de Grâce, re-roll this fighter’s die after both players have rolled.',
  Infiltrate:
    'Set up off the table, then deploy before round one out of sight and at least 9 inches from enemies, or in the gang deployment zone.',
  'Lie Low':
    'While Suppressed, enemies can target this fighter with ranged attacks only within Short range.',
  Overwatch:
    'With Ready and line of sight while Active, interrupt a declared enemy action, lose Ready, and Shoot that model immediately.',

  Connected:
    'Gain 1 extra Trading Post credit during a Visit Trading Post action, and make a second visit if otherwise able.',
  'Fast Reload': 'Reload every weapon carried with one Reload action.',
  'Iron Will': 'Subtract 1 from Bottle checks while this model is on the battlefield.',
  Medicate:
    'While Active or Suppressed, Heal Ally lets a friendly fighter within 1 inch regain 1 lost Wound.',
  Mentor:
    'When a friendly model within 6 inches gains XP, pass Leadership to give it 1 additional XP.',
  Munitioneer:
    'Distribute Ammo lets friendly fighters within 6 inches pass Intelligence to Reload as a Free action without losing Ready.',

  'Fast Shot': 'This model may perform two Shoot actions during each activation.',
  Gunfighter:
    'Fire two Light weapons in one Shoot action, choosing separate targets before rolling.',
  'Hip-shooting': 'Ranged weapons without Heavy gain the Assault trait.',
  Marksman: 'Ranged attacks against targets beyond Short range gain +1 to Hit.',
  'Precision Shot':
    'A natural 6 to Hit with a non-Blast, non-Rapid Fire weapon ignores Armour saves.',
  Sharpshooter: 'Aimed Shot gives +2 to Hit instead of +1.',

  'Hit & Run':
    'After Fighting, this model may always consolidate, moving through 1 inch of enemy models but ending at least 1 inch away.',
  Inspiring: 'Group Activation is a Free action for this fighter.',
  Juggernaut:
    'A ranged hit causes Suppressed only if this model loses a Wound or an Injury die is rolled and applied.',

  Acrobatic:
    'While Active, move over enemy fighters and cross obstacles up to 2 inches high without reducing movement, but finish outside 1 inch.',
  'Deadly Blows':
    'If modified Initiative is highest in the combat, re-roll one Injury die caused by this fighter.',
  "Let's Dance": 'After Fighting, replace Consolidate with a Free Shoot using a Light weapon.',
  'Lightning Reflexes':
    'Gain a 5+ Invulnerable save against close combat hits and make Retreat a Free action.',
  'Perfect Strike':
    'Fight with one weapon and make one attack as if Weapon Skill were 2+, ignoring Attacks and other modifiers.',
  Somersault:
    'While Active, Somersault as a Double action to place this fighter within 6 inches where they can see, outside 1 inch of enemies.',

  'Beast Trainer': 'Pets gain +1 Attack while within leash range of this fighter.',
  'Bring It On!':
    'Issue Challenge an enemy within 12 inches. Until the round ends, it must pass Willpower to attack anyone else.',
  Demolitionist:
    'Attack obstacles automatically, treating them as Toughness 4. A successful wound destroys the obstacle.',
  'Shotgun Savant':
    'Shotguns always treat enemies as within Short range for cover and gain Reliable.',
  'Strong Arm': 'Add 3 inches to the Long range of grenades carried by this fighter.',
  'Sucker Punch':
    'This fighter gains a one-attack Sucker Punch with Concussive (5+), resolved as Initiative 10.'
};
