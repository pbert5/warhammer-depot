import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { findNeonArt, findNeonModel, stillNeonArt, type NeonArt, type NeonGroup, type NeonValues } from './neon-catalogue';
import './neon-scene.css';

const NeonModel = lazy(() => import('./NeonModel').then((module) => ({ default: module.NeonModel })));
const motionQuery = '(prefers-reduced-motion: reduce)';
const wanderingCats = {
  rise: ['angel--gif', 'magical--gif', 'moon--gif'],
  drift: ['aqua--gif', 'shiny-nyan-cat--gif', 'pastel--gif']
} as const;

function WanderingCat({ route, selected, moving }: {
  route: keyof typeof wanderingCats;
  selected: NeonArt;
  moving: boolean;
}) {
  const [trip, setTrip] = useState(0);
  const pool = wanderingCats[route]
    .map((id) => findNeonArt(id, 'cat'))
    .filter((item): item is NeonArt => !!item && item.character !== selected.character);
  if (!pool.length) return null;
  const cat = pool[trip % pool.length];
  const art = moving ? cat : stillNeonArt(cat);
  if (!art) return null;

  return (
    <img
      className={`neon-scene__wanderer neon-scene__wanderer--${route}`}
      src={art.path}
      alt=""
      onAnimationIteration={() => {
        if (moving) setTrip((current) => (current + 1) % pool.length);
      }}
    />
  );
}

export function NeonScene({ values, paused }: { values: NeonValues; paused: boolean }) {
  const [allowMotion, setAllowMotion] = useState(() => !document.hidden && !matchMedia(motionQuery).matches);
  useEffect(() => {
    const query = matchMedia(motionQuery);
    const sync = () => setAllowMotion(!query.matches && !document.hidden);
    query.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      query.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  const moving = !paused && allowMotion;
  const layer = (id: string, group: NeonGroup) => {
    const item = findNeonArt(id, group);
    return item && !moving ? stillNeonArt(item) : item;
  };
  const selectedCat = findNeonArt(values.neonCat, 'cat');
  const background = layer(values.neonBackground, 'background');
  const sky = layer(values.neonSky, 'sky');
  const balloon = layer(values.neonBalloon, 'balloon');
  const winky = layer(values.neonWinky, 'winky');
  const misc = layer(values.neonMisc, 'misc');
  const model = findNeonModel(values.neonModel);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const style = root.style;
    const image = (path?: string) => path ? 'url(' + JSON.stringify(path) + ')' : 'none';
    style.setProperty('--neon-background-art', image(background?.path));
    style.setProperty('--neon-sky-art', image(sky?.path));
    root.dataset.neonIntensity = values.neonIntensity;
    root.dataset.neonMoving = String(moving);
    return () => {
      style.removeProperty('--neon-background-art');
      style.removeProperty('--neon-sky-art');
      delete root.dataset.neonIntensity;
      delete root.dataset.neonMoving;
    };
  }, [background?.path, sky?.path, values.neonIntensity, moving]);

  return (
    <div className="neon-scene" aria-hidden="true" data-moving={moving}>
      {selectedCat && (
        <>
          <WanderingCat route="rise" selected={selectedCat} moving={moving} />
          <WanderingCat route="drift" selected={selectedCat} moving={moving} />
        </>
      )}
      {balloon && <img className="neon-scene__balloon" src={balloon.path} alt="" />}
      {winky && <img className="neon-scene__winky" src={winky.path} alt="" />}
      {misc && <img className="neon-scene__misc" src={misc.path} alt="" />}
      {model && (
        <div className="neon-scene__model">
          <Suspense fallback={null}>
            <NeonModel src={model.path} label={model.name} animated={moving} />
          </Suspense>
        </div>
      )}
    </div>
  );
}
