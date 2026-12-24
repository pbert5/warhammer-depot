import { detachments } from './catalogue.json';
import { profilesForChoice } from './relations';
import { profileCount } from './model-count';

type Choice = {
  name: string;
  role: string;
  quantity?: number;
};

const numberOfUnits = (name: string) => {
  const match = name.match(/^\s*(\d+)\s*x?\s+/i);
  return match ? Number(match[1]) : 1;
};

/**
 * Describes the physical models represented by a catalogue choice.
 *
 * A quantity is the number of times a priced choice was purchased. The
 * leading quantity in entries such as "2 Space Marine Units" is part of the
 * choice itself, so both quantities are applied. Custom entries and upgrades
 * intentionally return undefined because the catalogue does not define their
 * physical contents.
 */
export function choiceModels(template: string, entry: Choice): string | undefined {
  const detachment = detachments.find((item) => item.id === template);
  if (!detachment || entry.role === 'Upgrade') return undefined;

  const listed = detachment.entries.some(
    (item) => item.role === entry.role && item.name === entry.name
  );
  if (!listed) return undefined;

  const profiles = profilesForChoice(detachment.faction, entry.name, template);
  if (!profiles.length) return undefined;

  const units = numberOfUnits(entry.name) * Math.max(1, Math.floor(entry.quantity ?? 1));
  const counts = profiles.map((profile) => profileCount(profile, units));
  return counts.length === 1 ? counts[0] : counts.join(' · ');
}
