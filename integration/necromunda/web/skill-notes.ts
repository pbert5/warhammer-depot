// Core Rulebook (2023), Skills, and House of Shadows p. 96 (Obfuscation).
export const legacySkillNotes: Record<string, string> = {
  Catfall:
    'Halve the height of a fall or jump down, rounding up. If the fall leaves you able to act, pass Initiative to stay Standing instead of being Pinned.',
  Clamber: 'Climb up or down at full speed, as if using a ladder.',
  'Mighty Leap': 'Ignore the first 2″ of a gap when checking whether you need an Initiative test to leap across.',
  'Spring Up': 'When activated Prone and Pinned, pass Initiative to Stand Up for free. Otherwise it still costs an action.',
  'Bull Charge': 'During a Charge, attacks with Melee weapons gain Knockback and +1 Strength.',
  'Bulging Biceps': 'Use an Unwieldy weapon one-handed. It still fills two weapon slots.',
  'Crushing Blow': 'Before rolling to hit in melee, pick one non-Sidearm die. A hit on that die gains +1 Strength and +1 Damage.',
  Headbutt: 'Free while Standing and Engaged. Against an enemy in base contact roll two D6. If either reaches their Toughness, deal a hit at your Strength +2, Damage 2. Otherwise take a hit at your own Strength, Damage 1.',
  Hurl: 'Basic while Standing and Engaged, or free instead of Fighting after a Charge. Pick an engaged enemy in contact or a Seriously Injured enemy within 1″. If they fail Initiative, throw them D3″ and Pin them. A collision stops them and inflicts an S3 Damage 1 hit on each model involved, pinning fighters.',
  'Combat Master': 'Ignore interference when rolling to hit. You can assist even when engaged by several enemies.',
  'Counter-attack': 'Roll one extra Reaction Attack die for each enemy attack that missed or was parried.',
  Disarm: 'Your Melee weapons gain Disarm. Those already able to Disarm now do so on a natural 5 or 6.',
  Parry: 'Parry one additional enemy hit in melee, even without a weapon that has Parry.',
  'Rain of Blows': 'Fight is Simple for this fighter, so they can Fight twice in one activation.',
  'Step Aside': 'Once per enemy per combat round, pass Initiative to turn one of their melee hits into a miss.',
  Backstab: 'Melee attacks from outside the target’s vision arc gain +1 Strength, or +2 for weapons already bearing Backstab.',
  'Escape Artist': 'Add 2 to Initiative rolls to Retreat. A natural 1 still fails. If Captured with a skinblade, add 1 to the escape roll in Rescue Mission.',
  Evade: 'While Standing and Active without cover, enemies suffer −1 to hit you at range, or −2 at Long range.',
  'Lie Low': 'While Prone, you cannot be shot from beyond Short range. Weapons without a Short range ignore this restriction.',
  Overwatch: 'While Standing, Active and Ready, spend Ready to Shoot a visible enemy just before their declared action. Pinning or Seriously Injuring them ends their activation.',
  Jink: 'Once a round, a crew may ignore one vehicle hit on an unmodified 6+.',
  'Expert Driver': 'Add 1 to this vehicle’s Loss of Control roll.',
  'Heavy Foot': 'Once per round, add D3″ to Movement for a Move or Ram. A natural 1 also causes a Glancing Hit to the Engine.',
  Slalom: 'Once a round, make one extra turn of up to 45° at any point in a Move.',
  'T-bone': 'In a head-on collision with terrain or another vehicle, add D3 Front Toughness for this collision.',
  'Running Repairs': 'On a natural 6 to Restart a Stationary, Stalled vehicle, also restore one lost Hull Point.',
  Berserker: 'Roll one extra Attack die when Fighting as part of a Charge.',
  Fearsome: 'An enemy charging to attack you must test Willpower before moving. Failure ends their activation without moving.',
  Impetuous: 'After close combat you can consolidate up to 4″ instead of 2″.',
  'True Grit': 'Roll one fewer Injury die. Against Damage 1, roll two and choose which one to keep.',
  Unstoppable: 'Before a Recovery test in the End phase, roll a D6. On 4+, remove one Flesh Wound. If there are none, roll one extra Recovery die and discard one of your choice.',
  'Commanding Presence': 'Include one extra fighter when you lead a group activation. Vehicles cannot gain this skill.',
  Inspirational: 'When an ally within 6″ fails Cool, pass Leadership to turn their failure into a success.',
  'Iron Will': 'Subtract 1 from Bottle checks while on the battlefield unless Seriously Injured or Wrecked.',
  Mentor: 'When another friendly model within 6″ gains XP, pass Leadership to give them 1 extra XP.',
  Overseer: 'Order is a Double action while Standing and Active or Mobile. Pass Leadership to let an ally within 6″ take two actions immediately, regardless of Ready status and without spending their Ready marker.',
  Regroup: 'End your activation Standing and Active or Mobile and pass Leadership to rally every Broken ally within 6″.',
  'Ballistics Expert': 'When you Aim, pass Intelligence for a further +1 to hit.',
  Connected: 'If able to act after battle, take an extra Trade action, even if you have already traded.',
  Fixer: 'Add D3 × 10 credits when receiving rewards unless Captured or in Recovery. Participation in the battle is optional.',
  Medicae: 'Treat Wounds is a Basic action. On 3+, a friendly fighter within 1″ regains a lost Wound or removes one Flesh Wound. Vehicles cannot learn this skill.',
  Munitioneer: 'Re-roll failed Ammo tests for yourself and members of your gang within 6″.',
  'Savvy Trader': 'When trading, add 1 to the Rare or Illegal availability roll and reduce the price of one purchase by 20 credits.',
  'Fast Shot': 'Shoot and Fire All are Simple actions unless firing an Unwieldy weapon.',
  Gunfighter: 'With Twin Guns Blazing, ignore the −1 hit penalty and optionally assign the two Sidearms to different targets.',
  'Hip Shooting': 'Run and Gun is a Double action while Standing and Active. Move up to twice Movement, then fire at −1 to hit. Vehicles instead treat Move & Shoot as Simple. Neither benefit applies to Unwieldy weapons.',
  Marksman: 'Ignore Target Priority. A natural 6 to hit with a non-Blast ranged attack doubles Damage on the first hit only.',
  Faceless: 'Until you finish activating each round, enemies must pass Willpower to shoot you or touch your base with a Blast marker. Failure allows another target.',
  'Psi-touched': 'Re-roll Willpower tests to use or resist Wyrd Powers. You may buy Ghast at the Black Market without rolling availability.',
  'Take Down': 'After taking an enemy Out of Action, roll a D6 before Lasting Injury. On 4+, replace that roll with Captured.',
  'Rumour-Monger': 'After battle, use Despicable Rumours and pass Intelligence to transfer D3 Reputation from the opposing gang to yours.',
  'Fake Out': 'Roll three dice when determining the scenario and discard one of your choice.',
  Doppelganger: 'During crew selection, test the opposing leader’s Intelligence. If they fail, your starting crew can include one extra fighter.',
  'Nerves of Steel': 'When hit by a ranged attack, pass a Cool check to avoid being Pinned.',
  'Iron Jaw': 'Add 2 to Toughness against close combat attacks with no armour penetration.',
  Sprint:
    'When making two Move actions in an activation, double Movement for the second one.',
  Dodge:
    'Before saving a wound, roll a D6. On 6, ignore the attack. Against Blast or Template, instead move up to 2″ before checking hits, staying more than 1″ from enemies.',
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
  // Gangs of the Outlands (2026), pp. 37, 50 and 60.
  Scouring: 'Free. While maintained, the Witch can use a Strength 2, AP –, Lethality 1 Template weapon with Blaze (5+).',
  Levitation: 'Free. Gain Flying and +3″ Movement while maintained.',
  'Warp Strength': 'Free. While maintained, gain +2 Strength and +1 Lethality on close combat attacks.',
  'Warp Shield': 'Single. The Witch and friendly fighters within 3″ gain +1 to Save until this round’s End phase.',
  'Maddening Visions': 'Single. Until the End phase, enemies ending an activation within 3″ of the Witch must pass Willpower or gain Insanity.',
  Assail: 'Single. Shoot a visible enemy within 12″. On a hit, push them D3″ in any direction and Suppress them. A collision stops them and deals S3 AP – L1 to each fighter involved. Opposing fighters in contact become Engaged instead of Suppressed.',
  Hypnosis: 'Single. Pick a visible Ready enemy within 9″. They must end their next activation closer to the Adept or suffer an automatic L1 wound that ignores saves.',
  'Unbreakable Will': 'Free. While maintained, friendly fighters within 9″ use the Adept’s Cool and Willpower for those checks.',
  Zealot: 'Single. While maintained, friendly fighters within 9″ gain Hatred (Everything). When charging, engaging or targeted by either action, they can re-roll missed melee attacks for that activation.',
  'Mind Control': 'Single. A visible enemy fighter within 9″ immediately Shoots an eligible member of their own gang chosen by the caster’s player, even if already activated.',
  'Force Wave': 'Single. Push all enemies within 3″ directly away by D3+1″. Test for falls at ledges. A collision stops movement and deals S3 AP – L1 to each fighter involved. A struck fighter becomes Suppressed, or Engaged if the fighters oppose one another.',
  Catalyst: 'Free. While maintained, friendly fighters within 12″ going Out of Action may Shoot or Fight for free before removal, even without Ready.',
  'Hypnotic Gaze': 'Double. A visible enemy fighter within 9″ must pass Agility or lose Ready.',
  'The Horror': 'Single. Force an immediate Nerve check on an enemy fighter within 12″.',
  'Leech Essence': 'Single. Hit a visible enemy fighter within 12″ at S3 AP −1 L1. If they suffer damage, the caster can recover one lost Wound.',
  Paroxysm: 'Single. Choose a visible enemy fighter within 9″. Their BS and WS both become 6+ while maintained.',
  'Aura of Despair': 'Free. While maintained, reduce the Cool of enemies within 12″ by 1.',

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
  Fearsome: 'An enemy targeting you in close combat tests Willpower. Failure sets their WS to 6+ for this activation. Fearsome attackers are immune unless you are also Terrifying.',
  'Iron Jaw': 'Against close combat hits with AP -, treat Toughness as 2 higher.',
  'Nerves of Steel': 'After a ranged hit, pass a Cool check to avoid becoming Suppressed.',
  Unstoppable: 'At each activation, pass Willpower to recover 1 Wound lost earlier in the battle.',

  Berserker: 'Frenzy gives +1 Attack. If Active and able to charge when starting within Movement + 6″ of an enemy, you must charge directly toward the nearest one.',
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
