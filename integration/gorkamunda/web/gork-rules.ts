import { paints, philosophies } from './gork';

/** In-app explanations for the N26 Gorkamunda terms used by fighter cards. */
export const gorkRuleText: Record<string, string> = {
  'Da Jump':
    'Double psychic action. On a pass, move the Weirdboy at least 6″ from enemies left behind. Move every fighter who started within 3″, friend or foe, to within 3″ of him. If anyone cannot be placed legally or the test fails, nobody moves. Either way, end their Engagements and Suppress everyone affected, including the Weirdboy. Seriously Injured fighters stay Seriously Injured.',
  Warpath:
    'Warpath is a Double psychic action. On a pass, friendly Fighters within 3 inches gain +1 Attack when charging until round end. On a failure, those Fighters are limited to 1 Attack for the round.',
  'Da Krunch':
    'Da Krunch is a Double psychic action. On a pass, choose a visible enemy Fighter within 12 inches. It suffers a Strength 4, Damage 1, Lethality 1 hit with no save. On a failure, the Weirdboy suffers that hit instead.',
  'Grot Orders':
    'Only a Runtherd may include Slave Grots in Group Activation. The Runtherd can do this for free when selecting only friendly Ready Slave Grots.',
  'Keep Da Grots in Line':
    "Slave Grots within 3″ may use the Runtherd's Cool for Cool checks while the handler remains on the battlefield and is not Seriously Injured.",
  'Know Yer Place':
    'A Slave Grot trying to activate an Ork goes Out of Action. Slave Grots never promote.',
  'Small Target': 'Use the long-range cover bonus for this small fighter when it is in cover.',
  Squig:
    'Squigs are pets with a 3″ leash. Ork owners must be Bossnobs or Nobs. In the GRC, use a Head Honcho, Kommittee member or Squigherder.',
  'Pet Squig':
    'Comes with Bite and cannot buy gear. Replace a deleted Pet Squig at no cost during Update Roster.',
  'Loyal Attack Squig':
    'Comes with Ferocious Jaws and cannot buy gear. Once per round it can spend its activation to counter-charge an enemy engaging its owner.',
  'Leash 3"':
    'The pet must remain within 3 inches of its permitted handler for the handler relationship to apply.',
  'Counter-Charge':
    'Once per round, when a Charge or Engage action engages the owner, an Active Loyal Attack Squig that has not activated can spend its activation to Charge the attacker. Interrupt after movement and before attacks.',
  Ork: 'The ORK keyword identifies an Ork fighter for mob composition, abilities and restrictions.',
  'Rebel Grot': 'The REBEL GROT keyword identifies a Gretchin Revolutionary Committee fighter.',
  Bossnob: "A Bossnob is the Ork mob leader role and counts toward the mob's leader composition.",
  Nob: 'A Nob is an Ork mob champion role and counts toward the Nob-equivalent limit.',
  Weirdboy: 'A Weirdboy is a Wyrd Nob with access to Da Jump, Warpath and Da Krunch.',
  Bigmek: 'A Bigmek is a Nob who may buy a Kustom Forcefield.',
  Boy: 'A Boy is an Ork fighter who may choose a free Boy specialisation at recruitment.',
  Yoof: 'At 13 Skars, a Yoof promotes to Boy and chooses a Boy specialisation.',
  Runtherd: 'A Runtherd leads Slave Grot group activations and shares Cool with nearby Grots.',
  'Slave Grot':
    'Slave Grots may only be included in a group activation by a Runtherd, never promote and cannot activate Orks safely.',
  'Head Honcho':
    'Take exactly one leader. Choose a Scrapper, Runtwhisperer or Unsquishable. If the leader is lost, the eligible Kommittee member with the most Skars succeeds them.',
  Kommittee:
    'Take up to two ordinary members from Stabby Git, Sneaky Git and Noizy Git. A single Banna Wava has a separate slot.',
  Scrapper:
    'The Scrapper is a Head Honcho with Two-Weapon Fighter and Inspiring. Choose one additional primary skill at recruitment.',
  Runtwhisperer:
    'This Head Honcho starts with Mentor and Inspiring and chooses one additional primary skill at recruitment.',
  Unsquishable:
    'This Head Honcho starts with Unstoppable and Inspiring and chooses one additional primary skill at recruitment.',
  'Stabby Git':
    'This Kommittee champion starts with Rain of Blows and Inspiring. It takes one of the two ordinary Kommittee slots.',
  'Sneaky Git':
    'This Kommittee champion starts with Infiltrate and Inspiring. It takes one of the two ordinary Kommittee slots.',
  'Banna Wava':
    'A Banna Wava grants the listed aura to nearby Engaged Aktivists and Recruits. Multiple banners do not stack.',
  'Rally Round Da Banna!':
    'Engaged Aktivists and Recruits within 3 inches gain +1 Attack. Multiple banners do not stack.',
  'Noizy Git':
    'A Noizy Git can use Revolushon!, Leg It, Ya Gitz! and Up to 11 with the listed action and Willpower limits.',
  'Revolushon!':
    'Double. Pass Willpower to control a Ready enemy Slave Grot or Rebel Grot within 9″ for one activation, even out of sight. Exclude Killa Kans, Swarms, pets and vehicles. It acts as friendly, then returns to its owner with its Ready marker and any Skars earned.',
  'Leg It, Ya Gitz!':
    'Single. Pass Willpower (−1 for the second Kommand this activation). Move a friendly Slave or Rebel Grot within 9″ up to its Initiative in inches, even out of sight. It may disengage but must finish 1″ from enemies. Once per recipient per round. Exclude Webbed or Seriously Injured fighters, Kans, Swarms, pets and vehicles.',
  'Up to 11':
    'Single. Choose any visible enemy fighter within 9″, even Engaged or Seriously Injured. Pass Willpower (−1 on the second Kommand this activation) to Suppress it if its status allows. It keeps its Ready marker.',
  Aktivist: 'At recruitment an Aktivist may choose one free Aktivist specialisation.',
  Squigherder: 'A Squigherder may own a Pet Squig or Loyal Attack Squig.',
  'Squig Handler': 'A Squigherder may own Pet Squigs or Loyal Attack Squigs.',
  Recruit: 'At 13 Skars, a Recruit promotes to Aktivist and chooses an Aktivist specialisation.',
  'Killa Kan':
    'A Killa Kan is a Brute. It may replace its Big Shoota and does not benefit from mob philosophy.',
  'Built-in weapons':
    'A Killa Kan includes a Big Shoota and either a Powerklaw or Killsaw. Swap the Big Shoota for a Burna (+20 Teef) or Rokkit Launcha (+25 Teef). Built-in weapons cannot transfer.',
  'No Scarper!': 'This fighter cannot use the Scarper! rule.',
  'Snotling Swarm':
    'A Snotling Swarm is one model, never promotes and does not receive mob philosophy or Banna Wava aura benefits.',
  Swarm:
    'Count the swarm as one model on the restricted side of the composition limit. It never promotes or gains Scarper!, Never Outnumbered!, philosophy or banner benefits.',
  Specialist:
    'A Specialist may choose a specialisation from the options listed for its fighter profile.',
  Brute:
    'Killa Kans cannot ride as passengers, collect scrap or promote. Their built-in weapons cannot transfer to another fighter.',
  'Scarper!':
    'Before other End phase effects, Rebel Grots may move up to 3″ once per round. They can leave Engagement freely but must finish at least 1″ from enemies and cannot enter Engagement. Exclude Suppressed, Seriously Injured and Webbed fighters, Killa Kans and Snotling Swarms.',
  'Never Outnumbered!':
    'When the starting crew is capped, add up to two unselected Aktivists or Recruits before forming reinforcements, taking one of each if both types are available and you add two. Do not count them again for reinforcements.',
  Warpaint:
    'Once per battle, declare ’Ere We Go! at round start. Only Orks gain the chosen colour’s effect for that round. ' +
    Object.entries(paints)
      .map(([colour, effect]) => colour + ' · ' + effect)
      .join(' '),
  ...philosophies
};

export function gorkExplanation(name: string) {
  return Object.hasOwn(gorkRuleText, name) ? gorkRuleText[name] : undefined;
}
