// Use the artwork ID so a reassigned symbol keeps its colour in the picker,
// guide, unit groups and weapon rows. Variants share the same palette.
const inks = {
  gold: [
    'bad-moons', 'uz', 'nob', 'boss', 'meganob', 'beast-boss', 'flash-git', 'banner', 'kannon', 'dakka', 'eavy-weapon',
    'heavy', 'blast', 'adeptus-custodes', 'imperial-knights', 'aeldari:exarch', 'aeldari:autarch',
    'aeldari:scatter-laser', 'drukhari:dying-sun'
  ],
  red: [
    'evil-sunz', 'speed-freeks', 'wazza', 'gor', 'squig', 'squighog', 'trukk', 'bike', 'buggy', 'trakk', 'kopta', 'flya',
    'dreg', 'snaga', 'snog', 'duff', 'skar', 'snik', 'bonk', 'stomp', 'buzz', 'melee',
    'adeptus-mechanicus', 'world-eaters', 'adepta-sororitas', 'aeldari:warp-spiders',
    'drukhari:red-grief', 'drukhari:flayed-skull', 'drukhari:obsidian-rose', 'drukhari:cult-of-strife'
  ],
  orange: [
    'skorch', 'burna', 'busta', 'rokkit', 'stikk', 'bomm', 'bommer', 'chukk', 'torrent', 'lance', 't-au-empire',
    'aeldari:fire-dragons', 'aeldari:avatar-of-khaine', 'aeldari:missile-launcher'
  ],
  blue: [
    'deathskullz', 'zod', 'mek', 'mek-gun', 'shokk-mek', 'loota', 'slug', 'pistol', 'ranged', 'rapid-fire', 'space-marines',
    'thousand-sons', 'aeldari:dire-avengers', 'aeldari:shuriken', 'drukhari:poisoned-tongue'
  ],
  green: [
    'orky', 'troopa', 'blood-axes', 'feral-orks', 'necrons', 'astra-militarum', 'death-guard',
    'aeldari:striking-scorpions', 'aeldari:rangers', 'aeldari:ranger-rifle'
  ],
  teal: [
    'zzap', 'shokka', 'leagues-of-votann', 'aeldari:swooping-hawks', 'aeldari:prism-cannon',
    'aeldari:bright-lance', 'aeldari:pulse-laser', 'aeldari:starcannon'
  ],
  violet: [
    'oddboy', 'wurr', 'tellyport', 'speshul-weapon', 'freebooterz', 'tyranids', 'genestealer-cults',
    'chaos-daemons', 'emperor-s-children', 'aeldari:farseer', 'aeldari:warlock', 'aeldari:spiritseer',
    'aeldari:witchblade', 'aeldari:singing-spear', 'aeldari:distortion', 'aeldari:d-scythe',
    'drukhari:wych-cult', 'drukhari:cursed-blade', 'drukhari:the-hex'
  ],
  bone: [
    'naz', 'gul', 'bog', 'snakebites', 'aeldari:howling-banshees', 'aeldari:shining-spears',
    'aeldari:ghost-weapon', 'drukhari:haemonculus-coven', 'drukhari:prophets-of-flesh'
  ],
  steel: ['goffs', 'gof', 'bitz', 'eavy', 'kan', 'dread', 'naut', 'stompa', 'tank', 'aeldari:dark-reapers', 'aeldari:shadow-spectres']
};

const byId = new Map(Object.entries(inks).flatMap(([ink, ids]) => ids.map(id => [id, ink] as const)));

export function symbolColor(id: string, fallback = 'green') {
  const ink = byId.get(id);
  if (ink) return ink;
  if (id.startsWith('drukhari:')) return 'teal';
  if (id.startsWith('aeldari:wraith')) return 'bone';
  if (id.startsWith('aeldari:')) return 'red';
  return fallback;
}
