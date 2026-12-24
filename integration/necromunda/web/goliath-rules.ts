// Page numbers refer to Underhive Journal – Goliath: The House of Chains (N26).
// These are reading aids. Nothing here silently changes a saved fighter or stash.
export interface JournalEntry {
  name: string;
  text: string;
  flavor?: string;
  cost?: number;
  timing?: string;
  profile?: string;
  boon?: string;
  income?: number;
  image?: string;
}

export const genes: JournalEntry[] = [
  {
    name: 'Adaptive Biology',
    flavor: 'The worst poisons in the sump meet a body that can adapt in moments.',
    cost: 15,
    text: 'Reroll any Strength or Toughness check. Against this fighter, successful wound rolls from Toxin (X+) hits must be rerolled.'
  },
  {
    name: 'Adaptive Mind',
    flavor: 'Memories carried in the blood offer a dozen ways to win a fight.',
    cost: 5,
    text: 'When rolling Advancements, treat secondary skill sets as primary.'
  },
  {
    name: 'Data-slug Overlay',
    flavor: 'A faulty slug feeds the fighter memories of battles they never fought.',
    cost: -10,
    text: 'On the first activation of each battle, pass an Intelligence check or gain Insanity.'
  },
  {
    name: 'Iron Flesh',
    flavor: 'Generations at the furnace have left skin that can turn a blade.',
    cost: 30,
    text: 'Increase Wounds by 1.'
  },
  {
    name: 'Overdeveloped Musculature',
    flavor: 'Even by Goliath standards, that much muscle is hard to move.',
    cost: 10,
    text: 'Increase Strength by 1. Reduce Movement by 1″ and Initiative by 1.'
  },
  {
    name: 'Over-engineered',
    flavor: 'One gift from the vats can betray another at the worst possible moment.',
    cost: -10,
    text: 'Roll twice for a Lasting Injury and apply the higher roll. Incompatible with Redundant Organs.'
  },
  {
    name: 'Reduced Bone Density',
    flavor: 'A flaw in the gene-strain leaves the bones brittle.',
    cost: -10,
    text: 'Reduce Toughness by 1.'
  },
  {
    name: 'Redundant Organs',
    flavor: 'Pierce one heart and another can take up the work.',
    cost: 15,
    text: 'Roll twice for a Lasting Injury and apply the lower roll. Incompatible with Over-engineered.'
  },
  {
    name: 'Scar Tissue',
    flavor: 'Old wounds have hardened into a second layer of armour.',
    cost: 15,
    text: 'Reduce the Lethality of incoming attacks by 1, to a minimum of 1.'
  },
  {
    name: 'Stimm Implant',
    flavor: 'A measured trickle of chems becomes a flood on demand.',
    cost: 10,
    text: 'On activation, the fighter can take +2 Strength for the rest of the round. If they do, roll a D6 during Bottle Checks in the End phase. On 4+ they suffer an automatic wounding hit at Lethality 1 with no saves.'
  },
  {
    name: 'Survivor',
    flavor: 'Every scar marks a fight the gang thought this one would never walk away from.',
    cost: 10,
    text: 'Reroll one Injury die when making a Recovery test.'
  }
];

// The order within each of these four lists is the roll on the printed D6 table.
export const muscle: JournalEntry[] = [
  {
    name: 'Fists of Steel',
    profile: 'E / – · S +2 · AP – · L 2 · Melee',
    text: 'The fighter always has these fists. They take up no weapon slot.'
  },
  {
    name: 'Ground Pound',
    timing: 'Shockwave · Double',
    text: 'While Active, roll D6 + Strength. On 6 or more, every other Active fighter within 6″ becomes Suppressed, including allies.'
  },
  {
    name: 'Immovable Object',
    timing: 'Stand Firm · Double',
    text: 'Gain +2 to armour saves. The fighter cannot be moved or Suppressed until their next activation.'
  },
  {
    name: 'Tireless Worker',
    timing: 'Work Territory · Post-cycle',
    text: 'Add an extra 10 credits to the stash when this fighter works a territory.'
  },
  {
    name: 'Unleash the Beast',
    timing: 'Flex · Double',
    text: 'While Engaged, force every other fighter within 1″, friend or foe, to check Strength in an order you choose. Push each failure D3″ directly away, stopping at another fighter or impassable terrain. Test for falling at a ledge.'
  },
  {
    name: 'Unstoppable Force',
    timing: 'Charge',
    text: 'For an activation that includes a Charge, all the fighter’s Melee weapons gain Knockback (4+). They may consolidate an extra 2″.'
  }
];

export const tactics: JournalEntry[] = [
  {
    name: 'And Stay Down!',
    timing: 'After an enemy moves from Knockback (X+)',
    text: 'That enemy becomes Suppressed.'
  },
  {
    name: 'Crunch Time',
    timing: 'Before Priority in any round',
    text: 'Friendly attacks with hand weapons gain +1 Strength and Concussive (5+) this round.'
  },
  {
    name: 'Forgeborn',
    timing: 'Before the first Priority roll',
    text: 'Choose three friendly fighters. They ignore Blaze (X+) and Rad-phage for the battle.'
  },
  {
    name: 'Get ’Em!',
    timing: 'Before Priority in any round',
    text: 'Friendly fighters activating in a Group Activation can add 2″ to Movement this round.'
  },
  {
    name: 'Force of Habit',
    timing: 'Before Priority in any round',
    text: 'Choose one friendly fighter. They can use their skills this round even if Injured.'
  },
  {
    name: 'Ironhide',
    timing: 'After a friendly fighter is Wounded, before Injury dice',
    text: 'Reduce the attack’s Lethality to 1.'
  }
];

export const territories: JournalEntry[] = [
  {
    name: 'Slug House',
    income: 20,
    flavor: 'Watch where you put your head. A cranial slug only needs an ear to find a new home.',
    boon: 'Reroll the dice when gaining a random skill through Advancement.',
    timing: 'Discarded Cranial Slugs',
    text: 'Before the first Priority roll, each gang may pick a starting crew fighter. They gain a random skill from a set chosen by their controller and must pass an Intelligence check or gain Insanity. The effects last for this battle.'
  },
  {
    name: 'Flesh-makers Theatre',
    income: 15,
    flavor:
      'With enough Unborn customers, a Doc can afford a proper laboratory and a few experiments on the side.',
    boon: 'If the gang has fewer than three Forge Patchers, forgo this income to recruit one for 25 credits less.',
    timing: 'Adrenal Cocktails',
    text: 'At the start of their activation, any fighter may gain 1″ of Movement for that activation. If still Active at the end, they become Suppressed.'
  },
  {
    name: 'Fight Arena',
    income: 15,
    flavor:
      'The crowd comes for wagers, booze and fried starch. Catch the wrong eye and you’re on the bill.',
    boon: 'Hire Hive Scum for 20 credits less in the pre-battle sequence.',
    timing: 'Discarded Weapons',
    text: 'Every fighter has an additional fighting knife.'
  },
  {
    name: 'Amneo-vats',
    income: 15,
    flavor:
      'A Goliath will die defending a vat of slop. Given time, the next generation will climb out of it.',
    boon: 'Collect 10 extra credits.',
    timing: 'Regrowth Treatments',
    text: 'Once per gang, reverse the digits of a friendly fighter’s D66 Lasting Injury roll. A 62 could become a 26.'
  },
  {
    name: 'Feasting Hall',
    income: 20,
    flavor: 'Six tankards in, a happy Goliath can be more frightening than an angry one.',
    boon: 'When a Leader or Champion is deleted from the roster, a random friendly fighter gains 2 XP.',
    timing: 'Feast of the Fallen',
    text: 'All fighters gain +1 Cool.'
  },
  {
    name: 'Badzone Smelter',
    income: 20,
    flavor:
      'Away from the hive lights, the hottest, foulest smelters still have a crew that calls them home.',
    boon: 'One extra fighter can perform Work Territory after the cycle.',
    timing: 'Toxic Air',
    text: 'Reduce Movement by 1″ unless the fighter has a respirator or hazard suit.'
  }
];

export const jobs: JournalEntry[] = [
  {
    name: 'Pit Fight',
    text: 'Randomly select a deployed friendly fighter. At post-battle Wrap Up, they must have used no weapon lacking the Melee trait.'
  },
  {
    name: 'Personal Vendetta',
    text: 'Choose a friendly Leader or Champion and a deployed enemy Leader or Champion. If no eligible fighter deployed, choose any fighter instead. The friendly fighter must take the target Out of Action by battle’s end.'
  },
  {
    name: 'Wreck the Place!',
    timing: 'Vandalise · Single',
    text: 'An Active fighter in the enemy deployment zone may roll D6 + Strength. Use the area within 6″ of the centre if there is no enemy zone. Each total of 6 or more succeeds. Succeed at least twice by the end of the battle.'
  },
  {
    name: 'Maximum Force',
    text: 'Take three or more enemies Out of Action with Fight actions by the end of the battle.'
  },
  {
    name: 'Hold the Forge!',
    text: 'Pick a terrain feature at least 12″ from your deployment zone, or any feature if you have no zone. Finish the battle with no enemies within 3″ of it.'
  },
  {
    name: 'Prove Your Worth!',
    timing: 'Check for Victory · End phase of any round',
    text: 'A friendly fighter Engaged by two fighters at once this round must still be on the battlefield and not Seriously Injured.'
  }
];

// Keep the guide and the equipped weapon grid on the same journal transcription.
export const toolProfiles = [
  {
    name: 'Ignition cannon',
    image: 'Ignition cannon',
    short: '5″',
    long: '10″',
    strength: '6',
    ap: '−2',
    lethality: '2',
    text: 'Ammo (6+), Blaze (5+), Damage (2)',
    flavor: 'A blast strong enough to light a furnace can blow the doors off a barricade.'
  },
  {
    name: 'Crucible hooks',
    image: 'Crucible hooks',
    short: 'E',
    long: '–',
    strength: '+1',
    ap: '−2',
    lethality: '2',
    text: 'Melee, Paired (2)',
    flavor: 'A fist-mounted hook leaves the other hand free to work.'
  },
  {
    name: 'Forge axe',
    image: 'Forge axe',
    short: 'E',
    long: '–',
    strength: '+1',
    ap: '−1',
    lethality: '2',
    text: 'Heavy, Melee, Parry, Unwieldy',
    flavor: 'A worn axe earns respect, especially in the hands of its first owner.'
  },
  {
    name: 'Forge hammer',
    short: 'E',
    long: '–',
    strength: '+1',
    ap: '–',
    lethality: '3',
    text: 'Heavy, Knockback (5+), Melee, Unwieldy'
  },
  {
    name: 'Servo-arm',
    short: 'E',
    long: '–',
    strength: '+3',
    ap: '–',
    lethality: '2',
    text: 'Concussive (5+), Melee, Unwieldy'
  }
];

export const tools: JournalEntry[] = toolProfiles.map((tool) => ({
  ...tool,
  profile: `${tool.short} / ${tool.long} · S ${tool.strength} · AP ${tool.ap} · L ${tool.lethality}`
}));

export const personal: JournalEntry[] = [
  {
    name: 'Chem slugger',
    image: 'Chem slugger',
    timing: 'Chem Slug · Single',
    text: 'An Active wielder targets a friendly fighter within 2″. The target may take an extra action next activation. At the end of that activation roll a D6. On 1–3 they suffer an automatic wounding hit at Lethality 1 with no saves. On 4+ there is no further effect.'
  },
  {
    name: 'Medi Skull',
    text: 'Deploy a separate T3, Sv 6+ model within 1″ of its owner. Reposition it within 1″ after the owner moves. It can be targeted like a fighter in melee or at range. A wound removes it for this battle only. While present it lets the owner use Treat Ally or Heal Ally for free once per activation, even when Injured or Damaged.'
  },
  {
    name: 'Servo-medicae',
    image: 'Servo-medicae',
    timing: 'Auto-medicate · Free',
    text: 'An Active wielder selects themself or a friendly Active or Suppressed fighter within 3″. On a successful Intelligence check by the wielder, restore 1 Wound the target lost earlier this battle.'
  }
];

export const enhancement: JournalEntry[] = [
  { name: 'Lethality', text: 'If the weapon lacks Unwieldy, add it and increase Lethality by 1.' },
  {
    name: 'Strength',
    text: 'If the weapon has neither Heavy nor Paired, add Heavy and increase Strength by 1.'
  },
  {
    name: 'Concussive',
    text: 'Add Concussive (6+), or lower the existing target number by 1 to a minimum of 4+.'
  },
  { name: 'Armour penetration', text: 'Improve AP by 1 to a limit of −2.' },
  {
    name: 'Knockback',
    text: 'Give a Heavy weapon without Knockback the Knockback (6+) trait. For existing Knockback, lower its target number by 1 to a minimum of 4+.'
  }
];

export const forgeWeapons: JournalEntry[] = [
  {
    name: 'Heavy stubber',
    image: 'Heavy stubber',
    text: 'It takes a lot of muscle to fire a belt-fed heavy stubber from the hip. In House Goliath, it’s practically a job requirement.'
  },
  {
    name: 'Flamer',
    image: 'Flamer',
    text: 'Steel is easier to work while hot. A forge worker’s flamer keeps it that way.'
  },
  {
    name: '“Krumper” rivet cannon',
    image: 'Rivet cannon',
    text: 'Made to fasten steel plates together, the Krumper can pin a fighter to the wall of a dome.'
  },
  {
    name: 'Serrated axe',
    image: 'Serrated axe',
    text: 'The teeth bite into armour with the same ease as a sheet of scrap.'
  }
];

export const gangs: JournalEntry[] = [
  {
    name: 'Irontree Reavers',
    image: 'Irontree Reavers',
    timing: 'Scourge of the Spider Points',
    text: 'The Reavers hunt House Orlock ore convoys from battle-rigs in the Spider Points. Chalk-white signs across deep red plates mark the roads they hold.'
  },
  {
    name: 'Knuckle Boys',
    image: 'Knuckle Boys',
    timing: 'Kings of Trazior',
    text: 'In Hive Trazior, the Knuckle Boys turned Zone Gamma into a fighting pit. They abduct worthy opponents for the crowd. Blood-red signs on blackened steel mark their turf.'
  },
  {
    name: 'Shiv’s Crushers',
    image: 'Shiv’s Crushers',
    timing: 'Reborn dedication',
    text: 'Nearly half of Rogue Doc Shiv’s patients survive the transformation. The survivors wear their Doc’s orange, streaked with crimson for the blood they lost becoming Goliath.'
  }
];
