import { translateLabels } from './puppy-aliases';

// Short labels have tight space budgets. Entire sentences can get much sillier.
const lines: Record<string, string> = {
  Home: 'Kennel',
  Bookmarks: 'Pawmarks',
  'No bookmarks yet': 'No pawmarks yet. I checked both pockets!',
  'Start a new game': 'Start a new game of fetch',
  'Add to roster': 'Adopt into woster',
  'Add to collection': 'Add to the toy box',
  'Create roster': 'Create a woster ♡',
  'Create collection': 'Create toy box',
  'Save roster': 'Save woster ♡',
  'New collection': 'New toy box',
  'No units in this roster': 'This woster is empty. Did teh packs see a squirrel?',
  'No units found': 'No packs found. Deploying the sniff squad!',
  'Show more': 'Show moar :3',
  'Show less': 'Show less',
  'Dark mode': 'Night walkies',
  Save: 'Save ♡',
  Rules: 'Wules',
  Armies: 'Awmies',
  Settings: 'Pup settings',
  'Current profile': 'Who’s a good girl?',
  'Search profiles': 'Sniff out a profile',
  'Create profile': 'Adopt a profile',
  'No profiles are available yet.': 'No pups in this kennel yet. Adopt a profile below!',
  Appearance: 'Grooming salon',
  'Shared defaults': 'Pack instincts',
  Configuration: 'Pup configuration',
  'Visual theme': 'Choose ur fursona',
  'Saves to this profile': 'Saved to ur collar tag ♡',
  'Save changes': 'Save my changes ♡',
  'Saved to your profile.': 'Bork! I buried ur settings in a safe place. Saved! ♡',
  'Copy selected': 'Fetch selected',
  'Color symbols': 'Colourful toe beans',
  'Show Fluff Text': 'Release the fluff',
  'Offline data': 'Offline stash',
  'Clear offline cache': 'Clear offline cache 🐾',
  'Nothing cached yet — visit a faction page and it is stored for offline use.':
    'Empty treat stash!! Visit a faction and I’ll bury it here for offline noms.',
  'Loading…': 'Sniffing…',
  'Loading profiles…': 'Following the pawprints…',
  'No results found.': 'I sniffed the whole internet. No matches. Can we try again? :3',
  'Try again': 'Try again, pup!',
  'New roster': 'New woster',
  'No rosters yet': 'No wosters yet. I checked under the couch.',
  'Add unit': 'Adopt pack',
  'Select all': 'Fetch all',
  'Clear filters': 'Shake off filters',
  'Reset filters': 'Shake off filters',
  'Choose a faction': 'Pick ur pack, puppy girl!',
  'Are you sure?': 'Are you sure, puppy girl? 🐾',
  'This cannot be undone.': 'This cannot be undone, puppy girl. Even with very good digging.',
  'This action cannot be undone.': 'No take-backsies, pup! This action cannot be undone.'
};

const words: Record<string, string> = {
  hello: 'henwo',
  welcome: 'wewcome',
  friend: 'fwend',
  friends: 'fwends',
  you: 'u',
  your: 'ur',
  yours: 'urs',
  yourself: 'urself',
  please: 'pwease',
  my: 'mai',
  the: 'teh',
  this: 'dis',
  that: 'dat',
  these: 'deez',
  those: 'dose',
  have: 'haz',
  has: 'haz',
  with: 'wif',
  for: 'fur',
  and: 'an’',
  to: 'tu',
  now: 'meow',
  very: 'vewy',
  really: 'weawwy',
  more: 'moar',
  small: 'smol',
  love: 'wuv',
  new: 'nyew',
  no: 'nu',
  yes: 'yis',
  ok: 'okie',
  good: 'gud',
  add: 'add',
  create: 'cweate',
  search: 'sniff',
  loading: 'sniffing',
  find: 'sniff out',
  models: 'modews',
  roster: 'woster',
  rosters: 'wosters',
  rules: 'wules',
  collection: 'cowwection',
  collections: 'cowwections',
  library: 'wibwawy',
  selected: 'sewected',
  select: 'sewect',
  choose: 'choose',
  save: 'save',
  saved: 'saved',
  remove: 'remove',
  delete: 'delete',
  cancel: 'cancel',
  profile: 'pwofile',
  warhammer: 'Warhammer',
  unit: 'pack',
  units: 'packs',
  squad: 'pack',
  squads: 'packs',
  boy: 'girl',
  boyz: 'girls',
  boys: 'girls',
  kill: 'bonk',
  killed: 'bonked',
  dead: 'eepy',
  destroyed: 'bonked out',
  battle: 'battwe',
  game: 'playtime',
  fight: 'scrap',
  fighting: 'scrappin’',
  weapon: 'weapawn',
  weapons: 'weapawns',
  ranged: 'wanged',
  melee: 'mewlee',
  equipped: 'kitted out',
  model: 'modew',
  equippedness: 'dwip',
  attacks: 'attaccs',
  attack: 'attacc',
  toughness: 'tuffness',
  strength: 'stwength',
  saving: 'savin’',
  saves: 'savesies',
  damage: 'owies',
  wound: 'woundie',
  movement: 'zoomies',
  move: 'zoom',
  moved: 'zoomed',
  moves: 'zooms',
  charge: 'chawge',
  advance: 'adwance',
  phase: 'pawse',
  turn: 'turnies',
  enemy: 'enyemy',
  friendly: 'fwendwy',
  army: 'awmy',
  armies: 'awmies',
  leader: 'packweader',
  infantry: 'infantwy',
  abilities: 'abiwities',
  rule: 'wule',
  detachment: 'detatchmewnt',
  dice: 'dicey',
  roll: 'woll',
  rolls: 'wolls',
  each: 'each',
  which: 'which',
  can: 'can',
  must: 'must',
  cannot: 'cannot',
  only: 'only',
  never: 'never',
  not: 'not',
  unless: 'unless',
  either: 'either',
  until: 'until',
  before: 'before',
  after: 'after',
  instead: 'instead',
  within: 'within',
  all: 'all',
  less: 'less',
  fewer: 'fewer',
  higher: 'higher',
  lower: 'lower',
  than: 'than',
  once: 'once',
  per: 'per',
  one: 'one',
  two: 'two',
  three: 'three',
  four: 'four',
  five: 'five',
  six: 'six',
  seven: 'seven',
  eight: 'eight',
  nine: 'nine',
  ten: 'ten',
  half: 'half',
  points: 'points',
  inches: 'inches',
  requirement: 'wequiwement',
  chosen: 'chosen',
  its: 'its',
  in: 'in',
  their: 'deir',
  they: 'dey',
  is: 'iz',
  are: 'aww',
  when: 'wen',
  then: 'den',
  there: 'dere',
  them: 'dem',
  from: 'fwom',
  other: 'othew',
  target: 'tawget',
  targets: 'tawgets',
  hit: 'boop',
  hits: 'boops',
  name: 'nyame',
  notes: 'nuwutes',
  note: 'nuwute',
  datasheet: 'pawfile',
  datasheets: 'pawfiles',
  factions: 'packs of pals',
  faction: 'faction',
  open: 'open',
  close: 'cwose',
  battleline: 'battwewine',
  vehicle: 'vwoomicle',
  vehicles: 'vwoomicles',
  transport: 'puppy bus',
  infiltration: 'sniffiltwation',
  infiltrator: 'sniffiltrator',
  scout: 'snout',
  orks: 'orkies',
  squigs: 'squiglets',
  stompy: 'steppy',
  troopers: 'twoopers',
  fluff: 'floof',
  ready: 'weady',
  continue: 'continue',
  back: 'backies',
  settings: 'pup settings',
  apply: 'appwy',
  reset: 'weset',
  edit: 'edit',
  options: 'pawptions',
  damageable: 'boopable',
  details: 'de-tails',
  information: 'infuwmation',
  weaponsmith: 'pewsmith'
};

const tails = [' uwu', ' ♡', ' *wags tail*', ' :3', ' awruff!', ' (˶ᵔ ᵕ ᵔ˶)'];
const protectedText =
  /https?:|www\.|\S+@\S+|\b(?:permanent(?:ly)?|irreversible|delete|cannot be undone|undo|error|failed|warning)\b|^[\w.-]+\.(?:json|csv|zip|yaml)$/i;

function puppyWord(word: string) {
  if (/^(?:Ld|Sv|Inv|OC|Dmg|Str|AP|WS|BS|CP|VP|T|W|M|S|A|D|mm|cm|pts?)$/i.test(word)) return word;
  const lower = word.toLowerCase();
  if (/^[A-Z]{1,3}$/.test(word) && !Object.hasOwn(words, lower)) return word;
  const replacement = Object.hasOwn(words, lower)
    ? words[lower]
    : lower
        .replace(/boys?\b|boyz\b/g, (value) => (value.length === 3 ? 'girl' : 'girls'))
        .replace(/[rl]/g, 'w')
        .replace(/n([aeiou])/g, 'ny$1')
        .replace(/ing$/, 'in’')
        .replace(/tion$/, 'shun')
        .replace(/ous$/, 'ousies');
  if (lower === replacement) return word;
  return word[0] === lower[0] ? replacement : replacement[0].toUpperCase() + replacement.slice(1);
}

export function puppyText(input: string): string {
  const value = input.trim();
  if (!/[a-z]/i.test(value)) return input;
  if (Object.hasOwn(lines, value)) return input.replace(value, () => lines[value]);
  if (protectedText.test(value)) return input;
  const changed = translateLabels(value, puppyWord);
  const tail = /\s/.test(value) && /[.!?…]$/.test(value) ? tails[value.length % tails.length] : '';
  return input.replace(value, () => changed + tail);
}

// Keep form values, personal library titles, profile names and warnings literal.
// Rule prose, rich-text keywords and truncated catalogue names are fair game.
const leaveAlone = [
  '[data-puppy-original]',
  '[aria-live]',
  '[role="alertdialog"]',
  '[role="alert"]',
  '[data-testid^="collection-card"] h3',
  '[data-testid^="roster-card"] h3',
  '[data-testid="current-profile"]',
  '[aria-label$=" profiles"]',
  '.theme-options',
  '[contenteditable]',
  '.sr-only',
  'input',
  'textarea',
  'option:not([value])',
  'code',
  'pre',
  'kbd',
  'script',
  'style',
  'svg',
  '[aria-hidden="true"]'
].join(',');

export function decoratePuppyText(container: HTMLElement) {
  const originals = new WeakMap<Text, { source: string; shown: string }>();
  function visit(node: Text, restore: boolean) {
    const prior = originals.get(node);
    const current = node.data;
    if (prior?.shown === current && !restore) return;
    if (restore || node.parentElement?.closest(leaveAlone)) {
      if (prior && prior.shown === current) node.data = prior.source;
      originals.delete(node);
      return;
    }
    const shown = puppyText(current);
    if (shown === current) {
      originals.delete(node);
      return;
    }
    originals.set(node, { source: current, shown });
    node.data = shown;
  }

  function walk(root: Node, restore = false) {
    if (root instanceof Text) return visit(root, restore);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) visit(walker.currentNode as Text, restore);
  }

  walk(container);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'characterData') {
        if (container.contains(record.target)) walk(record.target);
      } else {
        for (const child of record.addedNodes) if (container.contains(child)) walk(child);
        for (const child of record.removedNodes) if (!container.contains(child)) walk(child, true);
      }
    }
  });
  observer.observe(container, { subtree: true, childList: true, characterData: true });
  return () => {
    observer.disconnect();
    walk(container, true);
  };
}
