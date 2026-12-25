import { useState, type ReactNode } from 'react';
import { Maximize2 } from 'lucide-react';
import { PhotoDialog } from '@/unit-art/photo-dialog';
import { orks, rebels } from './gork';

// Depot's local studio photos are modelling examples. The N26 cards determine the rules.
const portraits: Record<string, string> = {
  [orks]: 'boyz.jpg',
  [rebels]: 'gretchin.webp',
  Dakkaboss: 'flash-gitz/01-kaptin-e3b068ce82.webp',
  Ardboss: 'warboss-in-mega-armour.jpg',
  Rukkboss: 'warboss.jpg',
  'Shooty Nob': 'nob-with-big-shoota.webp',
  'Hitty Nob': 'nob-with-big-choppa.webp',
  Weirdboy: 'weirdboy.jpg',
  Bigmek: 'big-mek-with-shokk-attack-gun.jpg',
  Boy: 'ork-boy-with-slugga-and-choppa.webp',
  Yoof: 'ork-boy-with-stikkbomb.webp',
  Runtherd: 'runtherd.jpg',
  'Slave Grot': 'gretchin/08-gretchin-205c745840.webp',
  'Pet Squig': 'cave-squig.webp',
  'Loyal Attack Squig': 'armoured-cave-squig.webp',
  Scrapper: 'red-gobbo.webp',
  Runtwhisperer: 'gretchin/10-gretchin-99db568bae.webp',
  Unsquishable: 'gretchin/01-gretchin-4660cefff3.webp',
  'Stabby Git': 'gretchin/03-gretchin-44ac061b65.webp',
  'Sneaky Git': 'grot-kommando.webp',
  'Banna Wava': 'makari-with-banner.webp',
  'Noizy Git': 'goblin-with-horn.webp',
  Aktivist: 'gretchin/06-gretchin-f319832cb3.webp',
  Squigherder: 'goblin-with-leashed-squig.webp',
  Recruit: 'gretchin/02-gretchin-c96c721285.webp',
  'Killa Kan': 'killa-kans/02-killa-kan-016f5d9214.webp',
  'Snotling Swarm': 'snotling-swarm.webp'
};
export function portraitFor(name: string) {
  return Object.hasOwn(portraits, name) ? portraits[name] : undefined;
}

const files = import.meta.glob<string>('../unit-art/{orks,large/orks}/*.{webp,jpg,png}', {
  eager: true,
  query: '?url',
  import: 'default'
});
function source(model: string, large: boolean) {
  const [kit, file] = model.split('/');
  if (file) return '/model-photos/orks/' + kit + '/' + (large ? '' : 'thumbnails/') + file;
  return (
    files['../unit-art/' + (large ? 'large/' : '') + 'orks/' + model] ??
    files['../unit-art/orks/' + model]
  );
}
const examples: Record<string, string> = {
  'makari-with-banner.webp': 'Makari carrying the Waaagh! banner',
  'red-gobbo.webp': 'Da Red Gobbo with pistol and club',
  'grot-kommando.webp': 'Kommando Grot with grappling hook',
  'goblin-with-horn.webp': 'Night Goblin with a horn (Blood Bowl)',
  'goblin-with-leashed-squig.webp': 'Night Goblin leading a Squig (Blood Bowl)',
  'goblin-with-squig-prod.webp': 'Night Goblin with a prodding stick (Blood Bowl)',
  'cave-squig.webp': 'Cave Squig with collar (Blood Bowl)',
  'armoured-cave-squig.webp': 'Cave Squig with armoured headgear (Blood Bowl)',
  'snotling-swarm.webp': 'Snotling swarm (The Old World)',
  'squig-hopper.webp': 'Grot riding a Cave Squig (Age of Sigmar)',
  'ork-boy-with-slugga-and-choppa.webp': 'Ork Boy with slugga and choppa',
  'ork-boy-with-stikkbomb.webp': 'Ork Boy with stikkbomb'
};

function caption(model: string) {
  if (examples[model]) return examples[model];
  const kit = model
    .split('/')[0]
    .replace(/\.(jpg|webp|png)$/, '')
    .replaceAll('-', ' ');
  return kit[0].toUpperCase() + kit.slice(1);
}
type Shot = { name: string; model: string };
export function MobPhoto({
  model,
  name,
  className,
  onInspect,
  interactive = true,
  series,
  fallback
}: Shot & {
  className: string;
  onInspect?: () => void;
  interactive?: boolean;
  series?: Shot[];
  fallback?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState('');
  const url = source(model, false);
  if (!url || failed === url) return <>{fallback}</>;
  const frame = 'unit-photo-frame relative block shrink-0 overflow-hidden rounded-sm ' + className;
  const alt = name + ' · ' + caption(model) + ' miniature example';
  const image = (
    <img
      src={url}
      loading="lazy"
      alt={interactive ? alt : ''}
      onError={() => setFailed(url)}
      className="size-full object-contain p-1 transition-transform group-hover/photo:scale-105 motion-reduce:transition-none"
    />
  );
  if (!interactive) return <span className={frame}>{image}</span>;
  const shots = series?.length ? series : [{ name, model }];
  return (
    <>
      {onInspect ? (
        <span className="relative block">
          <button
            type="button"
            aria-label={'View ' + name + ' details'}
            aria-haspopup="dialog"
            className={frame + ' group/photo focus-ring-primary cursor-pointer'}
            onClick={onInspect}
          >
            {image}
          </button>
          <button
            type="button"
            className="focus-ring-primary absolute right-1 bottom-1 grid size-9 cursor-zoom-in place-items-center rounded-sm bg-black/75 text-white"
            aria-label={'Enlarge photo for ' + name}
            onClick={() => setOpen(true)}
          >
            <Maximize2 size={16} aria-hidden="true" />
          </button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={'Enlarge photo for ' + name}
          className={frame + ' group/photo focus-ring-primary cursor-zoom-in'}
        >
          {image}
          <Maximize2
            size={22}
            aria-hidden="true"
            className="absolute right-1 bottom-1 rounded-sm bg-black/65 p-1 text-white"
          />
        </button>
      )}
      {open && (
        <PhotoDialog
          testId="necromunda-photo-dialog"
          closeLabel="Close photo"
          dismiss={() => setOpen(false)}
          initialIndex={Math.max(
            0,
            shots.findIndex((s) => s.name === name)
          )}
          photos={shots.map((s) => ({
            name: s.name,
            image: (
              <figure>
                <div className="unit-photo-frame">
                  <img
                    className="max-h-[61dvh] w-full object-contain"
                    src={source(s.model, true)}
                    alt={s.name + ' · ' + caption(s.model)}
                  />
                </div>
                <figcaption className="px-4 py-2 text-sm text-muted">
                  {caption(s.model)} · Representative miniature. Use the fighter or equipment card
                  for rules.
                </figcaption>
              </figure>
            )
          }))}
        />
      )}
    </>
  );
}
