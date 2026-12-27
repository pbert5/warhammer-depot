import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { findNeonArt, findNeonModel, neonFonts, neonPool, stillNeonArt, type NeonArt, type NeonValues } from './neon-catalogue';
import { DraggableNeonActor } from './DraggableNeonActor';
import './neon-scene.css';

const NeonModel = lazy(() => import('./NeonModel').then((module) => ({ default: module.NeonModel })));
const motionQuery = '(prefers-reduced-motion: reduce)';
const wanderingCats = {
  rise: ['angel--gif', 'magical--gif', 'moon--gif'],
  drift: ['aqua--gif', 'shiny-nyan-cat--gif', 'pastel--gif']
} as const;

// These rolls stay stable while preferences or animation controls update.
const sceneRolls = {
  background: Math.random(), sky: Math.random(), font: Math.random(),
  balloon: Math.random(), winky: Math.random(), misc: Math.random(), model: Math.random()
};
const previousSceneChoices = new Map<string, string | null>();
const scenePreferenceKey = (profileId: string, layer: string) => `depot:nyan-shuffle:${profileId}:${layer}`;

function chooseSceneLayer(
  profileId: string,
  layer: 'background' | 'sky' | 'font',
  pool: readonly string[],
  shuffle: string
) {
  if (shuffle !== 'true' || pool.length < 2) return pool[0];
  const key = scenePreferenceKey(profileId, layer);
  if (!previousSceneChoices.has(key)) {
    let previous: string | null = null;
    try {
      previous = sessionStorage.getItem(key);
    } catch {
      // A blocked browser store still allows a fresh roll.
    }
    previousSceneChoices.set(key, previous);
  }
  const choices = pool.filter((id) => id !== previousSceneChoices.get(key));
  return choices[Math.floor(sceneRolls[layer] * choices.length)];
}

function chooseVisibleProps(pool: readonly string[], limit: number, roll: number) {
  if (pool.length <= limit) return pool;
  const start = Math.floor(roll * pool.length);
  return Array.from({ length: limit }, (_, offset) => pool[(start + offset) % pool.length]);
}

function WanderingCat({ route, selected, moving }: {
  route: keyof typeof wanderingCats;
  selected: ReadonlySet<string>;
  moving: boolean;
}) {
  const [trip, setTrip] = useState(0);
  const available = wanderingCats[route]
    .map((id) => findNeonArt(id, 'cat'))
    .filter((item): item is NeonArt => !!item);
  const distinct = available.filter((item) => !selected.has(item.character));
  const pool = distinct.length ? distinct : available;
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
  const selectedCats = new Set(neonPool(values, 'neonCatPool').flatMap((id) => {
    const item = findNeonArt(id, 'cat');
    return item ? [item.character] : [];
  }));
  const backgroundId = chooseSceneLayer(profileId, 'background', neonPool(values, 'neonBackgroundPool'), values.neonBackgroundShuffle);
  const skyId = chooseSceneLayer(profileId, 'sky', neonPool(values, 'neonSkyPool'), values.neonSkyShuffle);
  const fontId = chooseSceneLayer(profileId, 'font', neonPool(values, 'neonFontPool'), values.neonFontShuffle);
  const background = visibleArt(findNeonArt(backgroundId ?? '', 'background'));
  const sky = visibleArt(findNeonArt(skyId ?? '', 'sky'));
  const font = neonFonts.find((item) => item.id === fontId);
  const propLimit = Number(values.neonPropLimit);
  const propLayers = [
    ['balloon', 'neonBalloonPool'],
    ['winky', 'neonWinkyPool'],
    ['misc', 'neonMiscPool']
  ] as const;
  const models = chooseVisibleProps(neonPool(values, 'neonModelPool'), Math.min(2, propLimit), sceneRolls.model);

  useLayoutEffect(() => {
    const choices = { background: backgroundId, sky: skyId, font: fontId };
    try {
      for (const [layer, id] of Object.entries(choices)) {
        if (id) sessionStorage.setItem(scenePreferenceKey(profileId, layer), id);
      }
    } catch {
      // The current page's choices remain stable without storage.
    }
  }, [backgroundId, skyId, fontId, profileId]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const style = root.style;
    const image = (path?: string) => path ? 'url(' + JSON.stringify(path) + ')' : 'none';
    style.setProperty('--neon-background-art', image(background?.path));
    style.setProperty('--neon-sky-art', image(sky?.path));
    if (font) {
      style.setProperty('--nyan-display-font', font.cssFamily);
      root.dataset.nyanFont = font.id;
    }
    root.dataset.neonIntensity = values.neonIntensity;
    root.dataset.neonMoving = String(moving);
    return () => {
      style.removeProperty('--neon-background-art');
      style.removeProperty('--neon-sky-art');
      style.removeProperty('--nyan-display-font');
      delete root.dataset.nyanFont;
      delete root.dataset.neonIntensity;
      delete root.dataset.neonMoving;
    };
  }, [background?.path, sky?.path, font, values.neonIntensity, moving]);

  return (
    <div className="neon-scene" data-moving={moving}>
      {selectedCats.size > 0 && (
        <>
          <WanderingCat route="rise" selected={selectedCats} moving={moving} />
          <WanderingCat route="drift" selected={selectedCats} moving={moving} />
        </>
      )}
      {propLayers.map(([role, poolKey]) => chooseVisibleProps(neonPool(values, poolKey), propLimit, sceneRolls[role]).map((id) => {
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
      }))}
      {models.map((id) => {
        const model = findNeonModel(id);
        return model && (
          <DraggableNeonActor
            key={`model:${id}`}
            profileId={profileId}
            assetId={id}
            label={model.name}
            className="neon-scene__model"
          >
            <Suspense fallback={null}>
              <NeonModel src={model.path} label={model.name} animated={moving} />
            </Suspense>
          </DraggableNeonActor>
        );
      })}
    </div>
  );
}
