import { useLayoutEffect, useState } from 'react';
import { Cog } from 'lucide-react';
import { ToggleSwitch } from '@/components/ui';
import './machine-god.css';

const key = 'depot-machine-god';

function savedStyle() {
  try {
    return localStorage.getItem(key) !== 'off';
  } catch {
    return true;
  }
}

function watchStyle(apply: (enabled: boolean) => void) {
  function sync(event: StorageEvent) {
    if (event.key === key || event.key === null) apply(savedStyle());
  }
  window.addEventListener('storage', sync);
  return () => window.removeEventListener('storage', sync);
}

export function MachineGodStyle() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute('data-machine-god', savedStyle());
    const stop = watchStyle((next) => root.toggleAttribute('data-machine-god', next));
    return () => {
      stop();
      root.removeAttribute('data-machine-god');
    };
  }, []);
  return null;
}

export function MachineGodSwitch() {
  const root = document.documentElement;
  const [enabled, setEnabled] = useState(savedStyle);
  const [temporary, setTemporary] = useState(false);
  useLayoutEffect(() => {
    setEnabled(root.hasAttribute('data-machine-god'));
    return watchStyle(setEnabled);
  }, [root]);

  function change(next: boolean) {
    root.toggleAttribute('data-machine-god', next);
    setEnabled(next);
    try {
      if (next) localStorage.removeItem(key);
      else localStorage.setItem(key, 'off');
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }

  return (
    <div className="surface-card flex items-center gap-3 p-4">
      <Cog className="shrink-0 text-accent" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <strong>Machine God</strong>
        <p className="text-sm text-muted">
          Forge colours and lettering in light and dark modes. This browser only.
        </p>
        {temporary && <p role="status">Storage unavailable. Applies until you reload.</p>}
      </div>
      <ToggleSwitch label="" ariaLabel="Machine God" enabled={enabled} onChange={change} />
    </div>
  );
}
