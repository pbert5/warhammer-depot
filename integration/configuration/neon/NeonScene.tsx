import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { findNeonArt, findNeonModel, stillNeonArt, type NeonGroup, type NeonValues } from './neon-catalogue';
import './neon-scene.css';

const NeonModel = lazy(() => import('./NeonModel').then((module) => ({ default: module.NeonModel })));
const motionQuery = '(prefers-reduced-motion: reduce)';

export function NeonScene({ values, paused }: { values: NeonValues; paused: boolean }) {
  const [reducedMotion, setReducedMotion] = useState(() => matchMedia(motionQuery).matches);
  useEffect(() => {
    const query = matchMedia(motionQuery);
    const change = () => setReducedMotion(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  const moving = !paused && !reducedMotion;
  const layer = (id: string, group: NeonGroup) => {
    const item = findNeonArt(id, group);
    return item && !moving ? stillNeonArt(item) : item;
  };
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
    return () => {
      style.removeProperty('--neon-background-art');
      style.removeProperty('--neon-sky-art');
      delete root.dataset.neonIntensity;
    };
  }, [background?.path, sky?.path, values.neonIntensity]);

  return (
    <div className="neon-scene" aria-hidden="true" data-moving={moving}>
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
