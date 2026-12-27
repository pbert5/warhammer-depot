import { useLayoutEffect, useSyncExternalStore } from 'react';
import { useConfiguration } from './Provider';

const event = 'depot:slaanesh-art';
const artwork = [
  {
    file: 'stuck.webp',
    title: 'The Sin',
    credit: 'Franz von Stuck, 1893 · Public domain',
    source: 'https://commons.wikimedia.org/wiki/File:Franz_von_Stuck_-_Die_S%C3%BCnde_(1893).jpg',
    width: 895,
    height: 1440
  },
  {
    file: 'courbet.webp',
    title: 'The Origin of the World',
    credit: 'Gustave Courbet, 1866 · CC0 reproduction',
    source: "https://commons.wikimedia.org/wiki/File:L'Origine_du_monde_(Gustave_Courbet)-WUS-08796.jpg",
    width: 1440,
    height: 1216
  },
  {
    file: 'cabanel.webp',
    title: 'The Birth of Venus',
    credit: 'Alexandre Cabanel, 1875 · The Met Open Access',
    source: 'https://www.metmuseum.org/art/collection/search/435831',
    width: 1200,
    height: 711
  }
];

function subscribe(notify: () => void) {
  window.addEventListener(event, notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener(event, notify);
    window.removeEventListener('storage', notify);
  };
}

function useArtPreference() {
  const { loading, profileId, values } = useConfiguration();
  const selected = values.visualTheme === 'Slaanesh';
  const key = !loading && profileId && selected ? 'depot:slaanesh-art:' + profileId : '';
  const getSnapshot = () => {
    if (!key) return false;
    try {
      return localStorage.getItem(key) === 'on';
    } catch {
      return false;
    }
  };
  const enabled = useSyncExternalStore(subscribe, getSnapshot, () => false);
  return { selected, key, enabled };
}

export function SlaaneshArt() {
  const { enabled } = useArtPreference();
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute('data-slaanesh-art', enabled);
    return () => root.removeAttribute('data-slaanesh-art');
  }, [enabled]);
  return null;
}

export function SlaaneshArtSettings() {
  const { selected, key, enabled } = useArtPreference();
  if (!selected) return null;

  function change(allow: boolean) {
    if (!key) return;
    try {
      if (allow) localStorage.setItem(key, 'on');
      else localStorage.removeItem(key);
      window.dispatchEvent(new Event(event));
    } catch {
      // Browsers with storage disabled keep the standard artwork.
    }
  }

  return (
    <section className="surface-card min-w-0 p-3">
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
        <input
          type="checkbox"
          checked={enabled}
          disabled={!key}
          onChange={event => change(event.target.checked)}
          aria-describedby="slaanesh-art-disclosure"
        />
        Show 18+ Slaanesh artwork
      </label>
      <p id="slaanesh-art-disclosure" className="text-sm text-muted">
        Includes paintings with explicit nudity. This choice applies to this profile in this browser.
      </p>
      {enabled && (
        <div className="slaanesh-art-gallery mt-4">
          {artwork.map(art => (
            <figure key={art.file} className="min-w-0">
              <img
                src={`/slaanesh-art/${art.file}`}
                alt={art.title}
                width={art.width}
                height={art.height}
                loading="lazy"
                className="h-auto w-full rounded-sm border border-border-strong"
              />
              <figcaption className="mt-2 text-sm text-body">
                <a className="underline" href={art.source} target="_blank" rel="noreferrer">
                  {art.title}
                </a>
                <br />
                {art.credit}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}
