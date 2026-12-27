import art from './neon-art.json';
import models from './neon-models.json';
import { neonTracks } from './neon-tracks';
import type { Values } from '../schema';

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

export const neonArt = art as readonly NeonArt[];
export const neonModels = models as readonly NeonModelAsset[];
export { neonTracks };

export type NeonValues = {
  neonCat: string;
  neonBalloon: string;
  neonSky: string;
  neonBackground: string;
  neonWinky: string;
  neonMisc: string;
  neonModel: string;
  neonTrack: string;
  neonIntensity: 'light' | 'vivid' | 'max';
  neonMusic: 'off' | 'with-cat' | 'always';
};

export type NeonKey = keyof NeonValues;

export const neonDefaults: NeonValues = {
  neonCat: 'lime--gif',
  neonBalloon: 'super-nyan-balloon--gif',
  neonSky: 'starry-skies--x15',
  neonBackground: 'backgrounds--x19',
  neonWinky: 'winky--x2',
  neonMisc: 'none',
  neonModel: 'none',
  neonTrack: 'nyancat',
  neonIntensity: 'max',
  neonMusic: 'off'
};

const artById = new Map(neonArt.map((item) => [item.id, item]));

export function findNeonArt(id: string, group: NeonGroup) {
  const item = artById.get(id);
  return item?.group === group ? item : undefined;
}

export function neonPreferences(values: Values): NeonValues {
  const result = { ...neonDefaults };
  const layers = {
    neonCat: 'cat', neonBalloon: 'balloon', neonSky: 'sky',
    neonBackground: 'background', neonWinky: 'winky', neonMisc: 'misc'
  } as const;

  for (const key of Object.keys(layers) as (keyof typeof layers)[]) {
    const id = values[key];
    if (id === 'none' || (id && findNeonArt(id, layers[key]))) result[key] = id;
  }

  const model = values.neonModel;
  if (model === 'none' || neonModels.some((item) => item.id === model)) result.neonModel = model;
  const track = values.neonTrack;
  if (track === 'none' || neonTracks.some((item) => item.id === track)) result.neonTrack = track;

  const intensity = values.neonIntensity;
  if (intensity === 'light' || intensity === 'vivid' || intensity === 'max') {
    result.neonIntensity = intensity;
  }
  const music = values.neonMusic;
  if (music === 'off' || music === 'with-cat' || music === 'always') result.neonMusic = music;

  return result;
}

export function findNeonModel(id: string) {
  return neonModels.find((item) => item.id === id);
}

export function stillNeonArt(item: NeonArt) {
  if (!item.animated) return item;
  const stillSlot = item.group === 'balloon' ? 'still' : 'short';
  const stillId = item.id.replace(/--gif(?=--\d+$|$)/, `--${stillSlot}`);
  const pairedStill = stillId === item.id ? undefined : findNeonArt(stillId, item.group);
  if (pairedStill && !pairedStill.animated) return pairedStill;
  return neonArt.find((candidate) =>
    candidate.group === item.group &&
    candidate.character === item.character &&
    candidate.featured && !candidate.animated
  );
}
