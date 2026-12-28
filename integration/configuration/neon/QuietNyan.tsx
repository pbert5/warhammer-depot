import { useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useConfiguration } from '../Provider';
import type { Values } from '../schema';
import { NeonPicker } from './NeonPicker';
import { NeonScene } from './NeonScene';
import { neonPreferences } from './neon-catalogue';
import '../puppy-panel.css';

export function QuietNyan({ profileId, values }: { profileId: string; values: Values }) {
  return (
    <NeonScene
      profileId={profileId}
      values={neonPreferences(values)}
      paused={values.neonAnimateBackground === 'false'}
      backdropOnly
    />
  );
}

export function QuietNyanSettings({ close }: { close: () => void }) {
  const { personal, savePersonal, loading } = useConfiguration();
  const [changes, setChanges] = useState<Values>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const values: Values = { ...personal.values, ...changes, neonExtreme: 'false' };

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  async function save() {
    setBusy(true);
    try {
      await savePersonal({ ...personal, values });
      close();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Nyan backgrounds"
      className="puppy-panel neon-backdrop-settings"
      onCancel={close}
    >
      <header>
        <strong>Nyan backgrounds</strong>
        <button type="button" aria-label="Close" onClick={close}><X size={18} /></button>
      </header>
      <fieldset disabled={loading || busy}>
        <label className="puppy-option">
          Animate background
          <input
            type="checkbox"
            checked={values.neonAnimateBackground !== 'false'}
            onChange={(event) => setChanges({ ...changes, neonAnimateBackground: String(event.target.checked) })}
          />
        </label>
        <NeonPicker
          backdropOnly
          values={neonPreferences(values)}
          onChange={(key, value) => setChanges({ ...changes, [key]: value })}
        />
        {failed && <p role="alert">Could not save backgrounds. Please try again.</p>}
        <button type="button" className="puppy-save" onClick={save}>Save backgrounds</button>
      </fieldset>
    </dialog>
  );
}
