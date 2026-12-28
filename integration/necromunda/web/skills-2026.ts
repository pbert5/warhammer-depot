// Section anchors from the NecroRAW 2026 skill and gang-specific skill tables.
export const skillSets: Record<string, Record<string, string>> = {
  Agility: {
    Catfall: '1-catfall-fighter-or-walker-only',
    Clamber: '2-clamber-fighter-only',
    Dodge: '3-dodge-fighter-or-vehicle',
    'Mighty Leap': '4-mighty-leap-fighter-or-walker-only',
    'Spring Up': '5-spring-up-fighter-only',
    Sprint: '6-sprint-fighter-or-walker-only'
  },
  Brawn: {
    'Bull Charge': '1-bull-charge-fighter-or-vehicle',
    'Bulging Biceps': '2-bulging-biceps-fighter-only',
    Fearsome: '3-fearsome-fighter-or-vehicle',
    'Iron Jaw': '4-iron-jaw-fighter-or-vehicle',
    'Nerves of Steel': '5-nerves-of-steel-fighter-or-vehicle',
    Unstoppable: '6-unstoppable-fighter-or-vehicle'
  },
  Combat: {
    Berserker: '1-berserker-fighter-or-walker-only',
    'Combat Master': '2-combat-master-fighter-or-walker-only',
    Headbutt: '3-headbutt-fighter-only',
    'Heavy Blows': '4-heavy-blows-fighter-only',
    'Rain of Blows': '5-rain-of-blows-fighter-or-walker-only',
    'Two-Weapon Fighter': '6-two-weapon-fighter-fighter-or-walker-only'
  },
  Cunning: {
    Backstab: '1-backstab-fighter-only',
    'Counter-Attack': '2-counter-attack-fighter-or-walker-only',
    'Cut-throat': '3-cut-throat-fighter-only',
    Infiltrate: '4-infiltrate-fighter-only',
    'Lie Low': '5-lie-low-fighter-only',
    Overwatch: '6-overwatch-fighter-or-vehicle'
  },
  Savant: {
    Connected: '1-connected-fighter-or-vehicle',
    'Fast Reload': '2-fast-reload-fighter-or-vehicle',
    'Iron Will': '3-iron-will-fighter-or-vehicle',
    Medicate: '4-medicate-fighter-only',
    Mentor: '5-mentor-fighter-only',
    Munitioneer: '6-munitioneer-fighter-only'
  },
  Shooting: {
    'Fast Shot': '1-fast-shot-fighter-or-vehicle',
    Gunfighter: '2-gunfighter-fighter-only',
    'Hip-shooting': '3-hip-shooting-fighter-only',
    Marksman: '4-marksman-fighter-or-vehicle',
    'Precision Shot': '5-precision-shot-fighter-or-vehicle',
    Sharpshooter: '6-sharpshooter-fighter-or-vehicle'
  },
  Inherent: {
    'Hit & Run': 'hit--run-fighter-or-vehicle',
    Inspiring: 'inspiring-fighter-only',
    Juggernaut: 'juggernaut-fighter-or-vehicle'
  },
  Finesse: {
    Acrobatic: '1-acrobatic-fighter-only',
    'Deadly Blows': '2-deadly-blows-fighter-only',
    "Let's Dance": '3-lets-dance-fighter-only',
    'Lightning Reflexes': '4-lightning-reflexes-fighter-only',
    'Perfect Strike': '5-perfect-strike-fighter-only',
    Somersault: '6-somersault-fighter-only'
  },
  Muscle: {
    'Fists of Steel': '1-fists-of-steel-fighter-only',
    'Ground Pound': '2-ground-pound-fighter-only',
    'Immovable Object': '3-immovable-object-fighter-only',
    'Tireless Worker': '4-tireless-worker-fighter-only',
    'Unleash the Beast': '5-unleash-the-beast-fighter-only',
    'Unstoppable Force': '6-unstoppable-force-fighter-only'
  },
  Bravado: {
    'Beast Trainer': '1-beast-trainer-fighter-only',
    'Bring It On!': '2-bring-it-on-fighter-only',
    Demolitionist: '3-demolitionist-fighter-only',
    'Shotgun Savant': '4-shotgun-savant-fighter-only',
    'Strong Arm': '5-strong-arm-fighter-only',
    'Sucker Punch': '6-sucker-punch-fighter-only'
  },
  'Chaos Helot Wyrd Powers': {
    Scouring: '1-scouring-free-continuous-effect',
    Levitation: '2-levitation-free-continuous-effect',
    'Warp Strength': '3-warp-strength-free-continuous-effect',
    'Warp Shield': '4-warp-shield-single',
    'Maddening Visions': '5-maddening-visions-single',
    Assail: '6-assail-single'
  },
  'Genestealer Cult Wyrd Powers': {
    Hypnosis: '1-hypnosis-single',
    'Unbreakable Will': '2-unbreakable-will-free-continuous-effect',
    Zealot: '3-zealot-single-continuous-effect',
    'Mind Control': '4-mind-control-single',
    Assail: '5-assail-single',
    'Force Wave': '6-force-wave-single'
  },
  'Malstrain Wyrd Powers': {
    Catalyst: '1-catalyst-free-continuous-effect',
    'Hypnotic Gaze': '2-hypnotic-gaze-double',
    'The Horror': '3-the-horror-single',
    'Leech Essence': '4-leech-essence-single',
    Paroxysm: '5-paroxysm-single-continuous-effect',
    'Aura of Despair': '6-aura-of-despair-free-continuous-effect'
  }
};

const wyrdLists: Record<string, string> = {
  'Chaos Helot Wyrd Powers': 'chaos-helot/chaos-helot-wyrd-powers',
  'Genestealer Cult Wyrd Powers': 'genestealer-cults/genestealer-cult-wyrd-powers',
  'Malstrain Wyrd Powers': 'the-malstrain/malstrain-wyrd-powers'
};

export function skillUrl(name: string, setName?: string) {
  const category = Object.keys(skillSets).find(
    (set) => (!setName || set === setName) && (set === name || Object.hasOwn(skillSets[set], name))
  );
  if (!category) return;
  const anchor = skillSets[category][name];
  if (wyrdLists[category])
    return (
      'https://www.necroraw.com.ru/docs/n26/gangs/gang-lists/' +
      wyrdLists[category] +
      (anchor ? '#' + anchor : '')
    );
  const special = ['Bravado', 'Finesse', 'Muscle'].includes(category);
  const slug = category.toLowerCase() + (special ? '-skills' : '');
  return (
    'https://www.necroraw.com.ru/docs/n26/skills/' +
    (special ? 'gang-specific-skills' : '') +
    '#' +
    (anchor ?? slug)
  );
}
