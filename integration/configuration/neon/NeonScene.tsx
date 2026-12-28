import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { findNeonArt, findNeonModel, hasBackdrop, neonFonts, neonPool, stillNeonArt, type NeonArt, type NeonValues } from './neon-catalogue';
import { DraggableNeonActor } from './DraggableNeonActor';
import { catWidth } from './flight-motion';
import { useCatFlight } from './use-cat-flight';
import './neon-scene.css';

const NeonModel = lazy(() => import('./NeonModel').then((module) => ({ default: module.NeonModel })));
const motionQuery = '(prefers-reduced-motion: reduce)';
const companions = [
  'angel--gif', 'aqua--gif', 'magical--gif', 'shiny-nyan-cat--gif', 'moon--gif', 'pastel--gif'
];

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

function Roamer({ slot, pool, moving, mean, sd, onPet }: {
  slot: number;
  pool: NeonArt[];
  moving: boolean;
  mean: number;
  sd: number;
  onPet?: () => void;
}) {
  const [trip, setTrip] = useState(() => ({ index: slot, width: catWidth(mean, sd) }));
  const cat = pool[trip.index % pool.length];
  const art = moving ? cat : stillNeonArt(cat);
  const flight = useCatFlight({
    kind: 'roamer', moving, repeat: true, onPet,
    trail: hasBackdrop(cat) || cat.name.includes('No Trail') ? undefined : 'horizontal',
    onExit: () => setTrip({ index: trip.index + 1, width: catWidth(mean, sd) })
  });

  if (!flight) return null;
  return (
    <button
      {...flight}
      type="button"
      className="neon-scene__actor neon-scene__wanderer"
      aria-label={`Pet ${cat.character} · Roamer ${slot + 1}`}
      aria-description="Drag to move, flick to throw, or use the arrow keys. Press Home to reset."
      style={{
        width: `min(${trip.width}px, 70vw)`,
        left: `${10 + (slot * 37) % 62}%`,
        top: `${16 + (slot * 29) % 64}%`
      }}
    >
      <img width={art.width} height={art.height} src={art.path} alt="" draggable={false} />
    </button>
  );
}

export function NeonScene({ profileId, values, paused, onPet }: {
  profileId: string;
  values: NeonValues;
  paused: boolean;
  onPet?: () => void;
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
  const selected = neonPool(values, 'neonCatPool');
  // Keep the original rotating companions for a single selection. A custom
  // multi-cat pool supplies the full cast for both Roamers and launches.
  const cast = selected.length === 1 ? [...new Set([...selected, ...companions])] : selected;
  const cats = cast.map((id) => findNeonArt(id, 'cat')).filter((item): item is NeonArt => !!item);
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
      {cats.length > 0 && Array.from({ length: Number(values.neonRoamerCount) }, (_, slot) => (
        <Roamer
          key={`${profileId}:${slot}:${values.neonCatSize}:${values.neonCatSizeSD}`}
          slot={slot}
          pool={cats}
          moving={moving}
          mean={Number(values.neonCatSize)}
          sd={Number(values.neonCatSizeSD)}
          onPet={onPet}
        />
      ))}
      {propLayers.map(([role, poolKey]) => chooseVisibleProps(neonPool(values, poolKey), propLimit, sceneRolls[role]).map((id) => {
        const selected = findNeonArt(id, role);
        const art = visibleArt(selected);
        return selected && art && (
          <DraggableNeonActor
            key={`${role}:${id}`}
            profileId={profileId}
            assetId={id}
            moving={moving}
            onPet={onPet}
            label={selected.name}
            trail={id === 'super-nyan-balloon--gif' || id === 'super-nyan-balloon--still' ? 'vertical' : undefined}
            className={`neon-scene__${role}`}
          >
            <img src={art.path} width={art.width} height={art.height} alt="" draggable={false} />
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
            moving={moving}
            onPet={onPet}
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
