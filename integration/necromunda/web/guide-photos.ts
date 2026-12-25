import type { Plate } from './goliath-art';
import { guideFor } from './gang-guide-data';
import art from './guide-art.json';
import pictures from './pictures.json';

const examples = new Map<string, Plate[]>(Object.entries(art));
const original = new Map<string, Plate>(Object.entries(pictures));
export function guidePhotos(name: string, house?: string): Plate[] | undefined {
  const guide = guideFor(house ?? name);
  if (!guide) return;
  if (house && !guide.fighters.some((f) => f.name === name)) return;
  const localName = name.replace(guide.house.replace('House ', '') + ' ', '');
  const portrait = original.get(guide.house + '/' + localName);
  const gang = original.get(guide.house);
  const plates = [...(portrait ? [portrait] : []), ...(examples.get(guide.slug) ?? [])];
  const featured = new Map([
    ['Ash Waste Nomad Stormcaller', 'dustback-helamites.jpg'],
    ['Arthromite Spinewyrm', 'nomad-spinewyrm.jpg'],
    ['Ash Waste Nomad Hunter', 'nomad-spinewyrm.jpg'],
    ['Ashwing Helamite', 'ashwing-helamites.jpg'],
    ['Malstrain Alpha', 'malstrain-alpha.jpg']
  ]).get(name);
  if (featured) plates.sort((a, b) => Number(b.file === featured) - Number(a.file === featured));
  if (gang) plates.push({ ...gang, caption: gang.caption + ' · representative gang photo' });
  return plates.length ? plates : undefined;
}
