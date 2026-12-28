import { glossary, type RuleTermId } from './roster-rules-text';

// Prefer the full expression (e.g. “automatic wound” before “wound”).
// The visible spelling, case, punctuation and spaces always come from the source.
const aliases: Partial<Record<RuleTermId, string[]>> = {
  'battle-shock': ['battle shocked', 'battleshock', 'battleshocked', 'battle shock'],
  'command-points': ['command point', 'CP', 'CPs'],
  'command-phase': ['command'], 'movement-phase': ['movement'], 'shooting-phase': ['shooting', 'shoot'],
  'fight-phase': ['fight', 'fighting'], 'charge-phase': ['charge phase'],
  'objective-control': ['OC'], 'mission-action': ['actions', 'action', 'mission actions'],
  'half-strength': ['half strength'], 'battle-round': ['battle rounds'],
  'armour-penetration': ['AP', 'armor penetration'], 'armour-save': ['Sv', 'armour saves', 'armor save', 'armor saves'],
  'invulnerable-save': ['InSv', 'invulnerable saves'], 'leadership': ['Ld', 'leadership test', 'leadership roll'],
  'ballistic-skill': ['BS'], 'weapon-skill': ['WS'],
  'benefit-of-cover': ['cover'], 'visibility': ['visible', 'line of sight'],
  'normal-move': ['normal moves'], 'remain-stationary': ['remained stationary', 'remaining stationary'],
  'fall-back': ['falling back', 'fell back', 'fall back move'], advance: ['advanced', 'advancing', 'advance move'],
  charge: ['charged', 'charging', 'charge move', 'charges'], 'charge-roll': ['charge rolls'],
  'pile-in': ['pile ins', 'piling in'], consolidate: ['consolidation', 'consolidating', 'consolidates'],
  're-roll': ['reroll', 'rerolls', 're rolls', 're rolling', 're rolled'],
  'hazard-roll': ['hazard dice', 'hazard die', 'hazard rolls'], 'mortal-wound': ['mortal wounds'],
  'critical-hit': ['critical hits'], 'critical-wound': ['critical wounds'],
  'automatic-hit': ['automatic hits'], 'automatic-wound': ['automatic wounds'],
  'hit-roll': ['hit rolls', 'hit dice'], 'wound-roll': ['wound rolls'],
  'allocation-order': ['allocation order', 'allocation group', 'allocation groups'],
  'ingress-move': ['ingress', 'ingress moves'], 'snap-shots': ['snap shot'],
  counteroffensive: ['counteroffensive'], casualty: ['casualties'],
  dice: ['die'], wounds: ['wound'], save: ['saves', 'save rolls', 'saving throw', 'saving throws'],
  weapon: ['weapon', 'weapon profiles', 'weapons'], attacks: ['attack'], target: ['targets'],
  stratagem: ['stratagems'], objective: ['objectives', 'objective marker', 'objective markers'],
  'riled-up': ['rile up'], 'once-per-battle': ['once per battle'],
  leader: ['leaders'], monster: ['monsters'], vehicle: ['vehicles'], transport: ['transports'],
  reserves: ['reserve', 'reserves'], embark: ['embarked', 'embarking'], disembark: ['disembarking', 'disembarked'],
  'attached-unit': ['attached units'], beast: ['beasts'], character: ['characters'], fly: ['flying', 'take to the skies'],
  'bodyguard': ['bodyguards'], 'walker': ['walkers'], 'swarm': ['swarms'], 'scouts': ['scout move', 'scout moves']
};

const normalize = (value: string) => value.toLowerCase().replace(/[’‘]/g, "'")
  .replace(/[\s‐‑‒–—-]+/g, ' ').trim();
const names = new Map<string, RuleTermId>();
for (const id of Object.keys(glossary) as RuleTermId[]) {
  const title = glossary[id].title.replace(/\s*\(.*$/, '');
  for (const name of [title, ...aliases[id] ?? []]) names.set(normalize(name), id);
}
const pattern = [...names.keys()].sort((a, b) => b.length - a.length)
  .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll("'", "['’‘]").replaceAll(' ', '[\\s‐‑‒–—-]+'))
  .join('|');
const terms = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${pattern}|\\d*D[36](?:\\+\\d+)?|T\\d+|W\\d+)(?![\\p{L}\\p{N}_])`, 'giu');

export function* ruleMatches(text: string) {
  for (const match of text.matchAll(terms)) {
    const label = match[0];
    const id = names.get(normalize(label)) ?? (/^T\d+$/i.test(label) ? 'toughness'
      : /^W\d+$/i.test(label) ? 'wounds' : /^\d*D[36]/i.test(label) ? 'dice' : undefined);
    if (id) yield { id, label, index: match.index };
  }
}
