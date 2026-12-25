import { guides } from './gang-guide-data';

// The icon registry also needs profiles exclusive to alternative gang lists.
export const presets2026 = guides.flatMap((guide) =>
  guide.fighters.map((fighter) => ({ ...fighter, house: guide.house, hired: false }))
);
