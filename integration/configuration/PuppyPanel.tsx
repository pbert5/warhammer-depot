import { useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useConfiguration } from './Provider';
import { CatArt } from './PuppyParade';
import { PetArt, petNames } from './PuppyCompanion';
import { puppyChoices, type Values } from './schema';
import './puppy-panel.css';

export function puppyOptions(values: Values) {
  const choice = <K extends keyof typeof puppyChoices>(
    key: K,
    fallback: (typeof puppyChoices)[K][number]
  ) => (values[key] ?? fallback) as (typeof puppyChoices)[K][number];
  return {
    puppyStyle: choice('puppyStyle', 'pixel'),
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

export function PuppyPanel({ close }: { close: () => void }) {
  const { personal, savePersonal, loading } = useConfiguration();
  const [draft, setDraft] = useState(() => puppyOptions(personal.values));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  // Close while the dialog is still connected so the browser restores focus.
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  async function save() {
    setBusy(true);
    try {
      await savePersonal({ ...personal, values: { ...personal.values, ...draft } });
      close();
    } catch {
      setFailed(true);
      setBusy(false);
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
          <strong id="puppy-panel-title">PuppyNet effects</strong>
          <button type="button" disabled={busy} aria-label="Close effects" onClick={close}>
            <X size={19} />
          </button>
        </header>
        <fieldset disabled={busy}>
          <legend>Pet graphics</legend>
          <div className="puppy-styles">
            {puppyChoices.puppyStyle.map((style, i) => (
              <button
                type="button"
                key={style}
                aria-pressed={draft.puppyStyle === style}
                onClick={() => setDraft((current) => ({ ...current, puppyStyle: style }))}
              >
                <CatArt style={style} />
                {['Classic', '8-bit', 'Low poly'][i]}
              </button>
            ))}
          </div>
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
          <p className="puppy-art-credit">
            Nyan Cat art by Chris Torres ·{' '}
            <a href="https://www.nyan.cat" target="_blank" rel="noreferrer">www.nyan.cat</a>
          </p>
          <label className="puppy-cadence">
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
          </label>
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
