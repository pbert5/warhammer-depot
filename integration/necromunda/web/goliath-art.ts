// The journal shows several builds for the same fighter. The first plate is
// also the portrait on the roster. Weapons in a photo are not starting gear.
export interface Plate {
  file: string;
  caption: string;
}

const journal = (id: string, caption: string): Plate => ({ file: 'g26-' + id + '.webp', caption });

const fighters: Record<string, Plate[]> = {
  'Goliath Forge Tyrant': [
    {
      file: 'g26-tyrant.webp',
      caption: 'Forge Tyrant with renderizer and Forge Boss with heavy flamer'
    }
  ],
  'Goliath Forge Boss': [
    journal('boss-hammer', 'Forge Boss with stub gun and forge hammer'),
    journal('boss-flamer', 'Forge Boss with heavy flamer'),
    journal('boss-cleaver', 'Forge Boss with brute cleaver'),
    journal('boss-combi', 'Forge Boss with power hammer and combi-weapon'),
    journal('boss-jacker', 'Forge Boss with spud-jacker and brute cleaver')
  ],
  'Goliath Bruiser': [
    journal('bruiser-stub', 'Bruiser with stub cannon'),
    journal('bruiser-cleaver', 'Bruiser with brute cleaver and grenade launcher'),
    journal('bruiser-jacker', 'Bruiser with stub gun and spud-jacker')
  ],
  'Goliath Bully': [journal('bully-rivet', 'Bully with “Krumper” rivet cannon')],
  'Goliath Forge Breaker': [
    journal('breaker', 'Forge Breaker with crucible hooks'),
    journal('breaker-axe', 'Forge Breaker with forge axe')
  ],
  'Goliath Forge Gunner': [
    journal('gunner', 'Forge Gunner with “Krumper” rivet cannon'),
    journal('gunner-flamer', 'Forge Gunner with flamer')
  ],
  'Goliath Forge Hauler': [journal('hauler', 'Forge Hauler with heavy stubber')],
  'Goliath Forge Patcher': [journal('patcher', 'Forge Patcher with bolt pistol and chem slugger')],
  'Goliath Forge Despot': [journal('despot', 'Forge Despot in spiked furnace plate')],
  'Goliath Forge Master': [journal('master', 'Forge Master with grenade launcher')],
  'Goliath Unborn Doc': [journal('doc', 'Unborn Doc with pistol and stick grenades')],
  'Goliath Twice Born': [journal('twice-born', 'Twice Born in a full face mask')],
  'Goliath Malformed': [journal('malformed', 'Malformed with a two-handed weapon')],
  'Goliath Stimmer': [{ file: 'g26-stimmer.jpg', caption: 'Gorshiv Hammerfist, Goliath Stimmer' }],
  'Goliath Forge-Born': [
    { file: 'g26-forge-born.webp', caption: 'Four Forge-Born in different fighting poses' }
  ],
  "Goliath 'Zerker": [{ file: 'g26-zerker.jpg', caption: 'Goliath ’Zerker' }],
  Sumpkroc: [
    journal('sumpkroc', 'Sumpkroc and handler'),
    journal('boss', 'Armoured Sumpkroc with Forge Boss')
  ]
};

const equipment: Record<string, Plate> = {
  'Chem slugger': journal('chem-slugger', 'Fist-mounted chem slugger'),
  'Crucible hooks': journal('crucible-hook', 'Crucible hook and gauntlet'),
  'Ignition cannon': journal('ignition-cannon', 'Ignition cannon'),
  'Heavy stubber': journal('heavy-stubber', 'Belt-fed heavy stubber'),
  Flamer: journal('flamer', 'Flamer with twin fuel bottles'),
  'Forge axe': journal('forge-axe', 'Long-handled forge axe'),
  'Rivet cannon': journal('rivet-cannon', '“Krumper” rivet cannon'),
  'Serrated axe': journal('serrated-axe', 'Serrated axe head'),
  'Servo-medicae': journal('servo-medicae', 'Servo-medicae')
};

const scenes: Record<string, Plate> = {
  'Furnace plate': journal('armour', 'Goliath axe and armour detail'),
  'Muscle skills': journal('muscle', 'Goliath with a towering mohawk'),
  'Gang tactics': journal('tactics', 'A crate of grenades'),
  'Personal equipment': journal('medic', 'Goliath fighter in a respirator'),
  'The House of Chains': journal('foundry', 'Goliaths fighting across the foundry floor'),
  'Irontree Reavers': journal('irontree', 'Irontree Reavers in deep red and chalk white'),
  'Knuckle Boys': journal('knuckle', 'Knuckle Boys in blackened plate'),
  'Shiv’s Crushers': journal('shiv', 'Shiv’s Crushers in Doc Shiv’s orange'),
  'The forge floor': journal('workshop', 'Forge fighters at the workbench'),
  'High ground': journal('gantry', 'Rival gangs across a gantry'),
  Convoy: journal('convoy', 'Goliaths in the shadow of an armoured convoy')
};

export const goliathGear = Object.keys(equipment);
const gearByName = new Map(goliathGear.map((name) => [name.toLowerCase(), equipment[name]]));
gearByName.set('“krumper” rivet cannon', equipment['Rivet cannon']);
gearByName.set('“pulverizer” serrated axe', equipment['Serrated axe']);
gearByName.set("'krumper' rivet cannon", equipment['Rivet cannon']);
gearByName.set("'pulverizer' serrated axe", equipment['Serrated axe']);

export function goliathPhotos(name: string, house?: string): Plate[] | undefined {
  if (house) {
    if (house !== 'House Goliath') return;
    return Object.hasOwn(fighters, name) ? fighters[name] : undefined;
  }
  const plate = Object.hasOwn(scenes, name) ? scenes[name] : gearByName.get(name.toLowerCase());
  if (plate) return [plate];
}
