import art from './neon-art.json';
import models from './neon-models.json';
import { neonFonts } from './neon-fonts';
import { neonTracks } from './neon-tracks';
import { neonChoices, neonLaunchRanges, neonPoolKeys, parseNeonPool, validFlightValue, type Values } from '../schema';

export type NeonGroup = 'cat' | 'balloon' | 'sky' | 'background' | 'winky' | 'misc';

export type NeonArt = {
  id: string;
  name: string;
  group: NeonGroup;
  path: string;
  width: number;
  height: number;
  animated: boolean;
  character: string;
  featured?: boolean;
};

export type NeonModelAsset = {
  id: string;
  name: string;
  path: string;
  format: 'glb' | 'vrm';
};

// Frame grids are source material, never individual actors or sky layers.
// Filter before indexing so an older saved sheet cannot fly across the screen.
export const neonArt = (art as readonly NeonArt[]).filter((item) =>
  !/\b(?:sprite|walk) sheet\b|· Star Sprites$/i.test(item.name)
);

// Some opaque variants have character-specific labels instead of “background”.
export function hasBackdrop(item: NeonArt) {
  if (item.group === 'misc') return /collection artwork$/i.test(item.name);
  if (item.group !== 'cat' && item.group !== 'balloon') return false;
  return item.id.includes('--gifbg') ||
    /\b(?:background|16:9|Full GIF|Wide Scene|Pink Scene|Starless|Color Palette)\b/i.test(item.name);
}
export const neonModels = models as readonly NeonModelAsset[];
export { neonFonts, neonTracks };

export type NeonPoolKey = (typeof neonPoolKeys)[number];
type NeonLaunchKey = keyof typeof neonLaunchRanges;
type NeonShuffleKey = 'neonBackgroundShuffle' | 'neonSkyShuffle' | 'neonFontShuffle';
export type NeonValues = {
  neonCat: string;
  neonBalloon: string;
  neonSky: string;
  neonBackground: string;
  neonHitImmunity: 'true' | 'false';
  neonLimitBoost: 'true' | 'false';
  neonBorders: (typeof neonChoices.neonBorders)[number];
  neonBackgroundSpeed: (typeof neonChoices.neonBackgroundSpeed)[number];
  neonWinky: string;
  neonMisc: string;
  neonModel: string;
  neonTrack: string;
  neonIntensity: 'light' | 'vivid' | 'max';
  neonMusic: 'off' | 'with-cat' | 'always';
} & Record<NeonPoolKey | NeonLaunchKey | NeonShuffleKey, string>;

export type NeonKey = keyof NeonValues;

export const neonDefaults: NeonValues = {
  neonCat: 'lime--gif',
  neonBalloon: 'super-nyan-balloon--gif',
  neonSky: 'starry-skies--x15',
  neonBackground: 'backgrounds--x19',
  neonBackgroundSpeed: '1',
  neonWinky: 'winky--x2',
  neonMisc: 'none',
  neonModel: 'none',
  neonTrack: 'nyancat',
  neonIntensity: 'max',
  neonMusic: 'off',
  neonCatPool: '["lime--gif"]',
  neonBalloonPool: '["super-nyan-balloon--gif"]',
  neonSkyPool: '["starry-skies--x15"]',
  neonBackgroundPool: '["backgrounds--x19"]',
  neonWinkyPool: '["winky--x2"]',
  neonMiscPool: '[]',
  neonModelPool: '[]',
  neonFontPool: '["pixelify-sans"]',
  neonRoamerCount: '3',
  neonScrollPercent: '50',
  neonYeetDamping: '100',
  neonSoup: '0',
  neonBorders: 'none',
  neonHitImmunity: 'false',
  neonLimitBoost: 'false',
  neonBorderSeconds: '0',
  neonBannerChance: '20',
  neonCatSize: '120',
  neonCatSizeSD: '28',
  neonLaunchInterval: '15',
  neonLaunchChance: '100',
  neonLaunchJitter: '25',
  neonLaunchBatch: '1',
  neonLaunchLimit: '3',
  neonPropLimit: '2',
  neonBackgroundShuffle: 'true',
  neonSkyShuffle: 'true',
  neonFontShuffle: 'true'
};

const artById = new Map(neonArt.map((item) => [item.id, item]));
const modelById = new Map(neonModels.map((item) => [item.id, item]));
const fontIds = new Set<string>(neonFonts.map((item) => item.id));
const artPools = {
  neonCatPool: 'cat',
  neonBalloonPool: 'balloon',
  neonSkyPool: 'sky',
  neonBackgroundPool: 'background',
  neonWinkyPool: 'winky',
  neonMiscPool: 'misc'
} as const;
const legacySelection = {
  neonCatPool: 'neonCat',
  neonBalloonPool: 'neonBalloon',
  neonSkyPool: 'neonSky',
  neonBackgroundPool: 'neonBackground',
  neonWinkyPool: 'neonWinky',
  neonMiscPool: 'neonMisc',
  neonModelPool: 'neonModel',
  neonFontPool: null
} as const;
const shuffleKeys: readonly NeonShuffleKey[] = ['neonBackgroundShuffle', 'neonSkyShuffle', 'neonFontShuffle'];

export function findNeonArt(id: string, group: NeonGroup) {
  const item = artById.get(id);
  return item?.group === group ? item : undefined;
}

export function neonPool(values: Values, key: NeonPoolKey): string[] {
  const exists = (id: string) => key === 'neonModelPool' ? modelById.has(id)
    : key === 'neonFontPool' ? fontIds.has(id)
    : Boolean(findNeonArt(id, artPools[key]));
  const saved = parseNeonPool(values[key]);
  if (saved) return saved.filter(exists);

  const legacy = legacySelection[key];
  const id = legacy ? values[legacy] : undefined;
  if (id === 'none') return [];
  if (id && exists(id)) return [id];
  return parseNeonPool(neonDefaults[key])?.filter(exists) ?? [];
}

export const propLayers = [
  ['balloon', 'neonBalloonPool'],
  ['winky', 'neonWinkyPool'],
  ['misc', 'neonMiscPool'],
  ['model', 'neonModelPool']
] as const;

// Reserve a batch up front. Recomputing the cast on each arrival evicts
// visible actors, then respawns them in the middle of the screen on exit.
export function neonFlightBudget(values: NeonValues, moving = true) {
  const limit = Number(values.neonLaunchLimit);
  const variants = neonPool(values, 'neonCatPool').length;
  const enabled = moving && Number(values.neonLaunchInterval) > 0 && Number(values.neonLaunchChance) > 0;
  const reserved = enabled ? Math.min(limit, variants, Number(values.neonLaunchBatch)) : 0;
  const available = limit - reserved;
  const deckSize = propLayers.reduce((total, [role, key]) => {
    const count = neonPool(values, key).length;
    return total + (role === 'model' ? Math.min(count, 2) : count);
  }, 0);
  const maxProps = Math.min(Number(values.neonPropLimit), deckSize);
  const requested = variants ? Number(values.neonRoamerCount) : 0;
  const reserveProp = maxProps && available > 1 ? 1 : 0;
  const roamers = Math.min(requested, available - reserveProp);
  const props = Math.min(maxProps, available - roamers);
  return { roamers, props, scheduled: limit - roamers - props };
}

export function neonPreferences(values: Values): NeonValues {
  const result = { ...neonDefaults };
  for (const key of neonPoolKeys) {
    const ids = neonPool(values, key);
    result[key] = JSON.stringify(ids);
    const legacy = legacySelection[key];
    if (legacy) result[legacy] = ids[0] ?? 'none';
  }

  const launchKeys = Object.keys(neonLaunchRanges) as NeonLaunchKey[];
  for (const key of launchKeys) {
    const value = values[key] ?? (key === 'neonLaunchInterval' ? values.puppyInterval : undefined);
    if (validFlightValue(key, value)) {
      result[key] = String(Number(value));
    }
  }
  for (const key of shuffleKeys) {
    if (values[key] === 'true' || values[key] === 'false') result[key] = values[key];
  }
  const track = values.neonTrack;
  if (track === 'none' || neonTracks.some((item) => item.id === track)) result.neonTrack = track;

  // Older profiles used zero damping to turn on endless rebounds.
  if (values.neonLimitBoost === 'true') result.neonLimitBoost = 'true';
  if (values.neonHitImmunity === 'true') result.neonHitImmunity = 'true';
  const borders = neonChoices.neonBorders.find((choice) => choice === values.neonBorders);
  result.neonBorders = borders ?? (result.neonYeetDamping === '0' ? 'hard' : 'none');

  const speed = neonChoices.neonBackgroundSpeed.find((choice) => choice === values.neonBackgroundSpeed);
  if (speed) result.neonBackgroundSpeed = speed;

  const intensity = values.neonIntensity;
  if (intensity === 'light' || intensity === 'vivid' || intensity === 'max') {
    result.neonIntensity = intensity;
  }
  const music = values.neonMusic;
  if (music === 'off' || music === 'with-cat' || music === 'always') result.neonMusic = music;

  return result;
}

export function findNeonModel(id: string) {
  return modelById.get(id);
}

export function neonArtPreview(item: NeonArt) {
  return item.path.replace('/neon-art/', '/neon-art/previews/art/') + '.webp';
}

export function stillNeonArt(item: NeonArt) {
  if (!item.animated) return item;
  const stillSlot = item.group === 'balloon' ? 'still' : 'short';
  const stillId = item.id.replace(/--gif(?=--\d+$|$)/, `--${stillSlot}`);
  const pairedStill = stillId === item.id ? undefined : findNeonArt(stillId, item.group);
  if (pairedStill && !pairedStill.animated) return pairedStill;
  return { ...item, path: neonArtPreview(item), animated: false };
}
