/** Standalone House Goliath fighter cards from Underhive Journal: Goliath (N26). */
export type GoliathFighter = {
  house: 'House Goliath';
  name: string;
  role: string;
  cost: number | null;
  stats: (number | null)[];
  save: number | null;
  xp: number | null;
  equipment: string[];
  skills: string[];
  rules: string[];
  primary: string[];
  hired: false;
  freeSkill: boolean;
  guidance: string;
  url?: string;
  page?: number;
  variant?: 'Furnace Brutes' | 'Unborn';
};

const source = 'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/house-goliath/';
const core = (name: string, role: string, cost: number, stats: number[], save: number, xp: number, primary: string[], guidance: string, skills: string[] = [], rules: string[] = [], page = 38): GoliathFighter => ({
  house: 'House Goliath', name, role, cost, stats, save, xp, equipment: [], skills, rules, primary,
  hired: false, freeSkill: role.includes('Leader') || role.includes('Champion'), guidance, page,
  url: `${source}#${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
});

export const goliathFighters: GoliathFighter[] = [
  core('Goliath Forge Tyrant', 'Leader', 140, [4, 3, 3, 3, 4, 3, 4, 3, 8, 8, 7, 8], 5, 61, ['Brawn', 'Savant', 'Muscle'], 'A Forge Tyrant rules the gang from the furnace floor, where every order rings like a hammer blow.'),
  core('Goliath Forge Boss', 'Champion', 100, [4, 3, 3, 3, 4, 2, 3, 2, 7, 8, 6, 6], 5, 37, ['Brawn', 'Combat', 'Muscle'], 'A Forge Boss turns a workshop brawl into a disciplined charge of iron and muscle.'),
  core('Goliath Stimmer', 'Champion, Loner', 120, [4, 3, 4, 4, 4, 2, 4, 3, 6, 8, 7, 6], 5, 49, ['Brawn', 'Combat', 'Muscle'], 'A Stimmer charges like a runaway press, leaving only dents and stunned enemies behind.', [], ['Combat Chems Stash']),
  core('Goliath Bruiser', 'Ganger, Specialist', 45, [4, 4, 4, 3, 4, 1, 3, 1, 6, 7, 5, 6], 6, 13, ['Brawn', 'Muscle'], 'A Bruiser is the gang’s broad-shouldered answer to any door, rival, or bad idea.'),
  core('Goliath Forge Breaker', 'Ganger', 70, [4, 4, 4, 3, 4, 1, 3, 2, 6, 6, 6, 6], 6, 19, ['Combat', 'Muscle'], 'A Forge Breaker wades into the furnace glare and batters obstacles apart with patient fury.', ['Heavy Blows', 'Unstoppable Force']),
  core('Goliath Forge Gunner', 'Ganger', 60, [4, 4, 4, 3, 4, 1, 3, 1, 6, 7, 6, 6], 6, 19, ['Shooting', 'Muscle'], 'A Forge Gunner plants their boots, sights through the smoke, and makes the whole underhive flinch.', ['Hip-shooting', 'Mighty Leap']),
  core('Goliath Forge Hauler', 'Ganger', 60, [4, 4, 4, 3, 4, 1, 3, 1, 6, 6, 7, 6], 6, 19, ['Brawn', 'Muscle'], 'A Forge Hauler carries the weight of the gang and still has both fists free for trouble.', ['Bulging Biceps', 'Immovable Object']),
  core('Goliath Forge Patcher', 'Ganger', 60, [4, 4, 4, 3, 4, 1, 3, 1, 6, 6, 6, 7], 6, 19, ['Savant', 'Muscle'], 'A Forge Patcher follows the sparks through a maelstrom, stitching flesh and steel back together.', ['Medicate', 'Back to the Forge!']),
  core('Goliath Forge-Born', 'Prospect', 35, [5, 5, 5, 3, 4, 1, 3, 1, 5, 6, 5, 5], 6, 4, ['Brawn', 'Muscle'], 'A Forge-Born is raw Goliath potential, eager to prove itself beneath the furnace glow.'),
  core('Goliath Bully', 'Prospect', 25, [4, 5, 5, 3, 4, 1, 3, 1, 5, 6, 5, 5], 6, 1, ['Brawn', 'Muscle'], 'A Bully learns the underhive’s oldest lesson by testing every jaw with a clenched fist.'),
  core("Goliath 'Zerker", 'Brute, Loner', 175, [4, 3, 6, 6, 5, 4, 2, 3, 6, 7, 6, 4], 6, 25, ['Brawn', 'Muscle'], 'A ’Zerker is a walking riot of muscle and rage, unleashed when subtlety has already failed.', [], ['Combat Chems Stash']),
  core('Sumpkroc', 'Beast, Pet', 65, [4, 3, 6, 3, 3, 1, 2, 2, 6, 7, 6, 4], 5, 13, ['Brawn', 'Muscle'], 'A Sumpkroc lurks in the sumpwater until its handler points at something worth biting.', [], ['Leash Range', 'Counter-charge']),

  { ...core('Goliath Forge Despot', 'Leader', 140, [], 5, 73, ['Brawn', 'Savant', 'Muscle'], 'A Forge Despot strides from the hottest forge to impose order with a roar and a raised weapon.', [], [], 36), stats: Array(12).fill(null), variant: 'Furnace Brutes' },
  { ...core('Goliath Forge Master', 'Champion', 105, [], 5, 49, ['Brawn', 'Combat', 'Muscle'], 'A Forge Master turns industrial craft into battlefield violence, one brutal improvement at a time.', [], [], 36), stats: Array(12).fill(null), variant: 'Furnace Brutes' },
  { ...core('Goliath Unborn Doc', 'Leader', 145, [4, 3, 3, 3, 4, 3, 4, 3, 8, 8, 7, 8], 5, 73, ['Brawn', 'Savant', 'Muscle'], 'An Unborn Doc remakes outsiders into Goliath shapes beneath the glare of surgical lamps.', ['Medicate'], [], 37), variant: 'Unborn' },
  { ...core('Goliath Twice Born', 'Champion', 100, [4, 3, 3, 3, 4, 2, 3, 2, 7, 7, 6, 7], 5, 49, ['Brawn', 'Combat', 'Muscle'], 'Twice Born carries the memory of transformation like a second heartbeat and a loaded weapon.', ['Unleash the Beast'], [], 37), variant: 'Unborn' },
  { ...core('Goliath Malformed', 'Brute, Loner', 80, [4, 4, 6, 4, 4, 2, 2, 2, 6, 7, 6, 4], 6, 37, ['Brawn', 'Muscle'], 'A Malformed lurches from the operating table as a jagged engine of fists, steel, and stubborn survival.', ['Fists of Steel', 'Ground Pound'], [], 37), variant: 'Unborn' }
];

export function goliathFor(variant?: string): GoliathFighter[] {
  if (variant === 'Furnace Brutes' || variant === 'Unborn') {
    const allowed = variant === 'Furnace Brutes'
      ? ['Goliath Forge Despot', 'Goliath Forge Boss', 'Goliath Forge Master', 'Goliath Stimmer', 'Goliath Forge Breaker', 'Goliath Forge Hauler', 'Goliath Forge Patcher', 'Goliath Bruiser', 'Goliath Forge-Born', 'Goliath Bully', "Goliath 'Zerker", 'Sumpkroc']
      : ['Goliath Unborn Doc', 'Goliath Twice Born', 'Goliath Forge Boss', 'Goliath Stimmer', 'Goliath Forge Gunner', 'Goliath Forge Patcher', 'Goliath Bruiser', 'Goliath Forge-Born', 'Goliath Bully', "Goliath 'Zerker", 'Goliath Malformed', 'Sumpkroc'];
    return goliathFighters.filter((f) => allowed.includes(f.name));
  }
  return goliathFighters.filter((f) => !f.variant);
}
