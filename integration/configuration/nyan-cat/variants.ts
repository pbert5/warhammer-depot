type Sprite = {
  src: string;
  width: number;
  height: number;
};

export type NyanVariant = {
  id: string;
  name: string;
  flight: Sprite;
  preview: Sprite;
};

type VariantRow = readonly [
  id: string,
  name: string,
  flightWidth: number,
  flightHeight: number,
  previewWidth: number,
  previewHeight: number
];

const catalogue: readonly VariantRow[] = [
  ['nyan-cat', 'Nyan Cat', 52, 21, 51, 20],
  ['angel', 'Angelic Nyan Cat', 52, 29, 51, 28],
  ['apple', 'Apple Nyan Cat', 52, 32, 51, 31],
  ['aqua', 'Aurora Nyan Cat', 52, 21, 51, 20],
  ['biker', 'Biker Nyan Cat', 52, 36, 52, 35],
  ['gameboy', 'Black & White Nyan Cat', 52, 21, 51, 20],
  ['bunny-nyan-cat', 'Bunny Nyan Cat', 58, 26, 57, 25],
  ['burger', 'Burger Nyan Cat', 52, 25, 51, 24],
  ['candy-corn-nyan-cat', 'Candy Corn Nyan Cat', 52, 28, 51, 27],
  ['cowboy', 'Cowboy Nyan Cat', 60, 26, 57, 23],
  ['demonic', 'Demonic Nyan Cat', 60, 28, 58, 27],
  ['disco', 'Disco Nyan Cat', 52, 24, 51, 23],
  ['fancy', 'Fancy Nyan Cat', 54, 34, 53, 31],
  ['fiesta-dog', 'Fiesta Dog', 56, 22, 55, 21],
  ['floppy', 'Floppy Nyan Cat', 52, 24, 52, 24],
  ['french-fry', 'French Fry Nyan Cat', 52, 29, 51, 27],
  ['microwave', 'GB Nyan Cat', 52, 21, 51, 20],
  ['gingerbread-nyan-cat', 'Gingerbread Nyan Cat', 52, 21, 51, 20],
  ['glitch-nyan-cat', 'Glitch Nyan Cat', 70, 70, 57, 25],
  ['butter', 'Golden Nyan Cat', 52, 21, 51, 20],
  ['holiday-nyan-cat', 'Holiday Nyan Cat', 70, 70, 51, 25],
  ['jolly-elf-nyan-cat', 'Jolly Elf Nyan Cat', 56, 29, 55, 28],
  ['ice', 'Liberty Nyan Cat', 57, 27, 56, 26],
  ['love', 'Lovely Nyan Cat', 52, 21, 51, 20],
  ['lucky', 'Lucky Nyan Cat', 52, 33, 51, 32],
  ['moon', 'Lunar Nyan Cat', 52, 27, 51, 26],
  ['magical', 'Magical Nyan Cat', 55, 34, 54, 33],
  ['mummy', 'Mummy Nyan Cat', 52, 21, 51, 20],
  ['lime', 'Neon Cat', 52, 21, 51, 20],
  ['easter', 'New Year\'s Nyan Cat', 52, 25, 51, 24],
  ['ninja', 'Ninja Nyan Cat', 69, 23, 69, 22],
  ['orange', 'Orange Nyan Cat', 52, 34, 51, 33],
  ['pirate', 'Pirate Nyan Cat', 57, 32, 55, 30],
  ['puerto-rico', 'Puerto Rico Nyan Cat', 53, 22, 52, 21],
  ['pumpkin', 'Pumpkin Nyan Cat', 52, 21, 51, 20],
  ['shiny-nyan-cat', 'Shiny Nyan Cat', 52, 21, 51, 20],
  ['vampire', 'Skeleton Nyan Cat', 52, 21, 51, 20],
  ['skrillnyan-cat', 'SkrillNyan Cat', 54, 22, 53, 21],
  ['snowy-nyan-cat', 'Snowy Nyan Cat', 52, 23, 51, 22],
  ['sombrero', 'Sombrero Nyan Cat', 59, 27, 58, 26],
  ['star-sheep', 'Star Sheep', 56, 25, 56, 24],
  ['america', 'Star-Spangled Nyan Cat', 52, 22, 51, 22],
  ['surfer', 'Surfing Nyan Cat', 70, 70, 52, 27],
  ['taco', 'Taco Cat', 52, 21, 51, 20],
  ['earth', 'Terra Nyan Cat', 52, 26, 51, 25],
  ['tv-nyan-cat', 'TV Nyan Cat', 52, 29, 51, 28],
  ['pastel', 'Vaporwave Nyan Cat', 52, 21, 51, 20],
  ['watermelon-bird', 'Watermelon Bird', 57, 32, 56, 30],
  ['zombie', 'Zombie Nyan Cat', 52, 21, 51, 20]
];

const sprites = import.meta.glob<string>(['./*.gif', './*.png'], {
  eager: true,
  import: 'default',
  query: '?url&no-inline'
});

export const nyanVariants: readonly NyanVariant[] = catalogue.map(
  ([id, name, flightWidth, flightHeight, previewWidth, previewHeight]) => ({
    id,
    name,
    flight: { src: sprites[`./${id}.gif`], width: flightWidth, height: flightHeight },
    preview: { src: sprites[`./${id}.png`], width: previewWidth, height: previewHeight }
  })
);
