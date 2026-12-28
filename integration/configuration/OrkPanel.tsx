import { useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useConfiguration } from './Provider';
import { OrkArt } from './OrkArt';
import { OrkVolume, type OrkVolumeProps } from './OrkVolume';
import { orkChoices, type Values } from './schema';
const petNames = { none: 'None', grot: 'Grot', squig: 'Squig', mek: 'Mek', boss: 'Warboss' };

export function orkOptions(values: Values) {
  const choice = <K extends keyof typeof orkChoices>(
    key: K,
    fallback: (typeof orkChoices)[K][number]
  ) => (values[key] ?? fallback) as (typeof orkChoices)[K][number];
  return {
    orkStyle: choice('orkStyle', 'classic'),
    orkCompanion: choice('orkCompanion', 'grot'),
    orkInterval: choice('orkInterval', '15'),
    orkCorners: choice('orkCorners', 'true'),
    orkBursts: choice('orkBursts', 'true'),
    orkTransitions: choice('orkTransitions', 'true'),
    orkTalk: choice('orkTalk', 'true'),
    orkNews: choice('orkNews', 'true')
  };
}

const toggles = [
  ['orkCorners', 'Ambush grots'],
  ['orkNews', 'News crawl'],
  ['orkBursts', 'Click explosions'],
  ['orkTransitions', 'Page transitions'],
  ['orkTalk', 'Original wording']
] as const;

export function OrkPanel({ close, level, onLevel }: OrkVolumeProps & { close: () => void }) {
  const { personal, savePersonal, loading } = useConfiguration();
  const rust = personal.values.orkFinish === 'rust';
  const [draft, setDraft] = useState(() => orkOptions(personal.values));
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
      className="ork-panel"
      aria-labelledby="ork-panel-title"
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
          <strong id="ork-panel-title">WAAAGH! effects</strong>
          <button type="button" disabled={busy} aria-label="Close effects" onClick={close}>
            <X size={19} />
          </button>
        </header>
        <OrkVolume panel level={level} onLevel={onLevel} />
        <fieldset disabled={busy}>
          <legend>{rust ? 'Iron horde' : 'Paint da wagon'}</legend>
          {!rust && (
            <>
              <div className="ork-styles">
                {orkChoices.orkStyle.map((style, i) => (
                  <button
                    type="button"
                    key={style}
                    aria-pressed={draft.orkStyle === style}
                    onClick={() => setDraft((current) => ({ ...current, orkStyle: style }))}
                  >
                    <OrkArt pet="buggy" style={style} />
                    {['Comic', '8-bit', 'Low poly'][i]}
                  </button>
                ))}
              </div>
              <h3>Recruit yer sidekick</h3>
              <div className="ork-pets">
                {orkChoices.orkCompanion.map((pet) => (
                  <button
                    type="button"
                    key={pet}
                    aria-label={petNames[pet]}
                    aria-pressed={draft.orkCompanion === pet}
                    onClick={() => setDraft((current) => ({ ...current, orkCompanion: pet }))}
                  >
                    {pet === 'none' ? <X /> : <OrkArt pet={pet} style={draft.orkStyle} />}
                    <span>{petNames[pet]}</span>
                  </button>
                ))}
              </div>
              <p>Drag yer sidekick. Tap da buggy to shift gears. Red wunz go fasta!</p>
              <label className="ork-cadence">
                Buggy messages
                <select
                  value={draft.orkInterval}
                  onChange={(e) =>
                    setDraft({ ...draft, orkInterval: e.target.value as typeof draft.orkInterval })
                  }
                >
                  {orkChoices.orkInterval.map((seconds) => (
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
            </>
          )}
          <div className="ork-bits">
            {toggles.map(([key, label]) => {
              if (rust && key === 'orkCorners') return null;
              const enabled = key === 'orkTalk' ? 'false' : 'true';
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
                  <span>{rust && key === 'orkBursts' ? 'Impact sparks' : label}</span>
                </label>
              );
            })}
            <a
              href={
                rust
                  ? new URL('./ork-iron/OFL.txt', import.meta.url).href
                  : new URL('./ork-font/OFL.txt', import.meta.url).href
              }
              target="_blank"
              rel="noreferrer"
            >
              Font licence ↗
            </a>
          </div>
          {failed && <p role="alert">Couldn’t save. Reopen effects to load the latest profile.</p>}
          <button
            type="button"
            disabled={loading}
            className="ork-save"
            data-style={draft.orkStyle}
            aria-busy={busy}
            onClick={save}
          >
            {busy && <span className="ork-drive" aria-hidden="true" />}
            {busy ? 'Saving…' : 'Save effects'}
          </button>
        </fieldset>
      </div>
    </dialog>
  );
}
