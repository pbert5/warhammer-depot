import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useConfiguration } from './Provider';
import { CatArt, findNyanVariant } from './PuppyParade';
import { PetArt, petNames } from './PuppyCompanion';
import { puppyChoices, type Values } from './schema';
import { nyanVariants } from './nyan-cat/variants';
import type { useNyanMusic } from './nyan-music';
import type { NeonValues } from './neon/neon-catalogue';
import './puppy-panel.css';

const NeonPicker = lazy(() => import('./neon/NeonPicker').then((module) => ({ default: module.NeonPicker })));

export function puppyOptions(values: Values) {
  const choice = <K extends keyof typeof puppyChoices>(
    key: K,
    fallback: (typeof puppyChoices)[K][number]
  ) => (values[key] ?? fallback) as (typeof puppyChoices)[K][number];
  return {
    puppyStyle: choice('puppyStyle', 'pixel'),
    puppyNyanVariant: values.puppyNyanVariant ?? findNyanVariant().id,
    puppyNyanMusic: choice('puppyNyanMusic', 'off'),
    puppyCompanion: choice('puppyCompanion', 'pupgoblin'),
    puppyInterval: choice('puppyInterval', '15'),
    puppyCorners: choice('puppyCorners', 'true'),
    puppyBursts: choice('puppyBursts', 'true'),
    puppyTransitions: choice('puppyTransitions', 'true'),
    puppyTalk: choice('puppyTalk', 'true'),
    puppyNews: choice('puppyNews', 'true')
  };
}

const toggles = [
  ['puppyCorners', 'Surprise puppies'],
  ['puppyNews', 'News crawl'],
  ['puppyBursts', 'Click confetti'],
  ['puppyTransitions', 'Page transitions'],
  ['puppyTalk', 'Original wording']
] as const;

export function PuppyPanel({
  close,
  music,
  initialScene
}: {
  close: () => void;
  music: ReturnType<typeof useNyanMusic>;
  initialScene?: NeonValues;
}) {
  const { personal, savePersonal, loading } = useConfiguration();
  const [draft, setDraft] = useState(() => puppyOptions(personal.values));
  const [scene, setScene] = useState(initialScene);
  const neon = Boolean(scene);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [trackBusy, setTrackBusy] = useState(false);
  const [trackError, setTrackError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const nyan = findNyanVariant(draft.puppyNyanVariant);
  // Close while the dialog is still connected so the browser restores focus.
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  async function save() {
    setBusy(true);
    try {
      await savePersonal({
        ...personal,
        values: { ...personal.values, ...draft, ...(neon ? scene : {}) }
      });
      close();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  async function changeTrack(action: () => Promise<void>) {
    setTrackBusy(true);
    setTrackError('');
    try {
      await action();
    } catch (error) {
      setTrackError(error instanceof Error ? error.message : 'Couldn’t update the recording.');
    } finally {
      setTrackBusy(false);
    }
  }
  return (
    <dialog
      className="puppy-panel"
      aria-labelledby="puppy-panel-title"
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) close();
      }}
      onClick={(event) => {
        if (event.target === dialog.current && !busy) close();
      }}
    >
      <div>
        <header>
          <strong id="puppy-panel-title">{neon ? 'Nyan effects' : 'PuppyNet effects'}</strong>
          <button type="button" disabled={busy} aria-label="Close effects" onClick={close}>
            <X size={19} />
          </button>
        </header>
        <fieldset disabled={busy || trackBusy}>
          <legend className={neon ? 'sr-only' : undefined}>{neon ? 'Nyan scene and PuppyNet effects' : 'Pet graphics'}</legend>
          {scene && (
            <>
              <Suspense fallback={<p role="status">Loading Nyan assets…</p>}>
                <NeonPicker values={scene} onChange={(key, value) => {
                  setScene((current) => current && { ...current, [key]: value });
                }} />
              </Suspense>
              <h3>Desk buddy graphics</h3>
            </>
          )}
          <div className="puppy-styles">
            {puppyChoices.puppyStyle.map((style, i) => (
              <button
                type="button"
                key={style}
                aria-pressed={draft.puppyStyle === style}
                onClick={() => setDraft((current) => ({ ...current, puppyStyle: style }))}
              >
                {!neon && <CatArt style={style} nyan={nyan} />}
                {['Classic', '8-bit', 'Low poly'][i]}
              </button>
            ))}
          </div>
          {!neon && draft.puppyStyle === 'pixel' && (
            <>
              <label className="puppy-option">
                Nyan Cat variant
                <select
                  value={nyan.id}
                  onChange={(event) => setDraft({ ...draft, puppyNyanVariant: event.target.value })}
                >
                  {nyanVariants.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <p className="puppy-art-credit">
                Nyan Cat art by Chris Torres ·{' '}
                <a href="https://www.nyan.cat" target="_blank" rel="noreferrer">www.nyan.cat</a>
              </p>
            </>
          )}
          <h3>Pick a desk buddy</h3>
          <div className="puppy-pets">
            {puppyChoices.puppyCompanion.map((pet) => (
              <button
                type="button"
                key={pet}
                aria-label={petNames[pet]}
                aria-pressed={draft.puppyCompanion === pet}
                onClick={() => setDraft((current) => ({ ...current, puppyCompanion: pet }))}
              >
                {pet === 'none' ? <X /> : <PetArt pet={pet} style={draft.puppyStyle} />}
                <span>{petNames[pet]}</span>
              </button>
            ))}
          </div>
          <p>
            Pat your buddy for a reply. Drag or use the arrow keys to move them. Tap a passing cat
            for zoomies!
          </p>
          {!neon && <label className="puppy-cadence">
            Cat messages
            <select
              value={draft.puppyInterval}
              onChange={(e) =>
                setDraft({ ...draft, puppyInterval: e.target.value as typeof draft.puppyInterval })
              }
            >
              {puppyChoices.puppyInterval.map((seconds) => (
                <option key={seconds} value={seconds}>
                  {seconds === '0'
                    ? 'Off'
                    : Number(seconds) < 60
                      ? 'Every ' + seconds + 's'
                      : 'Every ' + Number(seconds) / 60 + ' min'}
                </option>
              ))}
            </select>
          </label>}
          {!neon && <label className="puppy-option">
            Nyan Cat music
            <select
              value={draft.puppyNyanMusic}
              onChange={(event) => setDraft({
                ...draft,
                puppyNyanMusic: event.target.value as typeof draft.puppyNyanMusic
              })}
            >
              <option value="off">Off</option>
              <option value="with-cat">During crossings</option>
              <option value="always">Always</option>
            </select>
          </label>}
          {(!scene || scene.neonTrack === 'none') && <div className="puppy-recording">
            <label>
              {music.hasLocalTrack ? 'Replace recording' : 'Upload recording'}
              <input
                type="file"
                accept="audio/*,.mp3,.ogg,.opus,.wav,.m4a,.flac"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = '';
                  if (file) void changeTrack(() => music.installTrack(file));
                }}
              />
            </label>
            <small role="status">
              {music.hasLocalTrack ? 'Recording saved on this browser.'
                : music.hasTrack ? 'Recording included.'
                : 'Upload an audio file to play music on this browser.'}
            </small>
            <small>
              <a href="https://aidn.jp/nyancatsong/" target="_blank" rel="noreferrer">
                Nyan Cat song by daniwell
              </a>
            </small>
            {music.hasLocalTrack && (
              <button type="button" onClick={() => void changeTrack(music.removeTrack)}>
                Remove recording
              </button>
            )}
            {trackError && <p role="alert">{trackError}</p>}
          </div>}
          <div className="puppy-bits">
            {toggles.map(([key, label]) => {
              const enabled = key === 'puppyTalk' ? 'false' : 'true';
              return (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={draft[key] === enabled}
                    onChange={() =>
                      setDraft((current) => ({
                        ...current,
                        [key]: current[key] === 'true' ? 'false' : 'true'
                      }))
                    }
                  />
                  {label}
                </label>
              );
            })}
            <a
              href={new URL('./puppy-font/OFL.txt', import.meta.url).href}
              target="_blank"
              rel="noreferrer"
            >
              Font licence ↗
            </a>
          </div>
          {failed && <p role="alert">Couldn’t save. Reopen effects to load the latest profile.</p>}
          <button type="button" disabled={loading} className="puppy-save" onClick={save}>
            {busy ? 'Saving…' : 'Save effects'}
          </button>
        </fieldset>
      </div>
    </dialog>
  );
}
