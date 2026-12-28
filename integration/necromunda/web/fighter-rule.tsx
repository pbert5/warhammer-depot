import { ContextButton } from './context';
import { fighterRules, goliathFighters } from './goliath-fighters';
import type { Edition } from './presets';
import { RuleText } from './rule-text';
import { modernSkillNotes } from './skill-notes';

const hunters = 'https://www.necroraw.com.ru/docs/n17-n23/gangs/gang-additions/hired-guns/bounty-hunters/';
const catallus = hunters + 'law-abiding-bounty-hunters#arbelesta-raen-catallus';

// The Book of Peril, Shadows of Catallus, and Gangs of the Underhive p. 63.
const classic: Record<string, string> = {
  'Unique Partnership': 'Hire Arbelesta Raen Catallus and Aramista Dae Catallus together to field two Bounty Hunters despite the usual limit of one.',
  Slotted: 'When an enemy Fight action hits and wounds Aramista, Arbelesta may immediately Shoot that enemy once if she is not Prone and the attacker is in her vision arc and line of sight. She needs no Ready marker and keeps any she has.',
  'Bounty Hunter': 'Add the hunter after choosing the crew, even over the scenario limit. For a dead enemy removed from the roster, earn half their value rounded up to 5 credits. After a capture, a 3+ earns D6 × 10 credits. With neither bounty rule used, the hunter stays free for the next battle. With one used they stay on 4+, with both they leave. An unused free hire leaves. Out of Action counts as Out Cold.'
};

// N26 Core Rulebook, Model Types → Pet. Distances come from the individual
// gang-list profiles. Never infer a pet’s leash from another fighter.
const leash: Record<string, number> = {
  Sumpkroc: 3,
  'Arthromite Spinewyrm': 6,
  'Unbound Helamite': 3,
  'Ashwing Helamite': 9,
  'Chaos Familiar': 3,
  'Psychic Familiar': 3,
  'Sheen Bird': 6,
  'Cephalopod Spektor': 3,
  'Psychoteric Wyrm': 12,
  'Phyrr Cat': 9,
  Phelynx: 3,
  'Cyber-Mastiff': 3,
  Cyberachnid: 3,
  'Techmite Exovator': 3,
  'Techmite Oculi': 12,
  'Hardcase Cyber-Mastiff': 3,
  'Caryatid Prime': 3,
  'Malstrain Tyramite': 6
};

const spawnInjury = 'When taken Out of Action, skip the Lasting Injury roll. The Spawn is always Out Cold.';
const spawnMovement = 'Roll 3+D3″ for the Spawn’s Movement each time it activates.';

// These names come from the N26 guide profiles. Each caller supplies the
// corresponding gang-list URL so the popup cites the selected fighter.
const modern: Record<string, string> = {
  'Call the Storm': 'While Active and equipped with a Stormcaller staff, use Dust Storm (Single) to set Visibility to 24″ or change existing Visibility by 6″ in either direction, minimum 6″. It lasts for the battle unless changed again.',
  'Hard to Kill': 'Roll twice for Lasting Injury and choose which result to apply.',
  'Small Target': 'Ranged attacks against the Spinewyrm suffer −1 to hit.',
  Burrowing: 'Move beneath impassable terrain if you can clear it in this move. You cannot finish beneath it.',
  'Spare Mount': 'When a Dustback rider would be Suppressed within 1″ of their Active Unbound Helamite, pass an Agility test to Suppress the Helamite instead.',
  'Ashwing Lure': 'An Active owner can Deploy Lure (Single) in base contact. It replaces the owner for their Ashwings for the battle. Activate the lure to Group Activate them together. Any fighter within 1″ can Interact to move up to their Movement and place the lure in base contact again.',
  Witch: 'The Cult Witch can choose a Chaos Helot Wyrd Power as a Primary skill.',
  'Omen of Fortune': 'While this Familiar is within its 3″ leash, its owner gains a 4+ Invulnerable save.',
  'Psychic Manifestation': 'Once each round, a Wyrd owner can re-roll one failed Willpower check to manifest a Wyrd Power.',
  'Warped Monstrosity': 'At recruitment, roll a separate D6 for WS, S, T, W, I, A and Sv. Use the corresponding value in that order. On 1 use 5+, 3, 4, 1, 2, 1, 6+. On 2–5 use 4+, 4, 5, 2, 3, 2, 5+. On 6 use 3+, 5, 6, 3, 4, 3, 4+.',
  'Random Movement': spawnMovement,
  'Erratic Movement': spawnMovement,
  'Blessed by the Lord of Skin and Sinew': spawnInjury,
  'Out of Control': 'If the Spawn fought, nominate up to three fighters who did not go Out of Action at Wrap-up. Roll a D6 for each. Any 4+ restrains the Spawn, otherwise it goes into Recovery. Each fighter rolling a 1 suffers an immediate Lasting Injury.',
  'Rage-Filled Minds': 'Gain 1 extra XP for taking an enemy fighter Out of Action during an activation in which you Charged.',
  'Servant of the Cult': 'At 13 XP or more the Initiate may remain a Prospect and roll an Advancement. If promoted, stash their ranged weapons. They can then use only Melee weapons.',
  Juggernaut: modernSkillNotes.Juggernaut,
  'Adept of the Cult': 'The Adept can choose Genestealer Cult Wyrd Powers as a Primary skill set.',
  'Early Generation Hybrid': 'The Alpha starts with Extra Arm, including the free clawed arm and a four-weapon allowance.',
  'Extra Arm': 'Carry up to four weapons plus the free clawed arm. Braced Shot costs a Single action, but you cannot also Move or Shoot in that activation.',
  'Mixed Generations': 'This fighter starts as a later-generation hybrid. At recruitment, spend 20 credits to become early generation and gain Extra Arm.',
  Pious: 'Count this fighter toward the Pious total. On the Path of the Pious, Fanatics cannot outnumber Pious fighters. A Pious leader is required and the gang adds one extra Prospect at the end of Choose Crews.',
  Fanatic: 'Count this fighter toward the Fanatic total. On the Path of the Fanatic, Pious fighters cannot outnumber Fanatics. A Fanatic leader is required and the gang may re-roll a natural 11 or 12 on a Bottle check.',
  Loner: 'Use a Loner’s Leadership for a Bottle check only if every friendly model on the battlefield is a Beast or a Loner.',
  Frenzied: modernSkillNotes.Berserker,
  'Master of Whispers': 'At recruitment, pay 35 credits to gain the Wyrd subtype and choose one Psychoteric Whispers power.',
  'From the Shadows': 'Hold this fighter in reserve. At the start of a round after the first, deploy them out of enemy sight and more than 9″ from every enemy fighter.',
  'Whispers in the Dark': 'Choose one Psychoteric Whispers Wyrd Power when adding this fighter to the gang.',
  'Sensor Array': 'While the Spektor is within leash range, its owner rolls one extra die for Intelligence checks and discards one die of their choice.',
  'Psychoteric Node': 'An owner manifesting a Psychoteric Power can measure range and line of sight from an Active Wyrm within leash range.',
  'Poison Blood': 'When attacking with a Toxin weapon, re-roll natural 1s to wound.',
  'Tend Patient': 'The Chem Wytch can perform Medical Escort after a cycle for 20 credits less.',
  Regeneration: 'While Active, use Regenerate (Single) to move up to your Movement and roll a D6. On a natural 4+, recover one Wound lost this battle.',
  'Lands on Their Feet': 'Subtract 3″ from the distance fallen before consulting the Falling table.',
  'Chem-alchemy Adept': 'When recruiting the Chem Mother, add one Chem-alchemy Elixir at no cost.',
  'Rule of Iron': 'While this fighter is on the battlefield, the gang can re-roll Bottle checks.',
  Bodyguard: 'Transfer a ranged hit against a friendly Leader or Champion within 2″ to this Ogryn Minder.',
  'Loyal Protector': 'Enemies cannot perform Coup de Grâce on the owner while the Mastiff is within leash range.',
  'Fear Inducing': modernSkillNotes.Fearsome,
  'Sensor Suite': 'Treat the Visibility distance as 3″ greater for the Exo-Driller.',
  'Bi-arm': 'The Exovator may carry at most two weapons. Buy only Power Pack weapons from the gang list or Trading Post.',
  'Target Paint': 'When an Oculi is within 6″ of an enemy, treat the owner’s shot at that enemy as Short range when determining cover bonuses.',
  'Affiliation & Archetype': 'Choose an Affiliation and an Archetype permanently when founding the gang. Affiliation determines equipment access and bonuses. The Archetype sets skill access for the Leader and Hive Scum.',
  Archetype: 'Choose an Archetype when recruiting a Champion. It sets their skill access and may differ from the Leader’s. Equipment still follows the Leader’s Affiliation.',
  'Assault Specialist': 'Choose one specialisation for this Patrol Officer from Gunner, Brawler or Medic.',
  'Sanctioned Wyrd': 'At recruitment, choose Psyrender or Bonecrusher. Learn one Wyrd Power from the chosen set and treat it as a Primary set.',
  'Automated Repair Systems': 'When recovering from Seriously Injured, skip the Injury dice and automatically apply an Injured result.',
  'Mobile Bulwark': 'If this Automata obscures a friendly fighter enough to give them cover, improve that fighter’s Save by 1 more.',
  Tenacious: 'If taken Out of Action before activating this round, remain in play for one activation as if Active. Remove the Mastiff when that activation ends.',
  'Experienced Hunter': 'At recruitment, raise one equipped weapon or wargear item by one augmentation tier.',
  'Bonded to the Rig': 'Bonded equipment must remain equipped. If its owner is removed from the roster, delete it with them instead of returning it to the Stash.',
  'Fixed Loadouts': 'Choose from the fighter’s own weapon section. The Hunt Master can take up to two choices. Orrus takes one ranged and one close-combat option. Jakara, Malcadon and Yeld take exactly one choice each.',
  'Spyre Companion': 'The Caryatid also uses Reflex Enhancers. Gain an extra Ready marker in Ready Gang and spend one per activation, normally activating twice each round.',
  'Charmed Companion': 'While the Caryatid is within leash range, the owner can re-roll one failed save each round.',
  'Ambush Predator': 'While Active, Fade (Double) removes the Alpha from the battlefield. Redeploy using Infiltrate before Priority next round.',
  'Xenos Abomination': 'This fighter cannot perform any Post-cycle Actions.',
  'Shadow of the Malstrain': 'The Coalescence may select Malstrain Wyrd Powers as a Primary skill set.',
  'Venator Gang Legacy': 'Choose one origin per fighter. House profiles choose a Clan House, other profiles use their own Legacy. At recruitment, combine Legacy and Trading Post costs against the TP allowance of 5 for Leaders, 4 for Champions or 3 for Specialists.',
  Sniping: 'When performing an Aimed Shot, re-roll a natural 1 to hit.',
  Sneaking: 'For the cover bonus, treat incoming shots as being at Long range.',
  'Feral Warriors': 'While Injured, this Beastman has +1 Attack.'
};

export function ruleDescription(name: string, subject: string, edition: Edition) {
  if (edition === '2023')
    return Object.hasOwn(classic, name) ? classic[name] : undefined;
  if (name === 'Leash Range') {
    if (!Object.hasOwn(leash, subject)) return;
    return 'Deploy within ' + leash[subject] + '″ of the owner. If outside that distance when the owner activates, this pet becomes Panicked and must try to return within range on its activation.';
  }
  if (name === 'Precognition') {
    if (subject === 'Caryatid Prime') return 'The Caryatid has a 3+ Invulnerable save.';
    if (subject === 'Chaos Familiar' || subject === 'Psychic Familiar')
      return 'The Familiar itself has a 4+ Invulnerable save.';
    return;
  }
  if (name === 'Blessed by the Chaos Gods') {
    if (subject === 'Chaos Spawn') return spawnInjury;
    if (subject === 'Chaos Helot Cult Demagogue')
      return 'This cult may perform Chaos Rituals. Its Demagogue can Lead Ritual as a Post-cycle Action to seek a patron god’s favour.';
    return;
  }
  if (Object.hasOwn(modern, name)) return modern[name];
  if (goliathFighters.some((f) => f.name === subject && f.rules.includes(name)))
    return fighterRules[name];
  return;
}

export function FighterRule({
  name,
  subject = '',
  edition = '2023',
  source
}: {
  name: string;
  subject?: string;
  edition?: Edition;
  source?: string;
}) {
  const text = ruleDescription(name, subject, edition);
  const citation = edition === '2023' && text
    ? name === 'Bounty Hunter' ? hunters + '#bounty-hunters-special-rules' : catallus
    : source;
  return (
    <ContextButton
      className="inline-flex min-h-7 items-center gap-1 text-left font-semibold text-accent underline decoration-dotted underline-offset-2"
      info={{
        title: name,
        subject: [edition, subject].filter(Boolean).join(' · '),
        details: text ? (
          <RuleText text={text} edition={edition} exclude={name} />
        ) : (
          'No verified explanation is available for this fighter and edition. Check the fighter’s source or campaign notes.'
        ),
        source: citation
      }}
    >
      {name}
    </ContextButton>
  );
}
