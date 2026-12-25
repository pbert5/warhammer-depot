import { useState } from 'react';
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
  'Shooty Nob': 'flash-gitz/02-flash-git-a9e0af01d6.webp',
  'Hitty Nob': 'breaka-boyz/01-nob-ed94bf6902.webp',
  Weirdboy: 'weirdboy.jpg',
  Bigmek: 'big-mek-with-shokk-attack-gun.jpg',
  Boy: 'boyz.jpg',
  Yoof: 'beast-snagga-boyz/02-beast-snagga-boy-08daad5db9.webp',
  Runtherd: 'runtherd.jpg',
  'Slave Grot': 'gretchin/08-gretchin-205c745840.webp',
  'Pet Squig': 'runtherd.jpg',
  'Loyal Attack Squig': 'warboss.jpg',
  Scrapper: 'gretchin/04-gretchin-2c0b96e417.webp',
  Runtwhisperer: 'gretchin/10-gretchin-99db568bae.webp',
  Unsquishable: 'gretchin/01-gretchin-4660cefff3.webp',
  'Stabby Git': 'gretchin/03-gretchin-44ac061b65.webp',
  'Sneaky Git': 'gretchin/07-gretchin-cc12842ca1.webp',
  'Banna Wava': 'gretchin/09-gretchin-246ee02886.webp',
  'Noizy Git': 'gretchin/05-gretchin-b29b4f9b96.webp',
  Aktivist: 'gretchin/06-gretchin-f319832cb3.webp',
  Squigherder: 'runtherd.jpg',
  Recruit: 'gretchin/02-gretchin-c96c721285.webp',
  'Killa Kan': 'killa-kans/02-killa-kan-016f5d9214.webp',
  'Snotling Swarm': 'gretchin.webp'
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
function caption(model: string) {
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
  series
}: Shot & {
  className: string;
  onInspect?: () => void;
  interactive?: boolean;
  series?: Shot[];
}) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState('');
  const url = source(model, false);
  if (!url || failed === url) return null;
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
