import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Music2 } from 'lucide-react';
import {
  neonArt,
  neonModels,
  neonTracks,
  type NeonKey,
  type NeonValues
} from './neon-catalogue';
import './neon-picker.css';

const layers = [
  { key: 'neonCat', group: 'cat', label: 'Flying cat' },
  { key: 'neonBalloon', group: 'balloon', label: 'Balloon' },
  { key: 'neonSky', group: 'sky', label: 'Starry sky' },
  { key: 'neonBackground', group: 'background', label: 'Background' },
  { key: 'neonWinky', group: 'winky', label: 'Winky' },
  { key: 'neonMisc', group: 'misc', label: 'Extra art' },
  { key: 'neonModel', group: 'model', label: '3D model' },
  { key: 'neonTrack', group: 'track', label: 'Soundtrack' }
] as const;

type Layer = (typeof layers)[number];
type Asset = (typeof neonArt)[number] | (typeof neonModels)[number] | (typeof neonTracks)[number];
const pageSize = 24;

function assetsFor(layer: Layer): readonly Asset[] {
  if (layer.group === 'model') return neonModels;
  if (layer.group === 'track') return neonTracks;
  return neonArt.filter((art) => art.group === layer.group).sort((first, second) =>
    Number(Boolean(second.featured)) - Number(Boolean(first.featured)) ||
    first.name.localeCompare(second.name)
  );
}

const library = new Map(layers.map((layer) => [layer.key, assetsFor(layer)]));

function assetKind(asset: Asset) {
  if ('format' in asset) return asset.format.toUpperCase();
  if ('animated' in asset) return asset.animated ? 'Animated GIF' : 'PNG';
  return 'Song';
}

function thumbnail(asset: Asset) {
  if ('format' in asset) {
    return asset.path.replace('/neon-models/', '/neon-art/previews/models/') + '.webp';
  }
  if ('animated' in asset) {
    return asset.path.replace('/neon-art/', '/neon-art/previews/art/') + '.webp';
  }
}

function Gallery({
  layer,
  selectedId,
  opener,
  close,
  choose
}: {
  layer: Layer;
  selectedId: string;
  opener: HTMLButtonElement;
  close: () => void;
  choose: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const resultsScroller = useRef<HTMLDivElement>(null);
  const headingId = useId();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const assets = library.get(layer.key) ?? [];
  const terms = query.trim().toLowerCase().split(/\s+/);
  const searching = Boolean(terms[0]);
  const matches = searching ? assets.filter((asset) => {
    const character = 'character' in asset ? asset.character : '';
    const words = `${asset.name} ${asset.id} ${assetKind(asset)} ${character}`.toLowerCase();
    return terms.every((term) => words.includes(term));
  }) : assets;
  const selection = !searching && matches.find((asset) => asset.id === selectedId);
  const results = selection ? [selection, ...matches.filter((asset) => asset !== selection)] : matches;
  const start = page * pageSize;
  const visible = results.slice(start, start + pageSize);
  const heading = `Choose ${layer.group === 'model' ? layer.label : layer.label.toLowerCase()}`;

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    search.current?.focus({ preventScroll: true });
    return () => {
      element.close();
      opener.focus({ preventScroll: true });
    };
  }, [opener]);

  useLayoutEffect(() => {
    if (resultsScroller.current) resultsScroller.current.scrollTop = 0;
  }, [page, query]);

  return (
    <dialog
      className="neon-picker-menu"
      ref={dialog}
      aria-labelledby={headingId}
      data-puppy-original=""
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <div className="neon-picker-menu__body">
        <div className="neon-picker-menu__heading">
          <button type="button" onClick={close}><ArrowLeft size={16} aria-hidden="true" />Back</button>
          <h2 id={headingId}>{heading}</h2>
        </div>
        <label className="neon-picker-menu__search">
          <span>Search {layer.label.toLowerCase()}</span>
          <input
            ref={search}
            type="search"
            value={query}
            onChange={(event) => {
              setPage(0);
              setQuery(event.target.value);
            }}
          />
        </label>
        <div className="neon-picker-menu__results" ref={resultsScroller}>
          <button
            type="button"
            className="neon-picker-menu__clear"
            aria-pressed={selectedId === 'none'}
            onClick={() => choose('none')}
          >
            {layer.group === 'track' ? 'Use uploaded recording' : 'Clear selection'}
          </button>
          {visible.length === 0 ? <p role="status">No matching assets</p> : (
            <div className="neon-picker-menu__cards">
              {visible.map((asset) => {
                const src = thumbnail(asset);
                const selected = asset.id === selectedId;
                const formatId = `${headingId}-${asset.id}`;
                return (
                  <button
                    className="neon-picker-menu__asset"
                    type="button"
                    key={asset.id}
                    aria-label={asset.name}
                    aria-describedby={formatId}
                    aria-pressed={selected}
                    data-neon-asset-id={asset.id}
                    onClick={() => choose(asset.id)}
                  >
                    <span className="neon-picker-menu__thumb" aria-hidden="true">
                      {src
                        ? <img src={src} alt="" loading="lazy" decoding="async" />
                        : <Music2 size={24} />}
                      {selected && <Check className="neon-picker-menu__check" size={18} />}
                    </span>
                    <span className="neon-picker-menu__name">{asset.name}</span>
                    <small id={formatId}>{assetKind(asset)}</small>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        {results.length > pageSize && (
          <div className="neon-picker-menu__paging">
            <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <small role="status">{start + 1}–{start + visible.length} of {results.length}</small>
            <button
              type="button"
              disabled={start + pageSize >= results.length}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}

const playbackChoices = [
  ['off', 'Off'], ['with-cat', 'During crossings'], ['always', 'Always']
] as const;
const intensityChoices = [
  ['light', 'Light'], ['vivid', 'Vivid'], ['max', 'Maximum']
] as const;

function ButtonChoices({
  label,
  choices,
  current,
  choose
}: {
  label: string;
  choices: readonly (readonly [string, string])[];
  current: string;
  choose: (value: string) => void;
}) {
  return (
    <div className="neon-picker__choice" role="group" aria-label={label}>
      <span>{label}</span>
      <div>
        {choices.map(([value, name]) => (
          <button key={value} type="button" aria-pressed={current === value} onClick={() => choose(value)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function NeonPicker({
  values,
  onChange
}: {
  values: NeonValues;
  onChange: (key: NeonKey, value: string) => void;
}) {
  const pickerId = useId();
  const [active, setActive] = useState<{ layer: Layer; opener: HTMLButtonElement }>();

  return (
    <section className="neon-picker" aria-label="Nyan scene">
      <div className="neon-picker__layers" role="group" aria-label="Scene layers and soundtrack">
        {layers.map((layer) => {
          const selection = library.get(layer.key)?.find((asset) => asset.id === values[layer.key]);
          const summary = selection?.name ?? (layer.group === 'track' ? 'Use uploaded recording' : 'None');
          const summaryId = `${pickerId}-${layer.key}`;
          return (
            <button
              type="button"
              key={layer.key}
              aria-haspopup="dialog"
              aria-label={layer.label}
              aria-describedby={summaryId}
              onClick={(event) => setActive({ layer, opener: event.currentTarget })}
            >
              <span>{layer.label}</span>
              <small id={summaryId} title={summary}>{summary}</small>
            </button>
          );
        })}
      </div>
      {active && (
        <Gallery
          layer={active.layer}
          opener={active.opener}
          selectedId={values[active.layer.key]}
          close={() => setActive(undefined)}
          choose={(id) => {
            onChange(active.layer.key, id);
            setActive(undefined);
          }}
        />
      )}
      <ButtonChoices
        label="Music playback"
        choices={playbackChoices}
        current={values.neonMusic}
        choose={(value) => onChange('neonMusic', value)}
      />
      <ButtonChoices
        label="Effect intensity"
        choices={intensityChoices}
        current={values.neonIntensity}
        choose={(value) => onChange('neonIntensity', value)}
      />
      <small className="neon-picker__credits">
        Art by Chris Torres ·{' '}
        <a href="https://www.nyan.cat" target="_blank" rel="noreferrer">www.nyan.cat</a>
        {' · '}
        <a href="https://nyancatcollection.com/" target="_blank" rel="noreferrer">
          Gallery and downloads
        </a>
        {' · '}
        <a href="https://nyancatcollection.com/guide" target="_blank" rel="noreferrer">Guide</a>
        {' · '}
        <a href="/neon-models/neon-artwork.tar.gz" download>Download artwork pack</a>
        {' · '}
        <a href="https://aidn.jp/about/" target="_blank" rel="noreferrer">Music by daniwell</a>
      </small>
    </section>
  );
}
