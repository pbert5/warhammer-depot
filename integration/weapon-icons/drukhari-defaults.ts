import { slugify } from '@depot/core/utils/slug';
import symbols from './drukhari-symbols.json';

const unitSymbols = {
  'archon': 'kabal',
  'lady-malys': 'poisoned-tongue',
  'kabalite-warriors': 'kabal',
  'hand-of-the-archon': 'kabal',
  'court-of-the-archon': 'kabal',
  'ravager': 'kabal',
  'razorwing-jetfighter': 'kabal',
  'voidraven-bomber': 'kabal',
  'succubus': 'wych-cult',
  'lelith-hesperax': 'cult-of-strife',
  'wyches': 'wych-cult',
  'hellions': 'wych-cult',
  'reavers': 'wych-cult',
  'beastmaster': 'wych-cult',
  'haemonculus': 'haemonculus-coven',
  'urien-rakarth': 'prophets-of-flesh',
  'wracks': 'haemonculus-coven',
  'grotesques': 'haemonculus-coven',
  'talos': 'haemonculus-coven',
  'cronos': 'haemonculus-coven'
} satisfies Record<string, keyof typeof symbols>;

export function defaultDrukhariSymbol(unitName: string) {
  const key = slugify(unitName);
  return Object.hasOwn(unitSymbols, key) ? unitSymbols[key as keyof typeof unitSymbols] : undefined;
}

export function getDrukhariSymbol(id: string) {
  return Object.hasOwn(symbols, id) ? symbols[id as keyof typeof symbols] : undefined;
}

export function isSharedDrukhariTransport(unitName: string) {
  const key = slugify(unitName);
  return key === 'raider' || key === 'venom';
}

export function canUseDrukhariSymbol(unitName: string, id: string) {
  const symbol = getDrukhariSymbol(id);
  if (!symbol) return false;
  if (isSharedDrukhariTransport(unitName)) return true;
  const fallback = defaultDrukhariSymbol(unitName);
  if (id === 'vehicle-glyph') return ['razorwing-jetfighter', 'voidraven-bomber'].includes(slugify(unitName));
  return Boolean(fallback && symbols[fallback].branch === symbol.branch);
}
