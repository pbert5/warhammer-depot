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
  'No units in this roster': 'This woster is empty. Did the units see a squirrel?',
  'No units found': 'No units found. Deploying the sniff squad!',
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
  'Add unit': 'Adopt unit',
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
  profile: 'pwofile'
};

const tails = [' uwu', ' ♡', ' *wags tail*', ' :3', ' awruff!', ' (˶ᵔ ᵕ ᵔ˶)'];
const protectedText =
  /https?:|www\.|\S+@\S+|\b(?:\d*D\d+|AP|WS|BS|OC|CP|VP|pts?)\b|\d[+″%]|\b(?:cannot|can’t|permanent(?:ly)?|irreversible|delete|remove|undo|error|failed|warning)\b/i;

export function puppyText(input: string): string {
  const value = input.trim();
  if (!/[a-z]/i.test(value)) return input;
  if (Object.hasOwn(lines, value)) return input.replace(value, lines[value]);
  if (
    /\b(?:equipped|attacks?|wargear|weapons?|hit rolls?|wound rolls?|friendly units?|enemy|phase|models? in this unit|within range|saving throw|objective markers?)\b/i.test(
      value
    )
  )
    return input;
  if (protectedText.test(value) || /^(?:[A-Z\d/ +.-]+|[\w.-]+\.(?:json|csv|zip|yaml))$/.test(value))
    return input;

  // Match complete words, never halves of identifiers or fragments around numbers.
  const prose = /\s/.test(value);
  const changed = value.replace(/\b[A-Za-z]+\b/g, (word) => {
    const lower = word.toLowerCase();
    const replacement = Object.hasOwn(words, lower)
      ? words[lower]
      : prose && /^[a-z]{4,}$/.test(word)
        ? word
            .replace(/[rl]/g, 'w')
            .replace(/n([aeiou])/g, 'ny$1')
            .replace(/ing$/, 'in’')
        : word;
    return word[0] === lower[0] ? replacement : replacement[0].toUpperCase() + replacement.slice(1);
  });
  const tail = prose && /[.!?…]$/.test(value) ? tails[value.length % tails.length] : '';
  return input.replace(value, () => changed + tail);
}

// Preserve React's text nodes and the latest source, including updates in open sheets.
// Never change form values, option identities, game statistics or accessible-only labels.
const leaveAlone = [
  '[data-puppy-original]',
  '.ability-rich-text',
  '.ShowFluff',
  '.unit-sheet',
  '[data-testid^="datasheet-"]',
  '[data-testid^="unit-"]',
  '[data-testid^="weapon-"]',
  '[data-testid^="rules-"]',
  '[data-testid^="stratagem"]',
  '[data-testid^="ability"]',
  '[data-testid^="fighter-"]',
  '[data-testid^="guide-"]',
  '[data-testid^="reference-"]',
  '[data-testid^="roster-unit"]',
  '[data-testid^="collection-unit"]',
  '[aria-live]',
  '[role="alertdialog"]',
  '[role="tooltip"]',
  'table',
  'h1',
  'h3',
  '.theme-options',
  '[data-testid="current-profile"]',
  '[aria-label$=" profiles"]',
  '.truncate',
  '.type-stat',
  '.stat-cell',
  '[contenteditable]',
  '[role="alert"]',
  '[aria-hidden="true"]',
  '.sr-only',
  'input',
  'textarea',
  'select',
  'option',
  'code',
  'pre',
  'kbd',
  'script',
  'style',
  'svg'
].join(',');

export function decoratePuppyText(container: HTMLElement) {
  const originals = new WeakMap<Text, { source: string; shown: string }>();
  function visit(node: Text, restore: boolean) {
    const prior = originals.get(node);
    const current = node.data;
    if (restore || node.parentElement?.closest(leaveAlone)) {
      if (prior && prior.shown === current) node.data = prior.source;
      originals.delete(node);
      return;
    }
    if (prior?.shown === current) return;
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
