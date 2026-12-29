import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Heart, Pause, Play, Volume2, VolumeX, Settings2 } from 'lucide-react';
import { useConfiguration } from './Provider';
import { findNyanVariant, PuppyParade } from './PuppyParade';
import { useNyanMusic } from './nyan-music';
import { SplitCats } from './neon/SplitCats';
import { soupResponse } from './neon/flight-motion';
import { FlightSettings } from './neon/use-cat-flight';
import { FlightSound, useFlightSound } from './neon/use-flight-sound';
import { neonTracks } from './neon/neon-tracks';
import { puppyAction, puppyLevel, puppySound, savePuppyLevel, stopPuppySound } from './puppy-sound';
import './puppy-extreme.css';
import './puppy-net.css';
import './puppy-font.css';
import { PuppyPanel, puppyOptions } from './PuppyPanel';
import { PuppyCompanion } from './PuppyCompanion';
import { PuppyTransition } from './PuppyTransition';
import { attachBursts } from './puppy-bursts';
import pats from './messages/pats.json';
import { shuffleMessages } from './messages/shuffle';

const NeonScene = lazy(() => import('./neon/NeonScene').then((module) => ({ default: module.NeonScene })));

const headlines = [
  'BREAKING NEWS ☆ local puppy promoted to branch manager after fetching one stick',
  'trans rights are non-negotiabark!!',
  'i eated teh rulebook. now i am the law. ฅ^•ﻌ•^ฅ',
  'lost & found ✧ 40,000 tiny hats • no one has claimed them',
  'owo? ur dice have been placed in rice for emotional support',
  'weather report ♡ raining trans cats and very small dogs',
  'please sign my guestbook with ur paw or a legally equivalent bean'
];

export function PuppyNet({ neon = false }: { neon?: boolean }) {
  const { profileId, personal } = useConfiguration();
  const options = puppyOptions(personal.values);
  const [catalogue, setCatalogue] = useState<typeof import('./neon/neon-catalogue')>();
  useEffect(() => {
    if (!neon) return;
    let active = true;
    void import('./neon/neon-catalogue').then((module) => {
      if (active) setCatalogue(module);
    });
    return () => { active = false; };
  }, [neon]);
  const scene = useMemo(() => neon ? catalogue?.neonPreferences(personal.values) : undefined,
    [catalogue, neon, personal.values]);
  const flightPlan = useMemo(() => {
    if (!scene || !catalogue) return;
    const variants = catalogue.neonPool(scene, 'neonCatPool').flatMap((id) => {
      const cat = catalogue.findNeonArt(id, 'cat');
      if (!cat) return [];
      const sprite = { src: cat.path, width: cat.width, height: cat.height };
      return [{ id: cat.id, name: cat.character, flight: sprite, preview: sprite }];
    });
    return {
      variants,
      every: Number(scene.neonLaunchInterval),
      chance: Number(scene.neonLaunchChance),
      jitter: Number(scene.neonLaunchJitter),
      batch: Number(scene.neonLaunchBatch),
      limit: catalogue.neonFlightBudget(scene).scheduled,
      bannerChance: Number(scene.neonBannerChance),
      mean: Number(scene.neonCatSize),
      sd: Number(scene.neonCatSizeSD)
    };
  }, [catalogue, scene]);
  const [level, setLevel] = useState(() => puppyLevel(profileId));
  const [panel, setPanel] = useState(false);
  const [notice, setNotice] = useState<'heart' | 'buddy' | 'cat' | null>(null);
  const [replies] = useState(() => shuffleMessages(pats));
  const [paused, setPaused] = useState(false);
  const sound = useFlightSound(neon && !paused ? level : 0);
  const [pets, setPets] = useState(0);
  const [nyanCrossing, setNyanCrossing] = useState(false);
  const music = useNyanMusic({
    profileId,
    mode: scene?.neonMusic ?? options.puppyNyanMusic,
    enabled: true,
    crossing: nyanCrossing,
    paused,
    volume: level,
    bundledTrack: neonTracks.find((track) => track.id === (scene?.neonTrack ?? 'nyancat')),
    preferBundled: neon
  });
  useEffect(() => {
    if (!level) return;
    const cue = (event: MouseEvent) => puppyAction(event, level);
    document.addEventListener('click', cue, true);
    return () => document.removeEventListener('click', cue, true);
  }, [level]);
  useEffect(() => stopPuppySound, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), notice === 'heart' ? 1900 : 2600);
    return () => window.clearTimeout(timer);
  }, [notice, pets]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.puppyExtreme = 'true';

    return () => {
      delete root.dataset.puppyExtreme;
    };
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute('data-puppy-paused', paused);
    return () => root.removeAttribute('data-puppy-paused');
  }, [paused]);

  useEffect(() => {
    if (!paused && options.puppyBursts === 'true') return attachBursts();
  }, [paused, options.puppyBursts]);

  const reply = replies[(pets - 1) % replies.length];
  const pat = (source: 'heart' | 'buddy' | 'cat') => {
    setPets((count) => count + 1);
    setNotice(source);
  };
  const petCat = () => {
    if (!neon) puppySound('cat', level);
    pat('cat');
  };
  const overlay = (
    <div data-puppy-original="" className="puppynet">
      <div className="puppynet-bar">
        <strong className="puppynet-brand">
          {neon ? 'Nyan' : 'PuppyNet'}<span> ’98</span>
        </strong>
        <div className="puppynet-news" aria-hidden="true">
          {options.puppyNews === 'true' &&
            [0, 1].map((copy) => <span key={copy}>{headlines.join('　 ✦　 ')}　♡　</span>)}
        </div>
        <button
          type="button"
          aria-label={`Pet the puppy. ${pets} pets`}
          title="Pet the puppy!"
          onClick={() => pat('heart')}
          className="puppynet-counter"
        >
          <Heart size={15} fill="currentColor" aria-hidden="true" />
          <span>{String(pets).padStart(4, '0')}</span>
        </button>
        <label
          className="puppynet-volume"
          title="Sound intensity · 0 is silent · 10 is absolute chaos"
        >
          {level ? <Volume2 size={15} /> : <VolumeX size={15} />}
          <input
            type="range"
            aria-label="Sound intensity"
            min="0"
            max="10"
            step="1"
            value={level}
            aria-valuetext={
              level === 0 ? 'Silent' : level === 10 ? '10 · Absolute chaos' : String(level)
            }
            onChange={(event) => {
              const next = event.target.valueAsNumber;
              setLevel(next);
              savePuppyLevel(profileId, next);
              if (next) puppySound('click', next);
            }}
          />
          <span>{level}</span>
        </label>
        <button
          type="button"
          className="puppynet-pause"
          aria-label={paused ? 'Resume puppy animations' : 'Pause puppy animations'}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
          <span>{paused ? 'Resume' : 'Pause'}</span>
        </button>
        <button
          type="button"
          aria-label={neon ? 'Nyan effects' : 'PuppyNet effects'}
          title={neon ? 'Nyan effects' : 'PuppyNet effects'}
          aria-haspopup="dialog"
          disabled={neon && !scene}
          onClick={() => setPanel(true)}
        >
          <Settings2 size={18} />
        </button>
      </div>
      {panel && <PuppyPanel close={() => setPanel(false)} music={music} initialScene={scene} />}
      <SplitCats key={profileId} paused={paused} onPet={petCat}>
        {scene && (
          <Suspense fallback={null}>
            <NeonScene
              profileId={profileId}
              values={scene}
              paused={paused}
              onPet={petCat}
            />
          </Suspense>
        )}
        {(notice === 'heart' || notice === 'cat') && (
          <div
            key={pets}
            className={notice === 'heart' ? 'puppynet-pet' : 'puppynet-cat-reply'}
            role="status"
          >
            {reply}
          </div>
        )}
        <PuppyParade
          style={neon ? 'pixel' : options.puppyStyle}
          nyan={findNyanVariant(options.puppyNyanVariant)}
          interval={paused || neon ? 0 : Number(options.puppyInterval)}
          flightPlan={flightPlan}
          paused={paused}
          puppies={options.puppyCorners === 'true'}
          onNyanCrossing={setNyanCrossing}
          onPet={petCat}
        />
      </SplitCats>
      {options.puppyCompanion !== 'none' && (
        <PuppyCompanion
          pet={options.puppyCompanion}
          style={options.puppyStyle}
          paused={paused}
          patNumber={notice === 'buddy' ? pets : 0}
          message={notice === 'buddy' ? reply : undefined}
          onPet={() => pat('buddy')}
        />
      )}
      {!paused && options.puppyTransitions === 'true' && <PuppyTransition />}
    </div>
  );
  const settings = {
    onMerge: () => puppySound('merge', level),
    scrollScale: scene ? Number(scene.neonScrollPercent) / 100 : 0.5,
    response: scene ? soupResponse(Number(scene.neonSoup)) : 1,
    limitBoost: scene?.neonLimitBoost === 'true',
    damping: scene ? Number(scene.neonYeetDamping) / 100 : 1,
    borders: scene?.neonBorders ?? ('none' as const),
    hitImmunity: scene?.neonHitImmunity === 'true',
    borderSeconds: scene ? Number(scene.neonBorderSeconds) : 0
  };
  return (
    <FlightSettings.Provider value={settings}>
      <FlightSound.Provider value={neon ? sound : undefined}>{overlay}</FlightSound.Provider>
    </FlightSettings.Provider>
  );
}
