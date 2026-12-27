import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { findNeonArt, findNeonModel, stillNeonArt, type NeonArt, type NeonGroup, type NeonValues } from './neon-catalogue';
import { DraggableNeonActor } from './DraggableNeonActor';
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
      aria-hidden="true"
      onAnimationIteration={() => {
        if (moving) setTrip((current) => (current + 1) % pool.length);
      }}
    />
  );
}

export function NeonScene({ profileId, values, paused }: {
  profileId: string;
  values: NeonValues;
  paused: boolean;
}) {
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
  const visibleArt = (item?: NeonArt) => item && !moving ? stillNeonArt(item) : item;
  const selectedCat = findNeonArt(values.neonCat, 'cat');
  const background = visibleArt(findNeonArt(values.neonBackground, 'background'));
  const sky = visibleArt(findNeonArt(values.neonSky, 'sky'));
  const propLayers = [
    ['balloon', values.neonBalloon],
    ['winky', values.neonWinky],
    ['misc', values.neonMisc]
  ] satisfies ReadonlyArray<readonly [NeonGroup, string]>;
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
    <div className="neon-scene" data-moving={moving}>
      {selectedCat && (
        <>
          <WanderingCat route="rise" selected={selectedCat} moving={moving} />
          <WanderingCat route="drift" selected={selectedCat} moving={moving} />
        </>
      )}
      {propLayers.map(([role, id]) => {
        const selected = findNeonArt(id, role);
        const art = visibleArt(selected);
        return selected && art && (
          <DraggableNeonActor
            key={`${role}:${id}`}
            profileId={profileId}
            assetId={id}
            label={selected.name}
            className={`neon-scene__${role}`}
          >
            <img src={art.path} alt="" draggable={false} />
          </DraggableNeonActor>
        );
      })}
      {model && (
        <DraggableNeonActor
          key={`model:${model.id}`}
          profileId={profileId}
          assetId={model.id}
          label={model.name}
          className="neon-scene__model"
        >
          <Suspense fallback={null}>
            <NeonModel src={model.path} label={model.name} animated={moving} />
          </Suspense>
        </DraggableNeonActor>
      )}
    </div>
  );
}
