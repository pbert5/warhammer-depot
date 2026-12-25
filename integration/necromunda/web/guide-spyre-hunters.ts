import type { GangGuide } from './gang-guide-data';

export default {
  slug: 'spyre-hunters',
  house: 'Spyrer Hunting Party',
  book: 'Gangs of the Outlands (2026), pp. 67–73',
  overview:
    'Spyrers are nobles hunting the underhive in self-evolving rigs. This is a tiny elite gang whose suits record kills, unlock augmentations and let each Spyrer activate twice each round. Every model is expensive and a rig that accumulates too many glitches can be permanently lost.',
  sources: [
    {
      title: 'NecroRAW N26 · Spyrer Hunting Party list',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/'
    },
    {
      title: 'Games Workshop · Gangs of the Outlands preview',
      url: 'https://www.warhammer-community.com/en-gb/articles/ek1kn9kh/sunday-preview-the-new-edition-of-necromunda-emerges-from-the-underhive/'
    }
  ],
  lists: [
    {
      name: 'Spyrer Hunting Party',
      description:
        'The gang must contain one Leader. It does not use normal gang composition and may recruit only models on this list, unless a rule explicitly says a model can join. A Caryatid is a pet option, while all other listed fighters are Spyrers.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/',
      limits: {
        'Spyre Hunt Master': '',
        'Jakara Spyre Hunter': '',
        'Malcadon Spyre Hunter': '',
        'Orrus Spyre Hunter': '',
        'Yeld Spyre Hunter': '',
        'Caryatid Prime': ''
      }
    }
  ],
  fighters: [
    {
      name: 'Spyre Hunt Master',
      role: 'Leader, Spyrer',
      cost: 190,
      xp: 61,
      stats: [6, 3, 3, 3, 3, 3, 4, 3, 8, 9, 8, 8],
      save: 5,
      primary: ['Combat', 'Savant', 'Shooting'],
      secondary: ['Agility'],
      skills: [],
      equipment: ['Sovereign hunting rig'],
      rules: ['Experienced Hunter', 'Bonded to the Rig', 'Fixed Loadouts'],
      freeSkill: true,
      guidance:
        'The only Leader option. The rig is included and cannot be unequipped. Choose up to two Hunt Master Weapons options. Experienced Hunter raises one carried weapon or wargear item by one augmentation tier at recruitment. Fixed Loadouts limits purchased weapons to that section.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#spyre-hunt-master-leader-spyrer'
    },
    {
      name: 'Jakara Spyre Hunter',
      role: 'Champion, Spyrer',
      cost: 185,
      xp: 37,
      stats: [6, 3, 4, 3, 3, 2, 4, 3, 7, 8, 7, 7],
      save: 5,
      primary: ['Agility', 'Combat'],
      secondary: ['Savant'],
      skills: [],
      equipment: ['Jakara hunting rig', 'Mirror shield'],
      rules: ['Bonded to the Rig', 'Fixed Loadouts'],
      freeSkill: true,
      guidance:
        'The rig and mirror shield are included and cannot be unequipped. Choose exactly one option from Jakara Weapons, then add other eligible Spyre Hunter wargear during a campaign.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#jakara-spyre-hunter-champion-spyrer'
    },
    {
      name: 'Malcadon Spyre Hunter',
      role: 'Champion, Spyrer',
      cost: 185,
      xp: 37,
      stats: [7, 3, 3, 3, 3, 2, 4, 2, 7, 8, 7, 7],
      save: 5,
      primary: ['Agility', 'Cunning'],
      secondary: ['Savant'],
      skills: [],
      equipment: ['Malcadon hunting rig', 'Drop rig', 'Grapnel launcher', 'Paired web incisors'],
      rules: ['Bonded to the Rig', 'Fixed Loadouts'],
      freeSkill: true,
      guidance:
        'The four listed rig items are included and bonded. Choose exactly one Malcadon Weapons option. The drop rig and grapnel launcher support vertical attacks and repositioning, while paired web incisors are the fixed close-combat armament.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#malcadon-spyre-hunter-champion-spyrer'
    },
    {
      name: 'Orrus Spyre Hunter',
      role: 'Champion, Spyrer',
      cost: 180,
      xp: 37,
      stats: [5, 3, 3, 3, 4, 2, 4, 2, 7, 8, 7, 7],
      save: 4,
      primary: ['Brawn', 'Combat'],
      secondary: ['Savant'],
      skills: [],
      equipment: ['Orrus hunting rig'],
      rules: ['Bonded to the Rig', 'Fixed Loadouts'],
      freeSkill: true,
      guidance:
        'The Orrus rig is included and bonded. Choose exactly one Orrus Ranged Weapons option and exactly one Orrus Close Combat option. Its Toughness and 4+ armour save make it the durable shock fighter.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#orrus-spyre-hunter-champion-spyrer'
    },
    {
      name: 'Yeld Spyre Hunter',
      role: 'Champion, Flying, Spyrer',
      cost: 180,
      xp: 37,
      stats: [7, 4, 3, 3, 3, 2, 5, 2, 7, 8, 7, 7],
      save: 5,
      primary: ['Agility', 'Shooting'],
      secondary: ['Savant'],
      skills: [],
      equipment: ['Yeld hunting rig', 'Yeld wings'],
      rules: ['Bonded to the Rig', 'Fixed Loadouts'],
      freeSkill: true,
      guidance:
        'The Yeld rig and wings are included and bonded. Choose exactly one Yeld Weapons option. The Flying subtype and high Initiative make this the mobile ranged hunter, but its 4+ Weapon Skill is less reliable in a prolonged melee.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#yeld-spyre-hunter-champion-flying-spyrer'
    },
    {
      name: 'Caryatid Prime',
      role: 'Beast, Flying, Pet',
      cost: 70,
      xp: 13,
      stats: [6, 5, 6, 2, 2, 1, 5, 1, 5, 7, 7, 7],
      save: 6,
      primary: ['Agility'],
      secondary: ['Cunning'],
      skills: [],
      equipment: ['Bite'],
      rules: ['Leash Range', 'Spyre Companion', 'Charmed Companion', 'Precognition'],
      freeSkill: false,
      guidance:
        'A Caryatid has a 3-inch Leash range, cannot buy extra wargear, and follows its chosen owner. While within leash range, the owner may re-roll one failed save each round. Precognition grants the Caryatid a 3+ invulnerable save. As a Spyre Companion it also follows Reflex Enhancers.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#caryatid-prime-beast-flying-pet'
    }
  ],
  topics: [
    {
      section: 'Gang rules',
      title: 'Spyrer composition and territory',
      text: 'Start with one Leader and the permanent Spyrer Base Camp instead of a Settlement. The Base Camp gives 15 credits, lets one Spyrer clear Recovery at the start of each Post-cycle Sequence, and can never be lost. Non-Spyrer Base Camp territories give 15 credits rather than their normal boons. Spyrers cannot recruit models outside this list unless a rule explicitly permits it.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#spyrer-hunting-party-gang-composition'
    },
    {
      section: 'Gang rules',
      title: 'The Spyrer subtype',
      text: 'Each Spyrer earns normal XP and adds one to Kill Count whenever they take an enemy Fighter Out of Action. Threat Assessment halves the number of Spyrers that can be selected as starting Crew or Reinforcements, rounding up. Master of the Hunt gives every Spyrer Juggernaut, immunity to Capture, immunity to chem side effects and addiction, and immunity to Nerve checks.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#new-subtype-spyrer'
    },
    {
      section: 'Gang rules',
      title: 'Reflex Enhancers',
      text: 'Each Spyrer gets one extra Ready marker during the Ready Gang step and removes only one marker each time they activate. They therefore normally activate twice each round. An effect that prevents or removes Ready markers affects only one marker.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#new-subtype-spyrer'
    },
    {
      section: 'Gang rules',
      title: 'Rig glitches and lasting injuries',
      text: 'When a Spyrer goes Out of Action, roll on the D66 Spyrer Hunting Rig Glitches table instead of the normal Lasting Injury table. Results include XP, Hatred, Fearsome, superficial damage, Recovery with a characteristic reduction, multiple glitches, or instant death. During Clean House, delete the Spyrer and all equipment if Glitch Count exceeds Toughness. Superficial Damage misses the rest of the battle without a lasting effect.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#spyrer-hunting-rig-glitches'
    },
    {
      section: 'Campaign',
      title: 'Suit Evolution',
      text: 'After a cycle, a Spyrer with at least 4 Kill Count may spend four Kill Count to clear all glitches or raise one carried weapon or wargear item by one Hunting Rig Augmentation tier. If the new tier would exceed a characteristic maximum, increase the tier again. Four or more remaining Kill Count allows another evolution for free.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#suit-evolution-spyrer-only'
    },
    {
      section: 'Campaign',
      title: 'Suit Maintenance, Terrorise and Train',
      text: 'Suit Maintenance costs 100 credits from the Stash to clear every glitch. Terrorise Territory is limited to five Spyrers and adds 10 credits per participating Spyrer. Train gives each participating Spyrer 2 XP. These replace the standard Post-cycle Actions for Spyrers.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#spyrer-post-cycle-actions'
    },
    {
      section: 'Campaign',
      title: 'Equipment redistribution',
      text: 'Spyrer weapons may be moved to the Stash and replaced during Redistribute Equipment. Any augmentation is lost when the item enters the Stash. Bonded rig equipment cannot be unequipped and is deleted with its owner instead of entering the Stash.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#income-equipment--recruitment'
    },
    {
      section: 'Armoury',
      title: 'Fixed loadouts',
      text: 'A Hunt Master chooses up to two Hunt Master Weapons options. Jakara, Malcadon and Yeld each choose exactly one option from their named weapon section. Orrus chooses exactly one ranged and one close-combat option. Additional wargear can be purchased only from the Spyre Hunter Equipment List and within the fighter’s named section restrictions.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#fighters'
    },
    {
      section: 'Armoury',
      title: 'Hunting rigs and augmentation',
      text: 'Sovereign, Jakara, Malcadon, Orrus and Yeld rigs are included in their fighter costs and remain bonded. Augmentations are progression upgrades to a carried weapon or wargear item, not a new loadout. Preserve each item’s current tier when it remains equipped.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#suit-evolution-spyrer-only'
    },
    {
      section: 'Armoury',
      title: 'Rig augmentation tiers',
      text: 'Jakara rig: T1 +1 Strength, T2 +1 Attack. Malcadon rig: T1 +1 Ballistic Skill or Weapon Skill, T2 +1 Save. Orrus rig starts with a 6+ invulnerable save, then T1 improves it to 5+ and T2 to 4+. Sovereign rig starts with a 6+ invulnerable save, then T1 improves it to 5+ and T2 gives +1 Strength. Yeld rig: T1 +1 Movement, T2 gives +1 to Save rolls against shooting while in cover.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Hunt Master and Jakara weapons',
      text: 'Malcadon slashing claw: T1 AP -3, T2 Lethality 2, T3 Strength S+1. Malcadon toxin whip: T1 Lethality 2, T2 Paired (3), T3 Toxin (2+). Mirror shield: T1 bearer gains a 6+ invulnerable save, T2 Long Range 12", T3 bearer gains a 5+ invulnerable save. Monomolecular sword: T1 Lethality 2, T2 AP -3, T3 Strength S+2. Naga blade: T1 adds Shock (6+), T2 AP -2, T3 Lethality 3. These weapons are the Hunt Master choices where permitted, while Jakara can select the sword, blade or shield under its fixed loadout.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Malcadon weapon augmentations',
      text: 'Paired Malcadon slashing claws are Melee, Paired (2): T1 AP -3, T2 Lethality 2, T3 Strength S+1. Paired Malcadon toxin whips are Melee, Toxin (3+), Paired (2): T1 Lethality 2, T2 Paired (3), T3 Toxin (2+). Paired web incisors are 4"/8", Strength 3, Rapid Fire (1), Web: T1 Long Range 10", T2 Strength 4, T3 Long Range 12".',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Orrus weapon augmentations',
      text: 'Paired bolt launchers are 8"/20", Strength 4, AP -1, Lethality 1, Rapid Fire (2): T1 Lethality 2, T2 AP -2, T3 Rapid Fire (3). Paired disintegration matrix is 3"/12", Strength 5, AP -2, Lethality 2, Rapid Fire (1), Ammo (5+), Unstable: T1 AP -3, T2 Ammo (4+), T3 Lethality 3. Paired volkite dischargers are 5"/10", Strength 5, AP –, Lethality 1, Blaze (4+), Rapid Fire (1): T1 Lethality 2, T2 AP -1, T3 Long Range 12".',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Orrus close-combat augmentations',
      text: 'Orrus power fists are Strength S+2, AP -1, Lethality 2, Breaching (5+), Melee, Paired (2): T1 adds Damage (2), T2 AP -2, T3 Lethality 3. Orrus power talons are Strength S+1, AP -2, Lethality 1, Breaching (6+), Melee, Paired (2): T1 Lethality 2, T2 Strength S+2, T3 Paired (3).',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Yeld weapon augmentations',
      text: 'Paired Yeld laser gauntlets are 10"/20", Strength 3, AP -1, Lethality 1, Rapid Fire (1): T1 AP -2, T2 Long Range 24", T3 Strength 4. Paired Yeld missile gauntlets are 15"/30", Strength 5, AP –, Lethality 1, Knockback (5+), Rapid Fire (1): T1 AP -1, T2 Strength 6, T3 Blast (3"). Yeld wings are Melee, Strength S+1, AP -1, Lethality 1: T1 Parry, T2 Lethality 2, T3 Knockback (6+).',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/equipment-list'
    },
    {
      section: 'Armoury',
      title: 'Weapon and wargear choices',
      text: 'Hunt Master Weapons cost 45 credits for a Malcadon slashing claw with web incisor, grapnel launcher and drop rig, 60 for the toxin whip package, 35 for a mirror shield, 50 for a monomolecular sword, 65 for a naga blade, 25 for a Yeld laser gauntlet or 60 for a Yeld missile gauntlet. Named weapon sections cost 35/50 for paired Malcadon claws/whips, 40/75/45 for paired Orrus bolt launchers/disintegration matrix/volkite dischargers, 65/45 for Orrus fists/talons and 35/65 for paired Yeld laser/missile gauntlets. Personal equipment includes Bio-booster 25, Grav chute 30, Photo-goggles 35, Photo-lumen 15 and Respirator 15 credits.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/equipment-list'
    },
    {
      section: 'Skills & tactics',
      title: 'Skill access',
      text: 'Hunt Master uses Combat, Savant and Shooting as Primary, with Agility Secondary. Jakara uses Agility and Combat Primary, Savant Secondary. Malcadon uses Agility and Cunning Primary, Savant Secondary. Orrus uses Brawn and Combat Primary, Savant Secondary. Yeld uses Agility and Shooting Primary, Savant Secondary. Caryatid uses Agility Primary and Cunning Secondary. Leaders and Champions select one skill from a Primary set when added.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#gang-special-rules'
    },
    {
      section: 'Lore',
      title: 'Imperial-house hunters',
      text: 'Spyrers are nobles of an Imperial House using advanced hunting rigs to test themselves in the underhive. Their equipment is a campaign system as much as protection: kills unlock suit functions, injuries become glitches and the party’s Base Camp follows its hunt.',
      url: 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/spyre-hunters/#new-subtype-spyrer'
    }
  ]
} satisfies GangGuide;
