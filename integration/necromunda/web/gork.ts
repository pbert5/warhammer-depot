export const orks = 'Ork Mobs';
export const rebels = 'Gretchin Revolutionary Committee';
export const mobs = [orks, rebels];
export const isMob = (house: string) => mobs.includes(house);
export const currency = (house: string) => (isMob(house) ? 'Teef' : 'cr');
export const supplement = 'https://gorkamorka.co.uk/uploads/gorkamunda-26.pdf';

export const paints: Record<string, string> = {
  Blue: 'Re-roll results of 1.',
  Yellow: 'Rapid Fire (1) becomes (2). Ranged weapons gain Reliable.',
  Purple: 'Ranged attacks suffer −1 to hit Orks who have yet to move this round.',
  Red: 'Add 1 to Movement and 1″ to Dash distance.',
  White: 'Roll an extra Injury die when an attack causes an Injury roll.',
  Black: 'Add 1 to Toughness.'
};
export const philosophies: Record<string, string> = {
  Kollectivists:
    'Active Rebel Grots can make a free Group Activation, even if they began this activation Suppressed.',
  'Self-Preservationists':
    'Enemy ranged attacks against Rebel Grots suffer −1 to hit at Long Range.'
};
export function doctrine(variant: string) {
  const [god, paint] = variant.split(' · ');
  if (Object.hasOwn(philosophies, variant)) return philosophies[variant];
  if (!Object.hasOwn(paints, paint)) return '';
  const skills = god === 'Mork' ? 'Brawn and Cunning' : 'Brawn and Combat';
  return (
    'Ork primary skills: ' +
    skills +
    '. Once per battle, call ’Ere We Go! at round start. Orks only, for that round: ' +
    paints[paint]
  );
}
