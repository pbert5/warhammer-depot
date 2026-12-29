// Shared by both services and the browser. Keep wire values textual for lossless CSV.
export type Values = Record<string, string>;
export type Pack = { id: string; name: string; archived: boolean; values: Values };
export type Workbook = { version: 1; base: Values; packs: Pack[] };
export type Personal = { version: 1; packId: string; values: Values; favourites: string[] };
export type Scope = 'personal' | 'pack' | 'base';
export type SheetProps = {
  book: Workbook;
  personal: Personal;
  values: Values;
  scope: Scope;
  layer: Values;
  set: (changes: Record<string, string | null>) => void;
  updatePersonal: (p: Personal) => void;
  go: (sheet: string, filter?: string) => void;
  filter: string;
};
type Field = {
  label: string;
  group: string;
  initial: string;
  unit?: string;
  min?: number;
  max?: number;
  options?: string[];
};
const toggle = (label: string, initial = false): Field => ({
  label,
  initial: String(initial),
  group: 'Visibility',
  options: ['true', 'false']
});
const size = (label: string, initial: number, min = 10, max = 64, unit = 'px'): Field => ({
  label,
  initial: String(initial),
  min,
  max,
  unit,
  group: 'Sizes'
});
export const visualThemes = {
  'Material 3': 'material',
  'Machine God': 'machine-god',
  Matrix: 'matrix',
  'WAAAGH!': 'ork',
  'Transfem Puppygirl': 'puppygirl',
  Nyan: 'neon',
  Slaanesh: 'slaanesh',
  'Classic Depot': 'classic',
  Test: 'test'
} as const;
export type VisualTheme = keyof typeof visualThemes;

export const fields: Record<string, Field> = {
  font: {
    label: 'Text font',
    group: 'Typography',
    initial: 'Atkinson Hyperlegible',
    options: ['Atkinson Hyperlegible', 'system-ui', 'Arial', 'Verdana', 'Georgia', 'serif']
  },
  monoFont: {
    label: 'Number font',
    group: 'Typography',
    initial: 'Atkinson Hyperlegible Mono',
    options: ['Atkinson Hyperlegible Mono', 'ui-monospace', 'Courier New', 'monospace']
  },
  textScale: { ...size('Text scale', 100, 85, 150, '%'), group: 'Typography' },
  visualTheme: {
    label: 'Visual theme',
    group: 'Colours',
    initial: 'Material 3',
    options: Object.keys(visualThemes)
  },
  theme: {
    label: 'Light or dark mode',
    group: 'Colours',
    initial: 'system',
    options: ['system', 'light', 'dark']
  },
  accent: { label: 'Accent', group: 'Colours', initial: '#ff6900' },
  modelSize: size('Model glyph', 24),
  orkSize: size('Ork model glyph', 26),
  catalogueSize: size('Catalogue glyph', 22),
  weaponSize: size('Weapon glyph', 1.5, 0.75, 3, 'em'),
  colorSymbols: toggle('Colour symbols'),
  portraitSize: size('Profile portrait', 56, 16, 120),
  narrowPortraitSize: size('Phone portrait', 44, 16, 96),
  cardPortraitSize: size('Catalogue portrait', 32, 16, 96),
  spacing: size('Card spacing', 8, 0, 24),
  groupUnitSymbols: toggle('Group unit symbols', true),
  showForgeWorld: toggle('Forge World units'),
  showLegends: toggle('Legends units'),
  showN23: toggle('Show N23 content'),
  showUnaligned: toggle('Unaligned factions'),
  showFluff: toggle('Lore text', true),
  lifeBars: toggle('Life bars above 10 wounds', true),
  hideSingleWoundLabels: toggle('Hide W1 labels'),
  attackDiceFirst: toggle('Dice first'),
  weaponRange: {
    label: 'Weapon range',
    group: 'Visibility',
    initial: 'bars',
    options: ['bars', 'inches']
  }
};
export const defaults: Values = Object.fromEntries(
  Object.entries(fields).map(([key, f]) => [key, f.initial])
);
export const initialBook: Workbook = {
  version: 1,
  base: {},
  packs: [
    {
      id: 'compact',
      name: 'Compact',
      archived: false,
      values: {
        catalogueSize: '18',
        portraitSize: '40',
        narrowPortraitSize: '32',
        cardPortraitSize: '24',
        spacing: '4'
      }
    },
    {
      id: 'tabletop',
      name: 'Tabletop',
      archived: false,
      values: {
        catalogueSize: '28',
        modelSize: '30',
        orkSize: '32',
        weaponSize: '2',
        textScale: '115',
        spacing: '10'
      }
    }
  ]
};
export const initialPersonal: Personal = { version: 1, packId: 'base', values: {}, favourites: [] };
export function resolve(book: Workbook, personal: Personal): Values {
  const pack = book.packs.find((p) => p.id === personal.packId && !p.archived);
  const result = { ...defaults };
  for (const layer of [book.base, pack?.values, personal.values]) {
    if (!layer) continue;
    // Named model assignments currently belong to Orks. A higher-layer faction
    // choice masks the previous layer's model exceptions, preserving the source.
    if (layer['faction:orks'])
      for (const key of Object.keys(result)) if (key.startsWith('model:')) delete result[key];
    if (layer['faction:drukhari'])
      for (const key of Object.keys(result)) if (key.startsWith('drukhari:')) delete result[key];
    Object.assign(result, layer);
  }
  return result;
}

function record(input: unknown, keys?: string[]): input is Record<string, unknown> {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) return false;
  return (
    !keys ||
    (Object.keys(input).length === keys.length && keys.every((k) => Object.hasOwn(input, k)))
  );
}
const idPattern = /^[a-z0-9][a-z0-9_-]{0,79}$/;
const text = (s: unknown, max: number): s is string =>
  typeof s === 'string' && !!s && s.length <= max && s === s.trim() && !/[\x00-\x1f\x7f]/.test(s);

// Compact inventory for the profile API, which does not ship the artwork.
// The atlas parity test guards changes to the built-in library.
const symbols = new Set<string>();
const variants = [
  'grot-rebels boiler bomm brooza busta buzz chukk ded dredd drill duppy eavy eavy-weapon epik fink flakka flya freek fung garg gobbla gork grot-helpa grub gunrunt junka kapsul kommando kook kopta krawler krew kroozer kult lokk loota lug lurk manik mega meganob miff mork mutie naa nar odd orky pigdok rig rok rokkit roolz rot rukk shokka skorch skruff skum skumbo skuzz slag sleez snazz snog soopa speshul speshul-weapon splatta squiggoth squighog stikk stompa stormboy stunti tank tellyport thug tin-ead trak trappa troopa trukka ug urd urty waaagh wag wagon wazza weirdboy wizza wobbly wort yoof zikh zod rune-a rune-ag rune-ar rune-b rune-ch rune-d rune-du rune-e-ee-i rune-f rune-g rune-ga rune-go rune-gr rune-gu rune-h rune-j-dz rune-k-c-q rune-l rune-m rune-ma rune-mo rune-n rune-na rune-nt rune-o rune-og rune-ork rune-ot rune-p rune-r rune-s rune-sh rune-sk rune-sn rune-t-th rune-u-ou rune-ug-uk rune-ur rune-uz rune-v rune-w rune-wa rune-x-ax rune-y rune-z-az rune-zu rune-word-divider rune-name-starter rune-0-zero rune-1 rune-2 rune-3 rune-4 rune-5 rune-6 rune-lotz',
  'feral-orks bad bitz bog boss boy bugeye digga dreg duff git gob gof gog gor gribbly grim grod gutz kart kop krump madboy mob naff naz nosh og painboy razza ripoff rokk runtherd shuv skar skraga skrap skul smak snik spikee-boy stash stomp teef tin tuf unki uz villun wurr zog zzap',
  'bad-un bark blitz bonk dakka dur duruk eadbanga flash gargant gul kan kannon mek mor nob nurd ooman ordz panzee runt shak skab slug snaga snot squig stud trakta ulk vrum warp zag',
  'freebooterz speed-freeks beakee fing grot grunta spikee',
  'bad-moons blood-axes deathskullz evil-sunz goffs snakebites gubbinz'
];
variants.forEach((names, last) =>
  names.split(' ').forEach((name) => {
    for (let i = 0; i <= last; i++) symbols.add('glyph:' + name + ':' + i);
  })
);
const roleIds =
  'boy nob grot mek squig oddboy weirdboy weirdboy-boss flya bommer blastajet meganob warboss-in-mega-armour big-mek-in-mega-armour boss beastboss beast-snagga-boy painboy painboss runtherd kommando boss-snikrot stormboy boss-zagstruk burna-boy tankbusta breaka-boy loota flash-git kaptin bannernob deffkopta warbiker warboss-on-warbike warbuggy wartrakk trukk battlewagon grot-tank hunta-rig kill-rig big-mek-dakkarig killa-kan deff-dread gorkanaut stompa mek-gun mekboy-workshop big-ed-bossbunka squighog-boy beastboss-on-squigosaur squiggoth big-mek-with-shokk-attack-gun';
roleIds.split(' ').forEach((role) => symbols.add('model:' + role));
// Keep the API-side schema in parity with weapon-icons/drukhari-symbols.json.
// This file is copied independently into the API image, so it cannot import
// the JSON atlas at runtime.
const drukhariSymbols = new Set(
  'kabal wych-cult haemonculus-coven black-heart poisoned-tongue cult-of-strife prophets-of-flesh vehicle-glyph slashed-eye obsidian-rose flayed-skull last-hatred baleful-gaze dying-sun broken-sigil lords-of-iron-thorn black-myriad everspiral the-altered dark-creed the-hex blade-denied red-grief cursed-blade seventh-woe pain-eternal'.split(
    ' '
  )
);
const families = new Set([...symbols].map((s) => s.replace(/:\d+$/, '')));
export function validateCell(key: string, value: string): void {
  const fail = () => {
    throw new Error('Invalid configuration cell “' + key + '”');
  };
  if (!text(key, 512) || !text(value, 2048)) return fail();
  if (Object.hasOwn(fields, key)) {
    const field = fields[key];
    if (field.options) return field.options.includes(value) ? undefined : fail();
    if (key === 'accent') return /^#[0-9a-f]{6}$/i.test(value) ? undefined : fail();
    if (
      !/^\d+(\.\d{1,2})?$/.test(value) ||
      Number(value) < field.min! ||
      Number(value) > field.max!
    )
      fail();
    return;
  }
  const i = key.indexOf(':');
  const kind = key.slice(0, i);
  const target = key.slice(i + 1);
  if (i < 1 || !text(target, 480) || target.includes('..') || target in Object.prototype)
    return fail();
  const unit = /^[a-z0-9-]+\/[a-z0-9-]+$/;
  const role = /^[a-z0-9-]+\/[a-z0-9-]+\/.+$/;
  switch (kind) {
    case 'reason':
      if (
        !Object.hasOwn(fields, target) &&
        !/^(model|weapon|faction|action|alias|layout|headings|roles|label|image|cover):.+/.test(
          target
        )
      )
        fail();
      return;
    case 'alias':
      if (!families.has(target)) fail();
      return;
    case 'model':
    case 'weapon':
    case 'action':
    case 'faction': {
      const parts = value.split('|');
      if (
        parts.length > 2 ||
        !parts.every(
          (part, index) =>
            symbols.has(part) ||
            (index === 0 &&
              parts.length === 2 &&
              part === 'default' &&
              (kind === 'model' || kind === 'weapon'))
        )
      )
        fail();
      if (kind === 'weapon' && target !== target.toLowerCase()) fail();
      if (kind === 'action' && !['home', 'rules', 'armies', 'settings'].includes(target)) fail();
      if (kind !== 'weapon' && !/^[a-z0-9-]+$/.test(target)) fail();
      return;
    }
    case 'drukhari':
      if (!/^[a-z0-9-]+$/.test(target) || !drukhariSymbols.has(value)) fail();
      return;
    case 'group':
      if (!/^\d{1,20}$/.test(target) || !['true', 'false'].includes(value)) fail();
      return;
    case 'layout':
      if (!unit.test(target) || !['auto', 'single', 'grouped'].includes(value)) fail();
      return;
    case 'headings':
      if (!unit.test(target) || !['auto', 'show', 'hide'].includes(value)) fail();
      return;
    case 'roles': {
      const names = value.split('|');
      if (
        !unit.test(target) ||
        names.some((n) => !text(n, 160)) ||
        new Set(names).size !== names.length
      )
        fail();
      return;
    }
    case 'label':
      if (!role.test(target) || value.length > 160) fail();
      return;
    case 'cover':
    case 'image':
      if (
        !(kind === 'cover' ? unit : role).test(target) ||
        value.includes('..') ||
        !value.startsWith(target.split('/').slice(0, 2).join('/') + '/') ||
        !/^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(value)
      )
        fail();
      return;
    default:
      fail();
  }
}
// Personal effects never propagate to other players through packs.
const onOff = ['true', 'false'] as const;
export const puppyChoices = {
  puppyExtreme: onOff,
  puppyStyle: ['classic', 'pixel', 'poly'],
  puppyCompanion: ['none', 'goblin', 'pupgoblin', 'snotling', 'mage'],
  puppyInterval: ['0', '8', '15', '30', '60', '120'],
  puppyNyanMusic: ['off', 'with-cat', 'always'],
  puppyCorners: onOff,
  puppyBursts: onOff,
  puppyTransitions: onOff,
  puppyTalk: onOff,
  puppyNews: onOff
} as const;

export const orkChoices = {
  orkExtreme: onOff,
  orkFinish: ['comic', 'rust'],
  orkStyle: ['classic', 'pixel', 'poly'],
  orkCompanion: ['none', 'grot', 'squig', 'mek', 'boss'],
  orkInterval: ['0', '8', '15', '30', '60', '120'],
  orkCorners: onOff,
  orkBursts: onOff,
  orkTransitions: onOff,
  orkTalk: onOff,
  orkNews: onOff
} as const;

export const neonChoices = {
  neonExtreme: onOff,
  neonAnimateBackground: onOff,
  neonBorders: ['none', 'hard', 'hot'],
  neonHitImmunity: onOff,
  neonLimitBoost: onOff,
  neonBackgroundSpeed: ['0.25', '0.5', '1', '2'],
  neonMusic: puppyChoices.puppyNyanMusic,
  neonIntensity: ['light', 'vivid', 'max'],
  neonBackgroundShuffle: onOff,
  neonSkyShuffle: onOff,
  neonFontShuffle: onOff
} as const;

export const neonAssetKeys = [
  'neonCat',
  'neonBalloon',
  'neonSky',
  'neonBackground',
  'neonWinky',
  'neonMisc',
  'neonModel',
  'neonTrack'
] as const;

export const neonPoolKeys = [
  'neonCatPool',
  'neonBalloonPool',
  'neonSkyPool',
  'neonBackgroundPool',
  'neonWinkyPool',
  'neonMiscPool',
  'neonModelPool',
  'neonFontPool'
] as const;

export const neonLaunchRanges = {
  neonRoamerCount: [0, 8],
  neonScrollPercent: [0, 200],
  neonYeetDamping: [0, 100],
  neonSoup: [0, 100],
  neonBorderSeconds: [0, 120],
  neonBannerChance: [0, 100],
  neonCatSize: [56, 240],
  neonCatSizeSD: [0, 100],
  neonLaunchInterval: [0, 120],
  neonLaunchChance: [0, 100],
  neonLaunchJitter: [0, 100],
  neonLaunchBatch: [1, 8],
  neonLaunchLimit: [1, 12],
  neonPropLimit: [0, 10]
} as const;

export function validFlightValue(key: keyof typeof neonLaunchRanges, value: unknown): value is string {
  const [min, max] = neonLaunchRanges[key];
  const pattern = key === 'neonYeetDamping' ? /^(0|[1-9]\d{0,2})(\.\d{1,3})?$/ : /^(0|[1-9]\d{0,2})$/;
  return text(value, 7) && pattern.test(value) && Number(value) >= min && Number(value) <= max;
}

// New profiles start quiet. Preserve previously configured Nyan scenes until
// the player explicitly chooses a mode, independently of Extreme Puppygirl.
export function isExtremeNyan(values: Values) {
  if (values.neonExtreme !== undefined) return values.neonExtreme === 'true';
  return Object.keys(values).some((key) => key.startsWith('neon'));
}

export const testChoices = {
  testFinish: ['soft', 'flat'],
  testDepth: ['1', '2', '3', '4', '5'],
  testTint: ['teal', 'blue', 'violet', 'rose', 'amber'],
  testSwitch: ['default', 'soft', 'pearl', 'grip', 'rocker', 'signal', 'sky'],
  testButton: ['default', 'pill', 'aurora', 'leaf'],
  testLoader: ['default', 'chase', 'kiwi', 'face', 'balance', 'cubes', 'prism', 'stack', 'portrait', 'slide'],
  testFacets: onOff,
  testExpand: onOff,
  testPortraits: onOff,
  testPanels: onOff,
  testKeywords: onOff,
  testChecks: onOff,
  testGlass: onOff,
  testPills: onOff,
  testLabels: onOff
} as const;

const personalChoices = { ...puppyChoices, ...orkChoices, ...neonChoices, ...testChoices };
const personalAssetKeys = new Set<string>(['puppyNyanVariant', ...neonAssetKeys]);
const personalPoolKeys = new Set<string>(neonPoolKeys);
const assetId = (value: unknown): value is string => text(value, 80) && idPattern.test(value);

export function parseNeonPool(value: unknown): string[] | undefined {
  if (typeof value !== 'string' || value.length > 85000) return undefined;
  try {
    const ids: unknown = JSON.parse(value);
    if (
      Array.isArray(ids) &&
      ids.length <= 1000 &&
      ids.every((id): id is string => assetId(id) && id !== 'none') &&
      new Set(ids).size === ids.length
    ) {
      return ids;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function checkValues(values: unknown, personal = false) {
  if (!record(values) || Object.keys(values).length > 50000)
    throw new Error('Invalid configuration rows');
  for (const [key, value] of Object.entries(values)) {
    // Keep asset IDs portable between profile exports and catalogue releases.
    if (personal && personalAssetKeys.has(key)) {
      if (!assetId(value)) {
        throw new Error(key === 'puppyNyanVariant' ? 'Invalid Nyan Cat variant' : 'Invalid Nyan asset');
      }
      continue;
    }
    if (personal && personalPoolKeys.has(key)) {
      if (parseNeonPool(value) === undefined) throw new Error('Invalid Nyan asset pool');
      continue;
    }
    if (personal && Object.hasOwn(neonLaunchRanges, key)) {
      if (!validFlightValue(key as keyof typeof neonLaunchRanges, value)) {
        throw new Error('Invalid Nyan scene setting');
      }
      continue;
    }
    if (personal && Object.hasOwn(personalChoices, key)) {
      const choices: readonly string[] = personalChoices[key as keyof typeof personalChoices];
      if (typeof value !== 'string' || !choices.includes(value))
        throw new Error('Invalid personal effect');
      continue;
    }
    validateCell(key, value as string);
  }
}
export function validateBook(input: unknown): Workbook {
  if (
    !record(input, ['version', 'base', 'packs']) ||
    input.version !== 1 ||
    !Array.isArray(input.packs) ||
    input.packs.length > 200
  )
    throw new Error('Invalid shared workbook or version');
  checkValues(input.base);
  const ids = new Set(['base']);
  const names = new Set(['shared defaults']);
  for (const pack of input.packs) {
    if (
      !record(pack, ['id', 'name', 'archived', 'values']) ||
      !text(pack.id, 80) ||
      !idPattern.test(pack.id) ||
      ids.has(pack.id) ||
      !text(pack.name, 80) ||
      names.has(pack.name.toLowerCase()) ||
      typeof pack.archived !== 'boolean'
    ) {
      throw new Error('Invalid or duplicate pack ID or name');
    }
    ids.add(pack.id);
    names.add(pack.name.toLowerCase());
    checkValues(pack.values);
  }
  return input as Workbook;
}
export function validatePersonal(input: unknown): Personal {
  if (
    !record(input, ['version', 'packId', 'values', 'favourites']) ||
    input.version !== 1 ||
    !text(input.packId, 80) ||
    !idPattern.test(input.packId) ||
    !Array.isArray(input.favourites) ||
    input.favourites.length > 1024 ||
    input.favourites.some((id) => !families.has(id) && !symbols.has(id)) ||
    new Set(input.favourites).size !== input.favourites.length
  )
    throw new Error('Invalid profile preferences');
  checkValues(input.values, true);
  return input as Personal;
}
