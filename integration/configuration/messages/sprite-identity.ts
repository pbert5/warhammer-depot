// Match artwork, not the file format. A few revisions were published with opaque IDs.
const aliases: Record<string, string> = {
  '9052f23be72a480b0b2ed96afd3083f6': 'glitch-nyan-cat',
  a2d20df9e710fd2e8b9179264169146a: 'glitch-nyan-cat',
  '8585d2bc83160d8ce410abc648e4d000': 'nyan-cat',
  '11704f0067730eed0c3c5a4422050fc0': 'construction',
  'misc--x82': 'fish', 'misc--x54': 'fish',
  'misc--x85': 'bat', 'misc--x88': 'bat', 'misc--x13': 'bat',
  'misc--x69': 'bee', 'misc--x70': 'sunflower',
  'misc--x84': 'jack-o-lantern', 'misc--x39': 'jack-o-lantern',
  'misc--x87': 'skull', 'misc--x83': 'winky',
  'misc--x15': 'nyan-cat', 'misc--x81': 'nyan-cat'
};

// GLB names predate the sprite catalogue. VRM names use the same slugs as the GIFs.
const models: Record<string, string> = {
  og: 'nyan-cat', aurora: 'aqua', blackwhite: 'gameboy', bunny: 'bunny-nyan-cat',
  candycorn: 'candy-corn-nyan-cat', fiestadog: 'fiesta-dog', frenchfry: 'french-fry',
  nyantendo: 'microwave', gingerbread: 'gingerbread-nyan-cat', glitch: 'glitch-nyan-cat',
  gold: 'butter', holiday: 'holiday-nyan-cat', 'jolly-elf': 'jolly-elf-nyan-cat',
  liberty: 'ice', lovely: 'love', lunar: 'moon', neon: 'lime', nye: 'easter',
  puertorico: 'puerto-rico', pumpkinspice: 'pumpkin', shiny: 'shiny-nyan-cat',
  skeleton: 'vampire', skrillnyan: 'skrillnyan-cat', snowy: 'snowy-nyan-cat',
  celebration: 'sombrero', starsheep: 'star-sheep', american: 'america', surfing: 'surfer',
  tv: 'tv-nyan-cat', tacocat: 'taco', terra: 'earth', vaporwave: 'pastel',
  watermelonbird: 'watermelon-bird', cherryblossom: 'blossom', count: 'vampire',
  honeybee: 'honey-bee', 'misc-art-window-fish': 'fish', 'misc-bat': 'bat',
  'misc-bee': 'bee', 'misc-sunflower': 'sunflower', 'misc-skull': 'skull',
  'misc-pumpkin': 'jack-o-lantern', 'misc-no-pop-tart': 'winky',
  'misc-fish': 'fish', 'misc-bats': 'bat', 'misc-mini-nyan': 'nyan-cat', 'misc-nyan-head': 'nyan-cat'
};

export function spriteIdentity(id: string): string {
  if (id.startsWith('vrm-')) return id.slice(4).replace(/-\d+-v\d+-(animated|still)$/, '');
  if (id.startsWith('glb-')) {
    const key = id.slice(4).replace(/-anim$/, '').replace(/-?\d+$/, '')
      .replace(/^(jolly-elf|tv)-.*/, '$1');
    if (key.startsWith('winky-')) return 'winky';
    if (key.startsWith('misc-cat-')) return 'walking-cat';
    if (key.endsWith('balloon')) {
      const design = key.slice(0, -7);
      if (design === 'vaporwave') return 'vaporwave-nyan-balloon';
      return design === 'fiestadog' ? 'fiesta-dog-balloon' : `${models[design] ?? design}-nyan-balloon`;
    }
    return models[key] ?? key;
  }
  if (/^misc--x(7[4-9]|80)$/.test(id)) return 'walking-cat';
  return aliases[id] ?? (id.startsWith('misc--') ? id : id.split('--')[0]);
}
