import type { Fighter } from './model';

export const statusNotes: Record<Fighter['status'], string> = {
  Active: 'Available for selection when assembling the crew for a battle.',
  Recovery:
    'Recovering from an injury. Check the campaign recovery rules before fielding this fighter again.',
  Captured: 'Held by another gang. Track rescue, release or ransom in the campaign notes.',
  Enslaved: 'Held in servitude. Use the campaign rules to resolve their fate.',
  Starved:
    'Suffering from hunger. Check the campaign’s starvation effects when using this fighter.',
  Retired:
    'No longer fighting. This fighter and their equipment are excluded from the roster cost.',
  Dead: 'This fighter’s record is preserved. Neither the fighter nor their equipment counts towards the roster cost.'
};
